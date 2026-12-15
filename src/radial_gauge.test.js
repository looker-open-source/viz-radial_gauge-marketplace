// © 2026 Google LLC.  All rights reserved.
//
// This software is subject to the Google Cloud Terms of Service, as
// modified by the "General Software Terms" of the Google Cloud Service Specific Terms, available at: https://cloud.google.com/terms/service-terms.

import {JSDOM} from 'jsdom';
import {drawRadial} from './radial_gauge';

function makeBaseProps(overrides = {}) {
  return {
    cleanup: 'gauge',
    trellis_by: 'none',
    w: 600,
    h: 300,
    angle: 90,
    cutout: 30,
    color: '#0092E5',
    gauge_background: '#CECECE',
    range: [0, 100],
    value: 42,
    value_rendered: '42',
    value_label: 'Count',
    value_dimension: 'State',
    value_links: [],
    label_font: 3,
    range_formatting: '',
    range_x: 1,
    range_y: 1,
    gauge_fill_type: 'progress',
    fill_colors: ['#7FCDAE', '#ffed6f', '#EE7772'],
    range_color: '#282828',
    spinner: 153,
    spinner_weight: 25,
    spinner_background: '#282828',
    spinner_type: 'needle',
    arm: 9,
    arm_weight: 48,
    target_length: 10,
    target_gap: 10,
    target_weight: 8,
    target_background: '#282828',
    target_source: 'off',
    value_label_type: 'both',
    value_label_font: 12,
    value_label_padding: 45,
    target_label_type: 'both',
    target_label_font: 3,
    target_label_padding: 1.06,
    wrap_width: 100,
    ...overrides,
  };
}

function createDom() {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  const {window} = dom;
  // jsdom does not implement SVG getBBox; mock non-zero dimensions for layout math.
  window.SVGElement.prototype.getBBox = () => ({
    x: -50,
    y: -50,
    width: 100,
    height: 100,
  });
  return dom;
}

describe('drawRadial', () => {
  test('sets CSS width/height from props.w/props.h (not target_weight) and explicit SVG dimensions', () => {
    const dom = createDom();
    const container = dom.window.document.createElement('div');
    container.className = 'viz';
    dom.window.document.body.appendChild(container);

    drawRadial(makeBaseProps({w: 600, h: 300, target_weight: 8}), container);

    expect(container.style.width).toBe('600px');
    expect(container.style.height).toBe('300px');
    expect(container.style.overflow).toBe('hidden');
    expect(container.style.position).toBe('relative');
    expect(container.getAttribute('width')).toBeNull();
    expect(container.getAttribute('height')).toBeNull();

    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg.getAttribute('width')).toBe('600');
    expect(svg.getAttribute('height')).toBe('300');
    expect(svg.style.display).toBe('block');
    expect(svg.getAttribute('viewBox')).toBe('-300 -150 600 300');
    expect(svg.getAttribute('class')).toBe('gauge');
  });

  test('renders normally when value is 0', () => {
    const dom = createDom();
    const container = dom.window.document.createElement('div');
    dom.window.document.body.appendChild(container);

    drawRadial(makeBaseProps({value: 0, value_rendered: '0'}), container);

    expect(container.querySelectorAll('svg')).toHaveLength(1);
  });

  test('replaces previous SVG on valid re-render without accumulating duplicates', () => {
    const dom = createDom();
    const container = dom.window.document.createElement('div');
    dom.window.document.body.appendChild(container);

    drawRadial(makeBaseProps({value: 25, w: 500, h: 250}), container);
    drawRadial(makeBaseProps({value: 75, w: 400, h: 200}), container);

    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(1);
    expect(svgs[0].getAttribute('width')).toBe('400');
    expect(svgs[0].getAttribute('height')).toBe('200');
    expect(container.style.width).toBe('400px');
    expect(container.style.height).toBe('200px');
  });

  test('clears stale SVG when value updates to null, undefined, NaN, infinite, or non-numeric strings', () => {
    const dom = createDom();
    const container = dom.window.document.createElement('div');
    dom.window.document.body.appendChild(container);

    for (const invalidValue of [
      null,
      undefined,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      'abc',
      '',
      '   ',
    ]) {
      drawRadial(makeBaseProps({value: 50}), container);
      expect(container.querySelectorAll('svg')).toHaveLength(1);

      drawRadial(makeBaseProps({value: invalidValue}), container);
      expect(container.querySelectorAll('svg')).toHaveLength(0);
    }
  });

  test('clears stale SVG when dimensions or range become invalid', () => {
    const dom = createDom();
    const container = dom.window.document.createElement('div');
    dom.window.document.body.appendChild(container);

    for (const overrides of [{w: 0}, {h: 0}, {w: -10}, {range: null}]) {
      drawRadial(makeBaseProps({value: 50}), container);
      expect(container.querySelectorAll('svg')).toHaveLength(1);

      drawRadial(makeBaseProps(overrides), container);
      expect(container.querySelectorAll('svg')).toHaveLength(0);
    }
  });

  test('scopes cleanup to the target container so sibling trellis subgauges remain intact', () => {
    const dom = createDom();
    const containerA = dom.window.document.createElement('div');
    containerA.className = 'viz';
    const containerB = dom.window.document.createElement('div');
    containerB.className = 'viz';
    dom.window.document.body.appendChild(containerA);
    dom.window.document.body.appendChild(containerB);

    drawRadial(
      makeBaseProps({
        trellis_by: 'row',
        cleanup: 'subgauge0',
        w: 300,
        h: 200,
        value: 30,
      }),
      containerA
    );
    drawRadial(
      makeBaseProps({
        trellis_by: 'row',
        cleanup: 'subgauge1',
        w: 300,
        h: 200,
        value: 60,
      }),
      containerB
    );

    expect(containerA.querySelectorAll('svg')).toHaveLength(1);
    expect(containerB.querySelectorAll('svg')).toHaveLength(1);

    // Updating subgauge0 to null clears only subgauge0, leaving subgauge1 intact.
    drawRadial(
      makeBaseProps({
        trellis_by: 'row',
        cleanup: 'subgauge0',
        w: 300,
        h: 200,
        value: null,
      }),
      containerA
    );

    expect(containerA.querySelectorAll('svg')).toHaveLength(0);
    expect(containerB.querySelectorAll('svg')).toHaveLength(1);
    expect(containerB.querySelector('svg').getAttribute('width')).toBe('300');
    expect(containerB.querySelector('svg').getAttribute('height')).toBe('200');
  });
});
