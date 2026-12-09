import color from 'color';
import invariant from 'tiny-invariant';

import type { SegmentColorIndex } from '../types';

// eslint-disable-next-line unicorn-js/prefer-https -- TODO fix (new rule in @mifi/lint-config)
// http://phrogz.net/css/distinct-colors.html
// Cut: the macOS system colours, in an order that keeps neighbours apart (blue last: no blue first segment).
const colorStrings = '#ff9f0a, #bf5af2, #30d158, #ff375f, #64d2ff, #ffd60a, #5e5ce6, #ff453a, #66d4cf, #ac8e68, #da8fff, #0a84ff'.split(',').map((str) => str.trim());
const colors = colorStrings.map((str) => color(str));

// Cut: "Full Black": no neon on black, saturation kept between 0.32 and 0.78 (Linee guida estetica.md §7)
function getColor(n: number) {
  const ret = colors[n % colors.length];
  invariant(ret != null);
  return ret.saturationl(Math.min(78, Math.max(32, ret.saturationl())));
}

export function getSegColor(seg: SegmentColorIndex | undefined) {
  if (!seg) {
    return color({
      h: 0,
      s: 0,
      v: 100,
    });
  }
  const { segColorIndex } = seg;

  return getColor(segColorIndex);
}
