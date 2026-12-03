const OWN_MUTATION_SUPPRESS_MS = 2000;

let ignoreRealtimeUntilMs = 0;
let lastVersionFromLocalMutation: number | null = null;

/** Call after a server action in this tab may have bumped household_sync. */
export function markLocalHouseholdMutation(knownVersion?: number) {
  ignoreRealtimeUntilMs = Date.now() + OWN_MUTATION_SUPPRESS_MS;
  if (knownVersion != null) {
    lastVersionFromLocalMutation = knownVersion;
  }
}

export function shouldIgnoreHouseholdSyncEvent(version: number | undefined) {
  if (Date.now() < ignoreRealtimeUntilMs) {
    return true;
  }
  if (
    lastVersionFromLocalMutation != null &&
    version != null &&
    version <= lastVersionFromLocalMutation
  ) {
    return true;
  }
  return false;
}

export function noteHouseholdSyncVersion(version: number) {
  if (lastVersionFromLocalMutation != null && version > lastVersionFromLocalMutation) {
    lastVersionFromLocalMutation = null;
  }
}