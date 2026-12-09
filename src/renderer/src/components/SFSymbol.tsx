// Cut: an SF Symbol, rendered from the system at build time (macos/make-symbols.swift) and drawn here
// as a CSS mask in the current text colour. It takes the props the react-icons components took
// (size, color, title, style, onClick…): the outer box gets the style (padding, background, borders),
// the inner one the glyph.
import type { CSSProperties, HTMLAttributes } from 'react';
import { createElement, memo } from 'react';

export type SFSymbolProps = Omit<HTMLAttributes<HTMLSpanElement>, 'color'> & {
  size?: string | number,
  color?: string,
  title?: string,
};

const innerStyle = (name: string): CSSProperties => {
  const url = `url("./symbols/${name}.png")`;
  return {
    // the image is an 80-unit square whose middle 64 units are the 1em box (macos/make-symbols.swift)
    display: 'block',
    position: 'absolute',
    inset: '-12.5%',
    pointerEvents: 'none',
    backgroundColor: 'currentColor',
    maskImage: url,
    maskSize: 'contain',
    maskPosition: 'center',
    maskRepeat: 'no-repeat',
    WebkitMaskImage: url,
    WebkitMaskSize: 'contain',
    WebkitMaskPosition: 'center',
    WebkitMaskRepeat: 'no-repeat',
  };
};

const glyphBox: CSSProperties = { display: 'block', position: 'relative', width: '100%', height: '100%' };

export function sf(name: string) {
  const inner = innerStyle(name);
  function Symbol({ size, color, style, title, ...rest }: SFSymbolProps) {
    const dim = size ?? '1em';
    return createElement(
      'span',
      {
        role: 'img',
        'aria-label': title,
        title,
        ...rest,
        className: rest.className ? `sfsym ${rest.className}` : 'sfsym',
        style: { display: 'inline-block', boxSizing: 'content-box', width: dim, height: dim, flexShrink: 0, lineHeight: 0, ...(color != null && { color }), ...style },
      },
      createElement('span', { style: glyphBox }, createElement('span', { style: inner })),
    );
  }
  Symbol.displayName = `SFSymbol(${name})`;
  return memo(Symbol);
}
