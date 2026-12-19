import { afterEach, expect, test, vi } from 'vitest';
import { api } from './api';
import { useSession } from './session';

afterEach(() => vi.unstubAllGlobals());

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const user = { id: 1, full_name: 'T', phone_number: '9000000001', role: 'owner' as const };

test('parallel expired requests share one token refresh', async () => {
  useSession.getState().signIn({ access: 'old', refresh: 'r1' }, user);
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith('/core/token/refresh')) return reply(200, { access: 'new', refresh: 'r2' });
    const auth = (init.headers as Record<string, string>).Authorization;
    return auth === 'Bearer new' ? reply(200, { data: 'ok' }) : reply(401, {});
  });
  vi.stubGlobal('fetch', fetch);

  await expect(Promise.all([api.get('/a'), api.get('/b')])).resolves.toEqual(['ok', 'ok']);
  expect(fetch.mock.calls.filter(([url]) => url.endsWith('/core/token/refresh'))).toHaveLength(1);
  expect(useSession.getState().refresh).toBe('r2');
});

test('a rejected refresh logs the user out', async () => {
  useSession.getState().signIn({ access: 'old', refresh: 'bad' }, user);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => reply(401, {})),
  );

  await expect(api.get('/a')).rejects.toMatchObject({ status: 401 });
  expect(useSession.getState().refresh).toBeNull();
});
