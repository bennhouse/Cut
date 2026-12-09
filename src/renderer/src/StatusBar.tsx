import type { CSSProperties, ReactNode, ChangeEvent } from 'react';
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { nanoid } from 'nanoid';

import { SfFolder, SfLockFill, SfLockOpen } from './icons';
import Select from './components/Select';
import ExportModeButton from './components/ExportModeButton';
import useUserSettings from './hooks/useUserSettings';
import useActionTitle from './hooks/useActionTitle';
import { withBlur } from './util';
import { basename } from './util/path';
import { formatDuration } from './util/duration';
import { DirectoryAccessDeclinedError } from '../errors';
import styles from './StatusBar.module.css';

const { stat } = window.require('node:fs/promises');
const { webUtils } = window.require('electron');

const chooseFolderValue = nanoid();

// Cut: the window's status bar, as in Morphit (37 pt, a hairline above): on the left the time and
// what will be exported; on the right where, how and in which format (borderless pop-ups that open
// native menus), and the proxy choice when the file has one.
function StatusBar({
  isFileOpened,
  timecode,
  numSegments,
  numSegmentsToExport,
  durationToExport,
  hasProxy,
  renderOutFmt,
  selectedSegments,
  isCustomFormatSelected,
  fileFormat,
}: {
  isFileOpened: boolean,
  timecode: ReactNode,
  numSegments: number,
  numSegmentsToExport: number,
  durationToExport: number,
  hasProxy: boolean,
  renderOutFmt: (style: CSSProperties, plain?: boolean) => ReactNode,
  selectedSegments: unknown[],
  isCustomFormatSelected: boolean,
  fileFormat: string | undefined,
}) {
  const { t } = useTranslation();
  const actionTitle = useActionTitle();
  const { customOutDir, setCustomOutDir, recentCustomOutDirs, changeOutDir, ensureWritableOutDirWithFilePath, previewProxy, setPreviewProxy, outFormatLocked, setOutFormatLocked, simpleMode } = useUserSettings();

  const onFolderChange = useCallback(async (e: ChangeEvent<HTMLSelectElement>) => {
    const { value } = e.target;
    e.target.blur();
    if (value === chooseFolderValue) {
      await changeOutDir();
      return;
    }
    const newOutDir = value === '' ? undefined : value;
    try {
      await ensureWritableOutDirWithFilePath({ outDir: newOutDir });
      setCustomOutDir(newOutDir);
    } catch (err) {
      if (err instanceof DirectoryAccessDeclinedError) return;
      throw err;
    }
  }, [changeOutDir, ensureWritableOutDirWithFilePath, setCustomOutDir]);

  const recents = useMemo(() => recentCustomOutDirs.filter((dir) => dir !== customOutDir), [customOutDir, recentCustomOutDirs]);

  // a folder dropped on the folder pop-up becomes the output folder https://github.com/mifi/lossless-cut/issues/2147
  const folderRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    async function onDrop(ev: DragEvent) {
      ev.preventDefault();
      if (!ev.dataTransfer) return;
      const paths = [...ev.dataTransfer.files].map((f) => webUtils.getPathForFile(f));
      const [firstPath] = paths;
      if (paths.length === 1 && firstPath && (await stat(firstPath)).isDirectory()) setCustomOutDir(firstPath);
    }
    const element = folderRef.current;
    element?.addEventListener('drop', onDrop);
    return () => element?.removeEventListener('drop', onDrop);
  }, [setCustomOutDir]);

  const onFormatLockClick = useCallback(() => setOutFormatLocked((v) => (v ? undefined : fileFormat)), [fileFormat, setOutFormatLocked]);

  function renderSummary() {
    if (numSegmentsToExport === 0) return t('Whole file');
    const duration = formatDuration({ seconds: durationToExport, shorten: true });
    if (numSegmentsToExport === numSegments) return `${numSegments === 1 ? t('1 segment') : t('{{n}} segments', { n: numSegments })} · ${duration}`;
    return `${t('{{selected}} of {{total}} segments', { selected: numSegmentsToExport, total: numSegments })} · ${duration}`;
  }

  return (
    <div className={`no-user-select s-callout ${styles['bar']}`}>
      {isFileOpened && (
        <>
          <span className={`s-digits ${styles['time']}`}>{timecode}</span>
          <span className={`s-line ${styles['summary']}`}>{renderSummary()}</span>
        </>
      )}

      <span style={{ flexGrow: 1 }} />

      {isFileOpened && hasProxy && (
        <Select
          plain
          label={t(previewProxy ? 'Proxy' : 'Original')}
          value={previewProxy ? 'proxy' : 'original'}
          onChange={withBlur((e) => setPreviewProxy(e.target.value === 'proxy'))}
          title={actionTitle(t('Show the proxy or the original. The export always uses the original.'), 'toggleProxy')}
        >
          <option value="original">{t('Original')}</option>
          <option value="proxy">{t('Proxy')}</option>
        </Select>
      )}

      <span ref={folderRef} style={{ display: 'inline-flex' }}>
        <Select
          plain
          label={(
            <span className={styles['folder']}>
              <SfFolder size="var(--s-symbol-callout)" />
              <span className="s-line">{customOutDir ? basename(customOutDir) : t('Next to original')}</span>
            </span>
          )}
          value={customOutDir ?? ''}
          onChange={onFolderChange}
          title={customOutDir ? `${t('Exported files go to')} ${customOutDir}` : t('Exported files go next to the original')}
        >
          <option value="">{t('Next to original')}</option>
          {customOutDir != null && <option value={customOutDir}>{customOutDir}</option>}
          {recents.map((dir) => <option key={dir} value={dir}>{dir}</option>)}
          <option value={chooseFolderValue}>{t('Choose folder…')}</option>
        </Select>
      </span>

      {isFileOpened && renderOutFmt({}, true)}

      {!simpleMode && (isCustomFormatSelected || outFormatLocked) && (
        <button type="button" className="s-icon-button" aria-pressed={outFormatLocked != null} onClick={onFormatLockClick} title={t('Lock/unlock output format')} style={{ padding: '2px 3px' }}>
          {outFormatLocked != null ? <SfLockFill size="var(--s-symbol-callout)" /> : <SfLockOpen size="var(--s-symbol-callout)" />}
        </button>
      )}

      {isFileOpened && <ExportModeButton plain selectedSegments={selectedSegments} />}
    </div>
  );
}

export default memo(StatusBar);
