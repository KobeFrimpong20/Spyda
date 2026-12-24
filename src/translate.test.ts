import { describe, expect, it } from "vitest"
import { translate } from "./translate.js"

describe("html to markdown", () => {
    const cases = [
        ["<strong>bold</strong>", "**bold**"],
        ["<b>bold</b>", "**bold**"],
        ["<em>italic</em>", "*italic*"],
        ["<i>italic</i>", "*italic*"],
        ["<del>removed</del>", "~~removed~~"],
        ["<s>strike</s>", "~~strike~~"],
        ["<code>const x = 1</code>", "`const x = 1`"],
        ["<h1>Title</h1>", "# Title"],
        ["<h2>Subtitle</h2>", "## Subtitle"],
        ["<h3>Section</h3>", "### Section"],
        ["<p>paragraph</p>", "paragraph"],
        ["<p>first</p><p>second</p>", "first\n\nsecond"],
        ["<h1>Title</h1><p>Body</p>", "# Title\n\nBody"],
        ["<blockquote>quote</blockquote>", "> quote"],
        ["<pre>line 1\nline 2</pre>", "```\nline 1\nline 2\n```"],
        ["line 1<br>line 2", "line 1\nline 2"],
        ["<p>above</p><hr><p>below</p>", "above\n\n---\n\nbelow"],
        ["<strong>bold</strong><em>italic</em>", "**bold***italic*"],
        ["<strong><em>italic and bold</em>bold<em>italic and bold</em></strong>",
            "***italic and bold*bold*italic and bold***"],
        ["", ""],
        ["text", "text"],
        ["<p>\n    Hello\n    <b>world</b>\n</p>", "Hello **world**"],
        ["<p><b>bold</b> <i>italic</i></p>", "**bold** *italic*"],
        ["<pre><code>if (x) {\n    y()\n}</code></pre>", "```\nif (x) {\n    y()\n}\n```"],
        ["<p>first</p>\n<p>second</p>", "first\n\nsecond"],
        ["<div>\n  <h1>Title</h1>\n  <p>Body</p>\n</div>", "# Title\n\nBody"],
        ["<pre><code>x = 1\n</code></pre>", "```\nx = 1\n```"],
        ["<pre>\nline\n</pre>", "```\nline\n```"],
        ["<h1>A</h1>\n<h2>B</h2>", "# A\n\n## B"],
        ["<style>body { color: red; }</style><p>Hello</p>", "Hello"],
        ["<script>console.log('hi')</script><p>Hello</p>", "Hello"],
        ["<title>Page Title</title><p>Hello</p>", "Hello"],
        [
            "<head>\n  <title>Site</title>\n  <style>p { color: blue; }</style>\n</head>\n<body>\n  <p>First</p>\n  <script>a()</script>\n  <script>b()</script>\n  <p>Second</p>\n</body>",
            "First\n\nSecond",
        ],
    ]

    it.each(cases)("converts %s to %s", (html, expected) => {
        expect(translate(html)).toBe(expected)
    })
})
