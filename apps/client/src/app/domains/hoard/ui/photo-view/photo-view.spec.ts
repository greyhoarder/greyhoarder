import { TestBed } from '@angular/core/testing';
import { PhotoView } from './photo-view';

describe('Photo view', () => {
  const render = async () => {
    const fixture = TestBed.createComponent(PhotoView);
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('photoUrl', '/api/hoard/minis/m1/photo?v=p1');
    fixture.componentRef.setInput('name', 'Boy');
    fixture.componentRef.setInput('testId', 'mini');
    await fixture.whenStable();

    // The dialog opens in an overlay outside the component.
    const find = (testId: string): HTMLElement | null =>
      document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

    return { fixture, find };
  };

  afterEach(() => TestBed.resetTestingModule());

  it('shows the whole photo with the name as title', async () => {
    const { find } = await render();

    const dialog = find('mini-photo-dialog');

    expect(dialog?.querySelector('img')?.getAttribute('src')).toBe('/api/hoard/minis/m1/photo?v=p1');
    expect(dialog?.querySelector('h2')?.textContent?.trim()).toBe('Boy');
  });

  it('removes the photo and closes', async () => {
    const { fixture, find } = await render();
    const removed = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.removed.subscribe(removed);
    fixture.componentInstance.closed.subscribe(closed);

    find('mini-photo-remove')?.click();

    expect(removed).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
  });

  it('says "Shown on all your boxes of this kit." for a photo that the boxes of a kit share', async () => {
    const { fixture, find } = await render();
    const ownText = find('mini-photo-shared')?.textContent;

    fixture.componentRef.setInput('isShared', true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(ownText).toBeUndefined();
    expect(find('mini-photo-shared')?.textContent?.trim()).toBe('Shown on all your boxes of this kit.');
  });
});
