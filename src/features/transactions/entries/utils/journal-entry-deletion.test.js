import assert from 'node:assert/strict';
import test from 'node:test';
import { canPermanentlyDeleteJournalEntry as canDelete } from './journal-entry-deletion.js';

test('only positively identified drafts can be permanently deleted', () => {
  for (const entry of [
    { statusID: 0 },
    { statusID: '0' },
    { statusName: 'مسودة' },
    { status: ' Draft ' },
  ])
    assert.equal(canDelete(entry), true);
  for (const entry of [
    {},
    { statusID: null },
    { statusID: '' },
    { statusID: 1 },
    { statusID: 3 },
    { statusName: 'Posted' },
    { statusName: 'مرحل' },
    { statusID: 0, isPosted: true },
    { statusID: 0, isReversed: true },
    { statusID: 0, statusName: 'Posted' },
    { statusID: 1, statusName: 'Draft' },
  ])
    assert.equal(canDelete(entry), false);
});
