export type CharacterMood = "idle" | "walking" | "active" | "goal" | "inactive";
export type ImageMood = Exclude<CharacterMood, "inactive">;

export interface Character {
  id: string;
  name: string;
  accent: string;
  images: Record<ImageMood, string>;
  dialogues: {
    start: string;
    walking: string;
    active: string;
    goal: string;
    inactive: string;
  };
}

export interface DailyRecord {
  date: string;
  steps: number;
  distanceKm: number;
  activeSeconds: number;
  goalReached: boolean;
}
