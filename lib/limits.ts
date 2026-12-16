// Short-lived, bounded per-process defence. Configure the edge limit in DEPLOYMENT.md too.
export function createLimiter(max: number, interval: number) {
  const hits = new Map<string, { count: number; until: number }>();
  return function allow(id: string, now = Date.now()) {
    const hit = hits.get(id);
    if (hit && hit.until > now) return ++hit.count <= max;
    if (hits.size >= 5000) {
      for (const [key, entry] of hits) if (entry.until <= now) hits.delete(key);
      if (hits.size >= 5000) return false;
    }
    hits.set(id, { count: 1, until: now + interval });
    return true;
  };
}
