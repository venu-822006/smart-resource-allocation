import { useEffect, useState } from 'react';
import { getSocket } from '../services/socketService';

export const useSocket = (event, handler) => {
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [event, handler]);
};

export const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};

export const useFetch = (fetchFn, deps = []) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchFn()
      .then((response) => {
        if (!cancelled) setData(response.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, deps); // eslint-disable-line

  return { data, loading, error };
};

export const usePagination = (initialPage = 1, initialLimit = 20) => {
  const [page, setPage] = useState(initialPage);
  const [limit] = useState(initialLimit);

  return {
    page,
    limit,
    nextPage: () => setPage((current) => current + 1),
    prevPage: () => setPage((current) => Math.max(1, current - 1)),
    goToPage: (nextPage) => setPage(nextPage),
  };
};

export const useLiveAlerts = (onAlert) => {
  useSocket('critical:need', (payload) => onAlert?.(payload, 'critical:need'));
  useSocket('match:suggested', (payload) => onAlert?.(payload, 'match:suggested'));
  useSocket('dashboard:update', (payload) => onAlert?.(payload, 'dashboard:update'));
};
