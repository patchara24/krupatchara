import { REAL_PDF_DOCUMENTS } from '../data/realCurriculumData';
import { KmTopic } from '../types/km';
import {
  computeDashboard2Metrics,
  filterEvidenceBankRows,
  flattenEvidenceBankRows,
  getFlowHighlightedTopicIds,
  INTEGRATED_FLOW_STEPS,
  PDCA_FOOTER_CYCLES,
} from '../utils/dashboard2Metrics';
import { AppActions, escapeHtml, safeUrl, schoolLogoHtml } from './dom';
import { getTopicEmoji, iconSvg } from './icons';

type Dashboard2SubView = 'overview' | 'portfolio' | 'evidence';
type PortfolioStatusFilter = 'all' | 'ครบถ้วน' | 'กำลังดำเนินการ' | 'รอตรวจสอบ';

const CARD_ACCENT_PALETTES = [
  { border: 'border-sky-300 hover:border-sky-500', bg: 'bg-sky-50/75' },
  { border: 'border-pink-300 hover:border-pink-500', bg: 'bg-pink-50/75' },
  { border: 'border-emerald-300 hover:border-emerald-500', bg: 'bg-emerald-50/75' },
  { border: 'border-amber-300 hover:border-amber-500', bg: 'bg-amber-50/75' },
  { border: 'border-rose-300 hover:border-rose-500', bg: 'bg-rose-50/75' },
  { border: 'border-cyan-300 hover:border-cyan-500', bg: 'bg-cyan-50/75' },
  { border: 'border-orange-300 hover:border-orange-500', bg: 'bg-orange-50/75' },
  { border: 'border-lime-300 hover:border-lime-500', bg: 'bg-lime-50/75' },
  { border: 'border-purple-300 hover:border-purple-500', bg: 'bg-purple-50/75' },
  { border: 'border-indigo-300 hover:border-indigo-500', bg: 'bg-indigo-50/75' },
  { border: 'border-fuchsia-300 hover:border-fuchsia-500', bg: 'bg-fuchsia-50/75' },
  { border: 'border-violet-300 hover:border-violet-500', bg: 'bg-violet-50/75' },
];

function topicEmoji(topic: KmTopic): string {
  return getTopicEmoji(topic.id, topic.menuTitle) ?? '📄';
}

export function mountDashboard2View(container: HTMLElement, actions: AppActions): void {
  let subView: Dashboard2SubView = 'overview';
  let activeFlowStep = 0;
  let portfolioFilterStatus: PortfolioStatusFilter = 'all';
  let evidenceSearch = '';
  let evidenceTypeFilter = 'all';

  const renderEvidenceTableMarkup = (): string => {
    const state = actions.getState();
    const allRows = flattenEvidenceBankRows(state.topics ?? []);
    const filtered = filterEvidenceBankRows(allRows, evidenceSearch, evidenceTypeFilter);

    const headerSummary = `<span id="d2-ev-count-label" class="text-xs font-semibold text-zinc-600 tabular-nums">แสดง ${filtered.length} / ${allRows.length} รายการ</span>`;

    if (filtered.length === 0) {
      return `${headerSummary}
        <div class="mt-3 rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] py-10 text-center text-sm text-zinc-500">
          ไม่พบหลักฐานที่ตรงกับคำค้นหา
        </div>`;
    }

    const rowsHtml = filtered
      .map((r, idx) => {
        const href = safeUrl(r.ev.linkUrl);
        return `<tr class="hover:bg-[#FAF6FB]">
          <td class="px-3.5 py-2.5 font-mono text-zinc-500 tabular-nums">${idx + 1}</td>
          <td class="px-3.5 py-2.5">
            <div class="font-bold text-zinc-900">${escapeHtml(r.ev.title)}</div>
            ${r.ev.note ? `<div class="text-[11px] text-zinc-500">${escapeHtml(r.ev.note)}</div>` : ''}
          </td>
          <td class="px-3.5 py-2.5">
            <button type="button" data-open-topic="${escapeHtml(r.topic.id)}" class="cursor-pointer text-left font-semibold text-[#742B90] hover:underline">
              ${escapeHtml(r.topic.menuTitle)}
            </button>
          </td>
          <td class="px-3.5 py-2.5 whitespace-nowrap">${escapeHtml(r.ev.fileType)}</td>
          <td class="px-3.5 py-2.5 font-mono whitespace-nowrap tabular-nums">${escapeHtml(r.ev.recordedDate)}</td>
          <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
            ${
              href
                ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline">
                    <span>เปิด</span>
                    ${iconSvg('external-link', 'h-3 w-3')}
                  </a>`
                : '—'
            }
          </td>
        </tr>`;
      })
      .join('');

    return `<div class="mb-2 flex items-center justify-end">${headerSummary}</div>
      <div class="overflow-x-auto rounded-xl border border-[#E7D8EF]">
        <table class="w-full min-w-[680px] text-left text-xs">
          <thead>
            <tr class="bg-[#742B90] text-white">
              <th class="px-3.5 py-2.5">ที่</th>
              <th class="px-3.5 py-2.5">รายการหลักฐาน</th>
              <th class="px-3.5 py-2.5">หมวดแฟ้มงาน</th>
              <th class="px-3.5 py-2.5">ประเภท</th>
              <th class="px-3.5 py-2.5">วันที่</th>
              <th class="px-3.5 py-2.5 text-right">เชื่อมโยง</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E7D8EF] bg-white">${rowsHtml}</tbody>
        </table>
      </div>`;
  };

  const renderOverviewSubView = (): string => {
    const state = actions.getState();
    const metrics = computeDashboard2Metrics(state);
    const allTopics = state.topics ?? [];
    const flowHighlightIds = getFlowHighlightedTopicIds(activeFlowStep);
    const totalPdfPages = REAL_PDF_DOCUMENTS.reduce((s, d) => s + d.pageCount, 0);
    const standingLabel = state.profile.academicStanding.trim();
    const teacherContextLabel = standingLabel
      ? `บริบทและข้อมูลครู (${standingLabel})`
      : 'บริบทและข้อมูลครูผู้สอน';
    const paImpactLabel = standingLabel
      ? `เชื่อมโยงเกณฑ์ PA ว9/2564 (${standingLabel})`
      : 'เชื่อมโยงเกณฑ์ PA ว9/2564';

    const flowBannerHtml = `<section class="rounded-2xl border border-[#D5B9E1] bg-white p-3.5 shadow-xs">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] px-3.5 py-1 text-xs font-bold text-white">
          ${iconSvg('layers', 'h-3.5 w-3.5 text-[#FDE68A]')}
          <span>กระบวนการพัฒนางานแบบบูรณาการ (Integrated Flow)</span>
        </span>
        ${
          activeFlowStep > 0
            ? `<button type="button" data-d2-flow="0" class="cursor-pointer rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-2.5 py-1 text-[11px] font-semibold text-[#742B90] hover:bg-[#F4ECF7]">
                แสดงครบทุกหัวข้อ
              </button>`
            : `<span class="text-[11px] font-medium text-zinc-500">คลิกขั้นตอนเพื่อกรองหัวข้องานที่เกี่ยวข้อง</span>`
        }
      </div>
      <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        ${INTEGRATED_FLOW_STEPS.map((st) => {
          const isAct = activeFlowStep === st.num;
          return `<button
            type="button"
            data-d2-flow="${st.num}"
            aria-pressed="${isAct}"
            class="relative flex cursor-pointer flex-col items-center rounded-xl border p-2.5 text-center transition ${st.cardTone} ${
              isAct ? 'ring-2 ring-[#742B90] shadow-sm' : 'hover:shadow-xs'
            }"
          >
            <span class="flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white tabular-nums ${st.badgeTone}">${st.num}</span>
            <div class="mt-1.5 text-xs font-bold leading-snug text-zinc-900">${escapeHtml(st.title)}</div>
            <div class="mt-0.5 text-[11px] leading-snug text-zinc-600">${escapeHtml(st.desc)}</div>
          </button>`;
        }).join('')}
      </div>
    </section>`;

    const inputItems: Array<{ label: string; topicId?: string; nav?: string }> = [
      { label: 'โครงการสอน ส22107 · ส23105', topicId: 'syllabus-s22107-s23105' },
      { label: 'โครงสร้างหลักสูตรแกนกลางฯ 2551', topicId: 'd4-curriculum' },
      { label: teacherContextLabel, nav: 'profile-personal' },
      { label: 'ข้อตกลง PA ว9/2564', topicId: 'd3-pa' },
      { label: 'สื่อ ใบงาน และบทบาทสมมติ', topicId: 'd1-media' },
    ];

    const evSummaryItems = [
      { label: 'แผนฯ ส22107 (8 หน่วย)', topicId: 'd1-lesson-plan' },
      { label: 'สื่อ / ใบงาน 1.1–5.4', topicId: 'd1-media' },
      { label: 'ภาระงาน 7 ชิ้น (ส22107/ส23105)', topicId: 'd2-student-works' },
      { label: 'วิจัยในชั้นเรียน (CAR)', topicId: 'd1-research' },
      { label: 'กิจกรรม & สมรรถนะ 5 ข้อ', topicId: 'd2-competency' },
      { label: 'คลังเอกสารต้นฉบับ (3 PDF)', topicId: 'd3-tsar' },
      { label: 'ผลตรวจแผนฯ 29/30 (22 ต.ค. 69)', topicId: 'd1-supervision' },
    ];

    const cards12Html = allTopics
      .map((t, idx) => {
        const pal = CARD_ACCENT_PALETTES[idx % CARD_ACCENT_PALETTES.length];
        const em = topicEmoji(t);
        const dimmed = flowHighlightIds !== null && !flowHighlightIds.includes(t.id);
        const statusDot =
          t.status === 'ครบถ้วน'
            ? 'bg-emerald-500'
            : t.status === 'กำลังดำเนินการ'
              ? 'bg-amber-500'
              : 'bg-zinc-400';
        return `<button
          type="button"
          data-open-topic="${escapeHtml(t.id)}"
          data-d2-topic-card="${escapeHtml(t.id)}"
          title="${escapeHtml(t.menuTitle)}"
          class="group relative flex cursor-pointer flex-col items-center justify-between rounded-xl border p-2.5 text-center transition ${pal.border} ${pal.bg} ${
            dimmed ? 'opacity-35' : 'shadow-2xs'
          }"
        >
          <div class="flex w-full items-center justify-end">
            <span class="h-2 w-2 rounded-full ${statusDot}" title="${escapeHtml(t.status)}"></span>
          </div>
          <div class="my-1 text-xl leading-none" aria-hidden="true">${escapeHtml(em)}</div>
          <div class="line-clamp-2 text-[11px] font-bold leading-tight text-[#2A0F35] group-hover:text-[#742B90]">
            ${escapeHtml(t.menuTitle)}
          </div>
          <div class="mt-1 text-[10px] font-medium text-zinc-600 tabular-nums">
            ${t.evidenceRows?.length ?? 0} หลักฐาน
          </div>
        </button>`;
      })
      .join('');

    const pdfQuickHtml = `<section class="rounded-2xl border border-[#D5B9E1] bg-white p-3.5 shadow-xs">
      <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-xs font-bold text-[#742B90]">
          ${iconSvg('file-text', 'h-4 w-4')}
          <span>เอกสารต้นฉบับ PDF ประจำภาคเรียนที่ 2/2569 (${REAL_PDF_DOCUMENTS.length} ไฟล์ · ${totalPdfPages} หน้า)</span>
        </span>
        <button type="button" data-open-topic="d3-tsar" class="cursor-pointer text-[11px] font-bold text-[#742B90] hover:underline">
          เปิดอ่านทั้งหมด →
        </button>
      </div>
      <div class="grid gap-2.5 sm:grid-cols-3">
        ${REAL_PDF_DOCUMENTS.map((pd) => {
          const href = safeUrl(pd.url);
          return `<a
            href="${escapeHtml(href)}"
            target="_blank"
            rel="noopener noreferrer"
            class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/75 p-3 text-left transition hover:border-[#742B90] hover:bg-white"
          >
            <div class="flex items-center justify-between text-[11px] font-bold text-[#742B90]">
              <span>${escapeHtml(pd.subjectCode)}</span>
              <span class="tabular-nums">${pd.pageCount} หน้า</span>
            </div>
            <div class="mt-1 line-clamp-2 text-xs font-bold text-[#2A0F35]">${escapeHtml(pd.title)}</div>
          </a>`;
        }).join('')}
      </div>
    </section>`;

    const ringCirc = 2 * Math.PI * 36;
    const ringDash = (metrics.completionPercent / 100) * ringCirc;

    const importantDocs = [
      { id: 'syllabus-s22107-s23105', code: 'PDF', label: 'โครงการสอน 2 วิชา', sub: 'ส22107 · ส23105' },
      { id: 'd1-lesson-plan', code: '89 น.', label: 'แผนฯ ส22107', sub: 'ครบ 8 หน่วย' },
      { id: 'd1-supervision', code: '29/30', label: 'ผลตรวจแผนฯ', sub: 'ระดับดีมาก' },
      { id: 'd3-tsar', code: '3 PDF', label: 'คลังเอกสารต้นฉบับ', sub: 'อ่านฉบับเต็ม' },
    ];

    return `<div class="space-y-3">
      ${flowBannerHtml}

      <section class="grid gap-3 xl:grid-cols-12">
        <div class="min-w-0 rounded-2xl border border-sky-200 bg-white p-3 shadow-xs xl:col-span-3">
          <div class="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0284C7] px-3 py-2 text-xs font-bold text-white">
            ${iconSvg('book-open', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
            <span>INPUT : ปัจจัยนำเข้า</span>
          </div>
          <div class="mt-2.5 space-y-1.5">
            ${inputItems
              .map((inIt) => {
                const attr = inIt.topicId
                  ? `data-open-topic="${escapeHtml(inIt.topicId)}"`
                  : `data-nav="${escapeHtml(inIt.nav ?? 'profile-personal')}"`;
                return `<button type="button" ${attr} class="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-sky-100 bg-sky-50/50 px-2.5 py-2 text-left text-xs font-medium text-zinc-800 hover:border-sky-300 hover:bg-sky-50">
                  <span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span>
                  <span class="truncate">${escapeHtml(inIt.label)}</span>
                </button>`;
              })
              .join('')}
          </div>
        </div>

        <div class="min-w-0 rounded-2xl border border-[#D5B9E1] bg-white p-3 shadow-xs xl:col-span-6">
          <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] px-3.5 py-1 text-xs font-bold text-white">
              ${iconSvg('folder-open', 'h-3.5 w-3.5 text-[#FDE68A]')}
              <span>แฟ้มงานครู ${allTopics.length} หัวข้อ</span>
            </span>
            <button type="button" data-d2-subview="portfolio" class="cursor-pointer text-[11px] font-bold text-[#742B90] hover:underline">
              ดูแบบรายการทั้งหมด →
            </button>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">${cards12Html}</div>
        </div>

        <div class="min-w-0 rounded-2xl border border-indigo-200 bg-white p-3 shadow-xs xl:col-span-3">
          <div class="flex items-center justify-between gap-1 rounded-xl bg-gradient-to-r from-[#4338CA] to-[#6366F1] px-3 py-2 text-xs font-bold text-white">
            <span class="flex items-center gap-1.5 truncate">
              ${iconSvg('file-text', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
              <span>EVIDENCE : หลักฐาน</span>
            </span>
            <span class="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] tabular-nums">${metrics.totalEvidenceRows}</span>
          </div>
          <div class="mt-2.5 space-y-1.5">
            ${evSummaryItems
              .map((evc) => {
                return `<button type="button" data-open-topic="${escapeHtml(evc.topicId)}" class="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50/45 px-2.5 py-1.5 text-left text-xs font-medium text-zinc-800 hover:border-indigo-300 hover:bg-indigo-50">
                  <span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span>
                  <span class="flex-1 truncate">${escapeHtml(evc.label)}</span>
                </button>`;
              })
              .join('')}
            <button type="button" data-d2-subview="evidence" class="mt-1 flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#F4ECF7] px-2.5 py-1.5 text-[11px] font-bold text-[#742B90] hover:bg-[#E7D8EF]">
              ${iconSvg('search', 'h-3 w-3')}
              <span>เปิดคลังหลักฐานทั้งหมด (${metrics.totalEvidenceRows})</span>
            </button>
          </div>
        </div>
      </section>

      ${pdfQuickHtml}

      <section class="grid gap-3 md:grid-cols-3">
        <div class="min-w-0 rounded-2xl border border-blue-200 bg-white p-3 shadow-xs">
          <div class="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] px-3 py-2 text-xs font-bold text-white">
            ${iconSvg('file-text', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
            <span>OUTPUT : ผลผลิตจริง</span>
          </div>
          <ul class="mt-2.5 space-y-1.5 text-xs text-zinc-800">
            <li><button type="button" data-open-topic="d1-lesson-plan" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>แผนฯ ส22107 ครบ 8 หน่วย (89 หน้า)</span></button></li>
            <li><button type="button" data-open-topic="d1-media" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>ใบงานที่ 1.1–5.4 &amp; เกณฑ์ Rubrics</span></button></li>
            <li><button type="button" data-open-topic="d2-student-works" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>ภาระงาน ส22107 (4) &amp; ส23105 (3)</span></button></li>
            <li><button type="button" data-open-topic="d3-tsar" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>คลังเอกสาร PDF ต้นฉบับ (3 ไฟล์)</span></button></li>
          </ul>
        </div>

        <div class="min-w-0 rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs">
          <div class="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#10B981] px-3 py-2 text-xs font-bold text-white">
            ${iconSvg('shield-check', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
            <span>OUTCOME : ผลลัพธ์</span>
          </div>
          <ul class="mt-2.5 space-y-1.5 text-xs text-zinc-800">
            <li><button type="button" data-open-topic="d1-supervision" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>ผลตรวจแผนฯ ส22107: 29/30 (ดีมาก)</span></button></li>
            <li><button type="button" data-open-topic="d2-competency" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>พัฒนาสมรรถนะ 5 ข้อในคาบ 2/2569</span></button></li>
            <li><button type="button" data-open-topic="d2-character" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>คุณลักษณะ 9 ข้อ (เกณฑ์ประเมิน 10 คะแนน)</span></button></li>
            <li><button type="button" data-open-topic="d1-research" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>เตรียมการวิจัยในชั้นเรียน (CAR 2/2569)</span></button></li>
          </ul>
        </div>

        <div class="min-w-0 rounded-2xl border border-purple-200 bg-white p-3 shadow-xs">
          <div class="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#742B90] to-[#9333EA] px-3 py-2 text-xs font-bold text-white">
            ${iconSvg('award', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
            <span>IMPACT : ความเชื่อมโยง</span>
          </div>
          <ul class="mt-2.5 space-y-1.5 text-xs text-zinc-800">
            <li><button type="button" data-open-topic="syllabus-s22107-s23105" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>วัดผล K:P:A = 60:20:20 ครบ 2 วิชา</span></button></li>
            <li><button type="button" data-open-topic="d4-curriculum" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>เทียบเคียงหลักสูตรฯ 2551 &amp; สู่สากล</span></button></li>
            <li><button type="button" data-open-topic="d3-plc" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>PLC กลุ่มสาระฯ วันศุกร์ คาบ 5</span></button></li>
            <li><button type="button" data-open-topic="d3-pa" class="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="shrink-0 text-emerald-600">${iconSvg('check', 'h-3.5 w-3.5')}</span><span>${escapeHtml(paImpactLabel)}</span></button></li>
          </ul>
        </div>
      </section>

      <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white shadow-xs">
        <div class="flex items-center justify-center gap-2 bg-gradient-to-r from-[#1E3A8A] via-[#5B2072] to-[#742B90] px-4 py-2.5 text-white">
          ${iconSvg('layout-dashboard', 'h-4 w-4 text-[#FDE68A]')}
          <h2 class="font-display text-sm font-bold">Dashboard ผลงานครู</h2>
        </div>
        <div class="grid gap-4 p-4 lg:grid-cols-2">
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg viewBox="0 0 88 88" class="h-24 w-24 -rotate-90" aria-hidden="true">
                  <circle cx="44" cy="44" r="36" fill="none" stroke="#EDE9FE" stroke-width="10" />
                  <circle cx="44" cy="44" r="36" fill="none" stroke="#16A34A" stroke-width="10" stroke-linecap="round" stroke-dasharray="${ringDash.toFixed(1)} ${ringCirc.toFixed(1)}" />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span class="text-[9px] font-semibold leading-tight text-zinc-600">ความก้าวหน้า</span>
                  <span class="font-display text-lg font-bold leading-none text-[#16A34A] tabular-nums">${metrics.completionPercent}%</span>
                </div>
              </div>
              <div class="min-w-0 flex-1 space-y-1.5 text-xs">
                <button type="button" data-d2-portfolio-status="ครบถ้วน" class="flex w-full cursor-pointer items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-left hover:bg-emerald-100">
                  <span class="font-medium text-emerald-900">ดำเนินการแล้ว</span>
                  <span class="font-bold text-emerald-700 tabular-nums">${metrics.completedMenus} หมวด</span>
                </button>
                <button type="button" data-d2-portfolio-status="กำลังดำเนินการ" class="flex w-full cursor-pointer items-center justify-between rounded-lg bg-amber-50 px-2.5 py-1.5 text-left hover:bg-amber-100">
                  <span class="font-medium text-amber-900">กำลังดำเนินการ</span>
                  <span class="font-bold text-amber-700 tabular-nums">${metrics.inProgressMenus} หมวด</span>
                </button>
              </div>
            </div>

            <div class="border-t border-[#E7D8EF] pt-3">
              <div class="mb-2 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] py-1 text-center text-xs font-bold text-white">
                สรุปข้อมูลจริง (Verified Metrics)
              </div>
              <div class="grid grid-cols-3 gap-2">
                ${metrics.outcomeCards
                  .map(
                    (oc) => `<button type="button" data-open-topic="${escapeHtml(oc.topicId)}" class="cursor-pointer rounded-xl border p-2 text-center transition hover:shadow-xs ${oc.tone}">
                      <div class="text-base leading-none" aria-hidden="true">${oc.emoji}</div>
                      <div class="mt-1 text-[10px] font-bold leading-tight">${escapeHtml(oc.title)}</div>
                      <div class="mt-0.5 font-display text-xs font-bold tabular-nums ${oc.valColor}">${escapeHtml(oc.value)}</div>
                    </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <div>
              <div class="mb-2.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] py-1 text-center text-xs font-bold text-white">
                ความครบถ้วนตามกลุ่มงาน
              </div>
              <div class="space-y-2.5">
                ${metrics.paDomains
                  .map(
                    (pa) => `<button type="button" data-open-topic="${escapeHtml(pa.firstTopicId)}" class="group block w-full cursor-pointer text-left">
                      <div class="flex items-center justify-between gap-2 text-xs font-semibold text-zinc-800">
                        <span class="truncate group-hover:text-[#742B90]">${escapeHtml(pa.label)}</span>
                        <span class="shrink-0 font-mono font-bold text-[#742B90] tabular-nums">${pa.percent}%</span>
                      </div>
                      <div class="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">
                        <div class="h-full rounded-full bg-gradient-to-r ${pa.color}" style="width:${pa.percent}%"></div>
                      </div>
                    </button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="border-t border-[#E7D8EF] pt-3">
              <div class="mb-2.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] py-1 text-center text-xs font-bold text-white">
                เอกสารสำคัญในภาคเรียน 2/2569
              </div>
              <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
                ${importantDocs
                  .map(
                    (rep) => `<button type="button" data-open-topic="${escapeHtml(rep.id)}" class="flex cursor-pointer flex-col items-center rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] p-2 text-center transition hover:border-[#742B90] hover:bg-white">
                      <span class="rounded-md bg-[#742B90] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FDE68A]">${escapeHtml(rep.code)}</span>
                      <span class="mt-1.5 text-[11px] font-bold leading-tight text-[#2A0F35]">${escapeHtml(rep.label)}</span>
                      <span class="text-[10px] text-zinc-500">${escapeHtml(rep.sub)}</span>
                    </button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="rounded-2xl border border-[#D5B9E1] bg-white p-3.5 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D8EF] pb-2.5">
          <div class="flex items-center gap-2 text-xs font-bold text-[#742B90]">
            ${iconSvg('calendar', 'h-4 w-4')}
            <span>สรุปภาระงานและตารางสอน · ภาคเรียนที่ 2/2569 (${metrics.totalTeachingHours} ชม./สัปดาห์)</span>
          </div>
          <div class="flex gap-2">
            <button type="button" data-nav="home-schedule" class="cursor-pointer rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-2.5 py-1 text-[11px] font-bold text-[#742B90] hover:bg-[#F4ECF7]">
              เปิดตารางสอน
            </button>
            <button type="button" data-nav="home-workload" class="cursor-pointer rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-2.5 py-1 text-[11px] font-bold text-[#742B90] hover:bg-[#F4ECF7]">
              เปิดภาระงาน
            </button>
          </div>
        </div>
        <div class="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          ${(state.workload ?? [])
            .map(
              (w) => `<button type="button" data-nav="home-workload" class="cursor-pointer rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/75 p-2.5 text-left transition hover:border-[#814297]">
                <div class="flex items-center justify-between gap-2">
                  <span class="truncate text-[11px] font-bold text-[#742B90]">${escapeHtml(w.category)}</span>
                  <span class="shrink-0 rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#2A0F35] tabular-nums">${w.hoursPerWeek} ชม.</span>
                </div>
                <div class="mt-1 line-clamp-2 text-[11px] font-medium text-zinc-700">${escapeHtml(w.taskTitle)}</div>
              </button>`
            )
            .join('')}
        </div>
      </section>

      <section class="rounded-2xl border border-[#D5B9E1] bg-white p-3 shadow-xs">
        <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B2072] to-[#814297] px-4 py-2 text-white">
            ${iconSvg('refresh-cw', 'h-4 w-4 text-[#FDE68A]')}
            <span class="font-display text-xs font-bold sm:text-sm">วงจรพัฒนาต่อเนื่อง (Integrated PDCA)</span>
          </div>
          <div class="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            ${PDCA_FOOTER_CYCLES.map((cy) => {
              const isAct = activeFlowStep === cy.step;
              return `<button
                type="button"
                data-d2-pdca="${cy.step}"
                aria-pressed="${isAct}"
                class="flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${cy.border} ${
                  isAct ? 'ring-2 ring-[#742B90]' : 'hover:shadow-xs'
                }"
              >
                <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${cy.badge}">${cy.letter}</span>
                <span class="text-xs font-bold leading-tight text-zinc-900">${escapeHtml(cy.title)}</span>
              </button>`;
            }).join('')}
          </div>
        </div>
      </section>
    </div>`;
  };

  const renderPortfolioSubView = (): string => {
    const state = actions.getState();
    const standingLabel = state.profile.academicStanding.trim();
    const portfolioKicker = standingLabel
      ? `E-PORTFOLIO · ระบบแฟ้มงานครู (${standingLabel})`
      : 'E-PORTFOLIO · ระบบแฟ้มงานครู';
    const topics = (state.topics ?? []).filter((t) => {
      if (portfolioFilterStatus === 'all') return true;
      return t.status === portfolioFilterStatus;
    });

    const filterStatuses: PortfolioStatusFilter[] = ['all', 'ครบถ้วน', 'กำลังดำเนินการ', 'รอตรวจสอบ'];

    return `<div class="space-y-4 rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7D8EF] pb-4">
        <div>
          <div class="text-xs font-bold text-[#742B90]">${escapeHtml(portfolioKicker)}</div>
          <h2 class="mt-0.5 text-xl font-bold text-[#2A0F35]">หัวข้องานทั้งหมด (${topics.length} รายการ)</h2>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${filterStatuses
            .map((st) => {
              const lbl = st === 'all' ? 'ทั้งหมด' : st;
              const isSel = portfolioFilterStatus === st;
              return `<button type="button" data-d2-portfolio-status="${escapeHtml(st)}" class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold ${
                isSel
                  ? 'bg-[#742B90] text-white'
                  : 'border border-[#D5B9E1] bg-[#FAF6FB] text-[#2A0F35] hover:bg-[#F4ECF7]'
              }">${escapeHtml(lbl)}</button>`;
            })
            .join('')}
          <button type="button" data-d2-subview="overview" class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D5B9E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB]">
            ${iconSvg('arrow-left', 'h-3.5 w-3.5')}
            <span>กลับภาพรวม</span>
          </button>
        </div>
      </div>

      ${
        topics.length === 0
          ? `<div class="py-12 text-center text-sm text-zinc-500">ไม่พบหมวดงานในสถานะที่เลือก</div>`
          : `<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              ${topics
                .map((t) => {
                  const stBadge =
                    t.status === 'ครบถ้วน'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : t.status === 'กำลังดำเนินการ'
                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                        : 'border-zinc-200 bg-zinc-100 text-zinc-700';
                  return `<button type="button" data-open-topic="${escapeHtml(t.id)}" class="flex cursor-pointer flex-col justify-between rounded-xl border border-[#D5B9E1] bg-[#FAF6FB]/60 p-4 text-left transition hover:border-[#742B90] hover:bg-white hover:shadow-xs">
                    <div>
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xl leading-none" aria-hidden="true">${escapeHtml(topicEmoji(t))}</span>
                        <span class="rounded-md border px-2 py-0.5 text-[11px] font-bold ${stBadge}">${escapeHtml(t.status)}</span>
                      </div>
                      <h3 class="mt-2.5 text-sm font-bold text-[#2A0F35]">${escapeHtml(t.menuTitle)}</h3>
                      <p class="mt-1 line-clamp-2 text-xs text-zinc-600">${escapeHtml(t.description)}</p>
                    </div>
                    <div class="mt-3 flex items-center justify-between border-t border-[#E7D8EF] pt-2.5 text-[11px] font-semibold text-[#742B90]">
                      <span class="truncate tabular-nums">${t.evidenceRows?.length ?? 0} หลักฐาน · ${escapeHtml(t.indicatorCode)}</span>
                      <span class="shrink-0">เปิดดู →</span>
                    </div>
                  </button>`;
                })
                .join('')}
            </div>`
      }
    </div>`;
  };

  const renderEvidenceSubView = (): string => {
    const state = actions.getState();
    const allRows = flattenEvidenceBankRows(state.topics ?? []);
    const fileTypes = ['all'];
    for (const r of allRows) {
      if (r.ev.fileType && !fileTypes.includes(r.ev.fileType)) {
        fileTypes.push(r.ev.fileType);
      }
    }

    return `<div class="space-y-4 rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs sm:p-6">
      <div class="flex flex-col justify-between gap-3 border-b border-[#E7D8EF] pb-4 sm:flex-row sm:items-end">
        <div>
          <div class="text-xs font-bold text-[#742B90]">EVIDENCE BANK · หลักฐานเชิงประจักษ์</div>
          <h2 class="mt-0.5 text-xl font-bold text-[#2A0F35]">คลังหลักฐานและเอกสารอ้างอิง (${allRows.length} รายการ)</h2>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input
            id="d2-ev-search-input"
            type="search"
            value="${escapeHtml(evidenceSearch)}"
            placeholder="ค้นหาชื่อเอกสาร หรือหมวด..."
            class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-3 py-1.5 text-xs text-zinc-900 focus:border-[#742B90] focus:outline-none"
          />
          <select
            id="d2-ev-type-select"
            aria-label="กรองตามประเภทไฟล์"
            class="rounded-lg border border-[#D5B9E1] bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-[#742B90] focus:outline-none"
          >
            ${fileTypes
              .map(
                (ft) =>
                  `<option value="${escapeHtml(ft)}" ${evidenceTypeFilter === ft ? 'selected' : ''}>${escapeHtml(
                    ft === 'all' ? 'ทุกประเภทไฟล์' : ft
                  )}</option>`
              )
              .join('')}
          </select>
          <button type="button" data-d2-subview="overview" class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D5B9E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB]">
            ${iconSvg('arrow-left', 'h-3.5 w-3.5')}
            <span>กลับภาพรวม</span>
          </button>
        </div>
      </div>

      <div id="d2-ev-results-host">${renderEvidenceTableMarkup()}</div>
    </div>`;
  };

  const render = (): void => {
    const state = actions.getState();
    const metrics = computeDashboard2Metrics(state);

    const bannerHtml = `<section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-gradient-to-r from-[#FDFBFE] via-[#FAF5FC] to-[#F3E9FA] px-4 py-3.5 shadow-xs space-y-3">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex items-center gap-3">
          ${schoolLogoHtml('h-11 w-11 rounded-xl p-1 ring-1 ring-[#D5B9E1]')}
          <div class="min-w-0">
            <div class="font-display text-sm font-bold text-[#2A0F35] sm:text-base">
              ${escapeHtml(state.profile.schoolName)}
            </div>
            <div class="truncate text-[11px] font-medium text-[#742B90]">
              ${escapeHtml(state.profile.affiliation)}
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-start gap-1.5 lg:justify-end shrink-0">
          <button
            type="button"
            data-d2-subview="overview"
            class="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              subView === 'overview'
                ? 'bg-[#742B90] text-white shadow-xs'
                : 'border border-[#D5B9E1] bg-white text-[#2A0F35] hover:bg-[#F4ECF7]'
            }"
          >ภาพรวม (Integrated Flow)</button>
          <button
            type="button"
            data-d2-subview="portfolio"
            class="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              subView === 'portfolio'
                ? 'bg-[#742B90] text-white shadow-xs'
                : 'border border-[#D5B9E1] bg-white text-[#2A0F35] hover:bg-[#F4ECF7]'
            }"
          >แฟ้มงานทั้งหมด (${metrics.totalMenus})</button>
          <button
            type="button"
            data-d2-subview="evidence"
            class="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              subView === 'evidence'
                ? 'bg-[#742B90] text-white shadow-xs'
                : 'border border-[#D5B9E1] bg-white text-[#2A0F35] hover:bg-[#F4ECF7]'
            }"
          >คลังหลักฐาน (${metrics.totalEvidenceRows})</button>
        </div>
      </div>

      <div class="border-t border-[#E7D8EF] pt-3 text-center">
        <div class="inline-block rounded-2xl bg-gradient-to-r from-[#5B2072] via-[#742B90] to-[#9333EA] px-5 py-1.5 text-white shadow-sm sm:px-7">
          <h1 class="font-display text-sm font-bold tracking-tight sm:text-lg">
            แผนผังระบบแฟ้มงานครูและ Dashboard ผลงานรายบุคคล
          </h1>
        </div>
        <div class="mt-2">
          <span class="inline-block rounded-md border border-[#D5B9E1] bg-white/95 px-3.5 py-0.5 text-[11px] font-semibold text-[#431853]">
            Integrated Teacher Portfolio System · ส22107 เศรษฐศาสตร์ 2 · ส23105 ศาสนาฯ 6 · ภาคเรียนที่ 2/2569
          </span>
        </div>
      </div>
    </section>`;

    let bodyHtml = '';
    if (subView === 'portfolio') {
      bodyHtml = renderPortfolioSubView();
    } else if (subView === 'evidence') {
      bodyHtml = renderEvidenceSubView();
    } else {
      bodyHtml = renderOverviewSubView();
    }

    container.innerHTML = `<div class="space-y-3 pb-2">${bannerHtml}${bodyHtml}</div>`;

    container.querySelectorAll<HTMLElement>('[data-d2-subview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.d2Subview as Dashboard2SubView | undefined;
        if (!next) return;
        subView = next;
        if (next === 'portfolio' && btn.dataset.d2PortfolioStatus === undefined) {
          portfolioFilterStatus = 'all';
        }
        render();
      });
    });

    container.querySelectorAll<HTMLElement>('[data-d2-flow]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Number(btn.dataset.d2Flow ?? '0');
        activeFlowStep = activeFlowStep === next ? 0 : next;
        render();
      });
    });

    container.querySelectorAll<HTMLElement>('[data-d2-pdca]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = Number(btn.dataset.d2Pdca ?? '0');
        activeFlowStep = activeFlowStep === step ? 0 : step;
        subView = 'overview';
        render();
      });
    });

    container.querySelectorAll<HTMLElement>('[data-d2-portfolio-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = btn.dataset.d2PortfolioStatus as PortfolioStatusFilter | undefined;
        if (!st) return;
        portfolioFilterStatus = st;
        subView = 'portfolio';
        render();
      });
    });

    const evSearchInput = container.querySelector<HTMLInputElement>('#d2-ev-search-input');
    const evTypeSelect = container.querySelector<HTMLSelectElement>('#d2-ev-type-select');
    const evResultsHost = container.querySelector<HTMLElement>('#d2-ev-results-host');

    const updateEvidenceResults = (): void => {
      if (evResultsHost) {
        evResultsHost.innerHTML = renderEvidenceTableMarkup();
      }
    };

    evSearchInput?.addEventListener('input', () => {
      evidenceSearch = evSearchInput.value;
      updateEvidenceResults();
    });

    evTypeSelect?.addEventListener('change', () => {
      evidenceTypeFilter = evTypeSelect.value;
      updateEvidenceResults();
    });
  };

  render();
}
