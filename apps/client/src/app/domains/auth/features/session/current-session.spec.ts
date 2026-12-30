import { TestBed } from '@angular/core/testing';
import { SignIns } from '../../../../shared/session/sign-ins';
import { HttpSessionAdapter, type SessionUser } from '../../infrastructure/http-session-adapter';
import { CurrentSession } from './current-session';

const ANNA: SessionUser = { id: '1', username: 'anna', role: 'admin' };
const BEN: SessionUser = { id: '2', username: 'ben', role: 'member' };

describe('Current session', () => {
  it('tells a new sign-in from a change of the profile', async () => {
    const currentUser = vi.fn<HttpSessionAdapter['currentUser']>(() => Promise.resolve(ANNA));
    TestBed.configureTestingModule({ providers: [{ provide: HttpSessionAdapter, useValue: { currentUser } }] });
    const session = TestBed.inject(CurrentSession);
    const latest = TestBed.inject(SignIns).latest;
    await session.refresh();
    const annasSignIn = latest();

    session.replace({ ...ANNA, displayName: 'Anna K.' });
    await session.refresh();
    const afterProfileChange = latest();
    currentUser.mockResolvedValue(undefined);
    await session.refresh();
    currentUser.mockResolvedValue(BEN);
    await session.refresh();

    expect(afterProfileChange).toBe(annasSignIn);
    expect(latest()).not.toBe(annasSignIn);
  });
});
