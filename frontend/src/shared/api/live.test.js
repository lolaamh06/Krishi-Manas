import { describe, expect, it } from 'vitest';
import { keys } from './keys.js';
import { keysForNotification } from './live.js';

describe('keysForNotification', () => {
  it('always refreshes notifications and the farmer case view', () => {
    const affected = keysForNotification({ id: 1 });
    expect(affected).toContainEqual(keys.notifications);
    expect(affected).toContainEqual(keys.farmer.case);
  });

  it('also refreshes the case detail and thread when a case is named', () => {
    const affected = keysForNotification({ id: 1, case_id: 7 });
    expect(affected).toContainEqual(keys.mitra.caseDetail(7));
    expect(affected).toContainEqual(keys.messages(7));
  });

  it('uses the same key for a number and a string id', () => {
    expect(keys.mitra.caseDetail(7)).toEqual(keys.mitra.caseDetail('7'));
  });
});
