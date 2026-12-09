import { forwardRef } from 'react';
import type { CSSProperties, InputHTMLAttributes } from 'react';


type Props = InputHTMLAttributes<HTMLInputElement> & { style?: CSSProperties };

const inputStyle: CSSProperties = { borderRadius: 7, flexGrow: 1, fontFamily: 'inherit', fontSize: 13, backgroundColor: 'var(--m-raised)', color: 'var(--m-strong)', border: '1px solid var(--m-line)', appearance: 'none' };

// eslint-disable-next-line react/display-name
const TextInput = forwardRef<HTMLInputElement, Props>(({ style, ...props }, forwardedRef) => (
  <input type="text" ref={forwardedRef} style={{ ...inputStyle, ...style }} {...props} />
));

export default TextInput;
