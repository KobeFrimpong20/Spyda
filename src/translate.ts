import { parse, HTMLElement, TextNode, type Node } from "node-html-parser"
import { HTML_MAPPINGS } from "./htmlMappings.js"

export function translate(html: string): string {
    const root = parse(html)
    return translateNode(root).trim()
}

function translateNode(node: Node | null | undefined): string {
    if (!node) {
        return ""
    }

    if (node instanceof TextNode) {
        return node.textContent ?? ""
    }

    let markdown = ""
    for (const child of node.childNodes) {
        markdown += translateNode(child)
    }

    if (node instanceof HTMLElement) {
        const mapping = HTML_MAPPINGS[node.tagName]
        if (mapping) {
            return `${mapping.before}${markdown}${mapping.after}`
        }
    }
    return markdown
}
