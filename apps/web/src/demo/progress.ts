import type { ProgressUpdate } from "./types";

const PHOTO_BASE = "https://coresg-normal.trae.ai/api/ide/v1/tool_text_to_image";

function photoUrl(prompt: string): string {
  return `${PHOTO_BASE}?prompt=${encodeURIComponent(prompt)}&image_size=landscape_4_3`;
}

const TOWER_FRAME = photoUrl(
  "construction site of a modern residential apartment tower, reinforced concrete frame with scaffolding, tower crane, workers in hi-vis vests, clear tropical sky, documentary photograph",
);
const ROAD_WORKS = photoUrl(
  "gated estate road and drainage works under construction, laterite sub-base, concrete kerbs, excavator in the background, tropical vegetation, documentary photograph",
);
const INTERIOR_FITOUT = photoUrl(
  "interior of a residential unit under construction, plastered concrete walls, electrical conduits, natural light through a window opening, documentary photograph",
);
const LOGISTICS_SHED = photoUrl(
  "steel-framed warehouse under construction, roof sheeting installation, scaffolding tower, industrial yard, overcast daylight, documentary photograph",
);

/**
 * Fictional site progress updates. Photos are generated illustrations used
 * only to demonstrate the presentation layout — no real site imagery or
 * customer data is included.
 */
export const demoProgressUpdates: ProgressUpdate[] = [
  {
    id: "pu_md_01",
    projectId: "prj_marine_drive",
    authorId: "tm_eze",
    date: "2026-12-16",
    title: "Level 7 slab preparation underway",
    summary:
      "Formwork for the level 7 slab is 80% complete across both towers. Reinforcement fixing starts on the east core this week. Concrete cube results from week 50 remain compliant with the design mix.",
    weather: "Clear, 31°C",
    workforceOnSite: 96,
    progressPercent: 38,
    sharedWithClient: true,
    photos: [
      { id: "ph_md_01", url: TOWER_FRAME, caption: "Tower A frame and crane, level 7 formwork" },
      { id: "ph_md_02", url: INTERIOR_FITOUT, caption: "Podium retail shell, first-fix conduits" },
    ],
  },
  {
    id: "pu_md_02",
    projectId: "prj_marine_drive",
    authorId: "tm_okonkwo",
    date: "2026-12-09",
    title: "MEP riser coordination escalated",
    summary:
      "The riser clash at the podium transfer level remains open with the consultant. A two-week recovery action is being prepared so vertical first fix is not pushed past the March milestone.",
    weather: "Light showers, 29°C",
    workforceOnSite: 88,
    progressPercent: 37,
    sharedWithClient: false,
    photos: [{ id: "ph_md_03", url: TOWER_FRAME, caption: "Podium transfer level, riser zone" }],
  },
  {
    id: "pu_md_03",
    projectId: "prj_marine_drive",
    authorId: "tm_eze",
    date: "2026-12-02",
    title: "Level 6 slab completed and struck",
    summary:
      "Level 6 was completed two days behind the revised programme and struck this week. No structural defects were recorded during the inspection.",
    weather: "Clear, 30°C",
    workforceOnSite: 102,
    progressPercent: 36,
    sharedWithClient: true,
    photos: [{ id: "ph_md_04", url: TOWER_FRAME, caption: "Completed level 6 slab" }],
  },
  {
    id: "pu_pg_01",
    projectId: "prj_palm_grove",
    authorId: "tm_danjuma",
    date: "2026-12-15",
    title: "Phase 2 roofing progressing on blocks C and D",
    summary:
      "Roof carpentry is complete on block C and half of block D. Blockwork on blocks E and F continues with an additional gang mobilised to recover five days of lost time.",
    weather: "Harmattan haze, 28°C",
    workforceOnSite: 74,
    progressPercent: 64,
    sharedWithClient: true,
    photos: [
      { id: "ph_pg_01", url: ROAD_WORKS, caption: "Estate road network serving phase 2" },
      { id: "ph_pg_02", url: INTERIOR_FITOUT, caption: "Phase 2 unit internals, blocks C and D" },
    ],
  },
  {
    id: "pu_pg_02",
    projectId: "prj_palm_grove",
    authorId: "tm_danjuma",
    date: "2026-12-08",
    title: "Substation transformer delivery still pending",
    summary:
      "The 500 kVA transformer lead time has extended by eighteen days. Procurement is evaluating an alternative supplier to protect the estate utilities milestone.",
    weather: "Clear, 32°C",
    workforceOnSite: 68,
    progressPercent: 63,
    sharedWithClient: false,
    photos: [],
  },
  {
    id: "pu_hv_01",
    projectId: "prj_harbour_view",
    authorId: "tm_danjuma",
    date: "2026-12-14",
    title: "Recovery plan issued for core and superstructure",
    summary:
      "Core jump form has reached level 15. A recovery plan combining a second concrete pump and extended shift patterns has been issued to the trade contractor.",
    weather: "Humid, 33°C",
    workforceOnSite: 132,
    progressPercent: 51,
    sharedWithClient: true,
    photos: [{ id: "ph_hv_01", url: TOWER_FRAME, caption: "Level 15 core jump form" }],
  },
  {
    id: "pu_hv_02",
    projectId: "prj_harbour_view",
    authorId: "tm_okonkwo",
    date: "2026-12-07",
    title: "Curtain wall batch 2 held at port",
    summary:
      "Import documentation for the second curtain wall batch is still held. This is the critical delay on the project and is being escalated through the freight agent.",
    weather: "Cloudy, 30°C",
    workforceOnSite: 121,
    progressPercent: 50,
    sharedWithClient: false,
    photos: [],
  },
  {
    id: "pu_sl_01",
    projectId: "prj_sunridge_logistics",
    authorId: "tm_danjuma",
    date: "2026-12-13",
    title: "Cladding underway on units 6 to 10",
    summary:
      "Steel frames for units 1 to 5 are complete and signed off. Cladding and roof sheeting have started on units 6 to 10, tracking two days ahead of programme.",
    weather: "Clear, 32°C",
    workforceOnSite: 64,
    progressPercent: 45,
    sharedWithClient: true,
    photos: [
      { id: "ph_sl_01", url: LOGISTICS_SHED, caption: "Units 6–10 cladding and roof sheeting" },
    ],
  },
  {
    id: "pu_ch_01",
    projectId: "prj_cedar_heights",
    authorId: "tm_bello",
    date: "2026-12-12",
    title: "Terraces 1 to 8 ground floor slab completed",
    summary:
      "The ground floor slab for terraces 1 to 8 was completed and cured. Excavation for terraces 9 to 16 has begun, with drainage trenching following on.",
    weather: "Dry, 34°C",
    workforceOnSite: 48,
    progressPercent: 22,
    sharedWithClient: true,
    photos: [
      { id: "ph_ch_01", url: INTERIOR_FITOUT, caption: "Terrace ground floor slab, terraces 1–8" },
    ],
  },
];
