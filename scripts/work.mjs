/**
 * WORK tab — Cypher Business worker attributes for the NPC sheet.
 *
 * Storage:
 * - Scalar fields live at flags.cypher-npc-elegance.work.<key>.
 * - Newline-separated lists live at flags.cypher-npc-elegance.workLists.<key>.
 *
 * Keys are camelCase forms of the template's kebab-case data-save keys so
 * importers map directly without a translation table (same convention as
 * dossier.mjs / monster.mjs).
 *
 * Field types: text (default) | area | number | select | list | dial.
 * - select fields resolve their options from the choice set named in
 *   `options` (see _prepareWorkSections in npc-sheet.mjs); option labels
 *   are localized via CNE.Work.Domains / Shifts / Statuses.
 * - dial fields render as [n] brackets with min/max bounds, mirroring the
 *   Cypher Business role stats (productivity/morale/loyalty 0-10,
 *   strength 0-5).
 * - gmOnly fields are baked away from non-GM clients entirely (the flag
 *   value never reaches their DOM).
 */

import { MODULE_ID } from "./constants.mjs";

/** Cypher Business domains (role domain select). */
export const WORK_DOMAINS = ["leadership", "operations", "marketing", "finance", "security"];

/** Shift patterns. */
export const WORK_SHIFTS = ["day", "night", "rotating", "onCall"];

/** Employment status. */
export const WORK_STATUSES = ["active", "suspended", "former"];

export const WORK_SECTIONS = [
  {
    id: "position",
    name: "Position & Pay",
    short: "Position",
    accent: "#d4af37",
    summary: "Where this worker is employed and on what terms.",
    fields: [
      { key: "jobTitle", label: "Job title", placeholder: "Head cook, floor runner, bouncer…" },
      { key: "employer", label: "Employer / business", placeholder: "The Gilded Lily…" },
      { key: "domain", label: "Domain", type: "select", options: "domains" },
      { key: "status", label: "Status", type: "select", options: "statuses" },
      { key: "shift", label: "Shift", type: "select", options: "shifts" },
      { key: "wage", label: "Wage (shins / week)", type: "number", min: 0 },
      { key: "hireDate", label: "Hired", placeholder: "Season, year…" },
      { key: "reportsTo", label: "Reports to", placeholder: "Manager, foreman, owner…" }
    ]
  },
  {
    id: "performance",
    name: "Performance",
    short: "Performance",
    accent: "#5da876",
    summary: "The Cypher Business worker dials, tracked on the NPC.",
    groups: [
      { name: "Worker dials", keys: ["productivity", "morale", "loyalty", "strength"], dialList: true },
      { name: "", keys: ["lastReview", "reviewNotes"] }
    ],
    fields: [
      { key: "productivity", label: "Productivity", type: "dial", min: 0, max: 10, hint: "0–10" },
      { key: "morale", label: "Morale", type: "dial", min: 0, max: 10, hint: "0–10" },
      { key: "loyalty", label: "Loyalty", type: "dial", min: 0, max: 10, hint: "0–10" },
      { key: "strength", label: "Strength", type: "dial", min: 0, max: 5, hint: "0–5" },
      { key: "lastReview", label: "Last review", placeholder: "Week 12 — praised in front of the crew…" },
      { key: "reviewNotes", label: "Review notes", type: "area", rows: 4, wide: true, placeholder: "How the last few weeks have gone…" }
    ]
  },
  {
    id: "duties",
    name: "Duties & Skills",
    short: "Duties",
    accent: "#4a90d9",
    summary: "What the worker actually does all week.",
    fields: [
      { key: "duties", label: "Duties", type: "list", wide: true },
      { key: "skills", label: "Work skills", type: "list", wide: true },
      { key: "certifications", label: "Certifications / permits", type: "list", wide: true }
    ]
  },
  {
    id: "notes",
    name: "Work Notes",
    short: "Notes",
    accent: "#9b6dd6",
    summary: "Free-form notes for the GM — schedules, promises, side deals.",
    fields: [
      { key: "workNotes", label: "Work notes", type: "area", rows: 6, wide: true, placeholder: "Schedules, promises, side deals, rumours from the floor…" },
      { key: "managerNotes", label: "Manager notes (GM eyes)", type: "area", rows: 6, wide: true, gmOnly: true, placeholder: "What the GM knows about this worker — never shown to players." }
    ]
  }
];

/* ================================================================
   RANDOM FILL — flavor pools + generator for the dice button
   ================================================================ */

/** Flavor pools for the dice button's random WORK fill. GM-facing
 *  generator input only — nothing here is authoritative game data. */
export const WORK_RANDOM = {
  titles: ["Clerk", "Shop hand", "Guard", "Cook", "Porter", "Bookkeeper", "Bartender", "Apprentice", "Foreman", "Stablehand", "Server", "Stockkeeper"],
  employers: ["The Gilded Lily", "Brass Lantern Tavern", "Marlowe & Sons Trading", "Sable Freight Co.", "The Copper Kettle", "Red Lion Outfitters", "Hollow Market Stalls", "Verin's Warehouses"],
  supervisors: ["Mara Voss", "Dain Ketter", "Old Tam", "Bess Amberly", "Corin Hale", "Sera Quist", "Ruk the Foreman", "Mistress Vane"],
  duties: ["Open the shop", "Count the till", "Stock the shelves", "Greet customers", "Take deliveries", "Mind the ledger", "Sweep and mop", "Watch the door", "Prepare orders", "Run errands", "Tend the fire", "Polish the brass"],
  skills: ["Bartering", "Quick arithmetic", "Knife work", "Rope tying", "First aid", "Haggling", "Inventory keeping", "Driving carts", "Brewing", "Lockpicking", "Customer service", "Sewing"],
  certs: ["Guild apprenticeship seal", "Harbor work permit", "Food handler's mark", "City watch clearance", "Merchant guild token", "Teamster license", "Scribe certification", "Apothecary basics"],
  reviewNotes: ["Steady hands, few complaints.", "Slow to start, sharp once moving.", "Customers ask for them by name.", "Needs watching around the till.", "Strong week; keep the shifts coming.", "Frequently late on market days."],
  workNotes: ["Reliable on market days.", "Asking for an advance on wages.", "Moonlights at the fighting pit.", "Saving for a set of proper tools.", "Knows everyone on the dock row.", "Owed a favor by the night watch."],
  managerNotes: ["Keep an eye on the till after close.", "Owes money to a guild factor.", "Related to a rival house — use carefully.", "Has been asking about the back room.", "Good candidate for a promotion.", "May be looking for a new employer."]
};

/**
 * Random WORK fill — pure and Foundry-free.
 * Returns an actor.update-ready object keyed by full flag paths, so the
 * sheet action stays a one-liner and tests can inject a seeded rng.
 * @param {() => number} rng  Random source in [0, 1); injectable for tests.
 * @returns {Object<string, *>}
 */
export function randomWorkData(rng = Math.random) {
  const randInt = (min, max) => min + Math.floor(rng() * (max - min + 1));
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const pickSome = (arr, min, max) => {
    const pool = [...arr];
    for (let i = pool.length - 1; i > 0; i--) {  // Fisher–Yates
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, randInt(min, Math.min(max, pool.length))).join("\n");
  };
  const week = () => `Week ${randInt(1, 52)}`;
  const f = `flags.${MODULE_ID}`;
  return {
    [`${f}.work.jobTitle`]: pick(WORK_RANDOM.titles),
    [`${f}.work.employer`]: pick(WORK_RANDOM.employers),
    [`${f}.work.domain`]: pick(WORK_DOMAINS),
    [`${f}.work.status`]: pick(WORK_STATUSES),
    [`${f}.work.shift`]: pick(WORK_SHIFTS),
    [`${f}.work.wage`]: randInt(2, 20),
    [`${f}.work.hireDate`]: week(),
    [`${f}.work.reportsTo`]: pick(WORK_RANDOM.supervisors),
    [`${f}.work.productivity`]: randInt(0, 10),
    [`${f}.work.morale`]: randInt(0, 10),
    [`${f}.work.loyalty`]: randInt(0, 10),
    [`${f}.work.strength`]: randInt(0, 5),
    [`${f}.work.lastReview`]: week(),
    [`${f}.work.reviewNotes`]: pick(WORK_RANDOM.reviewNotes),
    [`${f}.work.workNotes`]: pick(WORK_RANDOM.workNotes),
    [`${f}.work.managerNotes`]: pick(WORK_RANDOM.managerNotes),
    [`${f}.workLists.duties`]: pickSome(WORK_RANDOM.duties, 2, 4),
    [`${f}.workLists.skills`]: pickSome(WORK_RANDOM.skills, 2, 4),
    [`${f}.workLists.certifications`]: pickSome(WORK_RANDOM.certs, 1, 3)
  };
}
