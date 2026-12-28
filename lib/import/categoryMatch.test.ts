import assert from 'node:assert/strict';
import test from 'node:test';

import { matchLineItemId } from './categoryMatch';

test('matchLineItemId resolves Group: Item within month', () => {
  const items = [
    {
      id: 'a',
      name: 'Groceries',
      categoryName: 'Food',
      month: 1,
      year: 2025,
    },
  ];
  assert.equal(
    matchLineItemId('Food: Groceries', 1, 2025, items),
    'a',
  );
  assert.equal(matchLineItemId('Food: Groceries', 2, 2025, items), null);
});