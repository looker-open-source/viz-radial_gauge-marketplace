// © 2020 Google LLC.  All rights reserved.
//
// This software is subject to the Google Cloud Terms of Service, as
// modified by the "General Software Terms" of the Google Cloud Service Specific Terms, available at: https://cloud.google.com/terms/service-terms.

import {
  calculateTrellisLimit,
  getTrellisGridStyle,
  normalizeTrellisCount,
} from './viz_gauge';

describe('normalizeTrellisCount', () => {
  test('returns positive integer counts and floors decimals', () => {
    expect(normalizeTrellisCount(3)).toBe(3);
    expect(normalizeTrellisCount('2')).toBe(2);
    expect(normalizeTrellisCount(2.9)).toBe(2);
  });

  test('falls back to 1 for non-positive or invalid values', () => {
    expect(normalizeTrellisCount(0)).toBe(1);
    expect(normalizeTrellisCount(-2)).toBe(1);
    expect(normalizeTrellisCount(undefined)).toBe(1);
    expect(normalizeTrellisCount(NaN)).toBe(1);
  });
});

describe('getTrellisGridStyle', () => {
  test('builds a CSS Grid style matching trellis_cols x trellis_rows', () => {
    expect(getTrellisGridStyle(3, 2, 900, 400)).toEqual({
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(2, minmax(0, 1fr))',
      width: '900px',
      height: '400px',
      overflow: 'hidden',
    });
  });

  test('falls back to 1 column and 1 row for invalid counts', () => {
    expect(getTrellisGridStyle(0, undefined, 600, 300)).toEqual({
      display: 'grid',
      gridTemplateColumns: 'repeat(1, minmax(0, 1fr))',
      gridTemplateRows: 'repeat(1, minmax(0, 1fr))',
      width: '600px',
      height: '300px',
      overflow: 'hidden',
    });
  });
});

describe('calculateTrellisLimit', () => {

  test('should return the data length if it is smaller than the grid max (row)', () => {
    // 2x2 grid (max 4), but only 3 data points. It should return 3.
    const result = calculateTrellisLimit('row', 2, 2, 3, 0);
    expect(result).toBe(3);
  });

  test('should return the grid max if data length is larger (row)', () => {
    // 2x2 grid (max 4), with 10 data points. It should cap at 4.
    const result = calculateTrellisLimit('row', 2, 2, 10, 0);
    expect(result).toBe(4);
  });

  test('should calculate correctly for pivots', () => {
    // 3x3 grid (max 9), with 5 pivot points. It should return 5.
    const result = calculateTrellisLimit('pivot', 3, 3, 100, 5);
    expect(result).toBe(5);
  });

});
