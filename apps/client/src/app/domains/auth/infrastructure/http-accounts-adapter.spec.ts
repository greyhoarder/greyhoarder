import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LastAdministratorError } from '../util/last-administrator.error';
import { HttpAccountsAdapter } from './http-accounts-adapter';

describe('Accounts on the server', () => {
  const setUp = () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });

    return { accounts: TestBed.inject(HttpAccountsAdapter), server: TestBed.inject(HttpTestingController) };
  };

  it('tells when a change would leave no active administrator', async () => {
    const { accounts, server } = setUp();

    const change = accounts.update('1', { role: 'member' });
    server
      .expectOne({ method: 'PATCH', url: '/api/users/accounts/1' })
      .flush(null, { status: 409, statusText: 'Conflict' });

    await expect(change).rejects.toBeInstanceOf(LastAdministratorError);
  });

  it('tells when deleting would leave no active administrator', async () => {
    const { accounts, server } = setUp();

    const deletion = accounts.remove('1');
    server
      .expectOne({ method: 'DELETE', url: '/api/users/accounts/1' })
      .flush(null, { status: 409, statusText: 'Conflict' });

    await expect(deletion).rejects.toBeInstanceOf(LastAdministratorError);
  });
});
