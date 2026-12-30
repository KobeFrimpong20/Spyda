import TurndownService from "turndown"
import { describe, expect, it } from "vitest"
import { translate } from "./translate.js"

const turndown = new TurndownService({
    headingStyle: "atx",
    hr: "---",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    emDelimiter: "*",
})

describe("matches Turndown", () => {
    const cases = [
        // Structural tags
        "<div>a</div><div>b</div>",
        "<section><h2>a</h2><div>b</div></section>",
        "<div>a</div>\n<div></div>\n<div>b</div>",
        "<main><div><div>a</div></div><div>b</div></main>",
        "<p>a <my-tag>b</my-tag></p>",
        // Inline content next to blocks
        "<b>x</b><p>y</p>",
        "x <p>y</p> z",
        "<div><b>x</b><div>y</div>z</div>",
        "<p>x</p><p></p><p> </p><p>y</p>",
        "a<b> b </b>c",
        // Blockquotes
        "<blockquote><p>a</p><p>b</p></blockquote>",
        "<blockquote>a<blockquote>b</blockquote></blockquote>",
        "<blockquote><pre><code>  a\n\n    b</code></pre></blockquote>",
    ]

    it.each(cases)("%s", (html) => {
        expect(translate(html).markdown).toBe(turndown.turndown(html))
    })
})

describe("differs from Turndown on purpose", () => {
    const cases: Array<[string, string, string]> = [
        ["scripts are dropped, not kept as text", "<div>a</div><script>x()</script><div>b</div>", "a\n\nb"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
        expect(turndown.turndown(html)).not.toBe(expected)
    })
})
