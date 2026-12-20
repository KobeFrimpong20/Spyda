import { parse, HTMLElement, TextNode, type Node } from "node-html-parser"


export function translate(html: string): string {
    const root = parse(html)
    return translateNode(root.firstChild)
}

function translateNode(node: Node | null | undefined): string {

    if (!(node)) {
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
        if (node.tagName === "STRONG") {
            return `**${markdown}**`
        }
        if (node.tagName === "EM") {
            return `*${markdown}*`
        }
    }
    return markdown
}
