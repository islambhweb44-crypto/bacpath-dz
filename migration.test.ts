import { describe, expect, it } from 'vitest';
import {
  BACKUP_KEY,
  LEGACY_KEYS,
  migrateFromLegacyV8,
  rollbackMigration
} from '../src/storage/migration';
import { BacPathStore, V2_STORE_KEY, type StorageLike } from '../src/storage/store';

function createMemoryStorage(seed: Record<string, string> = {}): StorageLike & { dump(): Record<string, string> } {
  const map = new Map<string, string>(Object.entries(seed));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
    dump: () => Object.fromEntries(map.entries())
  };
}

const REALISTIC_V8_STATE = {
  studentName: 'إسلام',
  stream: 'math',
  hasStream: true,
  theme: 'dark',
  pomoCount: 14,
  streak: 6,
  lastActiveDay: '2026-12-15',
  unitProgress: {
    m_u1: 'mastered',
    m_u2: 'progress',
    p_u1: 'mastered'
  },
  tasks: [
    { id: 't1', title: 'حل تمرين المتتاليات 2024', done: false },
    { id: 't2', text: 'مراجعة التحولات النووية', done: true }
  ],
  solved: { bac_math_2023: true },
  grades: { math: 17.5, physics: 16 },
  optAmazigh: false,
  optSport: true,
  apiKey: 'AIzaTestLegacyKey',
  chat: [{ role: 'user', text: 'اشرح لي مبرهنة القيم المتوسطة' }],
  customCards: [{ id: 'custom_1', q: 'سؤال', a: 'جواب' }],
  masteredCards: { fc_1: true },
  v2Fsrs: {
    fc_2: { stability: 4.2, difficulty: 4.5, due: 1_700_500_000_000, reps: 3, lapses: 0 }
  },
  v2Errors: [{ id: 'e_inline', sub: 'math', note: 'نسيت التحقق من الشرط الابتدائي' }],
  v2Events: [{ id: 'ev1', title: 'فرض الرياضيات', date: '2026-12-20' }],
  v6StudyMins: { math: 150, physics: 75 },
  v7UnitTouch: { m_u1: 1_700_000_000_000 }
};

describe('V8 -> BacPath 2.0 Safe Migration & Rollback', () => {
  it('migrates real V8 data with zero loss while leaving legacy keys untouched', () => {
    const rawStateStr = JSON.stringify(REALISTIC_V8_STATE);
    const rawErrsStr = JSON.stringify([
      { id: 1, sub: 'math', note: 'نسيت التحقق من الشرط الابتدائي' },
      { id: 2, sub: 'physics', note: 'خطأ في تحويل الوحدات' }
    ]);
    const storage = createMemoryStorage({
      [LEGACY_KEYS.STATE]: rawStateStr,
      [LEGACY_KEYS.FONT]: '1.15',
      [LEGACY_KEYS.ERRORS]: rawErrsStr
    });

    const report = migrateFromLegacyV8(storage, 1_700_000_000_000);

    expect(report.status).toBe('migrated');
    expect(report.backupCreated).toBe(true);
    expect(report.legacyKeysUntouched).toBe(true);

    // Verify legacy keys are byte-for-byte intact
    expect(storage.getItem(LEGACY_KEYS.STATE)).toBe(rawStateStr);
    expect(storage.getItem(LEGACY_KEYS.FONT)).toBe('1.15');
    expect(storage.getItem(LEGACY_KEYS.ERRORS)).toBe(rawErrsStr);

    // Verify migrated fields
    expect(report.state.studentName).toBe('إسلام');
    expect(report.state.stream).toBe('math');
    expect(report.state.theme).toBe('dark');
    expect(report.state.fontScale).toBe(1.15);
    expect(report.state.pomoCount).toBe(14);
    expect(report.state.streak).toBe(6);
    expect(report.state.tasks).toHaveLength(2);
    expect(report.state.tasks[1].title).toBe('مراجعة التحولات النووية');
    expect(report.state.unitProgress).toEqual({
      m_u1: 'mastered',
      m_u2: 'progress',
      p_u1: 'mastered'
    });
    expect(report.state.grades).toEqual({ math: 17.5, physics: 16 });
    expect(report.state.solvedExams).toEqual({ bac_math_2023: true });
    expect(report.state.fsrsCards['fc_1'].state).toBe('review');
    expect(report.state.fsrsCards['fc_2'].stability).toBe(4.2);
    expect(report.state.errors).toHaveLength(2); // Deduplicated across both sources!
    expect(report.state.events).toHaveLength(1);
    expect(report.state.studyMinutesBySubject).toEqual({ math: 150, physics: 75 });
  });

  it('NEVER overwrites an existing bacpath_v1_backup snapshot', () => {
    const originalBackup = JSON.stringify({
      backedUpAt: '2026-12-01T00:00:00.000Z',
      sourceKeys: {
        [LEGACY_KEYS.STATE]: JSON.stringify({ stream: 'sci', streak: 99 }),
        [LEGACY_KEYS.FONT]: '1.0',
        [LEGACY_KEYS.ERRORS]: '[]'
      }
    });
    const storage = createMemoryStorage({
      [BACKUP_KEY]: originalBackup,
      [LEGACY_KEYS.STATE]: JSON.stringify({ stream: 'lit', streak: 1 })
    });

    const report = migrateFromLegacyV8(storage, 1_700_000_000_000);
    expect(report.backupCreated).toBe(false);
    expect(report.backupPreservedExisting).toBe(true);
    expect(storage.getItem(BACKUP_KEY)).toBe(originalBackup);
  });

  it('rolls back cleanly to original V8 keys and removes V2 store', () => {
    const rawStateStr = JSON.stringify(REALISTIC_V8_STATE);
    const storage = createMemoryStorage({
      [LEGACY_KEYS.STATE]: rawStateStr,
      [LEGACY_KEYS.FONT]: '1.1',
      [LEGACY_KEYS.ERRORS]: '[]'
    });

    migrateFromLegacyV8(storage, 1_700_000_000_000);
    expect(storage.getItem(V2_STORE_KEY)).not.toBeNull();

    // Simulate user modifying V8 key or V2 store after migration, then rolling back
    storage.setItem(LEGACY_KEYS.STATE, '{"corrupted":true}');
    const rb = rollbackMigration(storage);

    expect(rb.ok).toBe(true);
    expect(rb.restoredKeys).toContain(LEGACY_KEYS.STATE);
    expect(storage.getItem(LEGACY_KEYS.STATE)).toBe(rawStateStr);
    expect(storage.getItem(LEGACY_KEYS.FONT)).toBe('1.1');
    expect(storage.getItem(V2_STORE_KEY)).toBeNull();
  });

  it('surfaces storage write errors explicitly in BacPathStore instead of swallowing them', () => {
    const failingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {}
    };
    const store = new BacPathStore(failingStorage);
    const res = store.update((s) => ({ ...s, pomoCount: s.pomoCount + 1 }));
    expect(res.ok).toBe(false);
    expect(res.errorMessage).toContain('QuotaExceededError');
  });
});
