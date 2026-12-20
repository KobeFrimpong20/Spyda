import { describe, expect, it } from "vitest"
import { translate } from "./translate.js"

describe("html to markdown", () => {
    it("converts strong tags to bold markdown", () => {
        const result = "<strong>text</strong>"
        expect(translate(result)).toEqual("**text**")
    })
})
