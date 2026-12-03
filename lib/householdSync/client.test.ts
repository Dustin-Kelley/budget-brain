import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  beginLocalHouseholdMutation,
  endLocalHouseholdMutation,
  shouldIgnoreHouseholdSyncEvent,
} from './client';

describe('household sync suppression', () => {
  it('ignores while a local mutation is pending', () => {
    beginLocalHouseholdMutation();
    assert.equal(shouldIgnoreHouseholdSyncEvent(99), true);
    endLocalHouseholdMutation();
    assert.equal(shouldIgnoreHouseholdSyncEvent(99), true);
  });
});