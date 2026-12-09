import assert from 'node:assert/strict';
import test from 'node:test';
import { buildInsights } from '../lib/core/insights.js';

test('buildInsights aggregates daily buckets, heatmap, failing jobs, slow steps and per-runner stats', () => {
  const now = Date.parse('2026-10-05T15:00:00Z');
  const jobs = [
    {
      runner: 'r1',
      name: 'Build',
      result: 'Succeeded',
      started: '2026-10-04T10:00:00Z',
      finished: '2026-10-04T10:02:00Z',
      duration_sec: 120,
      job_score: 92,
      steps: [
        { name: 'Checkout', result: 'Succeeded', duration_sec: 10 },
        { name: 'Compile', result: 'Succeeded', duration_sec: 100 },
      ],
    },
    {
      runner: 'r1',
      name: 'Build',
      result: 'Failed',
      started: '2026-10-05T10:00:00Z',
      finished: '2026-10-05T10:01:00Z',
      duration_sec: 60,
      job_score: 40,
      steps: [
        { name: 'Checkout', result: 'Succeeded', duration_sec: 8 },
        { name: 'Test', result: 'Failed', duration_sec: 50 },
      ],
    },
    {
      runner: 'r2',
      name: 'Deploy',
      result: 'Succeeded',
      started: '2026-10-05T12:00:00Z',
      finished: '2026-10-05T12:00:30Z',
      duration_sec: 30,
      job_score: 95,
      steps: [{ name: 'Upload', result: 'Succeeded', duration_sec: 25 }],
    },
  ];

  const ins = buildInsights(jobs, { hours: 168, now });
  assert.equal(ins.totals.count, 3);
  assert.equal(ins.totals.ok, 2);
  assert.equal(ins.totals.fail, 1);
  assert.equal(ins.totals.busy_sec, 210);
  assert.equal(ins.totals.runners_active, 2);
  assert.equal(ins.heat.length, 7);
  assert.equal(ins.heat[0].length, 24);
  assert.equal(ins.heat.flat().reduce((a, b) => a + b, 0), 3);
  assert.equal(ins.failing.length, 1);
  assert.equal(ins.failing[0].name, 'Build');
  assert.equal(ins.steps[0].name, 'Compile');
  assert.equal(ins.runners.r1.count, 2);
  assert.equal(ins.runners.r1.streak, 0);
  assert.equal(ins.runners.r1.last_failure.step, 'Test');
  assert.equal(ins.runners.r2.streak, 1);
  assert.equal(ins.runners.r2.last_failure, null);
});
