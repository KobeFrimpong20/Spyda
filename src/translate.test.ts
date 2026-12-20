import { describe, expect, it } from "vitest"
import { translate } from "./translate.js"

describe("html to markdown", () => {
    it("converts html text to markdown", () => {
        const strong = "<strong>text</strong>"
        const em = "<em>text</em>"
        const nested = "<strong><em>first</em>root<em>second</em></strong>"
        const unknown = "<unknown>text</unknown>"
        const noTag = "text"
        expect(translate(strong)).toEqual("**text**")
        expect(translate(em)).toEqual("*text*")
        expect(translate(nested)).toEqual("***first*root*second***")
        expect(translate(unknown)).toEqual("text")
        expect(translate(noTag)).toEqual("text")
    })
})
