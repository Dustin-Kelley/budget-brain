const OWN_MUTATION_SUPPRESS_MS = 2000;

let pendingLocalMutations = 0;
let ignoreRealtimeUntilMs = 0;
let lastVersionFromLocalMutation: number | null = null;

/** Call before a local server action that may bump household_sync. */
export function beginLocalHouseholdMutation() {
  pendingLocalMutations += 1;
}

/** Call when the action finishes; suppress echoes for ~2s after resolve. */
export function endLocalHouseholdMutation(knownVersion?: number) {
  pendingLocalMutations = Math.max(0, pendingLocalMutations - 1);
  ignoreRealtimeUntilMs = Date.now() + OWN_MUTATION_SUPPRESS_MS;
  if (knownVersion != null) {
    lastVersionFromLocalMutation = knownVersion;
  }
}

/** @deprecated Use begin/endLocalHouseholdMutation. */
export function markLocalHouseholdMutation(knownVersion?: number) {
  endLocalHouseholdMutation(knownVersion);
}

export function shouldIgnoreHouseholdSyncEvent(version: number | undefined) {
  if (pendingLocalMutations > 0) {
    return true;
  }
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
  if (
    lastVersionFromLocalMutation != null &&
    version > lastVersionFromLocalMutation
  ) {
    lastVersionFromLocalMutation = null;
  }
}