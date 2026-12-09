import type { ReactNode, SelectHTMLAttributes } from 'react';
import { memo } from 'react';

import styles from './Select.module.css';
import { SfChevronUpDown } from '../icons';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  // Cut: when set, the pop-up shows this (short) label instead of the selected option's text,
  // so it is never cut off; clicking still opens the native menu with the full option names
  label?: ReactNode,
  // Cut: a borderless pop-up (label + chevrons) as in the suite's status bars (suite.css .s-popup)
  plain?: boolean | undefined,
};

function Select({ label, plain, style, className, ...props }: SelectProps) {
  if (plain) {
    return (
      <span className={['s-popup', className].filter(Boolean).join(' ')} style={style} title={props.title} data-disabled={props.disabled ? '' : undefined}>
        {label}
        <SfChevronUpDown size="9px" style={{ opacity: 0.8 }} />
        <select {...props} />
      </span>
    );
  }
  if (label == null) {
    return <select className={[styles['select'], className].filter(Boolean).join(' ')} style={style} {...props} />;
  }
  return (
    <span className={[styles['select'], styles['popup'], className].filter(Boolean).join(' ')} style={style} title={props.title} data-disabled={props.disabled ? '' : undefined}>
      <span className={styles['popupLabel']}>{label}</span>
      <select className={styles['overlay']} {...props} />
    </span>
  );
}

export default memo(Select);
