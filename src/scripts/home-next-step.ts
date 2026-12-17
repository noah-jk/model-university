// The home page's next step: the "Explore programs" finder while that's the
// next step, then the "Your next step" tile (an inline script in
// src/pages/index.astro picks before the page is drawn). Both are filled in
// from this tab's session and refreshed when it changes.

import { loadSession, type Session } from "./personalize.ts";
import { nextAction, renderNext } from "./next-step.ts";

const finder = document.getElementById("home-finder");
const tile = document.getElementById("home-next-tile");

function render(session: Session) {
  renderNext(tile!, session, "Next-step tile on the home page");
  // The finder stands in for the tile while exploring programs is next
  // (from the journey, or from Your Path's plan)
  const exploring = nextAction(session).icon === "explore";
  // Don't pull the finder away from someone using it
  if (!exploring && finder!.contains(document.activeElement)) return;
  finder!.hidden = !exploring;
  tile!.hidden = exploring;
}

if (finder && tile) {
  render(loadSession());
  // Wait until the current click is over, so a clicked tile's link isn't swapped before the browser follows it.
  window.addEventListener("personalization:change", (e) => setTimeout(() => render((e as CustomEvent<Session>).detail)));
}
