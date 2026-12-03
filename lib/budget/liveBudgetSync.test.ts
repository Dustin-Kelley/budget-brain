import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  beginPendingSave,
  endPendingSave,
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
  it('stays stable when Plan edits only revalidate peer routes', () => {
    const fromServer = sampleBudget();
    const keyBefore = serverBudgetKey(fromServer);

    const optimistic = sampleBudget({
      groups: [
        {
          ...fromServer.groups[0],
          items: [
            {
              ...fromServer.groups[0].items[0],
              name: 'Rent (typing)',
            },
          ],
        },
      ],
    });

    assert.notEqual(serverBudgetKey(optimistic), keyBefore);
    assert.equal(serverBudgetKey(fromServer), keyBefore);
  });

  it('changes when the server payload actually changes', () => {
    const before = sampleBudget();
    const after = sampleBudget({
      groups: [
        {
          ...before.groups[0],
          items: [
            {
              ...before.groups[0].items[0],
              name: 'Rent',
              planned: 1250,
            },
          ],
        },
      ],
    });
    assert.notEqual(serverBudgetKey(before), serverBudgetKey(after));
  });
});

describe('pending server adoption', () => {
  it('defers RSC while saves overlap and keeps the second edit visible', () => {
    const initial = sampleBudget();
    const afterFirstSave = sampleBudget({
      groups: [
        {
          ...initial.groups[0],
          items: [{ ...initial.groups[0].items[0], name: 'Rent (saved once)' }],
        },
      ],
    });
    const secondEdit = sampleBudget({
      groups: [
        {
          ...initial.groups[0],
          items: [
            {
              ...initial.groups[0].items[0],
              name: 'Rent (second edit in flight)',
            },
          ],
        },
      ],
    });

    let state = {
      seenKey: serverBudgetKey(initial),
      pendingSaves: 0,
      deferred: null as ReturnType<typeof handleIncomingServer>['deferred'],
    };

    let client = sampleBudget({
      groups: [
        {
          ...initial.groups[0],
          items: [{ ...initial.groups[0].items[0], name: 'Rent (typing)' }],
        },
      ],
    });

    state = beginPendingSave(state);
    assert.equal(state.pendingSaves, 1);

    state = beginPendingSave(state);
    assert.equal(state.pendingSaves, 2);
    client = secondEdit;

    const pushed = handleIncomingServer(state, afterFirstSave);
    assert.equal(pushed.adopt, null);
    assert.ok(pushed.deferred);
    state = {
      seenKey: pushed.seenKey,
      pendingSaves: pushed.pendingSaves,
      deferred: pushed.deferred,
    };

    let finished = endPendingSave(state);
    assert.equal(finished.pendingSaves, 1);
    assert.equal(finished.adopt, null);
    state = {
      seenKey: finished.seenKey,
      pendingSaves: finished.pendingSaves,
      deferred: finished.deferred,
    };

    finished = endPendingSave(state, serverBudgetKey(client));
    assert.equal(finished.pendingSaves, 0);
    assert.equal(finished.adopt, null);

    assert.equal(serverBudgetKey(client), serverBudgetKey(secondEdit));
    assert.notEqual(
      serverBudgetKey(client),
      serverBudgetKey(afterFirstSave),
    );

    const secondSaveRsc = secondEdit;
    const reconcile = handleIncomingServer(
      {
        seenKey: finished.seenKey,
        pendingSaves: 0,
        deferred: finished.deferred,
      },
      secondSaveRsc,
      serverBudgetKey(client),
    );
    assert.ok(reconcile.adopt);
    assert.equal(reconcile.adoptedKey, serverBudgetKey(secondSaveRsc));
  });

  it('reconciles to the latest deferred server snapshot when idle', () => {
    const initial = sampleBudget();
    const serverV1 = sampleBudget({
      income: [{ id: 'income-1', name: 'Paycheck', amount: 4100 }],
    });

    let state = beginPendingSave({
      seenKey: serverBudgetKey(initial),
      pendingSaves: 0,
      deferred: null,
    });

    const incoming = handleIncomingServer(state, serverV1);
    state = {
      seenKey: incoming.seenKey,
      pendingSaves: incoming.pendingSaves,
      deferred: incoming.deferred,
    };
    assert.equal(incoming.adopt, null);
    assert.ok(state.deferred);

    const done = endPendingSave(state, serverBudgetKey(initial));
    assert.equal(done.pendingSaves, 0);
    assert.ok(done.adopt);
    assert.equal(done.adoptedKey, serverBudgetKey(serverV1));
  });
});