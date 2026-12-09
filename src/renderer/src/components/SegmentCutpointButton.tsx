import type { CSSProperties } from 'react';
import type { FaStepForward } from '../icons';
import { SfSegmentEnd, SfSegmentStart } from '../icons';

import type { SegmentColorIndex } from '../types';

// Cut: a plain 13 pt symbol like every other control of the transport row (Pick, CD): no box in the
// segment's colour. With onClick it is a borderless button, without (Keyboard Shortcuts) only the glyph.
const SegmentCutpointButton = ({ side, Icon, onClick, title, style }: {
  currentCutSeg?: SegmentColorIndex | undefined,
  side: 'start' | 'end',
  Icon?: typeof FaStepForward,
  onClick?: (() => void) | undefined,
  title?: string | undefined,
  style?: CSSProperties | undefined,
}) => {
  const Glyph = Icon ?? (side === 'start' ? SfSegmentStart : SfSegmentEnd);
  if (onClick == null) return <Glyph size="var(--s-symbol-body)" {...(title != null && { title })} {...(style != null && { style })} />;
  return (
    <button type="button" className="s-icon-button s-body-symbol" title={title} aria-label={title} onClick={(e) => { e.currentTarget.blur(); onClick(); }} style={style}>
      <Glyph size="var(--s-symbol-body)" />
    </button>
  );
};

export default SegmentCutpointButton;
