/**
 * CypherNpcEleganceSheet — a complete ApplicationV2 restyle of the Cypher
 * System NPC actor sheet for Foundry VTT v14+.
 *
 * Design notes:
 * - Native Cypher System fields stay on the actor's own data model and are
 *   accessed exclusively through the CypherAdapter (single adapter).
 * - Everything the system does not provide (movement, size, persona details,
 *   roleplay traits, tactics, …) is stored under flags.cypher-npc-elegance.
 * - Item rows use `.draggable` + `data-item-id` so ActorSheetV2 supplies
 *   drag-out and drop-to-create behaviour automatically.
 */

import { MODULE_ID, MODULE_PATH, ITEM_GROUP_BY_TYPE, PC_ONLY_ITEM_TYPES, TOGGLED_SECTIONS } from "./constants.mjs";
import { CypherAdapter } from "./cypher-adapter.mjs";
import { DOSSIER_SECTIONS, extractDossierData, camelize } from "./dossier.mjs";
import { MONSTER_SECTIONS, extractMonsterData, monsterFlagKey } from "./monster.mjs";
import { WORK_SECTIONS, WORK_DOMAINS, WORK_SHIFTS, WORK_STATUSES, randomWorkData } from "./work.mjs";
import { buildNpcExport, applyNpcImport } from "./importer.mjs";

const { ActorSheetV2 } = foundry.applications.sheets;
const { HandlebarsApplicationMixin } = foundry.applications.api;
const TextEditor = foundry.applications.ux.TextEditor.implementation;

export class CypherNpcEleganceSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  /** @override */
  static DEFAULT_OPTIONS = {
    classes: ["cypher-npc-elegance"],
    tag: "form",
    position: { width: 760, height: 800 },
    window: { resizable: true, minimizable: true },
    form: {
      submitOnChange: true,
      closeOnSubmit: false
    },
    actions: {
      editImage: CypherNpcEleganceSheet.#onEditImage,
      adjustHealth: CypherNpcEleganceSheet.#onAdjustHealth,
      resetHealth: CypherNpcEleganceSheet.#onResetHealth,
      itemCreate: CypherNpcEleganceSheet.#onItemCreate,
      itemEdit: CypherNpcEleganceSheet.#onItemEdit,
      itemDelete: CypherNpcEleganceSheet.#onItemDelete,
      itemChat: CypherNpcEleganceSheet.#onItemChat,
      toggleAttackType: CypherNpcEleganceSheet.#onToggleAttackType,
      journalDelete: CypherNpcEleganceSheet.#onJournalDelete,
      copyUuid: CypherNpcEleganceSheet.#onCopyUuid,
      dossierListAdd: CypherNpcEleganceSheet.#onDossierListAdd,
      dossierListRemove: CypherNpcEleganceSheet.#onDossierListRemove,
      assetAdd: CypherNpcEleganceSheet.#onAssetAdd,
      assetRemove: CypherNpcEleganceSheet.#onAssetRemove,
      npcExport: CypherNpcEleganceSheet.#onNpcExport,
      randomFillWork: CypherNpcEleganceSheet.#onRandomFillWork
    }
  };

  /** @override */
  static TABS = {
    primary: {
      tabs: [
        { id: "main", label: "CNE.Tabs.Main", icon: "fa-solid fa-id-card" },
        { id: "persona", label: "CNE.Tabs.Persona", icon: "fa-solid fa-masks-theater" },
        { id: "combat", label: "CNE.Tabs.Combat", icon: "fa-solid fa-shield-halved" },
        { id: "equipment", label: "CNE.Tabs.Equipment", icon: "fa-solid fa-sack-xmark" },
        { id: "work", label: "CNE.Tabs.Work", icon: "fa-solid fa-briefcase" },
        { id: "info", label: "CNE.Tabs.Info", icon: "fa-solid fa-scroll" },
        { id: "settings", label: "CNE.Tabs.Settings", icon: "fa-solid fa-gear" }
      ],
      initial: "main"
    }
  };

  /** @override */
  static PARTS = {
    rail: {
      template: `${MODULE_PATH}/templates/rail.hbs`
    },
    // Tab parts render as direct children of .window-content, concatenated in
    // order (the documented v13/v14 pattern). No shared `container` config:
    // in v14 a shared container does not retain every part's element, which
    // left only the last tab in the DOM and broke tab switching.
    main: {
      template: `${MODULE_PATH}/templates/tab-main.hbs`,
      scrollable: [""]
    },
    persona: {
      template: `${MODULE_PATH}/templates/tab-persona.hbs`,
      scrollable: [""]
    },
    combat: {
      template: `${MODULE_PATH}/templates/tab-combat.hbs`,
      scrollable: [""]
    },
    equipment: {
      template: `${MODULE_PATH}/templates/tab-equipment.hbs`,
      scrollable: [""]
    },
    work: {
      template: `${MODULE_PATH}/templates/tab-work.hbs`,
      scrollable: [""]
    },
    info: {
      template: `${MODULE_PATH}/templates/tab-info.hbs`,
      scrollable: [""]
    },
    settings: {
      template: `${MODULE_PATH}/templates/tab-settings.hbs`,
      scrollable: [""]
    }
  };

  /* -------------------------------------------- */
  /*  Context preparation                         */
  /* -------------------------------------------- */

  /** @override */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const A = CypherAdapter;

    const flags = actor.flags?.[MODULE_ID] ?? {};
    const portrait = flags.portrait ?? {};
    const npcType = flags.npcType === "monster" ? "monster" : "normal";

    Object.assign(context, {
      actor,
      system: actor.system,
      flags,
      editable: this.isEditable,
      limited: actor.limited,
      tabs: this._prepareTabs("primary"),

      // NPC type (drives the monster theme) and portrait presentation.
      npcType,
      isMonster: npcType === "monster",
      npcTypeChoices: [
        { value: "normal", label: game.i18n.localize("CNE.Choices.NpcType.Normal") },
        { value: "monster", label: game.i18n.localize("CNE.Choices.NpcType.Monster") }
      ],
      portraitStyle: CypherNpcEleganceSheet.#portraitStyle(portrait),
      portraitWidth: CypherNpcEleganceSheet.#portraitWidth(portrait),

      // Select choices (labels localized here, not in templates).
      movementChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.Movement", ["Immediate", "Short", "Long", "VeryLong"]),
      sizeChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.Size", ["Tiny", "Small", "Medium", "Large", "Huge", "Gigantic"]),
      bodyTypeChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.BodyType", ["Slim", "Average", "Athletic", "Stocky", "Heavy", "Massive"]),
      genderChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.Gender", ["Male", "Female", "Other"]),
      fitChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.Fit", ["Cover", "Contain", "Fill"]),
      orientationChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.Orientation", ["Normal", "FlipH", "FlipV", "FlipBoth"]),
      alignChoices: CypherNpcEleganceSheet.#choices("CNE.Choices.Align", ["Center", "Top", "Bottom", "Left", "Right"]),

      // Roleplay journals — dropped journal entries for quick GM reference.
      roleplayJournals: await CypherNpcEleganceSheet.#prepareRoleplayJournals(actor),

      // Active defense tracking (default defense = 'default', item ID for custom).
      activeDefense: flags.activeDefense ?? 'default'
    });

    // Limited users only ever see the MAIN tab (portrait, name).
    if (actor.limited) {
      for (const id of Object.keys(context.tabs)) {
        if (id !== "main") delete context.tabs[id];
      }
      return context;
    }

    // Enriched HTML for the prose-mirror fields and read-only views.
    const enrichment = { secrets: actor.isOwner, relativeTo: actor };
    context.enrichedNotes = await TextEditor.enrichHTML(A.getNotes(actor), enrichment);

    // NPC dossier (Steelbound V2 layout) or monster stats (enemy sheet layout),
    // depending on the NPC type. Bake values into the page/tab defs so the
    // template stays a dumb loop. Active page persists across submitOnChange
    // re-renders via this._dossierPage / this._monsterPage.
    // NB: assign to dossierTabs/dossierPages — `tabs` is the sheet's own nav!
    if (flags.npcType === "monster") {
      const monster = this._prepareMonsterSections(flags);
      context.monsterTabs = monster.tabs;
      context.monsterPages = monster.pages;
      context.monsterAttacks = monster.attacks;
    } else {
      const dossier = this._prepareDossierSections(flags);
      context.dossierTabs = dossier.tabs;
      context.dossierPages = dossier.pages;
    }

    // WORK tab — Cypher Business worker attributes. Hidden unless enabled
    // on the Settings tab (showWorkTab flag, default off).
    context.showWork = flags.showWorkTab === true;
    context.isGM = game.user?.isGM === true;
    if (context.showWork) {
      const work = this._prepareWorkSections(flags);
      context.workTabs = work.tabs;
      context.workPages = work.pages;
    }

    // Item groups (sorted, archived filtered out).
    context.itemGroups = this._prepareItemGroups();
    const equipment = this._prepareEquipmentSections(context.itemGroups);
    context.equipmentLeft = equipment.left;
    context.equipmentRight = equipment.right;

    // EQUIPMENT tab — ASSETS: free-form list stored as newline-joined flag.
    context.assetsList = (flags.assets ?? "")
      .split("\n").map(s => s.trim()).filter(Boolean);

    // MAIN tab — combined attack list (primary + secondary + special) for
    // the at-a-glance attacks strip (monster type only).
    context.mainAttacks = [
      ...context.itemGroups.primaryAttacks,
      ...context.itemGroups.secondaryAttacks,
      ...context.itemGroups.specialAttacks
    ];

    // MAIN tab — ROLEPLAY SUMMARY for normal-type NPCs: a digest of the
    // crucial persona cues so the GM gets them without opening Persona.
    context.roleplayCues = [];
    if (npcType === "normal") {
      const dossierFlags = flags.dossier ?? {};
      const cue = (key, labelKey) => {
        const v = (dossierFlags[key] ?? "").trim();
        return v ? { label: game.i18n.localize(labelKey), value: v } : null;
      };
      const traits = [dossierFlags.trait1, dossierFlags.trait2, dossierFlags.trait3]
        .map(v => (v ?? "").trim()).filter(Boolean).join(" · ");
      context.roleplayCues = [
        cue("appearanceShort", "CNE.Main.CueFirstImpression"),
        traits ? { label: game.i18n.localize("CNE.Main.CueTraits"), value: traits } : null,
        cue("personStrangers", "CNE.Main.CueStrangers"),
        cue("personFamiliar", "CNE.Main.CueFamiliar"),
        cue("personMotives", "CNE.Main.CueMotive"),
        cue("friendship", "CNE.Main.CueFriendship"),
        cue("attractionLove", "CNE.Main.CueAttraction")
      ].filter(Boolean);
    }

    return context;
  }

  /** @override */
  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    if (partId in (context.tabs ?? {})) context.tab = context.tabs[partId];
    return context;
  }

  /**
   * Override tab preparation: when the NPC type is "monster", the Persona
   * tab is relabeled to "Monster Stats" and gets a dragon icon.
   * @param {string} group  Tab group id.
   * @returns {Record<string, object>}
   */
  _prepareTabs(group) {
    const tabs = super._prepareTabs(group);
    if (group === "primary") {
      const npcType = this.document.flags?.[MODULE_ID]?.npcType;
      if (npcType === "monster" && tabs.persona) {
        tabs.persona.label = game.i18n.localize("CNE.Tabs.MonsterStats");
        tabs.persona.icon = "fa-solid fa-dragon";
      }
      // WORK tab is opt-in per NPC (Settings tab checkbox).
      if (this.document.flags?.[MODULE_ID]?.showWorkTab !== true) delete tabs.work;
    }
    return tabs;
  }

  /**
   * Bake the monster section/field definitions together with current flag
   * values for the monster stats tab template. Mirrors _prepareDossierSections.
   * The active page is remembered across re-renders via this._monsterPage.
   * @param {object} flags  actor.flags[MODULE_ID]
   * @returns {{tabs: object[], pages: object[], attacks: object[]}}
   */
  _prepareMonsterSections(flags) {
    const monster = flags.monster ?? {};
    const monsterLists = flags.monsterLists ?? {};
    this._monsterPage ??= "main";
    const activeId = this._monsterPage;

    const tabs = [];
    const pages = [];
    for (const [i, section] of MONSTER_SECTIONS.entries()) {
      const index = section.id === "main" ? "00" : String(i).padStart(2, "0");
      const active = section.id === activeId;
      tabs.push({ id: section.id, short: section.short, accent: section.accent, index, active });

      const fieldMap = new Map(section.fields.map(f => {
        const value = f.type === "list" ? (monsterLists[f.key] ?? "") : (monster[f.key] ?? "");
        return [f.key, {
          key: f.key,
          label: f.label,
          hint: f.hint,
          wide: f.wide,
          rows: f.rows,
          placeholder: f.placeholder,
          isList: f.type === "list",
          isNumber: f.type === "number",
          isArea: f.type === "area",
          max: f.max ?? null,
          name: f.type === "list"
            ? `flags.${MODULE_ID}.monsterLists.${f.key}`
            : `flags.${MODULE_ID}.monster.${f.key}`,
          value,
          items: f.type === "list"
            ? value.split("\n").map(s => s.trim()).filter(Boolean)
            : [],
          editable: this.isEditable
        }];
      }));

      pages.push({
        id: section.id,
        name: section.name,
        accent: section.accent,
        index,
        summary: section.summary,
        active,
        groups: (section.groups ?? [{ name: "", keys: section.fields.map(f => f.key), dialList: false }])
          .map(g => ({
            name: g.name,
            dialList: !!g.dialList,
            fields: g.keys.map(k => fieldMap.get(k)).filter(Boolean)
          }))
      });
    }

    // Imported attack profiles (read-only cards) — attached to combat page
    let attacks = [];
    try {
      attacks = JSON.parse(flags.monsterAttacks ?? "[]");
    } catch { attacks = []; }
    for (const page of pages) {
      if (page.id === "combat") page.attacks = attacks;
    }

    // MAIN dashboard: assemble at-a-glance data for the main sub-page
    for (const page of pages) {
      if (page.id !== "main") continue;
      const sys = this.document.system ?? {};
      const lvl = sys.basic?.level ?? 1;
      page.dashboard = {
        level: lvl,
        target: lvl * 3,
        health: sys.pools?.health?.value ?? 0,
        healthMax: sys.pools?.health?.max ?? 0,
        damage: sys.combat?.damage ?? "",
        armor: sys.combat?.armor ?? "",
        tags: monster.tags ?? "",
        hook: monster.hook ?? "",
        notes: monster.notes ?? "",
        role: monster.role ?? "",
        size: monster.size ?? "",
        faction: monster.faction ?? "",
        appearanceShort: monster.appearanceShort ?? "",
        motive: monster.motive ?? "",
        environment: monster.environment ?? "",
        combatSummary: monster.combat ?? "",
        mightDefense: monster.mightDefense ?? "",
        speedDefense: monster.speedDefense ?? "",
        initiativeLevel: monster.initiativeLevel ?? "",
        perceptionLevel: monster.perceptionLevel ?? "",
        weaknesses: monster.weaknesses ?? ""
      };
    }

    return { tabs, pages, attacks };
  }

  /**
   * Import a filled Cypher Enemy Sheet HTML file into this actor.
   * Scalar values land in flags…monster, list values in flags…monsterLists,
   * attack profiles in flags…monsterAttacks, and a handful of keys
   * additionally update native actor fields (name, level, health, damage,
   * armor). Empty values are skipped so a half-filled sheet never wipes data.
   * @param {string} htmlText  Full text of the enemy sheet .html file.
   */
  async _importMonsterHtml(htmlText) {
    const doc = new DOMParser().parseFromString(htmlText, "text/html");
    if (doc.querySelector("parsererror")) {
      ui.notifications.warn(game.i18n.localize("CNE.Dossier.ImportNotDossier"));
      return;
    }

    const { scalars, lists, attacks } = extractMonsterData(doc);
    if (!Object.keys(scalars).length && !Object.keys(lists).length && !attacks.length) {
      ui.notifications.warn(game.i18n.localize("CNE.Dossier.ImportNotDossier"));
      return;
    }

    const flagUpdate = {};
    const nativeUpdate = {};

    for (const [rawKey, value] of Object.entries(scalars)) {
      const flagKey = monsterFlagKey(rawKey);
      if (flagKey === null) {
        // Native actor field
        switch (rawKey) {
          case "name":
            nativeUpdate.name = value;
            break;
          case "level": {
            const lvl = Number(value);
            if (Number.isFinite(lvl)) nativeUpdate["system.basic.level"] = lvl;
            break;
          }
          case "health-max": {
            const hp = Number(value);
            if (Number.isFinite(hp) && hp > 0) {
              nativeUpdate["system.pools.health.max"] = hp;
              nativeUpdate["system.pools.health.value"] = hp;
            }
            break;
          }
          case "health-current": {
            const hp = Number(value);
            if (Number.isFinite(hp)) nativeUpdate["system.pools.health.value"] = hp;
            break;
          }
          case "damage":
            if (value) nativeUpdate["system.combat.damage"] = Number(value) || value;
            break;
          case "armor":
            if (value) nativeUpdate["system.combat.armor"] = Number(value) || value;
            break;
          case "movement":
            flagUpdate[`flags.${MODULE_ID}.movement`] = value;
            break;
        }
      } else {
        flagUpdate[`flags.${MODULE_ID}.monster.${flagKey}`] = value;
      }
    }

    for (const [key, items] of Object.entries(lists)) {
      flagUpdate[`flags.${MODULE_ID}.monsterLists.${key}`] = items.join("\n");
    }

    if (attacks.length) {
      flagUpdate[`flags.${MODULE_ID}.monsterAttacks`] = JSON.stringify(attacks);
    }

    if (Object.keys(nativeUpdate).length) await this.document.update(nativeUpdate);
    if (Object.keys(flagUpdate).length) await this.document.update(flagUpdate);
    ui.notifications.info(game.i18n.localize("CNE.Monster.ImportDone"));
    this.render();
  }

  /**
   * Bake the dossier section/field definitions together with current flag
   * values for the persona tab template. Produces a tab strip (one pill per
   * dossier page) plus one page object per section with grouped fields.
   * The active page is remembered across re-renders via this._dossierPage.
   * @param {object} flags  actor.flags[MODULE_ID]
   * @returns {{tabs: object[], pages: object[]}}
   */
  _prepareDossierSections(flags) {
    const dossier = flags.dossier ?? {};
    const dossierLists = flags.dossierLists ?? {};
    this._dossierPage ??= "portrait";
    const activeId = this._dossierPage;

    const tabs = [];
    const pages = [];
    for (const [i, section] of DOSSIER_SECTIONS.entries()) {
      const index = String(i + 1).padStart(2, "0");
      const active = section.id === activeId;
      tabs.push({ id: section.id, short: section.short, accent: section.accent, index, active });

      const fieldMap = new Map(section.fields.map(f => {
        const value = f.type === "list" ? (dossierLists[f.key] ?? "") : (dossier[f.key] ?? "");
        return [f.key, {
          key: f.key,
          label: f.label,
          hint: f.hint,
          wide: f.wide,
          rows: f.rows,
          placeholder: f.placeholder,
          isList: f.type === "list",
          isDial: f.type === "dial",
          isArea: f.type === "area",
          name: f.type === "list"
            ? `flags.${MODULE_ID}.dossierLists.${f.key}`
            : `flags.${MODULE_ID}.dossier.${f.key}`,
          value,
          items: f.type === "list"
            ? value.split("\n").map(s => s.trim()).filter(Boolean)
            : [],
          editable: this.isEditable
        }];
      }));

      pages.push({
        id: section.id,
        name: section.name,
        accent: section.accent,
        index,
        summary: section.summary,
        active,
        groups: (section.groups ?? [{ name: "", keys: section.fields.map(f => f.key), dialList: false }])
          .map(g => ({
            name: g.name,
            dialList: !!g.dialList,
            fields: g.keys.map(k => fieldMap.get(k)).filter(Boolean)
          }))
      });
    }

    return { tabs, pages };
  }

  /**
   * Bake the WORK section/field definitions together with current flag
   * values for the work tab template. Mirrors _prepareDossierSections, with
   * three additions: `select` fields (options baked as localized choice
   * arrays), dial min/max bounds, and gmOnly fields — the latter are baked
   * away from non-GM clients entirely (value never enters their DOM).
   * The active page is remembered across re-renders via this._workPage.
   * @param {object} flags  actor.flags[MODULE_ID]
   * @returns {{tabs: object[], pages: object[]}}
   */
  _prepareWorkSections(flags) {
    const work = flags.work ?? {};
    const workLists = flags.workLists ?? {};
    const isGm = game.user?.isGM === true;
    this._workPage ??= "position";
    const activeId = this._workPage;

    const choiceSets = {
      domains: CypherNpcEleganceSheet.#choices("CNE.Work.Domains", WORK_DOMAINS),
      shifts: CypherNpcEleganceSheet.#choices("CNE.Work.Shifts", WORK_SHIFTS),
      statuses: CypherNpcEleganceSheet.#choices("CNE.Work.Statuses", WORK_STATUSES)
    };

    const tabs = [];
    const pages = [];
    for (const [i, section] of WORK_SECTIONS.entries()) {
      const index = String(i + 1).padStart(2, "0");
      const active = section.id === activeId;
      tabs.push({ id: section.id, short: section.short, accent: section.accent, index, active });

      const fieldMap = new Map(section.fields.map(f => {
        const value = f.type === "list" ? (workLists[f.key] ?? "") : (work[f.key] ?? "");
        const gmOnly = f.gmOnly === true && !isGm;
        return [f.key, {
          key: f.key,
          label: f.label,
          hint: f.hint,
          wide: f.wide,
          rows: f.rows,
          min: f.min ?? (f.type === "dial" || f.type === "number" ? 0 : null),
          max: f.max ?? (f.type === "dial" ? 10 : null),
          placeholder: f.placeholder,
          isList: f.type === "list",
          isDial: f.type === "dial",
          isNumber: f.type === "number",
          isArea: f.type === "area",
          isSelect: f.type === "select",
          choices: f.type === "select" ? choiceSets[f.options] : null,
          gmOnly,
          name: f.type === "list"
            ? `flags.${MODULE_ID}.workLists.${f.key}`
            : `flags.${MODULE_ID}.work.${f.key}`,
          value: gmOnly ? "" : value,
          items: f.type === "list"
            ? value.split("\n").map(s => s.trim()).filter(Boolean)
            : [],
          editable: this.isEditable && !gmOnly
        }];
      }));

      pages.push({
        id: section.id,
        name: section.name,
        accent: section.accent,
        index,
        summary: section.summary,
        active,
        groups: (section.groups ?? [{ name: "", keys: section.fields.map(f => f.key), dialList: false }])
          .map(g => ({
            name: g.name,
            dialList: !!g.dialList,
            fields: g.keys.map(k => fieldMap.get(k)).filter(Boolean)
          }))
      });
    }

    return { tabs, pages };
  }

  /**
   * Import a filled Steelbound NPC Dossier HTML file into this actor.
   * Scalar values land in flags…dossier, list values in flags…dossierLists
   * (one item per line), and a handful of mechanics keys additionally
   * update native actor fields (name, level, health, damage, movement).
   * Empty values are skipped so a half-filled template never wipes data.
   * @param {string} htmlText  Full text of the dossier .html file.
   */
  async _importDossierHtml(htmlText) {
    const doc = new DOMParser().parseFromString(htmlText, "text/html");
    const hasDossierJson = !!doc.querySelector('script#dossier-data[type="application/json"]');
    if (doc.querySelector("parsererror") || (!doc.querySelector("[data-save]") && !hasDossierJson)) {
      ui.notifications.warn(game.i18n.localize("CNE.Dossier.ImportNotDossier"));
      return;
    }
    const { scalars, lists } = extractDossierData(doc);
    const update = {};
    let scalarCount = 0;

    for (const [rawKey, value] of Object.entries(scalars)) {
      const key = camelize(rawKey);
      update[`flags.${MODULE_ID}.dossier.${key}`] = value;
      scalarCount++;
      // Native-field sync for the handful of mechanics keys.
      switch (rawKey) {
        case "npc-name":
          update["name"] = value;
          break;
        case "npc-role":
          update[`flags.${MODULE_ID}.role`] = value;
          break;
        case "stat-level": {
          const m = value.match(/\d+/);
          if (m) update["system.basic.level"] = Number(m[0]);
          break;
        }
        case "stat-health": {
          const m = value.match(/-?\d+/);
          if (m) update["system.pools.health.max"] = Number(m[0]);
          break;
        }
        case "stat-damage": {
          const m = value.match(/-?\d+/);
          if (m) update["system.combat.damage"] = Number(m[0]);
          break;
        }
        case "stat-movement": {
          const m = value.match(/immediate|very\s*long|long|short/i);
          if (m) {
            const normalized = m[0].toLowerCase().replace(/\s+/g, "");
            const flagValue = { immediate: "Immediate", short: "Short", long: "Long", verylong: "VeryLong" }[normalized];
            if (flagValue) update[`flags.${MODULE_ID}.movement`] = flagValue;
          }
          break;
        }
      }
    }

    let listCount = 0;
    for (const [key, items] of Object.entries(lists)) {
      update[`flags.${MODULE_ID}.dossierLists.${key}`] = items.join("\n");
      listCount++;
    }

    if (!scalarCount && !listCount) {
      ui.notifications.warn(game.i18n.localize("CNE.Dossier.ImportEmpty"));
      return;
    }

    await this.document.update(update);
    ui.notifications.info(game.i18n.format("CNE.Dossier.ImportDone", {
      scalars: scalarCount,
      lists: listCount
    }));
  }

  /**
   * Build select-option choice arrays: [{value, label}…] with a blank entry.
   * @param {string} prefix  Localization prefix.
   * @param {string[]} keys  Choice keys appended to the prefix.
   * @returns {{value: string, label: string}[]}
   */
  static #choices(prefix, keys) {
    const choices = [{ value: "", label: game.i18n.localize("CNE.Choices.Unspecified") }];
    for (const key of keys) {
      choices.push({ value: key, label: game.i18n.localize(`${prefix}.${key}`) });
    }
    return choices;
  }

  /**
   * Compose the inline CSS for the main portrait image from the portrait
   * settings: fit -> object-fit, align -> object-position, orientation ->
   * transform flips. Defaults to cover / center / no flip.
   * @param {object} portrait  The portrait flag object.
   * @returns {string}
   */
  static #portraitStyle(portrait) {
    const fit = { Cover: "cover", Contain: "contain", Fill: "fill" }[portrait.fit] ?? "cover";
    const align = {
      Center: "center", Top: "center top", Bottom: "center bottom",
      Left: "left center", Right: "right center"
    }[portrait.align] ?? "center";
    const transform = {
      FlipH: "scaleX(-1)", FlipV: "scaleY(-1)", FlipBoth: "scale(-1, -1)"
    }[portrait.orientation];
    return `object-fit: ${fit}; object-position: ${align};${transform ? ` transform: ${transform};` : ""}`;
  }

  /**
   * Read the portrait space width (percent of the main-grid row), defaulting
   * to 35% and clamping to the sane 20-60% range.
   * @param {object} portrait  The portrait flag object.
   * @returns {number}
   */
  static #portraitWidth(portrait) {
    const width = Number(portrait.width);
    if (!Number.isFinite(width) || width <= 0) return 35;
    return Math.min(60, Math.max(20, Math.round(width)));
  }

  /**
   * Resolve journal entries stored in roleplayJournals flags and enrich their
   * content for tooltip previews.
   * @param {Actor} actor
   * @returns {Promise<{uuid:string,name:string,img:string,enrichedContent:string}[]>}
   */
  static async #prepareRoleplayJournals(actor) {
    const entries = actor.flags?.[MODULE_ID]?.roleplayJournals ?? [];
    const results = [];
    for (const uuid of entries) {
      const doc = await fromUuid(uuid);
      if (!doc) continue;
      const enriched = await TextEditor.enrichHTML(doc.pages?.contents[0]?.text?.content ?? doc.description ?? "", { secrets: false, relativeTo: doc });
      results.push({ uuid, name: doc.name, img: doc.img || "icons/svg/book.svg", enrichedContent: enriched });
    }
    return results;
  }

  /**
   * Group the actor's items by sheet section, sorted by name.
   * Archived items are excluded (they are intentionally filed away).
   * Attacks are further split into primary, secondary, and defenses
   * via the `flags.cypher-npc-elegance.attackType` flag.
   * @returns {Record<string, object[]>}
   */
  _prepareItemGroups() {
    const groups = {};
    for (const key of Object.values(ITEM_GROUP_BY_TYPE)) groups[key] = [];
    groups.primaryAttacks = [];
    groups.secondaryAttacks = [];
    groups.specialAttacks = [];
    groups.defenses = [];

    for (const item of this.document.items) {
      if (CypherAdapter.isArchived(item)) continue;
      const group = ITEM_GROUP_BY_TYPE[item.type];
      if (!group) {
        // Abilities can be used as defenses
        if (item.type === "ability") {
          groups.defenses.push(this.#prepareItemRow(item));
        }
        continue;
      }
      if (group === "attacks") {
        // CCI "Special Attack" type gets its own space and wins over the sheet flag
        const cciType = item.getFlag?.("cypher-cool-items", "data")?.attackType;
        if (cciType === "special") {
          groups.specialAttacks.push(this.#prepareItemRow(item, "special"));
          continue;
        }
        const type = item.getFlag?.(MODULE_ID, "attackType") || "primary";
        const target = type === "secondary" ? groups.secondaryAttacks
                     : type === "defense"  ? groups.defenses
                     : groups.primaryAttacks;
        target.push(this.#prepareItemRow(item, type));
      } else {
        groups[group].push(this.#prepareItemRow(item));
        // Armor also appears in the Defenses list
        if (group === "armor") {
          groups.defenses.push(this.#prepareItemRow(item));
        }
      }
    }
    for (const items of Object.values(groups)) {
      items.sort((a, b) => (a.name || "").localeCompare(b.name || "", game.i18n.lang));
    }
    return groups;
  }

  /**
   * Build the Equipment tab sections, honoring the NPC's native toggles.
   * Two-column layout: equipment on the left; armor, ammo, cyphers and the
   * remaining toggled sections on the right.
   * @param {Record<string, object[]>} groups
   * @returns {{left: object[], right: object[]}}
   */
  _prepareEquipmentSections(groups) {
    const toggles = CypherAdapter.getEquipmentToggles(this.document);
    const left = [{
      key: "equipment",
      type: "equipment",
      label: game.i18n.localize("CNE.Sections.equipment"),
      items: groups.equipment
    }];
    const right = [];
    for (const key of TOGGLED_SECTIONS) {
      const toggle = toggles[key];
      if (!toggle?.active) continue;
      right.push({
        key,
        type: this.#itemTypeForSection(key),
        label: toggle.label?.trim() || game.i18n.localize(`CNE.Sections.${key}`),
        items: groups[key] ?? []
      });
    }
    return { left, right };
  }

  /** Map an equipment-section key back to its item type. */
  #itemTypeForSection(key) {
    for (const [type, group] of Object.entries(ITEM_GROUP_BY_TYPE)) {
      if (group === key) return type;
    }
    return "equipment";
  }

  /**
   * Compact row data for an item.
   * @param {Item} item
   * @param {string} [attackType]  "primary" | "secondary" | "defense"
   */
  #prepareItemRow(item, attackType = null) {
    const basic = CypherAdapter.getItemBasic(item);
    const actor = this.document;
    let detail = "";
    let attackStats = null;
    let defenseStats = null;
    let abilities = null;
    switch (item.type) {
      case "attack": {
        // --- Cypher Cool Items v2.0.37 stat sync ---
        // Read from CCI flags first, then fall back to native Cypher System fields
        const cciData = item.getFlag('cypher-cool-items', 'data') || {};
        const npcLevel = actor.system?.basic?.level ?? 0;
        // CCI stores attack stats in flags; fall back to native system.basic
        const atkLevel = cciData.level ?? basic.level ?? npcLevel;
        const atkDamage = cciData.damage ?? basic.damage ?? 0;
        // Bonus/penalty: CCI has explicit attackBonus field, else compute from level diff
        let bonusPenalty = cciData.attackBonus ?? '';
        if (bonusPenalty === '') {
          bonusPenalty = atkLevel - npcLevel;
        }
        const bonusPenaltyNum = Number(bonusPenalty);
        const parts = [];
        if (basic.type) parts.push(basic.type);
        parts.push(`${game.i18n.localize("CNE.Items.Damage")} ${atkDamage}`);
        detail = parts.join(" · ");
        attackStats = {
          level: npcLevel,
          attackLevel: atkLevel,
          bonusPenalty: bonusPenaltyNum,
          bonusPenaltySign: bonusPenaltyNum > 0 ? `+${bonusPenaltyNum}` : `${bonusPenaltyNum}`,
          damage: atkDamage
        };
        // --- Cypher Cool Items v2.0.37 abilities ---
        abilities = [];
        // Linked ability item (ability-type attacks)
        if (cciData.abilityItem) {
          const abi = cciData.abilityItem;
          const realItem = actor.items.get(abi.id);
          abilities.push({
            id: abi.id,
            name: abi.name,
            img: abi.img,
            uuid: abi.uuid,
            attackBonus: abi.attackBonus,
            damage: abi.damage,
            range: abi.range,
            duration: abi.duration,
            pool: abi.pool,
            poolValue: abi.poolValue,
            description: realItem ? CypherAdapter.getItemDescription(realItem) : ''
          });
        }
        // Special abilities array
        if (cciData.specialAbilities?.length) {
          for (const abi of cciData.specialAbilities) {
            const realItem = actor.items.get(abi.id);
            abilities.push({
              id: abi.id,
              name: abi.name,
              img: abi.img,
              uuid: abi.uuid,
              description: realItem ? CypherAdapter.getItemDescription(realItem) : ''
            });
          }
        }
        break;
      }
      case "armor": {
        // Cypher System v2 stores armor rating at system.basic.rating;
        // fall back to system.rating for older versions.
        const armorRating = item.system?.basic?.rating ?? item.system?.rating ?? 0;
        const parts = [];
        if (basic.type) parts.push(basic.type);
        parts.push(`+${armorRating}`);
        detail = parts.join(" · ");
        // --- Defense stats for armor items ---
        const cciData = item.getFlag('cypher-cool-items', 'data') || {};
        defenseStats = {
          armorRating: armorRating,
          armorModNpc: cciData.armorModNpc ?? 0,
          armorPenalty: cciData.armorPenalty ?? 0
        };
        break;
      }
      case "ability": {
        // --- Defense stats for ability items (when used as defense) ---
        const cciData = item.getFlag('cypher-cool-items', 'data') || {};
        defenseStats = {
          armorRating: cciData.defenseArmor ?? 0,
          armorModNpc: cciData.armorModNpc ?? 0,
          armorPenalty: cciData.defensePenalty ?? 0
        };
        break;
      }
      case "cypher":
      case "artifact":
      case "oddity":
        detail = `${game.i18n.localize("CNE.Items.Level")} ${basic.level || "—"}`;
        break;
      case "ammo":
      case "equipment":
      case "material":
        detail = `×${basic.quantity ?? 1}`;
        break;
    }
    const row = { id: item.id, name: item.name, img: item.img, type: item.type, detail };
    if (attackStats) row.attackStats = attackStats;
    if (defenseStats) row.defenseStats = defenseStats;
    if (abilities?.length) row.abilities = abilities;
    if (attackType) {
      row.attackType = attackType;
      row.attackIcon = attackType === "secondary" ? "fa-wand-magic-sparkles"
                     : attackType === "defense"  ? "fa-shield-halved"
                     : attackType === "special"  ? "fa-bolt"
                     : "fa-crosshairs";
    }
    return row;
  }

  /* -------------------------------------------- */
  /*  Rendering                                   */
  /* -------------------------------------------- */

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);

    // Register a one-time hook to re-render this sheet when any item on
    // this actor changes (e.g. attack level/damage edited in item sheet).
    if (!this._itemHookRegistered) {
      this._itemHookRegistered = true;
      this._itemUpdateHook = Hooks.on("updateItem", (item, changes, opts, userId) => {
        if (item.parent === this.document) this.render();
      });
      this._itemCreateHook = Hooks.on("createItem", (item, opts, userId) => {
        if (item.parent === this.document) this.render();
      });
      this._itemDeleteHook = Hooks.on("deleteItem", (item, opts, userId) => {
        if (item.parent === this.document) this.render();
      });
    }

    // Monster type: swap the whole window to the red/black/silver theme.
    this.element.classList.toggle("cne-monster", context.isMonster === true);

    // Non-editors get a fully read-only sheet (tab rail stays interactive).
    if (!this.isEditable) {
      const fields = this.element.querySelectorAll(
        ".tab input, .tab select, .tab textarea, .tab button"
      );
      for (const field of fields) field.disabled = true;
    }

    // Restore previously active tab after a re-render (submitOnChange resets to initial).
    // Defensive: if the saved tab no longer exists (e.g. a tab was removed in an update),
    // fall back to the initial tab so the sheet doesn't render blank.
    const savedTab = this._activeTabs?.primary;
    const validTabIds = new Set(this.constructor.TABS.primary.tabs.map(t => t.id));
    const tabToRestore = validTabIds.has(savedTab) ? savedTab : this.constructor.TABS.primary.initial;
    if (tabToRestore && tabToRestore !== this.constructor.TABS.primary.initial) {
      this.changeTab(tabToRestore, { group: "primary" });
    }

    // Combat tab interactions (right-click, delete fallback, drag-and-drop).
    const combatTab = this.element.querySelector('.tab[data-tab="combat"]');
    if (combatTab) {
      // Right-click on attack/defense items opens the item sheet.
      for (const row of combatTab.querySelectorAll('.cne-item[data-item-id]')) {
        row.addEventListener('contextmenu', (ev) => {
          ev.preventDefault();
          const item = this.document.items.get(row.dataset.itemId);
          item?.sheet.render(true);
        });
      }

      // Left-click on a listed item opens its item card (sheet).
      this._bindItemCardOpen(combatTab);

      /* ---------- Active defense checkbox (default + custom) ---------- */
      for (const chk of combatTab.querySelectorAll('.cne-defense-checkbox')) {
        chk.addEventListener('change', async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const defenseId = chk.dataset.defenseId;
          const isChecked = chk.checked;
          // Uncheck all other defense checkboxes in the DOM
          for (const other of combatTab.querySelectorAll('.cne-defense-checkbox')) {
            if (other !== chk) other.checked = false;
          }
          // Remove active class from all defense rows
          for (const row of combatTab.querySelectorAll('.cne-defense-active')) {
            row.classList.remove('cne-defense-active');
          }
          // Update the active defense flag
          const newActive = isChecked ? defenseId : 'default';
          await this.document.setFlag(MODULE_ID, 'activeDefense', newActive);
          // Add active class to the checked row
          if (isChecked) {
            const row = chk.closest('.cne-item');
            if (row) row.classList.add('cne-defense-active');
          } else {
            // Default defense gets the active class when nothing is checked
            const defaultRow = combatTab.querySelector('.cne-default-defense');
            if (defaultRow) defaultRow.classList.add('cne-defense-active');
          }
        });
      }

      // Fallback: explicit delete click handlers (defensive — some users
      // report core action delegation failing on dynamically-rendered tabs).
      for (const btn of combatTab.querySelectorAll('[data-action="itemDelete"]')) {
        btn.addEventListener('click', async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (!this.isEditable) return;
          const id = btn.closest("[data-item-id]")?.dataset.itemId;
          const item = id ? this.document.items.get(id) : undefined;
          if (!item) return;
          const confirmed = await foundry.applications.api.DialogV2.confirm({
            window: { title: game.i18n.localize("CNE.Items.DeleteTitle") },
            content: `<p>${game.i18n.format("CNE.Items.DeleteConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`,
            modal: true,
            rejectClose: false
          });
          if (!confirmed) return;
          await item.delete();
        });
      }

      /* ---------- Intra-sheet drag-and-drop (primary ↔ secondary ↔ defense) ---------- */
      for (const row of combatTab.querySelectorAll('.cne-item[data-item-id]')) {
        row.addEventListener('dragstart', (ev) => {
          ev.dataTransfer.setData('text/plain', JSON.stringify({
            source: 'cne-combat',
            actorId: this.document.id,
            itemId: row.dataset.itemId
          }));
          ev.dataTransfer.effectAllowed = 'move';
        });
      }

      for (const section of combatTab.querySelectorAll('.cne-item-section[data-drop-zone]')) {
        section.addEventListener('dragenter', (ev) => {
          ev.preventDefault();
          section.classList.add('cne-drag-over');
        });
        section.addEventListener('dragover', (ev) => {
          ev.preventDefault();
          ev.dataTransfer.dropEffect = 'move';
          section.classList.add('cne-drag-over');
        });
        section.addEventListener('dragleave', (ev) => {
          section.classList.remove('cne-drag-over');
        });
        section.addEventListener('drop', async (ev) => {
          section.classList.remove('cne-drag-over');
          const zone = section.dataset.dropZone; // "primary" | "secondary" | "defense"

          // ---- Internal drop: item already on this actor ----
          try {
            const data = JSON.parse(ev.dataTransfer.getData('text/plain'));
            if (data.source === 'cne-combat' && data.actorId === this.document.id && data.itemId) {
              ev.preventDefault();
              ev.stopPropagation();
              const item = this.document.items.get(data.itemId);
              if (!item) return;
              // Defense zone only accepts armor and abilities
              if (zone === 'defense') {
                if (!['armor', 'ability'].includes(item.type)) {
                  ui.notifications.warn(game.i18n.localize('CNE.Warnings.DefenseDropBlocked'));
                  return;
                }
                // Armor/ability already on actor — nothing to move, just show in defenses
                return;
              }
              // Special zone only accepts attacks — marks the item as CCI "Special Attack"
              if (zone === 'special') {
                if (item.type !== 'attack') {
                  ui.notifications.warn(game.i18n.localize('CNE.Warnings.SpecialDropBlocked'));
                  return;
                }
                await item.setFlag('cypher-cool-items', 'data.attackType', 'special');
                return;
              }
              if (item.type === 'attack') {
                // Moving out of the Special space clears the CCI special type
                const cciData = item.getFlag?.('cypher-cool-items', 'data') || {};
                if (cciData.attackType === 'special') {
                  await item.unsetFlag('cypher-cool-items', 'data.attackType');
                }
                const current = item.getFlag(MODULE_ID, 'attackType') || 'primary';
                if (current !== zone) {
                  await item.setFlag(MODULE_ID, 'attackType', zone);
                }
              }
              return;
            }
          } catch (e) {
            // Not internal data — let Foundry handle external drops.
          }

          // ---- External drop: track target zone so _onDropItem can tag it ----
          this._lastDropZone = zone;
        });
      }

    }

    // Ability icon click: open the linked ability item sheet
    if (combatTab) {
      for (const icon of combatTab.querySelectorAll('.cne-ability-icon[data-ability-id]')) {
        icon.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const abilityId = icon.dataset.abilityId;
          const ability = abilityId ? this.document.items.get(abilityId) : undefined;
          ability?.sheet.render(true);
        });

        // Position fixed tooltip on hover (escapes overflow:hidden ancestors)
        const tooltip = icon.querySelector('.cne-ability-tooltip');
        if (tooltip) {
          icon.addEventListener('mouseenter', () => {
            const rect = icon.getBoundingClientRect();
            tooltip.style.left = `${rect.left + rect.width / 2}px`;
            tooltip.style.top = `${rect.top - 8}px`;
            tooltip.classList.add('cne-visible');
          });
          icon.addEventListener('mouseleave', () => {
            tooltip.classList.remove('cne-visible');
          });
        }
      }
    }

    /* ---------- Equipment tab: explicit click handlers ----------
     * Core action delegation fails on dynamically-rendered tab parts (same
     * issue as the combat tab's delete fallback). Wire every equipment
     * button directly: chat, drop, edit, delete. */
    const equipmentTab = this.element.querySelector('.tab[data-tab="equipment"]');
    if (equipmentTab) {
      // Left-click on a listed item opens its item card (sheet).
      this._bindItemCardOpen(equipmentTab);

      // Post to chat
      for (const btn of equipmentTab.querySelectorAll('[data-action="itemChat"]')) {
        btn.addEventListener('click', async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const id = btn.closest('[data-item-id]')?.dataset.itemId;
          const item = id ? this.document.items.get(id) : undefined;
          if (!item) return;
          const description = await TextEditor.enrichHTML(CypherAdapter.getItemDescription(item), {
            secrets: item.isOwner,
            relativeTo: item
          });
          await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor: this.document }),
            content: `<div class="cne-chat-card"><header class="cne-chat-card-header"><img src="${item.img}" alt="" width="32" height="32"><h3>${foundry.utils.escapeHTML(item.name)}</h3></header>${description}</div>`
          });
        });
      }

      // Edit — open the item's own sheet
      for (const btn of equipmentTab.querySelectorAll('[data-action="itemEdit"]')) {
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const id = btn.closest('[data-item-id]')?.dataset.itemId;
          const item = id ? this.document.items.get(id) : undefined;
          item?.sheet.render(true);
        });
      }

      // Delete with confirmation
      for (const btn of equipmentTab.querySelectorAll('[data-action="itemDelete"]')) {
        btn.addEventListener('click', async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (!this.isEditable) return;
          const id = btn.closest('[data-item-id]')?.dataset.itemId;
          const item = id ? this.document.items.get(id) : undefined;
          if (!item) return;
          const confirmed = await foundry.applications.api.DialogV2.confirm({
            window: { title: game.i18n.localize('CNE.Items.DeleteTitle') },
            content: `<p>${game.i18n.format('CNE.Items.DeleteConfirm', { name: foundry.utils.escapeHTML(item.name) })}</p>`,
            modal: true,
            rejectClose: false
          });
          if (!confirmed) return;
          await item.delete();
        });
      }

      // Drop — transfer dialog (player or world items)
      for (const btn of equipmentTab.querySelectorAll('[data-action="itemDrop"]')) {
        btn.addEventListener('click', async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (!this.isEditable) return;
          const id = btn.closest('[data-item-id]')?.dataset.itemId;
          const item = id ? this.document.items.get(id) : undefined;
          if (!item) return;
          this._showDropDialog(item);
        });
      }
    }

    /* ---------- Roleplay journal grid: drag, drop, and fancy tooltips ---------- */
    const roleplayGrid = this.element.querySelector('.cne-journal-grid[data-drop-zone="roleplay"]');
    if (roleplayGrid) {
      // Visual drag feedback
      roleplayGrid.addEventListener('dragenter', (ev) => {
        ev.preventDefault();
        roleplayGrid.classList.add('cne-drag-over');
      });
      roleplayGrid.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        ev.dataTransfer.dropEffect = 'copy';
        roleplayGrid.classList.add('cne-drag-over');
      });
      roleplayGrid.addEventListener('dragleave', (ev) => {
        roleplayGrid.classList.remove('cne-drag-over');
      });
      roleplayGrid.addEventListener('drop', async (ev) => {
        roleplayGrid.classList.remove('cne-drag-over');
        const data = foundry.applications.ux.TextEditor.getDragEventData(ev);
        if (data.type === 'JournalEntry' || data.type === 'JournalEntryPage') {
          ev.preventDefault();
          ev.stopPropagation();
          const doc = await fromUuid(data.uuid);
          const journal = data.type === 'JournalEntryPage' ? doc?.parent : doc;
          if (!journal) return;
          const uuid = journal.uuid;
          const current = foundry.utils.deepClone(this.document.flags?.[MODULE_ID]?.roleplayJournals ?? []);
          if (current.includes(uuid)) {
            ui.notifications.info(game.i18n.localize('CNE.Journals.AlreadyAdded'));
            return;
          }
          current.push(uuid);
          await this.document.setFlag(MODULE_ID, 'roleplayJournals', current);
        }
      });

      // Fancy fixed-position tooltip on journal hover (positioned above item)
      for (const item of roleplayGrid.querySelectorAll('.cne-journal-item')) {
        const tooltip = item.querySelector('.cne-journal-tooltip');
        if (!tooltip) continue;
        item.addEventListener('mouseenter', () => {
          const rect = item.getBoundingClientRect();
          const tooltipHeight = tooltip.offsetHeight;
          const arrowSize = 6; // matches CSS border-width
          const gap = 4;
          let top = rect.top - tooltipHeight - arrowSize - gap;
          // Flip to below if it would go off the top of the viewport
          if (top < 4) {
            top = rect.bottom + arrowSize + gap;
            tooltip.classList.add('cne-below');
          } else {
            tooltip.classList.remove('cne-below');
          }
          tooltip.style.left = `${rect.left + rect.width / 2}px`;
          tooltip.style.top = `${top}px`;
          tooltip.classList.add('cne-visible');
        });
        item.addEventListener('mouseleave', () => {
          tooltip.classList.remove('cne-visible', 'cne-below');
        });
      }
    }

    /* ---------- Dossier page tabs: client-side switch, no re-render ---------- */
    this._dossierPage ??= "portrait";
    const dossierTabs = this.element.querySelector(".cne-dossier-tabs");

    /* Dossier textareas auto-grow to their content — no fixed-height boxes
     * with vertical scrollbars. Covers dossier fields AND the legacy quick
     * notes (.cne-textarea). Bound once per sheet element (AppV2 reuses
     * the element across re-renders); the sizing pass itself runs on every
     * render, and hidden dossier pages are grown when first shown. */
    const growTextarea = (ta) => {
      ta.style.height = "auto";
      ta.style.height = `${ta.scrollHeight}px`;
    };
    const AUTOGROW_SEL = "textarea.cne-dinput, textarea.cne-textarea";
    const growVisibleTextareas = (root = this.element) => {
      for (const ta of root.querySelectorAll(AUTOGROW_SEL)) {
        if (ta.offsetParent) growTextarea(ta);
      }
    };
    if (!this._autogrowBound) {
      this._autogrowBound = true;
      this.element.addEventListener("input", (ev) => {
        if (ev.target.matches?.("textarea.cne-dinput, textarea.cne-textarea")) growTextarea(ev.target);
      });
    }
    requestAnimationFrame(growVisibleTextareas);

    if (dossierTabs) {
      dossierTabs.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-dossier-tab]");
        if (!btn || btn.classList.contains("active")) return;
        this._dossierPage = btn.dataset.dossierTab;
        for (const b of dossierTabs.querySelectorAll("[data-dossier-tab]")) {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        }
        for (const page of this.element.querySelectorAll("[data-dossier-page]")) {
          page.hidden = page.dataset.dossierPage !== this._dossierPage;
          if (!page.hidden) growVisibleTextareas(page);
        }
      });
    }

    /* ---------- Work page tabs: same client-side switch ---------- */
    this._workPage ??= "position";
    const workTabs = this.element.querySelector(".cne-work-tabs");
    if (workTabs) {
      workTabs.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-work-tab]");
        if (!btn || btn.classList.contains("active")) return;
        this._workPage = btn.dataset.workTab;
        for (const b of workTabs.querySelectorAll("[data-work-tab]")) {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        }
        for (const page of this.element.querySelectorAll("[data-work-page]")) {
          page.hidden = page.dataset.workPage !== this._workPage;
          if (!page.hidden) growVisibleTextareas(page);
        }
      });
    }

    /* ---------- Dossier lists: Enter in the add-input triggers Add ---------- */
    for (const addInput of this.element.querySelectorAll(".cne-list-addinput")) {
      addInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          addInput.closest("[data-list-key]")?.querySelector("[data-action='dossierListAdd']")?.click();
        }
      });
    }

    /* ---------- ASSETS: Enter in the add-input triggers Add ---------- */
    const assetsInput = this.element.querySelector(".cne-assets-input");
    if (assetsInput) {
      assetsInput.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          assetsInput.closest(".cne-assets-section")?.querySelector("[data-action='assetAdd']")?.click();
        }
      });
    }

    /* ---------- Monster stats page tabs: client-side switch ---------- */
    this._monsterPage ??= "main";
    const monsterTabs = this.element.querySelector(".cne-monster-tabs");
    if (monsterTabs) {
      monsterTabs.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-monster-tab]");
        if (!btn || btn.classList.contains("active")) return;
        this._monsterPage = btn.dataset.monsterTab;
        for (const b of monsterTabs.querySelectorAll("[data-monster-tab]")) {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        }
        for (const page of this.element.querySelectorAll("[data-monster-page]")) {
          page.hidden = page.dataset.monsterPage !== this._monsterPage;
        }
      });
    }

    /* ---------- Monster import: parse a filled Enemy Sheet HTML file ---------- */
    const monsterImportBtn = this.element.querySelector("[data-monster-import]");
    const monsterImportFile = this.element.querySelector(".cne-monster-file");
    if (monsterImportBtn && monsterImportFile && this.isEditable) {
      monsterImportBtn.addEventListener("click", () => monsterImportFile.click());
      monsterImportFile.addEventListener("change", async () => {
        const file = monsterImportFile.files?.[0];
        monsterImportFile.value = "";
        if (!file) return;
        try {
          const text = await file.text();
          await this._importMonsterHtml(text);
        } catch (err) {
          console.error(`[${MODULE_ID}] Monster import failed:`, err);
          ui.notifications.error(game.i18n.localize("CNE.Dossier.ImportFailed"));
        }
      });
    }

    /* ---------- Full-sheet JSON import (Settings tab Transfer panel) ---------- */
    const npcImportBtn = this.element.querySelector("[data-npc-import]");
    const npcImportFile = this.element.querySelector(".cne-npc-file");
    if (npcImportBtn && npcImportFile && this.isEditable) {
      npcImportBtn.addEventListener("click", () => npcImportFile.click());
      npcImportFile.addEventListener("change", async () => {
        const file = npcImportFile.files?.[0];
        npcImportFile.value = ""; // allow re-importing the same file
        if (!file) return;
        try {
          const data = JSON.parse(await file.text());
          const { fields, items } = await applyNpcImport(this.document, data);
          ui.notifications.info(game.i18n.format("CNE.Transfer.ImportDone", { fields, items }));
          this.render();
        } catch (err) {
          console.error(`[${MODULE_ID}] NPC import failed:`, err);
          ui.notifications.error(game.i18n.localize(
            err instanceof SyntaxError ? "CNE.Transfer.ImportNotJson" : "CNE.Transfer.ImportFailed"
          ));
        }
      });
    }

    /* ---------- Dossier import: parse a filled Steelbound HTML file ---------- */
    const importBtn = this.element.querySelector("[data-dossier-import]");
    const importFile = this.element.querySelector(".cne-dossier-file");
    if (importBtn && importFile && this.isEditable) {
      importBtn.addEventListener("click", () => importFile.click());
      importFile.addEventListener("change", async () => {
        const file = importFile.files?.[0];
        importFile.value = ""; // allow re-importing the same file
        if (!file) return;
        try {
          const text = await file.text();
          await this._importDossierHtml(text);
        } catch (err) {
          console.error(`[${MODULE_ID}] Dossier import failed:`, err);
          ui.notifications.error(game.i18n.localize("CNE.Dossier.ImportFailed"));
        }
      });
    }
  }

  /* -------------------------------------------- */
  /*  Tab switching                               */
  /* -------------------------------------------- */

  /**
   * Manually handle tab activation.  Foundry v14's TabsController throws
   * "No matching tab element found" when tab-content parts are rendered as
   * siblings of the navigation rail rather than inside a single shared
   * container.  This override bypasses the controller and toggles the
   * .active class directly.
   * @override
   */
  changeTab(tab, options = {}) {
    // WORK tab is opt-in (Settings tab). Redirect to the initial tab when
    // it is not enabled for this NPC (e.g. a restored active tab after the
    // flag was switched off), so the sheet never renders an empty page.
    if (tab === "work" && this.document.flags?.[MODULE_ID]?.showWorkTab !== true) {
      tab = this.constructor.TABS.primary.initial;
    }
    const group = options.group ?? "primary";

    // Remember active tab so re-renders (submitOnChange) don't snap back to "main"
    this._activeTabs = this._activeTabs || {};
    this._activeTabs[group] = tab;

    // Deactivate current tab
    const activeBtn = this.element.querySelector(`[data-group="${group}"][data-action="tab"].active`);
    const activeContent = this.element.querySelector(`[data-group="${group}"].tab.active`);
    activeBtn?.classList.remove("active");
    activeContent?.classList.remove("active");

    // Activate target tab
    const targetBtn = this.element.querySelector(
      `[data-group="${group}"][data-action="tab"][data-tab="${tab}"]`
    );
    const targetContent = this.element.querySelector(
      `[data-group="${group}"].tab[data-tab="${tab}"]`
    );
    targetBtn?.classList.add("active");
    targetContent?.classList.add("active");

    /* Textareas inside the newly shown tab were display:none at render
     * time (offsetParent null), so their auto-grow pass was skipped —
     * size them now that the tab is measurable. */
    if (targetContent) {
      requestAnimationFrame(() => {
        for (const ta of targetContent.querySelectorAll(
          "textarea.cne-dinput, textarea.cne-textarea")) {
          if (ta.offsetParent) {
            ta.style.height = "auto";
            ta.style.height = `${ta.scrollHeight}px`;
          }
        }
      });
    }

    // Scroll new tab to top
    targetContent?.scrollTo?.({ top: 0, behavior: "auto" });
  }

  /* -------------------------------------------- */
  /*  Form handling                               */
  /* -------------------------------------------- */

  /** @override */
  async _updateObject(event, formData) {
    const data = { ...formData.object };

    // Clamp health value to [0, max] when updated directly via input
    if ("system.pools.health.value" in data) {
      const val = Number(data["system.pools.health.value"]);
      if (!Number.isNaN(val)) {
        const { max } = CypherAdapter.getHealth(this.document);
        data["system.pools.health.value"] = Math.max(0, Math.min(max, Math.round(val)));
      }
    }

    // Ensure max health is non-negative; if reduced below current health, clamp current too
    if ("system.pools.health.max" in data) {
      const maxVal = Number(data["system.pools.health.max"]);
      if (!Number.isNaN(maxVal)) {
        const clampedMax = Math.max(0, Math.round(maxVal));
        data["system.pools.health.max"] = clampedMax;
        const current = CypherAdapter.getHealth(this.document).value;
        if (current > clampedMax) {
          data["system.pools.health.value"] = clampedMax;
        }
      }
    }

    await this.document.update(data);
  }

  /* -------------------------------------------- */
  /*  Drag & drop                                 */
  /* -------------------------------------------- */

  /**
   * Mirror the Cypher System rule that character properties (abilities,
   * skills, …) cannot be moved onto NPCs. Verified against
   * cyphersystem 3.5.2 module/actor/actor-sheet.js (_onDropItem).
   * @override
   */
  async _onDropItem(event, item) {
    const zone = this._lastDropZone;

    // Defense zone only accepts armor and abilities
    if (zone === "defense") {
      if (!["armor", "ability"].includes(item.type)) {
        ui.notifications.warn(game.i18n.localize("CNE.Warnings.DefenseDropBlocked"));
        this._lastDropZone = null;
        return null;
      }
      // Allow abilities for defense zone even though they're PC-only
      return super._onDropItem(event, item);
    }

    // Special zone only accepts attacks
    if (zone === "special") {
      if (item.type !== "attack") {
        ui.notifications.warn(game.i18n.localize("CNE.Warnings.SpecialDropBlocked"));
        this._lastDropZone = null;
        return null;
      }
      return super._onDropItem(event, item);
    }

    const isForeign = item.parent !== this.document;
    if (isForeign && PC_ONLY_ITEM_TYPES.includes(item.type)) {
      ui.notifications.warn(game.i18n.localize("CNE.Warnings.ItemTypeBlocked"));
      this._lastDropZone = null; // clear stale zone
      return null;
    }
    return super._onDropItem(event, item);
  }

  /**
   * After Foundry creates items from a drop, tag attack items with the
   * combat-section zone they were dropped on (primary / secondary / defense).
   * @override
   */
  async _onDropItemCreate(itemData) {
    const zone = this._lastDropZone;
    const items = await super._onDropItemCreate(itemData);
    this._lastDropZone = null; // always clear
    if (zone && items?.length) {
      for (const item of items) {
        if (item.type === "attack") {
          if (zone === "special") {
            // Special space is driven by the CCI item type, not the sheet flag
            await item.setFlag("cypher-cool-items", "data.attackType", "special");
          } else {
            await item.setFlag(MODULE_ID, "attackType", zone);
          }
        }
      }
    }
    return items;
  }

  /**
   * Handle drops onto the sheet.  Journal entries dropped onto the
   * Roleplay box are stored under flags for quick GM reference.
   * @override
   */
  async _onDrop(event) {
    const data = foundry.applications.ux.TextEditor.getDragEventData(event);

    if (data.type === "JournalEntry" || data.type === "JournalEntryPage") {
      const doc = await fromUuid(data.uuid);
      const journal = data.type === "JournalEntryPage" ? doc?.parent : doc;
      if (!journal) return;
      const uuid = journal.uuid;
      const current = foundry.utils.deepClone(this.document.flags?.[MODULE_ID]?.roleplayJournals ?? []);
      if (current.includes(uuid)) {
        ui.notifications.info(game.i18n.localize("CNE.Journals.AlreadyAdded"));
        return;
      }
      current.push(uuid);
      await this.document.setFlag(MODULE_ID, "roleplayJournals", current);
      return;
    }

    return super._onDrop(event);
  }

  /* -------------------------------------------- */
  /*  Actions                                     */
  /* -------------------------------------------- */

  /**
   * Pick a new portrait image.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onEditImage(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    const current = this.document.img;
    // v14: FilePicker is the AppV2 class; .implementation covers the
    // factory/namespace variant defensively.
    const FilePickerClass = foundry.applications.apps.FilePicker?.implementation
      ?? foundry.applications.apps.FilePicker;
    const picker = new FilePickerClass({
      type: "image",
      current,
      callback: path => this.document.update({ img: path })
    });
    picker.render(true);
  }

  /**
   * Adjust health by ±1 (Alt: ±10), clamped to [0, max].
   * @this {CypherNpcEleganceSheet}
   */
  static async #onAdjustHealth(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    if (this._healthBusy) return; // prevent duplicate clicks
    this._healthBusy = true;
    try {
      const step = (event.altKey ? 10 : 1) * Number(target.dataset.delta || 0);
      if (!step) return;
      const { value } = CypherAdapter.getHealth(this.document);
      await CypherAdapter.setHealth(this.document, value + step);
    } finally {
      this._healthBusy = false;
    }
  }

  /**
   * Reset health to maximum.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onResetHealth(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    const { max } = CypherAdapter.getHealth(this.document);
    await CypherAdapter.setHealth(this.document, max);
  }

  /**
   * Create a new item of the given type and open its sheet for editing.
   * When `data-subtype` is present on the trigger (e.g. "primary",
   * "secondary", "defense" for attacks), the flag is set immediately.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onItemCreate(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    const type = target.dataset.type;
    if (!type || !(type in ITEM_GROUP_BY_TYPE)) return;
    const typeLabel = game.i18n.localize(`CNE.ItemTypes.${type}`);
    const [created] = await this.document.createEmbeddedDocuments("Item", [{
      name: game.i18n.format("CNE.Items.New", { type: typeLabel }),
      type
    }]);
    if (!created) return;
    const subtype = target.dataset.subtype;
    if (subtype && type === "attack") {
      await created.setFlag(MODULE_ID, "attackType", subtype);
    }
    created.sheet.render(true);
  }

  /**
   * Open an item's own sheet.
   * @this {CypherNpcEleganceSheet}
   */
  static #onItemEdit(event, target) {
    event.preventDefault();
    const item = this.#itemFromTarget(target);
    item?.sheet.render(true);
  }

  /**
   * Delete an item after confirmation (destructive action).
   * @this {CypherNpcEleganceSheet}
   */
  static async #onItemDelete(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    const item = this.#itemFromTarget(target);
    if (!item) return;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("CNE.Items.DeleteTitle") },
      content: `<p>${game.i18n.format("CNE.Items.DeleteConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`,
      modal: true,
      rejectClose: false
    });
    if (!confirmed) return;
    await item.delete();
  }

  /**
   * Post an item card to chat.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onItemChat(event, target) {
    event.preventDefault();
    const item = this.#itemFromTarget(target);
    if (!item) return;
    const description = await TextEditor.enrichHTML(CypherAdapter.getItemDescription(item), {
      secrets: item.isOwner,
      relativeTo: item
    });
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: this.document }),
      content: `<div class="cne-chat-card"><header class="cne-chat-card-header"><img src="${item.img}" alt="" width="32" height="32"><h3>${foundry.utils.escapeHTML(item.name)}</h3></header>${description}</div>`
    });
  }

  /**
   * Cycle an attack item's type between primary → secondary → defense → primary.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onToggleAttackType(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    const item = this.#itemFromTarget(target);
    if (!item) return;
    const current = item.getFlag(MODULE_ID, "attackType") || "primary";
    const next = current === "primary" ? "secondary" : current === "secondary" ? "defense" : "primary";
    await item.setFlag(MODULE_ID, "attackType", next);
  }

  /**
   * Delete a roleplay journal from the Roleplay box.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onJournalDelete(event, target) {
    event.preventDefault();
    if (!this.isEditable) return;
    const index = Number(target.closest("[data-journal-index]")?.dataset.journalIndex);
    const journals = foundry.utils.deepClone(this.document.flags?.[MODULE_ID]?.roleplayJournals ?? []);
    if (!Number.isInteger(index) || !journals[index]) return;
    journals.splice(index, 1);
    await this.document.setFlag(MODULE_ID, "roleplayJournals", journals);
  }

  /**
   * Copy the actor UUID to the clipboard.
   * @this {CypherNpcEleganceSheet}
   */
  static async #onCopyUuid(event, target) {
    event.preventDefault();
    try {
      await game.clipboard.copyPlainText(this.document.uuid);
      ui.notifications.info(game.i18n.localize("CNE.Info.UuidCopied"));
    } catch (err) {
      console.error(`[${MODULE_ID}] Failed to copy UUID`, err);
      ui.notifications.error(this.document.uuid);
    }
  }

  /**
   * Append an item to a dossier list flag (newline-joined string).
   * Reads the free-text add-input inside the same list container.
   */
  static async #onDossierListAdd(event, target) {
    event.preventDefault();
    const wrap = target.closest("[data-list-key]");
    const input = wrap?.querySelector(".cne-list-addinput");
    const text = input?.value.trim();
    if (!wrap || !text) return;
    const key = wrap.dataset.listKey;
    const ns = wrap.dataset.listNs === "monster" ? "monsterLists"
      : wrap.dataset.listNs === "work" ? "workLists"
      : "dossierLists";
    const current = (this.document.flags?.[MODULE_ID]?.[ns]?.[key] ?? "")
      .split("\n").map(s => s.trim()).filter(Boolean);
    current.push(text);
    input.value = "";
    await this.document.update({ [`flags.${MODULE_ID}.${ns}.${key}`]: current.join("\n") });
  }

  /** Remove one entry (by index) from a dossier or monster list flag. */
  static async #onDossierListRemove(event, target) {
    event.preventDefault();
    const wrap = target.closest("[data-list-key]");
    const key = wrap?.dataset.listKey;
    const ns = wrap?.dataset.listNs === "monster" ? "monsterLists"
      : wrap?.dataset.listNs === "work" ? "workLists"
      : "dossierLists";
    const index = Number(target.dataset.index);
    if (!key || !Number.isInteger(index)) return;
    const current = (this.document.flags?.[MODULE_ID]?.[ns]?.[key] ?? "")
      .split("\n").map(s => s.trim()).filter(Boolean);
    if (index < 0 || index >= current.length) return;
    current.splice(index, 1);
    await this.document.update({ [`flags.${MODULE_ID}.${ns}.${key}`]: current.join("\n") });
  }

  static async #onRandomFillWork(event, target) {
    event.preventDefault();
    // GM only — the fill writes managerNotes, which players must never touch.
    if (game.user?.isGM !== true) return;
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("CNE.Work.RandomFill") },
      content: `<p>${foundry.utils.escapeHTML(game.i18n.localize("CNE.Work.RandomConfirm"))}</p>`,
      modal: true,
      rejectClose: false,
      ok: { label: game.i18n.localize("CNE.Work.Yes"), icon: "fa-solid fa-dice" },
      cancel: { label: game.i18n.localize("CNE.Work.No"), icon: "fa-solid fa-xmark" }
    }).catch(() => false);
    if (!confirmed) return;
    await this.document.update(randomWorkData());
  }

  /** Append an entry to the Equipment-tab ASSETS list flag. */
  static async #onAssetAdd(event, target) {
    event.preventDefault();
    const wrap = target.closest(".cne-assets-section");
    const input = wrap?.querySelector(".cne-assets-input");
    const text = input?.value.trim();
    if (!text) return;
    const current = (this.document.flags?.[MODULE_ID]?.assets ?? "")
      .split("\n").map(s => s.trim()).filter(Boolean);
    current.push(text);
    input.value = "";
    await this.document.update({ [`flags.${MODULE_ID}.assets`]: current.join("\n") });
  }

  /** Remove one entry (by index) from the ASSETS list flag. */
  static async #onAssetRemove(event, target) {
    event.preventDefault();
    const index = Number(target.dataset.index);
    if (!Number.isInteger(index)) return;
    const current = (this.document.flags?.[MODULE_ID]?.assets ?? "")
      .split("\n").map(s => s.trim()).filter(Boolean);
    if (index < 0 || index >= current.length) return;
    current.splice(index, 1);
    await this.document.update({ [`flags.${MODULE_ID}.assets`]: current.join("\n") });
  }

  /**
   * Export the whole sheet — stats, persona dossier, monster stats,
   * tactics, notes and every embedded item — to a single .npc.json file.
   * @this {CypherNpcEleganceSheet}
   */
  static #onNpcExport(event, target) {
    event.preventDefault();
    const data = buildNpcExport(this.document);
    const slug = (this.document.name ?? "npc")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "npc";
    saveDataToFile(JSON.stringify(data, null, 2), "application/json", `${slug}.npc.json`);
    ui.notifications.info(game.i18n.format("CNE.Transfer.ExportDone", { name: this.document.name }));
  }

  /**
   * Resolve the item from a control inside a `[data-item-id]` row.
   * @param {HTMLElement} target
   * @returns {Item|undefined}
   */
  /**
   * DROP dialog for an equipment item — two choices:
   *  1. Transfer to Player → pick an active player, item moves to their character
   *  2. Transfer to Items   → item is cloned into the world Items sidebar
   * In both cases the original is removed from this NPC.
   */
  _showDropDialog(item) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:1100;display:flex;align-items:center;justify-content:center;';

    const dlg = document.createElement('div');
    dlg.style.cssText = 'background:linear-gradient(180deg,#1a1a2e,#16213e);border:1px solid #c9a227;border-radius:8px;min-width:260px;max-width:340px;box-shadow:0 8px 32px rgba(0,0,0,0.6);font-family:var(--font-primary,"Signika",sans-serif);overflow:hidden;';

    const esc = (s) => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; };

    dlg.innerHTML = `
      <div style="padding:10px 14px;background:linear-gradient(90deg,#0f3460,#1a1a2e);border-bottom:1px solid #c9a227;font-weight:600;color:#c9a227;font-size:13px;">
        <i class="fa-solid fa-hand-holding" style="margin-right:6px;"></i>Drop — ${esc(item.name)}
      </div>
      <div id="cneDropBody" style="padding:10px;display:flex;flex-direction:column;gap:8px;">
        <button type="button" id="cneDropPlayer" style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(15,52,96,0.3);border:1px solid #2a4a38;border-radius:6px;color:#e8e8e8;cursor:pointer;font-size:13px;font-family:inherit;text-align:left;transition:background 0.12s;">
          <i class="fa-solid fa-user" style="color:#4a9eff;width:18px;text-align:center;"></i>
          <span>Transfer to Player</span>
        </button>
        <button type="button" id="cneDropWorld" style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(15,52,96,0.3);border:1px solid #2a4a38;border-radius:6px;color:#e8e8e8;cursor:pointer;font-size:13px;font-family:inherit;text-align:left;transition:background 0.12s;">
          <i class="fa-solid fa-box-open" style="color:#c9a227;width:18px;text-align:center;"></i>
          <span>Transfer to Items</span>
        </button>
        <button type="button" id="cneDropCancel" style="padding:6px 14px;background:transparent;border:1px solid #2a2a4a;border-radius:6px;color:#8a8a8a;cursor:pointer;font-size:12px;font-family:inherit;">Cancel</button>
      </div>`;

    overlay.appendChild(dlg);
    document.body.appendChild(overlay);

    const close = () => overlay.remove();

    // Hover feedback
    for (const btn of [dlg.querySelector('#cneDropPlayer'), dlg.querySelector('#cneDropWorld')]) {
      btn.addEventListener('mouseenter', () => { btn.style.background = 'rgba(15,52,96,0.55)'; });
      btn.addEventListener('mouseleave', () => { btn.style.background = 'rgba(15,52,96,0.3)'; });
    }

    dlg.querySelector('#cneDropCancel').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    // ---- Transfer to world Items ----
    dlg.querySelector('#cneDropWorld').addEventListener('click', async () => {
      close();
      try {
        const itemData = item.toObject();
        delete itemData._id;
        delete itemData.folder;
        delete itemData.sort;
        delete itemData.ownership;
        const created = await Item.create(itemData);
        if (created) {
          await item.delete();
          ui.notifications.info(`<i class="fa-solid fa-box-open"></i> ${esc(item.name)} transferred to Items.`);
        }
      } catch (err) {
        console.error(`[${MODULE_ID}] Drop → Items failed:`, err);
        ui.notifications.error('Transfer to Items failed: ' + err.message);
      }
    });

    // ---- Transfer to Player ----
    dlg.querySelector('#cneDropPlayer').addEventListener('click', () => {
      // Active players with an assigned character
      const players = game.users.filter(u => u.active && !u.isGM && u.character);
      const body = dlg.querySelector('#cneDropBody');

      if (!players.length) {
        body.innerHTML = `
          <div style="padding:10px;color:#8a8a8a;font-size:12px;text-align:center;font-style:italic;">No active players with characters.</div>
          <button type="button" id="cneDropBack" style="padding:6px 14px;background:transparent;border:1px solid #2a2a4a;border-radius:6px;color:#8a8a8a;cursor:pointer;font-size:12px;font-family:inherit;">Back</button>`;
        body.querySelector('#cneDropBack').addEventListener('click', close);
        return;
      }

      const rowsHtml = players.map(u => {
        const charName = u.character?.name || '?';
        const charImg = u.character?.img || 'icons/svg/mystery-man.svg';
        return `
          <button type="button" class="cne-drop-player-row" data-userid="${u.id}"
                  style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:rgba(15,52,96,0.25);border:1px solid #2a4a38;border-radius:6px;color:#e8e8e8;cursor:pointer;font-size:12px;font-family:inherit;text-align:left;width:100%;transition:background 0.12s;">
            <img src="${esc(charImg)}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;border:1px solid #2a4a38;" alt="">
            <span style="flex:1;">
              <span style="display:block;font-weight:600;">${esc(charName)}</span>
              <span style="display:block;color:#8a8a8a;font-size:10px;">${esc(u.name)}</span>
            </span>
            <i class="fa-solid fa-arrow-right" style="color:#4a9eff;font-size:11px;"></i>
          </button>`;
      }).join('');

      body.innerHTML = `
        <div style="font-size:11px;color:#c9a227;font-weight:600;padding-bottom:2px;">Transfer to…</div>
        ${rowsHtml}
        <button type="button" id="cneDropBack" style="padding:4px 12px;background:transparent;border:1px solid #2a2a4a;border-radius:6px;color:#8a8a8a;cursor:pointer;font-size:11px;font-family:inherit;margin-top:4px;align-self:flex-start;"><i class="fa-solid fa-arrow-left"></i> Back</button>`;

      // Hover feedback on rows
      for (const row of body.querySelectorAll('.cne-drop-player-row')) {
        row.addEventListener('mouseenter', () => { row.style.background = 'rgba(15,52,96,0.5)'; });
        row.addEventListener('mouseleave', () => { row.style.background = 'rgba(15,52,96,0.25)'; });
        row.addEventListener('click', async () => {
          const userId = row.dataset.userid;
          const user = game.users.get(userId);
          const actor = user?.character;
          if (!actor) return;
          close();
          try {
            const itemData = item.toObject();
            delete itemData._id;
            await actor.createEmbeddedDocuments('Item', [itemData]);
            await item.delete();
            ui.notifications.info(`<i class="fa-solid fa-hand-holding"></i> ${esc(item.name)} → ${esc(actor.name)}.`);
          } catch (err) {
            console.error(`[${MODULE_ID}] Drop → Player failed:`, err);
            ui.notifications.error('Transfer failed: ' + err.message);
          }
        });
      }

      body.querySelector('#cneDropBack').addEventListener('click', () => {
        // Re-render the dialog by removing and re-showing
        overlay.remove();
        this._showDropDialog(item);
      });
    });
  }

  /**
   * Clicking a listed item row opens the item's own sheet — the "item card".
   * Clicks that land on the row's interactive children (control buttons,
   * defense checkbox, linked-ability icons) are ignored, and a native HTML5
   * drag suppresses the trailing click event, so drag & drop is unaffected.
   * @param {HTMLElement} root  A tab element containing `.cne-item` rows.
   */
  _bindItemCardOpen(root) {
    for (const row of root.querySelectorAll('.cne-item[data-item-id]')) {
      row.addEventListener('click', (ev) => {
        if (ev.target.closest('.cne-item-controls, .cne-defense-check, .cne-ability-icon')) return;
        ev.preventDefault();
        const item = this.document.items.get(row.dataset.itemId);
        item?.sheet.render(true);
      });
    }
  }

  static #itemFromTarget(target) {
    const id = target.closest("[data-item-id]")?.dataset.itemId;
    return id ? this.document.items.get(id) : undefined;
  }

  /* -------------------------------------------- */
  /*  Lifecycle cleanup                           */
  /* -------------------------------------------- */

  /** @override */
  async close(options = {}) {
    if (this._itemHookRegistered) {
      Hooks.off("updateItem", this._itemUpdateHook);
      Hooks.off("createItem", this._itemCreateHook);
      Hooks.off("deleteItem", this._itemDeleteHook);
      this._itemHookRegistered = false;
    }
    return super.close(options);
  }
}
