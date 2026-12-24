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

export interface TagMapping {
    handler: TagHandler
    block: boolean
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
    STRONG: { handler: wrap("**", "**"), block: false },
    B: { handler: wrap("**", "**"), block: false },
    EM: { handler: wrap("*", "*"), block: false },
    I: { handler: wrap("*", "*"), block: false },
    DEL: { handler: wrap("~~", "~~"), block: false },
    S: { handler: wrap("~~", "~~"), block: false },
    CODE: {
        handler: (_, translateChildren, ctx) => {
            const content = translateChildren()
            return ctx.preformatted ? content : `\`${content}\``
        },
        block: false,
    },

    // Headings
    H1: { handler: trimWrap("# ", "\n\n"), block: true },
    H2: { handler: trimWrap("## ", "\n\n"), block: true },
    H3: { handler: trimWrap("### ", "\n\n"), block: true },
    H4: { handler: trimWrap("#### ", "\n\n"), block: true },
    H5: { handler: trimWrap("##### ", "\n\n"), block: true },
    H6: { handler: trimWrap("###### ", "\n\n"), block: true },

    // Block & break elements
    P: { handler: trimWrap("", "\n\n"), block: true },
    BLOCKQUOTE: { handler: trimWrap("> ", "\n\n"), block: true },
    PRE: {
        handler: (_, translateChildren, ctx) => {
            const content = translateChildren({ ...ctx, preformatted: true }).replace(/^\r?\n/, "")
            const trailingNewline = content.length === 0 || content.endsWith("\n") ? "" : "\n"
            return `\`\`\`\n${content}${trailingNewline}\`\`\`\n\n`
        },
        block: true,
    },
    BR: { handler: literal("\n"), block: false },
    HR: { handler: literal("---\n\n"), block: true },

    // Ignored elements
    STYLE: { handler: literal(""), block: true },
    SCRIPT: { handler: literal(""), block: true },
    TITLE: { handler: literal(""), block: true },
}
