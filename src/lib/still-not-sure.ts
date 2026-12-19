// Where the "Still not sure?" callout appears. It's a pitch to prospective
// students, so it stays off the pages its actions lead to and off the
// sections aimed at current students, who don't need it.
import { JOURNEY } from "./personalization-settings.ts";
import { SECTION_PATH } from "./urls.ts";

const step = (name: string) => JOURNEY.find((j) => j.step === name)!.href;

// The callout's own destinations: request info, schedule a visit, and Connect ("Ask your AI")
const DESTINATIONS = [step("requestInfo"), step("visit"), "/connect/"];

// Sections current students use: their list pages and every page under them
export const CURRENT_STUDENT_SECTIONS = [SECTION_PATH.courses, SECTION_PATH.services, SECTION_PATH.faculty, SECTION_PATH.events, SECTION_PATH.news];

const inSection = (path: string, section: string) => path === section || path.startsWith(`${section}/`);

export function showsStillNotSure(path: string): boolean {
  if (DESTINATIONS.includes(path)) return false;
  return !CURRENT_STUDENT_SECTIONS.some((section) => inSection(path, section));
}
