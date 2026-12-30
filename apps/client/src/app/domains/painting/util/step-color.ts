import type { StepDraft } from '@greyhoarder/domain/painting';

/** The color a step puts on the surface as a CSS color, mixed if it has two paints; undefined if unknown. */
export function stepColor({ paint, mix }: Pick<StepDraft, 'paint' | 'mix'>): string | undefined {
  if (mix?.paint.hex === undefined || paint?.hex === undefined) {
    return paint?.hex;
  }

  const [own, other] = mix.ratio;

  return `color-mix(in srgb, ${paint.hex} ${Math.round((own / (own + other)) * 100)}%, ${mix.paint.hex})`;
}
