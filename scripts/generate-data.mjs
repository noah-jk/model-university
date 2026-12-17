// Generates a synthetic course catalog for the fictional "Cascadia State University".
// Deterministic: the same seed always produces the same data, so diffs stay clean.
// Run with: npm run generate   (writes JSON arrays to content/generated/)
// The schemas in src/lib/schemas.ts validate everything written here.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SEED = 20261003;

// Small seeded PRNG (mulberry32). Each kind of data gets its own stream, so
// adding new data never reshuffles what's already generated.
function makeRandom(seed) {
  let s = seed;
  const rand = () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    pick: (arr) => arr[Math.floor(rand() * arr.length)],
    chance: (p) => rand() < p,
    between: (min, max) => Math.round(min + rand() * (max - min)),
  };
}
// The catalog: programs, courses, and services
const { pick, chance, between } = makeRandom(SEED);
const slug = (str) => str.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const titleCase = (str) => str.replace(/\b\w/g, (c) => c.toUpperCase());
const listText = (items) => new Intl.ListFormat("en-US", { style: "long", type: "conjunction" }).format(items);

// ---------------------------------------------------------------------------
// Colleges and fields of study (CIP-style codes for realism; data is synthetic)
// ---------------------------------------------------------------------------
const colleges = {
  "College of Engineering & Computing": [
    ["Computer Science", "11.0701", ["software engineer", "systems developer", "research scientist"], ["programming", "algorithms", "software", "ai"]],
    ["Data Science", "30.7001", ["data scientist", "analytics engineer", "machine learning engineer"], ["statistics", "machine learning", "python", "analytics"]],
    ["Cybersecurity", "11.1003", ["security analyst", "penetration tester", "security architect"], ["security", "networks", "privacy", "risk"]],
    ["Mechanical Engineering", "14.1901", ["mechanical engineer", "design engineer", "manufacturing engineer"], ["design", "thermodynamics", "robotics", "manufacturing"]],
    ["Civil Engineering", "14.0801", ["civil engineer", "structural engineer", "transportation planner"], ["infrastructure", "structures", "transportation", "water"]],
    ["Electrical Engineering", "14.1001", ["electrical engineer", "hardware engineer", "power systems engineer"], ["circuits", "power", "signals", "embedded systems"]],
    ["Information Technology", "11.0103", ["IT specialist", "network administrator", "cloud engineer"], ["networks", "cloud", "systems administration", "support"]],
  ],
  "College of Health & Human Services": [
    ["Nursing", "51.3801", ["registered nurse", "nurse educator", "clinical nurse leader"], ["patient care", "clinical", "healthcare", "rn"]],
    ["Public Health", "51.2201", ["epidemiologist", "health educator", "policy analyst"], ["community health", "epidemiology", "health policy", "prevention"]],
    ["Social Work", "44.0701", ["social worker", "case manager", "community organizer"], ["advocacy", "community", "case management", "families"]],
    ["Kinesiology", "31.0505", ["exercise physiologist", "athletic trainer", "strength coach"], ["exercise", "movement", "sports", "fitness"]],
    ["Nutrition & Dietetics", "51.3101", ["registered dietitian", "nutrition educator", "food service manager"], ["nutrition", "food", "wellness", "dietetics"]],
    ["Health Administration", "51.0701", ["healthcare administrator", "practice manager", "health services manager"], ["management", "healthcare", "operations", "policy"]],
    ["Speech-Language Pathology", "51.0203", ["speech-language pathologist", "audiology assistant", "clinical researcher"], ["communication disorders", "language", "clinical", "therapy"]],
  ],
  "Carver College of Business": [
    ["Business Administration", "52.0201", ["operations manager", "management consultant", "entrepreneur"], ["management", "leadership", "strategy", "mba"]],
    ["Accounting", "52.0301", ["accountant", "auditor", "tax advisor"], ["cpa", "audit", "tax", "financial reporting"]],
    ["Finance", "52.0801", ["financial analyst", "investment associate", "corporate treasurer"], ["investing", "markets", "corporate finance", "banking"]],
    ["Marketing", "52.1401", ["marketing manager", "brand strategist", "digital marketer"], ["branding", "digital marketing", "consumer behavior", "advertising"]],
    ["Supply Chain Management", "52.0203", ["logistics analyst", "procurement manager", "operations planner"], ["logistics", "operations", "procurement", "global trade"]],
    ["Human Resource Management", "52.1001", ["HR generalist", "talent acquisition partner", "compensation analyst"], ["people", "recruiting", "workplace", "talent"]],
  ],
  "College of Arts & Letters": [
    ["English", "23.0101", ["editor", "content strategist", "teacher"], ["writing", "literature", "editing", "rhetoric"]],
    ["History", "54.0101", ["archivist", "museum curator", "policy researcher"], ["archives", "research", "museums", "public history"]],
    ["Communication", "09.0100", ["communications specialist", "public relations manager", "journalist"], ["media", "public relations", "journalism", "storytelling"]],
    ["Studio Art", "50.0702", ["artist", "art director", "gallery manager"], ["painting", "sculpture", "printmaking", "drawing"]],
    ["Graphic Design", "50.0409", ["graphic designer", "UX designer", "art director"], ["design", "typography", "branding", "ux"]],
    ["Music", "50.0901", ["performer", "music educator", "audio producer"], ["performance", "composition", "audio", "ensemble"]],
    ["Philosophy", "38.0101", ["ethicist", "policy analyst", "lawyer"], ["ethics", "logic", "critical thinking", "pre-law"]],
    ["World Languages", "16.0101", ["translator", "interpreter", "international liaison"], ["spanish", "japanese", "translation", "culture"]],
  ],
  "College of Science": [
    ["Biology", "26.0101", ["lab researcher", "biotech associate", "pre-med student"], ["life sciences", "genetics", "ecology", "pre-med"]],
    ["Chemistry", "40.0501", ["chemist", "quality control analyst", "pharmaceutical researcher"], ["lab", "organic chemistry", "materials", "pharma"]],
    ["Physics", "40.0801", ["physicist", "data analyst", "engineering researcher"], ["mechanics", "quantum", "astronomy", "modeling"]],
    ["Mathematics", "27.0101", ["actuary", "quantitative analyst", "math teacher"], ["math", "proofs", "modeling", "statistics"]],
    ["Environmental Science", "03.0104", ["environmental consultant", "conservation scientist", "sustainability manager"], ["climate", "sustainability", "conservation", "field research"]],
    ["Marine Biology", "26.1302", ["marine biologist", "fisheries scientist", "aquarium educator"], ["oceans", "salish sea", "fisheries", "field research"]],
    ["Geology", "40.0601", ["geologist", "hydrologist", "hazards analyst"], ["earth science", "volcanoes", "earthquakes", "field research"]],
  ],
  "College of Social & Behavioral Sciences": [
    ["Psychology", "42.0101", ["counselor", "research assistant", "UX researcher"], ["behavior", "mental health", "research", "cognition"]],
    ["Sociology", "45.1101", ["social researcher", "community program manager", "policy analyst"], ["society", "inequality", "research methods", "community"]],
    ["Political Science", "45.1001", ["legislative aide", "policy analyst", "campaign manager"], ["government", "policy", "elections", "pre-law"]],
    ["Economics", "45.0601", ["economist", "financial analyst", "policy researcher"], ["markets", "policy", "data", "econometrics"]],
    ["Criminal Justice", "43.0104", ["probation officer", "victim advocate", "court administrator"], ["justice", "courts", "corrections", "policy"]],
    ["Anthropology", "45.0201", ["cultural resource specialist", "UX researcher", "museum educator"], ["culture", "archaeology", "ethnography", "museums"]],
  ],
  "College of Education": [
    ["Elementary Education", "13.1202", ["elementary teacher", "reading specialist", "curriculum coordinator"], ["teaching", "k-8", "literacy", "certification"]],
    ["Special Education", "13.1001", ["special education teacher", "inclusion specialist", "behavior analyst"], ["inclusion", "disability", "iep", "teaching"]],
    ["Educational Leadership", "13.0401", ["principal", "district administrator", "instructional coach"], ["leadership", "administration", "schools", "policy"]],
    ["Higher Education Administration", "13.0406", ["student affairs director", "academic advisor", "admissions counselor"], ["student affairs", "advising", "colleges", "leadership"]],
  ],
};

// Which credential levels each field tends to offer
const levelTemplates = [
  { level: "Bachelor's", credential: (f) => (["Studio Art", "Graphic Design", "Music"].includes(f) ? "BFA" : ["English", "History", "Philosophy", "World Languages", "Communication", "Sociology", "Anthropology", "Political Science"].includes(f) ? "BA" : "BS"), credits: [180, 180], years: "4 years", p: 0.97 },
  { level: "Minor", credential: () => "Minor", credits: [25, 35], years: "Alongside a bachelor's", p: 0.65 },
  { level: "Certificate", credential: () => "Graduate Certificate", credits: [15, 24], years: "9–12 months", p: 0.55 },
  { level: "Master's", credential: (f) => (f === "Business Administration" ? "MBA" : f === "Social Work" ? "MSW" : f === "Public Health" ? "MPH" : f === "Nursing" ? "MSN" : ["English", "History", "Communication", "Studio Art", "Music"].includes(f) ? "MA" : f.includes("Education") || f.includes("Leadership") ? "MEd" : "MS"), credits: [45, 72], years: "1–2 years", p: 0.75 },
  { level: "Doctorate", credential: (f) => (f === "Nursing" ? "DNP" : f.includes("Education") || f.includes("Leadership") ? "EdD" : "PhD"), credits: [90, 135], years: "4–6 years", p: 0.25 },
];

const modalities = ["In person", "Online", "Hybrid"];
const terms = ["Fall", "Winter", "Spring", "Summer"];
const campuses = ["Tacoma Bay campus", "Olympia campus", "Online"];

const descOpeners = [
  (f, lvl) => `The ${lvl} in ${f} pairs rigorous coursework with hands-on projects rooted in the Pacific Northwest.`,
  (f, lvl) => `Cascadia State's ${f} ${lvl} prepares you to solve real problems from your first term.`,
  (f, lvl) => `Study ${f.toLowerCase()} with faculty who work alongside regional employers, agencies, and research partners.`,
  (f, lvl) => `Build a strong foundation in ${f.toLowerCase()} through small classes, mentored research, and community partnerships.`,
];
const descMiddles = [
  "Students complete a capstone with a regional partner organization.",
  "Every student finishes with a portfolio of applied work.",
  "Flexible scheduling supports working students and transfer students.",
  "A required internship connects classroom learning to professional practice.",
  "Small cohorts mean close mentorship from faculty.",
];

const collegeId = (name) => slug(name.replace(/^College of /, ""));

const programs = [];

for (const fields of Object.values(colleges)) {
  for (const [field, , careers, keywords] of fields) {
    for (const t of levelTemplates) {
      if (!chance(t.p)) continue;
      const credential = t.credential(field);
      const name = t.level === "Minor" ? `${field} Minor` : t.level === "Certificate" ? `${field} Graduate Certificate` : `${field}, ${credential}`;
      const isGrad = ["Master's", "Doctorate", "Certificate"].includes(t.level);
      const modality = t.level === "Doctorate" ? (chance(0.8) ? "In person" : "Hybrid") : isGrad ? pick(modalities) : chance(0.75) ? "In person" : pick(modalities);
      const startTerms = t.level === "Bachelor's" || t.level === "Minor" ? ["Fall", "Winter", "Spring"] : terms.filter(() => chance(0.5)).concat(["Fall"]).filter((v, i, a) => a.indexOf(v) === i);
      const creditsTotal = between(t.credits[0], t.credits[1]);
      const perCredit = isGrad ? between(520, 890) : between(270, 340);
      const deadlineMonth = { Fall: "March 1", Winter: "October 15", Spring: "January 15", Summer: "April 1" };
      programs.push({
        id: slug(name),
        name,
        level: t.level,
        credential,
        department: slug(field),
        modality,
        campus: modality === "Online" ? "Online" : pick(campuses.slice(0, 2)),
        start_terms: terms.filter((x) => startTerms.includes(x)),
        application_deadlines: t.level === "Minor" ? [] : terms.filter((x) => startTerms.includes(x)).map((term) => ({ term, deadline: deadlineMonth[term] })),
        credits: creditsTotal,
        duration: t.years,
        tuition_per_credit_usd: perCredit,
        estimated_total_tuition_usd: Math.round((perCredit * creditsTotal) / 10) * 10,
        description: `${pick(descOpeners)(field, t.level === "Minor" ? "minor" : t.level === "Certificate" ? "certificate" : `${credential} program`)} ${pick(descMiddles)}`,
        outcomes: [
          `Apply core methods and theory in ${field.toLowerCase()}`,
          `Communicate findings clearly to professional and public audiences`,
          isGrad ? `Lead independent research or advanced professional practice` : `Work effectively on interdisciplinary teams`,
        ],
        careers,
        keywords,
        requirements: isGrad
          ? ["Bachelor's degree from an accredited institution", `Minimum ${pick(["2.75", "3.0", "3.0", "3.2"])} GPA`, "Statement of purpose", chance(0.6) ? "Two letters of recommendation" : "Resume"]
          : t.level === "Minor"
          ? ["Declared bachelor's major at Cascadia State", "Completion of introductory course with C or better"]
          : ["High school diploma or equivalent, or transfer credits", "Completed first-year application"],
        accepts_transfer_credit: !isGrad || chance(0.4),
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Courses (the "big table": roughly 20–30 per field)
// ---------------------------------------------------------------------------
const courses = [];
const prefixOverrides = { "Elementary Education": "ELED" };
const prefixFor = (field) => {
  if (prefixOverrides[field]) return prefixOverrides[field];
  const words = field.replace(/&/g, "").split(/[\s-]+/).filter(Boolean);
  return (words.length === 1 ? words[0].slice(0, 4) : words.map((w) => w[0]).join("")).toUpperCase();
};
const courseTemplates = [
  [100, (f) => `Introduction to ${f}`],
  [100, (f) => `Foundations of ${f}`],
  [200, (f, k) => `${titleCase(k)} I`],
  [200, (f, k) => `${titleCase(k)} II`],
  [200, (f) => `Research Methods in ${f}`],
  [300, (f, k) => `Applied ${titleCase(k)}`],
  [300, (f, k) => `${titleCase(k)} Lab`],
  [300, (f) => `Ethics and Practice in ${f}`],
  [300, (f, k) => `${titleCase(k)} in the Pacific Northwest`],
  [300, (f) => `Data and Evidence in ${f}`],
  [400, (f, k) => `Advanced ${titleCase(k)}`],
  [400, (f, k) => `Seminar: ${titleCase(k)}`],
  [400, (f) => `Internship in ${f}`],
  [400, (f) => `Senior Capstone in ${f}`],
  [500, (f, k) => `Graduate Studies in ${titleCase(k)}`],
  [500, (f) => `Professional Practice in ${f}`],
  [600, (f, k) => `Research Seminar: ${titleCase(k)}`],
  [600, (f) => `Thesis Research in ${f}`],
];
// Courses used to get a random instructor name here. Faculty teach them now
// (assigned further down), but the two draws stay so later courses keep their data.
const formerInstructorDraws = () => {
  chance(0);
  chance(0);
  return null;
};

// Every course runs at least once a year. The fallback doesn't draw from the
// PRNG, so fixing an empty list leaves the rest of the data unchanged.
// Terms are listed in academic-year order.
const offeredTerms = (list, num) => (list.length ? list : [terms[num % 3]]).sort((a, b) => terms.indexOf(a) - terms.indexOf(b));

for (const fields of Object.values(colleges)) {
  for (const [field, , , keywords] of fields) {
    const prefix = prefixFor(field);
    const used = new Set();
    for (const [base, make] of courseTemplates) {
      const kws = keywords.filter(() => chance(0.55));
      const variants = make.length > 1 ? (kws.length ? kws : [pick(keywords)]) : [null];
      for (const k of variants) {
        let num = base + between(1, 89);
        while (used.has(num)) num++;
        used.add(num);
        const code = `${prefix} ${num}`;
        const prereq = base >= 300 && courses.length && chance(0.7)
          ? courses.filter((c) => c.code.startsWith(prefix + " ") && Number(c.code.split(" ")[1]) < base).slice(-2).map((c) => c.id)
          : [];
        courses.push({
          id: slug(code),
          code,
          title: make(field, k ?? field),
          department: slug(field),
          level: base >= 500 ? "Graduate" : base >= 300 ? "Upper division" : "Lower division",
          credits: base >= 500 ? 3 : pick([3, 4, 5, 5]),
          terms_offered: offeredTerms(terms.filter(() => chance(0.5)).concat(base < 300 ? ["Fall"] : []).filter((v, i, a) => a.indexOf(v) === i), num),
          modality: pick(["In person", "In person", "Online", "Hybrid"]),
          instructor: formerInstructorDraws(),
          prerequisites: prereq,
          description: `Explores ${(k ?? field).toLowerCase()} through readings, discussion, and applied assignments.${base >= 400 ? " Includes a substantial independent project." : ""}`,
        });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Student services
// ---------------------------------------------------------------------------
const H = {
  business: { mon: ["08:00", "17:00"], tue: ["08:00", "17:00"], wed: ["08:00", "17:00"], thu: ["08:00", "17:00"], fri: ["08:00", "17:00"], sat: null, sun: null },
  extended: { mon: ["08:00", "20:00"], tue: ["08:00", "20:00"], wed: ["08:00", "20:00"], thu: ["08:00", "20:00"], fri: ["08:00", "17:00"], sat: ["10:00", "14:00"], sun: null },
  library: { mon: ["07:30", "23:00"], tue: ["07:30", "23:00"], wed: ["07:30", "23:00"], thu: ["07:30", "23:00"], fri: ["07:30", "18:00"], sat: ["10:00", "18:00"], sun: ["12:00", "23:00"] },
  rec: { mon: ["06:00", "22:00"], tue: ["06:00", "22:00"], wed: ["06:00", "22:00"], thu: ["06:00", "22:00"], fri: ["06:00", "20:00"], sat: ["09:00", "18:00"], sun: ["10:00", "18:00"] },
  always: { mon: ["00:00", "24:00"], tue: ["00:00", "24:00"], wed: ["00:00", "24:00"], thu: ["00:00", "24:00"], fri: ["00:00", "24:00"], sat: ["00:00", "24:00"], sun: ["00:00", "24:00"] },
  afternoons: { mon: ["12:00", "18:00"], tue: ["12:00", "18:00"], wed: ["12:00", "18:00"], thu: ["12:00", "18:00"], fri: null, sat: null, sun: null },
};
const buildings = ["Madrona Hall", "Cedar Commons", "Rainier Student Center", "Puget Library", "Alder Hall", "Fir Tower", "Salish Hall"];

const serviceDefs = [
  ["Academic Advising", "Academics", "Plan your degree, choose courses, and stay on track to graduate.", "business", ["advisor", "degree plan", "registration", "major"]],
  ["Tutoring Center", "Academics", "Free drop-in and scheduled tutoring for most 100- and 200-level courses.", "extended", ["tutor", "homework", "study help"]],
  ["Writing Center", "Academics", "One-on-one help with essays, research papers, and personal statements at any stage.", "extended", ["essay", "writing", "papers", "citations"]],
  ["Math Learning Lab", "Academics", "Drop-in support for math, statistics, and quantitative courses.", "afternoons", ["math", "statistics", "calculus"]],
  ["Puget Library", "Academics", "Research help, study rooms, laptop loans, and 24/7 online chat with librarians.", "library", ["research", "study rooms", "books", "laptops"]],
  ["Testing Center", "Academics", "Proctored exams, placement tests, and accommodated testing.", "business", ["exams", "placement", "proctoring"]],
  ["Registrar", "Enrollment", "Registration, transcripts, enrollment verification, and graduation applications.", "business", ["transcripts", "registration", "graduation", "records"]],
  ["Financial Aid & Scholarships", "Money", "FAFSA and WASFA help, scholarships, grants, loans, and work-study.", "business", ["fafsa", "wasfa", "scholarships", "grants", "loans"]],
  ["Student Accounts", "Money", "Tuition bills, payment plans, refunds, and 1098-T tax forms.", "business", ["tuition", "bill", "payment plan", "refund"]],
  ["Student Employment", "Money", "On-campus jobs and work-study positions.", "business", ["jobs", "work-study", "part-time"]],
  ["Basic Needs Center & Food Pantry", "Wellbeing", "Free groceries, emergency grants, and help finding housing and benefits.", "afternoons", ["food", "pantry", "emergency", "groceries"]],
  ["Counseling Center", "Wellbeing", "Short-term counseling, groups, and workshops for currently enrolled students.", "business", ["counseling", "support", "workshops"]],
  ["Student Health Center", "Wellbeing", "Primary care, immunizations, and prescriptions for enrolled students.", "business", ["doctor", "clinic", "immunizations", "health"]],
  ["Recreation & Fitness Center", "Wellbeing", "Gym, pool, climbing wall, intramurals, and group fitness classes.", "rec", ["gym", "pool", "fitness", "intramurals"]],
  ["Accessibility Resources", "Support", "Academic accommodations, accessible materials, and assistive technology.", "business", ["accommodations", "accessibility", "assistive technology"]],
  ["Veterans Services", "Support", "GI Bill certification, veteran lounge, and transition support.", "business", ["veterans", "gi bill", "military"]],
  ["International Student Services", "Support", "Visa advising, orientation, and support for international students.", "business", ["visa", "international", "i-20"]],
  ["First-Generation Student Center", "Support", "Mentoring, community, and resources for first-gen college students.", "business", ["first-gen", "mentoring", "community"]],
  ["Transfer Center", "Enrollment", "Credit evaluation and advising for students transferring in.", "business", ["transfer", "credits", "community college"]],
  ["Admissions", "Enrollment", "Applications, campus tours, and admissions counseling.", "extended", ["apply", "tours", "admissions"]],
  ["New Student Orientation", "Enrollment", "Orientation sessions and first-week programs for new students.", "business", ["orientation", "new students"]],
  ["Graduate School Office", "Enrollment", "Graduate admissions, assistantships, and thesis submission.", "business", ["graduate", "assistantships", "thesis"]],
  ["Career Center", "Career", "Resume reviews, mock interviews, career fairs, and internship search.", "business", ["resume", "internships", "interviews", "jobs"]],
  ["Study Abroad", "Career", "Semester and short-term programs in more than 30 countries.", "business", ["travel", "exchange", "international"]],
  ["Housing & Residence Life", "Campus life", "Residence halls, room assignments, and living-learning communities.", "business", ["dorms", "housing", "residence halls"]],
  ["Dining Services", "Campus life", "Meal plans, campus cafés, and dietary accommodations.", "extended", ["food", "meal plan", "dining"]],
  ["Child Care Center", "Campus life", "Licensed child care for children of students, faculty, and staff.", "business", ["child care", "parents", "kids"]],
  ["Parking & Transportation", "Campus life", "Parking permits, transit passes, and bike storage.", "business", ["parking", "transit", "orca", "bikes"]],
  ["Campus Safety", "Campus life", "24/7 safety escorts, lost and found, and emergency response.", "always", ["safety", "escort", "emergency", "lost and found"]],
  ["IT Help Desk", "Technology", "Account access, Wi-Fi, software downloads, and device help.", "extended", ["wifi", "password", "software", "email"]],
  ["Campus Bookstore", "Campus life", "Textbooks, course materials, supplies, and Cascadia State gear.", "business", ["textbooks", "books", "supplies"]],
  ["Multicultural Center", "Support", "Community space, cultural programs, and student organizations.", "business", ["community", "culture", "events"]],
  ["Student Legal Services", "Support", "Free consultations on leases, contracts, and other legal questions.", "afternoons", ["legal", "lease", "landlord"]],
  ["Ombuds Office", "Support", "Confidential, neutral help resolving university-related concerns.", "business", ["conflict", "concerns", "complaints"]],
  ["Student Government", "Campus life", "Student representation, funding for clubs, and campus initiatives.", "afternoons", ["government", "clubs", "funding"]],
  ["Clubs & Organizations", "Campus life", "More than 200 student clubs, from rock climbing to robotics.", "afternoons", ["clubs", "organizations", "involvement"]],
];

const services = serviceDefs.map(([name, category, description, hoursKey, tags]) => {
  const id = slug(name);
  const online = hoursKey === "always" ? false : chance(0.35);
  return {
    id,
    name,
    category,
    description,
    location: hoursKey === "always" ? "Rainier Student Center, ground floor" : `${pick(buildings)}, room ${between(101, 420)}`,
    campus: pick(["Tacoma Bay campus", "Tacoma Bay campus", "Olympia campus"]),
    virtual_option: online,
    hours: H[hoursKey],
    phone: `(253) 555-${String(between(1000, 9999))}`,
    email: `${id.split("-").slice(0, 2).join("")}@cascadiastate.example`,
    eligibility: category === "Enrollment" && name === "Admissions" ? "Prospective and admitted students" : "Currently enrolled students",
    appointment_required: hoursKey === "business" && chance(0.4),
    tags,
  };
});

// ---------------------------------------------------------------------------
// Faculty
// ---------------------------------------------------------------------------
const people = makeRandom(SEED + 1);

const firstNames = ["Ana", "Ben", "Chen", "Dana", "Eli", "Farah", "Grace", "Hiro", "Imani", "Jonah", "Kai", "Leila", "Marcus", "Nia", "Omar", "Priya", "Quinn", "Rosa", "Sam", "Tomas", "Uma", "Victor", "Wren", "Yusuf", "Amara", "Bao", "Camila", "Dmitri", "Esther", "Felipe", "Hana", "Ines", "Jamal", "Keiko", "Luis", "Maya", "Nikhil", "Olivia", "Pita", "Rafael", "Sina", "Teresa", "Vikram", "Yara", "Zoe", "Adebayo", "Bridget", "Diego", "Elena", "Gabriel", "Hamid", "Ingrid", "Joaquin", "Lena", "Mateo", "Noor", "Reuben", "Selam", "Tuan", "Aiyana"];
const lastNames = ["Alvarez", "Bergstrom", "Cho", "Delgado", "Eriksen", "Fong", "Garcia", "Haugen", "Iyer", "Johansen", "Kealoha", "Larsen", "Morales", "Nakamura", "Okafor", "Patel", "Quintero", "Reyes", "Sato", "Thompson", "Vu", "Whitehorse", "Yamamoto", "Zhou", "Abebe", "Banerjee", "Castillo", "Dubois", "Fernandes", "Gunnarsson", "Hassan", "Ibarra", "Kowalski", "Lindqvist", "Mendoza", "Nguyen", "Olsen", "Park", "Rahman", "Silva", "Tanaka", "Uribe", "Wallace", "Yazzie", "Adeyemi", "Brennan", "Chavez", "Duarte", "Kim", "Moreau"];
const ranks = ["Professor", "Associate Professor", "Associate Professor", "Assistant Professor", "Assistant Professor", "Senior Lecturer"];
const previousWork = [
  "a postdoctoral fellowship in Vancouver, British Columbia",
  "eight years in industry",
  "teaching at a community college in Eastern Washington",
  "a research post at a federal laboratory",
  "a decade in public service",
  "doctoral work in Oregon",
  "leading a nonprofit in the South Sound",
  "a visiting appointment in Japan",
];
const teachingLines = [
  (first) => `${first} teaches across the curriculum and mentors undergraduate researchers.`,
  (first) => `${first} brings applied projects with regional partners into the classroom.`,
  (first) => `${first} is a past recipient of the university's Excellence in Teaching award.`,
  (first) => `${first} advises graduate students and serves on the university's research council.`,
  (first) => `${first} leads the department's community-engaged learning program.`,
];
const officeBuildings = ["Madrona Hall", "Alder Hall", "Fir Tower", "Salish Hall", "Cedar Commons"];

const faculty = [];
const usedNames = new Set();
// Search keywords that aren't research topics
const notResearchTopics = ["rn", "cpa", "mba", "k-8", "iep", "pre-law", "pre-med", "certification", "python", "lab", "support"];
const fieldKeywords = Object.fromEntries(
  Object.values(colleges).flat().map(([field, , , keywords]) => [field, keywords.filter((k) => !notResearchTopics.includes(k))])
);

for (const fields of Object.values(colleges)) {
  for (const [field] of fields) {
    const count = people.between(6, 8);
    for (let i = 0; i < count; i++) {
      let first, last;
      do {
        first = people.pick(firstNames);
        last = people.pick(lastNames);
      } while (usedNames.has(`${first} ${last}`));
      usedNames.add(`${first} ${last}`);
      // The first person listed in each department chairs it
      const title = i === 0 ? "Professor" : people.pick(ranks);
      const interests = fieldKeywords[field].filter(() => people.chance(0.6));
      if (!interests.length) interests.push(people.pick(fieldKeywords[field]));
      const year = people.between(1998, 2024);
      faculty.push({
        id: slug(`${first} ${last}`),
        name: `${first} ${last}`,
        title,
        ...(i === 0 && { role: "Department chair" }),
        department: slug(field),
        email: `${slug(first)}.${slug(last)}@cascadiastate.example`,
        office: `${people.pick(officeBuildings)}, room ${people.between(101, 480)}`,
        research_interests: interests,
        bio: `${first} ${last} joined Cascadia State in ${year} after ${people.pick(previousWork)}. ${first}'s work in ${field.toLowerCase()} focuses on ${listText(interests)}. ${people.pick(teachingLines)(first)}`,
      });
    }
  }
}

// Courses are taught by faculty in their department. Graduate courses go to
// professorial faculty rather than lecturers.
for (const course of courses) {
  const candidates = faculty.filter((f) => f.department === course.department && (course.level !== "Graduate" || f.title !== "Senior Lecturer"));
  course.instructor = people.pick(candidates).id;
}

// ---------------------------------------------------------------------------
// Events, for the 2026–27 academic year
// ---------------------------------------------------------------------------
const calendar = makeRandom(SEED + 2);
const TIMEZONE = "America/Los_Angeles";

// "2026-10-16" + "10:00" → "2026-10-16T10:00:00-07:00", with the right
// Pacific offset for that date (daylight time or standard time)
function pacific(date, time) {
  const noonUtc = new Date(`${date}T12:00:00Z`);
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, timeZoneName: "longOffset" })
    .formatToParts(noonUtc)
    .find((p) => p.type === "timeZoneName")
    .value.replace("GMT", "");
  return `${date}T${time}:00${offset}`;
}
const isoDate = (d) => d.toISOString().slice(0, 10);
// The nth weekday (0 = Sunday) of a month, e.g. the first Friday of October 2026
function nthWeekday(year, month, weekday, n) {
  const d = new Date(Date.UTC(year, month - 1, 1));
  while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() + 1);
  d.setUTCDate(d.getUTCDate() + 7 * (n - 1));
  return isoDate(d);
}
const academicMonths = [[2026, 9], [2026, 10], [2026, 11], [2026, 12], [2027, 1], [2027, 2], [2027, 3], [2027, 4], [2027, 5], [2027, 6]];

const events = [];
function addEvent({ title, date, start, end, endDate = date, ...rest }) {
  events.push({
    id: `${slug(title)}-${date}`,
    title,
    start: pacific(date, start),
    end: pacific(endDate, end),
    registration_required: false,
    ...rest,
  });
}

// Days campus is closed (holidays and winter break) in the months tours run
const CAMPUS_CLOSED = new Set(["2026-11-26", "2026-11-27", "2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01", "2027-01-18", "2027-02-15"]);

// Campus tours: first Friday on the Tacoma Bay campus, third Friday in Olympia.
// A tour that falls on a closed day moves to the next Friday.
for (const [year, month] of academicMonths.slice(1, 8)) {
  for (const [n, campus, place] of [[1, "Tacoma Bay campus", "Admissions lobby, Rainier Student Center"], [3, "Olympia campus", "Welcome center, Salish Hall"]]) {
    let date = nthWeekday(year, month, 5, n);
    if (CAMPUS_CLOSED.has(date)) date = nthWeekday(year, month, 5, n + 1);
    addEvent({
      title: `Campus Tour: ${campus.replace(" campus", "")}`,
      date,
      start: "10:00",
      end: "11:30",
      category: "Admissions",
      audience: ["Prospective students", "Families"],
      location: place,
      campus,
      registration_required: true,
      description: `A 90-minute walking tour of the ${campus} led by current students, with time for questions about classes, housing, and student life. Wear comfortable shoes; tours go rain or shine.`,
      related: { services: ["admissions"] },
    });
  }
}

addEvent({
  title: "Fall Open House",
  date: "2026-10-24",
  start: "09:00",
  end: "14:00",
  category: "Admissions",
  audience: ["Prospective students", "Families"],
  location: "Rainier Student Center",
  campus: "Tacoma Bay campus",
  registration_required: true,
  description: "Meet faculty from every college, sit in on sample classes, tour residence halls, and talk with financial aid counselors. Lunch is provided for registered guests.",
  related: { services: ["admissions", "financial-aid-and-scholarships", "housing-and-residence-life"] },
});
addEvent({
  title: "Admitted Student Day",
  date: "2027-04-17",
  start: "09:00",
  end: "15:00",
  category: "Admissions",
  audience: ["Prospective students", "Families"],
  location: "Rainier Student Center",
  campus: "Tacoma Bay campus",
  registration_required: true,
  description: "For students admitted for fall 2027. Meet your future classmates, register for orientation, and get answers about housing, aid, and advising in one visit.",
  related: { services: ["admissions", "new-student-orientation", "housing-and-residence-life"] },
});
addEvent({
  title: "Transfer Student Information Night",
  date: "2026-11-12",
  start: "18:00",
  end: "19:00",
  category: "Admissions",
  audience: ["Prospective students"],
  location: "Online",
  campus: "Online",
  registration_required: true,
  description: "Learn how your community college credits transfer, which programs accept transfer credit, and how to plan a smooth move to Cascadia State.",
  related: { services: ["transfer-center", "admissions"] },
  levels: ["Undergraduate"],
  student_types: ["Transfer", "Returning adult"],
});
addEvent({
  title: "Personal Statement Workshop",
  date: "2026-11-05",
  start: "16:00",
  end: "17:00",
  category: "Admissions",
  audience: ["Prospective students"],
  location: "Online",
  campus: "Online",
  registration_required: true,
  description: "Writing Center consultants walk through what admissions readers look for in a personal statement, with examples and time to start your draft.",
  related: { services: ["writing-center", "admissions"] },
});

// Graduate information sessions: each college, once in fall and once in winter
for (const [college, fields] of Object.entries(colleges)) {
  const hasGrad = programs.some((p) => fields.some(([f]) => slug(f) === p.department) && ["Master's", "Doctorate", "Certificate"].includes(p.level));
  if (!hasGrad) continue;
  for (const [year, month] of [[2026, 11], [2027, 2]]) {
    addEvent({
      title: `Graduate Programs Information Session: ${college.replace(/^College of /, "")}`,
      date: nthWeekday(year, month, calendar.pick([2, 3, 4]), calendar.between(1, 3)),
      start: "17:30",
      end: "18:30",
      category: "Admissions",
      audience: ["Prospective students"],
      location: "Online",
      campus: "Online",
      registration_required: true,
      description: `Faculty and graduate advisors from the ${college} introduce master's, doctoral, and certificate options, then answer questions about admission, funding, and part-time study.`,
      related: { departments: fields.map(([f]) => slug(f)), services: ["graduate-school-office"] },
      levels: ["Graduate"],
      student_types: ["New graduate student", "International"],
    });
  }
}

// Paying for college
for (const date of ["2026-10-15", "2027-01-21", "2027-02-18"]) {
  addEvent({
    title: "FAFSA and WASFA Completion Night",
    date,
    start: "17:00",
    end: "19:00",
    category: "Money",
    audience: ["Prospective students", "Current students", "Families"],
    location: "Computer lab, Puget Library",
    campus: "Tacoma Bay campus",
    description: "Bring your tax documents and finish your financial aid application with help from financial aid counselors. Spanish-speaking counselors are available.",
    related: { services: ["financial-aid-and-scholarships"] },
  });
}
addEvent({
  title: "Scholarship Application Workshop",
  date: "2027-01-12",
  start: "15:00",
  end: "16:00",
  category: "Money",
  audience: ["Current students"],
  location: "Online",
  campus: "Online",
  description: "How to find scholarships you qualify for and write applications that stand out, before the February 1 priority deadline.",
  related: { services: ["financial-aid-and-scholarships", "writing-center"] },
});

// Careers
for (const [title, date] of [["Fall Career and Internship Fair", "2026-10-21"], ["Spring Career Fair", "2027-04-14"]]) {
  addEvent({
    title,
    date,
    start: "11:00",
    end: "15:00",
    category: "Career",
    audience: ["Current students", "Alumni"],
    location: "Main gym, Recreation & Fitness Center",
    campus: "Tacoma Bay campus",
    description: "More than 80 employers from across the Puget Sound region, hiring for internships, part-time jobs, and full-time roles. Bring copies of your resume.",
    related: { services: ["career-center"] },
  });
}
for (const date of ["2026-10-07", "2027-04-06"]) {
  addEvent({
    title: "Resume Lab",
    date,
    start: "12:00",
    end: "13:30",
    category: "Career",
    audience: ["Current students"],
    location: "Career Center",
    campus: "Tacoma Bay campus",
    description: "Drop in for a 15-minute resume review with a career counselor before the career fair.",
    related: { services: ["career-center"] },
  });
}

// Public lectures by faculty
for (const [department, title, date, about] of [
  ["marine-biology", "Orcas, Salmon, and a Changing Salish Sea", "2026-10-14", "how warming water and shifting salmon runs are reshaping life for the region's resident orcas"],
  ["geology", "Living With the Cascadia Subduction Zone", "2026-11-18", "what the geologic record says about the next great Northwest earthquake, and how communities can prepare"],
  ["computer-science", "Who Checks the Algorithm? Fairness in Everyday Software", "2026-12-09", "how the software behind loans, hiring, and benefits gets tested for fairness, and where it falls short"],
  ["public-health", "Wildfire Smoke and Community Health", "2027-01-13", "what a decade of smoky summers has taught researchers about protecting the people most at risk"],
  ["history", "Tacoma's Waterfront: A Working History", "2027-01-27", "the people, industries, and labor movements that built Commencement Bay"],
  ["environmental-science", "Rivers After the Dams Come Down", "2027-02-24", "what scientists have learned from watching Northwest rivers recover after dam removal"],
  ["economics", "Housing Costs in Puget Sound: What the Data Shows", "2027-03-10", "the forces behind the region's housing prices and which policies have made a measurable difference"],
  ["nursing", "Rural Nursing and the Future of Care", "2027-04-07", "how nurses are filling gaps in rural health care, from telehealth to mobile clinics"],
  ["philosophy", "Thinking Clearly About Artificial Intelligence", "2027-04-21", "the questions about trust, responsibility, and expertise that AI tools raise for everyone who uses them"],
  ["special-education", "Inclusive Classrooms That Work", "2027-05-19", "classroom practices that help students with and without disabilities learn together"],
]) {
  const speaker = faculty.find((f) => f.department === department && f.role === "Department chair");
  addEvent({
    title,
    date,
    start: "18:30",
    end: "20:00",
    category: "Academics",
    audience: ["Public", "Current students", "Alumni"],
    location: calendar.pick(["Auditorium, Salish Hall", "Lecture hall, Alder Hall", "Community room, Puget Library"]),
    campus: calendar.pick(["Tacoma Bay campus", "Olympia campus"]),
    description: `${speaker.title} ${speaker.name} talks about ${about}, followed by questions from the audience. Free and open to the public.`,
    related: { faculty: [speaker.id], departments: [department] },
  });
}
addEvent({
  title: "Undergraduate Research Symposium",
  date: "2027-05-13",
  start: "13:00",
  end: "17:00",
  category: "Academics",
  audience: ["Current students", "Public", "Families"],
  location: "Rainier Student Center",
  campus: "Tacoma Bay campus",
  description: "More than 150 students present research posters and talks from every college. Stop by, ask questions, and vote for the people's choice award.",
  related: { services: ["puget-library"] },
});

// Arts
for (const [title, date, description] of [
  ["Fall Concert: Wind Ensemble and Choirs", "2026-12-04", "The Wind Ensemble, Concert Choir, and Chamber Singers close the fall term with music from Holst to new work by student composers."],
  ["Winter Jazz Night", "2027-02-26", "The Cascadia State Jazz Orchestra and student combos play standards and originals. Tickets are free for students."],
  ["Spring Choral Concert", "2027-05-21", "The Concert Choir and Chamber Singers perform a program of Pacific Rim choral music."],
]) {
  addEvent({
    title,
    date,
    start: "19:30",
    end: "21:00",
    category: "Arts",
    audience: ["Public", "Current students", "Families"],
    location: "Recital hall, Salish Hall",
    campus: "Olympia campus",
    description,
    related: { departments: ["music"] },
  });
}
addEvent({
  title: "Senior Exhibition: Studio Art and Graphic Design",
  date: "2027-05-03",
  endDate: "2027-05-21",
  start: "10:00",
  end: "17:00",
  category: "Arts",
  audience: ["Public", "Current students", "Families"],
  location: "University Gallery, Cedar Commons",
  campus: "Tacoma Bay campus",
  description: "Graduating BFA students in studio art and graphic design show their capstone work. The gallery is open weekdays; the opening reception is May 6 from 5 to 7 pm.",
  related: { departments: ["studio-art", "graphic-design"] },
});

// Wellbeing
for (const [title, date, description] of [
  ["Managing Exam Stress", "2026-11-30", "Practical ways to plan your study time, sleep better, and manage anxiety before finals."],
  ["Sleep, Focus, and Studying", "2027-01-27", "A counselor and a sleep researcher on why sleep matters for learning, and small changes that help."],
  ["Managing Exam Stress", "2027-03-08", "Practical ways to plan your study time, sleep better, and manage anxiety before finals."],
]) {
  addEvent({
    title,
    date,
    start: "15:30",
    end: "16:30",
    category: "Wellbeing",
    audience: ["Current students"],
    location: "Group room, Counseling Center",
    campus: "Tacoma Bay campus",
    description,
    related: { services: ["counseling-center"] },
  });
}
for (const date of ["2026-10-28", "2027-02-10"]) {
  addEvent({
    title: "Fresh Food Market",
    date,
    start: "11:00",
    end: "14:00",
    category: "Wellbeing",
    audience: ["Current students"],
    location: "Plaza outside Cedar Commons",
    campus: "Tacoma Bay campus",
    description: "Free fresh produce from regional farms for any current student, no questions asked. Bring a bag if you can.",
    related: { services: ["basic-needs-center-and-food-pantry"] },
  });
}

// Community
addEvent({
  title: "New Student Convocation",
  date: "2026-09-22",
  start: "10:00",
  end: "11:30",
  category: "Community",
  audience: ["Current students", "Families"],
  location: "Main gym, Recreation & Fitness Center",
  campus: "Tacoma Bay campus",
  description: "The university welcomes the incoming class, followed by a resource fair with student services and clubs.",
  related: { services: ["new-student-orientation", "clubs-and-organizations"] },
});
addEvent({
  title: "Indigenous Peoples' Day Gathering",
  date: "2026-10-12",
  start: "12:00",
  end: "14:00",
  category: "Community",
  audience: ["Public", "Current students", "Faculty and staff"],
  location: "Multicultural Center",
  campus: "Tacoma Bay campus",
  description: "A gathering with regional tribal speakers, music, and a shared meal, hosted by the Native Student Alliance and the Multicultural Center.",
  related: { services: ["multicultural-center"] },
});
addEvent({
  title: "Veterans Day Recognition",
  date: "2026-11-10",
  start: "11:00",
  end: "12:00",
  category: "Community",
  audience: ["Public", "Current students", "Faculty and staff"],
  location: "Veterans lounge, Madrona Hall",
  campus: "Tacoma Bay campus",
  description: "The university honors student veterans and military-connected students, with remarks and a reception.",
  related: { services: ["veterans-services"] },
});
addEvent({
  title: "Commencement",
  date: "2027-06-12",
  start: "10:00",
  end: "13:00",
  category: "Community",
  audience: ["Current students", "Families", "Alumni", "Public"],
  location: "Harbor Stadium",
  campus: "Tacoma Bay campus",
  description: "Cascadia State celebrates the class of 2027. Graduates receive guest tickets through the Registrar; the ceremony is also streamed online.",
  related: { services: ["registrar"] },
});

// Admissions events for particular students (Your Path suggests them by
// student type and level). Fixed dates, no random draws, so adding them
// doesn't change any other event.
const targeted = [
  { title: "International Student Admissions Webinar", dates: ["2026-11-18", "2027-02-10"], start: "08:00", end: "09:00", category: "Admissions", audience: ["Prospective students"], location: "Online", campus: "Online", registration_required: true, levels: ["Undergraduate", "Graduate"], student_types: ["International"], description: "Admissions and International Student Services walk through applying from outside the U.S., English proficiency scores, financial documents, and getting your I-20. Scheduled early in the day for students in Asia.", related: { services: ["international-student-services", "admissions"] } },
  { title: "Transfer Credit Drop-In", dates: ["2027-01-27", "2027-04-21"], start: "15:00", end: "17:00", category: "Admissions", audience: ["Prospective students", "Current students"], location: "Transfer Center, Rainier Student Center", campus: "Tacoma Bay campus", levels: ["Undergraduate"], student_types: ["Transfer", "Returning adult"], description: "Bring your transcripts and see how your credits apply to the program you want. No appointment needed.", related: { services: ["transfer-center"] } },
  { title: "Returning to College: Information Session for Adult Learners", dates: ["2026-12-02", "2027-03-10"], start: "18:00", end: "19:00", category: "Admissions", audience: ["Prospective students"], location: "Online", campus: "Online", registration_required: true, levels: ["Undergraduate"], student_types: ["Returning adult"], description: "Finishing a degree around work and family: evening and online classes, credit for prior learning, aid for part-time students, and veterans' benefits.", related: { services: ["academic-advising", "financial-aid-and-scholarships", "veterans-services"] } },
  { title: "First-Year Admissions Q&A", dates: ["2026-11-04", "2027-01-13"], start: "18:00", end: "19:00", category: "Admissions", audience: ["Prospective students", "Families"], location: "Online", campus: "Online", registration_required: true, levels: ["Undergraduate"], student_types: ["First-year"], description: "Admissions counselors answer questions from high school students and their families about applying, deadlines, and what happens after you're admitted.", related: { services: ["admissions"] } },
  { title: "Graduate Funding and Assistantships Webinar", dates: ["2027-01-20"], start: "12:00", end: "13:00", category: "Money", audience: ["Prospective students"], location: "Online", campus: "Online", registration_required: true, levels: ["Graduate"], student_types: ["New graduate student", "International"], description: "How teaching and research assistantships, fellowships, and graduate loans work, and how to ask your program about openings.", related: { services: ["graduate-school-office", "financial-aid-and-scholarships"] } },
  { title: "Registration Help Drop-In", dates: ["2026-11-10", "2027-02-17", "2027-05-18"], start: "11:00", end: "13:00", category: "Academics", audience: ["Current students"], location: "Registrar, Rainier Student Center", campus: "Tacoma Bay campus", levels: ["Undergraduate", "Graduate"], student_types: ["Current student"], description: "Registrar and advising staff help with holds, waitlists, and building next term's schedule, the week registration opens.", related: { services: ["registrar", "academic-advising"] } },
];
for (const { dates, ...event } of targeted) for (const date of dates) addEvent({ ...event, date });

events.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));

// ---------------------------------------------------------------------------
// Colleges and departments
// ---------------------------------------------------------------------------
const collegeDescriptions = {
  "College of Engineering & Computing": "Engineering, computing, and security programs built around regional industry partners.",
  "College of Health & Human Services": "Clinical, community, and health programs that prepare students to care for people across the Northwest.",
  "Carver College of Business": "Business programs with small cohorts, applied projects, and close ties to Puget Sound employers.",
  "College of Arts & Letters": "Writing, design, languages, music, and the arts, taught by working scholars and artists.",
  "College of Science": "Life, physical, and earth sciences, with field research from the Salish Sea to the Cascades.",
  "College of Social & Behavioral Sciences": "The study of people, societies, and institutions, with strong research and policy training.",
  "College of Education": "Teacher preparation and education leadership for schools and colleges.",
};

const collegeList = Object.keys(colleges).map((name) => ({ id: collegeId(name), name, description: collegeDescriptions[name] }));
const departments = Object.entries(colleges).flatMap(([college, fields]) =>
  fields.map(([field, cip]) => ({
    id: slug(field),
    name: `Department of ${field}`,
    field,
    college: collegeId(college),
    cip,
    course_prefix: prefixFor(field),
  }))
);

// Careers: labor market numbers for the occupations in content/careers/occupations.json
// (real SOC codes and titles, matched to fields by CIP code; the numbers are
// made up). The fields follow what Lightcast returns, so a real feed can write
// the same shape. Ranges are set by SOC code, most specific first, so a nurse
// practitioner and a fitness trainer land in believable places.
const careerRandom = makeRandom(SEED + 3);
const occupations = JSON.parse(readFileSync(join(root, "content/careers/occupations.json"), "utf8"));
const bySoc = (table, soc) => table.find(([prefix]) => soc.startsWith(prefix))[1];

// Washington median annual wage, in thousands
const WAGE_BANDS = [
  ["11-1011", [200, 240]], ["11-9032", [125, 145]], ["11-9033", [110, 130]], ["11-9051", [62, 72]], ["11-9151", [80, 92]], ["11-", [125, 175]],
  ["13-2082", [52, 62]], ["13-", [72, 105]],
  ["15-1232", [60, 70]], ["15-1221", [150, 175]], ["15-1252", [145, 170]], ["15-", [100, 145]],
  ["17-", [100, 135]],
  ["19-4", [50, 64]], ["19-3022", [66, 78]], ["19-1", [78, 105]], ["19-2", [85, 115]], ["19-3", [80, 110]],
  ["21-1094", [50, 58]], ["21-1093", [46, 54]], ["21-", [58, 75]],
  ["23-1011", [145, 175]], ["23-", [62, 74]],
  ["25-1", [78, 105]], ["25-2", [76, 92]], ["25-4", [56, 72]], ["25-9", [82, 98]],
  ["27-2042", [40, 55]], ["27-1012", [38, 50]], ["27-1013", [50, 64]], ["27-", [58, 95]],
  ["29-1171", [130, 150]], ["29-1141", [98, 112]], ["29-1128", [58, 70]], ["29-9091", [58, 70]], ["29-1031", [72, 84]], ["29-", [92, 112]],
  ["33-", [82, 98]], ["39-", [44, 54]],
];
// Ten-year growth, in percent
const GROWTH_BANDS = [
  ["29-1171", [35, 45]], ["15-2051", [25, 36]], ["15-1212", [22, 33]], ["15-", [8, 26]], ["29-", [5, 20]], ["39-", [10, 16]],
  ["27-3023", [-6, -2]], ["27-", [-3, 6]], ["25-", [-1, 6]], ["33-", [1, 4]], ["23-", [2, 8]], ["21-", [4, 12]],
  ["11-", [3, 14]], ["13-", [3, 12]], ["17-", [2, 10]], ["19-", [2, 10]],
];
// Jobs in Washington
const EMPLOYMENT_BANDS = [
  ["15-1252", [70000, 80000]], ["29-1141", [60000, 68000]], ["11-1021", [60000, 70000]], ["13-2011", [30000, 35000]], ["25-2021", [25000, 30000]],
  ["19-2011", [80, 160]], ["15-2021", [100, 200]], ["19-3041", [80, 160]], ["19-3093", [120, 240]],
  ["19-", [400, 2500]], ["25-1", [400, 2500]], ["27-", [1000, 6000]], ["", [2000, 15000]],
];

const COMMON_SKILLS = ["Communication", "Teamwork", "Problem solving", "Leadership", "Detail oriented", "Writing", "Time management", "Customer service", "Critical thinking", "Research"];
const GROUP_SKILLS = {
  "15": { specialized: ["Software development", "Cloud computing", "Data analysis", "Machine learning", "Network security", "Agile methodology"], software: ["Python", "SQL", "Java", "Amazon Web Services", "Git", "Linux", "Microsoft Azure"] },
  "29": { specialized: ["Patient care", "Electronic health records", "Care coordination", "Patient education", "Clinical assessment"], software: ["Epic (EHR)", "Microsoft Office"] },
  "11": { specialized: ["Budgeting", "Project management", "Stakeholder management", "Process improvement", "Strategic planning"], software: ["Microsoft Excel", "Salesforce", "Tableau", "SAP"] },
  "13": { specialized: ["Financial analysis", "Forecasting", "Project management", "Process improvement", "Data analysis"], software: ["Microsoft Excel", "Salesforce", "Tableau", "SAP"] },
  "17": { specialized: ["Computer-aided design", "Prototyping", "Systems engineering", "Quality assurance", "Project management"], software: ["AutoCAD", "SolidWorks", "MATLAB"] },
  "19": { specialized: ["Research design", "Data collection", "Laboratory techniques", "Statistical analysis", "Technical writing", "Fieldwork"], software: ["R", "Python", "ArcGIS", "Microsoft Excel"] },
  "21": { specialized: ["Case management", "Crisis intervention", "Community outreach", "Counseling", "Documentation"], software: ["Microsoft Office", "Case management software"] },
  "23": { specialized: ["Legal research", "Contract review", "Litigation support", "Compliance"], software: ["Westlaw", "Microsoft Word"] },
  "25": { specialized: ["Lesson planning", "Curriculum development", "Classroom management", "Student assessment", "Differentiated instruction"], software: ["Google Workspace", "Canvas LMS"] },
  "27": { specialized: ["Storytelling", "Visual design", "Content creation", "Editing", "Brand strategy"], software: ["Adobe Photoshop", "Adobe InDesign", "Figma", "Pro Tools"] },
  "33": { specialized: ["Investigations", "Report writing", "De-escalation", "Public safety"], software: ["Records management systems"] },
  "39": { specialized: ["Fitness instruction", "Program design", "Motivational coaching"], software: ["Microsoft Office"] },
};
// Fictional employers, by the college the occupation's first field belongs to
const EMPLOYERS = {
  "College of Engineering & Computing": ["Evergreen Software", "Salish Sea Analytics", "Northbend Cloud", "Rainier Engineering Group", "Cascadia Power & Light", "Skagit Aerospace", "Ridgeline Manufacturing", "Tidewater Technologies"],
  "College of Health & Human Services": ["Cascade Regional Medical Center", "Puget Harbor Health", "Olympic Valley Clinics", "Rainshadow Children's Hospital", "Riverbend Community Health", "Cascadia County Human Services", "Summit Sports Medicine"],
  "Carver College of Business": ["Pacific Crest Bank", "Driftwood Logistics", "Summit Ridge Partners", "Columbia Gorge Insurance", "Northwest Trail Outfitters", "Mossrock Financial"],
  "College of Arts & Letters": ["Sound & Story Media", "Driftwood Press", "Northlight Studios", "Evergreen Arts Collective", "Tidewater Creative", "Port Alder Symphony"],
  "College of Science": ["Coastal Watershed Institute", "Puget BioWorks", "Fernwood Environmental", "Northwest Marine Research Center", "Glacier Peak Labs", "Cascadia Geological Survey"],
  "College of Social & Behavioral Sciences": ["Cascadia County Superior Court", "Harbor Lights Family Services", "Riverstone Housing Alliance", "Port Alder Police Department", "Cascadia Policy Institute", "Insight Northwest Research"],
  "College of Education": ["Mossrock School District", "Fernhill Public Schools", "Tideline Community College", "Cedar Hollow Academy", "Cascadia State University"],
};
const collegeOfCip = Object.fromEntries(Object.entries(colleges).flatMap(([college, fields]) => fields.map(([, cip]) => [cip, college])));
const keywordsOfCip = Object.fromEntries(Object.values(colleges).flat().map(([, cip, , keywords]) => [cip, keywords]));
// Sentence case; short keywords like "rn" and "ai" are search terms, not skills
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const pickSome = (list, count) => {
  const pool = [...list];
  const chosen = [];
  while (chosen.length < count && pool.length) chosen.push(...pool.splice(careerRandom.between(0, pool.length - 1), 1));
  return chosen;
};
const toHundred = (n) => Math.round(n / 100) * 100;
const wageSpread = (median) => ({
  p10: toHundred(median * careerRandom.between(55, 65) / 100),
  p25: toHundred(median * careerRandom.between(75, 82) / 100),
  median: toHundred(median),
  p75: toHundred(median * careerRandom.between(118, 128) / 100),
  p90: toHundred(median * careerRandom.between(140, 160) / 100),
});
// The year of postings, ending with the data's month
const POSTING_MONTHS = Array.from({ length: 12 }, (_, i) => `${i < 3 ? 2025 : 2026}-${String(((i + 9) % 12) + 1).padStart(2, "0")}`);

const careers = occupations.map((o) => {
  const [low, high] = bySoc(WAGE_BANDS, o.soc);
  const median = careerRandom.between(low, high) * 1000;
  const growth = careerRandom.between(...bySoc(GROWTH_BANDS, o.soc));
  const employment = careerRandom.between(...bySoc(EMPLOYMENT_BANDS, o.soc));
  const openings = Math.max(10, Math.round(employment * careerRandom.between(7, 12) / 100 + (employment * Math.max(growth, 0)) / 1000));
  const monthly = (openings / 12) * careerRandom.between(110, 180) / 100;
  const trend = careerRandom.between(-15, 20) / 100;
  const group = GROUP_SKILLS[o.soc.slice(0, 2)] ?? GROUP_SKILLS[o.soc.startsWith("31") ? "29" : "13"];
  const fieldKeywords = [...new Set(o.cips.flatMap((cip) => keywordsOfCip[cip]))].filter((k) => k.length > 3).map(capitalize);
  return {
    id: o.id,
    region: "Washington",
    vintage: "2026",
    wages: { washington: wageSpread(median), national: wageSpread(median * careerRandom.between(86, 96) / 100) },
    employment,
    growth_percent: growth,
    annual_openings: openings,
    postings: POSTING_MONTHS.map((month, i) => ({ month, count: Math.max(1, Math.round(monthly * (1 + (trend * i) / 11) * careerRandom.between(85, 115) / 100)) })),
    skills: [
      ...pickSome([...fieldKeywords, ...group.specialized], 4).map((name) => ({ name, type: "specialized" })),
      ...pickSome(COMMON_SKILLS, 3).map((name) => ({ name, type: "common" })),
      ...pickSome(group.software, 2).map((name) => ({ name, type: "software" })),
    ],
    employers: pickSome(EMPLOYERS[collegeOfCip[o.cips[0]]], 4),
  };
});

// Program pages: three highlights, a classroom photo, and a student story for
// each program, on their own stream so nothing else changes. Photos are keys
// into src/lib/photos.ts. Stories are fictional; each photo always has the
// same name, so a face never gets two names.
const storyRandom = makeRandom(SEED + 4);
const fieldOf = Object.fromEntries(Object.values(colleges).flat().map(([field, , careers]) => [slug(field), { field, careers }]));
const HIGHLIGHTS = [
  { title: "Learn by doing", text: (f) => `Labs, studios, and fieldwork in ${f} start early, not just in your last year.` },
  { title: "Small classes", text: (f) => `Most ${f} classes have fewer than 30 students, so faculty know your name and your goals.` },
  { title: "Regional partners", text: (f) => `Projects and internships with Pacific Northwest employers put ${f} to work.` },
  { title: "Faculty who practice", text: (f) => `Learn from faculty who still work, research, and publish in ${f}.` },
  { title: "A capstone that counts", text: () => "Finish with a project you can show employers and graduate schools." },
  { title: "Career support from day one", text: () => "Advisors and the Career Center help you plan internships and your first job." },
];
const FLEXIBLE = { title: "Flexible scheduling", text: () => "Evening, hybrid, and online options fit around work and family." };
const SCENES = ["students-class-2", "students-class-3", "students-class-4", "students-campus-6"];
const STORY_PEOPLE = {
  undergraduate: [["profile-student-1", "Rohan S."], ["profile-student-2", "Maddie L."], ["profile-student-3", "Clara W."]],
  graduate: [["profile-adult-1", "Daniel C."], ["profile-adult-2", "Marisol R."], ["profile-adult-3", "Tanya B."], ["profile-adult-4", "Greg H."]],
};
const QUOTES = [
  (f, c) => `I came in curious about ${f} and left with a plan. Internships showed me what a ${c} really does day to day.`,
  (_f, c) => `My professors knew my name from the first week. They connected me with the people who hired me as a ${c}.`,
  () => `The projects felt like real work, because they were. I graduated with a portfolio, not just a transcript.`,
  (f) => `I was working while I studied, and the schedule made it possible. I never felt like I was doing ${f} alone.`,
  (_f, c) => `The capstone was the hardest thing I've done and the most useful. It's what I talked about in every interview for ${c} roles.`,
];
const programStories = programs.map((p) => {
  const { field, careers: fieldCareers } = fieldOf[p.department];
  // In a sentence: "computer science", but "English" keeps its capital
  const subject = (field === "English" ? field : field.toLowerCase()).replace(" & ", " and ");
  const pool = p.modality === "In person" ? HIGHLIGHTS : [FLEXIBLE, ...HIGHLIGHTS];
  const chosen = [];
  while (chosen.length < 3) {
    const h = storyRandom.pick(pool);
    if (!chosen.includes(h)) chosen.push(h);
  }
  const grad = ["Master's", "Doctorate", "Certificate"].includes(p.level);
  const [photo, name] = storyRandom.pick(STORY_PEOPLE[grad ? "graduate" : "undergraduate"]);
  const graduated = storyRandom.chance(0.6);
  return {
    id: p.id,
    highlights: chosen.map((h) => ({ title: h.title, text: h.text(subject) })),
    scene: storyRandom.pick(SCENES),
    story: {
      name,
      photo,
      role: graduated ? `${p.name}, class of ${storyRandom.between(2021, 2025)}` : `${p.name} student`,
      quote: storyRandom.pick(QUOTES)(subject, storyRandom.pick(fieldCareers)),
    },
  };
});

const outDir = join(root, "content/generated");
mkdirSync(outDir, { recursive: true });
const save = (name, rows) => writeFileSync(join(outDir, `${name}.json`), JSON.stringify(rows, null, 2) + "\n");
save("colleges", collegeList);
save("departments", departments);
save("programs", programs);
save("courses", courses);
save("services", services);
save("faculty", faculty);
save("events", events);
save("careers", careers);
save("program-stories", programStories);
console.log(`Wrote ${collegeList.length} colleges, ${departments.length} departments, ${programs.length} programs, ${courses.length} courses, ${services.length} services, ${faculty.length} faculty, ${events.length} events, ${careers.length} careers, and ${programStories.length} program stories.`);
