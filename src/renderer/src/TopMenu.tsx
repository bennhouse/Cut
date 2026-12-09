import type { MouseEvent } from 'react';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import { SfCamera, SfPlus, SfShare, SfSidebarRight, SfTracks } from './icons';
import { withBlur, isMac } from './util';
import useActionTitle from './hooks/useActionTitle';
import styles from './TopMenu.module.css';
import { basename } from './util/path';


// Cut: the window's top bar (Studio Matte §5): the title (the open file, or "Cut") on the left, no app
// icon inside the app, borderless SF Symbol buttons on the right. Output folder,
// format, export mode and proxy are in the status bar (StatusBar.tsx); Settings is in the Cut menu (⌘,).
function TopMenu({
  filePath,
  hasVideo,
  numStreamsToCopy,
  numStreamsTotal,
  setStreamsSelectorShown,
  openFilesDialog,
  captureSnapshot,
  showRightBar,
  toggleSegmentsList,
  onExportPress,
  onExportWithOptionsPress,
}: {
  filePath: string | undefined,
  hasVideo: boolean,
  numStreamsToCopy: number,
  numStreamsTotal: number,
  setStreamsSelectorShown: (v: boolean) => void,
  openFilesDialog: () => void,
  captureSnapshot: () => void,
  showRightBar: boolean,
  toggleSegmentsList: () => void,
  onExportPress: () => void,
  onExportWithOptionsPress: () => void,
}) {
  const { t } = useTranslation();
  const actionTitle = useActionTitle();
  const isFileOpened = filePath != null;

  // ⌥-click: export with the options sheet
  const onExportClick = withBlur((e: MouseEvent<HTMLButtonElement>) => {
    if (e.altKey) onExportWithOptionsPress();
    else onExportPress();
  });

  return (
    <div className={`no-user-select ${styles['toolbar']}`} style={{ paddingLeft: isMac ? 94 : 14 }}>
      <div className={`s-title s-line ${styles['title']}`} title={filePath}>
        {isFileOpened ? basename(filePath) : 'Cut'}
      </div>

      <div style={{ flexGrow: 1 }} />

      <div className={styles['buttons']}>
        <button type="button" className="s-icon-button" onClick={withBlur(openFilesDialog)} title={actionTitle(t('Open'), 'openFilesDialog')} aria-label={t('Open')}>
          <SfPlus size="var(--s-symbol-toolbar)" />
        </button>

        <button type="button" className="s-icon-button" disabled={!isFileOpened} onClick={withBlur(() => setStreamsSelectorShown(true))} title={`${actionTitle(t('Tracks'), 'toggleStreamsSelector')} (${numStreamsToCopy}/${numStreamsTotal})`} aria-label={t('Tracks')}>
          <SfTracks size="var(--s-symbol-toolbar)" />
        </button>

        <button type="button" className="s-icon-button" disabled={!isFileOpened || !hasVideo} onClick={withBlur(captureSnapshot)} title={actionTitle(t('Capture frame'), 'captureSnapshot')} aria-label={t('Capture frame')}>
          <SfCamera size="var(--s-symbol-toolbar)" />
        </button>

        <button type="button" className="s-icon-button" disabled={!isFileOpened} onClick={withBlur(toggleSegmentsList)} title={actionTitle(t(showRightBar ? 'Hide sidebar' : 'Show sidebar'), 'toggleSegmentsList')} aria-label={t('Segments')}>
          <SfSidebarRight size="var(--s-symbol-toolbar)" />
        </button>

        <button type="button" className="s-icon-button" disabled={!isFileOpened} onClick={onExportClick} title={`${actionTitle(t('Export'), 'export')}. ${t('Option-click: export with options')}`} aria-label={t('Export')}>
          <SfShare size="var(--s-symbol-toolbar)" />
        </button>
      </div>
    </div>
  );
}

export default memo(TopMenu);
