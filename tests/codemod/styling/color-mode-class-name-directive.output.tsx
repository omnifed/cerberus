'use client';

// Only a pattern comes from styled-system: cx comes from its css folder
import { useState } from 'react';
import { hstack } from '../../styled-system/patterns/index.js';

import { cx } from '../../styled-system/css/index.js';

export function Row() {
  const [mode] = useState('dark');
  return <div className={cx(mode, hstack({ gap: 2 }))} />;
}
