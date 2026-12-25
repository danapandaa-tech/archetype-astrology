import { expect, it } from "vitest";
import { tidyMarkdown } from "@/lib/tidy-markdown";

it.each([
  ["**Quantum Inquiry:** Is it a need for validation?**", "**Quantum Inquiry:** Is it a need for validation?"],
  ["A plain question?**\n\nNext **part**", "A plain question?\n\nNext **part**"],
  ["*A question?**", "*A question?*"],
  ["**A title*", "**A title**"],
  ["A plain question?*", "A plain question?"],
])("cleans %j", (raw, clean) => expect(tidyMarkdown(raw)).toBe(clean));

it.each([
  "**Bold** and *italic*", "***Both***", "**Bold over\ntwo lines**", "* one\n* two **bold**", "Still typing **bo", "Still typing **", "`a**`",
])("leaves %j alone", (text) => expect(tidyMarkdown(text)).toBe(text));
