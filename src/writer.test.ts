import { describe, expect, it } from "vitest"
import { translate, type TranslateResult } from "./translate.js"
import { toMarkdownFile } from "./writer.js"

function result(fields: Partial<TranslateResult>): TranslateResult {
    return { title: null, description: null, siteName: null, jsonLd: null, markdown: "body", ...fields }
}

describe("markdown file with frontmatter", () => {
    it("writes all fields", () => {
        expect(toMarkdownFile(result({ title: "T", description: "D", siteName: "S" }))).toBe(
            `---\ntitle: "T"\ndescription: "D"\nsiteName: "S"\n---\n\nbody\n`,
        )
    })

    it("omits null fields and leaves out jsonLd", () => {
        expect(toMarkdownFile(result({ description: "D", jsonLd: [{ a: 1 }] }))).toBe(`---\ndescription: "D"\n---\n\nbody\n`)
    })

    it("keeps an empty frontmatter block, so a body starting with --- isn't read as one", () => {
        expect(toMarkdownFile(result({ markdown: "---\n\na\n\n---" }))).toBe("---\n---\n\n---\n\na\n\n---\n")
    })

    it("handles an empty body", () => {
        expect(toMarkdownFile(result({ title: "T", markdown: "" }))).toBe(`---\ntitle: "T"\n---\n`)
    })

    const values: Array<[string, string, string]> = [
        ["colon", "a: b", `"a: b"`],
        ["double quotes", `say "hi"`, String.raw`"say \"hi\""`],
        ["single quotes", "it's", `"it's"`],
        ["newline", "a\nb", String.raw`"a\nb"`],
        ["frontmatter delimiter", "a\n---\nb", String.raw`"a\n---\nb"`],
        ["backslash", "C:\\new", String.raw`"C:\\new"`],
        ["comment sign", "a # b", `"a # b"`],
        ["looks like a boolean", "yes", `"yes"`],
        ["looks like a number", "1.0", `"1.0"`],
        ["emoji and accents stay readable", "🕷️ é", `"🕷️ é"`],
        ["control and separator characters", "\u0007\u0085\u2028", String.raw`"\u0007\u0085\u2028"`],
    ]

    it.each(values)("escapes: %s", (_name, value, expected) => {
        expect(toMarkdownFile(result({ title: value }))).toBe(`---\ntitle: ${expected}\n---\n\nbody\n`)
    })

    it("works on a translated page", () => {
        const html = `<head><title>Tom &amp; Jerry: "Home"</title>
            <meta property="og:site_name" content="Toons"></head><body><h1>Episodes</h1><p>a</p></body>`
        expect(toMarkdownFile(translate(html))).toBe(
            String.raw`---
title: "Tom & Jerry: \"Home\""
siteName: "Toons"
---

# Episodes

a
`,
        )
    })
})
