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

  it('home leftover uses the donut center instead of income', () => {
    const groups = [group({ id: 'a', planned: 3000, spent: 0 })];
    const model = buildAllocationChartModel('planned', groups, 5000, 0, {
      homeLeftToBudget: 420,
    });

    assert.equal(model.center.title, 'Left to budget');
    assert.equal(model.center.amount, 420);
    assert.equal(model.center.homeAccent, true);
  });

  it('home zero-based month uses status copy without a dollar center amount', () => {
    const groups = [group({ id: 'a', planned: 5000, spent: 0 })];
    const model = buildAllocationChartModel('planned', groups, 5000, 0, {
      homeLeftToBudget: 0,
    });

    assert.equal(model.center.title, 'Every dollar has a job');
    assert.equal(model.center.hideAmount, true);
  });
});

describe('buildAllocationChartModel — plan page', () => {
  it('planned view uses total planned in the ring and center', () => {
    const groups = [
      group({ id: 'a', name: 'Food', planned: 500, spent: 100 }),
      group({ id: 'b', name: 'Rent', planned: 2000, spent: 0 }),
    ];
    const model = buildAllocationChartModel('planned', groups, 8109, 0, {
      planPage: true,
    });

    assert.equal(model.center.title, 'Planned');
    assert.equal(model.center.amount, 2500);
    assert.equal(model.denominator, 2500);
    assert.equal(model.gap, 0);
    assert.ok(!model.slices.some((s) => s.name === 'Open'));
    assert.equal(percentLabel(500, model.denominator), '20%');
  });

  it('spent view centers total spent on the plan page', () => {
    const groups = [
      group({ id: 'a', planned: 500, spent: 300 }),
      group({ id: 'b', planned: 2000, spent: 2000 }),
    ];
    const model = buildAllocationChartModel('spent', groups, 5000, 0, {
      planPage: true,
    });

    assert.equal(model.center.title, 'Spent');
    assert.equal(model.center.amount, 2300);
    assert.equal(model.denominator, 2300);
  });

  it('remaining view titles the center Remaining on the plan page', () => {
    const groups = [group({ id: 'a', planned: 1000, spent: 400 })];
    const model = buildAllocationChartModel('remaining', groups, 2000, 50, {
      planPage: true,
    });

    assert.equal(model.center.title, 'Remaining');
    assert.equal(model.center.amount, 550);
  });
});

describe('buildAllocationChartModel — remaining', () => {
  it('uses left to spend in the center and remaining shares in the ring', () => {
    const groups = [
      group({ id: 'housing', name: 'Housing', planned: 1000, spent: 774.62 }),
      group({ id: 'giving', name: 'Giving', planned: 800, spent: 136.5 }),
    ];
    const income = 8318;
    const budgeted = 1800;
    const assignedSpent = 774.62 + 136.5;
    const unassigned = 0;
    const left = budgeted - assignedSpent - unassigned;

    const model = buildAllocationChartModel('remaining', groups, income, unassigned);

    assert.equal(model.center.title, 'Left to spend');
    assert.equal(model.center.amount, left);
    assert.equal(model.center.wholeDollars, false);
    assert.equal(model.gap, 0);
    assert.equal(model.gapLabel, null);

    const ringTotal = 225.38 + 663.5;
    assert.equal(model.denominator, ringTotal);
    assert.deepEqual(
      model.slices.map((s) => s.name),
      ['Housing', 'Giving'],
    );
    assert.ok(!model.slices.some((s) => s.name === 'Open'));

    assert.equal(percentLabel(225.38, model.denominator), '25%');
    assert.equal(percentLabel(663.5, model.denominator), '75%');

    const housing = model.rows.find((r) => r.id === 'housing');
    assert.equal(housing?.over, false);
  });

  it('marks overspent categories over and omits them from the ring', () => {
    const groups = [
      group({ id: 'a', planned: 100, spent: 250 }),
      group({ id: 'b', planned: 500, spent: 100 }),
    ];
    const model = buildAllocationChartModel('remaining', groups, 2000, 0);

    assert.equal(model.center.amount, 250);
    assert.equal(model.denominator, 400);
    assert.deepEqual(model.slices.map((s) => s.name), ['b']);
    assert.equal(percentLabel(400, model.denominator), '100%');

    const overspent = model.rows.find((r) => r.id === 'a');
    assert.equal(overspent?.amount, -150);
    assert.equal(overspent?.over, true);
    assert.equal(percentLabel(-150, model.denominator), '0%');
  });

  it('subtracts unassigned spent from left to spend', () => {
    const groups = [group({ id: 'a', planned: 500, spent: 200 })];
    const model = buildAllocationChartModel('remaining', groups, 1000, 50);

    assert.equal(model.center.amount, 250);
    assert.equal(model.denominator, 300);
  });

  it('flags the center when the month is over spent overall', () => {
    const groups = [group({ id: 'a', planned: 100, spent: 400 })];
    const model = buildAllocationChartModel('remaining', groups, 500, 50);

    assert.equal(model.center.amount, -350);
    assert.equal(model.center.over, true);
  });

  it('uses positive envelope total as denominator with mixed over and under groups', () => {
    const groups = [
      group({ id: 'a', planned: 100, spent: 400 }),
      group({ id: 'b', planned: 200, spent: 100 }),
    ];
    const model = buildAllocationChartModel('remaining', groups, 500, 0, {
      planPage: true,
    });

    assert.equal(model.center.amount, -200);
    assert.equal(model.center.over, true);
    assert.equal(model.denominator, 100);

    const overspent = model.rows.find((r) => r.id === 'a');
    const underspent = model.rows.find((r) => r.id === 'b');
    assert.equal(overspent?.over, true);
    assert.equal(overspent?.amount, -300);
    assert.equal(underspent?.amount, 100);
    assert.equal(percentLabel(0, model.denominator), '0%');
    assert.equal(percentLabel(underspent!.amount, model.denominator), '100%');
  });

  it('does not show negative zero when budgeted equals spent', () => {
    const groups = [
      group({ id: 'a', planned: 100.1, spent: 50 }),
      group({ id: 'b', planned: 200.2, spent: 250.3 }),
    ];
    const model = buildAllocationChartModel('remaining', groups, 1000, 0);

    assert.equal(model.center.amount, 0);
    assert.equal(model.center.over, false);
    assert.equal(Object.is(model.center.amount, -0), false);
  });
});