import type { CSSProperties } from 'react';
import { SfSetEnd, SfSetStart } from '../icons';

import SegmentCutpointButton from './SegmentCutpointButton';
import type { SegmentColorIndex } from '../types';

// Cut: |← sets the segment's start at the current time, →| its end
const SetCutpointButton = ({ currentCutSeg, side, title, onClick, style }: {
  currentCutSeg: SegmentColorIndex | undefined,
  side: 'start' | 'end',
  title?: string,
  onClick?: () => void,
  style?: CSSProperties,
}) => (
  <SegmentCutpointButton currentCutSeg={currentCutSeg} side={side} Icon={side === 'start' ? SfSetStart : SfSetEnd} onClick={onClick} title={title} style={style} />
);

export default SetCutpointButton;
