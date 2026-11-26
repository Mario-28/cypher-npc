/**
 * Monster Stats — section/field definitions and Enemy Sheet HTML importer.
 *
 * When the NPC type is "monster", the Persona tab is replaced by a Monster
 * Stats dossier whose layout mirrors the "Cypher Enemy Dossier" single-file
 * HTML template. Field values are stored under:
 *
 *   flags.cypher-npc-elegance.monster.<key>       scalars (strings)
 *   flags.cypher-npc-elegance.monsterLists.<key>  newline-separated lists
 *   flags.cypher-npc-elegance.monsterAttacks      JSON attack profiles
 *
 * Keys are camelCase forms of the template's kebab-case `data-save` keys
 * ("attack-level" -> "attackLevel"), so the importer can map directly.
 */

/** Text input shorthand. */
const F = (key, label, hint = "", opts = {}) =>
  ({ key, label, hint, type: "input", wide: !!opts.wide, rows: 0, placeholder: opts.placeholder ?? "" });

/** Textarea shorthand. */
const T = (key, label, hint = "", wide = true, rows = 3) =>
  ({ key, label, hint, type: "area", wide, rows, placeholder: "" });

/** Newline-separated list (editable-list UI). */
const L = (key, label, hint = "", wide = true) =>
  ({ key, label, hint, type: "list", wide, rows: 0, placeholder: "" });

/** Number input (level overrides). */
const N = (key, label, hint = "") =>
  ({ key, label, hint, type: "number", wide: false, rows: 0, placeholder: "", max: 10 });

/** Group divider inside a monster page. */
const G = (name, keys) => ({ name, keys, dialList: false });

export const MONSTER_SECTIONS = [
  {
    id: "main",
    name: "Main",
    short: "Main",
    accent: "#ff8b9e",
    summary: "At-a-glance dashboard: core stats, classification, and quick-reference summaries.",
    isDashboard: true,
    groups: [],
    fields: []
  },
  {
    id: "statistics",
    name: "Statistics",
    short: "Stats",
    accent: "#ff8b9e",
    summary: "Core creature statistics, level overrides, movement and senses.",
    groups: [
      G("At a Glance", ["motive", "environment"]),
      G("Level Overrides", ["attackLevel", "defenseLevel", "mightDefense", "speedDefense", "intellectDefense", "initiativeLevel", "perceptionLevel", "stealthLevel"]),
      G("Modifications & Defenses", ["modifications", "armorNotes"]),
      G("Movement & Senses", ["movementModes", "attackReach", "senses", "communications"]),
      G("Special Rules", ["specialRules"])
    ],
    fields: [
      F("motive", "Motive", "What drives this enemy?", { placeholder: "Hunger, survival, conquest, duty, revenge…" }),
      F("environment", "Environment", "Habitat, terrain, activity times, usual numbers.", { placeholder: "Where it lives; encountered singly, in pairs, or in groups…" }),
      N("attackLevel", "Default attack level", "Sets the difficulty of PCs defending. Blank = base level."),
      N("defenseLevel", "Default defense level", "Sets the difficulty of PCs attacking. Blank = base level."),
      N("mightDefense", "Might defense level", "Optional exception for Might-based effects. Blank = default defense."),
      N("speedDefense", "Speed defense level", "Optional exception for Speed-based defenses. Blank = default defense."),
      N("intellectDefense", "Intellect defense level", "Optional exception for Intellect-based effects. Blank = default defense."),
      N("initiativeLevel", "Initiative level", "Optional exception for initiative tasks. Blank = base level."),
      N("perceptionLevel", "Perception level", "Optional exception for observation tasks. Blank = base level."),
      N("stealthLevel", "Stealth level", "Optional exception for stealth tasks. Blank = base level."),
      T("modifications", "Modifications", "Record every other task-specific level or rule exception.", true, 3),
      T("armorNotes", "Armor exceptions", "When does protection apply or fail?", true, 3),
      F("movementModes", "Movement modes", "Walk, fly, swim, burrow, climb, teleport.", { placeholder: "Short walking; long flying" }),
      F("attackReach", "Reach / range", "Default reach; individual attacks have their own ranges.", { placeholder: "Immediate" }),
      F("senses", "Senses", "Detection ranges and important limitations.", { placeholder: "Vision, scent, vibration, psychic awareness…" }),
      F("communications", "Languages / communication", "Useful for both monsters and intelligent opponents.", { placeholder: "Languages, signals, telepathy, or nonverbal…" }),
      T("specialRules", "Special rules / custom statistics", "Unusual, setting-specific mechanics.", true, 4)
    ]
  },
  {
    id: "combat",
    name: "Combat",
    short: "Combat",
    accent: "#ff7d8c",
    summary: "Tactics, attack behaviour, combat priorities and retreat triggers.",
    groups: [
      G("Combat Overview", ["combat", "actionEconomy", "preferredTargets"]),
      G("Combat Flow", ["opening", "routine", "retreat", "groupTactics"])
    ],
    fields: [
      T("combat", "Combat", "The standard creature entry: tactics, attacks, special combat rules.", true, 5),
      F("actionEconomy", "Actions / multiattacks", "Record an explicit exception, not an assumed extra turn.", { placeholder: "One action per turn; special multi-target attack…" }),
      F("preferredTargets", "Preferred targets", "Who does it attack first?", { placeholder: "Isolated prey, spellcasters, wounded enemies…" }),
      T("opening", "Opening move", "What it does when conflict begins.", true, 3),
      T("routine", "Combat routine", "A short priority list the GM can follow.", true, 3),
      T("retreat", "Retreat / surrender", "Trigger and behaviour; a GM-facing cue.", true, 3),
      T("groupTactics", "Group tactics", "Coordination, reinforcements, terrain use.", true, 3)
    ]
  },
  {
    id: "abilities",
    name: "Abilities",
    short: "Abilities",
    accent: "#ffa0aa",
    summary: "Powers, resistances, weaknesses, conditions and ongoing effects.",
    groups: [
      G("Powers & Traits", ["abilities", "passive"]),
      G("Protection & Weaknesses", ["immunities", "resistances", "weaknesses", "regeneration", "ongoingDamage", "conditionsInflicted"]),
      G("Boss & Phase Mechanics", ["phases", "bossActions", "resources"])
    ],
    fields: [
      L("abilities", "Special abilities", "For each: trigger, action, range, target, level, duration, limit and full effect."),
      L("passive", "Passive traits", "Always-active capabilities and rules exceptions."),
      T("immunities", "Immunities", "Specify the exact effect and whether immunity is total.", true, 3),
      T("resistances", "Resistances", "Specify reduction or level changes; do not assume half damage.", true, 3),
      T("weaknesses", "Weaknesses / vulnerabilities", "Include an explicit mechanical effect and how PCs can discover it.", true, 3),
      F("regeneration", "Regeneration / healing", "Amount, timing, limits, and prevention.", { placeholder: "Recovers… health each round unless…" }),
      T("ongoingDamage", "Poison / disease / ongoing damage", "Defense stat and level, onset, damage, repeat interval, duration, cure.", true, 3),
      T("conditionsInflicted", "Conditions inflicted", "Mechanical effects and how they end.", true, 3),
      T("phases", "Phases / transformations", "Optional. State trigger and stat changes.", true, 3),
      T("bossActions", "Special encounter actions", "Optional house rules only; timing, limits and counterplay.", true, 3),
      T("resources", "Limited resources / charges", "Optional counters, cooldowns, ammunition.", true, 3)
    ]
  },
  {
    id: "profile",
    name: "Profile",
    short: "Profile",
    accent: "#f4acb5",
    summary: "Description, classification, behaviour and ecology.",
    groups: [
      G("Description & Classification", ["tags", "hook", "description", "appearanceShort", "species", "role", "size", "faction", "signs", "physiology"]),
      G("Behaviour & Ecology", ["behavior", "ecology", "interaction", "leverage", "portrayal"])
    ],
    fields: [
      F("tags", "Tags / keywords", "Comma-separated; one or two words each.", { placeholder: "undead, fire, swarm, ancient…" }),
      T("hook", "One-line hook", "A single sentence that sells this creature at the table.", true, 2),
      T("description", "Description", "The standard first-impression creature description.", true, 5),
      T("appearanceShort", "Appearance summary", "Vivid 2–4 sentence impression for quick reference.", true, 3),
      F("species", "Species / creature kind", "", { placeholder: "Beast, humanoid, undead, construct, spirit, alien…" }),
      F("role", "Encounter role", "Descriptive label only; not an official statistic.", { placeholder: "Skirmisher, brute, ambusher, controller, leader…" }),
      F("size", "Size / scale", "", { placeholder: "Tiny, human-sized, enormous; height or length…" }),
      F("faction", "Faction / allegiance", "", { placeholder: "Pack, cult, army, corporation, solitary…" }),
      T("signs", "Signs of its presence", "Clues PCs can notice before meeting it.", true, 3),
      T("physiology", "Physiology / nature", "Useful physical facts without PC anatomy fields.", true, 3),
      T("behavior", "Behavior", "Temperament, intelligence and decision-making.", true, 3),
      T("ecology", "Ecology / habits", "Food, shelter, territory, life cycle and relationships.", true, 3),
      T("interaction", "Interaction", "The standard entry: how to deal with it outside combat.", true, 4),
      T("leverage", "Leverage / appeasement", "What can stop it without a fight?", true, 3),
      T("portrayal", "Portrayal cues", "GM-facing sound, motion and speech cues.", true, 3)
    ]
  },
  {
    id: "encounter",
    name: "Encounter",
    short: "Encounter",
    accent: "#ee7489",
    summary: "Use at the table, setup, intrusions, loot and GM-only secrets.",
    groups: [
      G("Use & Setup", ["use", "numberAppearing", "location", "terrain", "allies", "objectives", "counterplay"]),
      G("GM Intrusion", ["intrusions"]),
      G("Loot & Consequences", ["loot", "cyphers", "artifacts", "aftermath", "secrets"])
    ],
    fields: [
      T("use", "Use", "The standard entry: adventure hooks and reasons to encounter this foe.", true, 4),
      F("numberAppearing", "Number appearing", "Descriptive encounter choice.", { placeholder: "Single; pair; 1d6; a pack…" }),
      F("location", "Encounter location", "", { placeholder: "Lair, ruins, city street, laboratory…" }),
      T("terrain", "Terrain / hazards", "Cover, obstacles, environmental danger and escape routes.", true, 3),
      T("allies", "Allies / reinforcements", "What brings assistance and how quickly?", true, 3),
      T("objectives", "Enemy objectives", "What does victory mean besides killing the PCs?", true, 3),
      T("counterplay", "Counterplay / discovery", "Clues to tactics, vulnerabilities and noncombat solutions.", true, 3),
      L("intrusions", "GM intrusion ideas", "One complication per item; add any affected defense level and precise effect."),
      T("loot", "Loot", "The standard creature entry: carried items or valuables.", true, 3),
      T("cyphers", "Cyphers", "Names, levels, effects or a reference. Leave blank if none.", true, 3),
      T("artifacts", "Artifacts / oddities", "Include artifact level and depletion if relevant.", true, 3),
      T("aftermath", "Aftermath", "Consequences of defeat, escape, capture or negotiation.", true, 3),
      T("secrets", "GM-only secrets", "Hidden origin, true allegiance, concealed weakness…", true, 3)
    ]
  },
  {
    id: "tracker",
    name: "Tracker",
    short: "Tracker",
    accent: "#ff97a5",
    summary: "Session state, active effects, resources and source attribution.",
    groups: [
      G("Encounter State", ["condition", "round"]),
      G("Effects & Resources", ["activeEffects", "resourceTracker", "sessionNotes", "notes"]),
      G("Source", ["source"])
    ],
    fields: [
      F("condition", "Current condition", "", { placeholder: "Healthy, wounded, subdued, dead, fleeing…" }),
      F("round", "Round / turn", "", { placeholder: "Encounter round or initiative position…" }),
      L("activeEffects", "Active effects", "Source · mechanical effect · remaining duration · end trigger."),
      T("resourceTracker", "Resource tracker", "Spent uses, ammunition and ability availability.", true, 3),
      T("sessionNotes", "Session notes", "Anything that changed during play.", true, 3),
      T("notes", "Notes", "Freeform GM notes — impressions, rulings, adaptations.", true, 4),
      F("source", "Source / attribution", "Book, page, URL or original creation.", { placeholder: "Original creature; book and page; reference…" })
    ]
  }
];

/**
 * Editable-list aria-labels in the enemy sheet template → our list keys.
 */
export const MONSTER_LIST_LABELS = {
  "Special abilities": "abilities",
  "Passive traits": "passive",
  "GM intrusion ideas": "intrusions",
  "Active effects": "activeEffects"
};

/** Attack-profile schema keys (from the enemy sheet attack cards). */
export const MONSTER_ATTACK_KEYS = [
  "name", "level", "damage", "range", "defense", "pool", "type", "targets", "armor", "limit", "effect"
];

/**
 * Parse a filled Cypher Enemy Sheet HTML document.
 * Prefers the embedded JSON state (exported HTML); falls back to DOM scraping.
 * @param {Document} doc  Result of DOMParser.parseFromString(html, "text/html").
 * @returns {{scalars: Record<string,string>, lists: Record<string,string[]>, attacks: object[]}}
 */
export function extractMonsterData(doc) {
  // --- Strategy 1: embedded JSON state (Save filled HTML export) ---
  const sheetData = doc.querySelector("#sheet-data");
  if (sheetData) {
    try {
      const embedded = JSON.parse(sheetData.textContent);
      if (embedded.state && typeof embedded.state === "object") {
        return _fromJsonState(embedded.state);
      }
    } catch { /* fall through to DOM scraping */ }
  }

  // --- Strategy 2: DOM scraping ---
  const scalars = {};
  for (const el of doc.querySelectorAll("[data-save]")) {
    const key = el.dataset.save;
    if (!key) continue;
    const value = ("value" in el ? el.value : el.textContent ?? "").trim();
    if (value) scalars[key] = value;
  }

  const lists = {};
  for (const ul of doc.querySelectorAll(".editable-list")) {
    const label = ul.getAttribute("aria-label")?.trim();
    const key = label ? MONSTER_LIST_LABELS[label] : undefined;
    if (!key) continue;
    const items = [...ul.querySelectorAll(".entry")]
      .map(e => (e.textContent ?? "").trim())
      .filter(Boolean);
    if (items.length) lists[key] = items;
  }

  // Attack cards from the DOM
  const attacks = [];
  for (const card of doc.querySelectorAll(".attack-card")) {
    const attack = {};
    for (const input of card.querySelectorAll("[data-attack-key]")) {
      const key = input.dataset.attackKey;
      const value = ("value" in input ? input.value : input.textContent ?? "").trim();
      if (value) attack[key] = value;
    }
    if (Object.keys(attack).length) attacks.push(attack);
  }

  return { scalars, lists, attacks };
}

/**
 * Convert the embedded JSON state into the standard extract format.
 * @param {object} state  enemy-sheet state ({fields, lists, attacks, portrait}).
 */
function _fromJsonState(state) {
  const scalars = {};
  for (const [key, value] of Object.entries(state.fields ?? {})) {
    const v = String(value ?? "").trim();
    if (v) scalars[key] = v;
  }

  const lists = {};
  for (const [key, items] of Object.entries(state.lists ?? {})) {
    const mapped = MONSTER_LIST_LABELS[key] ?? key;
    const clean = (Array.isArray(items) ? items : [])
      .map(x => String(x ?? "").trim()).filter(Boolean);
    if (clean.length) lists[mapped] = clean;
  }

  const attacks = (Array.isArray(state.attacks) ? state.attacks : [])
    .filter(a => a && typeof a === "object" && Object.values(a).some(v => String(v ?? "").trim()))
    .map(a => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, String(v ?? "").trim()])));

  return { scalars, lists, attacks };
}

/**
 * Map enemy-sheet data-save keys (kebab-case) to monster flag keys (camelCase).
 * Returns the camelized key, or null for keys handled natively.
 */
export function monsterFlagKey(saveKey) {
  const native = { name: true, level: true, "health-max": true, "health-current": true, damage: true, armor: true, movement: true };
  if (native[saveKey]) return null;
  return saveKey.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
}
