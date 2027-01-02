import { HttpErrorResponse } from '@angular/common/http';
import { saveFailureReason } from './save-failure-reason';

describe('Reason why something was not saved', () => {
  it("says that the server can't be reached when it does not answer", () => {
    const reason = saveFailureReason(new HttpErrorResponse({ status: 0 }));

    expect(reason).toBe("Can't reach the server.");
  });

  it('says that the user is signed out when the session has ended', () => {
    const reason = saveFailureReason(new HttpErrorResponse({ status: 401 }));

    expect(reason).toBe('You are signed out.');
  });

  it('says that something was deleted meanwhile when it no longer exists', () => {
    const reason = saveFailureReason(new HttpErrorResponse({ status: 404 }));

    expect(reason).toBe('Something was deleted in the meantime.');
  });

  it('says that the server refused it when it does not accept the change', () => {
    const reason = saveFailureReason(new HttpErrorResponse({ status: 409 }));

    expect(reason).toBe('The server did not accept it.');
  });

  it('says that the server failed when it gives no reason', () => {
    const reason = saveFailureReason(new HttpErrorResponse({ status: 500 }));

    expect(reason).toBe('Something went wrong on the server.');
  });
});
