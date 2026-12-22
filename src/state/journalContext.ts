import { createContext } from 'react';
import type { Toast } from '../lib/feedback';
import type { Targets } from '../lib/targets';
import type { MyFood } from '../lib/myFoods';
import type { DayLog, LoggedItem, MealId, Meta, Profile, WorkoutType } from '../lib/types';

export interface ToastState extends Toast {
  /** Unique per toast, so the same message can animate again. */
  key: number;
}

export interface Journal {
  ready: boolean;
  today: string;
  date: string;
  profile: Profile | null;
  targets: Targets | null;
  meta: Meta;
  day: DayLog;
  /** Loaded recent days (incl. the current one), for charts and history-based rules. */
  history: ReadonlyMap<string, DayLog>;
  /** Up to two messages at a time, newest last. */
  toasts: ToastState[];
  /** Badge ids earned in this visit, to highlight them. */
  freshBadges: string[];
  saveError: string;
  setDate(date: string): void;
  addItems(items: LoggedItem[], aiTip?: string): void;
  removeItem(id: string): void;
  changeItem(id: string, changes: { quantity?: number; meal?: MealId }): void;
  changeWater(direction: 1 | -1): void;
  /** The day before the one shown (for "copy from yesterday"), if loaded. */
  previousDay: DayLog | undefined;
  /** Copies one meal from the previous day into the day shown. */
  copyMealFromPrevious(meal: MealId): void;
  addWorkout(type: WorkoutType, minutes: number): void;
  removeWorkout(id: string): void;
  /** Hides the activity-level suggestion for this week. */
  dismissActivitySuggestion(): void;
  saveMyFood(food: MyFood): void;
  removeMyFood(id: string): void;
  saveProfile(profile: Profile): void;
  /** Records today's weight and updates the profile (and so the target). */
  updateWeight(kg: number): void;
  showToast(toast: Toast): void;
  /** Every stored day, for export. */
  loadAllDays(): Promise<DayLog[]>;
}

export const JournalContext = createContext<Journal | null>(null);
