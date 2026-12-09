// Cut: the light build with only JavaScript (JSON5 is shown as JS): the full build bundled every
// highlight.js language (1.3 MB) into the start-up bundle
// eslint-disable-next-line import-js/no-unassigned-import -- loads the ambient types of the subpaths below
import type {} from 'react-syntax-highlighter';
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/light';
import javascript from 'react-syntax-highlighter/dist/esm/languages/hljs/javascript';
import { tomorrow as lightSyntaxStyle, tomorrowNight as darkSyntaxStyle } from 'react-syntax-highlighter/dist/esm/styles/hljs';
import JSON5 from 'json5';

import * as Dialog from './Dialog';

SyntaxHighlighter.registerLanguage('javascript', javascript);
import useUserSettings from '../hooks/useUserSettings';


export default function Json5Dialog({ title, json, children }: {
  title: string;
  json: unknown;
  children: React.ReactNode;
}) {
  const { darkMode } = useUserSettings();

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        {children}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content aria-describedby={undefined}>
          <Dialog.Title>
            {title}
          </Dialog.Title>

          <SyntaxHighlighter language="javascript" style={darkMode ? darkSyntaxStyle : lightSyntaxStyle} customStyle={{ textAlign: 'left', maxHeight: '50vh', overflowY: 'auto', fontSize: 14 }}>
            {JSON5.stringify(json, null, 2)}
          </SyntaxHighlighter>

          <Dialog.CloseButton />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
