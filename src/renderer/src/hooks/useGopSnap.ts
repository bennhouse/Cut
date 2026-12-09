import { useCallback, useEffect, useState } from 'react';

import { readFrames } from '../ffmpeg';

// Cut: faster seeks while playing. Long-GOP camera files (Sony XAVC: a keyframe every 0.48 s, 4K
// 4:2:2 10-bit decoded in software) take 200-750 ms per seek, most of it decoding from the previous
// keyframe up to the target. While playing, exact frames don't matter, so a click on the timeline goes
// to the next keyframe instead (at most one GOP later), which plays almost at once.
// The GOP is read once per file from packet flags of the first seconds (no decoding); only a fixed GOP
// (all intervals equal within a frame, at most 1.5 s) is used; otherwise seeks stay exact.

interface Gop { first: number, interval: number }

export default function useGopSnap({ filePath, streamIndex }: { filePath: string | undefined, streamIndex: number | undefined }) {
  const [gop, setGop] = useState<Gop>();

  useEffect(() => {
    setGop(undefined);
    if (filePath == null || streamIndex == null) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const frames = await readFrames({ filePath, from: 0, to: 5, streamIndex });
        const keyframes = frames.filter((f) => f.keyframe).map((f) => f.time);
        if (cancelled || keyframes.length < 3 || frames.length < 2) return;
        const frameDuration = (frames.at(-1)!.time - frames[0]!.time) / (frames.length - 1);
        const intervals = keyframes.slice(1).map((t, i) => t - keyframes[i]!);
        const interval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
        const regular = intervals.every((d) => Math.abs(d - interval) <= frameDuration * 0.6);
        if (regular && interval > 0 && interval <= 1.5) setGop({ first: keyframes[0]!, interval });
      } catch (err) {
        console.warn('GOP detection failed', err);
      }
    })();
    return () => { cancelled = true; };
  }, [filePath, streamIndex]);

  // the next keyframe at or after the time (a hair before counts as at)
  const snapToNextKeyframe = useCallback((time: number) => {
    if (gop == null) return time;
    const n = Math.ceil((time - gop.first) / gop.interval - 0.02);
    return Math.max(gop.first, gop.first + n * gop.interval);
  }, [gop]);

  return { snapToNextKeyframe, gopDetected: gop != null };
}
