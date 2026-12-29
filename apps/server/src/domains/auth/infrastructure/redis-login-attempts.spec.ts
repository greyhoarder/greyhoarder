import type { RedisClient } from '../../../platform/redis/redis.module.js';
import { partialFake } from '../../../shared/testing/partial-fake.js';
import { RedisLoginAttempts } from './redis-login-attempts.js';

const NO_EXPIRY = -1;
const NO_KEY = -2;

/** Redis in memory that loses its connection after the given number of writes, as when the server stops. */
function redisStoppingAfter(writes: number): RedisClient {
  const expiries = new Map<string, number>();
  let remainingWrites = writes;

  function write(): void {
    if (remainingWrites === 0) {
      throw new Error('The connection is closed.');
    }

    remainingWrites -= 1;
  }

  return partialFake<RedisClient>({
    set: async (key, _value, options) => {
      write();
      const expiration = options?.expiration;
      const isTimed = expiration !== undefined && expiration !== 'KEEPTTL' && 'value' in expiration;
      expiries.set(String(key), isTimed ? expiration.value : NO_EXPIRY);

      return 'OK';
    },
    pExpire: async (key, milliseconds) => {
      write();
      expiries.set(String(key), milliseconds);

      return 1;
    },
    pTTL: async (key) => expiries.get(String(key)) ?? NO_KEY,
  });
}

describe('Failed sign-ins and locks', () => {
  it('ends a lock after its time even when the server stops while locking', async () => {
    const attempts = new RedisLoginAttempts(redisStoppingAfter(1));

    await attempts.lock('user:mira', 60_000).catch(() => undefined);

    expect(await attempts.lockedForMs('user:mira')).toBe(60_000);
  });
});
