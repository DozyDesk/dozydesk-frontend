import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

interface Result<T> {
  key: string;
  query: string;
  data?: T;
  error?: unknown;
}

/**
 * Loads `path` and again whenever it changes; answers for an old request are ignored.
 * With a `body` it is a POST, for the list APIs that take filters that way.
 * A reload keeps showing the last data until the new answer comes.
 */
export function useLoad<T>(path: string, body?: object) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T>>();
  const payload = body && JSON.stringify(body);
  const query = `${path} ${payload ?? ''}`;
  const key = `${attempt} ${query}`;

  useEffect(() => {
    let current = true;
    const request = payload ? api.post<T>(path, JSON.parse(payload)) : api.get<T>(path);
    request.then(
      (data) => current && setResult({ key, query, data }),
      (error: unknown) => current && setResult({ key, query, error }),
    );
    return () => {
      current = false;
    };
  }, [path, payload, key, query]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const done = result?.key === key ? result : undefined;
  const data = result?.query === query ? result.data : undefined;
  return { data, error: done?.error, loading: !done, reload };
}
