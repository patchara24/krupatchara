import {
  computeDashboardSummary,
  filterModulesByPdca,
  PDCA_STAGES,
  PdcaPhase,
} from '../utils/dashboardMetrics';
import { AppActions, escapeHtml, safeUrl, schoolLogoHtml } from './dom';
import { iconSvg } from './icons';

function renderGaugeSvg(percent: number): string {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 54;
  const cx = 70;
  const cy = 66;
  const halfCircumference = Math.PI * r;
  const dashOffset = halfCircumference * (1 - clamped / 100);

  return `<svg viewBox="0 0 140 82" class="mx-auto h-24 w-40 shrink-0" role="img" aria-label="ความก้าวหน้าหลักฐานภาพรวม ${clamped}%">
    <path
      d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}"
      fill="none"
      stroke="#E7D8EF"
      stroke-width="12"
      stroke-linecap="round"
    />
    <path
      d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}"
      fill="none"
      stroke="#742B90"
      stroke-width="12"
      stroke-linecap="round"
      stroke-dasharray="${halfCircumference.toFixed(2)}"
      stroke-dashoffset="${dashOffset.toFixed(2)}"
    />
    <text x="${cx}" y="${cy - 18}" text-anchor="middle" fill="#6B7280" font-size="9.5" font-weight="600">ความก้าวหน้า</text>
    <text x="${cx}" y="${cy + 3}" text-anchor="middle" fill="#2A0F35" font-size="22" font-weight="700" class="tabular-nums">${clamped}%</text>
  </svg>`;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, endAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function renderPdcaCycleDiagram(activePhase: PdcaPhase): string {
  const cx = 120;
  const cy = 120;
  const ringRadius = 90;

  const ringSegmentsHtml = PDCA_STAGES.map((stage, idx) => {
    const startAngle = -88 + idx * 72;
    const endAngle = startAngle + 68;
    const midAngle = (startAngle + endAngle) / 2;
    const labelPos = polarToCartesian(cx, cy, ringRadius, midAngle);
    const isHighlighted = activePhase === 'all' || activePhase === stage.code;
    const d = describeArc(cx, cy, ringRadius, startAngle, endAngle);

    return `<g
      role="button"
      tabindex="0"
      data-pdca-stage="${stage.code}"
      aria-label="กรองขั้นตอน ${stage.code} ${escapeHtml(stage.nameEn)}"
      class="cursor-pointer transition-opacity focus:outline-none"
      opacity="${isHighlighted ? '1' : '0.3'}"
    >
      <path
        d="${d}"
        fill="none"
        stroke="${stage.accentHex}"
        stroke-width="24"
        stroke-linecap="butt"
      />
      <text
        x="${labelPos.x.toFixed(2)}"
        y="${labelPos.y.toFixed(2)}"
        text-anchor="middle"
        dominant-baseline="central"
        fill="#FFFFFF"
        font-size="12"
        font-weight="700"
      >${stage.code}</text>
    </g>`;
  }).join('');

  const stageRows = PDCA_STAGES.map((stage) => {
    const isActive = activePhase === stage.code;
    return `<button
      type="button"
      data-pdca-stage="${stage.code}"
      aria-pressed="${isActive}"
      class="flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
        isActive
          ? 'border-[#742B90] bg-[#F6EFF9] ring-1 ring-[#742B90]/30'
          : 'border-[#E7D8EF] bg-white hover:border-[#B98CCA] hover:bg-[#FAF6FB]'
      }"
    >
      <span
        class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold text-white"
        style="background-color: ${stage.accentHex}"
      >${stage.code}</span>
      <span class="min-w-0 flex-1">
        <span class="flex flex-wrap items-baseline justify-between gap-x-2">
          <span class="text-xs font-bold text-[#2A0F35]">${escapeHtml(stage.nameEn)} · ${escapeHtml(stage.titleTh)}</span>
          <span class="text-[11px] text-zinc-600">${escapeHtml(stage.subtitleTh)}</span>
        </span>
      </span>
    </button>`;
  }).join('');

  return `<div class="grid items-center gap-4 border-b border-[#E7D8EF] bg-[#FAF6FB]/60 p-4 md:grid-cols-12">
    <div class="flex justify-center md:col-span-5">
      <svg viewBox="0 0 240 240" class="h-48 w-48 shrink-0" role="img" aria-label="วงจร PDCA+E ระบบแฟ้มงานครู 12 หมวด">
        <circle cx="120" cy="120" r="105" fill="#FFFFFF" stroke="#E7D8EF" stroke-width="1.5" />
        ${ringSegmentsHtml}
        <circle cx="120" cy="120" r="64" fill="#5B2072" />
        <text x="120" y="102" text-anchor="middle" fill="#FDE68A" font-size="10" font-weight="700">ระบบแฟ้มงานครู</text>
        <text x="120" y="122" text-anchor="middle" fill="#FFFFFF" font-size="15.5" font-weight="700">12 หมวด</text>
        <text x="120" y="139" text-anchor="middle" fill="#E9D5FF" font-size="9" font-weight="600">Integrated Model</text>
        <text x="120" y="153" text-anchor="middle" fill="#FDE68A" font-size="9.5" font-weight="700">(PDCA+E)</text>
      </svg>
    </div>

    <div class="space-y-1.5 md:col-span-7">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-0.5">
        <span class="text-xs font-bold text-[#742B90]">วงจรพัฒนาคุณภาพ PDCA+E</span>
        ${
          activePhase !== 'all'
            ? `<button
                type="button"
                data-pdca-stage="all"
                class="whitespace-nowrap rounded-md border border-[#D5B9E1] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#742B90] hover:bg-[#F6EFF9]"
              >ล้างตัวกรอง</button>`
            : `<span class="text-[11px] text-zinc-500">คลิกขั้นตอนเพื่อดูหมวดงานที่เกี่ยวข้อง</span>`
        }
      </div>
      <div class="space-y-1.5">
        ${stageRows}
      </div>
    </div>
  </div>`;
}

export function mountDashboardView(container: HTMLElement, actions: AppActions): void {
  let activePhase: PdcaPhase = 'all';

  const render = () => {
    const state = actions.getState();
    const summary = computeDashboardSummary(state);
    const visibleModules = filterModulesByPdca(summary.modules, activePhase);
    const driveFolderId = state.sync.driveFolderId.trim();
    const driveUrl = driveFolderId
      ? `https://drive.google.com/drive/folders/${encodeURIComponent(driveFolderId)}`
      : 'https://drive.google.com/drive/folders/1NkaasNsllImra6G4wGQfewpKmbolPP1C';

    const avatarSrc = safeUrl(state.profile.avatarUrl);
    const positionLine = state.profile.academicStanding
      ? `ตำแหน่ง ${state.profile.position} (${state.profile.academicStanding})`
      : `ตำแหน่ง ${state.profile.position}`;

    const filterTabsHtml = [
      { id: 'all' as PdcaPhase, label: `ทั้งหมด (${summary.totalModules})` },
      ...PDCA_STAGES.map((s) => ({
        id: s.code as PdcaPhase,
        label: `${s.code} · ${s.nameEn}`,
      })),
    ]
      .map((tab) => {
        const isActive = activePhase === tab.id;
        return `<button
          type="button"
          data-pdca-filter="${tab.id}"
          aria-pressed="${isActive}"
          class="whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
            isActive
              ? 'bg-[#742B90] text-white shadow-xs'
              : 'text-zinc-700 hover:bg-white hover:text-[#742B90]'
          }"
        >${escapeHtml(tab.label)}</button>`;
      })
      .join('');

    const modulesHtml = visibleModules
      .map((mod) => {
        const isComplete = mod.status === 'ครบถ้วน';
        const statusLabel = isComplete ? 'ดำเนินการแล้ว' : mod.status;
        const statusTextClass = isComplete
          ? 'text-emerald-700'
          : mod.status === 'กำลังดำเนินการ'
            ? 'text-amber-700'
            : 'text-zinc-600';

        return `<button
          type="button"
          data-open-topic="${escapeHtml(mod.topicId)}"
          class="group flex flex-col justify-between rounded-xl border border-[#D5B9E1] bg-white p-3.5 text-left transition-colors hover:border-[#742B90] hover:bg-[#FAF6FB]"
        >
          <div class="flex items-start justify-between gap-2.5">
            <div class="flex min-w-0 items-start gap-2.5">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F6EFF9] text-[#742B90]">
                ${iconSvg(mod.icon, 'h-4 w-4')}
              </span>
              <div class="min-w-0">
                <div class="text-xs font-bold leading-snug text-[#2A0F35] group-hover:text-[#742B90]">
                  <span class="mr-1 font-mono text-[#742B90] tabular-nums">${String(mod.order).padStart(2, '0')}.</span>${escapeHtml(mod.title)}
                </div>
                <p class="mt-0.5 text-[11px] leading-snug text-zinc-600">${escapeHtml(mod.subtitle)}</p>
              </div>
            </div>
            ${iconSvg('arrow-right', 'mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#742B90]')}
          </div>

          <div class="mt-2.5 flex items-center justify-between border-t border-[#F1E6F7] pt-2 text-[11px] text-zinc-600">
            <span class="font-medium">${escapeHtml(mod.pdca.join(' · '))}</span>
            <span class="flex items-center gap-1.5 tabular-nums">
              <span class="font-semibold ${statusTextClass}">${escapeHtml(statusLabel)}</span>
              <span aria-hidden="true">·</span>
              <span>${mod.evidenceCount} รายการ</span>
            </span>
          </div>
        </button>`;
      })
      .join('');

    const paRowsHtml = summary.paDimensions
      .map(
        (dim) => `<button
          type="button"
          data-open-topic="${escapeHtml(dim.firstTopicId)}"
          class="block w-full rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/50 p-3 text-left transition-colors hover:border-[#742B90] hover:bg-[#F6EFF9]"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-[#2A0F35]">${escapeHtml(dim.label)}</span>
            <span class="font-mono text-xs font-bold text-[#742B90] tabular-nums">${dim.percent}%</span>
          </div>
          <div class="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E7D8EF]">
            <div class="h-full rounded-full" style="width: ${dim.percent}%; background-color: ${dim.barColorHex}"></div>
          </div>
          <div class="mt-1.5 flex items-baseline justify-between gap-2 text-[11px] leading-snug text-zinc-600 tabular-nums">
            <span>${escapeHtml(dim.subtitle)}</span>
            <span class="shrink-0 font-medium">${dim.completedEvidence}/${dim.totalEvidence}</span>
          </div>
        </button>`
      )
      .join('');

    const outcomeTilesHtml = summary.outcomes
      .map(
        (item) => `<button
          type="button"
          data-open-topic="${escapeHtml(item.targetTopicId)}"
          class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/60 p-3 text-left transition-colors hover:border-[#742B90] hover:bg-[#F6EFF9]"
        >
          <div class="text-[11px] font-semibold text-zinc-600">${escapeHtml(item.label)}</div>
          <div class="mt-1 font-display text-lg font-bold text-[#742B90] tabular-nums">${escapeHtml(item.value)}</div>
          <div class="mt-0.5 text-[11px] leading-snug text-zinc-600">${escapeHtml(item.caption)}</div>
        </button>`
      )
      .join('');

    const reportsHtml = summary.reportShortcuts
      .map((rep) => {
        if (rep.kind === 'pdf' && rep.pdfUrl) {
          return `<a
            href="${escapeHtml(rep.pdfUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="flex flex-col items-center justify-center rounded-xl border border-[#D5B9E1] bg-white p-2.5 text-center transition-colors hover:border-[#742B90] hover:bg-[#F6EFF9]"
          >
            <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600">
              ${iconSvg('file-text', 'h-4 w-4')}
            </span>
            <span class="mt-1.5 text-xs font-bold text-[#2A0F35]">${escapeHtml(rep.shortLabel)}</span>
            <span class="mt-0.5 text-[10px] leading-tight text-zinc-500">${escapeHtml(rep.subLabel)}</span>
          </a>`;
        }
        return `<button
          type="button"
          data-open-topic="${escapeHtml(rep.topicId)}"
          class="flex flex-col items-center justify-center rounded-xl border border-[#D5B9E1] bg-white p-2.5 text-center transition-colors hover:border-[#742B90] hover:bg-[#F6EFF9]"
        >
          <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F6EFF9] text-[#742B90]">
            ${iconSvg('file-check-2', 'h-4 w-4')}
          </span>
          <span class="mt-1.5 text-xs font-bold text-[#2A0F35]">${escapeHtml(rep.shortLabel)}</span>
          <span class="mt-0.5 text-[10px] leading-tight text-zinc-500">${escapeHtml(rep.subLabel)}</span>
        </button>`;
      })
      .join('');

    const systemicSteps = [
      {
        step: '01',
        title: 'ผู้เรียนมีคุณภาพ',
        desc: 'พัฒนาสมรรถนะ 5 ด้าน และคุณลักษณะอันพึงประสงค์ 9 ประการ',
        icon: 'users' as const,
      },
      {
        step: '02',
        title: 'ครูพัฒนาวิชาชีพ',
        desc: 'PLC กลุ่มสาระฯ · วิจัย CAR · นิเทศการสอน 29/30',
        icon: 'award' as const,
      },
      {
        step: '03',
        title: 'สถานศึกษายกระดับคุณภาพ',
        desc: `${state.profile.schoolName} · มาตรฐานสากลและเศรษฐกิจพอเพียง`,
        icon: 'book-open' as const,
      },
      {
        step: '04',
        title: 'เกิดหลักฐานเชิงประจักษ์ (Evidence)',
        desc: 'คลังเอกสาร PDF และ Google Drive พร้อมการประเมิน ว9/2564',
        icon: 'shield-check' as const,
      },
    ];

    const systemicFlowHtml = systemicSteps
      .map(
        (item) => `<div class="flex items-start gap-3 rounded-xl border border-[#D5B9E1] bg-white p-3.5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F6EFF9] text-[#742B90]">
            ${iconSvg(item.icon, 'h-4 w-4')}
          </span>
          <div class="min-w-0">
            <div class="text-xs font-bold text-[#2A0F35]">
              <span class="mr-1 font-mono text-[#742B90] tabular-nums">${item.step}.</span>${escapeHtml(item.title)}
            </div>
            <p class="mt-0.5 text-[11px] leading-relaxed text-zinc-600">${escapeHtml(item.desc)}</p>
          </div>
        </div>`
      )
      .join('');

    container.innerHTML = `<div class="space-y-5">
      <section class="overflow-hidden rounded-2xl border-[1.5px] border-[#B98CCA] bg-white shadow-[0_4px_20px_-2px_rgba(116,43,144,0.08)]">
        <div class="bg-gradient-to-r from-[#531D69] via-[#742B90] to-[#9A5DAE] px-5 py-4 text-white">
          <div class="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <div class="flex items-center gap-3">
              ${schoolLogoHtml('h-11 w-11 shrink-0 rounded-full bg-white p-0.5 shadow-sm')}
              <div>
                <div class="text-xs font-medium text-purple-100">${escapeHtml(state.profile.schoolName)} · ${escapeHtml(state.profile.affiliation)}</div>
                <h1 class="font-display text-lg font-bold tracking-tight text-white sm:text-2xl">
                  ระบบแฟ้มงานครูและ Dashboard ผลงานรายบุคคล
                </h1>
                <p class="text-xs text-[#FDE68A]">
                  Integrated Teacher Portfolio : เชื่อมโยงงาน 12 หมวด สู่การพัฒนาคุณภาพผู้เรียนอย่างเป็นระบบ
                </p>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-nav="profile-personal"
                class="whitespace-nowrap rounded-lg border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
              >ประวัติครูผู้สอน</button>
              <a
                href="${escapeHtml(driveUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#FBBF24] px-3.5 py-2 text-xs font-bold text-[#2A0F35] transition hover:bg-[#F59E0B]"
              >
                ${iconSvg('folder-open', 'h-3.5 w-3.5')}
                <span>Google Drive</span>
              </a>
            </div>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-4 border-t border-[#E7D8EF] bg-[#FAF6FB] px-5 py-3.5 sm:flex-row sm:items-center">
          <div class="flex items-center gap-3.5">
            ${
              avatarSrc
                ? `<img
                    src="${escapeHtml(avatarSrc)}"
                    alt="${escapeHtml(state.profile.fullName)}"
                    referrerpolicy="no-referrer"
                    class="h-14 w-14 shrink-0 rounded-xl border border-[#B98CCA] object-cover object-top bg-white"
                  />`
                : `<div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#B98CCA] bg-white text-[#742B90]">
                    ${iconSvg('user', 'h-6 w-6')}
                  </div>`
            }
            <div>
              <div class="font-display text-base font-bold text-[#2A0F35]">${escapeHtml(state.profile.fullName)}</div>
              <div class="text-xs font-medium text-zinc-700">${escapeHtml(positionLine)} · ${escapeHtml(state.profile.subjectGroup)}</div>
              <div class="mt-0.5 text-[11px] text-zinc-500">ภาคเรียนที่ 2 ปีการศึกษา 2569 · เกณฑ์การประเมิน ว9/2564 (PA)</div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-4 text-xs tabular-nums">
            <div class="border-l border-[#D5B9E1] pl-3">
              <div class="text-[11px] text-zinc-500">หมวดงานในระบบ</div>
              <div class="font-bold text-[#742B90]">${summary.totalModules} หมวดงาน</div>
            </div>
            <div class="border-l border-[#D5B9E1] pl-3">
              <div class="text-[11px] text-zinc-500">ความก้าวหน้าหลักฐาน</div>
              <div class="font-bold text-[#742B90]">${summary.completedEvidence}/${summary.totalEvidence} รายการ (${summary.overallProgressPercent}%)</div>
            </div>
            <div class="border-l border-[#D5B9E1] pl-3">
              <div class="text-[11px] text-zinc-500">ผลตรวจแผนฯ ส22107</div>
              <div class="font-bold text-emerald-700">29 / 30 คะแนน</div>
            </div>
          </div>
        </div>
      </section>

      <div class="grid gap-5 lg:grid-cols-12">
        <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white lg:col-span-8">
          <div class="flex flex-col justify-between gap-3 bg-gradient-to-r from-[#742B90] to-[#9A5DAE] px-4 py-3 text-white sm:flex-row sm:items-center">
            <div class="flex items-center gap-2">
              ${iconSvg('layers', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
              <h2 class="font-display text-sm font-bold">ภาพรวมระบบ (Integrated Model) : 12 หมวดงานสู่ผลลัพธ์ผู้เรียน</h2>
            </div>
            <span class="text-xs font-medium text-purple-100 tabular-nums">แสดง ${visibleModules.length} / ${summary.totalModules} หมวด</span>
          </div>

          ${renderPdcaCycleDiagram(activePhase)}

          <div class="p-4">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold text-[#2A0F35]">แฟ้มงานครูทั้ง 12 หมวด (คลิกเพื่อเปิดรายละเอียดและหลักฐาน)</span>
              <div class="flex flex-wrap items-center gap-1 rounded-lg bg-[#F6EFF9] p-1" role="group" aria-label="ตัวกรองวงจร PDCA+E">
                ${filterTabsHtml}
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              ${modulesHtml}
            </div>
          </div>
        </section>

        <aside class="space-y-4 lg:col-span-4">
          <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white">
            <div class="flex items-center gap-2 bg-gradient-to-r from-[#742B90] to-[#9A5DAE] px-4 py-2.5 text-white">
              ${iconSvg('layout-dashboard', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
              <h2 class="font-display text-sm font-bold">Dashboard สรุปผลการดำเนินงาน</h2>
            </div>
            <div class="grid items-center gap-3 p-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div>
                ${renderGaugeSvg(summary.overallProgressPercent)}
                <div class="mt-1 text-center text-[11px] text-zinc-500 tabular-nums">
                  หลักฐานครบถ้วน ${summary.completedEvidence}/${summary.totalEvidence} รายการ
                </div>
              </div>
              <div class="divide-y divide-[#F1E6F7] text-xs tabular-nums">
                <div class="flex items-center justify-between py-1.5">
                  <span class="font-medium text-emerald-700">ดำเนินการแล้ว</span>
                  <span class="font-bold text-[#2A0F35]">${summary.completedModules} หมวด</span>
                </div>
                <div class="flex items-center justify-between py-1.5">
                  <span class="font-medium text-amber-700">กำลังดำเนินการ</span>
                  <span class="font-bold text-[#2A0F35]">${summary.inProgressModules} หมวด</span>
                </div>
                <div class="flex items-center justify-between py-1.5">
                  <span class="font-medium text-zinc-600">รอตรวจสอบ</span>
                  <span class="font-bold text-[#2A0F35]">${summary.pendingModules} หมวด</span>
                </div>
                <div class="flex items-center justify-between pt-2 font-bold text-[#742B90]">
                  <span>รวมทั้งหมด</span>
                  <span>${summary.totalModules} หมวด</span>
                </div>
              </div>
            </div>
          </section>

          <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white">
            <div class="flex items-center gap-2 bg-gradient-to-r from-[#742B90] to-[#9A5DAE] px-4 py-2.5 text-white">
              ${iconSvg('award', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
              <h2 class="font-display text-sm font-bold">ตัวชี้วัดตาม PA (3 ด้าน)</h2>
            </div>
            <div class="space-y-2.5 p-3.5">
              ${paRowsHtml}
            </div>
          </section>

          <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white">
            <div class="flex items-center gap-2 bg-gradient-to-r from-[#742B90] to-[#9A5DAE] px-4 py-2.5 text-white">
              ${iconSvg('student-works', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
              <h2 class="font-display text-sm font-bold">ผลลัพธ์ผู้เรียนและงานสอน (Outcome)</h2>
            </div>
            <div class="grid grid-cols-1 gap-2.5 p-3.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              ${outcomeTilesHtml}
            </div>
          </section>

          <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white">
            <div class="flex items-center gap-2 bg-gradient-to-r from-[#742B90] to-[#9A5DAE] px-4 py-2.5 text-white">
              ${iconSvg('file-text', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
              <h2 class="font-display text-sm font-bold">รายงานและเอกสารสำคัญ</h2>
            </div>
            <div class="grid grid-cols-2 gap-2 p-3.5 sm:grid-cols-3">
              ${reportsHtml}
            </div>
          </section>
        </aside>
      </div>

      <section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-[#FAF6FB]">
        <div class="flex items-center gap-2 bg-gradient-to-r from-[#742B90] to-[#9A5DAE] px-4 py-2.5 text-white">
          ${iconSvg('sparkles', 'h-4 w-4 shrink-0 text-[#FDE68A]')}
          <h2 class="font-display text-sm font-bold">ผลที่เกิดขึ้นอย่างเป็นระบบ</h2>
        </div>
        <div class="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 lg:grid-cols-4">
          ${systemicFlowHtml}
        </div>
      </section>
    </div>`;

    container.querySelectorAll<HTMLElement>('[data-pdca-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPhase = btn.dataset.pdcaFilter as PdcaPhase | undefined;
        if (nextPhase) {
          activePhase = nextPhase;
          render();
        }
      });
    });

    container.querySelectorAll<HTMLElement>('[data-pdca-stage]').forEach((el) => {
      const selectStage = () => {
        const nextPhase = el.dataset.pdcaStage as PdcaPhase | undefined;
        if (!nextPhase) return;
        activePhase = nextPhase === 'all' ? 'all' : activePhase === nextPhase ? 'all' : nextPhase;
        render();
      };
      el.addEventListener('click', selectStage);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectStage();
        }
      });
    });
  };

  render();
}
