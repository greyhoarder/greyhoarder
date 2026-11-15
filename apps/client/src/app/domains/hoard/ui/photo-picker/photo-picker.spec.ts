import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PhotoPicker } from './photo-picker';

describe('Photo picker', () => {
  let fixture: ComponentFixture<PhotoPicker>;

  const IMAGE = new File(['png'], 'boy.png', { type: 'image/png' });

  // jsdom has no object URLs; the preview is shown through one.
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:preview');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => TestBed.resetTestingModule());

  const render = async (): Promise<void> => {
    fixture = TestBed.createComponent(PhotoPicker);
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('testId', 'mini');
    await fixture.whenStable();
  };

  // The dialog opens in an overlay outside the component.
  const find = <T extends HTMLElement = HTMLElement>(testId: string): T | null =>
    document.querySelector<T>(`[data-testid="${testId}"]`);

  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };

  async function chooseFromDevice(file: File): Promise<void> {
    const input = find<HTMLInputElement>('mini-photo-input');

    if (input) {
      Object.defineProperty(input, 'files', { value: [file] });
      input.dispatchEvent(new Event('change'));
    }

    await settle();
  }

  it('shows a chosen image as the preview before it is saved', async () => {
    await render();
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);

    await chooseFromDevice(IMAGE);

    expect(find('mini-photo-preview')?.getAttribute('src')).toBe('blob:preview');
    expect(saved).not.toHaveBeenCalled();
  });

  it('shows a pasted image as the preview', async () => {
    await render();
    const event = new Event('paste', { bubbles: true });
    Object.defineProperty(event, 'clipboardData', { value: { files: [IMAGE] } });

    document.body.dispatchEvent(event);
    await settle();

    expect(find('mini-photo-preview')).not.toBeNull();
  });

  it('shows a dropped image as the preview', async () => {
    await render();
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', { value: { files: [IMAGE] } });

    find('mini-photo-drop')?.dispatchEvent(event);
    await settle();

    expect(find('mini-photo-preview')).not.toBeNull();
  });

  it('offers "Save photo" only once there is a preview', async () => {
    await render();
    const before = find<HTMLButtonElement>('mini-photo-save')?.disabled;

    await chooseFromDevice(IMAGE);

    expect(before).toBe(true);
    expect(find<HTMLButtonElement>('mini-photo-save')?.disabled).toBe(false);
  });

  it('saves the previewed image with "Save photo"', async () => {
    await render();
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    await chooseFromDevice(IMAGE);

    find('mini-photo-save')?.click();

    expect(saved).toHaveBeenCalledWith(IMAGE);
  });

  it('says "There is no image to paste." when the clipboard holds none', async () => {
    await render();
    Object.defineProperty(navigator, 'clipboard', {
      value: { read: vi.fn(async () => [{ types: ['text/plain'], getType: vi.fn() }]) },
      configurable: true,
    });

    find('mini-photo-paste')?.click();
    // Reading the clipboard is a promise of the browser, which the fixture does not wait for.
    await new Promise((resolve) => setTimeout(resolve));
    await settle();

    expect(find('mini-photo-error')?.textContent?.trim()).toBe('There is no image to paste.');
    expect(find('mini-photo-preview')).toBeNull();
  });

  it('says "Press Ctrl+V or ⌘V to paste." where the browser does not let the page read the clipboard', async () => {
    await render();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });

    find('mini-photo-paste')?.click();
    await new Promise((resolve) => setTimeout(resolve));
    await settle();

    expect(find('mini-photo-error')?.textContent?.trim()).toBe('Press Ctrl+V or ⌘V to paste.');
  });

  it('says "Shows on all your boxes of this kit." for a photo that the boxes of a kit share', async () => {
    await render();
    const ownText = find('mini-photo-shared')?.textContent;

    fixture.componentRef.setInput('isShared', true);
    await settle();

    expect(ownText).toBeUndefined();
    expect(find('mini-photo-shared')?.textContent?.trim()).toBe('Shows on all your boxes of this kit.');
  });
});
