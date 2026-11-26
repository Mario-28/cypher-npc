/**
 * NPC Dossier — section/field definitions and Steelbound HTML importer.
 *
 * The persona tab hosts an accordion dossier whose layout mirrors the
 * "Steelbound NPC Dossier V2" single-file HTML template. Field values are
 * stored under:
 *
 *   flags.cypher-npc-elegance.dossier.<key>       scalars (strings)
 *   flags.cypher-npc-elegance.dossierLists.<key>  newline-separated lists
 *
 * Keys are camelCase forms of the template's kebab-case `data-save` keys
 * ("appearance-short" -> "appearanceShort"), so the importer can map
 * directly without a translation table.
 */

/** Scalar/area field shorthand. */
const F = (key, label, hint = "", type = "input", opts = {}) =>
  ({ key, label, hint, type, wide: !!opts.wide, rows: opts.rows ?? (type === "area" ? 3 : 0), placeholder: opts.placeholder ?? "" });

/** Newline-separated list (editable-list UI, stored one item per line). */
const L = (key, label, rows = 3, hint = "") =>
  ({ key, label, hint, type: "list", wide: false, rows, placeholder: "" });

/** 1–10 attribute dial. */
const D = (key, label, hint = "") =>
  ({ key, label, hint, type: "dial", wide: false, rows: 0, placeholder: "" });

/** Group divider inside a dossier page. */
const G = (name, keys, dialList = false) => ({ name, keys, dialList });

export const DOSSIER_SECTIONS = [
  {
    id: "portrait",
    name: "Portrait & Appearance",
    short: "Portrait",
    accent: "#e9c381",
    summary: "First impressions, body image and wardrobe.",
    groups: [
      G("Appearance", ["appearanceShort", "appearanceVitals", "appearanceBuild", "appearanceFace", "appearanceMeasures", "appearanceOdd"]),
      G("Fashion & Body Image", ["fashionBody", "fashionStyle", "outfitCasual", "outfitFormal", "outfitLeisure", "outfitOuting", "outfitWork", "outfitIntimate"])
    ],
    fields: [
      F("appearanceShort", "First encounter · short description", "Vivid 2–4 sentence impression: build, face, hair, clothing, one memorable detail.", "area", { wide: true, rows: 4 }),
      F("appearanceVitals", "Age · height · weight", "Years, centimetres, kilograms."),
      F("appearanceBuild", "Build · shape · complexion"),
      F("appearanceFace", "Face and hair", "Face shape, eyes, brows, hair colour and style.", "area", { wide: true }),
      F("appearanceMeasures", "Body details & measurements · optional", "", "area", { wide: true }),
      F("appearanceOdd", "Unusual or anomalous traits", "Magic, machinery, nonhuman features, injuries — or none.", "area", { wide: true }),
      F("fashionBody", "Relationship with their body", "", "area", { wide: true }),
      F("fashionStyle", "Signature style", "", "area", { wide: true }),
      F("outfitCasual", "Outfit · casual"),
      F("outfitFormal", "Outfit · formal"),
      F("outfitLeisure", "Outfit · leisure"),
      F("outfitOuting", "Outfit · outing"),
      F("outfitWork", "Outfit · work"),
      F("outfitIntimate", "Outfit · intimate")
    ]
  },
  {
    id: "personality",
    name: "Personality",
    short: "Personality",
    accent: "#b6a5e6",
    summary: "Dominant traits, social masks, quirks, motives, tastes.",
    groups: [
      G("Traits", ["trait1", "trait2", "trait3", "personStrangers", "personFamiliar", "personQuirks"]),
      G("Motives & Desires", ["personMotives", "personGoals", "personDesires"]),
      G("Attraction & Taste", ["friendship", "attractionLove", "likes", "dislikes"])
    ],
    fields: [
      F("trait1", "Dominant trait 1", "Name the trait; show a visible example."),
      F("trait2", "Dominant trait 2", "What does this trait cost them?"),
      F("trait3", "Dominant trait 3", "How does it surprise others?"),
      F("personStrangers", "With strangers", "Speech, mannerisms, conduct, agenda.", "area"),
      F("personFamiliar", "With familiar people", "What shifts in voice, behaviour, loyalties?", "area"),
      L("personQuirks", "Quirks · choose 5–10", 5),
      F("personMotives", "Core motives", "What drives them; what do they fear losing?", "area", { wide: true }),
      L("personGoals", "Concrete goals", 3),
      L("personDesires", "Three desires · ranked", 3),
      F("friendship", "Friendship", "Who wins their trust and why?", "area"),
      F("attractionLove", "Love", "What kindles romantic interest, if any?", "area"),
      L("likes", "Five likes", 5),
      L("dislikes", "Five dislikes", 5)
    ]
  },
  {
    id: "life",
    name: "Life & Habits",
    short: "Life",
    accent: "#91d5bd",
    summary: "People, places, possessions, everyday patterns.",
    groups: [
      G("People", ["lifePeople", "lifeInstant"]),
      G("Places", ["lifePlaces", "lifeFavePlaces", "lifeHome"]),
      G("Things & Habits", ["lifeThings", "lifeFaves", "habitsDaily", "habitsOuting", "habitsOutingPlaces", "habitsRelax", "habitsAddictions"])
    ],
    fields: [
      F("lifePeople", "What draws them to others?", "", "area", { wide: true }),
      L("lifeInstant", "Two instant attractions", 2),
      F("lifePlaces", "Comfort, relaxation and fun", "Where are they at home, at ease, most playful?", "area", { wide: true }),
      L("lifeFavePlaces", "Two favourite types of place", 2),
      F("lifeHome", "Present home / ideal home", "", "area"),
      F("lifeThings", "Material possessions", "What objects matter — or why none do.", "area", { wide: true }),
      L("lifeFaves", "Two favourite items", 2),
      F("habitsDaily", "Daily rhythm", "A typical day — or the constants in a chaotic life.", "area", { wide: true }),
      F("habitsOuting", "Outings", "Alone, with friends, with lovers.", "area"),
      L("habitsOutingPlaces", "Two regular destinations", 2),
      F("habitsRelax", "Relaxation", "How do they recover comfort and control?", "area"),
      L("habitsAddictions", "Addictions or compulsions", 2, "One per line, with severity; leave blank if none.")
    ]
  },
  {
    id: "bonds",
    name: "Bonds · GM only",
    short: "Bonds",
    accent: "#e9a3ad",
    summary: "Adult love, partnership, family, private life. Use only what belongs at your table.",
    groups: [
      G("Love & Partnership", ["bondsLove", "bondsInLove", "bondsRelationship", "bondsMarriage", "bondsFamily"]),
      G("Sexuality · Private", ["bondsOrientation", "bondsDesire", "bondsTurnons", "bondsPositions", "bondsPreferences", "bondsSecrets", "bondsKinks"])
    ],
    fields: [
      L("bondsLove", "Falling in love · conditions", 3),
      F("bondsInLove", "When in love", "Changed behaviour around their love.", "area"),
      F("bondsRelationship", "In a relationship", "Habits, appearance, grooming, personality changes.", "area"),
      F("bondsMarriage", "Marriage", "Do they want it? How would it change them?", "area"),
      F("bondsFamily", "Family and children", "Chosen or blood family; how many, if any?", "area"),
      F("bondsOrientation", "Orientation / sexual preference", "", "area"),
      F("bondsDesire", "Interest and desire", "Distinct from orientation.", "area"),
      F("bondsTurnons", "Strong turn-ons", "Consensual traits or dynamics, if relevant.", "area"),
      F("bondsPositions", "Preferred positions · optional", "Include only if suited to your campaign.", "area"),
      L("bondsPreferences", "Five intimate preferences", 5),
      F("bondsSecrets", "Sexual secrets · optional", "Private truth, if it matters to the story.", "area"),
      L("bondsKinks", "Kinks · ranked, if any", 2)
    ]
  },
  {
    id: "roleplay",
    name: "Roleplay Brief",
    short: "Roleplay",
    accent: "#89c9e2",
    summary: "A performance brief scannable in seconds while the NPC speaks.",
    groups: [
      G("Portrayal Compass", ["npcHook", "cueVoice", "cueGesture", "cueWant", "cueLeverage"]),
      G("First Encounter · Good Standing", ["playGood", "playGoodVoice", "playGoodManners", "playGoodFillers", "playGoodBody"]),
      G("First Encounter · Bad Standing", ["playBad", "playBadVoice", "playBadManners", "playBadFillers", "playBadBody"]),
      G("Trust & Danger", ["playFriends", "playDanger", "playSummary"])
    ],
    fields: [
      F("npcHook", "One-line hook", "The sentence that sells the NPC at a glance.", "area", { wide: true }),
      F("cueVoice", "Voice in one line", "Pitch, rhythm, signature phrasing."),
      F("cueGesture", "Signature gesture"),
      F("cueWant", "Wants right now"),
      F("cueLeverage", "Pressure / leverage", "What moves them — and what makes things worse.", "area"),
      F("playGood", "First meeting · good standing · scene direction", "First thing they do and say to friendly strangers.", "area", { wide: true }),
      F("playGoodVoice", "Voice · good standing", "Pitch, rhythm, volume, word choice."),
      F("playGoodManners", "Manners · good standing"),
      F("playGoodFillers", "Filler words · good standing", "Recurring phrases — or “none.”"),
      F("playGoodBody", "Body language · good standing", "Hands, posture, movement, eye contact.", "area"),
      F("playBad", "First meeting · bad standing · scene direction", "First beat under tension or opposition.", "area", { wide: true }),
      F("playBadVoice", "Voice · bad standing", "How stress changes their speech."),
      F("playBadManners", "Manners · bad standing", "Which courtesies remain; which vanish?"),
      F("playBadFillers", "Filler words · bad standing"),
      F("playBadBody", "Body language · bad standing", "Tension, stillness, protective movements.", "area"),
      F("playFriends", "With friends and family", "What do trusted people get to see?", "area"),
      F("playDanger", "Anger and danger", "Contrast anger, personal danger, danger to loved ones.", "area", { wide: true }),
      L("playSummary", "Roleplay summary · crucial cues", 6, "One cue per line: voice, gesture, aim, fear, boundary, trust trigger.")
    ]
  },
  {
    id: "background",
    name: "Background · GM only",
    short: "Background",
    accent: "#dfaf82",
    summary: "The past should explain present behaviour and produce clues.",
    groups: [
      G("History", ["bgChildhood", "bgTeen", "bgNow"]),
      G("Dangerous Secrets", ["bgSecrets"]),
      G("Reveal Plan", ["bgReveal"])
    ],
    fields: [
      F("bgChildhood", "Childhood", "Family, home, early comfort or loss, first beliefs.", "area", { wide: true, rows: 6 }),
      F("bgTeen", "Teen years", "Education, first loyalty, formative turning points.", "area", { wide: true, rows: 6 }),
      F("bgNow", "Adulthood / recent history", "Work, bonds, failures, current predicament.", "area", { wide: true, rows: 6 }),
      L("bgSecrets", "Dangerous secrets · choose 2–7", 2, "Secret · how it could surface · the harm it would cause."),
      F("bgReveal", "Reveal plan", "Which clue leads to which secret, and when?", "area", { wide: true, rows: 4 })
    ]
  },
  {
    id: "mechanics",
    name: "Mechanics",
    short: "Mechanics",
    accent: "#edaa91",
    summary: "Level, health, damage, motive, combat behaviour, loot, intrusions.",
    groups: [
      G("At a Glance", ["statLevel", "statHealth", "statDamage", "statMotive", "statEnvironment", "statMovement"]),
      G("Behaviour", ["statModifications", "statCombat", "statInteraction", "statUse", "statLoot"]),
      G("GM Intrusions", ["gmIntrusions"])
    ],
    fields: [
      F("statLevel", "Level / target", "Level × 3 gives the default target."),
      F("statHealth", "Health", "Baseline for this level: 9."),
      F("statDamage", "Damage inflicted", "Baseline for this level: 3."),
      F("statMotive", "Motive", "One actionable need."),
      F("statEnvironment", "Environment", "Where they are commonly encountered."),
      F("statMovement", "Movement", "Metres or range categories.", "input", { wide: true }),
      F("statModifications", "Modifications", "Tasks at different levels; none if unchanged.", "area"),
      F("statCombat", "Combat", "Tactics, range, armour, retreat threshold.", "area", { wide: true }),
      F("statInteraction", "Interaction", "What works socially; what provokes them?", "area"),
      F("statUse", "Use · deploying this NPC", "Encounter roles.", "area"),
      F("statLoot", "Loot", "Gear, evidence, cyphers — or none.", "area", { wide: true }),
      L("gmIntrusions", "Possible GM intrusions · five lines", 5)
    ]
  },
  {
    id: "dials",
    name: "Attribute Dials",
    short: "Dials",
    accent: "#c6b6ea",
    summary: "Eight 1–10 GM-facing dials. 5 is neutral, not a judgment.",
    groups: [
      G("", ["attrEgo", "attrMaterialism", "attrConversation", "attrSecrets", "attrAggression", "attrMorality", "attrRomance", "attrBedding"], true)
    ],
    fields: [
      D("attrEgo", "Ego", "1 = yields, accepts insults, avoids credit · 10 = must be right and admired."),
      D("attrMaterialism", "Materialism", "1 = will do anything for money · 10 = places little value on possessions."),
      D("attrConversation", "Conversation", "1 = easy to approach · 10 = very hard to engage."),
      D("attrSecrets", "Secrets", "1 = shares confidences · 10 = never divulges them."),
      D("attrAggression", "Aggression", "1 = erupts quickly · 10 = almost impossible to provoke."),
      D("attrMorality", "Morality", "1 = willingly harms and exploits · 10 = exceptionally principled."),
      D("attrRomance", "Romance", "1 = readily pursues romance · 10 = uninterested in romance."),
      D("attrBedding", "Bedding", "1 = very open to sexual encounters · 10 = uninterested; not a measure of consent or orientation.")
    ]
  }
];

/**
 * Editable-list aria-labels in the dossier template → our list keys.
 * The template's list items carry no data-save attribute, so import
 * identifies each list by its field label.
 */
export const DOSSIER_LIST_LABELS = {
  "Quirks · choose 5–10": "personQuirks",
  "Concrete goals": "personGoals",
  "Three desires · ranked": "personDesires",
  "Five likes": "likes",
  "Five dislikes": "dislikes",
  "Two instant attractions": "lifeInstant",
  "Two favourite types of place": "lifeFavePlaces",
  "Two favourite items": "lifeFaves",
  "Two regular destinations": "habitsOutingPlaces",
  "Addictions or compulsions": "habitsAddictions",
  "Falling in love": "bondsLove",
  "Five intimate preferences": "bondsPreferences",
  "Kinks · ranked, if any": "bondsKinks",
  "Secrets · choose 2–7": "bgSecrets",
  "Possible intrusions · five separate lines": "gmIntrusions",
  "Roleplay summary · crucial cues": "playSummary"
};

/** "appearance-short" -> "appearanceShort" */
export function camelize(key) {
  return key.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
}

/**
 * Parse a filled Steelbound NPC Dossier HTML document.
 * @param {Document} doc  Result of DOMParser.parseFromString(html, "text/html").
 * @returns {{scalars: Record<string,string>, lists: Record<string,string[]>}}
 *   Scalars keyed by raw (kebab-case) template keys; lists keyed by
 *   camelCase dossier keys, one string per non-empty entry.
 *
 * Two template generations exist:
 *   - Dossier V2 (current): tab panels render at runtime from an embedded
 *     <script type="application/json" id="dossier-data"> blob holding ALL
 *     values ({storageId, values: {...}}). The static DOM only carries a
 *     handful of sidebar fields, so DOM scraping alone imports ~7 fields.
 *   - Early static exports: every field is a [data-save] element and lists
 *     are .editable-list <ul>s identified by aria-label.
 *
 * The JSON blob wins when present (it is authoritative and complete);
 * DOM scraping fills any keys the blob lacks, so both generations import
 * fully.
 */
export function extractDossierData(doc) {
  const scalars = {};
  const lists = {};

  // 1. Embedded JSON blob (Dossier V2 runtime-rendered panels).
  const blob = doc.querySelector('script#dossier-data[type="application/json"]');
  if (blob) {
    try {
      const data = JSON.parse(blob.textContent || "");
      const values = (data && typeof data === "object" && !Array.isArray(data))
        ? (data.values && typeof data.values === "object" ? data.values : data)
        : null;
      if (values) {
        for (const [key, value] of Object.entries(values)) {
          if (Array.isArray(value)) {
            const items = value.map(v => String(v ?? "").trim()).filter(Boolean);
            if (items.length) lists[camelize(key)] = items;
          } else {
            const s = String(value ?? "").trim();
            if (s) scalars[key] = s;
          }
        }
      }
    } catch {
      /* malformed blob → DOM scrape below still picks up static fields */
    }
  }

  // 2. Static [data-save] fields (legacy exports) — fill gaps only.
  for (const el of doc.querySelectorAll("[data-save]")) {
    const key = el.dataset.save;
    if (!key || key in scalars) continue;
    const value = ("value" in el ? el.value : el.textContent ?? "").trim();
    if (value) scalars[key] = value;
  }

  // 3. Legacy editable-lists (identified by aria-label) — fill gaps only.
  for (const ul of doc.querySelectorAll(".editable-list")) {
    const label = ul.getAttribute("aria-label")?.trim();
    const key = label ? DOSSIER_LIST_LABELS[label] : undefined;
    if (!key || lists[key]?.length) continue;
    const items = [...ul.querySelectorAll(".entry")]
      .map(e => (e.textContent ?? "").trim())
      .filter(Boolean);
    if (items.length) lists[key] = items;
  }

  return { scalars, lists };
}
