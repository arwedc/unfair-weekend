import type { ExplorerLevel } from '@/features/profile/profile-logic';

import type { FigureName } from './Figure';

/** Abzeichen je Entdecker-Stufe. */
export const LEVEL_FIGURES = {
  newbie: 'stufeNeu',
  explorer: 'stufeUnterwegs',
  cityExplorer: 'stufeStadt',
  legend: 'stufeLegende',
} as const satisfies Record<ExplorerLevel, FigureName>;
