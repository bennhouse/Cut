import type { MenuItemConstructorOptions } from 'electron';
import type { CSSProperties, ClipboardEvent, Dispatch, SubmitEvent, KeyboardEvent, SetStateAction } from 'react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SfEllipsisCircle, SfFrameBack, SfFrameForward, SfKey, SfKeyFill, SfPause, SfPlay, SfThumbnails, SfThumbnailsOn, SfVideoEnd, SfVideoStart, SfWaveform, SfWaveformOn } from './icons';
// import useTraceUpdate from 'use-trace-update';
import invariant from 'tiny-invariant';

import { dangerColor } from './colors';
import SegmentCutpointButton from './components/SegmentCutpointButton';
import SetCutpointButton from './components/SetCutpointButton';

import { mirrorTransform } from './util';
import { errorToast } from './swal';
import { UserFacingError } from '../errors';
import { isExactTimecodeMatch } from './util/duration';
import useUserSettings from './hooks/useUserSettings';
import useActionTitle from './hooks/useActionTitle';
import { askForPlaybackRate, checkAppPath } from './dialogs';
import type { FormatTimecode, GetFrameCount, ParseTimecode, PlaybackMode, SegmentColorIndex, SegmentToExport, StateSegment } from './types';
import type { WaveformMode } from '../../common/types';
import type { Frame } from './ffmpeg';
import mainApi from './mainApi';

const { Menu, getCurrentWindow } = window.require('@electron/remote');


const zoomOptions = Array.from({ length: 13 }, (_unused, z) => 2 ** z);

const leftRightWidth = 100;



// eslint-disable-next-line react/display-name
const CutTimeInput = memo(({ disabled, cutTime, setCutTime, startTimeOffset, seekAbs, currentCutSeg, isStart, formatTimecode, parseTimecode }: {
  disabled: boolean,
  darkMode: boolean,
  cutTime: number | undefined,
  setCutTime: (type: 'start' | 'end', v: number | undefined) => void,
  startTimeOffset: number,
  seekAbs: (a: number) => void,
  currentCutSeg: StateSegment | undefined,
  isStart?: boolean,
  formatTimecode: FormatTimecode,
  parseTimecode: ParseTimecode,
}) => {
  const { t } = useTranslation();
  const { timecodeFormat } = useUserSettings();

  const [cutTimeManual, setCutTimeManual] = useState<string>();
  const [error, setError] = useState<boolean>(false);
  const skipCommitOnBlurRef = useRef(false);

  // Clear manual overrides if upstream cut time has changed
  useEffect(() => {
    // todo
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCutTimeManual(undefined);
    setError(false);
  }, [currentCutSeg?.segId, currentCutSeg?.start, currentCutSeg?.end]);

  const isCutTimeManualSet = cutTimeManual !== undefined;


  const setTime = useCallback((timeWithOffset: number | undefined, seek: boolean) => {
    // Note: If we get an error from setCutTime, remain in the editing state (cutTimeManual)
    // https://github.com/mifi/lossless-cut/issues/988

    if (timeWithOffset == null) { // clear time
      invariant(!isStart);
      setCutTime('end', undefined);
    } else {
      const timeWithoutOffset = Math.max(timeWithOffset - startTimeOffset, 0);
      setCutTime(isStart ? 'start' : 'end', timeWithoutOffset);
      if (seek) seekAbs(timeWithoutOffset);
    }
    setCutTimeManual(undefined);
    setError(false);
  }, [isStart, seekAbs, setCutTime, startTimeOffset]);

  const isEmptyEndTime = useCallback((v: string | undefined) => !isStart && v?.trim() === '', [isStart]);

  const parseAndSetCutTime = useCallback((text: string, seek = true) => {
    if (isEmptyEndTime(text)) {
      setTime(undefined, seek); // clear time
      return true;
    }

    // Don't proceed if not a valid time value
    const timeWithOffset = parseTimecode(text);
    if (timeWithOffset === undefined || !Number.isFinite(timeWithOffset)) return false;

    setTime(timeWithOffset, seek);
    return true;
  }, [isEmptyEndTime, parseTimecode, setTime]);

  const handleSubmit = useCallback((e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      if (cutTimeManual != null && !parseAndSetCutTime(cutTimeManual)) return;

      // release focus, so that keyboard shortcuts work again https://github.com/mifi/lossless-cut/issues/2942
      skipCommitOnBlurRef.current = true; // already committed
      e.currentTarget.querySelector('input')?.blur();
    } catch (err) {
      console.warn('Cannot submit cut time', err);
      setError(true);
    }
  }, [cutTimeManual, parseAndSetCutTime]);

  const handleCutTimeInput = useCallback((text: string) => {
    try {
      // In frame count mode, every prefix of a number is also a valid frame number (typing 123 would commit 1, 12, 123), so wait for enter/blur
      if ((timecodeFormat !== 'frameCount' && isExactTimecodeMatch(text, parseTimecode, formatTimecode)) || isEmptyEndTime(text)) {
        parseAndSetCutTime(text);
        return;
      }
    } catch (err) {
      console.warn(err);
      setError(true);
    }

    // else or if error, just set manual value, to make sure it doesn't jump to end https://github.com/mifi/lossless-cut/issues/988#issuecomment-3475870072
    setCutTimeManual(text);
  }, [formatTimecode, isEmptyEndTime, parseAndSetCutTime, parseTimecode, timecodeFormat]);

  const handleInputKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    // escape cancels the edit instead of committing it on blur
    if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
      skipCommitOnBlurRef.current = true;
      e.currentTarget.blur();
    }
  }, []);

  const handleInputBlur = useCallback(() => {
    const skipCommit = skipCommitOnBlurRef.current;
    skipCommitOnBlurRef.current = false;
    if (!skipCommit) {
      // keep the text if the whole window lost focus (e.g. switching app to copy a timecode). Focus will be restored to the input
      if (!document.hasFocus()) return;

      // commit input when focus is lost (e.g. clicking elsewhere), so that it's not silently lost. Don't seek, because that would override where the user clicked
      if (cutTimeManual != null) {
        try {
          if (!parseAndSetCutTime(cutTimeManual, false)) {
            setError(true); // keep the text, so the user can see and fix it
            return;
          }
        } catch (err) {
          console.warn('Cannot set cut time on blur', err);
          if (err instanceof UserFacingError) errorToast(err.message);
          setError(true);
          return;
        }
      }
    }
    setCutTimeManual(undefined);
    setError(false);
  }, [cutTimeManual, parseAndSetCutTime]);

  const pasteCutTime = useCallback((text: string) => {
    try {
      setCutTimeManual(text);
      parseAndSetCutTime(text);
      setError(false);
    } catch (err) {
      console.warn(err);
      setError(true);
    }
  }, [parseAndSetCutTime]);

  const handleCutTimePaste = useCallback((e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    pasteCutTime(e.clipboardData.getData('Text'));
  }, [pasteCutTime]);

  const handleContextMenu = useCallback(async () => {
    const text = await mainApi.readClipboardText();
    if (text) pasteCutTime(text);
  }, [pasteCutTime]);

  // Cut: only the timecode, no box (the user's choice): plain 13 pt digits in the text colour; a faint
  // fill appears only while it is being edited (suite.css .s-timecode)
  const style = useMemo<CSSProperties>(() => ({
    marginLeft: isStart ? 0 : 4,
    marginRight: isStart ? 4 : 0,
    color: error ? dangerColor : undefined,
  }), [error, isStart]);

  function renderValue() {
    if (isCutTimeManualSet) return cutTimeManual;
    if (cutTime == null) return formatTimecode({ seconds: 0 }); // marker, see https://github.com/mifi/lossless-cut/issues/2590
    return formatTimecode({ seconds: cutTime + startTimeOffset });
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        className="s-timecode"
        disabled={disabled}
        style={style}
        type="text"
        title={t(isStart ? 'Manually input current segment\'s start time' : 'Manually input current segment\'s end time')}
        onChange={(e) => handleCutTimeInput(e.target.value)}
        onPaste={handleCutTimePaste}
        onBlur={handleInputBlur}
        onKeyDown={handleInputKeyDown}
        onContextMenu={handleContextMenu}
        value={renderValue()}
      />
    </form>
  );
});

function BottomBar({
  zoom, setZoom,
  isRotationSet, rotation, increaseRotation, cleanupFilesDialog,
  onExportWithOptionsPress, hasVideo,
  seekAbs, currentCutSeg, setCutStart, setCutEnd,
  jumpTimelineStart, jumpTimelineEnd, jumpCutEnd, jumpCutStart, startTimeOffset, setCutTime,
  playing, shortStep, togglePlay, toggleLoopSelectedSegments, hasAudio,
  keyframesEnabled, toggleShowKeyframes, seekClosestKeyframe, detectedFps, isFileOpened,
  darkMode,
  toggleShowThumbnails, toggleWaveformMode, waveformMode, showThumbnails,
  outputPlaybackRate, setOutputPlaybackRate,
  formatTimecode, parseTimecode, playbackRate,
  currentFrame,
}: {
  zoom: number,
  setZoom: (fn: (z: number) => number) => void,
  timelineToggleComfortZoom: () => void,
  isRotationSet: boolean,
  rotation: number,
  areWeCutting: boolean,
  increaseRotation: () => void,
  cleanupFilesDialog: () => void,
  captureSnapshot: () => void,
  onExportPress: () => void,
  onExportWithOptionsPress: () => void,
  segmentsToExport: SegmentToExport[],
  hasVideo: boolean,
  seekAbs: (a: number) => void,
  currentSegIndexSafe: number,
  cutSegments: StateSegment[],
  currentCutSeg: StateSegment | undefined,
  setCutStart: () => void,
  setCutEnd: () => void,
  setCurrentSegIndex: Dispatch<SetStateAction<number>>,
  jumpTimelineStart: () => void,
  jumpTimelineEnd: () => void,
  jumpCutEnd: () => void,
  jumpCutStart: () => void,
  startTimeOffset: number,
  setCutTime: (type: 'start' | 'end', v: number | undefined) => void,
  playing: boolean,
  shortStep: (a: number) => void,
  togglePlay: () => void,
  toggleLoopSelectedSegments: () => void,
  hasAudio: boolean,
  keyframesEnabled: boolean,
  toggleShowKeyframes: () => void,
  seekClosestKeyframe: (a: number) => void,
  detectedFps: number | undefined,
  isFileOpened: boolean,
  selectedSegments: SegmentColorIndex[],
  darkMode: boolean,
  toggleShowThumbnails: () => void,
  toggleWaveformMode: () => void,
  waveformMode: WaveformMode | undefined,
  showThumbnails: boolean,
  outputPlaybackRate: number,
  setOutputPlaybackRate: (v: number) => void,
  formatTimecode: FormatTimecode,
  parseTimecode: ParseTimecode,
  playbackRate: number,
  currentFrame: Frame | undefined,
  playbackMode: PlaybackMode | undefined,
  displayTime: number,
  fileDurationNonZero: number,
  getFrameCount: GetFrameCount,
}) {
  const { t } = useTranslation();

  const { invertCutSegments, setInvertCutSegments, simpleMode } = useUserSettings();
  const actionTitle = useActionTitle();

  const rotationStr = `${rotation}°`;

  useEffect(() => {
    checkAppPath();
  }, []);

  const handleChangePlaybackRateClick = useCallback(async () => {
    const newRate = await askForPlaybackRate({ detectedFps, outputPlaybackRate });
    if (newRate != null) setOutputPlaybackRate(newRate);
  }, [detectedFps, outputPlaybackRate, setOutputPlaybackRate]);

  const playbackRateRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Cut: Studio Matte: a neutral flash that never changes size, no colours
    playbackRateRef.current?.animate([{ color: 'var(--m-strong)', backgroundColor: 'rgba(255, 255, 255, 0.12)' }, {}], { duration: 220 });
  }, [playbackRate]);

  // Cut: what was on the old second row (zoom, speed, rotation, snapshot format, loop, keep/discard,
  // clean up) as a native menu, the macOS way; the export with its options sheet too
  const { captureFormat, setCaptureFormat } = useUserSettings();
  const openOptionsMenu = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.blur();
    const template: MenuItemConstructorOptions[] = [
      { label: t('Export with Options…'), click: () => onExportWithOptionsPress() },
      { type: 'separator' },
      { label: t('Keep Selected Segments'), type: 'radio', checked: !invertCutSegments, click: () => setInvertCutSegments(false) },
      { label: t('Discard Selected Segments'), type: 'radio', checked: invertCutSegments, click: () => setInvertCutSegments(true) },
      { type: 'separator' },
      { label: t('Zoom'), submenu: zoomOptions.map((val) => ({ label: `${val}×`, type: 'radio' as const, checked: Math.floor(zoom) === val, click: () => setZoom(() => val) })) },
      { label: detectedFps != null ? `${t('Change Frame Rate…')} (${(detectedFps * outputPlaybackRate).toFixed(3)})` : t('Change Frame Rate…'), click: () => { handleChangePlaybackRateClick(); } },
      ...(hasVideo ? [{ label: isRotationSet ? `${t('Rotate Output')} (${rotationStr})` : t('Rotate Output'), checked: isRotationSet, type: 'checkbox' as const, click: () => increaseRotation() }] : []),
      { type: 'separator' },
      { label: t('Snapshot Format'), submenu: (['jpeg', 'png', 'webp'] as const).map((f) => ({ label: f.toUpperCase(), type: 'radio' as const, checked: captureFormat === f, click: () => setCaptureFormat(f) })) },
      { label: t('Play Selected Segments in a Loop'), click: () => toggleLoopSelectedSegments() },
      { type: 'separator' },
      { label: t('Close File and Clean Up…'), click: () => cleanupFilesDialog() },
    ];
    Menu.buildFromTemplate(template).popup({ window: getCurrentWindow(), x: Math.round(rect.left), y: Math.round(rect.bottom + 4) });
  }, [captureFormat, cleanupFilesDialog, detectedFps, handleChangePlaybackRateClick, hasVideo, increaseRotation, invertCutSegments, isRotationSet, onExportWithOptionsPress, outputPlaybackRate, rotationStr, setCaptureFormat, setInvertCutSegments, setZoom, t, toggleLoopSelectedSegments, zoom]);

  const currentCutSegOrDefault = useMemo(() => currentCutSeg ?? { segColorIndex: 0 }, [currentCutSeg]);

  // Cut: every control of the row is a borderless 13 pt symbol in the text colour (grey when the window is
  // inactive, tertiary when unusable), Play/Pause a 17 pt large one like CD's: no circle, no blue, no
  // boxes in the segment's colour. A toggle that is on shows the filled symbol (Pick).
  const symbol = 'var(--s-symbol-body)';
  // the keys beside the time fields: in the text colour on a keyframe, secondary between keyframes
  const onKeyframe = currentFrame?.keyframe ? 'var(--s-tone)' : 'var(--s-tone-2)';
  const iconButton = (Glyph: typeof SfKey, title: string, onClick: () => void, extra?: { pressed?: boolean, style?: CSSProperties }) => (
    <button
      type="button"
      className="s-icon-button s-body-symbol"
      title={title}
      aria-label={title}
      aria-pressed={extra?.pressed}
      style={extra?.style}
      onClick={(e) => { e.currentTarget.blur(); onClick(); }}
    >
      <Glyph size={symbol} />
    </button>
  );

  return (
      <div className={`no-user-select${isFileOpened ? '' : ' s-controls-off'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', flexBasis: leftRightWidth, paddingLeft: 6 }}>
          {!simpleMode && (
            <>
              {hasAudio && iconButton(waveformMode != null ? SfWaveformOn : SfWaveform, actionTitle(t('Show waveform'), 'toggleWaveformMode'), () => toggleWaveformMode(), { pressed: waveformMode != null })}
              {hasVideo && (
                <>
                  {iconButton(showThumbnails ? SfThumbnailsOn : SfThumbnails, actionTitle(t('Show thumbnails'), 'toggleShowThumbnails'), toggleShowThumbnails, { pressed: showThumbnails })}
                  {iconButton(keyframesEnabled ? SfKeyFill : SfKey, actionTitle(t('Show keyframes'), 'toggleShowKeyframes'), toggleShowKeyframes, { pressed: keyframesEnabled })}
                </>
              )}
            </>
          )}
        </div>

        <div style={{ flexGrow: 1 }} />

        {!simpleMode && (
          <>
            {iconButton(SfVideoStart, actionTitle(t('Jump to start of video'), 'jumpTimelineStart'), jumpTimelineStart)}


            <SegmentCutpointButton currentCutSeg={currentCutSeg} side="start" onClick={jumpCutStart} title={actionTitle(t('Jump to current segment\'s start time'), 'jumpCutStart')} />
          </>
        )}

        <SetCutpointButton currentCutSeg={currentCutSegOrDefault} side="start" onClick={setCutStart} title={actionTitle(t('Start current segment at current time'), 'setCutStart')} style={{ marginRight: 4 }} />

        {!simpleMode && <CutTimeInput disabled={!isFileOpened} darkMode={darkMode} currentCutSeg={currentCutSeg} startTimeOffset={startTimeOffset} seekAbs={seekAbs} cutTime={currentCutSeg?.start} setCutTime={setCutTime} isStart formatTimecode={formatTimecode} parseTimecode={parseTimecode} />}

        {keyframesEnabled && iconButton(SfKey, actionTitle(t('Seek previous keyframe'), 'seekBackwardsKeyframe'), () => seekClosestKeyframe(-1), { style: { transform: mirrorTransform, marginLeft: 4, color: onKeyframe } })}

        {!simpleMode && iconButton(SfFrameBack, actionTitle(t('One frame back'), 'seekPreviousFrame'), () => shortStep(-1), { style: { marginLeft: keyframesEnabled ? 0 : 4 } })}

        <button
          type="button"
          className="s-icon-button"
          title={actionTitle(t('Play/pause'), 'togglePlayResetSpeed')}
          aria-label={playing ? t('Pause') : t('Play')}
          onClick={(e) => { e.currentTarget.blur(); togglePlay(); }}
          style={{ padding: '2px 6px' }}
        >
          {playing ? <SfPause size="var(--s-symbol-toolbar)" /> : <SfPlay size="var(--s-symbol-toolbar)" />}
        </button>

        {!simpleMode && iconButton(SfFrameForward, actionTitle(t('One frame forward'), 'seekNextFrame'), () => shortStep(1), { style: { marginRight: keyframesEnabled ? 0 : 4 } })}

        {keyframesEnabled && iconButton(SfKey, actionTitle(t('Seek next keyframe'), 'seekForwardsKeyframe'), () => seekClosestKeyframe(1), { style: { marginRight: 4, color: onKeyframe } })}

        {!simpleMode && <CutTimeInput disabled={!isFileOpened} darkMode={darkMode} currentCutSeg={currentCutSeg} startTimeOffset={startTimeOffset} seekAbs={seekAbs} cutTime={currentCutSeg?.end} setCutTime={setCutTime} formatTimecode={formatTimecode} parseTimecode={parseTimecode} />}

        <SetCutpointButton currentCutSeg={currentCutSeg} side="end" onClick={setCutEnd} title={actionTitle(t('End current segment at current time'), 'setCutEnd')} style={{ marginLeft: 4 }} />

        {!simpleMode && (
          <>
            <SegmentCutpointButton currentCutSeg={currentCutSeg} side="end" onClick={jumpCutEnd} title={actionTitle(t('Jump to current segment\'s end time'), 'jumpCutEnd')} />


            {iconButton(SfVideoEnd, actionTitle(t('Jump to end of video'), 'jumpTimelineEnd'), jumpTimelineEnd)}
          </>
        )}

        <div style={{ flexGrow: 1 }} />

        <div style={{ flexBasis: leftRightWidth, display: 'flex', justifyContent: 'flex-end', paddingRight: 6 }}>
          {isFileOpened && (
            <button type="button" className="s-icon-button s-body-symbol" onClick={openOptionsMenu} title={t('More options')} aria-label={t('More options')}>
              <SfEllipsisCircle size={symbol} />
            </button>
          )}
        </div>
      </div>

  );
}

export default memo(BottomBar);
