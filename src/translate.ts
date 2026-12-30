import { parse, HTMLElement, TextNode, type Node } from "node-html-parser"
import { HTML_MAPPINGS, type TagMapping, type TranslateContext } from "./htmlMappings.js"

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

function isDisplayNone(node: Node | undefined): boolean {
    return getMapping(node)?.display === "none"
}

function isBlockElement(node: Node | undefined): boolean {
    return getMapping(node)?.display === "block"
}

function isVisible(node: Node | undefined): boolean {
    return !isDisplayNone(node) && !isWhitespaceText(node)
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

    let markdown = ""
    let prevVisibleIsBlock = false
    for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (isWhitespaceText(child) && (prevVisibleIsBlock || rightIsBlock[i])) {
            continue
        }
        markdown += translateNode(child, ctx)
        if (isVisible(child)) {
            prevVisibleIsBlock = isBlockElement(child)
        }
    }
    return markdown
}

function translateNode(node: Node | null | undefined, ctx: TranslateContext): string {
    if (!node) {
        return ""
    }

    if (node instanceof TextNode) {
        const text = node.textContent ?? ""
        return ctx.preformatted ? text : text.replace(/\s+/g, " ")
    }

    const mapping = getMapping(node)
    if (mapping && node instanceof HTMLElement) {
        return mapping.handler(node, (nextCtx = ctx) => translateChildren(node, nextCtx), ctx)
    }

    return translateChildren(node, ctx)
}
