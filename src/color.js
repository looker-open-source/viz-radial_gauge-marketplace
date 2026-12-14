// © 2026 Google LLC.  All rights reserved.
//
// This software is subject to the Google Cloud Terms of Service, as
// modified by the "General Software Terms" of the Google Cloud Service Specific Terms, available at: https://cloud.google.com/terms/service-terms.

export const DEFAULT_FILL_COLORS = Object.freeze([
  '#7FCDAE',
  '#ffed6f',
  '#EE7772',
]);

/**
 * Checks whether a token is an SVG `url(...)` paint-server reference
 * (case-insensitive, allowing optional whitespace before `(`).
 *
 * @param {string} token Trimmed color token.
 * @return {boolean} True if token starts with `url(`.
 */
function isUrlPaintValue(token) {
  const lower = token.toLowerCase();
  if (!lower.startsWith('url')) {
    return false;
  }
  return lower.slice(3).trimStart().startsWith('(');
}

/**
 * Splits a string on top-level commas, preserving commas inside parentheses
 * such as CSS functional notations (`rgb(...)`, `rgba(...)`, `hsl(...)`).
 *
 * @param {string} input Raw color list string.
 * @return {string[]} Raw comma-delimited tokens.
 */
function splitTopLevelCommas(input) {
  const parts = [];
  let current = '';
  let parenDepth = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') {
      parenDepth++;
      current += ch;
    } else if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
    } else if (ch === ',' && parenDepth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  parts.push(current);
  return parts;
}

/**
 * Normalizes Looker's `fill_colors` config into a non-empty array of color
 * strings. Looker's Explore Edit menu serializes edited `display: 'colors'`
 * fields as a single-element comma-delimited array (e.g. `["#2196F3,#9C27B0"]`).
 * Filters out SVG `url(...)` paint-server tokens so only color values pass through.
 *
 * @param {unknown} fillColors Raw `fill_colors` config value.
 * @param {string[]} [fallback=DEFAULT_FILL_COLORS] Default palette when empty.
 * @return {string[]} Non-empty array of parsed color tokens.
 */
export function parseFillColors(fillColors, fallback = DEFAULT_FILL_COLORS) {
  const rawItems = Array.isArray(fillColors)
    ? fillColors
    : typeof fillColors === 'string'
    ? [fillColors]
    : [];

  const parsed = [];
  rawItems.forEach(item => {
    if (typeof item !== 'string') {
      return;
    }
    splitTopLevelCommas(item).forEach(token => {
      let cleaned = token.trim();
      while (
        cleaned.length >= 2 &&
        ((cleaned.startsWith('"') && cleaned.endsWith('"')) ||
          (cleaned.startsWith("'") && cleaned.endsWith("'")))
      ) {
        cleaned = cleaned.slice(1, -1).trim();
      }
      if (cleaned.length > 0 && !isUrlPaintValue(cleaned)) {
        parsed.push(cleaned);
      }
    });
  });

  if (parsed.length > 0) {
    return parsed;
  }
  return Array.isArray(fallback) && fallback.length > 0
    ? [...fallback]
    : [...DEFAULT_FILL_COLORS];
}
