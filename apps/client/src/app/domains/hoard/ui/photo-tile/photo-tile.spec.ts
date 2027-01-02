import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PhotoTile } from './photo-tile';

describe('Photo tile', () => {
  let fixture: ComponentFixture<PhotoTile>;

  const render = async (inputs: { photoUrl?: string; canHavePhoto?: boolean; isSaving?: boolean } = {}) => {
    fixture = TestBed.createComponent(PhotoTile);
    fixture.componentRef.setInput('name', 'Boy');
    fixture.componentRef.setInput('testId', 'mini');
    fixture.componentRef.setInput('photoUrl', inputs.photoUrl);
    fixture.componentRef.setInput('canHavePhoto', inputs.canHavePhoto ?? true);
    fixture.componentRef.setInput('isSaving', inputs.isSaving ?? false);
    await fixture.whenStable();
  };

  const find = (testId: string): HTMLElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  /** A finger on the photo, as a touch screen reports it. */
  const touch = (type: 'pointerdown' | 'pointerup'): void => {
    const event = new MouseEvent(type, { bubbles: true });
    Object.defineProperty(event, 'pointerType', { value: 'touch' });
    find('mini-photo')?.dispatchEvent(event);
  };

  afterEach(() => vi.useRealTimers());

  it('offers to add a photo when there is none', async () => {
    await render();

    expect(find('mini-photo-add')?.textContent?.trim()).toBe('Add photo');
    expect(find('mini-photo-view')).toBeNull();
  });

  it('offers to view and to change the photo', async () => {
    await render({ photoUrl: '/api/hoard/minis/m1/photo?v=p1' });

    expect(find('mini-photo')?.querySelector('img')?.getAttribute('src')).toBe('/api/hoard/minis/m1/photo?v=p1');
    expect(find('mini-photo-view')?.textContent?.trim()).toBe('View');
    expect(find('mini-photo-change')?.textContent?.trim()).toBe('Change');
  });

  it('offers to view and to change the photo after a long press on it', async () => {
    await render({ photoUrl: '/api/hoard/minis/m1/photo?v=p1' });
    vi.useFakeTimers();

    touch('pointerdown');
    vi.advanceTimersByTime(600);
    fixture.detectChanges();

    expect(find('mini-photo')?.getAttribute('data-revealed')).toBe('true');
  });

  it('opens the photo on a short tap', async () => {
    await render({ photoUrl: '/api/hoard/minis/m1/photo?v=p1' });
    vi.useFakeTimers();
    const viewed = vi.fn();
    fixture.componentInstance.viewed.subscribe(viewed);

    touch('pointerdown');
    vi.advanceTimersByTime(100);
    touch('pointerup');
    // The browser then clicks what is under the finger, here the hidden "Change".
    find('mini-photo-change')?.click();

    expect(viewed).toHaveBeenCalledOnce();
    expect(find('mini-photo')?.getAttribute('data-revealed')).toBe('false');
  });

  it('shows no way to add a photo on the sprue', async () => {
    await render({ canHavePhoto: false });

    expect(find('mini-photo-add')).toBeNull();
    expect(find('mini-photo-input')).toBeNull();
  });

  it('shows the busy stripes while the photo is saved', async () => {
    await render({ photoUrl: '/api/hoard/minis/m1/photo?v=p1', isSaving: true });

    expect(find('mini-photo')?.getAttribute('aria-busy')).toBe('true');
  });
});
