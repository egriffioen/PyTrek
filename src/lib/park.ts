/**
 * The park map students land on after signing in: one region of Pythonia
 * National Park per expedition, in the order CS 111 teaches them. Only
 * expeditions that exist in content/ open; the rest are placeholders until
 * they're built (names are working titles).
 */
export type ParkRegion = {
  /** An expedition id in content/ (opens when that expedition exists). */
  expeditionId: string;
  /** Short topic name, like the notebook's expedition tab. */
  topic: string;
  /** The region of the park on the map. */
  place: "meadow" | "forest" | "lake" | "canyon" | "mountain";
};

export const PARK: ParkRegion[] = [
  { expeditionId: "basics", topic: "Python Basics", place: "meadow" },
  { expeditionId: "loops", topic: "Decisions and Loops", place: "forest" },
  { expeditionId: "collections", topic: "Lists and Dictionaries", place: "lake" },
  { expeditionId: "files", topic: "Files and Images", place: "canyon" },
  { expeditionId: "web", topic: "Web Crawling", place: "mountain" },
];
