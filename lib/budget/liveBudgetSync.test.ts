import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  beginPendingSave,
  endPendingSave,
  forceAdoptServer,
  handleIncomingServer,
  serverBudgetKey,
} from '@/lib/budget/liveBudgetSync';
import type { BudgetMonth } from '@/lib/budget/types';

function sampleBudget(overrides?: Partial<BudgetMonth>): BudgetMonth {
  return {
    monthParam: 'December-2026',
    monthLabel: 'December 2026',
    previousMonthParam: 'November-2026',
    previousMonthLabel: 'November 2026',
    canCopyPrevious: true,
    groups: [
      {
        id: 'group-1',
        name: 'Home',
        colorKey: 'slate',
        items: [
          {
            id: 'item-1',
            name: 'Rent',
            planned: 1200,
            dueDay: 1,
            debtId: null,
          },
        ],
      },
    ],
    income: [{ id: 'income-1', name: 'Paycheck', amount: 4000 }],
    transactions: [],
    accounts: [],
    accountsLinked: false,
    loadError: null,
    ...overrides,
  };
}

describe('serverBudgetKey', () => {
  it('changes when the server payload actually changes', () => {
    const before = sampleBudget();
    const after = sampleBudget({
      income: [{ id: 'income-1', name: 'Paycheck', amount: 4100 }],
    });
    assert.notEqual(serverBudgetKey(before), serverBudgetKey(after));
  });
});

describe('pending server adoption', () => {
  it('adopts server while idle even when the client snapshot would differ', () => {
    const initial = sampleBudget();
    const serverPush = sampleBudget({
      groups: [
        {
          id: 'group-2',
          name: 'Bills',
          colorKey: 'amber',
          items: [],
        },
        initial.groups[0],
      ],
    });

    const result = handleIncomingServer(
      {
        seenKey: serverBudgetKey(initial),
        pendingSaves: 0,
        deferred: null,
      },
      serverPush,
    );

    assert.ok(result.adopt);
    assert.equal(result.adoptedKey, serverBudgetKey(serverPush));
  });

  it('stashes the latest server snapshot while two saves overlap', () => {
    const initial = sampleBudget();
    const afterFirstSave = sampleBudget({
      groups: [
        {
          ...initial.groups[0],
          items: [{ ...initial.groups[0].items[0], name: 'Rent (saved once)' }],
        },
      ],
    });
    const afterSecondSave = sampleBudget({
      groups: [
        {
          ...initial.groups[0],
          items: [
            {
              ...initial.groups[0].items[0],
              name: 'Rent (second save)',
            },
          ],
        },
      ],
    });

    let state = beginPendingSave({
      seenKey: serverBudgetKey(initial),
      pendingSaves: 0,
      deferred: null,
    });
    state = beginPendingSave(state);
    assert.equal(state.pendingSaves, 2);

    let incoming = handleIncomingServer(state, afterFirstSave);
    state = {
      seenKey: incoming.seenKey,
      pendingSaves: incoming.pendingSaves,
      deferred: incoming.deferred,
    };
    assert.ok(state.deferred);
    assert.equal(state.deferred?.key, serverBudgetKey(afterFirstSave));

    incoming = handleIncomingServer(state, afterSecondSave);
    state = {
      seenKey: incoming.seenKey,
      pendingSaves: incoming.pendingSaves,
      deferred: incoming.deferred,
    };
    assert.equal(state.deferred?.key, serverBudgetKey(afterSecondSave));

    let finished = endPendingSave(state);
    assert.equal(finished.pendingSaves, 1);
    assert.equal(finished.adopt, null);

    finished = endPendingSave({
      seenKey: finished.seenKey,
      pendingSaves: finished.pendingSaves,
      deferred: finished.deferred,
    });
    assert.equal(finished.pendingSaves, 0);
    assert.ok(finished.adopt);
    assert.equal(finished.adoptedKey, serverBudgetKey(afterSecondSave));
  });

  it('forceAdopt applies the server snapshot immediately', () => {
    const initial = sampleBudget();
    const replacement = sampleBudget({
      income: [{ id: 'income-1', name: 'Paycheck', amount: 5000 }],
    });

    const result = forceAdoptServer(
      {
        seenKey: serverBudgetKey(initial),
        pendingSaves: 2,
        deferred: {
          budget: initial,
          key: serverBudgetKey(initial),
        },
      },
      replacement,
    );

    assert.ok(result.adopt);
    assert.equal(result.adoptedKey, serverBudgetKey(replacement));
    assert.equal(result.pendingSaves, 2);
    assert.equal(result.deferred, null);
  });
});