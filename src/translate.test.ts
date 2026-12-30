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
        ["<p>one<span>\n  <script>track()</script>\n  two</span></p>", "one  two"],
        ["<template><p>Hidden</p></template><p>Visible</p>", "Visible"],
    ]

    it.each(cases)("converts %s to %s", (html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("structural tags", () => {
    const cases: Array<[string, string, string]> = [
        ["separates sibling divs", "<div>a</div><div>b</div>", "a\n\nb"],
        ["separates sections and articles", "<section>a</section><article>b</article>", "a\n\nb"],
        ["separates definition lists", "<dl><dt>term</dt><dd>meaning</dd></dl>", "term\n\nmeaning"],
        ["does not stack blank lines when nested", "<main><div><div>a</div></div><div>b</div></main>", "a\n\nb"],
        ["adds nothing for empty tags", "<div>a</div><div></div><div> \n </div><div>b</div>", "a\n\nb"],
        ["drops whitespace between tags", "<div>a</div>\n   \n<div>b</div>", "a\n\nb"],
        [
            "drops whitespace around invisible siblings",
            "<div>a</div>\n<script>x()</script>\n<style>p{}</style>\n<div>b</div>",
            "a\n\nb",
        ],
        ["trims whitespace inside", "<div>\n  a <b>b</b>\n</div>", "a **b**"],
        ["keeps the page body", "<html>\n<head><title>T</title></head>\n<body>\n<p>a</p>\n</body>\n</html>", "a"],
        ["passes unknown tags through", "<p>a <my-tag>b <b>c</b></my-tag></p>", "a b **c**"],
        ["adds nothing inside pre", "<pre><div>  a\n</div><div>  b</div></pre>", "```\n  a\n  b\n```"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("inline content next to blocks", () => {
    const cases: Array<[string, string, string]> = [
        ["inline then block", "<b>x</b><p>y</p>", "**x**\n\ny"],
        ["text then block", "x<p>y</p>", "x\n\ny"],
        ["block then inline", "<p>x</p><b>y</b>", "x\n\n**y**"],
        ["block then text on a new line", "<p>x</p>\n  y", "x\n\ny"],
        ["every block type", "a<h2>b</h2>c<blockquote>d</blockquote>e<hr>f<pre>g</pre>h",
            "a\n\n## b\n\nc\n\n> d\n\ne\n\n---\n\nf\n\n```\ng\n```\n\nh"],
        ["nested in a container", "<div><b>x</b><div>y</div>z</div>", "**x**\n\ny\n\nz"],
        ["whitespace in between", "<b>x</b> \n <p>y</p>", "**x**\n\ny"],
        ["trailing space in the text", "x <p>y</p>", "x\n\ny"],
        ["invisible siblings in between", "<b>x</b>\n<script>s()</script>\n<style>p{}</style><p>y</p>", "**x**\n\ny"],
        ["an empty block still breaks the line", "x<p></p>y", "x\n\ny"],
        ["empty blocks do not stack blank lines", "<p>x</p><p></p><p> </p><p>y</p>", "x\n\ny"],
        ["empty inline in between", "<p>x</p><b></b><p>y</p>", "x\n\ny"],
        ["a line break before a block adds nothing", "x<br><p>y</p>", "x\n\ny"],
        ["line breaks between text are kept", "x<br><br>y", "x\n\ny"],
        ["block inside an unknown tag", "x<my-card><p>y</p></my-card>z", "x\n\ny\n\nz"],
        ["neighbouring unknown tags with blocks", "<my-card><p>x</p></my-card> <my-card><p>y</p></my-card>", "x\n\ny"],
        ["block inside bold", "x<b><p>y</p></b>z", "x\n\n**y**\n\nz"],
        ["spaces stay outside bold", "a<b> b </b>c", "a **b** c"],
        ["pre content is untouched", "x<pre>\n\n  a\n\n\n</pre>y", "x\n\n```\n\n  a\n\n\n```\n\ny"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("blockquotes", () => {
    const cases: Array<[string, string, string]> = [
        ["prefixes the blank line between paragraphs", "<blockquote><p>a</p><p>b</p></blockquote>", "> a\n> \n> b"],
        ["prefixes lines split by <br>", "<blockquote>a<br>b</blockquote>", "> a\n> b"],
        ["nests", "<blockquote>a<blockquote>b</blockquote></blockquote>", "> a\n> \n> > b"],
        ["nests three levels", "<blockquote><blockquote><blockquote>a<p>b</p></blockquote></blockquote></blockquote>",
            "> > > a\n> > > \n> > > b"],
        ["prefixes code blocks and keeps their whitespace", "<blockquote><pre>  a\n\n    b</pre></blockquote>",
            "> ```\n>   a\n> \n>     b\n> ```"],
        ["separates from what surrounds it", "a<blockquote>b</blockquote>c", "a\n\n> b\n\nc"],
        ["keeps neighbouring quotes apart", "<blockquote>a</blockquote>\n<blockquote>b</blockquote>", "> a\n\n> b"],
        ["empty quote gives nothing", "<p>a</p><blockquote> \n </blockquote><p>b</p>", "a\n\nb"],
        ["quote with only invisible content gives nothing", "<blockquote><script>x()</script></blockquote>", ""],
        ["whitespace and invisible siblings inside",
            "<blockquote>\n  <p>a</p>\n  <script>x()</script>\n  <p>b</p>\n</blockquote>", "> a\n> \n> b"],
        ["adds nothing inside pre", "<pre>a\n<blockquote>  b</blockquote></pre>", "```\na\n  b\n```"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("links", () => {
    const cases: Array<[string, string, string]> = [
        ["absolute", `<a href="https://a.com/b?c=1&amp;d=2">x</a>`, "[x](https://a.com/b?c=1&d=2)"],
        ["relative stays as written", `<a href="../b#c">x</a>`, "[x](../b#c)"],
        ["no href gives the text", `<a name="top">x [1]</a>`, "x [1]"],
        ["empty href gives the text", `<a href=" ">x</a>`, "x"],
        ["empty text gives nothing", `a<a href="/b"></a>c`, "ac"],
        ["whitespace-only text gives the whitespace", `a<a href="/b"> <script>x()</script></a>c`, "a c"],
        ["formatting inside", `<a href="/b">x <b>y</b></a>`, "[x **y**](/b)"],
        ["formatting outside", `<b><a href="/b">x</a></b>`, "**[x](/b)**"],
        ["spaces stay outside the brackets", `a<a href="/b"> x </a>c`, "a [x](/b) c"],
        ["escapes brackets in text", `<a href="/b">a [1] b]</a>`, "[a \\[1\\] b\\]](/b)"],
        ["escapes backslashes in text", `<a href="/b">C:\\</a>`, "[C:\\\\](/b)"],
        ["code in a link is not escaped", `<a href="/b"><code>a[0]</code></a>`, "[`a[0]`](/b)"],
        ["escapes parentheses in href", `<a href="/a_(b)">x</a>`, "[x](/a_\\(b\\))"],
        ["wraps an href with spaces", `<a href="/a b(c)>">x</a>`, "[x](</a b(c)\\>>)"],
        ["removes newlines from href", `<a href="/a\n/b">x</a>`, "[x](/a/b)"],
        ["whitespace and invisible siblings between links",
            `<a href="/a">a</a>\n<script>x()</script><a href="/b">b</a>`, "[a](/a) [b](/b)"],
        ["blocks inside become one line", `<a href="/b"><h3>Title</h3>\n<p>Some<br>text</p></a>`, "[Title Some text](/b)"],
        ["links around blocks stay apart", `<a href="/a"><div>a</div></a><a href="/b"><div>b</div></a>`,
            "[a](/a)\n\n[b](/b)"],
        ["quote, rule and pre markers are dropped inside",
            `<a href="/b"><blockquote>a</blockquote><hr><pre>b\nc</pre></a>`, "[a b c](/b)"],
        ["nested link is only text", `<a href="/a">a <span><a href="/b">b</a></span></a>`, "[a b](/a)"],
        ["in a heading", `<h2><a href="/b">x</a></h2>`, "## [x](/b)"],
        ["only text inside pre", `<pre>a <a href="/b">[b]</a></pre>`, "```\na [b]\n```"],
        ["only text inside code", `<code><a href="/b">b[]</a></code>`, "`b[]`"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("lists", () => {
    const cases: Array<[string, string, string]> = [
        ["unordered", "<ul><li>a</li><li>b</li></ul>", "- a\n- b"],
        ["ordered", "<ol><li>a</li><li>b</li></ol>", "1. a\n2. b"],
        ["start attribute", `<ol start="9"><li>a</li><li>b</li></ol>`, "9. a\n10. b"],
        ["start at zero", `<ol start="0"><li>a</li></ol>`, "0. a"],
        ["invalid start falls back to 1", `<ol start="x"><li>a</li></ol>`, "1. a"],
        ["negative start falls back to 1", `<ol start="-3"><li>a</li></ol>`, "1. a"],
        ["nested unordered", "<ul><li>a<ul><li>b<ul><li>c</li></ul></li></ul></li><li>d</li></ul>",
            "- a\n  - b\n    - c\n- d"],
        ["nested in ordered lines up with the text", `<ol start="10"><li>a<ul><li>b</li></ul></li><li>c</li></ol>`,
            "10. a\n    - b\n11. c"],
        ["each ordered list counts on its own", "<ol><li>a<ol><li>b</li><li>c</li></ol></li><li>d</li></ol>",
            "1. a\n   1. b\n   2. c\n2. d"],
        ["nested list not starting at 1 needs a blank line", `<ul><li>a<ol start="3"><li>b</li></ol></li></ul>`,
            "- a\n\n  3. b"],
        ["text after a nested list stays in the item", "<ul><li>a<ul><li>b</li></ul>c</li></ul>", "- a\n  - b\n\n  c"],
        ["list directly inside a list", "<ul><li>a</li><ul><li>b</li><li>c</li></ul><li>d</li></ul>",
            "- a\n  - b\n  - c\n- d"],
        ["one paragraph per item stays tight", "<ul><li><p>a</p></li><li><p>b</p></li></ul>", "- a\n- b"],
        ["several paragraphs stay in the item", "<ul><li><p>a</p><p>b</p></li><li>c</li></ul>", "- a\n\n  b\n- c"],
        ["line break stays in the item", "<ul><li>a<br>b</li></ul>", "- a\n  b"],
        ["code block stays in the item, content exact", "<ol><li>a<pre>  x\n\n    y</pre></li></ol>",
            "1. a\n\n   ```\n     x\n\n       y\n   ```"],
        ["blockquote in an item", "<ul><li><blockquote><p>a</p><p>b</p></blockquote></li></ul>", "- > a\n  > \n  > b"],
        ["list in a blockquote", "<blockquote><ul><li>a<ul><li>b</li></ul></li></ul></blockquote>", "> - a\n>   - b"],
        ["empty list gives nothing", "<p>a</p><ul> </ul><ul><li></li></ul><p>b</p>", "a\n\nb"],
        ["empty items are left out but keep their number", "<ol><li>a</li><li> </li><li>c</li></ol>", "1. a\n3. c"],
        ["whitespace and invisible siblings between items",
            "<ul>\n  <li>a</li>\n  <script>x()</script>\n  <style>p{}</style>\n  <li>\n    b\n  </li>\n</ul>", "- a\n- b"],
        ["omitted closing tags", "<ul><li>a<li>b</ul>", "- a\n- b"],
        ["separates from what surrounds it", "a<ul><li>b</li></ul>c", "a\n\n- b\n\nc"],
        ["other content directly in the list keeps its place", "<ul><h3>x</h3><li>a</li><h3>y</h3><li>b</li></ul>",
            "### x\n\n- a\n\n### y\n\n- b"],
        ["item outside a list", "<li>a</li><li>b</li>", "- a\n- b"],
        ["links in items", `<ul><li><a href="/a">a</a></li><li><a href="/b">b</a></li></ul>`, "- [a](/a)\n- [b](/b)"],
        ["becomes text inside a link", `<a href="/b"><ul><li>a</li><li>b</li></ul></a>`, "[a b](/b)"],
        ["adds nothing inside pre", "<pre><ul><li>a\n</li><li>b</li></ul></pre>", "```\na\nb\n```"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("images", () => {
    const cases: Array<[string, string, string]> = [
        ["alt and src", `<img src="/a.png" alt="A cat">`, "![A cat](/a.png)"],
        ["missing alt", `<img src="/a.png">`, "![](/a.png)"],
        ["empty alt", `<img src="/a.png" alt>`, "![](/a.png)"],
        ["missing src is dropped", `<p>a</p><img alt="x"><p>b</p>`, "a\n\nb"],
        ["empty src is dropped", `<img src=" " alt="x">`, ""],
        ["decodes entities", `<img src="/a?b=1&amp;c=2" alt="Tom &amp; Jerry">`, "![Tom & Jerry](/a?b=1&c=2)"],
        ["escapes brackets and parentheses", `<img src="/a_(b).png" alt="[a] b">`, "![\\[a\\] b](/a_\\(b\\).png)"],
        ["src with spaces", `<img src="/a b.png" alt="x">`, "![x](</a b.png>)"],
        ["alt over several lines becomes one", `<img src="/a.png" alt=" a\n\n b ">`, "![a b](/a.png)"],
        ["inline with text", `<p>a <img src="/b.png" alt="b"> c</p>`, "a ![b](/b.png) c"],
        ["next to a block", `<img src="/a.png" alt="a"><p>b</p>`, "![a](/a.png)\n\nb"],
        ["whitespace and invisible siblings in between",
            `<img src="/a.png">\n<script>x()</script><img src="/b.png">`, "![](/a.png) ![](/b.png)"],
        ["inside a link", `<a href="/b"><img src="/a.png" alt="[a]"></a>`, "[![\\[a\\]](/a.png)](/b)"],
        ["link around a dropped image gives nothing", `<a href="/b"><img alt="a"></a>`, ""],
        ["nested in a figure in a list", `<ul><li><figure><img src="/a.png" alt="a"><figcaption>b</figcaption></figure></li></ul>`,
            "- ![a](/a.png)\n\n  b"],
        ["adds nothing inside pre", `<pre>a<img src="/b.png">c</pre>`, "```\nac\n```"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("tables", () => {
    const cases: Array<[string, string, string]> = [
        ["thead and tbody",
            "<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>",
            "| A | B |\n| --- | --- |\n| 1 | 2 |"],
        ["first row is the header without thead", "<table><tr><td>A</td></tr><tr><td>1</td></tr></table>",
            "| A |\n| --- |\n| 1 |"],
        ["header only", "<table><tr><th>A</th><th>B</th></tr></table>", "| A | B |\n| --- | --- |"],
        ["whitespace and invisible siblings between rows and cells",
            "<table>\n <script>x()</script>\n <tr>\n  <th>A</th>\n  <style>p{}</style>\n  <th> B </th>\n </tr>\n <tr>\n  <td>1</td>\n  <td>2</td>\n </tr>\n</table>",
            "| A | B |\n| --- | --- |\n| 1 | 2 |"],
        ["omitted closing tags", "<table><tr><th>A<th>B<tr><td>1<td>2</table>", "| A | B |\n| --- | --- |\n| 1 | 2 |"],
        ["empty cells keep their column", "<table><tr><th></th><th>B</th></tr><tr><td>1</td><td></td></tr></table>",
            "|  | B |\n| --- | --- |\n| 1 |  |"],
        ["a short row is left short", "<table><tr><th>A</th><th>B</th></tr><tr><td>1</td></tr></table>",
            "| A | B |\n| --- | --- |\n| 1 |"],
        ["a short header is padded", "<table><tr><th>A</th></tr><tr><td>1</td><td>2</td></tr></table>",
            "| A |  |\n| --- | --- |\n| 1 | 2 |"],
        ["escapes pipes, also in code", "<table><tr><th>a|b</th><th><code>c|d</code></th></tr></table>",
            "| a\\|b | `c\\|d` |\n| --- | --- |"],
        ["escapes a pipe after a backslash", "<table><tr><th>a\\|b \\c</th></tr></table>", "| a\\\\\\|b \\c |\n| --- |"],
        ["inline formatting, links and images",
            `<table><tr><th><b>a</b></th><th><a href="/b">b</a></th><th><img src="/c.png"></th></tr></table>`,
            "| **a** | [b](/b) | ![](/c.png) |\n| --- | --- | --- |"],
        ["blocks in a cell become one line",
            "<table><tr><th><h3>a</h3><p>b<br>c</p><ul><li>d</li><li>e</li></ul></th></tr></table>", "| a b c d e |\n| --- |"],
        ["caption goes above", "<table><caption>C</caption><tr><th>A</th></tr></table>", "C\n\n| A |\n| --- |"],
        ["separates from what surrounds it", "a<table><tr><th>b</th></tr></table>c", "a\n\n| b |\n| --- |\n\nc"],
        ["empty table gives nothing", "<p>a</p><table></table><table><tr><td> </td></tr></table><p>b</p>", "a\n\nb"],
        ["in a list item", "<ul><li>a<table><tr><th>b</th></tr></table></li></ul>", "- a\n\n  | b |\n  | --- |"],
        ["colspan falls back to text per row",
            `<table><tr><th colspan="2">A</th></tr><tr><td>1 <p>x</p></td><td>2|3</td></tr></table>`, "A\n\n1 x 2|3"],
        ["rowspan falls back to text per row",
            `<table><tr><td rowspan="2">A</td><td>1</td></tr><tr><td>2</td></tr></table>`, "A 1\n\n2"],
        ["a span of 1 is a normal cell", `<table><tr><td colspan="1" rowspan="1">A</td></tr></table>`, "| A |\n| --- |"],
        ["nested table falls back to text, every row kept apart",
            "<table><tr><td>a</td><td><table><tr><td>b</td><td>c</td></tr><tr><td>d</td></tr></table></td></tr><tr><td>e</td><td>f</td></tr></table>",
            "a\n\nb c\n\nd\n\ne f"],
        ["becomes text inside a link", `<a href="/x"><table><tr><td>a</td><td>b</td></tr></table></a>`, "[a b](/x)"],
        ["cells outside a table are blocks", "<my-table><tr><td>a</td><td>b</td></tr></my-table>", "a\n\nb"],
        ["adds nothing inside pre", "<pre><table><tr><td>a </td><td>b</td></tr></table></pre>", "```\na b\n```"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).markdown).toBe(expected)
    })
})

describe("title extraction", () => {
    const cases: Array<[string, string, string | null]> = [
        ["normal title", "<title>My Page</title><p>Body</p>", "My Page"],
        ["title inside head", "<html><head><title>Head Title</title></head><body><p>Body</p></body></html>", "Head Title"],
        ["title outside head", "<body><title>Body Title</title><p>Body</p></body>", "Body Title"],
        ["no title returns null", "<p>Just a paragraph</p>", null],
        ["ignores svg title", "<svg><title>Icon</title></svg><p>Body</p>", null],
        ["ignores svg title before real title", "<svg><title>Icon</title></svg><title>Real Title</title>", "Real Title"],
        ["ignores math title", "<math><title>Formula</title></math>", null],
        ["ignores template title", "<template><title>Template Title</title></template>", null],
        ["keeps only the first title", "<title>First Title</title><title>Second Title</title>", "First Title"],
        ["empty title returns null", "<title></title><p>Body</p>", null],
        ["whitespace-only title returns null", "<title>   \n\t  </title><p>Body</p>", null],
        ["collapses and trims whitespace", "<title>\n  My   Page\n\tTitle  \n</title>", "My Page Title"],
        ["decodes entities in title", "<title>Tom &amp; Jerry</title>", "Tom & Jerry"],
    ]

    it.each(cases)("%s", (_name, html, expected) => {
        expect(translate(html).title).toBe(expected)
    })
})

describe("metadata extraction", () => {
    const metaCases: Array<[string, string, string | null]> = [
        ["present", `<head>\n<script>x()</script>\n<meta name="description" content="A page"></head>`, "A page"],
        ["absent", `<meta name="keywords" content="a">`, null],
        ["empty content", `<meta name="description" content=" ">`, null],
        ["no content attribute", `<meta name="description">`, null],
        ["skips an empty one", `<meta name="description" content=""><meta name="description" content="b">`, "b"],
        ["keeps the first", `<meta name="description" content="a"><meta name="description" content="b">`, "a"],
        ["any letter case", `<META NAME="Description" CONTENT="a">`, "a"],
        ["decodes entities and collapses whitespace", `<meta name="description" content=" Tom &amp;\n  Jerry ">`, "Tom & Jerry"],
        ["ignores templates", `<template><meta name="description" content="a"></template>`, null],
    ]

    it.each(metaCases)("description: %s", (_name, html, expected) => {
        expect(translate(html).description).toBe(expected)
    })

    it.each(metaCases)("siteName: %s", (_name, html, expected) => {
        const ogHtml = html.replace(/name="description"/gi, `property="og:site_name"`)
        expect(translate(ogHtml).siteName).toBe(expected)
    })

    const ld = (json: string) => `<script type="application/ld+json">${json}</script>`
    const jsonLdCases: Array<[string, string, object[] | null]> = [
        ["absent", "<script>x()</script>", null],
        ["one block", ld(`\n{"@type": "Article", "name": "a <b> &amp; c"}\n`), [{ "@type": "Article", name: "a <b> &amp; c" }]],
        ["several blocks", ld(`{"a":1}`) + "\n" + ld(`[{"b":2}]`), [{ a: 1 }, [{ b: 2 }]]],
        ["malformed", ld(`{"a":`), null],
        ["empty", ld(""), null],
        ["malformed next to valid", ld("{,}") + ld(`{"a":1}`), [{ a: 1 }]],
        ["not an object", ld("null") + ld("42"), null],
        ["type with parameters", `<script type="Application/LD+JSON; charset=utf-8">{"a":1}</script>`, [{ a: 1 }]],
        ["ignores templates", `<template>${ld(`{"a":1}`)}</template>`, null],
    ]

    it.each(jsonLdCases)("jsonLd: %s", (_name, html, expected) => {
        expect(translate(html).jsonLd).toEqual(expected)
    })

    it("leaves title and markdown alone", () => {
        const html = `<head><title>T</title><meta name="description" content="d">${ld(`{"a":1}`)}</head><body><p>x</p></body>`
        expect(translate(html)).toMatchObject({ title: "T", markdown: "x" })
    })
})

describe("performance", () => {
    it("handles 10,000 hidden siblings in linear time", () => {
        const html = `<p>First</p>${"\n<script></script>".repeat(10_000)}\n<p>Second</p>`
        const start = performance.now()
        const result = translate(html)
        const elapsedMs = performance.now() - start

        expect(result.markdown).toBe("First\n\nSecond")
        expect(elapsedMs).toBeLessThan(1000)
    })

    it("joins 20,000 inline and block siblings in linear time", () => {
        const html = `<b>x</b><p>${"y".repeat(500)}</p>`.repeat(20_000)
        const start = performance.now()
        translate(html)
        expect(performance.now() - start).toBeLessThan(2000)
    })

    it("does not let one wide table row widen all the others", () => {
        const wideRow = `<tr>${"<td>a</td>".repeat(5_000)}</tr>`
        const html = `<table>${wideRow}${"<tr><td>a</td></tr>".repeat(5_000)}</table>`
        expect(translate(html).markdown.length).toBeLessThan(html.length)
    })
})
