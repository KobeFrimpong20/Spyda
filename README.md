# 🕷️ Spyda

Spyda is a web crawler that makes the internet legible to agents: it turns web pages into clean Markdown that a language model can read, index and reason over.

## Status

Spyda is in early development. What works today is the core of it: **converting HTML into Markdown**, with a hand-written recursive walker over the parsed DOM. Fetching and crawling pages comes next (see [Roadmap](#roadmap)).

## Usage

```ts
import { translate } from "./src/translate.js"

const result = translate(`
  <html>
    <head><title>Tom &amp; Jerry</title><script>track()</script></head>
    <body>
      <h1>Episodes</h1>
      <p>The <b>first</b> episode aired in 1940.</p>
      <pre><code>const year = 1940
if (year) {
    watch()
}</code></pre>
    </body>
  </html>
`)

result.title    // "Tom & Jerry"
result.markdown
// # Episodes
//
// The **first** episode aired in 1940.
//
// ```
// const year = 1940
// if (year) {
//     watch()
// }
// ```
```

`title` is `null` when the page has no title. The result also has these fields, each `null` when absent:

| Field | Source |
|---|---|
| `description` | `<meta name="description">` |
| `siteName` | `<meta property="og:site_name">` |
| `jsonLd` | array with the parsed content of each `<script type="application/ld+json">`; malformed ones are skipped |

To get the contents of a Markdown file, with `title`, `description` and `siteName` as YAML frontmatter:

```ts
import { toMarkdownFile } from "./src/writer.js"

toMarkdownFile(result)
// ---
// title: "Tom & Jerry"
// ---
//
// # Episodes
// ...
```

It returns a string and doesn't touch the file system.

### Supported elements

| HTML | Markdown |
|---|---|
| `<h1>` … `<h6>` | `#` … `######` |
| `<p>` | paragraph |
| `<strong>`, `<b>` | `**bold**` |
| `<em>`, `<i>` | `*italic*` |
| `<del>`, `<s>` | `~~strikethrough~~` |
| `<code>` | `` `inline code` `` |
| `<a href>` | `[text](href)`, with the href as written |
| `<img src>` | `![alt](src)`, with the src as written |
| `<pre>`, `<pre><code>` | fenced code block, with whitespace kept exactly |
| `<blockquote>` | `> quote`, on every line; nested quotes become `> > quote` |
| `<br>`, `<hr>` | line break, `---` |
| `<ul>`, `<menu>` | `- item`, nested lists indented |
| `<ol>` | `1. item`, counting from `start` |
| `<table>` | GFM pipe table, first row as the header |
| `<table>` with `colspan`, `rowspan` or a nested table | plain text, one paragraph per row |
| `<div>`, `<section>`, `<article>`, `<dt>`, `<dd>` and other structural tags | contents as a separate block |
| unknown tags | contents only |
| `<script>`, `<style>`, `<title>`, `<template>` | dropped from the body |

## Running it

Requires Node.js 20 or later.

```sh
npm install
npm test            # run the test suite in watch mode
npm run test:run    # run it once
npm run typecheck
```

## Design decisions

- **Its own walker instead of a library.** Spyda parses HTML with `node-html-parser` and converts it with its own recursive walk. [Turndown](https://github.com/mixmark-io/turndown) is used only as a reference for checking output.
- **One table of tag handlers.** Every supported tag has a single entry in `src/htmlMappings.ts`: a handler that produces its Markdown, and a `display` mode (`block`, `inline` or `none`). Nothing else in the code keeps its own list of tags, so they can't disagree, and adding a tag means changing one place.
- **Whitespace follows browser rules.** Outside `<pre>`, runs of whitespace collapse to one space, and whitespace-only text between block elements is dropped. When looking for a block neighbour, invisible elements (`display: "none"`) and other whitespace are skipped, so `<p>` tags separated by scripts still come out as clean paragraphs.
- **Recursion that always ends.** A handler receives a `translateChildren()` function already bound to its own element, so it can't recurse into any other node. Every call goes one level deeper into a finite tree, which guarantees the walk ends, for any handler added later too.
- **Linear time.** Deciding which whitespace to drop takes two passes over each element's children. An earlier version searched outward from every whitespace node, which took 10 seconds on 10,000 hidden siblings; it now takes under 20 ms, and a test keeps it that way.
- **Title follows the HTML spec.** The page title is the first `<title>` that isn't inside `<svg>`, `<math>` or `<template>`, with whitespace collapsed and entities decoded. It works on pages with no `<head>` tag.

## Roadmap

- [x] Block handling for `<div>`, `<section>`, `<li>` and other structural tags
- [x] Separate inline content from a following block (`<b>x</b><p>y</p>`)
- [x] Prefix every line of a blockquote with `>`
- [x] Links
- [x] Lists
- [x] Images
- [x] Tables
- [ ] Depth limit for very deeply nested HTML
- [x] Page metadata: `<meta name="description">`, `og:site_name`, JSON-LD
- [x] Writer: Markdown files with frontmatter
- [ ] Fetching and crawling: URL queue, deduplication, retries, rate limits, `robots.txt`
