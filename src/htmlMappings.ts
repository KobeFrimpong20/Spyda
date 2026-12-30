import type { HTMLElement } from "node-html-parser"

export interface TranslateContext {
    preformatted?: boolean
}

export type TranslateChildren = (ctx?: TranslateContext) => string

export type TagHandler = (
    node: HTMLElement,
    translateChildren: TranslateChildren,
    ctx: TranslateContext,
) => string

export type Display = "block" | "inline" | "none"

export interface TagMapping {
    handler: TagHandler
    display: Display
}

function wrap(before: string, after: string): TagHandler {
    return (_, translateChildren) => `${before}${translateChildren()}${after}`
}

function trimWrap(before: string, after: string): TagHandler {
    return (_, translateChildren) => `${before}${translateChildren().trim()}${after}`
}

function literal(text: string): TagHandler {
    return () => text
}

export const HTML_MAPPINGS: Record<string, TagMapping> = {
    // Inline formatting
    STRONG: { handler: wrap("**", "**"), display: "inline" },
    B: { handler: wrap("**", "**"), display: "inline" },
    EM: { handler: wrap("*", "*"), display: "inline" },
    I: { handler: wrap("*", "*"), display: "inline" },
    DEL: { handler: wrap("~~", "~~"), display: "inline" },
    S: { handler: wrap("~~", "~~"), display: "inline" },
    CODE: {
        handler: (_, translateChildren, ctx) => {
            const content = translateChildren()
            return ctx.preformatted ? content : `\`${content}\``
        },
        display: "inline",
    },

    // Headings
    H1: { handler: trimWrap("# ", "\n\n"), display: "block" },
    H2: { handler: trimWrap("## ", "\n\n"), display: "block" },
    H3: { handler: trimWrap("### ", "\n\n"), display: "block" },
    H4: { handler: trimWrap("#### ", "\n\n"), display: "block" },
    H5: { handler: trimWrap("##### ", "\n\n"), display: "block" },
    H6: { handler: trimWrap("###### ", "\n\n"), display: "block" },

    // Block & break elements
    P: { handler: trimWrap("", "\n\n"), display: "block" },
    BLOCKQUOTE: { handler: trimWrap("> ", "\n\n"), display: "block" },
    PRE: {
        handler: (_, translateChildren, ctx) => {
            const content = translateChildren({ ...ctx, preformatted: true }).replace(/^\r?\n/, "")
            const trailingNewline = content.length === 0 || content.endsWith("\n") ? "" : "\n"
            return `\`\`\`\n${content}${trailingNewline}\`\`\`\n\n`
        },
        display: "block",
    },
    BR: { handler: literal("\n"), display: "inline" },
    HR: { handler: literal("---\n\n"), display: "block" },

    // Ignored elements
    STYLE: { handler: literal(""), display: "none" },
    SCRIPT: { handler: literal(""), display: "none" },
    TITLE: { handler: literal(""), display: "none" },
    TEMPLATE: { handler: literal(""), display: "none" },
}
