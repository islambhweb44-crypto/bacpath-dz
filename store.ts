import type { BacPathV2State } from '../domain/types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface StorageSaveResult {
  ok: boolean;
  errorMessage?: string;
}

export const V2_STORE_KEY = 'bacpath_pro_v2_store';

export function createDefaultV2State(): BacPathV2State {
  return {
    schemaVersion: 2,
    studentName: '',
    stream: 'sci',
    hasStream: false,
    theme: 'auto',
    fontScale: 1,
    dailyAvailableMinutes: 120,
    pomoCount: 0,
    streak: 1,
    lastActiveDay: '',
    unitProgress: {},
    unitTouchAt: {},
    tasks: [],
    solvedExams: {},
    grades: {},
    optAmazigh: false,
    optSport: true,
    fsrsCards: {},
    errors: [],
    events: [],
    studyMinutesBySubject: {},
    customCards: [],
    chatHistory: [],
    legacyApiKey: '',
    weeklyPlan: null
  };
}

export type StoreListener = (state: BacPathV2State, saveResult: StorageSaveResult) => void;

export class BacPathStore {
  private state: BacPathV2State;
  private listeners = new Set<StoreListener>();
  private lastSaveResult: StorageSaveResult = { ok: true };

  constructor(
    private readonly storage: StorageLike | null,
    initialState?: BacPathV2State
  ) {
    this.state = initialState ?? this.loadFromStorage();
  }

  private loadFromStorage(): BacPathV2State {
    const fallback = createDefaultV2State();
    if (!this.storage) return fallback;
    try {
      const raw = this.storage.getItem(V2_STORE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<BacPathV2State>;
      return { ...fallback, ...parsed, schemaVersion: 2 };
    } catch {
      return fallback;
    }
  }

  getState(): BacPathV2State {
    return this.state;
  }

  getLastSaveResult(): StorageSaveResult {
    return this.lastSaveResult;
  }

  update(updater: (prev: BacPathV2State) => BacPathV2State): StorageSaveResult {
    this.state = updater(this.state);
    this.lastSaveResult = this.persist();
    for (const listener of this.listeners) {
      listener(this.state, this.lastSaveResult);
    }
    return this.lastSaveResult;
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private persist(): StorageSaveResult {
    if (!this.storage) {
      return { ok: false, errorMessage: 'مساحة التخزين المحلي غير متاحة.' };
    }
    try {
      this.storage.setItem(V2_STORE_KEY, JSON.stringify(this.state));
      return { ok: true };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'تعذر حفظ التقدم في التخزين المحلي.';
      return { ok: false, errorMessage: message };
    }
  }
}
