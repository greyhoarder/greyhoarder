import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CurrentSession } from '../domains/auth/api';
import type { SessionUser } from '../domains/auth/infrastructure/http-session-adapter';
import { AppShell } from './app-shell';

@Component({ template: '' })
class StubPage {}

/** A page with something unsaved, on which the user chooses to stay. */
@Component({ template: '' })
class UnsavedPage {
  canLeave(): Promise<boolean> {
    return Promise.resolve(false);
  }
}

describe('Shell', () => {
  let fixture: ComponentFixture<AppShell>;
  let shell: HTMLElement;
  const signOut = vi.fn();
  const user = signal<SessionUser>({ id: '1', username: 'mira', role: 'admin' });

  beforeEach(async () => {
    signOut.mockReset().mockResolvedValue(undefined);
    user.set({ id: '1', username: 'mira', role: 'admin' });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'login', component: StubPage },
          { path: 'dashboard', component: StubPage },
          { path: 'profile', component: StubPage },
          { path: 'settings', component: StubPage },
          { path: 'unsaved', component: UnsavedPage },
        ]),
        {
          provide: CurrentSession,
          useValue: { user, signOut },
        },
      ],
    });
    fixture = TestBed.createComponent(AppShell);
    shell = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the name and role of the signed-in user', () => {
    const text = shell.querySelector('aside')?.textContent ?? '';

    expect(text).toContain('mira');
    expect(text).toContain('Admin');
  });

  it('signs out and leads to the login when "Sign out" is pressed', async () => {
    shell.querySelector<HTMLButtonElement>('button[aria-label="Sign out"]')?.click();
    await fixture.whenStable();

    expect(signOut).toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('stays signed in when the user keeps editing an unsaved page', async () => {
    await TestBed.inject(Router).navigateByUrl('/unsaved');

    shell.querySelector<HTMLButtonElement>('button[aria-label="Sign out"]')?.click();
    await fixture.whenStable();

    expect(signOut).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/unsaved');
  });

  it('collapses the navigation to its icons and expands it again', async () => {
    const toggle = shell.querySelector<HTMLButtonElement>('[data-testid="shell-collapse"]');
    const dashboard = shell.querySelector('[data-testid="shell-nav-dashboard"]');

    toggle?.click();
    await fixture.whenStable();

    const collapsed = {
      label: toggle?.getAttribute('aria-label'),
      expanded: toggle?.getAttribute('aria-expanded'),
      tooltip: dashboard?.getAttribute('title'),
    };

    toggle?.click();
    await fixture.whenStable();

    expect(collapsed).toEqual({
      label: 'Expand navigation',
      expanded: 'false',
      tooltip: 'Dashboard',
    });
    expect(toggle?.getAttribute('aria-label')).toBe('Collapse navigation');
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    expect(dashboard?.hasAttribute('title')).toBe(false);
  });

  it('shows the display name and the picture of the signed-in user', async () => {
    user.set({ id: '1', username: 'mira', role: 'admin', displayName: 'Mira K.', avatarId: 'picture' });
    await fixture.whenStable();

    expect(shell.querySelector('[data-testid="shell-username"]')?.textContent).toBe('Mira K.');
    expect(shell.querySelector('app-avatar img')?.getAttribute('src')).toBe('/api/users/1/avatar?v=picture');
  });

  it('opens the profile from the row of the signed-in user', async () => {
    shell.querySelector<HTMLElement>('[data-testid="shell-profile"]')?.click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/profile');
  });

  it('offers the settings as a link', () => {
    const settings = shell.querySelector<HTMLElement>('[data-testid="shell-nav-settings"]');

    expect(settings?.tagName).toBe('A');
    expect(settings?.getAttribute('href')).toBe('/settings');
  });

  it('offers the workbench as a link', () => {
    const workbench = shell.querySelector<HTMLElement>('[data-testid="shell-nav-workbench"]');

    expect(workbench?.tagName).toBe('A');
    expect(workbench?.getAttribute('href')).toBe('/workbench');
  });

  it('offers painting as a link', () => {
    const painting = shell.querySelector<HTMLElement>('[data-testid="shell-nav-painting"]');

    expect(painting?.tagName).toBe('A');
    expect(painting?.getAttribute('href')).toBe('/painting');
  });

  it('marks entries whose screen does not exist yet as not available', () => {
    const [armies, hoard] = ['shell-nav-armies', 'shell-nav-hoard'].map((testId) =>
      shell.querySelector<HTMLElement>(`[data-testid="${testId}"]`),
    );

    expect(armies?.tagName).not.toBe('A');
    expect(armies?.getAttribute('aria-disabled')).toBe('true');
    expect(armies?.textContent).toContain('not available yet');
    expect(armies?.querySelector('[data-testid="shell-nav-lock"]')).not.toBeNull();
    expect(hoard?.tagName).toBe('A');
    expect(hoard?.querySelector('[data-testid="shell-nav-lock"]')).toBeNull();
  });
});
