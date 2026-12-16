import type { FsrsCard, FsrsRating, FsrsReviewResult } from './types';

/**
 * Core FSRS-inspired Spaced Repetition Engine (Initial Core Implementation).
 *
 * NOTE (Honest Implementation Scope):
 * - Implements a deterministic 4-state scheduler ('new' | 'learning' | 'review' | 'relearning'),
 *   memory stability (S in days), card difficulty (D in [1, 10]), and retrievability curve
 *   R(t, S) = (1 + t / (9 * S)) ^ -1.
 * - Full 17-parameter FSRS-5 statistical optimization/personalization is deferred to a later phase.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const INITIAL_STABILITY: Record<FsrsRating, number> = {
  1: 0.4, // Again
  2: 1.0, // Hard
  3: 2.5, // Good
  4: 4.5  // Easy
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createFsrsCard(id: string, nowMs = Date.now(), subjectId?: string): FsrsCard {
  return {
    id,
    subjectId,
    state: 'new',
    stability: 0,
    difficulty: 5,
    reps: 0,
    lapses: 0,
    lastReviewAt: null,
    dueAt: nowMs
  };
}

export function computeRetrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  const safeDays = Math.max(0, elapsedDays);
  return 1 / (1 + safeDays / (9 * stability));
}

export function reviewFsrsCard(
  card: FsrsCard,
  rating: FsrsRating,
  nowMs = Date.now()
): FsrsReviewResult {
  const elapsedDays =
    card.lastReviewAt !== null ? Math.max(0, (nowMs - card.lastReviewAt) / DAY_MS) : 0;
  const retrievability =
    card.state === 'new' ? 1 : computeRetrievability(elapsedDays, Math.max(0.4, card.stability));

  let nextStability = card.stability;
  let nextDifficulty = card.difficulty;
  let nextState = card.state;
  let nextLapses = card.lapses;

  if (card.state === 'new') {
    nextStability = INITIAL_STABILITY[rating];
    nextDifficulty = clamp(5 - (rating - 3) * 0.8, 1, 10);
    nextState = rating === 1 ? 'learning' : rating === 4 ? 'review' : 'learning';
  } else if (rating === 1) {
    // Lapse / Again
    nextLapses += 1;
    nextDifficulty = clamp(card.difficulty + 0.9, 1, 10);
    nextStability = clamp(card.stability * 0.35, 0.4, 365);
    nextState = card.state === 'review' ? 'relearning' : 'learning';
  } else {
    // Successful recall (Hard / Good / Easy)
    const difficultyDelta = (3 - rating) * 0.45;
    nextDifficulty = clamp(card.difficulty + difficultyDelta, 1, 10);

    const ratingFactor = rating === 2 ? 1.25 : rating === 3 ? 2.1 : 2.9;
    const difficultyBonus = (11 - nextDifficulty) / 10;
    const recallBoost = 1 + (1 - retrievability) * 0.6;
    const baseStability = Math.max(0.5, card.stability);

    nextStability = clamp(baseStability * ratingFactor * difficultyBonus * recallBoost, 0.5, 365);
    nextState = 'review';
  }

  // Convert stability into scheduled interval (days), ensuring Hard < Good < Easy progression
  const rawInterval =
    rating === 1
      ? 0.25 // 6 hours
      : Math.max(1, Math.round(nextStability));

  const dueAt = nowMs + Math.round(rawInterval * DAY_MS);

  return {
    card: {
      ...card,
      state: nextState,
      stability: Number(nextStability.toFixed(2)),
      difficulty: Number(nextDifficulty.toFixed(2)),
      reps: card.reps + 1,
      lapses: nextLapses,
      lastReviewAt: nowMs,
      dueAt
    },
    intervalDays: rawInterval,
    retrievability: Number(retrievability.toFixed(4))
  };
}

export function getDueCards(cards: FsrsCard[], nowMs = Date.now()): FsrsCard[] {
  return cards
    .filter((c) => c.dueAt <= nowMs)
    .sort((a, b) => a.dueAt - b.dueAt);
}
