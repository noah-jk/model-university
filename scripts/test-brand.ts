// Tests for the brand foundations (#72): every text and surface pair the site
// uses has enough contrast in both themes, and the fonts and textures the
// browser downloads stay within budget. Run with: npm test

import { readdirSync, readFileSync, statSync } from "node:fs";
import { contrast, PAIRS, readTokens } from "../src/lib/brand.ts";
import { titleCase } from "../src/lib/format.ts";
import { showsStillNotSure } from "../src/lib/still-not-sure.ts";

const check = (ok: unknown, message: string) => {
  if (!ok) throw new Error(message);
  console.log(`✓ ${message}`);
};

const css = readFileSync(new URL("../src/styles/global.css", import.meta.url), "utf8");
const { light, dark } = readTokens(css);
check(light.fir === "#296258" && light.sun === "#fdc300" && light.lichen === "#c9d5cc" && light.fog === "#f2f3ed", "tokens: the brand palette is in global.css");
check(dark.fog !== light.fog && dark.fir !== light.fir && dark.sun === light.sun, "tokens: dark mode redefines the ground and the green, and keeps the yellow");

for (const [theme, tokens] of [["light", light], ["dark", dark]] as const) {
  const failing = PAIRS.filter((p) => !tokens[p.fg] || !tokens[p.bg] || contrast(tokens[p.fg], tokens[p.bg]) < p.min);
  check(!failing.length, `contrast, ${theme}: all ${PAIRS.length} pairs pass${failing.length ? `; failing: ${failing.map((p) => `${p.fg} on ${p.bg} (${contrast(tokens[p.fg], tokens[p.bg]).toFixed(2)})`).join(", ")}` : ""}`);
}
check(contrast(light.sun, light.fog) < 3, "yellow is a fill only: it's too light for text or lines on the page, so nothing uses it that way");

// Yellow belongs to the primary button and nothing else: every style rule that
// uses it is a .button.primary rule (or the header's CTA, which is one)
const styled = readdirSync(new URL("../src", import.meta.url), { recursive: true, encoding: "utf8" }).filter((f) => /\.(astro|css)$/.test(f));
const strays = styled.flatMap((f) =>
  readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8")
    .split("\n")
    .filter((line) => /var\(--sun(-deep)?\)/.test(line) && !/\.primary|a\.cta/.test(line))
    .map(() => f),
);
check(!strays.length, `yellow is only used by the primary button${strays.length ? `; also in ${[...new Set(strays)].join(", ")}` : ""}`);

// Files the browser downloads, with their budgets in KB
const BUDGETS: [string, number][] = [
  ["public/fonts/roboto-latin-wght.woff2", 60],
  ["public/fonts/roboto-condensed-latin-wght.woff2", 60],
  ["public/fonts/young-serif-latin.woff2", 40],
  ["public/textures/topo.svg", 40],
  ["public/textures/foliage.png", 100],
  ["public/textures/dots.webp", 50],
];
for (const [file, kb] of BUDGETS) {
  const size = statSync(new URL(`../${file}`, import.meta.url)).size;
  check(size <= kb * 1024, `${file.split("/").pop()}: ${(size / 1024).toFixed(0)} KB, under the ${kb} KB budget`);
}
for (const [file] of BUDGETS) check(css.includes(`/${file.replace("public/", "")}`), `global.css uses ${file.replace("public/", "/")}`);

// Headings are in title case (CLAUDE.md). titleCase() handles data shown as a
// heading; the fixed headings in templates, scripts, and Markdown are checked here.
check(titleCase("pay range: IT manager") === "Pay Range: IT Manager", "titleCase: words after a colon are capitalized, acronyms kept");
check(titleCase("pick up where you left off") === "Pick Up Where You Left Off", "titleCase: the last word is capitalized, even a short one");
check(titleCase("study finds clean-air rooms cut smoke-related clinic visits") === "Study Finds Clean-Air Rooms Cut Smoke-Related Clinic Visits", "titleCase: each part of a hyphenated word is capitalized");
check(titleCase("build a future as an entrepreneur in the arts") === "Build a Future as an Entrepreneur in the Arts", "titleCase: short articles, conjunctions, and prepositions stay lowercase");
check(titleCase("what’s sent to the model") === "What’s Sent to the Model" && titleCase("use llms.txt with ChatGPT") === "Use llms.txt With ChatGPT", "titleCase: apostrophes, file names, and brand names");

const files = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(path).isDirectory() ? files(path, ext) : ext.test(name) ? [path] : [];
  });
const root = new URL("..", import.meta.url).pathname;
const headings = [
  ...files(`${root}src`, /\.(astro|ts)$/).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/<(h[1-6]|Heading)\b[^>]*>\s*([^<{}$]+?)\s*<\/\1>/g)].map((m) => [f, m[2]])),
  ...files(`${root}content`, /\.md$/).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^(?:title: |#{1,6} )(.+)$/gm)].map((m) => [f, m[1]])),
];
const notTitleCase = headings.filter(([, text]) => titleCase(text) !== text);
check(!notTitleCase.length, `headings: all ${headings.length} fixed headings in templates and Markdown are in title case${notTitleCase.length ? `; not: ${notTitleCase.map(([f, t]) => `"${t}" (${f.replace(root, "")})`).join(", ")}` : ""}`);

// "Still not sure?" is for prospective students: off its own destinations and current-student sections
const shown = ["/", "/academics/", "/academics/programs/", "/academics/programs/nursing-bs/", "/academics/careers/registered-nurse/", "/admissions/", "/admissions/tuition-and-aid/", "/about/", "/your-path/", "/search/"];
const hidden = ["/admissions/request-info/", "/admissions/visit/schedule/", "/connect/", "/academics/courses/", "/academics/courses/cs-144/", "/academics/courses/subjects/biology/", "/services/", "/services/math-learning-lab/", "/about/faculty/", "/about/faculty/bao-abebe/", "/about/events/", "/about/events/some-event/", "/about/news/", "/about/news/some-story/"];
check(shown.every(showsStillNotSure), `still not sure: shown on ${shown.length} prospective-student pages`);
check(!hidden.some(showsStillNotSure), `still not sure: hidden on ${hidden.length} destination and current-student pages`);
check(showsStillNotSure("/about/newsroom/") && showsStillNotSure("/servicesx/"), "still not sure: a section matches whole path segments only");

console.log("\nBrand checks passed.");
