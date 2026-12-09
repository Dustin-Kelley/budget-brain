import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildAllocationChartModel,
  percentLabel,
  type AllocationChartGroup,
} from '@/lib/budget/allocationChart';

function group(
  overrides: Partial<AllocationChartGroup> & Pick<AllocationChartGroup, 'id'>,
): AllocationChartGroup {
  return {
    name: overrides.id,
    color: '#111',
    planned: 0,
    spent: 0,
    ...overrides,
  };
}

describe('percentLabel', () => {
  it('returns 0% when the denominator is zero', () => {
    assert.equal(percentLabel(100, 0), '0%');
  });
});

describe('buildAllocationChartModel — spent', () => {
  it('uses total spent as the ring and omits an unspent gap', () => {
    const groups = [
      group({ id: 'a', name: 'Food', color: 'red', planned: 500, spent: 300 }),
      group({ id: 'b', name: 'Rent', color: 'blue', planned: 2000, spent: 2000 }),
    ];
    const income = 8109;

    const model = buildAllocationChartModel('spent', groups, income, 0);

    assert.equal(model.center.title, 'Spent');
    assert.equal(model.center.amount, 2300);
    assert.equal(model.center.wholeDollars, false);
    assert.equal(model.gapLabel, null);
    assert.equal(model.gap, 0);
    assert.equal(model.denominator, 2300);

    const sliceNames = model.slices.map((s) => s.name);
    assert.deepEqual(sliceNames, ['Food', 'Rent']);
    assert.ok(!sliceNames.includes('Open'));

    const sliceTotal = model.slices.reduce((sum, s) => sum + s.value, 0);
    assert.equal(sliceTotal, 2300);

    assert.equal(percentLabel(300, model.denominator), '13%');
    assert.equal(percentLabel(2000, model.denominator), '87%');
  });

  it('shows an empty track ring and zero center when nothing was spent', () => {
    const groups = [
      group({ id: 'a', planned: 1000, spent: 0 }),
      group({ id: 'b', planned: 500, spent: 0 }),
    ];

    const model = buildAllocationChartModel('spent', groups, 5000, 0);

    assert.equal(model.center.amount, 0);
    assert.equal(model.denominator, 0);
    assert.equal(model.slices.length, 1);
    assert.equal(model.slices[0]?.name, 'Open');
    assert.equal(model.slices[0]?.value, 1);
    assert.equal(percentLabel(0, model.denominator), '0%');
  });

  it('includes unassigned spent in the ring but not an unspent remainder', () => {
    const groups = [group({ id: 'a', spent: 100, planned: 200 })];
    const model = buildAllocationChartModel('spent', groups, 3000, 50);

    assert.equal(model.denominator, 150);
    assert.deepEqual(
      model.rows.map((r) => r.name),
      ['a', 'Unassigned'],
    );
    assert.deepEqual(
      model.slices.map((s) => s.name),
      ['a', 'Unassigned'],
    );
    assert.equal(model.gap, 0);
  });
});

describe('buildAllocationChartModel — planned', () => {
  it('still leaves income-based remainder on planned', () => {
    const groups = [group({ id: 'a', planned: 3000, spent: 0 })];
    const model = buildAllocationChartModel('planned', groups, 5000, 0);

    assert.equal(model.center.title, 'Income');
    assert.equal(model.gapLabel, 'Left to budget');
    assert.equal(model.gap, 2000);
    assert.ok(model.slices.some((s) => s.name === 'Open'));
  });
});