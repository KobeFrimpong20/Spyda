import type { TranslateResult } from "./translate.js"

export function toMarkdownFile(result: TranslateResult): string {
    const { title, description, siteName, markdown } = result
    const fields = Object.entries({ title, description, siteName })
        .filter((entry): entry is [string, string] => entry[1] !== null)
        .map(([key, value]) => `${key}: ${toYamlString(value)}\n`)
        .join("")
    const body = markdown.length > 0 ? `\n${markdown}\n` : ""
    return `---\n${fields}---\n${body}`
}

// A JSON string is a valid double-quoted YAML string, except that YAML wants a
// few more invisible characters escaped. Always quoting keeps values such as
// "yes", "1.0" or "a: b" strings.
function toYamlString(value: string): string {
    return JSON.stringify(value).replace(
        /[\u007f-\u009f\u2028\u2029\ufeff\ufffe\uffff]/g,
        (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
    )
}
