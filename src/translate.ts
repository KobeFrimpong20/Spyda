import { parse, HTMLElement, TextNode, type Node } from "node-html-parser"
import {
    HTML_MAPPINGS,
    collapseWhitespace,
    escapeBrackets,
    type TagMapping,
    type TranslateContext,
} from "./htmlMappings.js"

const PARSE_OPTIONS = {
    blockTextElements: {
        script: true,
        noscript: true,
        style: true,
        textarea: true,
        title: true,
        iframe: true,
        xmp: true,
        noembed: true,
        noframes: true,
    },
}

export interface TranslateResult {
    title: string | null
    description: string | null
    siteName: string | null
    jsonLd: object[] | null // one entry per valid JSON-LD script
    markdown: string
}

export function translate(html: string): TranslateResult {
    const root = parse(html, PARSE_OPTIONS)
    return {
        title: extractTitle(root),
        description: extractMeta(root, "name", "description"),
        siteName: extractMeta(root, "property", "og:site_name"),
        jsonLd: extractJsonLd(root),
        markdown: translateNode(root, {}).trim(),
    }
}

function extractTitle(root: HTMLElement): string | null {
    const titleEl = root
        .querySelectorAll("title")
        .find((el) => !el.closest("svg, math, template"))
    if (!titleEl) {
        return null
    }
    const text = titleEl.text.replace(/\s+/g, " ").trim()
    return text.length > 0 ? text : null
}

function extractMeta(root: HTMLElement, attribute: "name" | "property", key: string): string | null {
    for (const el of root.querySelectorAll("meta")) {
        if (el.getAttribute(attribute)?.trim().toLowerCase() !== key || el.closest("template")) {
            continue
        }
        const content = collapseWhitespace(el.getAttribute("content") ?? "").trim()
        if (content.length > 0) {
            return content
        }
    }
    return null
}

function extractJsonLd(root: HTMLElement): object[] | null {
    const blocks: object[] = []
    for (const el of root.querySelectorAll("script")) {
        const type = el.getAttribute("type")?.split(";")[0]?.trim().toLowerCase()
        if (type !== "application/ld+json" || el.closest("template")) {
            continue
        }
        try {
            const value: unknown = JSON.parse(el.rawText)
            if (typeof value === "object" && value !== null) {
                blocks.push(value)
            }
        } catch {
            // Malformed JSON-LD is common in the wild; skip the block.
        }
    }
    return blocks.length > 0 ? blocks : null
}

function getMapping(node: Node | undefined): TagMapping | undefined {
    if (node instanceof HTMLElement && node.tagName && Object.hasOwn(HTML_MAPPINGS, node.tagName)) {
        return HTML_MAPPINGS[node.tagName]
    }
    return undefined
}

function isWhitespaceText(node: Node | undefined): boolean {
    return node instanceof TextNode && /^\s*$/.test(node.textContent ?? "")
}

function isBlockElement(node: Node | undefined): boolean {
    return getMapping(node)?.display === "block"
}

function isVisible(node: Node | undefined): boolean {
    return getMapping(node)?.display !== "none" && !isWhitespaceText(node)
}

// How many newlines separate a piece from its neighbour, given how many its
// output has on that side. A block is separated by a blank line unless it asks
// for a single newline. An inline or unknown tag breaks only if it contains a
// block, which leaves a blank line at its edge; one newline is just a <br>.
function breakSize(newlines: number, isBlock: boolean): number {
    if (isBlock) {
        return newlines === 1 ? 1 : 2
    }
    return newlines === 2 ? 2 : 0
}

function trimLastPart(parts: string[]): void {
    while (parts.length > 0) {
        const trimmed = parts.pop()!.trimEnd()
        if (trimmed.length > 0) {
            parts.push(trimmed)
            return
        }
    }
}

function translateChildren(node: Node, ctx: TranslateContext): string {
    const children = node.childNodes
    if (ctx.preformatted) {
        let markdown = ""
        for (const child of children) {
            markdown += translateNode(child, ctx)
        }
        return markdown
    }

    const rightIsBlock = new Array<boolean>(children.length)
    let nextVisibleIsBlock = false
    for (let i = children.length - 1; i >= 0; i--) {
        rightIsBlock[i] = nextVisibleIsBlock
        const child = children[i]
        if (isVisible(child)) {
            nextVisibleIsBlock = isBlockElement(child)
        }
    }

    // Pieces are collected in an array: trimming one growing string at every
    // boundary would make this quadratic.
    const parts: string[] = []
    let pendingBreak = 0
    let prevVisibleIsBlock = false
    for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (isWhitespaceText(child) && (prevVisibleIsBlock || rightIsBlock[i])) {
            continue
        }
        if (isVisible(child)) {
            prevVisibleIsBlock = isBlockElement(child)
        }

        let piece = translateNode(child, ctx)
        const isBlock = isBlockElement(child)
        const breakBefore = breakSize(/^\n{0,2}/.exec(piece)![0].length, isBlock)
        const breakAfter = breakSize(piece.endsWith("\n\n") ? 2 : piece.endsWith("\n") ? 1 : 0, isBlock)
        if (breakBefore > 0) {
            trimLastPart(parts)
            pendingBreak = Math.max(pendingBreak, breakBefore)
            piece = piece.replace(/^\n+/, "")
        } else if (pendingBreak > 0) {
            piece = piece.trimStart()
        }
        if (piece.length > 0) {
            if (pendingBreak > 0) {
                parts.push("\n".repeat(pendingBreak))
            }
            parts.push(breakAfter > 0 ? piece.trimEnd() : piece)
            pendingBreak = 0
        }
        pendingBreak = Math.max(pendingBreak, breakAfter)
    }
    if (pendingBreak > 0) {
        parts.push("\n".repeat(pendingBreak))
    }
    return parts.join("")
}

function translateNode(node: Node | null | undefined, ctx: TranslateContext): string {
    if (!node) {
        return ""
    }

    if (node instanceof TextNode) {
        const text = node.textContent ?? ""
        if (ctx.preformatted) {
            return text
        }
        const collapsed = collapseWhitespace(text)
        return ctx.inLink && !ctx.inCode ? escapeBrackets(collapsed) : collapsed
    }

    const mapping = getMapping(node)
    if (mapping && node instanceof HTMLElement) {
        return mapping.handler(node, (nextCtx = ctx) => translateChildren(node, nextCtx), ctx)
    }

    return translateChildren(node, ctx)
}
