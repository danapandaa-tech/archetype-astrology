/** Removes or corrects a stray bold or italic mark that the model left at the end of a paragraph. */
export function tidyMarkdown(text: string) {
  return text
    .split(/(\n\s*\n)/)
    .map((paragraph) => {
      const end = /^([\s\S]*[^\s*])(\*{1,2})(\s*)$/.exec(paragraph);
      if (!end || paragraph.includes("`")) return paragraph;
      const [, body, mark, space] = end as unknown as [string, string, string, string];
      // Bullets also start with a star, and are not emphasis.
      const marks = paragraph.replace(/^\s*\*\s+/gm, "").match(/\*\*|\*/g) ?? [];
      const bold = marks.filter((m) => m === "**").length % 2 === 1;
      const italic = marks.filter((m) => m === "*").length % 2 === 1;
      if (bold && italic) return `${body}${mark === "**" ? "*" : "**"}${space}`;
      return (mark === "**" ? bold : italic) ? `${body}${space}` : paragraph;
    })
    .join("");
}
