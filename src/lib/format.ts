// Small text helpers shared by pages, feeds, and Markdown copies.

export const usd = (n: number) => `$${n.toLocaleString("en-US")}`;

// ["a", "b", "c"] → "a, b, and c" (or "a, b, or c")
export const listText = (items: readonly string[], joiner: "and" | "or" = "and") =>
  new Intl.ListFormat("en-US", { style: "long", type: joiner === "and" ? "conjunction" : "disjunction" }).format(items);

// Headings are in title case (see CLAUDE.md). Data written for running text,
// like career names ("Registered nurse"), goes through this where it's a
// heading. Every word is capitalized, including each part of a hyphenated
// word ("Drop-In"), except short articles, conjunctions, and prepositions,
// which stay lowercase unless they start the heading, end it, or follow a
// colon. Words with capitals already ("IT", "ChatGPT") and file names are kept.
const MINOR_WORDS = new Set(["a", "an", "the", "and", "but", "or", "nor", "for", "so", "yet", "as", "at", "by", "in", "of", "on", "to", "via", "per", "vs"]);

export function titleCase(text: string) {
  const words = text.split(" ");
  return words
    .map((word, i) => {
      const core = word.replace(/^[“"‘'(]+|[”"’'),.:;?!]+$/g, "");
      if (!core || /[A-Z]|\.[a-z]/.test(core.slice(1)) || /^\d/.test(core)) return word;
      const free = i === 0 || i === words.length - 1 || /[:?—]$/.test(words[i - 1]);
      if (!free && MINOR_WORDS.has(core.toLowerCase())) return word.replace(core, core.toLowerCase());
      const capitalized = core
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("-");
      return word.replace(core, capitalized);
    })
    .join(" ");
}
