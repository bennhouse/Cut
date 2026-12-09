import { memo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { StateSegment } from './types';
import { SfScissors } from './icons';
import type { KeyBinding } from '../../common/types';


// Cut: the empty window (Studio Matte §10): the work area on the page plane and one drop zone, a light
// inset (white 3 %) with a continuous 1 pt line, corners 10; an SF Symbol (never the app's icon), a title,
// one short quiet line and two buttons. The whole window accepts dropped files (App.tsx).
function NoFileLoaded({ onClick, onOpenFolderClick }: {
  mifiLink?: unknown,
  currentCutSeg?: StateSegment | undefined,
  onClick: () => void,
  onOpenFolderClick: () => void,
  darkMode?: boolean,
  keyBindingByAction?: Record<string, KeyBinding>,
}) {
  const { t } = useTranslation();
  const [dragging, setDragging] = useState(false);

  return (
    <div
      className="no-user-select"
      style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--m-page)', padding: 24 }}
      onDragOver={() => setDragging(true)}
      onDragLeave={() => setDragging(false)}
      onDrop={() => setDragging(false)}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '40px 48px', width: '100%', maxWidth: 460, boxSizing: 'border-box', textAlign: 'center', borderRadius: 10, background: dragging ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.03)', boxShadow: `inset 0 0 0 1px ${dragging ? 'var(--m-line-strong)' : 'var(--m-line)'}`, transition: 'background-color .1s ease-out' }}>
        <SfScissors size={40} style={{ color: dragging ? 'var(--m-strong)' : 'var(--m-quiet)' }} />
        <div style={{ fontSize: 18, fontWeight: 600, color: 'var(--m-strong)' }}>{t('Open a file to cut')}</div>
        <div style={{ fontSize: 13, color: 'var(--m-quiet)' }}>{t(dragging ? 'Drop to open it.' : 'Drop a video or audio file here, or choose one.')}</div>
        <div style={{ display: 'flex', gap: 10, paddingTop: 4 }}>
          <button type="button" className="s-button s-prominent" onClick={onClick}>{t('Choose file')}</button>
          <button type="button" className="s-button" onClick={onOpenFolderClick}>{t('Choose folder')}</button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--m-quiet)' }}>{t('Cuts keep the original format and quality.')}</div>
      </div>
    </div>
  );
}

export default memo(NoFileLoaded);
