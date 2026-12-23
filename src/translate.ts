import { parse, HTMLElement, TextNode, type Node } from "node-html-parser"
import { BLOCK_TAGS, HTML_HANDLERS, type TranslateContext } from "./htmlMappings.js"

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

function isBlockElement(node: Node | undefined): boolean {
    return node instanceof HTMLElement && BLOCK_TAGS.has(node.tagName)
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

    if (node instanceof HTMLElement && node.tagName && Object.hasOwn(HTML_HANDLERS, node.tagName)) {
        const handler = HTML_HANDLERS[node.tagName]
        if (handler) {
            return handler(node, (target, nextCtx = ctx) => translateChildren(target, nextCtx), ctx)
        }
    }

    return translateChildren(node, ctx)
}
