import { CATEGORY_LABELS } from "./event-data";

/** The categories in Filters and in "Create an event", in the order they are shown. */
export const CATEGORIES = Object.entries(CATEGORY_LABELS).map(([id, label]) => ({ id, label }));

/** Pilot neighbourhoods (CLAUDE.md). Used by Explore, the host profile and the organizer form. */
export const NEIGHBOURHOODS = [
  "Malasaña",
  "Lavapiés",
  "La Latina",
  "Chueca",
  "Retiro",
  "Chamberí",
  "Centro",
];
