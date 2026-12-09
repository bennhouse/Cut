import { memo, useCallback, useMemo } from 'react';
import type { MotionStyle } from 'motion/react';
import { motion, AnimatePresence } from 'motion/react';
import { FaSave, FaTrashAlt } from './icons';

import useUserSettings from './hooks/useUserSettings';
import type { FormatTimecode, StateSegment } from './types';


const markerButtonStyle: React.CSSProperties = { fontSize: 10, minWidth: 0, letterSpacing: '-.1em', color: 'var(--m-strong)' };

function Marker({
  seg, segNum, isActive, selected, onClick, getTimePercent, formatTimecode,
}: {
  seg: StateSegment,
  segNum: number,
  isActive: boolean,
  selected: boolean,
  onClick: () => void,
  getTimePercent: (a: number) => string,
  formatTimecode: FormatTimecode,
}) {
  const { prefersReducedMotion, springAnimation } = useUserSettings();

  // Cut: Studio Matte: neutral pins (the colour stays in the video), a raised disc, strong edge when current
  const pinColor = isActive ? 'var(--m-raised-hover)' : 'var(--m-raised)';

  const title = useMemo(() => {
    const parts = [formatTimecode({ seconds: seg.start, shorten: true })];
    if (seg.name) parts.push(seg.name);
    return parts.join(' ');
  }, [formatTimecode, seg.start, seg.name]);

  const style = useMemo<MotionStyle>(() => ({
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: getTimePercent(seg.start),
    width: 2,
    marginLeft: -1,
    overflow: 'visible',
    backgroundColor: 'var(--gray-12)',
  }), [getTimePercent, seg.start]);

  const borderColor = useMemo(() => {
    if (isActive) return 'var(--m-strong)';
    return 'var(--m-line-strong)';
  }, [isActive]);

  const segNumStyle = useMemo<React.CSSProperties>(() => ({
    borderRadius: '50%', backgroundColor: pinColor, width: 14, height: 14, marginLeft: -7, flexShrink: 0, textAlign: 'center', border: `1px solid ${borderColor}`,
  }), [pinColor, borderColor]);

  return (
    <motion.div
      style={style}
      layout={!prefersReducedMotion}
      transition={springAnimation}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: selected ? 1 : 0.5, scale: 1 }}
      exit={{ opacity: 0, scale: 0 }}
      title={title}
    >
      <div style={segNumStyle}>
        <div
          style={markerButtonStyle}
          role="button"
          onClick={() => onClick()}
        >
          {segNum + 1}
        </div>
      </div>
    </motion.div>
  );
}

function Segment({
  seg, segNum, isActive, selected, onClick, getTimePercent, formatTimecode, invertCutSegments,
}: {
  seg: Omit<StateSegment, 'end'> & { end: number },
  segNum: number,
  isActive: boolean,
  selected: boolean,
  onClick: () => void,
  getTimePercent: (a: number) => string,
  formatTimecode: FormatTimecode,
  invertCutSegments: boolean,
}) {
  const { prefersReducedMotion, springAnimation } = useUserSettings();
  const { name } = seg;

  // Cut: Studio Matte timeline (§9): neutral segments, the colour stays in the video. The current segment
  // is delimited by sharp In/Out handles in strong (6 pt, corners 3); the others by a 1 pt lineStrong edge.
  const border = useMemo(() => {
    if (isActive) {
      return {
        horizontal: '1px solid var(--m-line-strong)',
        vertical: '6px solid var(--m-strong)',
      };
    }
    return {
      horizontal: '1px solid transparent',
      vertical: '1px solid var(--m-line-strong)',
    };
  }, [isActive]);

  // white fills that overlap readably: current 16 %, selected 10 %, not exported 4 %
  const backgroundColor = useMemo(() => {
    if (invertCutSegments || !selected) return 'rgba(255, 255, 255, 0.04)';
    if (isActive) return 'rgba(255, 255, 255, 0.16)';
    return 'rgba(255, 255, 255, 0.10)';
  }, [invertCutSegments, isActive, selected]);

  const vertBorderRadius = 3;

  const title = useMemo(() => {
    const parts = [
      formatTimecode({ seconds: seg.start, shorten: true }),
      `- ${formatTimecode({ seconds: seg.end, shorten: true })}`,
    ];
    if (name) parts.push(name);
    return parts.join(' ');
  }, [formatTimecode, name, seg.end, seg.start]);

  const wrapperStyle = useMemo<MotionStyle>(() => {
    const cutSectionWidth = getTimePercent(seg.end - seg.start);
    return {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: getTimePercent(seg.start),
      width: cutSectionWidth,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      originX: 0,
      boxSizing: 'border-box',
      color: 'var(--m-strong)',
      overflow: 'hidden',

      borderLeft: border.vertical,
      borderTopLeftRadius: vertBorderRadius,
      borderBottomLeftRadius: vertBorderRadius,

      borderRight: border.vertical,
      borderTopRightRadius: vertBorderRadius,
      borderBottomRightRadius: vertBorderRadius,

      borderTop: border.horizontal,
      borderBottom: border.horizontal,
    };
  }, [getTimePercent, seg.end, seg.start, border]);

  return (
    <motion.div
      style={wrapperStyle}
      layout={!prefersReducedMotion}
      transition={springAnimation}
      initial={{ opacity: 0, scaleX: 0 }}
      animate={{ opacity: 1, scaleX: 1, backgroundColor }}
      exit={{ opacity: 0, scaleX: 0 }}
      role="button"
      onClick={onClick}
      title={title}
    >
      <div style={{ alignSelf: 'flex-start', flexShrink: 0, fontSize: 10, minWidth: 0, letterSpacing: '-.1em' }}>{segNum + 1}</div>

      <AnimatePresence>
        {invertCutSegments && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            style={{ flexShrink: 1 }}
          >
            <FaTrashAlt style={{ display: 'block', width: '100%', minWidth: '.4em', color: 'var(--m-soft)', marginRight: '.1em' }} />
          </motion.div>
        )}
        {!invertCutSegments && !seg.name && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            style={{ flexShrink: 1 }}
          >
            <FaSave style={{ display: 'block', width: '100%', minWidth: '.4em', color: 'var(--m-soft)', marginRight: '.1em' }} />
          </motion.div>
        )}
      </AnimatePresence>

      {name && <div style={{ flexBasis: 4, flexShrink: 1 }} />}

      {name && <div style={{ flexShrink: 1, fontSize: 11, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap' }}>{name}</div>}

      <div style={{ flexGrow: 1 }} />
    </motion.div>
  );
}

function SegmentOrMarker({
  seg, fileDurationNonZero, isActive, segNum, onSegClick, invertCutSegments, formatTimecode, selected,
} : {
  seg: StateSegment,
  fileDurationNonZero: number,
  isActive: boolean,
  segNum: number,
  onSegClick: (a: number) => void,
  invertCutSegments: boolean,
  formatTimecode: FormatTimecode,
  selected: boolean,
}) {
  const getTimePercent = (t: number) => `${(t / fileDurationNonZero) * 100}%`;

  const onThisSegClick = useCallback(() => onSegClick(segNum), [onSegClick, segNum]);

  if (seg.end != null) {
    return <Segment seg={seg as Omit<StateSegment, 'end'> & { end: number }} segNum={segNum} selected={selected} isActive={isActive} onClick={onThisSegClick} getTimePercent={getTimePercent} formatTimecode={formatTimecode} invertCutSegments={invertCutSegments} />;
  }

  return (
    <Marker seg={seg} segNum={segNum} selected={selected} isActive={isActive} onClick={onThisSegClick} getTimePercent={getTimePercent} formatTimecode={formatTimecode} />
  );
}

export default memo(SegmentOrMarker);
