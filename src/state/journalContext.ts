import { createContext } from 'react';
import type { Toast } from '../lib/feedback';
import type { Targets } from '../lib/targets';
import type { DayLog, LoggedItem, MealId, Meta, Profile } from '../lib/types';

export interface ToastState extends Toast {
  /** Changes on every toast so the same message can animate again. */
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
  toast: ToastState | null;
  saveError: string;
  setDate(date: string): void;
  addItems(items: LoggedItem[], aiTip?: string): void;
  removeItem(id: string): void;
  changeItem(id: string, changes: { quantity?: number; meal?: MealId }): void;
  changeWater(direction: 1 | -1): void;
  saveProfile(profile: Profile): Promise<void>;
  showToast(toast: Toast): void;
}

export const JournalContext = createContext<Journal | null>(null);
