import { useCallback, useEffect, useRef, useState } from 'react';

export function useToast(duracionMs = 2600) {
  const [texto, setTexto] = useState('');
  const ref = useRef(null);

  const avisar = useCallback((t) => {
    clearTimeout(ref.current);
    setTexto(t);
    ref.current = setTimeout(() => setTexto(''), duracionMs);
  }, [duracionMs]);

  useEffect(() => () => clearTimeout(ref.current), []);

  return { texto, avisar };
}
