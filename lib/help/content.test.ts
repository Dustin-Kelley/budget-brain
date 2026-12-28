import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  HELP_ARTICLES,
  filterHelpArticles,
  type HelpArticle,
} from './content';

describe('filterHelpArticles', () => {
  it('returns all articles when query is empty', () => {
    const result = filterHelpArticles(HELP_ARTICLES, '');
    assert.equal(result.length, HELP_ARTICLES.length);
  });

  it('filters by query text and category', () => {
    const onlyBudgeting = filterHelpArticles(HELP_ARTICLES, '', 'budgeting');
    assert.ok(onlyBudgeting.every((a) => a.categoryId === 'budgeting'));
    assert.ok(onlyBudgeting.some((a) => a.id === 'zero-based'));

    const agentHits = filterHelpArticles(HELP_ARTICLES, 'oauth');
    assert.ok(agentHits.some((a) => a.id === 'connect-docs'));
    assert.equal(
      filterHelpArticles(HELP_ARTICLES, 'oauth', 'money').length,
      0,
    );

    const custom: HelpArticle[] = [
      {
        id: 'sign-in',
        categoryId: 'getting-started',
        title: 'Unique Zebra Token',
        summary: 'test',
        paragraphs: ['body'],
      },
    ];
    assert.deepEqual(filterHelpArticles(custom, 'zebra'), custom);
    assert.equal(filterHelpArticles(custom, 'missing').length, 0);
  });
});
