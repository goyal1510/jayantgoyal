const PERSONAL_PROJECT_IDS = ["studio", "admin", "auth"] as const;

/** Keep the three personal projects visible independently of CMS ordering. */
export function getFeaturedWork<T extends { id: string }>(work: T[]): T[] {
  return PERSONAL_PROJECT_IDS.flatMap((id) => {
    const project = work.find((item) => item.id === id);
    return project ? [project] : [];
  });
}
