import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  groupHeaderColor,
  groupHeaderLabel,
  itemAmountColor,
  itemAmountText,
  itemSubline,
} from './budgetViewDisplay';

describe('budgetViewDisplay', () => {
  it('formats group headers per view', () => {
    assert.equal(groupHeaderLabel('planned', 850, 512, 338), '$850.00');
    assert.equal(groupHeaderLabel('spent', 850, 512, 338), '$512.00 spent');
    assert.equal(groupHeaderLabel('remaining', 850, 512, 338), '$338.00 left');
    assert.equal(groupHeaderLabel('remaining', 520, 265, -15), '$15.00 over');
    assert.equal(groupHeaderColor('remaining', -15), 'var(--bb-bad-text)');
    assert.equal(groupHeaderColor('spent', -15), 'var(--bb-bad-text)');
  });

  it('formats item sublines per view', () => {
    assert.equal(itemSubline('planned', 650, 402, null, 'January-2026'), '$402.00 spent');
    assert.equal(
      itemSubline('spent', 650, 402, null, 'January-2026'),
      'of $650.00',
    );
    assert.equal(itemAmountText('remaining', 250, 265), '$15.00 over');
    assert.equal(itemAmountColor('remaining', 250, 265), 'var(--bb-bad-text)');
    assert.equal(itemAmountColor('remaining', 650, 402), 'var(--bb-good-text)');
  });
});