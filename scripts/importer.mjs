/**
 * NPC JSON transfer — full-sheet import/export.
 *
 * A single .npc.json file carries EVERYTHING the sheet displays:
 *
 *   name, img, npcType
 *   system ......... level, health value/max, damage, armor,
 *                    initiative bonus, notes (prose-mirror HTML)
 *   flags .......... every cypher-npc-elegance flag namespace verbatim
 *                    (movement, size, tactics, behaviour, personality,
 *                    mannerisms, secrets, assets, portrait, role,
 *                    dossier + dossierLists, monster + monsterLists,
 *                    monsterAttacks)
 *   items .......... embedded documents (attacks with attackType / CCI
 *                    data, armor, ammo, equipment, cyphers, artifacts,
 *                    oddities, materials, abilities)
 *
 * Import philosophy (same as the HTML importers): values that are absent
 * or empty in the file are SKIPPED — a partial file never wipes data
 * already on the sheet. Items are always created additively.
 *
 * Lists may arrive either as arrays (preferred) or newline-joined
 * strings; both are accepted for dossierLists / monsterLists.
 */

import { MODULE_ID, NPC_ITEM_TYPES } from "./constants.mjs";

/** Format marker written into every export. */
export const TRANSFER_APP = "cypher-npc-elegance";
export const TRANSFER_FORMAT = 1;

/**
 * Module flag namespaces carried across the transfer, verbatim.
 * (roleplayJournals and activeDefense are intentionally excluded: they
 * reference world-local UUIDs / item ids that do not survive the trip.)
 */
const FLAG_KEYS = [
  "movement", "size", "role", "tactics", "behaviour",
  "personality", "mannerisms", "secrets", "assets", "portrait",
  "dossier", "dossierLists", "monster", "monsterLists", "monsterAttacks",
  "work", "workLists"
];

/** Item types accepted on import (NPC types + abilities used as defenses). */
const IMPORTABLE_ITEM_TYPES = new Set([...NPC_ITEM_TYPES, "ability"]);

/* -------------------------------------------- */
/*  Export                                      */
/* -------------------------------------------- */

/**
 * Build the plain transfer object for an actor. Skips empty flags so the
 * file stays readable, and skips archived items by design.
 * @param {Actor} actor
 * @returns {object} JSON-serialisable transfer object.
 */
export function buildNpcExport(actor) {
  const flags = actor.flags?.[MODULE_ID] ?? {};
  const sys = actor.system ?? {};

  const data = {
    app: TRANSFER_APP,
    format: TRANSFER_FORMAT,
    name: actor.name,
    img: actor.img,
    npcType: flags.npcType === "monster" ? "monster" : "normal",
    system: {
      level: sys.basic?.level ?? null,
      health: {
        value: sys.pools?.health?.value ?? null,
        max: sys.pools?.health?.max ?? null
      },
      damage: sys.combat?.damage ?? null,
      armor: sys.combat?.armor ?? null,
      initiativeBonus: sys.settings?.general?.initiativeBonus ?? null,
      notes: sys.notes ?? ""
    }
  };

  // Whitelisted module flags — skip empty strings and empty objects.
  data.flags = {};
  for (const key of FLAG_KEYS) {
    const v = flags[key];
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && !v.trim()) continue;
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length) continue;
    data.flags[key] = foundry.utils.deepClone(v);
  }

  // Embedded items (archived ones are intentionally filed away; only
  // types the importer will accept round-trip are written).
  data.items = actor.items
    .filter(item => !item.getFlag?.(MODULE_ID, "archived") && IMPORTABLE_ITEM_TYPES.has(item.type))
    .map(item => {
      const row = {
        type: item.type,
        name: item.name,
        img: item.img,
        system: foundry.utils.deepClone(item.system)
      };
      const attackType = item.getFlag?.(MODULE_ID, "attackType");
      if (attackType) row.attackType = attackType;
      const cci = item.getFlag?.("cypher-cool-items", "data");
      if (cci && Object.keys(cci).length) row.cci = foundry.utils.deepClone(cci);
      return row;
    });

  return data;
}

/* -------------------------------------------- */
/*  Import                                      */
/* -------------------------------------------- */

/**
 * Loose structural check: is this object plausibly one of ours?
 * @param {*} data  Parsed JSON.
 * @returns {boolean}
 */
export function looksLikeNpcExport(data) {
  return !!data
    && typeof data === "object"
    && !Array.isArray(data)
    && (data.app === TRANSFER_APP || typeof data.name === "string" || typeof data.system === "object");
}

/**
 * Apply a parsed transfer object to an actor.
 * @param {Actor} actor
 * @param {object} data  Parsed .npc.json content.
 * @returns {Promise<{fields: number, items: number}>} Import statistics.
 */
export async function applyNpcImport(actor, data) {
  if (!looksLikeNpcExport(data)) {
    throw new Error(`[${MODULE_ID}] Not a CYPHER NPC export (missing app marker).`);
  }

  const update = {};
  const itemCreates = [];

  /* ---------- Identity ---------- */
  if (typeof data.name === "string" && data.name.trim()) {
    update.name = data.name.trim();
  }
  if (typeof data.img === "string" && data.img.trim()) {
    update.img = data.img.trim();
  }
  if (data.npcType === "monster" || data.npcType === "normal") {
    update[`flags.${MODULE_ID}.npcType`] = data.npcType;
  }

  /* ---------- Native system fields ---------- */
  const s = data.system ?? {};
  if (Number.isFinite(Number(s.level)) && s.level !== null) {
    update["system.basic.level"] = Number(s.level);
  }
  if (s.health && typeof s.health === "object") {
    if (Number.isFinite(Number(s.health.max)) && s.health.max !== null) {
      update["system.pools.health.max"] = Number(s.health.max);
    }
    if (Number.isFinite(Number(s.health.value)) && s.health.value !== null) {
      update["system.pools.health.value"] = Number(s.health.value);
    }
  }
  if (Number.isFinite(Number(s.damage)) && s.damage !== null) {
    update["system.combat.damage"] = Number(s.damage);
  }
  if (Number.isFinite(Number(s.armor)) && s.armor !== null) {
    update["system.combat.armor"] = Number(s.armor);
  }
  if (Number.isFinite(Number(s.initiativeBonus)) && s.initiativeBonus !== null) {
    update["system.settings.general.initiativeBonus"] = Number(s.initiativeBonus);
  }
  if (typeof s.notes === "string" && s.notes.trim()) {
    update["system.notes"] = s.notes;
  }

  /* ---------- Module flags ---------- */
  const f = data.flags ?? {};
  // Object namespaces are merged PER KEY (skip-empty per key), so a
  // partial file never wipes sibling fields. portrait / assets /
  // scalars are written wholesale below.
  const PER_KEY_NAMESPACES = new Set(["dossier", "monster", "dossierLists", "monsterLists", "portrait", "work", "workLists"]);
  const SPECIALIZED = new Set([...PER_KEY_NAMESPACES, "monsterAttacks"]);
  for (const key of FLAG_KEYS) {
    if (SPECIALIZED.has(key)) continue;
    if (!(key in f)) continue;
    const v = f[key];
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && !v.trim()) continue;
    if (Array.isArray(v) && !v.length) continue;
    if (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length) continue;
    update[`flags.${MODULE_ID}.${key}`] = foundry.utils.deepClone(v);
  }

  // Per-key namespace merge. List namespaces accept arrays OR
  // newline-joined strings. Each key owns its path — never send both a
  // parent and a child path in one update.
  for (const ns of PER_KEY_NAMESPACES) {
    const obj = f[ns];
    if (!obj || typeof obj !== "object") continue;
    const isList = ns.endsWith("Lists");
    for (const [key, value] of Object.entries(obj)) {
      if (isList) {
        const str = Array.isArray(value)
          ? value.map(x => String(x ?? "").trim()).filter(Boolean).join("\n")
          : String(value ?? "");
        if (str.trim()) update[`flags.${MODULE_ID}.${ns}.${key}`] = str;
      } else {
        if (value === undefined || value === null) continue;
        if (typeof value === "string" && !value.trim()) continue;
        update[`flags.${MODULE_ID}.${ns}.${key}`] = foundry.utils.deepClone(value);
      }
    }
  }

  // Attack profiles ride as a JSON string flag. Accept either the raw
  // string (round-trip) or an already-parsed array (hand-authored file).
  if (typeof f.monsterAttacks === "string" && f.monsterAttacks.trim()) {
    try {
      const parsed = JSON.parse(f.monsterAttacks);
      if (Array.isArray(parsed) && parsed.length) {
        update[`flags.${MODULE_ID}.monsterAttacks`] = f.monsterAttacks.trim();
      }
    } catch { /* invalid JSON string — skip */ }
  } else if (Array.isArray(f.monsterAttacks) && f.monsterAttacks.length) {
    update[`flags.${MODULE_ID}.monsterAttacks`] = JSON.stringify(f.monsterAttacks);
  }

  /* ---------- Embedded items ---------- */
  if (Array.isArray(data.items)) {
    for (const item of data.items) {
      if (!item || typeof item !== "object") continue;
      if (!IMPORTABLE_ITEM_TYPES.has(item.type)) continue;
      const name = String(item.name ?? "").trim();
      if (!name) continue;
      const doc = { name, type: item.type };
      if (typeof item.img === "string" && item.img.trim()) doc.img = item.img.trim();
      if (item.system && typeof item.system === "object") {
        doc.system = foundry.utils.deepClone(item.system);
      }
      itemCreates.push({
        doc,
        attackType: typeof item.attackType === "string" ? item.attackType : null,
        cci: (item.cci && typeof item.cci === "object") ? foundry.utils.deepClone(item.cci) : null
      });
    }
  }

  /* ---------- Apply ---------- */
  if (Object.keys(update).length) await actor.update(update);

  let createdCount = 0;
  for (const { doc, attackType, cci } of itemCreates) {
    const [created] = await actor.createEmbeddedDocuments("Item", [doc]);
    if (!created) continue;
    createdCount++;
    if (attackType) await created.setFlag(MODULE_ID, "attackType", attackType);
    if (cci) await created.setFlag("cypher-cool-items", "data", cci);
  }

  return { fields: Object.keys(update).length, items: createdCount };
}
