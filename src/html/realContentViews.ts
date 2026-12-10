import {
  ALL_SYLLABUS_ASSIGNMENTS,
  CourseSyllabusData,
  LESSON_PLANS_S22107,
  NSSC_CURRICULUM_FRAMEWORKS,
  OFFICIAL_APPROVAL_MEMO,
  REAL_PDF_DOCUMENTS,
  SUPERVISION_EVALUATION,
  SYLLABUS_S22107,
  SYLLABUS_S23105,
} from '../data/realCurriculumData';
import { KmDatabaseState, KmTopic } from '../types/km';
import { AppActions, escapeHtml, safeUrl } from './dom';
import { iconSvg } from './icons';

// Interactive per-topic UI state preserved across re-renders
let activeSyllabusTab: 'S22107' | 'S23105' = 'S22107';
let showSyllabusPdfPreview = false;
let activeLessonUnitNumber = 1;
let showLessonPdfPreview = false;
let activeAssignmentFilter: 'all' | 'ส22107' | 'ส23105' = 'all';
let activeArchivePdfId = REAL_PDF_DOCUMENTS[0]?.id ?? 'pdf-plan-s22107';

const SPECIAL_TOPIC_IDS = new Set([
  'syllabus-s22107-s23105',
  'd1-lesson-plan',
  'd1-supervision',
  'd4-curriculum',
  'd2-student-works',
  'd1-media',
  'd2-character',
  'd2-competency',
  'd3-plc',
  'd1-research',
  'd3-pa',
  'd3-tsar',
]);

export function hasRealTopicSpecialView(topicId: string): boolean {
  return SPECIAL_TOPIC_IDS.has(topicId);
}

function renderPdfEmbedBox(pdfUrl: string, title: string): string {
  const href = safeUrl(pdfUrl);
  if (!href) return '';
  return `<div class="mt-4 overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D8EF] bg-[#FAF6FB] px-4 py-2.5 text-xs">
      <span class="font-bold text-[#431853]">เอกสารต้นฉบับ: ${escapeHtml(title)}</span>
      <div class="flex items-center gap-3">
        <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline">
          <span>เปิดเต็มหน้าจอ</span>
          ${iconSvg('external-link', 'h-3.5 w-3.5')}
        </a>
        <a href="${escapeHtml(href)}" download class="inline-flex items-center gap-1 font-semibold text-zinc-700 hover:text-[#742B90] hover:underline">
          ${iconSvg('download', 'h-3.5 w-3.5')}
          <span>ดาวน์โหลด PDF</span>
        </a>
      </div>
    </div>
    <iframe src="${escapeHtml(href)}" title="${escapeHtml(title)}" class="h-[520px] w-full border-0 bg-zinc-100"></iframe>
  </div>`;
}

function renderSyllabusView(): string {
  const s: CourseSyllabusData = activeSyllabusTab === 'S22107' ? SYLLABUS_S22107 : SYLLABUS_S23105;
  const totalHours = s.scheduleRows.reduce((sum, r) => sum + r.hours, 0);
  const totalWeight = s.scheduleRows.reduce((sum, r) => sum + r.weightScore, 0);

  return `<div class="space-y-6">
    <!-- Subject Switcher -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-4 sm:p-5">
      <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div class="flex flex-wrap gap-2">
          <button type="button" data-syllabus-tab="S22107" class="rounded-lg border px-4 py-2 text-xs font-bold transition whitespace-nowrap ${
            activeSyllabusTab === 'S22107'
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]'
          }">ส22107 เศรษฐศาสตร์ 2 (ม.2 · 8 ตัวชี้วัด)</button>
          <button type="button" data-syllabus-tab="S23105" class="rounded-lg border px-4 py-2 text-xs font-bold transition whitespace-nowrap ${
            activeSyllabusTab === 'S23105'
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]'
          }">ส23105 ศาสนา ศีลธรรม จริยธรรม 6 (ม.3 · 10 ตัวชี้วัด)</button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="toggle-syllabus-pdf" class="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB] whitespace-nowrap">
            ${iconSvg('file-text', 'h-3.5 w-3.5')}
            <span>${showSyllabusPdfPreview ? 'ซ่อนเอกสาร PDF ต้นฉบับ' : 'เปิดอ่าน PDF โครงการสอน'}</span>
          </button>
          <a href="${escapeHtml(safeUrl(s.pdfUrl))}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg bg-[#FAF6FB] px-3 py-2 text-xs font-semibold text-[#431853] ring-1 ring-[#D5B9E1] hover:bg-[#F4ECF7] whitespace-nowrap">
            <span>ไฟล์ PDF ฉบับเต็ม</span>
            ${iconSvg('external-link', 'h-3.5 w-3.5')}
          </a>
        </div>
      </div>

      <dl class="mt-4 grid gap-3 border-t border-[#E7D8EF] pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <dt class="text-zinc-500">รหัสวิชา / รายวิชา</dt>
          <dd class="mt-1 font-bold text-[#2A0F35]">${escapeHtml(s.subjectCode)} ${escapeHtml(s.subjectName)}</dd>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <dt class="text-zinc-500">หน่วยกิต / เวลาเรียน</dt>
          <dd class="mt-1 font-bold text-[#2A0F35] tabular-nums">${s.credits.toFixed(1)} หน่วยกิต · ${s.hoursPerWeek} ชม./สัปดาห์ (${s.totalHours} ชม.)</dd>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <dt class="text-zinc-500">ระดับชั้น / ภาคเรียน</dt>
          <dd class="mt-1 font-bold text-[#2A0F35]">${escapeHtml(s.gradeLevel)}</dd>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <dt class="text-zinc-500">ครูผู้สอนในโครงการสอน</dt>
          <dd class="mt-1 font-bold text-[#431853]">${escapeHtml(s.teachers.join(', '))}</dd>
        </div>
      </dl>

      ${showSyllabusPdfPreview ? renderPdfEmbedBox(s.pdfUrl, `โครงการสอน ${s.subjectCode} ${s.subjectName}`) : ''}
    </section>

    <!-- Course Description + Indicators -->
    <div class="grid gap-6 lg:grid-cols-12">
      <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-5 space-y-3">
        <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">คำอธิบายรายวิชา (${escapeHtml(s.subjectCode)})</h3>
        <div class="space-y-2.5 text-xs leading-relaxed text-zinc-800">
          ${s.courseDescription.map((para) => `<p>${escapeHtml(para)}</p>`).join('')}
        </div>
      </section>

      <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-7 space-y-3">
        <div class="flex items-center justify-between border-b border-[#E7D8EF] pb-2.5">
          <h3 class="text-sm font-bold text-[#431853]">มาตรฐานการเรียนรู้และตัวชี้วัด</h3>
          <span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">รวม ${s.indicators.length} ตัวชี้วัด</span>
        </div>
        <ol class="divide-y divide-[#E7D8EF] text-xs">
          ${s.indicators
            .map(
              (ind, i) => `<li class="flex gap-3 py-2.5">
                <span class="w-6 shrink-0 font-mono font-bold text-[#742B90] tabular-nums">${i + 1}.</span>
                <div>
                  <span class="font-mono font-bold text-[#431853]">${escapeHtml(ind.code)}</span>
                  <span class="ml-1.5 text-zinc-800">${escapeHtml(ind.description)}</span>
                </div>
              </li>`
            )
            .join('')}
        </ol>
      </section>
    </div>

    <!-- 20-Week / Unit Teaching Schedule -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">กำหนดการสอนและกิจกรรมตลอดภาคเรียน (${escapeHtml(s.semester)})</h3>
        <span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">รวม ${totalHours} ชั่วโมง · ${totalWeight} คะแนน</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white">
              <th class="px-4 py-3 whitespace-nowrap">สัปดาห์ / หน่วย</th>
              <th class="px-4 py-3">หน่วยการเรียนรู้ / รายการ</th>
              <th class="px-4 py-3 whitespace-nowrap">ตัวชี้วัด</th>
              <th class="px-4 py-3">สาระสำคัญ / ความคิดรวบยอด</th>
              <th class="px-4 py-3 text-right whitespace-nowrap">เวลา (ชม.)</th>
              <th class="px-4 py-3 text-right whitespace-nowrap">คะแนน</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E7D8EF]">
            ${s.scheduleRows
              .map(
                (row) => `<tr class="${row.isExam ? 'bg-[#FAF6FB] font-semibold' : 'hover:bg-[#FAF6FB]/60'}">
                  <td class="px-4 py-3 font-mono text-[#431853] whitespace-nowrap tabular-nums">${escapeHtml(row.weeksOrOrder)}</td>
                  <td class="px-4 py-3 font-bold text-[#2A0F35]">${escapeHtml(row.unitTitle)}</td>
                  <td class="px-4 py-3 font-mono text-[#742B90] whitespace-nowrap">${escapeHtml(row.indicators)}</td>
                  <td class="px-4 py-3 text-zinc-700 leading-relaxed">${escapeHtml(row.coreConcept)}</td>
                  <td class="px-4 py-3 text-right font-mono tabular-nums">${row.hours}</td>
                  <td class="px-4 py-3 text-right font-mono font-bold text-[#742B90] tabular-nums">${row.weightScore}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Score Ratio, Assessment Matrix, Signatories -->
    <div class="grid gap-6 lg:grid-cols-12">
      <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-5 space-y-4">
        <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">โครงสร้างอัตราส่วนคะแนน</h3>
        <div class="grid grid-cols-2 gap-3 text-center">
          <div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] p-3">
            <div class="text-[11px] text-zinc-600">ระหว่างภาค : ปลายภาค</div>
            <div class="mt-1 font-mono text-lg font-bold text-[#742B90] tabular-nums">${escapeHtml(s.ratioMidtermToFinal)}</div>
          </div>
          <div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] p-3">
            <div class="text-[11px] text-zinc-600">อัตราส่วน K : P : A</div>
            <div class="mt-1 font-mono text-lg font-bold text-[#742B90] tabular-nums">${escapeHtml(s.ratioKpa)}</div>
          </div>
        </div>
        <div class="space-y-2 text-xs">
          ${s.scoreBreakdown
            .map(
              (item) => `<div class="flex items-center justify-between border-b border-[#E7D8EF]/70 py-1.5">
                <span class="text-zinc-800">${escapeHtml(item.label)}</span>
                <span class="font-mono font-bold text-[#431853] tabular-nums">${item.score} คะแนน</span>
              </div>`
            )
            .join('')}
          <div class="flex items-center justify-between pt-1 font-bold text-[#742B90]">
            <span>รวมคะแนนทั้งสิ้น</span>
            <span class="font-mono tabular-nums">100 คะแนน</span>
          </div>
        </div>
        <div class="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <span class="font-bold">เกณฑ์ภาระงาน: </span>${escapeHtml(s.missingWorkRule)}
        </div>
      </section>

      <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white lg:col-span-7 flex flex-col justify-between">
        <div>
          <div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
            <h3 class="text-sm font-bold text-[#431853]">5.1 แผนการวัดและประเมินผล</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-[#D5B9E1] bg-zinc-50 text-[#431853]">
                  <th class="px-4 py-2.5">การประเมิน</th>
                  <th class="px-3 py-2.5 text-right">คะแนน</th>
                  <th class="px-4 py-2.5">วิธีวัด / เครื่องมือ</th>
                  <th class="px-4 py-2.5">ตัวชี้วัด / เวลา</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E7D8EF]">
                ${s.assessmentRows
                  .map(
                    (ar) => `<tr>
                      <td class="px-4 py-2.5 font-bold text-[#2A0F35] whitespace-nowrap">${escapeHtml(ar.phase)}</td>
                      <td class="px-3 py-2.5 text-right font-mono font-bold text-[#742B90] tabular-nums">${ar.score}</td>
                      <td class="px-4 py-2.5 text-zinc-700">
                        <div class="font-semibold">${escapeHtml(ar.method)}</div>
                        <div class="text-[11px] text-zinc-500">${escapeHtml(ar.tools)}</div>
                      </td>
                      <td class="px-4 py-2.5 text-zinc-700">
                        <div class="font-mono text-[11px]">${escapeHtml(ar.indicators)}</div>
                        <div class="text-[11px] text-zinc-500 tabular-nums">${escapeHtml(ar.durationOrFrequency)}</div>
                      </td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="grid gap-3 border-t border-[#E7D8EF] bg-[#FAF6FB] px-5 py-3 text-[11px] text-zinc-700 sm:grid-cols-3">
          <div><span class="text-zinc-500">หัวหน้ากลุ่มสาระฯ:</span><div class="font-bold text-[#2A0F35]">${escapeHtml(s.departmentHead)} <span class="font-medium text-emerald-700">(ลงนามแล้ว)</span></div></div>
          <div><span class="text-zinc-500">รองผู้อำนวยการฝ่ายวิชาการ:</span><div class="font-bold text-[#2A0F35]">${escapeHtml(s.deputyDirector)} <span class="font-normal text-amber-700">(รอลงนามพิจารณาอนุมัติ)</span></div></div>
          <div><span class="text-zinc-500">ผู้อำนวยการโรงเรียน:</span><div class="font-bold text-[#2A0F35]">${escapeHtml(s.director)} <span class="font-normal text-amber-700">(รอลงนามพิจารณาอนุมัติ)</span></div></div>
        </div>
      </section>
    </div>
  </div>`;
}

function renderLessonPlanView(): string {
  const unit =
    LESSON_PLANS_S22107.find((u) => u.unitNumber === activeLessonUnitNumber) ?? LESSON_PLANS_S22107[0];
  const pdfDoc = REAL_PDF_DOCUMENTS[0];

  return `<div class="space-y-6">
    <!-- Official Approval Memo Header -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5">
      <div class="flex flex-col justify-between gap-3 border-b border-[#E7D8EF] pb-4 lg:flex-row lg:items-center">
        <div>
          <div class="text-xs font-bold text-[#742B90]">บันทึกข้อความขออนุมัติใช้แผนการจัดการเรียนรู้ · ${escapeHtml(OFFICIAL_APPROVAL_MEMO.docNumber)}</div>
          <h3 class="mt-0.5 text-base font-bold text-[#2A0F35]">${escapeHtml(OFFICIAL_APPROVAL_MEMO.subject)}</h3>
          <p class="mt-0.5 text-xs text-zinc-600">ลงวันที่ ${escapeHtml(OFFICIAL_APPROVAL_MEMO.dateThai)} · อ้างอิง ${escapeHtml(OFFICIAL_APPROVAL_MEMO.orderReference)}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" id="toggle-lesson-pdf" class="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB] whitespace-nowrap">
            ${iconSvg('file-text', 'h-3.5 w-3.5')}
            <span>${showLessonPdfPreview ? 'ซ่อนไฟล์ PDF 89 หน้า' : 'เปิดอ่าน PDF ต้นฉบับ (89 หน้า)'}</span>
          </button>
          <a href="${escapeHtml(safeUrl(pdfDoc.url))}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg bg-[#742B90] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] whitespace-nowrap">
            <span>เปิด PDF ฉบับเต็ม</span>
            ${iconSvg('external-link', 'h-3.5 w-3.5')}
          </a>
        </div>
      </div>

      <div class="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <div class="text-zinc-500">ครูผู้เสนอขออนุมัติ</div>
          <div class="mt-0.5 font-bold text-[#2A0F35]">${escapeHtml(OFFICIAL_APPROVAL_MEMO.teacherName)}</div>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <div class="text-zinc-500">หัวหน้ากลุ่มสาระฯ</div>
          <div class="mt-0.5 font-bold text-[#2A0F35]">${escapeHtml(OFFICIAL_APPROVAL_MEMO.departmentHeadName)}</div>
          <div class="mt-0.5 text-[11px] text-emerald-700">${escapeHtml(OFFICIAL_APPROVAL_MEMO.departmentHeadOpinion)}</div>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <div class="text-zinc-500">รองผู้อำนวยการฯ ฝ่ายวิชาการ</div>
          <div class="mt-0.5 font-bold text-[#2A0F35]">${escapeHtml(OFFICIAL_APPROVAL_MEMO.deputyDirectorName)}</div>
          <div class="mt-0.5 text-[11px] text-amber-700">รอลงนามพิจารณาอนุมัติ (ตามเอกสารต้นฉบับ)</div>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3">
          <div class="text-zinc-500">ผู้อำนวยการโรงเรียนนครสวรรค์</div>
          <div class="mt-0.5 font-bold text-[#2A0F35]">${escapeHtml(OFFICIAL_APPROVAL_MEMO.directorName)}</div>
          <div class="mt-0.5 text-[11px] text-amber-700">รอลงนามพิจารณาอนุมัติ (ตามเอกสารต้นฉบับ)</div>
        </div>
      </div>

      ${showLessonPdfPreview ? renderPdfEmbedBox(pdfDoc.url, pdfDoc.title) : ''}
    </section>

    <!-- 8-Unit Interactive Selector -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-bold text-[#431853]">เลือกดูรายละเอียดแผนการจัดการเรียนรู้ (ครบทั้ง 8 หน่วย · ส22107 เศรษฐศาสตร์ 2)</h3>
        <span class="font-mono text-xs font-semibold text-[#742B90] tabular-nums">กำลังแสดง แผนฯ ที่ ${unit.unitNumber} / ${LESSON_PLANS_S22107.length}</span>
      </div>

      <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        ${LESSON_PLANS_S22107.map((u) => {
          const isActive = u.unitNumber === unit.unitNumber;
          return `<button type="button" data-lesson-unit="${u.unitNumber}" class="flex flex-col rounded-lg border p-3 text-left transition ${
            isActive
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#2A0F35] hover:border-[#814297] hover:bg-[#F4ECF7]'
          }">
            <div class="flex items-center justify-between gap-2 text-[11px] font-mono ${isActive ? 'text-[#FDE68A]' : 'text-[#742B90]'}">
              <span>แผนฯ ${u.unitNumber} · ${escapeHtml(u.indicatorCode)}</span>
              <span class="tabular-nums">${u.hoursCover} ชม.</span>
            </div>
            <div class="mt-1 line-clamp-1 text-xs font-bold">${escapeHtml(u.title)}</div>
          </button>`;
        }).join('')}
      </div>

      <!-- Active Unit Detail Card -->
      <div class="rounded-xl border border-[#D5B9E1] bg-[#FAF6FB]/55 p-5 space-y-5">
        <div class="flex flex-col justify-between gap-3 border-b border-[#D5B9E1] pb-4 lg:flex-row lg:items-start">
          <div>
            <div class="text-xs font-mono font-bold text-[#742B90]">หน่วยการเรียนรู้ที่ ${unit.unitNumber} · ${escapeHtml(unit.weeksLabel)} · น้ำหนัก ${unit.weightScore} คะแนน</div>
            <h4 class="mt-1 text-lg font-bold text-[#2A0F35]">${escapeHtml(unit.title)} (${escapeHtml(unit.learningAreaTitle)})</h4>
            <p class="mt-1 text-xs text-zinc-700"><span class="font-bold text-[#431853]">ตัวชี้วัด ${escapeHtml(unit.indicatorCode)}:</span> ${escapeHtml(unit.indicatorText)}</p>
          </div>
          <div class="rounded-lg border border-[#D5B9E1] bg-white px-3.5 py-2 text-xs text-right shrink-0">
            <div class="text-zinc-500">เวลาจัดการเรียนรู้</div>
            <div class="font-bold text-[#742B90]">${escapeHtml(unit.hoursDetail)}</div>
          </div>
        </div>

        <div class="rounded-lg border border-[#D5B9E1] bg-white p-4">
          <div class="text-xs font-bold text-[#431853]">สาระสำคัญ / ความคิดรวบยอด</div>
          <p class="mt-1.5 text-sm leading-relaxed text-zinc-800">${escapeHtml(unit.coreConcept)}</p>
        </div>

        <!-- K / P / A Objectives -->
        <div class="grid gap-4 md:grid-cols-3">
          <div class="rounded-lg border border-[#D5B9E1] bg-white p-4">
            <div class="text-xs font-bold text-[#742B90]">ด้านความรู้ (K: Knowledge)</div>
            <ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-800">
              ${unit.objectivesK.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
            </ul>
          </div>
          <div class="rounded-lg border border-[#D5B9E1] bg-white p-4">
            <div class="text-xs font-bold text-[#431853]">ด้านทักษะ/กระบวนการ (P: Process)</div>
            <ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-800">
              ${unit.objectivesP.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
            </ul>
          </div>
          <div class="rounded-lg border border-[#D5B9E1] bg-white p-4">
            <div class="text-xs font-bold text-emerald-800">ด้านเจตคติ (A: Attitude)</div>
            <ul class="mt-2 list-disc space-y-1.5 pl-4 text-xs text-zinc-800">
              ${unit.objectivesA.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- Teaching Models & Steps -->
        <div class="grid gap-4 lg:grid-cols-12">
          <div class="rounded-lg border border-[#D5B9E1] bg-white p-4 lg:col-span-7 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-bold text-[#431853]">กระบวนการจัดการเรียนรู้เชิงรุก (${escapeHtml(unit.teachingModels.join(' / '))})</div>
            </div>
            <div class="space-y-2.5">
              ${unit.learningSteps
                .map(
                  (st) => `<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3 text-xs">
                    <div class="font-bold text-[#742B90]">${escapeHtml(st.stage)}</div>
                    <p class="mt-1 leading-relaxed text-zinc-800">${escapeHtml(st.detail)}</p>
                  </div>`
                )
                .join('')}
            </div>
          </div>

          <div class="rounded-lg border border-[#D5B9E1] bg-white p-4 lg:col-span-5 space-y-3 text-xs">
            <div>
              <div class="font-bold text-[#431853]">คำถามชวนคิดประจำหน่วย</div>
              <ul class="mt-1.5 list-disc space-y-1 pl-4 text-zinc-700">
                ${unit.guidingQuestions.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}
              </ul>
            </div>
            <div class="border-t border-[#E7D8EF] pt-3">
              <div class="font-bold text-[#431853]">ใบงาน / สื่อประกอบ & ชิ้นงานที่เกิดกับผู้เรียน</div>
              <ul class="mt-1.5 list-disc space-y-1 pl-4 text-zinc-700">
                ${unit.worksheetsAndMedia.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
              </ul>
              <div class="mt-2 rounded bg-[#FAF6FB] px-3 py-2 font-semibold text-[#742B90]">
                ชิ้นงานหลัก: ${escapeHtml(unit.learningProduct)}
              </div>
            </div>
            <div class="border-t border-[#E7D8EF] pt-3 text-[11px] text-zinc-600">
              <span class="font-bold text-[#431853]">บูรณาการ: </span>${escapeHtml(unit.integrations.join(' · '))}
            </div>
          </div>
        </div>

        <!-- 4-Level Scoring Rubric -->
        <div class="overflow-hidden rounded-lg border border-[#D5B9E1] bg-white">
          <div class="border-b border-[#E7D8EF] bg-[#F4ECF7] px-4 py-2.5 text-xs font-bold text-[#431853]">
            ${escapeHtml(unit.rubricTitle)}
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead>
                <tr class="border-b border-[#E7D8EF] bg-zinc-50 text-zinc-700">
                  <th class="w-36 px-4 py-2">ระดับคุณภาพ</th>
                  <th class="px-4 py-2">เกณฑ์การให้คะแนน</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E7D8EF]">
                ${unit.rubricLevels
                  .map(
                    (rl) => `<tr>
                      <td class="px-4 py-2.5 font-bold text-[#742B90] whitespace-nowrap">${escapeHtml(rl.level)}</td>
                      <td class="px-4 py-2.5 text-zinc-800">${escapeHtml(rl.criteria)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  </div>`;
}

function renderSupervisionView(): string {
  const ev = SUPERVISION_EVALUATION;
  return `<div class="space-y-6">
    <!-- Hero Scorecard -->
    <section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-xs font-semibold text-zinc-500">คะแนนรวมผลการตรวจแผนฯ</div>
        <div class="mt-1 font-mono text-2xl font-bold text-[#742B90] tabular-nums">${ev.totalScore} / ${ev.maxTotalScore} คะแนน</div>
        <div class="mt-1 text-xs text-zinc-600">รายวิชา ${escapeHtml(ev.subjectCode)} ${escapeHtml(ev.subjectName)}</div>
      </div>
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-xs font-semibold text-zinc-500">คะแนนเฉลี่ย · ระดับคุณภาพ</div>
        <div class="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">${ev.averageScore.toFixed(2)} · ${escapeHtml(ev.qualityLevel)}</div>
        <div class="mt-1 text-xs text-zinc-600">ช่วงระดับดีมาก (2.50 – 3.00)</div>
      </div>
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-xs font-semibold text-zinc-500">ผู้ตรวจประเมินแผนการสอน</div>
        <div class="mt-1 text-sm font-bold text-[#2A0F35]">${escapeHtml(ev.evaluatorName)}</div>
        <div class="mt-1 text-xs text-zinc-600">${escapeHtml(ev.evaluatorRole)}</div>
      </div>
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-xs font-semibold text-zinc-500">วันที่ตรวจและกำหนดเวลาส่ง</div>
        <div class="mt-1 text-sm font-bold text-[#2A0F35]">${escapeHtml(ev.evaluatedDateThai)}</div>
        <div class="mt-1 text-xs font-semibold text-emerald-700">ส่งแผนฯ: ${escapeHtml(ev.submissionTimeliness)}</div>
      </div>
    </section>

    <!-- 10-Criteria Evaluation Table -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">แบบประเมินแผนการจัดการเรียนรู้ (10 รายการ · เต็มข้อละ 3 คะแนน)</h3>
        <span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">ได้ 3/3 จำนวน 9 ข้อ · ได้ 2/3 จำนวน 1 ข้อ</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white">
              <th class="w-16 px-4 py-3 text-center">ข้อที่</th>
              <th class="px-4 py-3">รายการประเมินตามเกณฑ์โรงเรียนนครสวรรค์</th>
              <th class="w-40 px-4 py-3">ระดับคะแนน</th>
              <th class="w-24 px-4 py-3 text-right">คะแนนที่ได้</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E7D8EF]">
            ${ev.criteria
              .map((c) => {
                const pct = Math.round((c.score / c.maxScore) * 100);
                return `<tr class="hover:bg-[#FAF6FB]/60">
                  <td class="px-4 py-3 text-center font-mono font-bold text-[#742B90] tabular-nums">${c.no}</td>
                  <td class="px-4 py-3">
                    <div class="font-semibold text-[#2A0F35]">${escapeHtml(c.criterion)}</div>
                    ${c.note ? `<div class="mt-0.5 text-[11px] font-medium text-amber-800">${escapeHtml(c.note)}</div>` : ''}
                  </td>
                  <td class="px-4 py-3">
                    <div class="h-2 w-full overflow-hidden rounded bg-[#E7D8EF]">
                      <div class="h-full ${c.score === 3 ? 'bg-[#742B90]' : 'bg-amber-500'}" style="width:${pct}%"></div>
                    </div>
                  </td>
                  <td class="px-4 py-3 text-right font-mono font-bold tabular-nums ${
                    c.score === 3 ? 'text-emerald-700' : 'text-amber-700'
                  }">${c.score} / ${c.maxScore}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Quality Scale Reference + Approval Reference -->
    <div class="grid gap-4 md:grid-cols-3">
      ${ev.qualityScale
        .map((qs) => {
          const active = qs.label === ev.qualityLevel;
          return `<div class="rounded-xl border p-4 text-center ${
            active ? 'border-[#742B90] bg-[#FAF6FB]' : 'border-[#E7D8EF] bg-white'
          }">
            <div class="text-xs font-bold ${active ? 'text-[#742B90]' : 'text-zinc-700'}">ระดับ${escapeHtml(qs.label)}</div>
            <div class="mt-1 font-mono text-sm font-bold text-[#2A0F35] tabular-nums">${escapeHtml(qs.range)}</div>
            ${active ? '<div class="mt-1 text-[11px] font-semibold text-emerald-700">ระดับที่ประเมินได้</div>' : ''}
          </div>`;
        })
        .join('')}
    </div>
  </div>`;
}

function renderCurriculumFrameworkView(state: KmDatabaseState): string {
  const fw = NSSC_CURRICULUM_FRAMEWORKS;
  return `<div class="space-y-6">
    <!-- 2-Column Matrix: Core Curriculum 2551 vs World-Class Standard -->
    <div class="grid gap-6 lg:grid-cols-2">
      <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">
        <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">หลักการและจุดหมายหลักสูตรแกนกลางการศึกษาขั้นพื้นฐาน พ.ศ. 2551</h3>
        <div>
          <div class="text-xs font-bold text-[#742B90]">หลักการสำคัญ (6 ประการ)</div>
          <ol class="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-800">
            ${fw.corePrinciples2551.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
          </ol>
        </div>
        <div class="border-t border-[#E7D8EF] pt-3">
          <div class="text-xs font-bold text-[#742B90]">จุดหมายของหลักสูตร (5 ประการ)</div>
          <ol class="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-800">
            ${fw.coreGoals2551.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}
          </ol>
        </div>
      </section>

      <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">
        <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">มาตรฐานสากล (World-Class Standard) และทักษะศตวรรษที่ 21</h3>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-4">
          <div class="text-xs font-bold text-[#742B90]">คุณลักษณะผู้เรียนโรงเรียนมาตรฐานสากล (5 ประการ)</div>
          <ol class="mt-2 grid gap-1.5 text-xs font-semibold text-[#2A0F35] sm:grid-cols-2">
            ${fw.worldClassQualities5.map((q, idx) => `<li>${idx + 1}. ${escapeHtml(q)}</li>`).join('')}
          </ol>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-white p-4">
          <div class="text-xs font-bold text-[#742B90]">คุณลักษณะผู้เรียนในศตวรรษที่ 21 (10 ประการตามเอกสารแผนฯ)</div>
          <div class="mt-2 grid gap-2 text-xs text-zinc-800 sm:grid-cols-2">
            ${fw.century21Characteristics10
              .map((c) => `<div class="rounded border border-[#E7D8EF] bg-[#FAF6FB]/60 px-3 py-1.5 font-medium">${escapeHtml(c)}</div>`)
              .join('')}
          </div>
        </div>
        <div class="rounded-lg border border-[#D5B9E1] bg-[#F4ECF7]/75 p-4 text-xs text-[#431853]">
          <span class="font-bold">วิสัยทัศน์สถานศึกษา: </span>${escapeHtml(OFFICIAL_APPROVAL_MEMO.schoolVision)}
        </div>
      </section>
    </div>

    <!-- Actual Taught Subjects Summary -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">รายวิชาตามโครงสร้างหลักสูตรที่รับผิดชอบ (ภาคเรียนที่ 2/2569)</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white">
              <th class="px-4 py-3">รหัสวิชา</th>
              <th class="px-4 py-3">ชื่อรายวิชา</th>
              <th class="px-4 py-3">ระดับชั้น</th>
              <th class="px-4 py-3 text-right">หน่วยกิต</th>
              <th class="px-4 py-3 text-right">ชม./สัปดาห์</th>
              <th class="px-4 py-3">รายละเอียดภาคเรียน</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E7D8EF]">
            ${state.profile.taughtSubjects
              .map(
                (sub) => `<tr class="hover:bg-[#FAF6FB]">
                  <td class="px-4 py-3 font-mono font-bold text-[#742B90]">${escapeHtml(sub.code)}</td>
                  <td class="px-4 py-3 font-semibold text-[#2A0F35]">${escapeHtml(sub.name)}</td>
                  <td class="px-4 py-3 text-zinc-700">${escapeHtml(sub.gradeLevel)}</td>
                  <td class="px-4 py-3 text-right font-mono tabular-nums">${sub.credits.toFixed(1)}</td>
                  <td class="px-4 py-3 text-right font-mono font-bold tabular-nums">${sub.hoursPerWeek}</td>
                  <td class="px-4 py-3 text-zinc-600">${escapeHtml(sub.semester)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  </div>`;
}

function renderStudentWorksView(): string {
  const filtered =
    activeAssignmentFilter === 'all'
      ? ALL_SYLLABUS_ASSIGNMENTS
      : ALL_SYLLABUS_ASSIGNMENTS.filter((a) => a.subjectCode === activeAssignmentFilter);

  return `<div class="space-y-6">
    <!-- Filter Strip + Missing Work Policy -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">
      <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div class="flex flex-wrap gap-2">
          <button type="button" data-assign-filter="all" class="rounded-lg border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
            activeAssignmentFilter === 'all'
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]'
          }">ทั้งหมด (ส22107 + ส23105)</button>
          <button type="button" data-assign-filter="ส22107" class="rounded-lg border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
            activeAssignmentFilter === 'ส22107'
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]'
          }">ส22107 เศรษฐศาสตร์ 2 (4 รายการ)</button>
          <button type="button" data-assign-filter="ส23105" class="rounded-lg border px-3.5 py-2 text-xs font-bold transition whitespace-nowrap ${
            activeAssignmentFilter === 'ส23105'
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853] hover:bg-[#F4ECF7]'
          }">ส23105 ศาสนาฯ 6 (3 ชิ้นงาน)</button>
        </div>
        <span class="text-xs font-semibold text-zinc-600 tabular-nums">แสดง ${filtered.length} หัวข้อภาระงาน</span>
      </div>

      <div class="grid gap-3 md:grid-cols-2">
        <div class="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <div class="font-bold">ข้อกำหนด ส22107 (ม.2):</div>
          <p class="mt-0.5">${escapeHtml(SYLLABUS_S22107.missingWorkRule)}</p>
        </div>
        <div class="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <div class="font-bold">ข้อกำหนด ส23105 (ม.3):</div>
          <p class="mt-0.5">${escapeHtml(SYLLABUS_S23105.missingWorkRule)}</p>
        </div>
      </div>
    </section>

    <!-- Assignments Table from Official Course Syllabi -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">5.2 ตารางกำหนดภาระงานนักเรียน (หัวข้อ 5.2 ในโครงการสอนจริง)</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white">
              <th class="px-4 py-3 whitespace-nowrap">รายวิชา</th>
              <th class="px-3 py-3 text-center">ที่</th>
              <th class="px-4 py-3">ชื่องาน / ชิ้นงาน</th>
              <th class="px-4 py-3 whitespace-nowrap">ตัวชี้วัด</th>
              <th class="px-4 py-3 text-center whitespace-nowrap">ประเภท</th>
              <th class="px-4 py-3 whitespace-nowrap">กำหนดส่ง</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E7D8EF]">
            ${filtered
              .map(
                (a) => `<tr class="hover:bg-[#FAF6FB]">
                  <td class="px-4 py-3 font-mono font-bold text-[#742B90] whitespace-nowrap">${escapeHtml(a.subjectCode)}</td>
                  <td class="px-3 py-3 text-center font-mono tabular-nums">${a.no}</td>
                  <td class="px-4 py-3">
                    <div class="font-bold text-[#2A0F35]">${escapeHtml(a.title)}</div>
                    <ul class="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-zinc-600">
                      ${a.subItems.map((si) => `<li>${escapeHtml(si)}</li>`).join('')}
                    </ul>
                  </td>
                  <td class="px-4 py-3 font-mono text-[#431853]">${escapeHtml(a.indicators)}</td>
                  <td class="px-4 py-3 text-center font-bold ${
                    a.workType === 'กลุ่ม' ? 'text-[#742B90]' : 'text-zinc-800'
                  }">${escapeHtml(a.workType)}</td>
                  <td class="px-4 py-3 font-medium text-zinc-700 whitespace-nowrap">${escapeHtml(a.dueDate)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </section>

    <!-- Linked Products per Unit -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">
      <h3 class="text-sm font-bold text-[#431853]">ชิ้นงานและผลผลิตที่เชื่อมโยงกับแผนการจัดการเรียนรู้ ส22107 (หน่วยที่ 1–8)</h3>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        ${LESSON_PLANS_S22107.map(
          (u) => `<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3 text-xs">
            <div class="font-mono font-bold text-[#742B90]">แผนฯ ${u.unitNumber} · ${escapeHtml(u.indicatorCode)}</div>
            <div class="mt-1 font-bold text-[#2A0F35]">${escapeHtml(u.title)}</div>
            <p class="mt-1 text-zinc-700">${escapeHtml(u.learningProduct)}</p>
          </div>`
        ).join('')}
      </div>
    </section>
  </div>`;
}

function renderMediaAndModelsView(): string {
  return `<div class="space-y-6">
    <!-- App-Based Presentation Highlight -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">
      <h3 class="text-sm font-bold text-[#431853]">การใช้เทคโนโลยีและแอปพลิเคชันเพื่อการเรียนรู้ (ส22107 & ส23105)</h3>
      <p class="text-xs leading-relaxed text-zinc-700">
        แผนการวัดผลข้อ 5.1 ของรายวิชา ส22107 กำหนดเครื่องมือวัดและประเมินผล “แบบประเมินการใช้แอปพลิเคชันเพื่อการเรียนรู้และนำเสนอผลงาน”
        คู่กับแบบทดสอบออนไลน์ระหว่างเรียนและใบงานเชิงโต้ตอบ เพื่อพัฒนาทักษะศตวรรษที่ 21 ด้านสารสนเทศและการสื่อสาร
      </p>
    </section>

    <!-- Unit-by-Unit Active Learning Models & Worksheets Index (1.1 - 5.4) -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">ดัชนีรูปแบบการสอน สื่อ นวัตกรรม และใบงาน (1.1 – 5.4) แผนฯ 1–8</h3>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead>
            <tr class="border-b border-[#D5B9E1] bg-[#742B90] text-white">
              <th class="px-4 py-3 whitespace-nowrap">แผนฯ</th>
              <th class="px-4 py-3">หน่วยการเรียนรู้</th>
              <th class="px-4 py-3">รูปแบบ / เทคนิคการสอน</th>
              <th class="px-4 py-3">ใบงาน & สื่อประกอบจริงในแผนฯ</th>
              <th class="px-4 py-3">แหล่งเรียนรู้ที่อ้างอิง</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#E7D8EF]">
            ${LESSON_PLANS_S22107.map(
              (u) => `<tr class="hover:bg-[#FAF6FB]">
                <td class="px-4 py-3 font-mono font-bold text-[#742B90] whitespace-nowrap">หน่วย ${u.unitNumber}</td>
                <td class="px-4 py-3 font-bold text-[#2A0F35]">${escapeHtml(u.title)}</td>
                <td class="px-4 py-3 font-medium text-[#431853]">${escapeHtml(u.teachingModels.join(' + '))}</td>
                <td class="px-4 py-3 text-zinc-700">
                  <ul class="list-disc space-y-0.5 pl-4">
                    ${u.worksheetsAndMedia.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}
                  </ul>
                </td>
                <td class="px-4 py-3 text-zinc-600">${escapeHtml(u.sources.join(' / '))}</td>
              </tr>`
            ).join('')}
          </tbody>
        </table>
      </div>
    </section>
  </div>`;
}

function renderCharacterView(): string {
  const fw = NSSC_CURRICULUM_FRAMEWORKS;
  return `<div class="space-y-6">
    <!-- 9 Desirable Traits Grid -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-bold text-[#431853]">คุณลักษณะอันพึงประสงค์ 9 ประการ (ตามแผนการจัดการเรียนรู้โรงเรียนนครสวรรค์)</h3>
        <span class="font-mono text-xs font-bold text-[#742B90]">8 ข้อมาตรฐาน + 1 ข้อเอกลักษณ์สถานศึกษา</span>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        ${fw.desirableTraits9
          .map(
            (trait, idx) => `<div class="rounded-lg border p-3 text-xs ${
              idx === 8 ? 'border-[#742B90] bg-[#F4ECF7]' : 'border-[#E7D8EF] bg-[#FAF6FB]'
            }">
              <span class="font-mono font-bold text-[#742B90] tabular-nums">ข้อ ${idx + 1}</span>
              <div class="mt-1 font-bold text-[#2A0F35]">${escapeHtml(trait)}</div>
            </div>`
          )
          .join('')}
      </div>
    </section>

    <!-- 10-Point Desirable Trait Rubric -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">เกณฑ์การประเมินคุณลักษณะอันพึงประสงค์ / จิตพิสัย (เต็ม ${fw.desirableTraitRubric10.totalScore} คะแนน)</h3>
        <span class="text-xs font-bold text-emerald-700">เกณฑ์ผ่าน: ${escapeHtml(fw.desirableTraitRubric10.passRange)}</span>
      </div>
      <div class="border-b border-[#E7D8EF] bg-white px-5 py-2.5 text-xs text-[#431853]">
        <span class="font-bold">เกณฑ์การตัดสิน (รวม 10 คะแนน):</span>
        <span class="ml-1.5 font-mono">8–10 ดีมาก · 6–7 ดี · 4–5 พอใช้ · 2–3 ปรับปรุง · ผ่านเกณฑ์: 6–10 คะแนน</span>
      </div>
      <div class="grid gap-6 p-5 lg:grid-cols-2">
        ${fw.desirableTraitRubric10.indicators
          .map(
            (ind) => `<div class="overflow-hidden rounded-lg border border-[#D5B9E1]">
              <div class="flex items-center justify-between bg-[#742B90] px-4 py-2.5 text-xs font-bold text-white">
                <span>ด้านที่ประเมิน: ${escapeHtml(ind.name)}</span>
                <span class="font-mono tabular-nums">เต็ม ${ind.maxScore} คะแนน · เกณฑ์ 4 ระดับ</span>
              </div>
              <table class="w-full text-left text-xs">
                <tbody class="divide-y divide-[#E7D8EF]">
                  ${ind.criteria
                    .map(
                      (c) => `<tr>
                        <td class="w-24 px-3 py-2 text-center font-mono font-bold text-[#742B90] tabular-nums whitespace-nowrap">ระดับ ${c.score}</td>
                        <td class="px-3 py-2 text-zinc-800">${escapeHtml(c.desc)}</td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
          )
          .join('')}
      </div>
    </section>
  </div>`;
}

function renderCompetencyAndActivitiesView(state: KmDatabaseState): string {
  const activitySlots = state.schedule.filter(
    (s) => s.isActivity || s.subjectCode === 'ส20232'
  );
  return `<div class="space-y-6">
    <!-- Live Schedule-Linked Activities -->
    <section class="overflow-hidden rounded-xl border border-[#D5B9E1] bg-white">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5B9E1] bg-[#FAF6FB] px-5 py-3">
        <h3 class="text-sm font-bold text-[#431853]">คาบกิจกรรมพัฒนาผู้เรียน รายวิชาเพิ่มเติม และโฮมรูม (จากตารางสอน 2/2569)</h3>
        <button type="button" data-nav="home-schedule" class="text-xs font-bold text-[#742B90] hover:underline">ดูตารางสอนเต็ม →</button>
      </div>
      <div class="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
        ${activitySlots
          .map(
            (sl) => `<div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB]/75 p-3.5 text-xs">
              <div class="flex items-center justify-between font-mono font-bold text-[#742B90]">
                <span>วัน${escapeHtml(sl.day)} · คาบ ${sl.period}</span>
                <span class="tabular-nums">${escapeHtml(sl.timeRange)}</span>
              </div>
              <div class="mt-1.5 text-sm font-bold text-[#2A0F35]">${escapeHtml(sl.subjectCode)} · ${escapeHtml(sl.subjectName)}</div>
              <div class="mt-0.5 text-zinc-600">${escapeHtml(sl.classroom)}${sl.room ? ` · ห้อง ${escapeHtml(sl.room)}` : ''}</div>
            </div>`
          )
          .join('')}
      </div>
    </section>

    <!-- 5 Core Competencies -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">
      <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">สมรรถนะสำคัญของผู้เรียน 5 ประการ ที่บูรณาการในแผนฯ ส22107 และ ส23105</h3>
      <div class="grid gap-3 md:grid-cols-2">
        ${NSSC_CURRICULUM_FRAMEWORKS.coreCompetencies5
          .map(
            (comp, idx) => `<div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-4 text-xs">
              <div class="font-bold text-[#742B90]">${idx + 1}. ${escapeHtml(comp.name)}</div>
              <p class="mt-1 leading-relaxed text-zinc-700">${escapeHtml(comp.detail)}</p>
            </div>`
          )
          .join('')}
      </div>
    </section>
  </div>`;
}

function renderPlcView(state: KmDatabaseState): string {
  const plcSlots = state.schedule.filter((s) => s.subjectCode.includes('PLC'));
  return `<div class="space-y-6">
    <section class="grid gap-6 lg:grid-cols-12">
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-5 space-y-3">
        <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">คาบปฏิบัติการ PLC ประจำสัปดาห์</h3>
        ${
          plcSlots.length > 0
            ? plcSlots
                .map(
                  (sl) => `<div class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] p-4 text-xs">
                    <div class="font-mono font-bold text-[#742B90]">ทุกวัน${escapeHtml(sl.day)} · คาบที่ ${sl.period} (${escapeHtml(sl.timeRange)})</div>
                    <div class="mt-1 text-sm font-bold text-[#2A0F35]">${escapeHtml(sl.subjectName)}</div>
                    <div class="mt-0.5 text-zinc-600">${escapeHtml(sl.classroom)}</div>
                  </div>`
                )
                .join('')
            : '<div class="text-xs text-zinc-500">ทุกวันศุกร์ คาบที่ 5 (12:15–13:10)</div>'
        }
        <div class="rounded-lg border border-[#E7D8EF] bg-white p-4 text-xs">
          <div class="font-bold text-[#431853]">คณะครูผู้ร่วมสอนและนิเทศในกลุ่มสาระฯ</div>
          <ul class="mt-2 space-y-1 text-zinc-700">
            <li>• หัวหน้ากลุ่มสาระฯ / ผู้ตรวจแผน: <span class="font-semibold text-[#2A0F35]">${escapeHtml(SUPERVISION_EVALUATION.evaluatorName)}</span></li>
            ${SYLLABUS_S23105.teachers
              .map((t) => `<li>• ทีมผู้สอน ส23105: <span class="font-semibold text-[#2A0F35]">${escapeHtml(t)}</span></li>`)
              .join('')}
          </ul>
        </div>
      </div>

      <div class="rounded-xl border border-[#D5B9E1] bg-white p-5 lg:col-span-7 space-y-3">
        <h3 class="border-b border-[#E7D8EF] pb-2.5 text-sm font-bold text-[#431853]">กรอบแลกเปลี่ยนเรียนรู้เชิงวิชาชีพ (PLC) อ้างอิงข้อมูลจริง</h3>
        <div class="grid gap-3 sm:grid-cols-2 text-xs">
          <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
            <div class="font-bold text-[#742B90]">1. Plan (ร่วมวางแผน)</div>
            <p class="mt-1 text-zinc-700">ร่วมจัดทำโครงการสอน ส23105 ทั้ง 3 ครูผู้สอน และจัดทำแผนฯ ส22107 ครบ 8 หน่วย</p>
          </div>
          <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
            <div class="font-bold text-[#742B90]">2. Do (นำสู่ชั้นเรียน)</div>
            <p class="mt-1 text-zinc-700">จัดการเรียนรู้เชิงรุกด้วยรูปแบบ 5 STEPs, 5E, Roundrobin, CIPPA Jigsaw และ 4 MAT</p>
          </div>
          <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
            <div class="font-bold text-[#742B90]">3. Check (ตรวจสอบผล)</div>
            <p class="mt-1 text-zinc-700">หัวหน้ากลุ่มสาระฯ ตรวจประเมินแผนฯ ได้ 29 / 30 (ดีมาก) เมื่อ 22 ต.ค. 2569</p>
          </div>
          <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
            <div class="font-bold text-[#742B90]">4. Act (เติมเต็มหลักฐาน)</div>
            <p class="mt-1 text-zinc-700">เพิ่มหลักฐานประกอบแผนฯ ข้อ 10 ให้ครบทั้ง 8 หน่วย (จากระดับ 2 สู่ระดับ 3) และติดตามส่งงานนักเรียน</p>
          </div>
        </div>
      </div>
    </section>
  </div>`;
}

function renderResearchCarView(topic: KmTopic, readOnly: boolean): string {
  return `<div class="space-y-6">
    <section class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
      <div class="font-bold">หมายเหตุข้อมูลจริง (ความโปร่งใสของหลักฐาน):</div>
      <p class="mt-1 leading-relaxed">
        เอกสารที่ส่งมา 3 ฉบับ (ส22107.pdf, โครงการสอน ส22107 และ ส23105) ยังไม่ได้แนบรายงานวิจัยในชั้นเรียนฉบับสมบูรณ์
        ระบบจึงแสดงกรอบข้อมูลพื้นฐานของชั้นเรียนจริงและโครงสร้าง K:P:A จากโครงการสอนโดยไม่จำลองสถิติสมมติ
        ${readOnly ? '' : 'ท่านสามารถกด “แก้ไขข้อมูล” เพื่อแนบไฟล์ PDF รายงาน CAR หรือผลคะแนนก่อน-หลังเรียนจริงได้ทันที'}
      </p>
    </section>

    <div class="grid gap-4 md:grid-cols-3 text-xs">
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-zinc-500">กลุ่มเป้าหมายวิจัย</div>
        <div class="mt-1 font-bold text-[#2A0F35]">นักเรียน ม.2/1 – ม.2/12 (ส22107) และ ม.3/6 – ม.3/10 (ส23105)</div>
      </div>
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-zinc-500">นวัตกรรมและกระบวนการที่ใช้ทดลอง</div>
        <div class="mt-1 font-bold text-[#742B90]">5 STEPs · 5E · Roundrobin · CIPPA Jigsaw · 4 MAT 8 ขั้น</div>
      </div>
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-4">
        <div class="text-zinc-500">เครื่องมือวัดผลฐานจากโครงการสอน</div>
        <div class="mt-1 font-bold text-[#2A0F35]">70 : 30 (K:P:A = 60:20:20) · ใบงาน 1.1–5.4 & แบบทดสอบ 28/40 ข้อ</div>
      </div>
    </div>

    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">
      <h3 class="text-sm font-bold text-[#431853]">จุดพัฒนาที่ค้นพบจากหลักฐานจริง (${escapeHtml(topic.menuTitle)})</h3>
      <ul class="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-800">
        <li>ติดตามการส่งภาระงานนักเรียน ส22107 (4 รายการ) และ ส23105 (3 ชิ้นงาน) เพื่อป้องกันผลการเรียน “ร” ตามประกาศโครงการสอน</li>
        <li>ยกระดับความครบถ้วนของหลักฐานประกอบแผน (สื่อ ใบกิจกรรม เครื่องมือวัดผล) ในเกณฑ์ข้อ 10 จาก 2/3 เป็น 3/3 คะแนน</li>
        <li>เตรียมผลเปรียบเทียบคะแนนก่อนสอบกลางภาค–ปลายภาค (20/20/20/10/30) หลังสิ้นสุดภาคเรียนที่ 2/2569</li>
      </ul>
    </section>
  </div>`;
}

function renderPaView(state: KmDatabaseState, readOnly: boolean): string {
  const totalWlHours = state.workload.reduce((s, w) => s + w.hoursPerWeek, 0);
  return `<div class="space-y-6">
    <section class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
      <div class="font-bold">ขอบเขตข้อมูลตามเอกสารจริง:</div>
      <p class="mt-1">
        หน้านี้เชื่อมโยงข้อมูลภาระงานสอนจริงตามตารางสอน (${state.schedule.length} รายการ · ${totalWlHours} ชม./สัปดาห์)
        และผลตรวจแผนฯ จริง (${SUPERVISION_EVALUATION.totalScore}/${SUPERVISION_EVALUATION.maxTotalScore})
        เข้ากับกรอบมาตรฐานตำแหน่งครู (ว9/2564) ${readOnly ? '' : '· สามารถกด “แก้ไขข้อมูล” เพื่ออัปโหลดไฟล์ วPA 1/ส และ วPA 2/ส ได้'}
      </p>
    </section>

    <div class="grid gap-4 md:grid-cols-3">
      <div class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-2">
        <div class="font-mono text-xs font-bold text-[#742B90]">ส่วนที่ 1 · ภาระงานตาม ก.ค.ศ.</div>
        <h3 class="text-sm font-bold text-[#2A0F35]">ชั่วโมงสอนและงานสนับสนุน (${totalWlHours} ชม./สัปดาห์)</h3>
        <ul class="space-y-1 text-xs text-zinc-700">
          ${state.workload
            .map((w) => `<li>• ${escapeHtml(w.taskTitle)}: <strong class="tabular-nums">${w.hoursPerWeek} ชม.</strong></li>`)
            .join('')}
        </ul>
      </div>

      <div class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-2">
        <div class="font-mono text-xs font-bold text-[#742B90]">ส่วนที่ 2 · งานตามมาตรฐานตำแหน่ง</div>
        <h3 class="text-sm font-bold text-[#2A0F35]">การปฏิบัติงานตามกรอบ วPA (ว9/2564)</h3>
        <p class="text-xs leading-relaxed text-zinc-700">
          ผ่านการอนุมัติโครงการสอน ส22107 / ส23105 และผลตรวจแผนการจัดการเรียนรู้ ${SUPERVISION_EVALUATION.totalScore}/${SUPERVISION_EVALUATION.maxTotalScore} (เฉลี่ย ${SUPERVISION_EVALUATION.averageScore.toFixed(2)} · ระดับ${escapeHtml(SUPERVISION_EVALUATION.qualityLevel)})
        </p>
      </div>

      <div class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-2">
        <div class="font-mono text-xs font-bold text-[#742B90]">ส่วนที่ 3 · ประเด็นท้าทาย (กรอบเชื่อมโยง)</div>
        <h3 class="text-sm font-bold text-[#2A0F35]">การเรียนรู้เชิงรุก 5E · CIPPA · 4 MAT</h3>
        <p class="text-xs leading-relaxed text-zinc-700">
          เชื่อมการใช้แอปพลิเคชันเพื่อการเรียนรู้และนำเสนอผลงาน + ใบงาน 1.1–5.4 ในรายวิชา ส22107 ม.2 และ ส23105 ม.3
        </p>
      </div>
    </div>
  </div>`;
}

function renderPdfArchiveTsarView(): string {
  const activePdf =
    REAL_PDF_DOCUMENTS.find((d) => d.id === activeArchivePdfId) ?? REAL_PDF_DOCUMENTS[0];

  return `<div class="space-y-6">
    <!-- Interactive 3-Document Archive Switcher -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-bold text-[#431853]">คลังเอกสาร PDF ต้นฉบับจริง (ครบทั้ง 3 ฉบับ · รวม 101 หน้า)</h3>
          <p class="text-xs text-zinc-600">เลือกเอกสารเพื่อเปิดอ่านตัวอย่างฉบับเต็มภายในหน้านี้ หรือเปิด/ดาวน์โหลดไฟล์ต้นฉบับ</p>
        </div>
        <span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">3 ไฟล์ · 101 หน้า</span>
      </div>

      <div class="grid gap-3 md:grid-cols-3">
        ${REAL_PDF_DOCUMENTS.map((doc) => {
          const isActive = doc.id === activePdf.id;
          return `<button type="button" data-archive-pdf="${escapeHtml(doc.id)}" class="flex flex-col justify-between rounded-xl border p-4 text-left transition ${
            isActive
              ? 'border-[#742B90] bg-[#742B90] text-white'
              : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#2A0F35] hover:border-[#814297] hover:bg-[#F4ECF7]'
          }">
            <div>
              <div class="flex items-center justify-between gap-2 text-[11px] font-mono ${isActive ? 'text-[#FDE68A]' : 'text-[#742B90]'}">
                <span>${escapeHtml(doc.subjectCode)}</span>
                <span class="tabular-nums">${doc.pageCount} หน้า</span>
              </div>
              <div class="mt-1.5 text-sm font-bold leading-snug">${escapeHtml(doc.shortTitle)}</div>
              <p class="mt-1 text-[11px] leading-relaxed ${isActive ? 'text-white/90' : 'text-zinc-600'}">${escapeHtml(doc.summary)}</p>
            </div>
            <div class="mt-3 text-[11px] font-bold ${isActive ? 'text-[#FDE68A]' : 'text-[#742B90]'}">
              ${isActive ? 'กำลังแสดงเอกสารนี้' : 'คลิกเพื่อเปิดอ่าน →'}
            </div>
          </button>`;
        }).join('')}
      </div>

      ${renderPdfEmbedBox(activePdf.url, activePdf.title)}
    </section>

    <!-- T-SAR Document Readiness Summary -->
    <section class="rounded-xl border border-[#D5B9E1] bg-white p-5 space-y-3">
      <h3 class="text-sm font-bold text-[#431853]">สรุปรายงานความพร้อมเอกสาร T-SAR ภาคเรียนที่ 2/2569 (อ้างอิงเฉพาะข้อมูลที่มีอยู่จริง)</h3>
      <div class="grid gap-3 sm:grid-cols-3 text-xs">
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
          <div class="font-bold text-[#742B90]">1. หลักสูตร & แผนการสอน</div>
          <p class="mt-1 text-zinc-700">มีโครงการสอน ส22107 (8 ตัวชี้วัด), ส23105 (10 ตัวชี้วัด) และแผนฯ ส22107 ครบ 8 หน่วย ผ่านการตรวจ 29/30</p>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
          <div class="font-bold text-[#742B90]">2. ตารางสอน & ภาระงาน</div>
          <p class="mt-1 text-zinc-700">ปฏิบัติการสอน 17 คาบหลัก (ส22107: 12 คาบ, ส23105: 5 คาบ) + ส20232 (1) + กิจกรรม/PLC/โฮมรูม (4)</p>
        </div>
        <div class="rounded-lg border border-[#E7D8EF] bg-[#FAF6FB] p-3.5">
          <div class="font-bold text-[#742B90]">3. เอกสารประกอบรอบสิ้นภาค</div>
          <p class="mt-1 text-zinc-700">รออัปโหลดรายงานวิจัย CAR ฉบับสมบูรณ์, ผลสัมฤทธิ์ปลายภาค และแบบ วPA 2/ส หลังปิดภาคเรียน 2/2569</p>
        </div>
      </div>
    </section>
  </div>`;
}

export function renderRealTopicSpecialView(
  topic: KmTopic,
  state: KmDatabaseState,
  readOnly: boolean
): string | null {
  switch (topic.id) {
    case 'syllabus-s22107-s23105':
      return renderSyllabusView();
    case 'd1-lesson-plan':
      return renderLessonPlanView();
    case 'd1-supervision':
      return renderSupervisionView();
    case 'd4-curriculum':
      return renderCurriculumFrameworkView(state);
    case 'd2-student-works':
      return renderStudentWorksView();
    case 'd1-media':
      return renderMediaAndModelsView();
    case 'd2-character':
      return renderCharacterView();
    case 'd2-competency':
      return renderCompetencyAndActivitiesView(state);
    case 'd3-plc':
      return renderPlcView(state);
    case 'd1-research':
      return renderResearchCarView(topic, readOnly);
    case 'd3-pa':
      return renderPaView(state, readOnly);
    case 'd3-tsar':
      return renderPdfArchiveTsarView();
    default:
      return null;
  }
}

export function bindRealTopicSpecialView(
  container: HTMLElement,
  rerender: () => void,
  actions: AppActions
): void {
  container.querySelectorAll<HTMLButtonElement>('[data-syllabus-tab]').forEach((btn) => {
    btn.onclick = () => {
      const next = btn.dataset.syllabusTab as 'S22107' | 'S23105';
      if (next === 'S22107' || next === 'S23105') {
        activeSyllabusTab = next;
        rerender();
      }
    };
  });

  const toggleSylPdf = container.querySelector<HTMLButtonElement>('#toggle-syllabus-pdf');
  if (toggleSylPdf) {
    toggleSylPdf.onclick = () => {
      showSyllabusPdfPreview = !showSyllabusPdfPreview;
      rerender();
    };
  }

  const toggleLessonPdf = container.querySelector<HTMLButtonElement>('#toggle-lesson-pdf');
  if (toggleLessonPdf) {
    toggleLessonPdf.onclick = () => {
      showLessonPdfPreview = !showLessonPdfPreview;
      rerender();
    };
  }

  container.querySelectorAll<HTMLButtonElement>('[data-lesson-unit]').forEach((btn) => {
    btn.onclick = () => {
      const num = Number(btn.dataset.lessonUnit);
      if (num >= 1 && num <= LESSON_PLANS_S22107.length) {
        activeLessonUnitNumber = num;
        rerender();
      }
    };
  });

  container.querySelectorAll<HTMLButtonElement>('[data-assign-filter]').forEach((btn) => {
    btn.onclick = () => {
      const f = btn.dataset.assignFilter as 'all' | 'ส22107' | 'ส23105';
      if (f === 'all' || f === 'ส22107' || f === 'ส23105') {
        activeAssignmentFilter = f;
        rerender();
      }
    };
  });

  container.querySelectorAll<HTMLButtonElement>('[data-archive-pdf]').forEach((btn) => {
    btn.onclick = () => {
      const pid = btn.dataset.archivePdf;
      if (pid) {
        activeArchivePdfId = pid;
        rerender();
      }
    };
  });

  container.querySelectorAll<HTMLButtonElement>('[data-nav]').forEach((btn) => {
    btn.onclick = () => {
      const sec = btn.dataset.nav as Parameters<AppActions['navigateToSection']>[0];
      if (sec) actions.navigateToSection(sec);
    };
  });
}
