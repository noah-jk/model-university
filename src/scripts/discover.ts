// The home page's "Explore programs" finder (src/components/ExploreFinder.astro):
// a faceted pair of dropdowns. Choosing a degree level narrows the Program
// list to that level; choosing a program first sets the level to match. Go
// opens the program, or with only a level, the programs list filtered by it.

import { announce } from "./enhance.ts";

const form = document.querySelector<HTMLFormElement>("[data-discover]");

if (form) {
  const level = form.querySelector<HTMLSelectElement>("#finder-level")!;
  const program = form.querySelector<HTMLSelectElement>("#finder-program")!;
  // Every program, as the page has them grouped by level
  const placeholder = program.options[0];
  const groups = [...program.querySelectorAll("optgroup")];

  // The Program list for the chosen level (every level, grouped, for "Any level")
  const showLevel = () => {
    const chosen = program.value;
    const group = groups.find((g) => g.dataset.level === level.value);
    program.replaceChildren(placeholder, ...(group ? [...group.children].map((o) => o.cloneNode(true)) : groups));
    program.value = [...program.options].some((o) => o.value === chosen) ? chosen : "";
    if (group) announce(`Program list shows ${group.children.length} ${level.value} programs.`);
  };

  level.addEventListener("change", showLevel);
  program.addEventListener("change", () => {
    const of = program.selectedOptions[0]?.closest("optgroup")?.dataset.level;
    if (of && !level.value) {
      level.value = of;
      showLevel();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (program.value) location.href = program.value;
    else if (level.value) location.href = `${form.action}?level=${encodeURIComponent(level.value)}`;
    else {
      announce("Choose a degree level or a program, then choose Go.");
      level.focus();
    }
  });
}
