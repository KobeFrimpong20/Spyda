import { parse, HTMLElement } from "node-html-parser"

const site = "<strong>Hello World</strong>"

export function translate(html: string): string {
    const root = parse(html)
    const firstItem = root.firstChild

    if (firstItem instanceof HTMLElement) {
        return "**" + firstItem.textContent + "**"
    }
    return "Could not parse: " + html
}

console.log(translate(site))
