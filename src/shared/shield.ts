/* Where fields and figures sit on a 300×360 shield, one figure for each pair of units. */
import type { FormId } from '../core/types.ts';
import { lowerArea, lowerCut, lowerSpot, type Area, type Spot } from './chief.ts';

interface Layout {
  fields: { area: Area; beasts: Spot[] }[];
  /** Lines between the fields. */
  cut: string;
}
const LAYOUTS: Record<FormId, Layout> = {
  semplice: {
    fields: [
      {
        area: [0, 0, 300, 360],
        beasts: [
          [98, 100, 88],
          [202, 100, 88],
          [150, 210, 104]
        ]
      }
    ],
    cut: ''
  },
  bipartito: {
    fields: [
      {
        area: [0, 0, 150, 360],
        beasts: [
          [97, 88, 90],
          [104, 190, 80]
        ]
      },
      {
        area: [150, 0, 150, 360],
        beasts: [
          [203, 88, 90],
          [196, 190, 80]
        ]
      }
    ],
    cut: 'M150 0 V360'
  },
  quadripartito: {
    fields: [
      { area: [0, 0, 150, 180], beasts: [[97, 98, 96]] },
      { area: [150, 0, 150, 180], beasts: [[203, 98, 96]] },
      { area: [0, 180, 150, 180], beasts: [[108, 232, 80]] },
      { area: [150, 180, 150, 180], beasts: [[192, 232, 80]] }
    ],
    cut: 'M150 0 V360 M0 180 H300'
  }
};

/** With a chief everything moves below its band. */
export function layoutOf(form: FormId, chief = false): Layout {
  const { fields, cut } = LAYOUTS[form];
  if (!chief) return LAYOUTS[form];
  return {
    fields: fields.map(f => ({ area: lowerArea(f.area), beasts: f.beasts.map(lowerSpot) })),
    cut: lowerCut(cut)
  };
}
