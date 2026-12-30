import type { PaintKind } from '@greyhoarder/domain/catalog';

export const PAINT_KIND_LABELS: Readonly<Record<PaintKind, string>> = {
  opaque: 'Opaque',
  metallic: 'Metallic',
  wash: 'Wash',
  contrast: 'Contrast',
  ink: 'Ink',
  dry: 'Dry',
  texture: 'Texture',
  clear: 'Clear',
};
