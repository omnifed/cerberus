'use client';

// Only a pattern comes from styled-system: cx comes from its css folder
import { useState } from 'react';
import { hstack } from '../../styled-system/patterns/index.mjs';

export function Row() {
  const [mode] = useState('dark');
  return <div className={hstack({ gap: 2 })} data-color-mode={mode} />;
}
