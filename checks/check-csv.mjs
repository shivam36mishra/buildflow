import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvCell } from '../frontend/src/utils/csv.ts';
test('CSV quotes values and neutralizes formula and control prefixes', () => {
  for (const input of ['=1+1', '+123', '-123', '@SUM(A1)', '\t=1', '\rhello', '  =1', '＝1']) {
    assert.ok(csvCell(input).startsWith('"\''), input);
  }
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell('Normal name'), '"Normal name"');
});
