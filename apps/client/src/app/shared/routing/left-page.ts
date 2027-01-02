import { DestroyRef, inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Tells whether the user has left the page that calls this, or is on the way to another one. Once a slow
 * answer arrives, the page then must not lead them elsewhere. Call it in an injection context.
 */
export function leftPage(): () => boolean {
  const destroyRef = inject(DestroyRef);
  const router = inject(Router);

  return () => destroyRef.destroyed || router.currentNavigation() !== null;
}
