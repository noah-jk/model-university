// The home page's program finder (ExploreFinder.astro): programs grouped by
// level, in the vocabulary's order, for its "Degree level" and "Program"
// dropdowns. Shared by the page and its tests. No DOM code.

import { PROGRAM_LEVELS } from "./vocab.ts";
import { pagePath } from "./urls.ts";

export function programsByLevel(programs: { id: string; name: string; level: string }[]) {
  return PROGRAM_LEVELS.map((level) => ({
    level,
    programs: programs
      .filter((p) => p.level === level)
      .map((p) => ({ name: p.name, url: pagePath("programs", p.id) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((g) => g.programs.length);
}
