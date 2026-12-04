import { createContext, useContext, useMemo, useState } from 'react';
import type { Space } from '../domain/types';
import { loadLook, saveLook } from './themeStore';

interface SpaceValue { space: Space; setSpace: (s: Space) => void }
const SpaceContext = createContext<SpaceValue | null>(null);

/** The space shown on every tab. Remembered per phone; without a memory, family if there is one. */
export function SpaceProvider({ hasFamily, children }: { hasFamily: boolean; children: React.ReactNode }) {
  const [chosen, setChosen] = useState<Space | undefined>(() => loadLook().space);
  const value = useMemo<SpaceValue>(() => ({
    space: chosen ?? (hasFamily ? 'family' : 'personal'),
    setSpace: (s) => { setChosen(s); saveLook({ space: s }); },
  }), [chosen, hasFamily]);
  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>;
}

export function useSpace(): SpaceValue {
  const value = useContext(SpaceContext);
  if (!value) throw new Error('useSpace must be used inside SpaceProvider');
  return value;
}
