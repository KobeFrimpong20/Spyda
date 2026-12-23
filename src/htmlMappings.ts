import type { HTMLElement, Node } from "node-html-parser"

export interface TranslateContext {
    preformatted?: boolean
}

export type TranslateChildren = (node: Node, ctx?: TranslateContext) => string

export type TagHandler = (
    node: HTMLElement,
    translateChildren: TranslateChildren,
    ctx: TranslateContext,
) => string

function wrap(before: string, after: string): TagHandler {
    return (node, translateChildren) => `${before}${translateChildren(node)}${after}`
}

function block(before: string, after: string): TagHandler {
    return (node, translateChildren) => `${before}${translateChildren(node).trim()}${after}`
}

function literal(text: string): TagHandler {
    return () => text
}

export const BLOCK_TAGS = new Set([
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "P",
    "BLOCKQUOTE",
    "PRE",
    "HR",
    "DIV",
    "SECTION",
    "ARTICLE",
    "MAIN",
    "HEADER",
    "FOOTER",
    "NAV",
    "ASIDE",
    "UL",
    "OL",
    "LI",
    "TABLE",
    "THEAD",
    "TBODY",
    "TFOOT",
    "TR",
    "TD",
    "TH",
    "DL",
    "DT",
    "DD",
    "FIGURE",
    "FIGCAPTION",
    "FORM",
    "FIELDSET",
    "ADDRESS",
    "DETAILS",
    "SUMMARY",
])

export const HTML_HANDLERS: Record<string, TagHandler> = {
    // Inline formatting
    STRONG: wrap("**", "**"),
    B: wrap("**", "**"),
    EM: wrap("*", "*"),
    I: wrap("*", "*"),
    DEL: wrap("~~", "~~"),
    S: wrap("~~", "~~"),
    CODE: (node, translateChildren, ctx) => {
        const content = translateChildren(node)
        return ctx.preformatted ? content : `\`${content}\``
    },

    // Headings
    H1: block("# ", "\n\n"),
    H2: block("## ", "\n\n"),
    H3: block("### ", "\n\n"),
    H4: block("#### ", "\n\n"),
    H5: block("##### ", "\n\n"),
    H6: block("###### ", "\n\n"),

    // Simple block & break elements
    P: block("", "\n\n"),
    BLOCKQUOTE: block("> ", "\n\n"),
    PRE: (node, translateChildren, ctx) => {
        const content = translateChildren(node, { ...ctx, preformatted: true }).replace(/^\r?\n/, "")
        const trailingNewline = content.length === 0 || content.endsWith("\n") ? "" : "\n"
        return `\`\`\`\n${content}${trailingNewline}\`\`\`\n\n`
    },
    BR: literal("\n"),
    HR: literal("---\n\n"),
}
