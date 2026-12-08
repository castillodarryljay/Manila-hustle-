export interface VersionManifest {
  version: string;
  buildId: string;
  builtAt?: string;
}

/**
 * Pure helper to determine whether a freshly deployed Git/Vercel build is newer
 * than the bundle currently running in the player's browser or installed PWA.
 */
export function hasNewerBuildId(
  currentBuildId: string,
  remoteBuildId: string | null | undefined
): boolean {
  const cur = currentBuildId.trim();
  const rem = typeof remoteBuildId === 'string' ? remoteBuildId.trim() : '';
  if (!cur || !rem) return false;
  return cur !== rem;
}
