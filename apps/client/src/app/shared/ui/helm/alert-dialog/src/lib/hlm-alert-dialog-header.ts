import { Directive } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
  selector: '[hlmAlertDialogHeader],hlm-alert-dialog-header',
  exportAs: 'hlmAlertDialogHeader',
  host: { 'data-slot': 'alert-dialog-header' },
})
export class HlmAlertDialogHeader {
  constructor() {
    classes(
      () =>
        // Greyhoarder: the title in the middle, the icon at the left edge and the close button at the right;
        // what the dialog says follows below the header.
        'relative flex flex-col items-center justify-center gap-1 border-b bg-background/40 px-16 py-5 text-center',
    );
  }
}
