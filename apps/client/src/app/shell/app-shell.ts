import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideBox,
  lucideBrush,
  lucideDroplet,
  lucideHouse,
  lucideLock,
  lucideLogOut,
  lucidePanelLeftClose,
  lucidePanelLeftOpen,
  lucideShield,
  lucideSlidersHorizontal,
} from '@ng-icons/lucide';
import { shownName } from '@greyhoarder/domain/users';
import { avatarUrl, CurrentSession, ROLE_LABELS } from '../domains/auth/api';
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
  { label: 'Paints', icon: 'lucideDroplet' },
  { label: 'Armies', icon: 'lucideShield' },
];

const SETTINGS_ENTRY: NavigationEntry = { label: 'Settings', icon: 'lucideSlidersHorizontal', link: '/settings' };

/** Frame of every page behind the login: navigation beside the current page. */
@Component({
  selector: 'app-shell',
  imports: [Avatar, NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, NgIcon, Logo],
  providers: [
    provideIcons({
      lucideBox,
      lucideBrush,
      lucideDroplet,
      lucideHouse,
      lucideLock,
      lucideLogOut,
      lucidePanelLeftClose,
      lucidePanelLeftOpen,
      lucideShield,
      lucideSlidersHorizontal,
    }),
  ],
  templateUrl: './app-shell.html',
  host: { class: 'flex min-h-dvh flex-col bg-background md:flex-row' },
})
export class AppShell {
  private readonly session = inject(CurrentSession);
  private readonly router = inject(Router);

  protected readonly mainEntries = MAIN_ENTRIES;
  protected readonly settingsEntry = SETTINGS_ENTRY;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly user = this.session.user;
  protected readonly shownName = shownName;
  protected readonly avatarUrl = avatarUrl;
  /** On wide screens, the sidebar shows only the icons of its entries. */
  protected readonly collapsed = signal(false);

  protected async signOut(): Promise<void> {
    await this.session.signOut();
    await this.router.navigateByUrl('/login');
  }
}
