import { useEffect, useRef, useState } from "react";

type UseLazyMountOptions = {
  enabled?: boolean;
  rootMargin?: string;
};

export function useLazyMount<T extends HTMLElement>({
  enabled = true,
  rootMargin = "700px 0px",
}: UseLazyMountOptions = {}) {
  const ref = useRef<T>(null);
  const [shouldLoad, setShouldLoad] = useState(!enabled);

  useEffect(() => {
    if (!enabled) {
      setShouldLoad(true);
      return;
    }

    if (shouldLoad) return;

    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting || entry.intersectionRatio > 0)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [enabled, rootMargin, shouldLoad]);

  return { ref, shouldLoad };
}
