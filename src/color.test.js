// © 2026 Google LLC.  All rights reserved.
//
// This software is subject to the Google Cloud Terms of Service, as
// modified by the "General Software Terms" of the Google Cloud Service Specific Terms, available at: https://cloud.google.com/terms/service-terms.

import {DEFAULT_FILL_COLORS, parseFillColors} from './color';

describe('parseFillColors', () => {
  test('preserves a standard multi-element array of hex colors', () => {
    expect(parseFillColors(['#FF5722', '#FFC107', '#4CAF50'])).toEqual([
      '#FF5722',
      '#FFC107',
      '#4CAF50',
    ]);
  });

  test('splits Looker UI single-element comma-separated color arrays', () => {
    expect(parseFillColors(['#2196F3,#9C27B0,#FF9800'])).toEqual([
      '#2196F3',
      '#9C27B0',
      '#FF9800',
    ]);
    expect(parseFillColors([' #2196F3 , #9C27B0 , #FF9800 '])).toEqual([
      '#2196F3',
      '#9C27B0',
      '#FF9800',
    ]);
  });

  test('parses a raw comma-separated string', () => {
    expect(parseFillColors('#E91E63, #00BCD4, #4CAF50')).toEqual([
      '#E91E63',
      '#00BCD4',
      '#4CAF50',
    ]);
  });

  test('preserves commas inside CSS functional notations', () => {
    expect(
      parseFillColors([
        'rgb(33, 150, 243), rgba(156, 39, 176, 0.8), hsl(36, 100%, 50%)',
      ])
    ).toEqual([
      'rgb(33, 150, 243)',
      'rgba(156, 39, 176, 0.8)',
      'hsl(36, 100%, 50%)',
    ]);
  });

  test('strips surrounding single and double quotes and ignores empty tokens', () => {
    expect(
      parseFillColors(['"#FF5722", \'#FFC107\', , "rgb(76, 175, 80)", '])
    ).toEqual(['#FF5722', '#FFC107', 'rgb(76, 175, 80)']);
  });

  test('falls back to DEFAULT_FILL_COLORS when input is empty or invalid', () => {
    expect(parseFillColors([])).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors([''])).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors(['   ,  '])).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors('')).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors(null)).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors(undefined)).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors([null, 42])).toEqual(DEFAULT_FILL_COLORS);
  });

  test('returns a fresh copy of the fallback array and freezes DEFAULT_FILL_COLORS', () => {
    const result = parseFillColors([]);
    expect(result).not.toBe(DEFAULT_FILL_COLORS);
    expect(Object.isFrozen(DEFAULT_FILL_COLORS)).toBe(true);
  });

  test('handles single-color and mixed multi-element comma-separated arrays', () => {
    expect(parseFillColors(['#2196F3'])).toEqual(['#2196F3']);
    expect(parseFillColors(['#2196F3,#9C27B0', '#FF9800'])).toEqual([
      '#2196F3',
      '#9C27B0',
      '#FF9800',
    ]);
  });

  test('supports custom fallback arrays and falls back to DEFAULT_FILL_COLORS when invalid', () => {
    const customFallback = ['#111111', '#222222'];
    const result = parseFillColors([], customFallback);
    expect(result).toEqual(customFallback);
    expect(result).not.toBe(customFallback);

    expect(parseFillColors([], [])).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors([], null)).toEqual(DEFAULT_FILL_COLORS);
    expect(parseFillColors([], '#111111')).toEqual(DEFAULT_FILL_COLORS);
  });

  test('filters out SVG url(...) paint-server tokens case-insensitively', () => {
    expect(
      parseFillColors([
        'url(#grad), #2196F3, URL(https://example.com/paint.svg#p), "url(#quoted)", #FF9800',
      ])
    ).toEqual(['#2196F3', '#FF9800']);
    expect(parseFillColors(['url(#grad)', 'URL (#other)'])).toEqual(
      DEFAULT_FILL_COLORS
    );
  });

  test('handles nested and unbalanced parentheses deterministically', () => {
    expect(
      parseFillColors([
        'color-mix(in srgb, rgb(33, 150, 243) 50%, #9C27B0), #FF9800',
      ])
    ).toEqual([
      'color-mix(in srgb, rgb(33, 150, 243) 50%, #9C27B0)',
      '#FF9800',
    ]);
    expect(parseFillColors(['#2196F3), #9C27B0'])).toEqual([
      '#2196F3)',
      '#9C27B0',
    ]);
    expect(parseFillColors(['rgb(33, 150, 243, #9C27B0, #FF9800'])).toEqual([
      'rgb(33, 150, 243, #9C27B0, #FF9800',
    ]);
  });
});
