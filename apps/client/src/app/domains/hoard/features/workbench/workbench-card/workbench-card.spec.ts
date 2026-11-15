import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { WorkbenchCard as Card } from '../workbench-board';
import { WorkbenchCard } from './workbench-card';

const line = (id: string, box: string) => ({ id, name: 'Burna Boy', box });

const DREAD: Card = {
  id: 'built:dread',
  name: 'Deff Dread',
  box: 'Deff Dread #1',
  status: 'built',
  minis: [{ id: 'd1', name: 'Deff Dread', box: 'Deff Dread #1' }],
};

const BURNAS: Card = {
  id: 'built:burna',
  name: 'Burna Boy',
  box: '2 boxes',
  status: 'built',
  minis: [line('b1', 'Burna Boyz #1'), line('b2', 'Burna Boyz #1'), line('b3', 'Burna Boyz #2')],
};

describe('Workbench card', () => {
  let fixture: ComponentFixture<WorkbenchCard>;
  let element: HTMLElement;

  async function show(card: Card): Promise<void> {
    fixture = TestBed.createComponent(WorkbenchCard);
    fixture.componentRef.setInput('card', card);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  const byTestId = (testId: string): HTMLElement[] =>
    Array.from(element.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

  afterEach(() => {
    fixture.destroy();
  });

  it('shows the name and the box of a mini', async () => {
    await show(DREAD);

    expect(byTestId('workbench-card-name')[0]?.textContent).toContain('Deff Dread');
    expect(byTestId('workbench-card-box')[0]?.textContent).toContain('Deff Dread #1');
  });

  it('shows the count of a group and lists its minis with their boxes when opened', async () => {
    await show(BURNAS);
    const toggle = byTestId('workbench-card-toggle')[0];

    toggle?.click();
    await fixture.whenStable();

    expect(byTestId('workbench-card-count')[0]?.textContent).toContain('×3');
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    expect(byTestId('workbench-mini').map((mini) => mini.textContent)).toEqual([
      expect.stringContaining('Burna Boyz #1'),
      expect.stringContaining('Burna Boyz #1'),
      expect.stringContaining('Burna Boyz #2'),
    ]);
  });

  it('shows the photo of a mini, or stripes without one', async () => {
    await show({ ...DREAD, photoUrl: '/api/hoard/minis/d1/photo?v=1' });
    const withPhoto = byTestId('workbench-card-photo')[0];

    await show(DREAD);

    expect(withPhoto?.getAttribute('src')).toBe('/api/hoard/minis/d1/photo?v=1');
    expect(byTestId('workbench-card-photo')).toHaveLength(0);
    expect(byTestId('workbench-card-no-photo')).toHaveLength(1);
  });
});
