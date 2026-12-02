import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addMonths } from './dates';
import { buildSchedule, applyPayments, payoffComparison } from './amortization';
import { decimalToCents, monthlyInterestCents } from './money';
import { projectDebt } from './project';

const KIA_BALANCE = decimalToCents('27245.96');
const KIA_REQUIRED = decimalToCents('462.20');
const KIA_PLANNED = decimalToCents('500.00');
const KIA_APR = 6.74;
const KIA_START = '2027-01-10';

describe('monthly interest', () => {
  it('charges one percent of the balance at 12% APR', () => {
    assert.equal(monthlyInterestCents(100_000, 12), 1_000);
    assert.equal(monthlyInterestCents(91_000, 12), 910);
  });

  it('charges nothing at 0% APR', () => {
    assert.equal(monthlyInterestCents(100_000, 0), 0);
  });
});

describe('required and extra schedules', () => {
  it('pays a 0% loan with no interest', () => {
    const schedule = buildSchedule({
      balanceCents: 100_000,
      aprPercent: 0,
      paymentCents: 25_000,
      firstPaymentDate: '2027-01-10',
    });
    assert.equal(schedule.paysOff, true);
    assert.equal(schedule.months, 4);
    assert.equal(schedule.totalInterestCents, 0);
    assert.equal(schedule.payoffDate, '2027-04-10');
    assert.equal(schedule.rows[3].paymentCents, 25_000);
    assert.equal(schedule.rows[3].balanceCents, 0);
  });

  it('splits a 12% loan into interest and principal', () => {
    const schedule = buildSchedule({
      balanceCents: 100_000,
      aprPercent: 12,
      paymentCents: 10_000,
      firstPaymentDate: '2027-01-10',
    });
    assert.equal(schedule.rows[0].interestCents, 1_000);
    assert.equal(schedule.rows[0].principalCents, 9_000);
    assert.equal(schedule.rows[0].balanceCents, 91_000);
    assert.equal(schedule.rows[1].interestCents, 910);
    assert.equal(schedule.rows[1].principalCents, 9_090);
    assert.equal(schedule.rows[1].balanceCents, 81_910);
    assert.equal(schedule.paysOff, true);
    assert.ok(schedule.totalInterestCents > 0);
    assert.equal(schedule.rows.at(-1)?.balanceCents, 0);
  });

  it('uses a smaller last payment when the regular payment would overshoot', () => {
    const schedule = buildSchedule({
      balanceCents: 100_000,
      aprPercent: 0,
      paymentCents: 60_000,
      firstPaymentDate: '2027-01-10',
    });
    assert.equal(schedule.months, 2);
    assert.equal(schedule.rows[1].paymentCents, 40_000);
    assert.equal(schedule.rows[1].principalCents, 40_000);
    assert.equal(schedule.totalPaidCents, 100_000);
  });

  it('stops when the payment does not cover interest', () => {
    const schedule = buildSchedule({
      balanceCents: 100_000,
      aprPercent: 12,
      paymentCents: 500,
      firstPaymentDate: '2027-01-10',
    });
    assert.equal(schedule.paysOff, false);
    assert.equal(schedule.blocked, 'payment_below_interest');
    assert.equal(schedule.payoffDate, null);
    assert.equal(schedule.rows.length, 0);
  });

  it('stops when the payment is zero', () => {
    const schedule = buildSchedule({
      balanceCents: 100_000,
      aprPercent: 0,
      paymentCents: 0,
    });
    assert.equal(schedule.paysOff, false);
    assert.equal(schedule.blocked, 'non_positive_payment');
  });

  it('stops at the month cap instead of running forever', () => {
    const schedule = buildSchedule({
      balanceCents: 10_000_000,
      aprPercent: 0,
      paymentCents: 100,
    });
    assert.equal(schedule.paysOff, false);
    assert.equal(schedule.blocked, 'term_limit');
    assert.equal(schedule.months, 1200);
  });

  it('treats a zero balance as already paid', () => {
    const schedule = buildSchedule({
      balanceCents: 0,
      aprPercent: 6.74,
      paymentCents: 46_220,
    });
    assert.equal(schedule.paysOff, true);
    assert.equal(schedule.months, 0);
  });

  it('clamps a 31st due day into February', () => {
    assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
    assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
    const schedule = buildSchedule({
      balanceCents: 100,
      aprPercent: 0,
      paymentCents: 100,
      firstPaymentDate: '2027-01-31',
    });
    assert.equal(schedule.payoffDate, '2027-01-31');
  });
});

describe('linked payments', () => {
  it('ignores payments on or before the anchor date', () => {
    const result = applyPayments({
      balanceCents: 100_000,
      anchorDate: '2027-01-10',
      aprPercent: 12,
      payments: [
        { id: 'a', date: '2027-01-10', amountCents: 10_000 },
        { id: 'b', date: '2026-12-01', amountCents: 10_000 },
      ],
    });
    assert.equal(result.balanceCents, 100_000);
    assert.equal(result.applied.length, 0);
  });

  it('splits a later payment into interest and principal', () => {
    const result = applyPayments({
      balanceCents: 100_000,
      anchorDate: '2026-12-31',
      aprPercent: 12,
      payments: [{ id: 'a', date: '2027-01-10', amountCents: 10_000 }],
    });
    assert.equal(result.applied[0].interestCents, 1_000);
    assert.equal(result.applied[0].principalCents, 9_000);
    assert.equal(result.balanceCents, 91_000);
  });

  it('applies payments in date order and lets a short payment raise the balance', () => {
    const result = applyPayments({
      balanceCents: 100_000,
      anchorDate: '2026-12-31',
      aprPercent: 12,
      payments: [
        { id: 'later', date: '2027-02-10', amountCents: 10_000 },
        { id: 'sooner', date: '2027-01-10', amountCents: 500 },
      ],
    });
    assert.equal(result.applied[0].id, 'sooner');
    assert.equal(result.applied[0].principalCents, 500 - 1_000);
    assert.equal(result.applied[0].balanceCents, 100_500);
    assert.equal(result.applied[1].interestCents, monthlyInterestCents(100_500, 12));
  });

  it('does not take the balance below zero', () => {
    const result = applyPayments({
      balanceCents: 5_000,
      anchorDate: '2026-12-31',
      aprPercent: 0,
      payments: [{ date: '2027-01-10', amountCents: 8_000 }],
    });
    assert.equal(result.balanceCents, 0);
    assert.equal(result.totalPrincipalCents, 5_000);
  });
});

describe('Kia Carnival sample', () => {
  const required = buildSchedule({
    balanceCents: KIA_BALANCE,
    aprPercent: KIA_APR,
    paymentCents: KIA_REQUIRED,
    firstPaymentDate: KIA_START,
  });
  const planned = buildSchedule({
    balanceCents: KIA_BALANCE,
    aprPercent: KIA_APR,
    paymentCents: KIA_PLANNED,
    firstPaymentDate: KIA_START,
  });
  const saved = payoffComparison(required, planned);

  it('finishes the required payment in 72 months', () => {
    assert.equal(KIA_BALANCE, 2_724_596);
    assert.equal(required.paysOff, true);
    assert.equal(required.months, 72);
    assert.equal(required.payoffDate, '2032-12-10');
    assert.equal(required.blocked, null);
  });

  it('records the exact interest at the required and planned payments', () => {
    assert.equal(required.totalInterestCents, 593_715);
    assert.equal(planned.paysOff, true);
    assert.equal(planned.months, 66);
    assert.equal(planned.payoffDate, '2032-06-10');
    assert.equal(planned.totalInterestCents, 537_142);
    assert.equal(saved.monthsSaved, 6);
    assert.equal(saved.interestSavedCents, 56_573);
  });

  it('projects the same figures from the debt record before any payment', () => {
    const projection = projectDebt({
      originalBalanceCents: KIA_BALANCE,
      balanceCents: KIA_BALANCE,
      anchorDate: '2026-12-01',
      aprPercent: KIA_APR,
      requiredPaymentCents: KIA_REQUIRED,
      plannedPaymentCents: KIA_PLANNED,
      firstPaymentDate: KIA_START,
      payments: [],
    });
    assert.equal(projection.currentBalanceCents, KIA_BALANCE);
    assert.equal(projection.required.payoffDate, '2032-12-10');
    assert.equal(projection.planned?.payoffDate, '2032-06-10');
    assert.equal(projection.monthsSaved, 6);
    assert.equal(projection.interestSavedCents, 56_573);
    assert.equal(projection.progressPercent, 0);
  });

  it('lowers the balance by the principal of a linked payment', () => {
    const projection = projectDebt({
      originalBalanceCents: KIA_BALANCE,
      balanceCents: KIA_BALANCE,
      anchorDate: '2026-12-01',
      aprPercent: KIA_APR,
      requiredPaymentCents: KIA_REQUIRED,
      plannedPaymentCents: KIA_PLANNED,
      firstPaymentDate: KIA_START,
      payments: [
        { id: 'p1', date: '2027-01-10', amountCents: KIA_PLANNED },
      ],
    });
    const interest = monthlyInterestCents(KIA_BALANCE, KIA_APR);
    assert.equal(projection.applied[0].interestCents, interest);
    assert.equal(
      projection.currentBalanceCents,
      KIA_BALANCE - (KIA_PLANNED - interest),
    );
    assert.equal(projection.required.rows[0].date, '2027-02-10');
  });
});
