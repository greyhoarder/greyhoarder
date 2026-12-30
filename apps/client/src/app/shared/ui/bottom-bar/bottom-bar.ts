import { Directive } from '@angular/core';

/**
 * The bar with the actions of a form at the bottom of its page (docs/design-system.md, Forms). It
 * reaches over the padding of the page, `p-4 sm:p-8 lg:p-10`; a page of at least the height of the
 * window, `md:min-h-dvh`, keeps it at the bottom also when the form is short.
 */
@Directive({
  selector: '[appBottomBar]',
  host: {
    class:
      'sticky bottom-0 z-10 -mx-4 mt-auto -mb-4 flex flex-wrap items-center justify-end gap-3 border-t bg-background p-4 sm:-mx-8 sm:-mb-8 sm:px-8 lg:-mx-10 lg:-mb-10 lg:px-10',
  },
})
export class BottomBar {}
