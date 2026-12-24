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

export function translate(html: string): string {
    const root = parse(html, PARSE_OPTIONS)
    return translateNode(root, {}).trim()
}

function getMapping(node: Node | undefined): TagMapping | undefined {
    if (node instanceof HTMLElement && node.tagName && Object.hasOwn(HTML_MAPPINGS, node.tagName)) {
        return HTML_MAPPINGS[node.tagName]
    }
    return undefined
}

function isBlockElement(node: Node | undefined): boolean {
    return getMapping(node)?.block ?? false
}

function translateChildren(node: Node, ctx: TranslateContext): string {
    let markdown = ""
    const children = node.childNodes
    for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (
            !ctx.preformatted &&
            child instanceof TextNode &&
            /^\s*$/.test(child.textContent ?? "") &&
            (isBlockElement(children[i - 1]) || isBlockElement(children[i + 1]))
        ) {
            continue
        }
        markdown += translateNode(child, ctx)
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
