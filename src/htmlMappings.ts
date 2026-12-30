import type { HTMLElement } from "node-html-parser"

export interface TranslateContext {
    preformatted?: boolean
    // Inside a construct Markdown keeps on one line: blocks add no markers.
    singleLine?: boolean
    // Inside link text: brackets are escaped, and a nested link is only text.
    inLink?: boolean
    // Inside inline code: Markdown syntax isn't interpreted, so none is added.
    inCode?: boolean
    // The list whose items are being translated; unset again inside each item.
    list?: ListState
    inListItem?: boolean
}

// Created by a list for its own items, which update it as they are translated.
export interface ListState {
    nextNumber: number | null // null for bullets
    itemIndent: number // width of the latest item's marker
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

export function collapseWhitespace(text: string): string {
    return text.replace(/\s+/g, " ")
}

export function escapeBrackets(text: string): string {
    return text.replace(/[\\[\]]/g, "\\$&")
}

// Surrounding whitespace, including the breaks of a block inside, stays outside
// the markers: "** x **" isn't bold in Markdown.
function wrapContent(
    content: string,
    before: string,
    after: string,
    format: (text: string) => string = (text) => text,
): string {
    const trimmed = content.trim()
    if (trimmed.length === 0) {
        return content
    }
    const leading = content.slice(0, content.length - content.trimStart().length)
    const trailing = content.slice(content.trimEnd().length)
    return `${leading}${before}${format(trimmed)}${after}${trailing}`
}

function wrap(before: string, after: string): TagHandler {
    return (_, translateChildren) => wrapContent(translateChildren(), before, after)
}

function trimWrap(before: string, after: string): TagHandler {
    return (_, translateChildren) => `${before}${translateChildren().trim()}${after}`
}

function prefixLines(text: string, prefix: string): string {
    return text.split("\n").map((line) => prefix + line).join("\n")
}

// A tag that only groups content: no markers of its own, just a block boundary.
// Inside <pre> it adds nothing, so preformatted text stays exact.
const structural: TagMapping = {
    handler: (_, translateChildren, ctx) => {
        const content = translateChildren()
        if (ctx.preformatted) {
            return content
        }
        const trimmed = content.trim()
        return trimmed.length > 0 ? `${trimmed}\n\n` : ""
    },
    display: "block",
}

// For blocks whose markers only work at the start of a line.
function blockMarkers(handler: TagHandler): TagHandler {
    return (node, translateChildren, ctx) =>
        ctx.preformatted || ctx.singleLine ? translateChildren() : handler(node, translateChildren, ctx)
}

function indentLines(text: string, width: number): string {
    const indent = " ".repeat(width)
    return text.split("\n").map((line) => (line === "" ? line : indent + line)).join("\n")
}

function parseStart(start: string | undefined): number {
    // Markdown numbers can't be negative or have more than nine digits.
    const digits = /^\s*\+?(\d+)/.exec(start ?? "")?.[1]
    return digits !== undefined && digits.length <= 9 ? Number(digits) : 1
}

function list(ordered: boolean): TagMapping {
    return {
        handler: blockMarkers((node, translateChildren, ctx) => {
            const start = ordered ? parseStart(node.getAttribute("start")) : null
            const content = translateChildren({ ...ctx, list: { nextNumber: start, itemIndent: 0 } })
                .replace(/^\n+/, "")
                .trimEnd()
            if (content.length === 0) {
                return ""
            }
            // Directly under text, a numbered list is only recognised if it starts at 1.
            const tightBreak = start === null || start === 1 ? "\n" : "\n\n"
            if (ctx.list) {
                // <ul> directly inside <ul>: browsers show it nested under the previous item.
                return `${tightBreak}${indentLines(content, ctx.list.itemIndent)}\n`
            }
            return `${ctx.inListItem ? tightBreak : ""}${content}\n\n`
        }),
        display: "block",
    }
}

const listItem: TagMapping = {
    handler: blockMarkers((_, translateChildren, ctx) => {
        const number = ctx.list?.nextNumber ?? null
        if (ctx.list && number !== null) {
            ctx.list.nextNumber = number + 1
        }
        const content = translateChildren({ ...ctx, list: undefined, inListItem: true }).trim()
        if (content.length === 0) {
            return "\n"
        }
        const marker = number === null ? "- " : `${number}. `
        if (ctx.list) {
            ctx.list.itemIndent = marker.length
        }
        return `\n${marker}${indentLines(content, marker.length).trimStart()}\n`
    }),
    display: "block",
}

function formatDestination(url: string): string {
    // Browsers drop newlines and tabs in URLs. A space needs the <...> form.
    const cleaned = url.replace(/[\t\r\n]/g, "")
    return /\s/.test(cleaned)
        ? `<${cleaned.replace(/[\\<>]/g, "\\$&")}>`
        : cleaned.replace(/[\\<>()]/g, "\\$&")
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
            const content = translateChildren({ ...ctx, inCode: true })
            return ctx.preformatted ? content : `\`${content}\``
        },
        display: "inline",
    },
    A: {
        handler: (node, translateChildren, ctx) => {
            const href = node.getAttribute("href")?.trim()
            if (!href || ctx.preformatted || ctx.inCode || ctx.inLink) {
                return translateChildren()
            }
            const content = translateChildren({ ...ctx, inLink: true, singleLine: true })
            return wrapContent(content, "[", `](${formatDestination(href)})`, collapseWhitespace)
        },
        display: "inline",
    },
    IMG: {
        handler: (node, _, ctx) => {
            const src = node.getAttribute("src")?.trim()
            if (!src || ctx.preformatted || ctx.inCode) {
                return ""
            }
            const alt = escapeBrackets(collapseWhitespace(node.getAttribute("alt") ?? "").trim())
            return `![${alt}](${formatDestination(src)})`
        },
        display: "inline",
    },

    // Headings
    H1: { handler: blockMarkers(trimWrap("# ", "\n\n")), display: "block" },
    H2: { handler: blockMarkers(trimWrap("## ", "\n\n")), display: "block" },
    H3: { handler: blockMarkers(trimWrap("### ", "\n\n")), display: "block" },
    H4: { handler: blockMarkers(trimWrap("#### ", "\n\n")), display: "block" },
    H5: { handler: blockMarkers(trimWrap("##### ", "\n\n")), display: "block" },
    H6: { handler: blockMarkers(trimWrap("###### ", "\n\n")), display: "block" },

    // Block & break elements
    P: { handler: trimWrap("", "\n\n"), display: "block" },
    BLOCKQUOTE: {
        handler: blockMarkers((_, translateChildren) => {
            const trimmed = translateChildren().trim()
            return trimmed.length > 0 ? `${prefixLines(trimmed, "> ")}\n\n` : ""
        }),
        display: "block",
    },
    PRE: {
        handler: blockMarkers((_, translateChildren, ctx) => {
            const content = translateChildren({ ...ctx, preformatted: true }).replace(/^\r?\n/, "")
            const trailingNewline = content.length === 0 || content.endsWith("\n") ? "" : "\n"
            return `\`\`\`\n${content}${trailingNewline}\`\`\`\n\n`
        }),
        display: "block",
    },
    BR: { handler: literal("\n"), display: "inline" },
    HR: { handler: blockMarkers(literal("---\n\n")), display: "block" },

    // Lists
    UL: list(false),
    MENU: list(false),
    OL: list(true),
    LI: listItem,

    // Structural elements
    HTML: structural,
    HEAD: structural,
    BODY: structural,
    DIV: structural,
    SECTION: structural,
    ARTICLE: structural,
    ASIDE: structural,
    HEADER: structural,
    FOOTER: structural,
    MAIN: structural,
    NAV: structural,
    SEARCH: structural,
    HGROUP: structural,
    ADDRESS: structural,
    FIGURE: structural,
    FIGCAPTION: structural,
    DETAILS: structural,
    SUMMARY: structural,
    DIALOG: structural,
    FORM: structural,
    FIELDSET: structural,
    LEGEND: structural,
    DL: structural,
    DT: structural,
    DD: structural,

    // Ignored elements
    STYLE: { handler: literal(""), display: "none" },
    SCRIPT: { handler: literal(""), display: "none" },
    TITLE: { handler: literal(""), display: "none" },
    TEMPLATE: { handler: literal(""), display: "none" },
}
