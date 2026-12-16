import { isStreamId } from '../data/streams';
import { createFsrsCard } from '../domain/fsrs';
import type {
  BacPathV2State,
  CalendarEvent,
  ErrorEntry,
  FsrsCard,
  LegacyV8State,
  TaskItem,
  UnitProgressStatus
} from '../domain/types';
import { createDefaultV2State, V2_STORE_KEY, type StorageLike } from './store';

export const LEGACY_KEYS = {
  STATE: 'bacpath_pro_v3',
  FONT: 'bacpath_v2_font',
  ERRORS: 'bacpath_v2_errors'
} as const;

export const BACKUP_KEY = 'bacpath_v1_backup';

export interface LegacyBackupSnapshot {
  backedUpAt: string;
  sourceKeys: {
    [LEGACY_KEYS.STATE]: string | null;
    [LEGACY_KEYS.FONT]: string | null;
    [LEGACY_KEYS.ERRORS]: string | null;
  };
}

export interface MigrationReport {
  status: 'no_legacy_data' | 'already_migrated' | 'migrated';
  backupCreated: boolean;
  backupPreservedExisting: boolean;
  legacyKeysUntouched: boolean;
  migratedTasksCount: number;
  migratedUnitsCount: number;
  migratedCardsCount: number;
  migratedErrorsCount: number;
  state: BacPathV2State;
}

export interface RollbackReport {
  ok: boolean;
  reason?: string;
  restoredKeys: string[];
}

function normalizeUnitStatus(raw: unknown): UnitProgressStatus {
  if (raw === 'mastered' || raw === 'done' || raw === true) return 'mastered';
  if (raw === 'progress' || raw === 'in_progress') return 'progress';
  return 'none';
}

function normalizeTheme(raw: unknown): 'auto' | 'light' | 'dark' {
  if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw;
  return 'auto';
}

export function migrateFromLegacyV8(
  storage: StorageLike,
  nowMs = Date.now()
): MigrationReport {
  const existingV2Raw = storage.getItem(V2_STORE_KEY);
  const rawLegacyState = storage.getItem(LEGACY_KEYS.STATE);
  const rawFont = storage.getItem(LEGACY_KEYS.FONT);
  const rawErrors = storage.getItem(LEGACY_KEYS.ERRORS);

  const hasAnyLegacy = rawLegacyState !== null || rawFont !== null || rawErrors !== null;

  if (existingV2Raw) {
    try {
      const parsed = JSON.parse(existingV2Raw) as BacPathV2State;
      if (parsed && parsed.schemaVersion === 2) {
        return {
          status: 'already_migrated',
          backupCreated: false,
          backupPreservedExisting: storage.getItem(BACKUP_KEY) !== null,
          legacyKeysUntouched: true,
          migratedTasksCount: parsed.tasks?.length ?? 0,
          migratedUnitsCount: Object.keys(parsed.unitProgress ?? {}).length,
          migratedCardsCount: Object.keys(parsed.fsrsCards ?? {}).length,
          migratedErrorsCount: parsed.errors?.length ?? 0,
          state: parsed
        };
      }
    } catch {
      // Fall through to re-migrate cleanly from legacy/backup
    }
  }

  if (!hasAnyLegacy) {
    return {
      status: 'no_legacy_data',
      backupCreated: false,
      backupPreservedExisting: storage.getItem(BACKUP_KEY) !== null,
      legacyKeysUntouched: true,
      migratedTasksCount: 0,
      migratedUnitsCount: 0,
      migratedCardsCount: 0,
      migratedErrorsCount: 0,
      state: createDefaultV2State()
    };
  }

  // Strict backup protection: NEVER overwrite an existing backup!
  const existingBackup = storage.getItem(BACKUP_KEY);
  let backupCreated = false;
  if (existingBackup === null) {
    const snapshot: LegacyBackupSnapshot = {
      backedUpAt: new Date(nowMs).toISOString(),
      sourceKeys: {
        [LEGACY_KEYS.STATE]: rawLegacyState,
        [LEGACY_KEYS.FONT]: rawFont,
        [LEGACY_KEYS.ERRORS]: rawErrors
      }
    };
    storage.setItem(BACKUP_KEY, JSON.stringify(snapshot));
    backupCreated = true;
  }

  const next = createDefaultV2State();

  let legacy: LegacyV8State = {};
  if (rawLegacyState) {
    try {
      legacy = JSON.parse(rawLegacyState) as LegacyV8State;
    } catch {
      legacy = {};
    }
  }

  next.studentName = typeof legacy.studentName === 'string' ? legacy.studentName : '';
  next.stream = isStreamId(legacy.stream) ? legacy.stream : 'sci';
  next.hasStream = Boolean(legacy.hasStream);
  next.theme = normalizeTheme(legacy.theme);
  next.pomoCount = typeof legacy.pomoCount === 'number' ? legacy.pomoCount : 0;
  next.streak = typeof legacy.streak === 'number' ? legacy.streak : 1;
  next.lastActiveDay = typeof legacy.lastActiveDay === 'string' ? legacy.lastActiveDay : '';
  next.optAmazigh = Boolean(legacy.optAmazigh);
  next.optSport = legacy.optSport !== undefined ? Boolean(legacy.optSport) : true;
  next.legacyApiKey = typeof legacy.apiKey === 'string' ? legacy.apiKey : '';
  next.customCards = Array.isArray(legacy.customCards) ? legacy.customCards : [];
  next.chatHistory = Array.isArray(legacy.chat) ? legacy.chat : [];
  next.weeklyPlan = legacy.weeklyPlan && typeof legacy.weeklyPlan === 'object' ? legacy.weeklyPlan : null;

  // Font scale from separate key
  const parsedFont = rawFont ? Number.parseFloat(rawFont) : 1;
  next.fontScale = Number.isFinite(parsedFont) && parsedFont >= 0.8 && parsedFont <= 1.6 ? parsedFont : 1;

  // Unit progress (combine unitProgress + legacy doneUnits)
  if (legacy.unitProgress && typeof legacy.unitProgress === 'object') {
    for (const [uid, status] of Object.entries(legacy.unitProgress)) {
      next.unitProgress[uid] = normalizeUnitStatus(status);
    }
  }
  if (legacy.doneUnits && typeof legacy.doneUnits === 'object') {
    for (const [uid, done] of Object.entries(legacy.doneUnits)) {
      if (done && !next.unitProgress[uid]) {
        next.unitProgress[uid] = 'mastered';
      }
    }
  }

  if (legacy.v7UnitTouch && typeof legacy.v7UnitTouch === 'object') {
    for (const [uid, ts] of Object.entries(legacy.v7UnitTouch)) {
      if (typeof ts === 'number' && Number.isFinite(ts)) {
        next.unitTouchAt[uid] = ts;
      }
    }
  }

  // Tasks (support both `title` and legacy `text` fields)
  if (Array.isArray(legacy.tasks)) {
    next.tasks = legacy.tasks
      .map((t, idx): TaskItem | null => {
        const title = (t.title ?? t.text ?? '').trim();
        if (!title) return null;
        return {
          id: String(t.id ?? `migrated_task_${idx}`),
          title,
          done: Boolean(t.done),
          subjectId: t.subjectId
        };
      })
      .filter((t): t is TaskItem => t !== null);
  }

  // Grades / marks & solved exams
  const gradeSource = legacy.grades ?? legacy.marks ?? {};
  for (const [subId, val] of Object.entries(gradeSource)) {
    if (typeof val === 'number' && Number.isFinite(val)) {
      next.grades[subId] = val;
    }
  }
  if (legacy.solved && typeof legacy.solved === 'object') {
    for (const [examId, solved] of Object.entries(legacy.solved)) {
      next.solvedExams[examId] = Boolean(solved);
    }
  }

  // FSRS Cards migration (merge v2Fsrs + cardSchedule + masteredCards)
  if (legacy.v2Fsrs && typeof legacy.v2Fsrs === 'object') {
    for (const [cardId, rawCard] of Object.entries(legacy.v2Fsrs)) {
      const base = createFsrsCard(cardId, nowMs);
      const stability =
        typeof rawCard.stability === 'number' && rawCard.stability > 0 ? rawCard.stability : 1;
      const difficulty =
        typeof rawCard.difficulty === 'number' ? rawCard.difficulty : 5;
      const dueAt =
        typeof rawCard.due === 'number'
          ? rawCard.due
          : typeof rawCard.dueAt === 'number'
            ? rawCard.dueAt
            : nowMs;
      const card: FsrsCard = {
        ...base,
        state: stability >= 2 ? 'review' : 'learning',
        stability,
        difficulty,
        reps: typeof rawCard.reps === 'number' ? rawCard.reps : 1,
        lapses: typeof rawCard.lapses === 'number' ? rawCard.lapses : 0,
        lastReviewAt: typeof rawCard.lastReviewAt === 'number' ? rawCard.lastReviewAt : nowMs,
        dueAt
      };
      next.fsrsCards[cardId] = card;
    }
  }
  if (legacy.cardSchedule && typeof legacy.cardSchedule === 'object') {
    for (const [cardId, dueAt] of Object.entries(legacy.cardSchedule)) {
      if (!next.fsrsCards[cardId] && typeof dueAt === 'number') {
        const card = createFsrsCard(cardId, nowMs);
        card.dueAt = dueAt;
        card.state = dueAt > nowMs ? 'review' : 'learning';
        card.stability = dueAt > nowMs ? Math.max(1, Math.round((dueAt - nowMs) / 86400000)) : 1;
        next.fsrsCards[cardId] = card;
      }
    }
  }
  if (legacy.masteredCards && typeof legacy.masteredCards === 'object') {
    for (const [cardId, mastered] of Object.entries(legacy.masteredCards)) {
      if (mastered && !next.fsrsCards[cardId]) {
        const card = createFsrsCard(cardId, nowMs);
        card.state = 'review';
        card.stability = 7;
        card.reps = 1;
        card.dueAt = nowMs + 7 * 86400000;
        next.fsrsCards[cardId] = card;
      }
    }
  }

  // Errors (combine bacpath_v2_errors + state.v2Errors deduplicated)
  const rawErrList: Array<Record<string, unknown>> = [];
  if (rawErrors) {
    try {
      const parsedErrs = JSON.parse(rawErrors);
      if (Array.isArray(parsedErrs)) rawErrList.push(...parsedErrs);
    } catch {
      // ignore malformed error log
    }
  }
  if (Array.isArray(legacy.v2Errors)) {
    rawErrList.push(...legacy.v2Errors);
  }
  const seenErrKeys = new Set<string>();
  const mergedErrors: ErrorEntry[] = [];
  for (const item of rawErrList) {
    const note = String(item.note ?? '').trim();
    const sub = String(item.sub ?? 'general');
    if (!note) continue;
    const dedupeKey = `${sub}::${note}`;
    if (seenErrKeys.has(dedupeKey)) continue;
    seenErrKeys.add(dedupeKey);
    mergedErrors.push({
      id: (item.id as string | number) ?? `err_${mergedErrors.length + 1}`,
      sub,
      note,
      resolved: Boolean(item.resolved)
    });
  }
  next.errors = mergedErrors;

  // Calendar events
  if (Array.isArray(legacy.v2Events)) {
    next.events = legacy.v2Events
      .map((ev, idx): CalendarEvent | null => {
        const title = String(ev.title ?? '').trim();
        const date = String(ev.date ?? '').trim();
        if (!title || !date) return null;
        return {
          id: String(ev.id ?? `ev_${idx}`),
          title,
          date,
          subjectId: typeof ev.subjectId === 'string' ? ev.subjectId : undefined
        };
      })
      .filter((ev): ev is CalendarEvent => ev !== null);
  }

  // Study minutes
  if (legacy.v6StudyMins && typeof legacy.v6StudyMins === 'object') {
    for (const [subId, mins] of Object.entries(legacy.v6StudyMins)) {
      if (typeof mins === 'number' && Number.isFinite(mins)) {
        next.studyMinutesBySubject[subId] = mins;
      }
    }
  }

  // Persist V2 store without deleting or altering legacy keys
  storage.setItem(V2_STORE_KEY, JSON.stringify(next));

  return {
    status: 'migrated',
    backupCreated,
    backupPreservedExisting: existingBackup !== null,
    legacyKeysUntouched: true,
    migratedTasksCount: next.tasks.length,
    migratedUnitsCount: Object.keys(next.unitProgress).length,
    migratedCardsCount: Object.keys(next.fsrsCards).length,
    migratedErrorsCount: next.errors.length,
    state: next
  };
}

export function rollbackMigration(storage: StorageLike): RollbackReport {
  const backupRaw = storage.getItem(BACKUP_KEY);
  if (!backupRaw) {
    return {
      ok: false,
      reason: 'لا توجد نسخة احتياطية سابقة للرجوع إليها.',
      restoredKeys: []
    };
  }

  let snapshot: LegacyBackupSnapshot;
  try {
    snapshot = JSON.parse(backupRaw) as LegacyBackupSnapshot;
  } catch {
    return {
      ok: false,
      reason: 'بيانات النسخة الاحتياطية تالفة ولا يمكن قراءتها.',
      restoredKeys: []
    };
  }

  const restoredKeys: string[] = [];
  for (const key of [LEGACY_KEYS.STATE, LEGACY_KEYS.FONT, LEGACY_KEYS.ERRORS] as const) {
    const val = snapshot.sourceKeys?.[key];
    if (val !== undefined && val !== null) {
      storage.setItem(key, val);
      restoredKeys.push(key);
    } else {
      storage.removeItem(key);
    }
  }

  storage.removeItem(V2_STORE_KEY);

  return {
    ok: true,
    restoredKeys
  };
}
