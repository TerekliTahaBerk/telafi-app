import { useEffect, useState } from 'react';

/** "2 dakika önce" gibi yazılar ekran açık kaldıkça ilerlesin. */
export function useNow(every = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}
