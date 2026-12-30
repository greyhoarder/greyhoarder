import type { Technique } from '@greyhoarder/domain/painting';

export interface TechniqueText {
  readonly label: string;
  /** How to do it, in one or two sentences. */
  readonly hint: string;
}

export const TECHNIQUE_TEXTS: Readonly<Record<Technique, TechniqueText>> = {
  basecoat: {
    label: 'Basecoat',
    hint: 'Covers the whole area. Two thin coats rather than one thick one; let each dry.',
  },
  wash: {
    label: 'Wash',
    hint: 'Flows into the recesses and darkens them. Lift pools off with a damp brush, then let it dry completely.',
  },
  layer: {
    label: 'Layer',
    hint: 'Thin paint on the raised areas only. Leave the shade visible in the recesses.',
  },
  blend: { label: 'Blend', hint: 'Work two wet colors into each other, so no edge shows between them.' },
  glaze: { label: 'Glaze', hint: 'Very thin, see-through coats that shift the color or smooth a transition.' },
  'contrast-coat': {
    label: 'Contrast coat',
    hint: 'One generous coat over a light primer. It shades itself; lift pools before they dry.',
  },
  drybrush: {
    label: 'Drybrush',
    hint: 'Wipe the brush almost clean, then flick it across the texture. Only raised detail catches paint.',
  },
  'edge-highlight': {
    label: 'Edge highlight',
    hint: 'A fine line along the sharpest edges, with the side of the brush.',
  },
  sponge: { label: 'Sponge', hint: 'Dab with a torn bit of foam for chips, dirt and rust. Go easy.' },
};
