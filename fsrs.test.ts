import { describe, expect, it } from 'vitest';
import {
  computeRetrievability,
  createFsrsCard,
  getDueCards,
  reviewFsrsCard
} from '../src/domain/fsrs';

describe('FSRS Core Scheduler', () => {
  const BASE_TIME = 1_700_000_000_000;
  const DAY_MS = 24 * 60 * 60 * 1000;

  it('creates a new card due immediately with baseline difficulty', () => {
    const card = createFsrsCard('c1', BASE_TIME, 'physics');
    expect(card.state).toBe('new');
    expect(card.reps).toBe(0);
    expect(card.lapses).toBe(0);
    expect(card.difficulty).toBe(5);
    expect(card.dueAt).toBe(BASE_TIME);
  });

  it('orders intervals strictly: Again < Hard <= Good < Easy on a new card', () => {
    const card = createFsrsCard('c2', BASE_TIME);
    const rAgain = reviewFsrsCard(card, 1, BASE_TIME);
    const rHard = reviewFsrsCard(card, 2, BASE_TIME);
    const rGood = reviewFsrsCard(card, 3, BASE_TIME);
    const rEasy = reviewFsrsCard(card, 4, BASE_TIME);

    expect(rAgain.intervalDays).toBeLessThan(rHard.intervalDays);
    expect(rHard.intervalDays).toBeLessThanOrEqual(rGood.intervalDays);
    expect(rGood.intervalDays).toBeLessThan(rEasy.intervalDays);
    expect(rEasy.card.state).toBe('review');
    expect(rAgain.card.state).toBe('learning');
  });

  it('transitions a Review card to Relearning and increments lapses on Again (1)', () => {
    const card = createFsrsCard('c3', BASE_TIME);
    const first = reviewFsrsCard(card, 4, BASE_TIME).card;
    expect(first.state).toBe('review');
    const prevStability = first.stability;

    const lapsed = reviewFsrsCard(first, 1, BASE_TIME + 4 * DAY_MS);
    expect(lapsed.card.state).toBe('relearning');
    expect(lapsed.card.lapses).toBe(1);
    expect(lapsed.card.stability).toBeLessThan(prevStability);
    expect(lapsed.card.difficulty).toBeGreaterThan(first.difficulty);
  });

  it('grows stability across repeated Good reviews', () => {
    let card = createFsrsCard('c4', BASE_TIME);
    const r1 = reviewFsrsCard(card, 3, BASE_TIME);
    const r2 = reviewFsrsCard(r1.card, 3, r1.card.dueAt);
    const r3 = reviewFsrsCard(r2.card, 3, r2.card.dueAt);

    expect(r2.card.stability).toBeGreaterThan(r1.card.stability);
    expect(r3.card.stability).toBeGreaterThan(r2.card.stability);
    expect(r3.intervalDays).toBeGreaterThan(r2.intervalDays);
  });

  it('computes bounded retrievability and filters due cards accurately', () => {
    expect(computeRetrievability(0, 5)).toBe(1);
    expect(computeRetrievability(9, 1)).toBeCloseTo(0.5, 4);

    const cDue = createFsrsCard('due', BASE_TIME - 1000);
    const cFuture = createFsrsCard('future', BASE_TIME + 5 * DAY_MS);
    const dueList = getDueCards([cFuture, cDue], BASE_TIME);
    expect(dueList.map((c) => c.id)).toEqual(['due']);
  });
});
