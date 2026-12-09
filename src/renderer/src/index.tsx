import { Suspense, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { enableMapSet } from 'immer';
import type * as ElectronRenderer from 'electron/renderer';
import type Remote from '@electron/remote';
import type path from 'node:path';
import type fsPromises from 'node:fs/promises';
import type mimeTypes from 'mime-types';
import type i18nextFsBackend from 'i18next-fs-backend';
import type cueParser from 'cue-parser';

import '@radix-ui/themes/styles.css';

import type { KeyboardLayoutMap } from './types';
import App from './App';
import SettingsWindow from './SettingsWindow';
import ErrorBoundary from './ErrorBoundary';
import { i18nReady } from './i18n';

import type { RemoteApiLegacy } from '../../main';

import './main.css';
import './suite.css';
import './swal2.scss';


/* eslint-disable @stylistic/operator-linebreak, @stylistic/indent -- chained conditional types read best like this */
type TypedRemote = Omit<typeof Remote, 'require'> & {
  require: <T extends string>(module: T) => (
    T extends './index.js' ? RemoteApiLegacy :
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any
  );
};

declare global {
  interface Window {
    require: <T extends string>(module: T) => (
      T extends '@electron/remote' ? TypedRemote :
      T extends 'electron' ? typeof ElectronRenderer :
      T extends 'node:path' ? typeof path :
      T extends 'node:fs/promises' ? typeof fsPromises :
      T extends 'mime-types' ? typeof mimeTypes :
      T extends 'i18next-fs-backend' ? typeof i18nextFsBackend :
      T extends 'cue-parser' ? typeof cueParser :
      never
    );
    /* eslint-enable @stylistic/operator-linebreak, @stylistic/indent */
  }
  interface Navigator {
    keyboard: {
      getLayoutMap: () => Promise<KeyboardLayoutMap>;
    }
  }
}


enableMapSet();

const { app } = window.require('@electron/remote');

console.log('Version', app.getVersion());


const container = document.getElementById('root')!;
const root = createRoot(container);
// translations are read from disk in a few ms; render only once they are there (see i18n.ts)
// eslint-disable-next-line unicorn/prefer-top-level-await
i18nReady.catch((err: unknown) => console.error('i18n', err)).finally(() => root.render(
  <StrictMode>
    <ErrorBoundary>
      <Suspense fallback={<div />}>
        {window.location.hash === '#settings' ? <SettingsWindow /> : <App />}
      </Suspense>
    </ErrorBoundary>
  </StrictMode>,
));
