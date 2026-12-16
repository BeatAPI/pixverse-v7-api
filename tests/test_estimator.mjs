import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateBillableSeconds } from '../scripts/estimate-cost.mjs';

test('computes billable seconds for image/audio references without video references', () => {
  const res = estimateBillableSeconds({ duration: 5, resolution: '720p' });
  assert.equal(res.outputSeconds, 5);
  assert.equal(res.referenceVideoBilledSeconds, 0);
  assert.equal(res.billableSeconds, 5);
  assert.equal(res.resolution, '720p');
});

test('rounds up combined reference video seconds once and supports custom rate', () => {
  // 1.2 + 1.3 = 2.5 -> ceil(2.5) = 3 -> 5 + 3 = 8 billable seconds
  const res = estimateBillableSeconds({
    duration: 5,
    resolution: '2k',
    referenceVideoSeconds: [1.2, 1.3],
    ratePerSecondUsd: 0.1,
  });
  assert.equal(res.resolution, '2K');
  assert.equal(res.referenceVideoRawSeconds, 2.5);
  assert.equal(res.referenceVideoBilledSeconds, 3);
  assert.equal(res.billableSeconds, 8);
  assert.equal(res.estimatedTotalUsd, 0.8);
});

test('rejects reference videos longer than requested duration or > 5 clips', () => {
  assert.throws(
    () => estimateBillableSeconds({ duration: 5, referenceVideoSeconds: [3.1, 3.1] }),
    /longer than requested 5s duration/,
  );
  assert.throws(
    () => estimateBillableSeconds({ duration: 30, referenceVideoSeconds: [1, 1, 1, 1, 1, 1] }),
    /at most 5/,
  );
});
