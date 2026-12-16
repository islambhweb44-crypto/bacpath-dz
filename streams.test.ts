import { describe, expect, it } from 'vitest';
import { STREAMS_LIST, STREAMS_MAP, getStreamById, getTotalCoef, isStreamId } from '../src/data/streams';

describe('Algerian BAC 6 Streams Data Model', () => {
  it('supports all 6 official Algerian BAC streams', () => {
    expect(STREAMS_LIST).toHaveLength(6);
    expect(Object.keys(STREAMS_MAP)).toEqual(['sci', 'math', 'tech', 'gestion', 'lit', 'lang']);
  });

  it('validates stream IDs and falls back safely to sci', () => {
    expect(isStreamId('gestion')).toBe(true);
    expect(isStreamId('unknown')).toBe(false);
    expect(getStreamById('unknown').id).toBe('sci');
  });

  it('computes official coefficients accurately with optional Sport & Amazigh', () => {
    // Experimental Sciences: 6+5+5+3+2+2+2+2+2+1 = 30
    expect(getTotalCoef('sci', { optSport: true, optAmazigh: false })).toBe(30);
    expect(getTotalCoef('sci', { optSport: false, optAmazigh: false })).toBe(29);
    expect(getTotalCoef('sci', { optSport: true, optAmazigh: true })).toBe(32);

    // Math: 7+6+3+2+2+2+2+2+2+1 = 29
    expect(getTotalCoef('math', { optSport: true })).toBe(29);
  });
});
