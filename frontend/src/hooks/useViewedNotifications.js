import { useEffect, useState } from "react";

export function useViewedNotifications(scope) {
  const storageKey = `ddu-hospital:viewed-notifications:${scope}`;
  const [viewedIds, setViewedIds] = useState(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return new Set();

    const ids = JSON.parse(saved);
    return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : []);
  });

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify([...viewedIds]));
  }, [storageKey, viewedIds]);

  function markViewed(item) {
    setViewedIds((viewed) => new Set(viewed).add(item.id));
  }

  return { viewedIds, markViewed };
}
