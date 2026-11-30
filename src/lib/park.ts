/**
 * The park map students land on after signing in: one region of Pythonia
 * National Park per expedition, in the order CS 111 teaches them
 * (docs/expedition-plan.md). Only expeditions that exist in content/ open; the
 * rest are placeholders until they're built (names are working titles).
 */
export type ParkPlace = "meadow" | "forest" | "cliffs" | "tidepools" | "arches" | "mesa" | "river" | "caves" | "mountain";

export type ParkRegion = {
  /** An expedition id in content/ (opens when that expedition exists). */
  expeditionId: string;
  /** Short topic name, like the notebook's expedition tab. */
  topic: string;
  /** The region's name on the map. */
  placeName: string;
  place: ParkPlace;
};

export const PARK: ParkRegion[] = [
  { expeditionId: "basics", topic: "Python Basics", placeName: "Trailhead Meadow", place: "meadow" },
  { expeditionId: "loops", topic: "Decisions and Loops", placeName: "Whispering Forest", place: "forest" },
  { expeditionId: "functions", topic: "Functions and Testing", placeName: "The Cliffs", place: "cliffs" },
  { expeditionId: "collections", topic: "Lists, Dictionaries, and Files", placeName: "Tide Pools", place: "tidepools" },
  { expeditionId: "images", topic: "Images", placeName: "Painted Arches", place: "arches" },
  { expeditionId: "objects", topic: "Objects and Classes", placeName: "Mesa Dunes", place: "mesa" },
  { expeditionId: "functional", topic: "Functions as Values", placeName: "River Rapids", place: "river" },
  { expeditionId: "recursion", topic: "Recursion and Data Structures", placeName: "Echo Caverns", place: "caves" },
  { expeditionId: "web", topic: "Web Crawling", placeName: "The Mountain", place: "mountain" },
];
