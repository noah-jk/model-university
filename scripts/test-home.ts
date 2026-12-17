// Tests for the home page's Explore programs finder (#74): its programs,
// grouped by level for the "Degree level" and "Program" dropdowns.
// Run with: npm test

import { programs } from "../src/lib/catalog.ts";
import { programsByLevel } from "../src/lib/discover.ts";
import { PROGRAM_LEVELS } from "../src/lib/vocab.ts";

const check = (ok: unknown, message: string) => {
  if (!ok) throw new Error(message);
  console.log(`✓ ${message}`);
};

const groups = programsByLevel(programs);
check(groups.reduce((n, g) => n + g.programs.length, 0) === programs.length, `programsByLevel: all ${programs.length} programs`);
check(groups.every((g, i) => i === 0 || PROGRAM_LEVELS.indexOf(g.level) > PROGRAM_LEVELS.indexOf(groups[i - 1].level)) && groups.every((g) => g.programs.length), "programsByLevel: levels in the vocabulary's order, none empty");
check(groups.every((g) => g.programs.every((p, i, all) => i === 0 || all[i - 1].name.localeCompare(p.name) <= 0)), "programsByLevel: programs by name within each level");
check(groups.every((g) => g.programs.every((p) => programs.some((q) => q.level === g.level && q.name === p.name))), "programsByLevel: each program is under its own level");
check(groups.every((g) => g.programs.every((p) => p.url.startsWith("/academics/programs/") && p.url.endsWith("/"))), "programsByLevel: each program links to its page");

console.log("\nHome page checks passed.");
