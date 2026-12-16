import type { DailyStudyPlan, PlannedBlock, StudyPlanInput } from './types';

/**
 * Realistic Daily Planning Engine Foundation (BacPath 2.0).
 *
 * Balances:
 * 1. Remaining days until BAC exam (urgency compression).
 * 2. Realistic daily capacity (never exceeds student's dailyAvailableMinutes).
 * 3. Due FSRS reviews first (prevent forgetting).
 * 4. Unresolved errors + lagging high-coefficient subjects.
 */
export function buildDailyPlan(input: StudyPlanInput): DailyStudyPlan {
  const capacity = Math.max(15, Math.min(480, Math.round(input.dailyAvailableMinutes)));
  const safeDays = Math.max(1, input.daysRemaining);
  const urgencyBoost = safeDays <= 30 ? 1.4 : safeDays <= 90 ? 1.15 : 1.0;

  const candidates: PlannedBlock[] = [];

  for (const sub of input.subjects) {
    const safeTotal = Math.max(1, sub.totalUnits);
    const completionRatio = Math.min(
      1,
      (sub.masteredUnits + sub.inProgressUnits * 0.4) / safeTotal
    );
    const lagRatio = Math.max(0, 1 - completionRatio);

    if (sub.dueCardsCount > 0) {
      const reviewMinutes = Math.min(35, Math.max(10, sub.dueCardsCount * 2));
      candidates.push({
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        kind: 'fsrs_review',
        minutes: reviewMinutes,
        priorityScore: Number((sub.dueCardsCount * 4 + sub.coef * 2).toFixed(2)),
        reason: `مراجعة ${sub.dueCardsCount} بطاقة مستحقة قبل النسيان`
      });
    }

    if (sub.unresolvedErrorsCount > 0) {
      const errorMinutes = Math.min(30, Math.max(15, sub.unresolvedErrorsCount * 10));
      candidates.push({
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        kind: 'error_fix',
        minutes: errorMinutes,
        priorityScore: Number((sub.unresolvedErrorsCount * 6 + sub.coef * 2.5).toFixed(2)),
        reason: `معالجة ${sub.unresolvedErrorsCount} أخطاء مسجلة في دفتر الأخطاء`
      });
    }

    if (lagRatio > 0) {
      const staleFactor = Math.min(2, 1 + Math.max(0, sub.lastStudiedDaysAgo) / 14);
      const priorityScore = Number((sub.coef * (1 + lagRatio * 3) * staleFactor * urgencyBoost).toFixed(2));
      const idealBlock = sub.coef >= 5 ? 45 : 30;
      candidates.push({
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        kind: 'unit_study',
        minutes: idealBlock,
        priorityScore,
        reason:
          sub.lastStudiedDaysAgo >= 14
            ? `لم تُراجع منذ ${sub.lastStudiedDaysAgo} يوماً (معامل ${sub.coef})`
            : `تقدم الوحدات ${Math.round(completionRatio * 100)}% (معامل ${sub.coef})`
      });
    }
  }

  candidates.sort((a, b) => b.priorityScore - a.priorityScore);

  const selected: PlannedBlock[] = [];
  let remaining = capacity;

  for (const block of candidates) {
    if (remaining < 10) break;
    if (block.minutes <= remaining) {
      selected.push(block);
      remaining -= block.minutes;
    } else if (remaining >= 15) {
      selected.push({ ...block, minutes: remaining });
      remaining = 0;
      break;
    }
  }

  const totalAllocatedMinutes = selected.reduce((sum, b) => sum + b.minutes, 0);
  const focusSummary =
    selected.length === 0
      ? 'لا توجد مهام متأخرة حالياً؛ يمكنك تخصيص وقت للتمارين الشاملة.'
      : `خطة واقعية من ${selected.length} مهام (${totalAllocatedMinutes} دقيقة من أصل ${capacity} دقيقة متاحة).`;

  return {
    totalAllocatedMinutes,
    dailyCapacityMinutes: capacity,
    blocks: selected,
    focusSummary
  };
}
