// The list of modules a user can turn on or off. Ported from morning_dose/src/modules.ts.
// To add a new module: add an entry here. The preferences page picks it up automatically.

export type ModuleInfo = {
  id: string; // unique key, also what we save
  name: string; // shown to the user
  description: string;
  icon: string; // an emoji keeps things simple for now
};

export const MODULES: ModuleInfo[] = [
  { id: "notes", name: "Notes", description: "Your notes and daily reminders", icon: "📝" },
  { id: "news", name: "News", description: "Top headlines from your sources", icon: "📰" },
  { id: "weather", name: "Weather", description: "Today's forecast", icon: "🌤️" },
  { id: "activity", name: "Daily Activity", description: "Yesterday's screen time and steps vs. your goals", icon: "👟" },
  { id: "sports", name: "Sports", description: "Scores from last night", icon: "🏀" },
  { id: "stocks", name: "Stocks", description: "How the market is moving", icon: "📈" },
  { id: "calendar", name: "Calendar", description: "What's on your schedule", icon: "📅" },
  { id: "wordofday", name: "Word of the Day", description: "A new word from Merriam-Webster", icon: "📖" },
];

// ---- Saving & loading ----
// Which modules are on is saved under this key as a JSON list of ids.
// Reading and writing it happens in src/preferences.ts (AsyncStorage).
// Later this could be swapped for a call to the backend without changing the screens.

export const ENABLED_MODULES_KEY = "morningDose.enabledModules";

// first visit: everything on
export function parseEnabledModules(saved: string | null): string[] {
  if (saved === null) {
    return MODULES.map((m) => m.id);
  }
  return JSON.parse(saved) as string[];
}
