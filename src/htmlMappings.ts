export interface TagMapping {
    before: string
    after: string
}

export const HTML_MAPPINGS: Record<string, TagMapping> = {
    // Inline formatting
    STRONG: { before: "**", after: "**" },
    B: { before: "**", after: "**" },
    EM: { before: "*", after: "*" },
    I: { before: "*", after: "*" },
    DEL: { before: "~~", after: "~~" },
    S: { before: "~~", after: "~~" },
    CODE: { before: "`", after: "`" },

    // Headings
    H1: { before: "# ", after: "\n\n" },
    H2: { before: "## ", after: "\n\n" },
    H3: { before: "### ", after: "\n\n" },
    H4: { before: "#### ", after: "\n\n" },
    H5: { before: "##### ", after: "\n\n" },
    H6: { before: "###### ", after: "\n\n" },

    // Simple block & break elements
    P: { before: "", after: "\n\n" },
    BLOCKQUOTE: { before: "> ", after: "\n\n" },
    PRE: { before: "```\n", after: "\n```\n\n" },
    BR: { before: "\n", after: "" },
    HR: { before: "---\n\n", after: "" },
}
