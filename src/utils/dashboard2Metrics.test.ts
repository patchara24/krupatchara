import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_KM_STATE } from '../data/seedData';
import {
  computeDashboard2Metrics,
  filterEvidenceBankRows,
  flattenEvidenceBankRows,
  getFlowHighlightedTopicIds,
  INTEGRATED_FLOW_STEPS,
  PDCA_FOOTER_CYCLES,
} from './dashboard2Metrics';

test('computeDashboard2Metrics calculates 12 menus, 3 PA domains, and 3 verified outcome cards', () => {
  const metrics = computeDashboard2Metrics(INITIAL_KM_STATE);
  assert.equal(metrics.totalMenus, 12);
  assert.equal(metrics.completedMenus + metrics.inProgressMenus + metrics.pendingMenus, 12);
  assert.equal(metrics.totalTeachingHours, 22);
  assert.equal(metrics.paDomains.length, 3);
  assert.equal(metrics.outcomeCards.length, 3);
  assert.ok(metrics.totalEvidenceRows >= 20);
  assert.ok(metrics.completionPercent >= 0 && metrics.completionPercent <= 100);
});

test('INTEGRATED_FLOW_STEPS and PDCA_FOOTER_CYCLES cover all 12 topics cleanly', () => {
  assert.equal(INTEGRATED_FLOW_STEPS.length, 5);
  assert.equal(PDCA_FOOTER_CYCLES.length, 4);

  const coveredIds = new Set<string>();
  for (const step of INTEGRATED_FLOW_STEPS) {
    const ids = getFlowHighlightedTopicIds(step.num);
    assert.ok(ids && ids.length > 0);
    ids.forEach((id) => coveredIds.add(id));
  }
  assert.equal(coveredIds.size, 12);
  assert.equal(getFlowHighlightedTopicIds(0), null);
});

test('flattenEvidenceBankRows and filterEvidenceBankRows filter by query and file type', () => {
  const allRows = flattenEvidenceBankRows(INITIAL_KM_STATE.topics);
  assert.ok(allRows.length >= 20);

  const pdfRows = filterEvidenceBankRows(allRows, '', 'PDF');
  assert.ok(pdfRows.length > 0);
  assert.ok(pdfRows.every((r) => r.ev.fileType === 'PDF'));

  const s22107Rows = filterEvidenceBankRows(allRows, 'ส22107', 'all');
  assert.ok(s22107Rows.length > 0);
  assert.ok(
    s22107Rows.every(
      (r) =>
        r.ev.title.toLowerCase().includes('ส22107') ||
        r.topic.menuTitle.toLowerCase().includes('ส22107') ||
        r.ev.note.toLowerCase().includes('ส22107')
    )
  );
});
