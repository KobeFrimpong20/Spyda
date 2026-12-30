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

const BLOCK_BREAK = "\n\n"

export interface TranslateResult {
    title: string | null
    markdown: string
}

export function translate(html: string): TranslateResult {
    const root = parse(html, PARSE_OPTIONS)
    return {
        title: extractTitle(root),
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
    let breakPending = false
    let prevVisibleIsBlock = false
    for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (isWhitespaceText(child) && (prevVisibleIsBlock || rightIsBlock[i])) {
            continue
        }
        if (isVisible(child)) {
            prevVisibleIsBlock = isBlockElement(child)
        }

        // An inline or unknown tag can contain blocks, in which case its output
        // starts or ends with a break of its own.
        let piece = translateNode(child, ctx)
        const isBlock = isBlockElement(child)
        const breakBefore = isBlock || piece.startsWith(BLOCK_BREAK)
        const breakAfter = isBlock || piece.endsWith(BLOCK_BREAK)
        if (breakBefore) {
            trimLastPart(parts)
            breakPending = true
        }
        if (breakPending) {
            piece = piece.trimStart()
        }
        if (piece.length > 0) {
            if (breakPending) {
                parts.push(BLOCK_BREAK)
            }
            parts.push(breakAfter ? piece.trimEnd() : piece)
            breakPending = false
        }
        breakPending ||= breakAfter
    }
    if (breakPending) {
        parts.push(BLOCK_BREAK)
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
