import { memo } from 'react';
import { motion } from 'motion/react';
import { FaTrashAlt, FaSave } from './icons';

import { saveColor } from './colors';
import useUserSettings from './hooks/useUserSettings';


function BetweenSegments({ start, end, fileDurationNonZero, invertCutSegments }: {
  start: number,
  end: number,
  fileDurationNonZero: number,
  invertCutSegments: boolean,
}) {
  const left = `${(start / fileDurationNonZero) * 100}%`;

  const { effectiveExportMode, prefersReducedMotion, springAnimation } = useUserSettings();

  return (
    <motion.div
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        pointerEvents: 'none',
        // Cut: Studio Matte (§9): the part left out is darkened with black 60 %
        background: 'rgba(0, 0, 0, 0.6)',
      }}
      initial={{
        left,
        width: '0%',
      }}
      animate={{
        left,
        width: `${((end - start) / fileDurationNonZero) * 100}%`,
      }}
      layout={!prefersReducedMotion}
      transition={springAnimation}
    >
      <div style={{ flexGrow: 1, borderBottom: '1px solid var(--m-line)', marginLeft: 5, marginRight: 5 }} />
      {/* https://github.com/mifi/lossless-cut/issues/2157 */}
      {effectiveExportMode !== 'segments_to_chapters' && (
        <>
          {invertCutSegments ? (
            <FaSave style={{ color: saveColor }} />
          ) : (
            <FaTrashAlt style={{ color: 'var(--m-quiet)' }} />
          )}
          <div style={{ flexGrow: 1, borderBottom: '1px solid var(--m-line)', marginLeft: 5, marginRight: 5 }} />
        </>
      )}
    </motion.div>
  );
}

export default memo(BetweenSegments);
