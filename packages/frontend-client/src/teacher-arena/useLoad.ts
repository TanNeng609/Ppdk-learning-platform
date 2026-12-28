import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './teacherApi';

/**
 * Loads data when the page opens and again on reload(). Data already on screen stays there
 * while it reloads, and an answer that arrives late never replaces a newer one.
 * `load` must keep the same identity between renders.
 */
export function useLoad<T>(load: () => Promise<T>, action: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const latest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latest.current;
    load().then(
      (result) => {
        if (request !== latest.current) return;
        setData(result);
        setError('');
      },
      (err) => {
        if (request === latest.current) setError(errorMessage(err, action));
      },
    );
  }, [load, action]);

  useEffect(() => {
    setData(null);
    setError('');
    reload();
    return () => {
      latest.current++;
    };
  }, [reload]);

  return { data, error, reload };
}
