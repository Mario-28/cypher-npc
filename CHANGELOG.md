# Changelog

## 1.2.80

- **Click a listed item to open its item card.** On both the COMBAT and EQUIPMENT tabs, left-clicking anywhere on an item row (name, image, details) now opens the item's own sheet. Clicks on the row's control buttons, the active-defense checkbox, and linked-ability icons are left alone, and drag & drop is unaffected (a native drag suppresses the trailing click). Rows show a pointer cursor and the item name turns gold on hover as a visual cue. Right-click on combat rows still works too.
## 1.2.78

- **New standalone tool: `assets/npc-creator.html`** — a single-file, offline, fillable CYPHER NPC creator, generated from the actual `dossier.mjs` / `monster.mjs` field definitions via `tools/gen_npc_html.mjs` (the form can never drift from the sheet).
  - Aspect tabs: **Main** (identity, statistics, roleplay cues, portrait settings), **Persona** (all 8 dossier pages as colour-coded sub-navigation), **Equipment** (item rows: type / name / image / attack slot / level / damage / range / armor), **Monster** (all 7 monster pages + attack profiles JSON), **Export**.
  - Dossier dials render as click-to-set dot pips (click again to clear); editable lists add on Enter; everything autosaves to localStorage.
  - **Export .npc.json** emits exactly the v1.2.76+ import format (verified by automated round-trip through `applyNpcImport`); empty fields are omitted, unnamed items dropped. Also: live JSON preview, copy-to-clipboard, and creator-state save/load/reset.

## 1.2.77

- **Import template shipped in the module: `assets/npc-import-template.json`.** A self-documenting skeleton for the .npc.json format — every writable field is present with an empty, import-safe value, and all instructions live inside the file:
  - `_readme` — ground rules (empty = skipped, items are additive, `_` blocks are ignored by the importer).
  - `_choices` — every enum the sheet accepts (npcType, movement, size, portrait fit/orientation/align, item types, attackType).
  - `_fieldGuide` — per-key hints for all 144 scalar and 20 list dossier/monster fields, generated from the actual field definitions in `dossier.mjs` / `monster.mjs` (via `tools/gen_npc_template.mjs`), so the guide cannot drift from the sheet.
  - `_example` — one fully worked NPC showing every section in shape.
  - The untouched template imports as a verified no-op (0 fields, 0 items).
- **Import: `portrait` flag now merges per key** (like the dossier/monster namespaces) instead of wholesale replace — a partial file no longer resets portrait settings not mentioned in it.

## 1.2.76

- **Full-sheet JSON import/export (Settings tab → Import / Export panel).**
  - **Export** writes everything the sheet displays to a single `.npc.json` file: name, portrait, NPC type, level, health, damage, armor, initiative bonus, notes, every persona-dossier and monster-stats field and list, tactics, behaviour, quick notes, assets, portrait settings, and all embedded items (attacks keep their primary/secondary/defense slot and Cypher Cool Items data; armor, ammo, equipment, cyphers, artifacts, oddities, materials and defense abilities come along).
  - **Import** fills it all back. Empty or missing values in the file are **skipped**, so a partial export never wipes data already on the sheet. Lists accept arrays or newline-joined strings.
  - Items are created additively on import (existing items are never deleted), and unknown item types are ignored. Roleplay journals and the active-defense selection are excluded — they reference world-local documents that would not survive the trip.
  - New file `scripts/importer.mjs` holds the format (marked `"app": "cypher-npc-elegance", "format": 1`) and both directions; the panel follows the existing dossier-import interaction pattern.

## 1.2.75

- **PERSONA tab — every text field auto-grows to its content.** Single-line text inputs in the NPC dossier grid, the MONSTER STATS pages, and the monster dashboard (tags / role / size / faction) are now auto-growing textareas — a filled line stays a line; longer content grows the box instead of clipping. Legacy quick notes join the auto-grow pass too.
- **PERSONA tab — vertical sliders removed.** The tab scrollbar is hidden on all dossier pages while the sheet still scrolls by wheel; auto-grown textareas never show one (overflow hidden, resize handle removed).
- Auto-grow now also fires when switching primary tabs, so fields on a tab that wasn't active at render time are sized on first view.

## 1.2.74

- **Reverts the 1.2.73 UI changes** — ROLEPLAY digest is back to its original box sizes with no scroll cap, and the PERSONA tab scrollbar is shown again.
- **MAIN tab portrait now holds the height of the window.** The main grid is locked to the tab's visible area and the portrait fills it, so a long roleplay column scrolls past the frame instead of stretching it. (Replaces both the old content-stretch and 1.2.73's natural-aspect experiments.)

## 1.2.73

- **MAIN tab — ROLEPLAY digest is compact and scrollable.** Cue boxes are tighter (smaller padding, label/value type sizes, narrower label column, tighter list gap). The list is capped at 210px — longer digests scroll with the sheet's thin blue scrollbar instead of stretching the sheet.
- **MAIN tab — portrait no longer stretches.** The frame now keeps the portrait image's natural aspect ratio (set from the loaded image, square fallback) and sits at the top of the row instead of being pulled to the main column's full height.
- **PERSONA tab — vertical slider hidden on all dossier pages.** The tab still scrolls as one continuous sheet, but the scrollbar itself is no longer drawn.

## 1.2.66

- **COMBAT tab polish.** The right-column Behaviour box lost its ribbon label — it now reads as one Tactics notes area (two stacked boxes). Both textareas in the right column are centered at 90% width.

## 1.2.65

- **COMBAT tab reworked into a two-column layout.**
  - Vitals: one compact row — Damage | Armor | Initiative Bonus | **Health** (smaller, right-aligned, keeps the −/+ steppers and reset). Initiative still binds `system.settings.general.initiativeBonus`, the same field the core cyphersystem sheet uses, so edits sync both ways.
  - **Primary** and **Secondary** attacks now sit side by side in two columns (primary left, secondary right).
  - Lower grid: left column = **Special attacks + Defenses**; right column = **Tactics** + new **Behaviour** notes field (`flags.cypher-npc-elegance.behaviour`) for how the NPC acts in a fight.
  - Columns collapse to a single stack on narrow windows. All drop zones, ability tooltips, and defense checkboxes unchanged.

## 1.2.64

- **MAIN tab is now type-aware.** For **Monster** type nothing changes — vitals + attacks glance strip stays.
- For **Normal** type: vitals and attacks are hidden, replaced by a **ROLEPLAY** panel — a summary of the crucial cues from the Persona dossier: First impression, dominant Traits, behaviour with strangers / once familiar, Motives, Friendship, Attraction. Empty values are skipped; an all-empty dossier shows a hint pointing at the Personality pages. Read-only digest — editing still happens in the dossier.

## 1.2.63

- **MAIN tab reworked into an at-a-glance view.** Kept: portrait, name, and the System box (level / movement / size).
- Replaced Basic Info and the roleplay journal grid with the info a GM actually needs mid-session, mirrored from the other tabs:
  - **Vitals** (from COMBAT): health pool with the −/+ steppers and reset, damage track, armor — same bindings and actions as the combat tab.
  - **Attacks** (from COMBAT): a compact chip list of every primary + secondary + special attack — icon, name, level, damage. Click a chip to post the attack card to chat. Empty state points to the COMBAT tab.
- The old basic-info fields were redundant with the persona dossier (gender, age, height, weight, build, skin, hair, eyes all live there now); their flag data is untouched.
- Roleplay journal drop-zone removed from MAIN; the stored journal links are preserved in the actor flag.

## 1.2.62

- Persona tab dossier: the tab strip (Portrait, Personality, …) is now sticky at the top while scrolling a page — the toolbar keeps its slate surface and casts a shadow over the content passing beneath.
- Import button moved to the front of the toolbar, label removed — small 24px icon-only button now (title tooltip on hover).

## 1.2.61

- Persona tab: removed the Description and Demeanor panels (the dossier covers both — appearance fields and personality traits). Their orphaned context prep (`enrichedDescription`, `demeanorChoices`) removed too.

## 1.2.60

- **Fix: sheet rendered blank after v1.2.59.** The dossier context prep returned `{tabs, pages}` and was merged with `Object.assign(context, …)`, which overwrote the sheet's own `context.tabs` navigation with the dossier tab array — the rail showed empty pills and no tab body ever rendered. The dossier data is now assigned to `context.dossierTabs` / `context.dossierPages` explicitly. All 8 templates verified against a real Handlebars compile + mock render.

## 1.2.59

- **Persona tab reskinned to match the Steelbound dossier.** The dossier is now a tab strip (numbered pill tabs, one accent colour per page) over a single page card — the same navigation pattern as the template's on-screen tabs. Each page card carries the template's page-head (numbered badge, serif title, muted summary), a 3px accent top line, and `◆` group headings with fading rules (Appearance / Fashion & Body Image, Traits / Motives / Attraction, Good / Bad standing, History / Secrets / Reveal, At a Glance / Behaviour / Intrusions, …).
- **Fields look like the template's.** Dark field boxes with a 3px accent left border and focus-within glow, uppercase accent labels with the under-rule, hint text, dark inputs (`#0d1a22` on `#8ca5a27d`).
- **Editable lists are real lists now.** Numbered accent entries as chips with a ✕ remove button, and a dashed "+ Add" button with a text input — instead of a plain textarea. Enter in the input adds the entry. Same newline-joined flag storage, so imports and existing data still work.
- **Attribute dials render as template attr-rows:** label — `[ n ]` — bounds description.
- Import button moved into a toolbar beside the tab strip, styled like the template's action buttons.

## 1.2.58

- **NPC Dossier layout in the PERSONA tab.** The persona tab now hosts an eight-section accordion dossier mirroring the "Steelbound NPC Dossier V2" single-file template: Portrait & Appearance, Personality, Life & Habits, Bonds (GM only), Roleplay Brief, Background (GM only), Mechanics, and eight 1–10 Attribute Dials (ego, materialism, conversation, secrets, aggression, morality, romance, bedding). Field values live under `flags.cypher-npc-elegance.dossier.*` (scalars) and `flags.cypher-npc-elegance.dossierLists.*` (newline-separated lists); accordion open-state persists across submitOnChange re-renders.
- **Dossier import.** "Import NPC Dossier (.html)" button at the top of the persona tab parses a filled Steelbound dossier HTML file (DOMParser over its `data-save` fields and editable lists) and fills every section at once. Name, role, level, health, damage, and movement additionally sync to native actor fields. Empty values are skipped so a half-filled template never wipes existing data.
- Legacy personality / mannerisms / secrets fields moved into a collapsed "Quick notes" section at the bottom — existing data is untouched.

## 1.2.56

- **Combat bar is now combat-only.** Selecting a token outside an active encounter shows nothing; the bar appears when combat starts (for the currently selected token) and is removed the moment combat ends.
- SPECIAL button is icon-only (⚡ bolt), no text label.

## 1.2.55

- **SPECIAL button on the token HUD combat bar.** Sits immediately right of ATTACK, amber ⚡ styling, only rendered when the NPC has at least one CCI "Special Attack" type item. Clicking opens a dropdown of just the special attacks (same row layout as the attack dropdown — cooling ones greyed out with the remaining-turns pill).
- **All-on-cooldown lockout.** If every special attack is recharging, the SPECIAL button is greyed out and unclickable; it re-enables automatically when a cooldown expires (the bar refreshes on combat/item updates).

## 1.2.54

- **Special Attacks space on the Combat tab.** Attack items whose Cypher Cool Items type is "Special Attack" are grouped into their own amber ⚡ SPECIAL ATTACKS section (between Secondary Attacks and Defenses). The section only appears when populated. Dragging an attack into the section marks it as CCI Special Attack; dragging it back to Primary/Secondary clears the special type.
- Token HUD attack dropdown: the SPECIAL ATTACKS group now keys off the CCI item type (`flags.cypher-cool-items.data.attackType === "special"`) instead of the cooldown flag — same rule as the sheet.
- ATTACK stat in the HUD bar no longer counts special attacks as primary.

## 1.2.53

- **SPECIAL ATTACKS group in the attack dropdown.** Attacks with cooldown enabled (Cypher Cool Items flag) are pulled out of Primary/Secondary into their own amber "⏳ SPECIAL ATTACKS" section under Secondary — the section only appears when such attacks exist.
- Cooldown block now also guards the single-attack fast path (an NPC whose only attack is recharging warns instead of rolling).

## 1.2.52

- **Attack cooldown integration (Cypher Cool Items).** Attacks on cooldown show an amber ⏳ N pill in the token HUD attack dropdown, the row is dimmed/italic, and clicking warns instead of rolling. After an attack resolves, the HUD fires the new `cciAttackUsed` hook so CCI can start the recharge countdown.

## 1.2.51

- **Token Action Bar — END TURN button.** When the selected NPC is part of the active combat encounter, an **END TURN** button appears at the right end of the action bar (after DEFENSE, separated by a thin divider).
  - Clicking it advances the encounter to the next combatant (`combat.nextTurn()`).
  - GM only — non-GMs clicking it get a notification.
  - The button only renders while the NPC is an active combatant, so the bar stays clean outside combat.
  - Pulsing gold ring while it IS this NPC's turn; dimmed while waiting. The bar rebuilds automatically on combat start, turn advance, and combat end.
  - Styled violet-slate to sit apart from the red/gold/green combat buttons.

## 1.2.5

- **Renamed module to CYPHER NPC.** All user-facing names, labels, settings, and descriptions now display "CYPHER NPC" instead of "Cypher NPC Sheet". The module ID (`cypher-npc-elegance`) and folder name remain unchanged for compatibility.

## 1.2.4

- **Fixed Token Action Bar positioning.** Bar now sits correctly above the selected NPC token using proper world-to-screen coordinate conversion.

## 1.2.3

- **Fixed Token Action Bar trigger.** Switched from `renderTokenHUD` (hover) to `controlToken` hook (selection). Bar now appears when you click to select an NPC token, not on hover.

- **Token Action Bar — quick combat HUD under NPC tokens.**
  - When an NPC token is selected on the canvas, a compact action bar appears underneath the token.
  - Three buttons: **TARGET** (toggle targeting), **ATTACK** (roll attack), **DEFENSE** (roll defense).
  - **TARGET**: toggles the token as a target (same as core T key), with visual pulse feedback.
  - **ATTACK**: if the NPC has one attack, rolls it directly. If multiple attacks, shows a picker dialog.
  - **DEFENSE**: attempts the Cypher System's native defense roll; falls back to posting armor rating to chat.
  - Bar auto-positions beneath the token and follows canvas pan/zoom.
  - Styled to match the module's dark gold-and-blue theme — each button has its own color accent (red for Target, gold for Attack, green for Defense).
  - Only appears for NPC tokens; other token types are unaffected.

## 1.1.12

- **Combat tab: full drag-and-drop overhaul.**
  - Removed the toggle-type icon button from all attack/defense rows — cleaner UI.
  - **Drag and drop between sections:** drag any attack from Primary → Secondary → Defense (or any direction). Items automatically update their category via the `attackType` flag.
  - **Drag and drop INTO sections:** dropping an attack item from compendiums or other actors onto any of the three boxes tags it with the correct category automatically.
  - Added visual feedback: sections highlight with a dashed red border when dragging over them.
  - Items are now `draggable="true"` in the Combat tab.

## 1.1.11

- **Fixed traits crash on sheet open.** Some older NPC data (or external migrations) stored `traits` as an object or string rather than an array, causing `(flags.traits ?? []).map is not a function`. Added defensive `Array.isArray` check — traits now safely fall back to an empty array when corrupted.

## 1.1.10

- **Combat tab expanded: Primary Attacks, Secondary Attacks, and Defenses.**
  - Attacks are now split into three categories based on the `flags.cypher-npc-elegance.attackType` flag:
    - **Primary Attacks** — default for all existing attacks.
    - **Secondary Attacks** — for backup/ranged/alternate attacks.
    - **Defenses** — for shields, reactive abilities, and special defenses.
  - Each section has its own create button; newly created items are tagged with the correct type automatically.
  - A **toggle button** (circular icon) on each row cycles the item's type: primary → secondary → defense → primary. Icons update instantly.
  - Right-click on any row still opens the item sheet.
- **Fixed attack item deletion (defensive fallback).** Added explicit `click` event listeners on delete buttons inside the Combat tab as a fallback to Foundry's core action delegation. Some users reported delete not working on dynamically rendered tabs; this ensures it always fires.

## 1.1.9

- **Combat tab attack UX refresh.**
  - Removed "Post to chat" and "Edit" buttons from attack items in the Combat tab — the row is now cleaner.
  - Right-click on any attack item opens the item sheet directly (no more hunting for the tiny edit icon).
  - The delete button remains for users with edit permission.

## 1.1.8

- **Merged Action and Combat tabs.** The former Action tab (attacks list + tactics notes) has been merged into the Combat tab. The Combat tab now displays: Vitals (health, damage, armor, initiative) → Attacks list → Tactics & behavior. This reduces tab clutter and keeps all combat-relevant data in one place.
- **Removed Action tab from navigation rail.** Six tabs remain: Main, Persona, Combat, Equipment, Info, Settings.
- **Defensive tab restoration.** `_onRender()` now validates that a saved active tab still exists in the sheet's tab configuration before attempting to restore it. Prevents blank sheets if a previously-opened tab is removed in a module update.
- **Cleaned up CSS.** Removed unused Action tab design token (`--cne-c-action`) and rail color rule (`.cne-rail-action`).

## 1.1.7

- **Fixed settings tab reset on change.** When `submitOnChange: true` triggers a re-render (e.g. toggling a checkbox in Settings), Foundry resets the active tab back to the `initial` tab ("main"). Added per-group tab-state tracking (`this._activeTabs`) in `changeTab()`; `_onRender()` now restores the saved active tab after every re-render so the user stays on their current tab.

## 1.1.6

- **Fixed tab switching (CRITICAL).** Foundry v14's `TabsController` throws "No matching tab element found" because the tab-content sections are rendered as siblings of the navigation rail, not inside a shared container the controller can locate. Added `changeTab()` override that bypasses the controller and toggles `.active` classes directly on buttons and tab sections. This restores full tab navigation across all seven tabs.

## 1.1.5

- **Fixed health clamping on direct input (CRITICAL).** The health value input field in the Combat tab allowed typing values above max or below 0, bypassing the adapter's clamping. Added `_updateObject` override to intercept form submissions and clamp `system.pools.health.value` to `[0, max]`.
- **Fixed max health reduction edge case.** When max health is reduced below the current value, current health is now automatically clamped to the new max.
- **Fixed item sorting crash.** Added defensive fallback `(a.name || "")` in `_prepareItemGroups` sort to prevent `localeCompare` errors on items with missing names.
- **Fixed tab label double-localization.** Removed redundant `{{localize}}` helpers from `rail.hbs` — `_prepareTabs()` already localizes tab labels; applying `localize` again was unnecessary.

## 1.1.4

- **Fixed tab switching (definitive).** The root cause was the `container: { id: "cne-tab-body" }` shared-container config on the tab parts: in Foundry v14 a shared container does not retain every part's element, so only the last tab (Settings) survived in the DOM and core's tab handler had nothing to activate.
  - Removed the `container` config from all tab parts — each tab now renders as a direct child of `.window-content`, concatenated in order (the documented v13/v14 pattern).
  - Removed the manual `renderTemplate()` workarounds in `_onRender` and the `changeTab` override — tab switching is once again handled entirely by core's built-in tab action, which toggles the `.active` class; visibility is pure CSS.
  - Removed the silent try/catch wrappers and the stored `_sheetContext` snapshot (stale-data risk).
  - Updated the stylesheet: tab layout/scroll rules now target `.window-content > .tab` instead of the removed `.cne-tab-body` container.

## 1.1.3

- **Fixed Settings tab and ALL tab switching** (take 3) — previous fix (`_renderPart`) still replaced container contents, causing the same error. Switched to direct `renderTemplate()` + `appendChild()` approach:
  - `_onRender` now renders **all 7 tabs** into `#cne-tab-body` on initial open, so every tab's content exists in the DOM from the start.
  - `changeTab` override uses `renderTemplate()` to compile the tab template directly, then appends the resulting element to the container (instead of calling `_renderPart` which overwrites).
  - Both methods use `document.createElement('div')` as a parsing wrapper to turn HTML string into DOM elements before appending.

## 1.1.2

- **Fixed Settings tab and all tab switching** — the root cause was that all 7 tab parts shared the same DOM container (`#cne-tab-body`). During initial render, only the last part (Settings) survived in the DOM. When clicking any tab, Foundry's `TabsController` threw "No matching tab element found" because the clicked tab's content wasn't in the DOM.
  - Added `changeTab()` override that renders tab content **on demand** when switching tabs.
  - Stored sheet context in `_sheetContext` during `_prepareContext()` so on-demand rendering has access to the full context.
  - Kept the `_onRender` active-tab re-render for initial open.

## 1.1.1

- **Renamed** module display name from "Cypher NPC Sheet — Dark Elegance" to **"Cypher NPC Sheet"** across all user-facing strings (module title, sheet label, settings, README, and localization).
- **Fixed Settings tab button** — the sheet now correctly re-renders the active tab on open, preventing the shared container from showing the wrong tab content. Also hardened `actor.limited` checks so owners always see all tabs.

## 1.1.0

- Settings tab: new **Type** section — choose the NPC type (Normal or Monster). Monster re-themes the entire sheet in red, black and silver (per-NPC flag).
- Settings tab: new **Portrait** section — change the main portrait image, image fit (cover/contain/fill), image orientation (normal/mirrored/flipped), image align (center/top/bottom/left/right) and image space width in percent (20–60, default 35).
- All sheet colors now flow from CSS custom-property tokens, so the Monster theme restyles every panel, ribbon, input and button consistently.

## 1.0.0

Initial release.

- New ApplicationV2 NPC sheet for the Cypher System with a dark gold-and-blue theme.
- Seven color-coded tabs on a left rail: Main, Persona, Action, Combat, Equipment, Info, Settings (cog icon).
- Main tab: 35% cover portrait with ornate frame and image picker, system box (level, movement, size), basic info fields, roleplay trait list with roleplay advice.
- Persona tab: rich-text description, demeanor, personality, mannerisms, secrets.
- Action tab: attack item list with drag & drop, create/edit/delete (with confirmation) and post-to-chat; tactics notes.
- Combat tab: health with quick-adjust buttons and reset, damage, armor, initiative bonus.
- Equipment tab: item sections (equipment always; armor, ammunition, cyphers, artifacts, oddities, materials via native toggles) with drag & drop.
- Info tab: GM stat block (rich text) and document UUID with copy button.
- Settings tab: initiative bonus, hide-archived toggle, equipment-section toggles with custom labels.
- World setting to control whether this sheet is the default NPC sheet.
- Accessible focus states, tooltips, reduced-motion support, narrow-window responsive layout.
