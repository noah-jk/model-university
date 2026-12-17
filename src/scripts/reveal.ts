// Entrance animations: [data-reveal] elements rise and fade in as they
// scroll into view (the styles are in global.css).
//
// Only elements that are still below the fold when this runs are hidden, so
// nothing already on screen blinks out, and without JavaScript or with
// reduced motion everything simply shows. Tabbing into a hidden element
// shows it at once.

const items = [...document.querySelectorAll<HTMLElement>("[data-reveal]")];
const motionOk = matchMedia("(prefers-reduced-motion: no-preference)").matches;

if (items.length && motionOk && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.isIntersecting && show(e.target as HTMLElement)),
    { rootMargin: "0px 0px -8% 0px" },
  );
  function show(el: HTMLElement) {
    el.classList.remove("reveal-pending");
    observer.unobserve(el);
  }
  for (const el of items) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add("reveal-pending");
    observer.observe(el);
    el.addEventListener("focusin", () => show(el), { once: true });
  }
}
