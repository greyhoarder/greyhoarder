import type { Technique } from '@greyhoarder/domain/painting';

/** The techniques in words. */
export const TECHNIQUE_LABELS: Readonly<Record<Technique, string>> = {
  basecoat: 'Basecoat',
  wash: 'Wash',
  layer: 'Layer',
  blend: 'Blend',
  glaze: 'Glaze',
  'contrast-coat': 'Contrast coat',
  drybrush: 'Drybrush',
  'edge-highlight': 'Edge highlight',
  sponge: 'Sponge',
};
