import { describe, expect, it } from 'vitest';
import { buildDailyPlan } from '../src/domain/planner';

describe('Realistic Daily Planning Engine Foundation', () => {
  it('respects realistic daily capacity and never overloads the student', () => {
    const plan = buildDailyPlan({
      stream: 'sci',
      daysRemaining: 60,
      dailyAvailableMinutes: 90,
      subjects: [
        {
          subjectId: 'sciences',
          subjectName: 'علوم الطبيعة والحياة',
          coef: 6,
          totalUnits: 6,
          masteredUnits: 1,
          inProgressUnits: 1,
          dueCardsCount: 10,
          unresolvedErrorsCount: 2,
          lastStudiedDaysAgo: 15
        },
        {
          subjectId: 'math',
          subjectName: 'الرياضيات',
          coef: 5,
          totalUnits: 6,
          masteredUnits: 2,
          inProgressUnits: 1,
          dueCardsCount: 5,
          unresolvedErrorsCount: 1,
          lastStudiedDaysAgo: 7
        },
        {
          subjectId: 'physics',
          subjectName: 'العلوم الفيزيائية',
          coef: 5,
          totalUnits: 6,
          masteredUnits: 2,
          inProgressUnits: 0,
          dueCardsCount: 0,
          unresolvedErrorsCount: 0,
          lastStudiedDaysAgo: 10
        }
      ]
    });

    expect(plan.totalAllocatedMinutes).toBeLessThanOrEqual(90);
    expect(plan.blocks.length).toBeGreaterThan(0);
    expect(plan.dailyCapacityMinutes).toBe(90);
  });

  it('prioritizes due FSRS reviews and unresolved errors on high-coefficient subjects', () => {
    const plan = buildDailyPlan({
      stream: 'math',
      daysRemaining: 20,
      dailyAvailableMinutes: 120,
      subjects: [
        {
          subjectId: 'math',
          subjectName: 'الرياضيات',
          coef: 7,
          totalUnits: 6,
          masteredUnits: 3,
          inProgressUnits: 1,
          dueCardsCount: 8,
          unresolvedErrorsCount: 2,
          lastStudiedDaysAgo: 5
        },
        {
          subjectId: 'islamic',
          subjectName: 'العلوم الإسلامية',
          coef: 2,
          totalUnits: 4,
          masteredUnits: 3,
          inProgressUnits: 1,
          dueCardsCount: 0,
          unresolvedErrorsCount: 0,
          lastStudiedDaysAgo: 1
        }
      ]
    });

    expect(plan.blocks[0].subjectId).toBe('math');
    expect(['fsrs_review', 'error_fix', 'unit_study']).toContain(plan.blocks[0].kind);
  });
});
