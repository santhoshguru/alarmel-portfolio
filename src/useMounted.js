import { useEffect, useState } from 'react';

// False in the HTML written at build time, true once the page runs in a browser.
export default function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
