import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBox,
  lucideBrush,
  lucideCircleAlert,
  lucideDroplet,
  lucideHouse,
  lucideLock,
  lucideLogOut,
  lucidePanelLeftClose,
  lucidePanelLeftOpen,
  lucideShield,
  lucideSlidersHorizontal,
  lucideX,
} from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { shownName } from '@greyhoarder/domain/users';
import { avatarUrl, CurrentSession, ROLE_LABELS } from '../domains/auth/api';
import { asksBeforeLeaving } from '../shared/routing/ask-before-leaving';
import { SaveFailures } from '../shared/save-failures/save-failures';
import { Avatar } from '../shared/ui/avatar/avatar';
import { Logo } from '../shared/ui/logo/logo';

interface NavigationEntry {
  readonly label: string;
  readonly icon: string;
  /** Without a link, the entry is shown disabled until its screen exists. */
  readonly link?: string;
}

const MAIN_ENTRIES: readonly NavigationEntry[] = [
  { label: 'Dashboard', icon: 'lucideHouse', link: '/dashboard' },
  { label: 'Hoard', icon: 'lucideBox', link: '/hoard' },
  { label: 'Workbench', icon: 'lucideBrush', link: '/workbench' },
  { label: 'Painting', icon: 'lucideDroplet', link: '/painting' },
  { label: 'Armies', icon: 'lucideShield' },
];

const SETTINGS_ENTRY: NavigationEntry = { label: 'Settings', icon: 'lucideSlidersHorizontal', link: '/settings' };

/** Frame of every page behind the login: navigation beside the current page. */
@Component({
  selector: 'app-shell',
  imports: [Avatar, HlmButton, NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, NgIcon, Logo],
  providers: [
    provideIcons({
      lucideBox,
      lucideBrush,
      lucideCircleAlert,
      lucideDroplet,
      lucideHouse,
      lucideLock,
      lucideLogOut,
      lucidePanelLeftClose,
      lucidePanelLeftOpen,
      lucideShield,
      lucideSlidersHorizontal,
      lucideX,
    }),
  ],
  templateUrl: './app-shell.html',
  host: { class: 'flex min-h-dvh flex-col bg-background md:flex-row' },
})
export class AppShell {
  private readonly session = inject(CurrentSession);
  private readonly router = inject(Router);
  private readonly outlet = viewChild.required(RouterOutlet);

  protected readonly mainEntries = MAIN_ENTRIES;
  protected readonly settingsEntry = SETTINGS_ENTRY;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly user = this.session.user;
  protected readonly shownName = shownName;
  protected readonly avatarUrl = avatarUrl;
  /** On wide screens, the sidebar shows only the icons of its entries. */
  protected readonly collapsed = signal(false);
  protected readonly saveFailures = inject(SaveFailures);

  protected async signOut(): Promise<void> {
    // Asked before the session ends, or a user who stays could no longer save.
    if (!(await this.canLeavePage())) {
      return;
    }

    await this.session.signOut();
    await this.router.navigateByUrl('/login');
  }

  private async canLeavePage(): Promise<boolean> {
    const outlet = this.outlet();

    return !outlet.isActivated || !asksBeforeLeaving(outlet.component) || (await outlet.component.canLeave());
  }
}
