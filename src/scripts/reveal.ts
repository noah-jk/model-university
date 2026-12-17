// Entrance animations on every page: blocks of content rise and fade in as
// they scroll into view (the styles are in global.css). Loaded by BaseLayout.
//
// Which blocks: anything marked [data-reveal], plus the main content's
// sections, figures, panels, and tables, picked here so pages don't each
// have to mark them. Only the outermost of nested blocks animates, and
// [data-no-reveal] opts a block (and what's inside it) out.
//
// Only blocks still below the fold when this runs are hidden, so nothing
// already on screen blinks out; without JavaScript or with reduced motion
// everything simply shows. Tabbing into a hidden block shows it at once.
// Blocks that come into view together are staggered, unless they set their
// own --reveal-delay. The transition is only on while a block animates, so
// it never overrides a block's own transitions (like a card's hover).

const BLOCKS = "[data-reveal], main section, main figure, main aside, main .panel, main .table-scroll, main table";
const STAGGER = 0.09; // seconds between blocks that appear together
const MAX_STAGGER = 4;

function blocks() {
  const all = [...document.querySelectorAll<HTMLElement>(BLOCKS)].filter((el) => !el.closest("[data-no-reveal]"));
  const set = new Set(all);
  // The outermost only: a block inside another block moves with it
  return all.filter((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) if (set.has(p)) return false;
    return getComputedStyle(el).position !== "sticky" && getComputedStyle(el).position !== "fixed";
  });
}

const motionOk = matchMedia("(prefers-reduced-motion: no-preference)").matches;

if (motionOk && "IntersectionObserver" in window) {
  const show = (el: HTMLElement, delay = 0) => {
    observer.unobserve(el);
    if (!el.classList.contains("reveal-pending")) return;
    if (delay && !el.style.getPropertyValue("--reveal-delay")) el.style.setProperty("--reveal-delay", `${delay}s`);
    el.classList.add("reveal-in");
    el.classList.remove("reveal-pending");
    // Once it's in, the block's own transitions apply again
    el.addEventListener("transitionend", (e) => e.target === el && e.propertyName === "transform" && el.classList.remove("reveal-in"));
    setTimeout(() => el.classList.remove("reveal-in"), 1500);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      const arriving = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
      arriving.forEach((e, i) => show(e.target as HTMLElement, Math.min(i, MAX_STAGGER) * STAGGER));
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  for (const el of blocks()) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add("reveal-pending");
    observer.observe(el);
    el.addEventListener("focusin", () => show(el), { once: true });
  }
}
