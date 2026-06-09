import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultCharacters } from "../lib/avatar";
import { localDateKey } from "../lib/date";
import type { Character, DailyRecord } from "../types";

interface WalkState {
  currentDate: string;
  steps: number;
  totalSteps: number;
  strideCm: number;
  goal: number;
  weightKg: number;
  activeSeconds: number;
  isTracking: boolean;
  lastMovementAt: number | null;
  lastStepAt: number | null;
  currentSpeed: number;
  characters: Character[];
  selectedCharacterId: string;
  records: Record<string, DailyRecord>;
  ensureToday: () => void;
  recordSteps: (amount?: number) => void;
  tick: () => void;
  start: () => void;
  pause: () => void;
  resetToday: () => void;
  setStride: (value: number) => void;
  setGoal: (value: number) => void;
  selectCharacter: (id: string) => void;
  upsertCharacter: (character: Character) => void;
  deleteCharacter: (id: string) => void;
}

function recordFor(date: string, steps: number, strideCm: number, activeSeconds: number, goal: number): DailyRecord {
  return {
    date,
    steps,
    distanceKm: (steps * strideCm) / 100000,
    activeSeconds,
    goalReached: steps >= goal,
  };
}

export const useWalkStore = create<WalkState>()(
  persist(
    (set, get) => ({
      currentDate: localDateKey(),
      steps: 0,
      totalSteps: 0,
      strideCm: 70,
      goal: 8000,
      weightKg: 60,
      activeSeconds: 0,
      isTracking: false,
      lastMovementAt: null,
      lastStepAt: null,
      currentSpeed: 0,
      characters: defaultCharacters,
      selectedCharacterId: defaultCharacters[0].id,
      records: {},
      ensureToday: () => {
        const today = localDateKey();
        const state = get();
        if (state.currentDate !== today) {
          const saved = state.records[today];
          set({
            currentDate: today,
            steps: saved?.steps ?? 0,
            activeSeconds: saved?.activeSeconds ?? 0,
            isTracking: false,
            lastMovementAt: null,
            currentSpeed: 0,
          });
        }
      },
      recordSteps: (amount = 1) => {
        const state = get();
        const now = Date.now();
        const nextSteps = state.steps + amount;
        const secondsSinceLast = state.lastStepAt ? (now - state.lastStepAt) / 1000 : 0;
        const measuredSpeed =
          amount === 1 && secondsSinceLast > 0.25 && secondsSinceLast < 3
            ? Math.min(9.9, (state.strideCm / 100 / secondsSinceLast) * 3.6)
            : state.isTracking
              ? 4.8
              : 0;
        const record = recordFor(state.currentDate, nextSteps, state.strideCm, state.activeSeconds, state.goal);
        set({
          steps: nextSteps,
          totalSteps: state.totalSteps + amount,
          lastMovementAt: now,
          lastStepAt: now,
          currentSpeed: measuredSpeed,
          records: { ...state.records, [state.currentDate]: record },
        });
      },
      tick: () => {
        const state = get();
        if (!state.isTracking) return;
        const activeSeconds = state.activeSeconds + 1;
        const isRecentlyMoving = state.lastMovementAt && Date.now() - state.lastMovementAt < 6000;
        set({
          activeSeconds,
          currentSpeed: isRecentlyMoving ? state.currentSpeed : 0,
          records: {
            ...state.records,
            [state.currentDate]: recordFor(state.currentDate, state.steps, state.strideCm, activeSeconds, state.goal),
          },
        });
      },
      start: () => set({ isTracking: true }),
      pause: () => set({ isTracking: false, currentSpeed: 0 }),
      resetToday: () => {
        const state = get();
        set({
          steps: 0,
          activeSeconds: 0,
          currentSpeed: 0,
          lastMovementAt: null,
          lastStepAt: null,
          records: {
            ...state.records,
            [state.currentDate]: recordFor(state.currentDate, 0, state.strideCm, 0, state.goal),
          },
        });
      },
      setStride: (strideCm) => {
        const state = get();
        set({
          strideCm,
          records: {
            ...state.records,
            [state.currentDate]: recordFor(state.currentDate, state.steps, strideCm, state.activeSeconds, state.goal),
          },
        });
      },
      setGoal: (goal) => {
        const state = get();
        set({
          goal,
          records: {
            ...state.records,
            [state.currentDate]: recordFor(state.currentDate, state.steps, state.strideCm, state.activeSeconds, goal),
          },
        });
      },
      selectCharacter: (selectedCharacterId) => set({ selectedCharacterId }),
      upsertCharacter: (character) => {
        const exists = get().characters.some((item) => item.id === character.id);
        set((state) => ({
          characters: exists
            ? state.characters.map((item) => (item.id === character.id ? character : item))
            : [...state.characters, character],
          selectedCharacterId: character.id,
        }));
      },
      deleteCharacter: (id) => {
        const state = get();
        if (state.characters.length <= 1) return;
        const characters = state.characters.filter((item) => item.id !== id);
        set({
          characters,
          selectedCharacterId: state.selectedCharacterId === id ? characters[0].id : state.selectedCharacterId,
        });
      },
    }),
    {
      name: "walkmate-storage-v1",
      partialize: (state) => ({
        currentDate: state.currentDate,
        steps: state.steps,
        totalSteps: state.totalSteps,
        strideCm: state.strideCm,
        goal: state.goal,
        activeSeconds: state.activeSeconds,
        lastMovementAt: state.lastMovementAt,
        characters: state.characters,
        selectedCharacterId: state.selectedCharacterId,
        records: state.records,
      }),
    },
  ),
);
