/** How the paint of a step goes onto the mini. */
export const techniques = [
  'basecoat',
  'wash',
  'layer',
  'blend',
  'glaze',
  'contrast-coat',
  'drybrush',
  'edge-highlight',
  'sponge',
] as const;

export type Technique = (typeof techniques)[number];
