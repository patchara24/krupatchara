import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_KM_STATE } from '../data/seedData';
import {
  computeDashboardSummary,
  filterModulesByPdca,
  PDCA_STAGES,
} from './dashboardMetrics';

test('computeDashboardSummary maps all 12 real topics uniquely', () => {
  const summary = computeDashboardSummary(INITIAL_KM_STATE);
  assert.equal(summary.totalModules, 12);
  assert.equal(summary.modules.length, 12);

  const uniqueIds = new Set(summary.modules.map((m) => m.topicId));
  assert.equal(uniqueIds.size, 12);

  assert.equal(
    summary.completedModules + summary.inProgressModules + summary.pendingModules,
    12
  );
  assert.ok(summary.totalEvidence > 0);
  assert.ok(summary.overallProgressPercent >= 0 && summary.overallProgressPercent <= 100);
});

test('computeDashboardSummary computes 3 PA dimensions from real domains', () => {
  const summary = computeDashboardSummary(INITIAL_KM_STATE);
  assert.equal(summary.paDimensions.length, 3);
  for (const dim of summary.paDimensions) {
    assert.equal(dim.totalTopics, 4);
    assert.ok(dim.percent >= 0 && dim.percent <= 100);
    assert.ok(dim.firstTopicId.length > 0);
  }
});

test('filterModulesByPdca filters correctly for every PDCA+E stage', () => {
  const summary = computeDashboardSummary(INITIAL_KM_STATE);
  const all = filterModulesByPdca(summary.modules, 'all');
  assert.equal(all.length, 12);

  for (const stage of PDCA_STAGES) {
    const filtered = filterModulesByPdca(summary.modules, stage.code);
    assert.ok(filtered.length > 0, `Expected modules for stage ${stage.code}`);
    assert.ok(filtered.every((m) => m.pdca.includes(stage.code)));
  }
});

test('computeDashboardSummary updates progress when topic statuses change', () => {
  const mutated = {
    ...INITIAL_KM_STATE,
    topics: INITIAL_KM_STATE.topics.map((t) => ({
      ...t,
      status: 'ครบถ้วน' as const,
      evidenceRows: t.evidenceRows.map((row) => ({ ...row, status: 'ครบถ้วน' as const })),
    })),
  };

  const summary = computeDashboardSummary(mutated);
  assert.equal(summary.completedModules, 12);
  assert.equal(summary.inProgressModules, 0);
  assert.equal(summary.pendingModules, 0);
  assert.equal(summary.overallProgressPercent, 100);
});
