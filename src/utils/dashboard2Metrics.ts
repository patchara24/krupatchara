import { EvidenceRow, KmDatabaseState, KmTopic } from '../types/km';

export interface IntegratedFlowStep {
  num: number;
  title: string;
  desc: string;
  topics: string[];
  cardTone: string;
  badgeTone: string;
}

export const INTEGRATED_FLOW_STEPS: IntegratedFlowStep[] = [
  {
    num: 1,
    title: 'วิเคราะห์ (Analyze)',
    desc: 'โครงสร้างหลักสูตร/โครงการสอน',
    topics: ['syllabus-s22107-s23105', 'd4-curriculum', 'd1-research'],
    cardTone: 'border-sky-300 bg-sky-50/70',
    badgeTone: 'bg-sky-600',
  },
  {
    num: 2,
    title: 'ออกแบบ (Design)',
    desc: 'แผนฯ ส22107 (8 หน่วย) & ใบงาน',
    topics: ['d1-lesson-plan', 'd1-media'],
    cardTone: 'border-pink-300 bg-pink-50/70',
    badgeTone: 'bg-pink-600',
  },
  {
    num: 3,
    title: 'ดำเนินการ (Implement)',
    desc: 'ตารางสอน 17 คาบ & พัฒนาผู้เรียน',
    topics: ['d2-competency', 'd2-character'],
    cardTone: 'border-amber-300 bg-amber-50/70',
    badgeTone: 'bg-amber-600',
  },
  {
    num: 4,
    title: 'ประเมินผล (Evaluate)',
    desc: 'ตรวจแผนฯ 29/30 & ชิ้นงาน 7 ชิ้น',
    topics: ['d1-supervision', 'd2-student-works'],
    cardTone: 'border-emerald-300 bg-emerald-50/70',
    badgeTone: 'bg-emerald-600',
  },
  {
    num: 5,
    title: 'ปรับปรุง/ขยายผล (Improve/Share)',
    desc: 'PLC ศุกร์ คาบ 5 · PA · คลัง PDF',
    topics: ['d3-plc', 'd3-pa', 'd3-tsar'],
    cardTone: 'border-cyan-300 bg-cyan-50/70',
    badgeTone: 'bg-cyan-600',
  },
];

export interface PdcaCycleLink {
  letter: 'P' | 'D' | 'C' | 'A';
  title: string;
  step: number;
  badge: string;
  border: string;
}

export const PDCA_FOOTER_CYCLES: PdcaCycleLink[] = [
  {
    letter: 'P',
    title: 'วางแผน (Plan)',
    step: 2,
    badge: 'bg-sky-600',
    border: 'border-sky-200 bg-sky-50/70',
  },
  {
    letter: 'D',
    title: 'ดำเนินการ (Do)',
    step: 3,
    badge: 'bg-rose-600',
    border: 'border-rose-200 bg-rose-50/70',
  },
  {
    letter: 'C',
    title: 'ติดตาม/ประเมิน (Check)',
    step: 4,
    badge: 'bg-emerald-600',
    border: 'border-emerald-200 bg-emerald-50/70',
  },
  {
    letter: 'A',
    title: 'ปรับปรุง/พัฒนา (Act)',
    step: 5,
    badge: 'bg-purple-600',
    border: 'border-purple-200 bg-purple-50/70',
  },
];

export interface Dashboard2PaDomain {
  label: string;
  percent: number;
  color: string;
  firstTopicId: string;
}

export interface Dashboard2OutcomeCard {
  title: string;
  value: string;
  sub: string;
  topicId: string;
  tone: string;
  valColor: string;
  emoji: string;
}

export interface Dashboard2Metrics {
  totalMenus: number;
  completedMenus: number;
  inProgressMenus: number;
  pendingMenus: number;
  totalEvidenceRows: number;
  totalAttachments: number;
  totalTeachingHours: number;
  completionPercent: number;
  paDomains: Dashboard2PaDomain[];
  outcomeCards: Dashboard2OutcomeCard[];
}

export interface FlattenedEvidenceRow {
  topic: KmTopic;
  ev: EvidenceRow;
}

export function getFlowHighlightedTopicIds(step: number): string[] | null {
  const matched = INTEGRATED_FLOW_STEPS.find((s) => s.num === step);
  return matched ? matched.topics : null;
}

function scoreTopicGroup(topics: KmTopic[], ids: string[]): number {
  const groupTopics = topics.filter((t) => ids.includes(t.id));
  if (groupTopics.length === 0) return 0;
  const sum = groupTopics.reduce((acc, t) => {
    if (t.status === 'ครบถ้วน') return acc + 100;
    if (t.status === 'กำลังดำเนินการ') return acc + 75;
    return acc + 25;
  }, 0);
  return Math.round(sum / groupTopics.length);
}

function findMetricValue(topics: KmTopic[], topicId: string, fallbackVal: string): string {
  const found = topics.find((t) => t.id === topicId);
  if (found && found.studentMetrics.length > 0) {
    return found.studentMetrics[0].value;
  }
  return fallbackVal;
}

export function computeDashboard2Metrics(state: KmDatabaseState): Dashboard2Metrics {
  const topics = state.topics ?? [];
  const totalMenus = topics.length;
  const completedMenus = topics.filter((t) => t.status === 'ครบถ้วน').length;
  const inProgressMenus = topics.filter((t) => t.status === 'กำลังดำเนินการ').length;
  const pendingMenus = topics.filter((t) => t.status === 'รอตรวจสอบ').length;
  const totalEvidenceRows = topics.reduce((s, t) => s + (t.evidenceRows?.length ?? 0), 0);
  const totalAttachments = topics.reduce((s, t) => s + (t.attachments?.length ?? 0), 0);
  const totalTeachingHours = (state.workload ?? []).reduce(
    (s, w) => s + (Number(w.hoursPerWeek) || 0),
    0
  );
  const completionPercent =
    totalMenus === 0 ? 0 : Math.round((completedMenus / totalMenus) * 100);

  const paDomains: Dashboard2PaDomain[] = [
    {
      label: '1. หลักสูตร & แผนการสอน (ส22107/ส23105)',
      percent: scoreTopicGroup(topics, [
        'syllabus-s22107-s23105',
        'd1-lesson-plan',
        'd1-supervision',
        'd4-curriculum',
      ]),
      color: 'from-[#0284C7] to-[#38BDF8]',
      firstTopicId: 'syllabus-s22107-s23105',
    },
    {
      label: '2. ชิ้นงาน สื่อ ใบงาน & พัฒนาผู้เรียน',
      percent: scoreTopicGroup(topics, [
        'd2-student-works',
        'd1-media',
        'd2-character',
        'd2-competency',
      ]),
      color: 'from-[#742B90] to-[#A855F7]',
      firstTopicId: 'd2-student-works',
    },
    {
      label: '3. PLC · วิจัย CAR · PA · คลังเอกสาร PDF',
      percent: scoreTopicGroup(topics, ['d3-plc', 'd1-research', 'd3-pa', 'd3-tsar']),
      color: 'from-[#DB2777] to-[#F472B6]',
      firstTopicId: 'd3-plc',
    },
  ];

  const outcomeCards: Dashboard2OutcomeCard[] = [
    {
      title: 'ผลตรวจแผนฯ ส22107',
      value: findMetricValue(topics, 'd1-supervision', '29 / 30'),
      sub: 'ดีมาก (เฉลี่ย 2.90)',
      topicId: 'd1-supervision',
      tone: 'border-sky-200 bg-sky-50/75 text-sky-900',
      valColor: 'text-sky-700',
      emoji: '👩‍🏫',
    },
    {
      title: 'แผนฯ ส22107',
      value: findMetricValue(topics, 'd1-lesson-plan', '8 หน่วย'),
      sub: 'ครบ 20 สัปดาห์',
      topicId: 'd1-lesson-plan',
      tone: 'border-amber-200 bg-amber-50/75 text-amber-900',
      valColor: 'text-amber-700',
      emoji: '📚',
    },
    {
      title: 'ภาระงาน 2 วิชา',
      value: findMetricValue(topics, 'd2-student-works', '7 ชิ้นงาน'),
      sub: 'ส22107 (4) · ส23105 (3)',
      topicId: 'd2-student-works',
      tone: 'border-emerald-200 bg-emerald-50/75 text-emerald-900',
      valColor: 'text-emerald-700',
      emoji: '🏆',
    },
  ];

  return {
    totalMenus,
    completedMenus,
    inProgressMenus,
    pendingMenus,
    totalEvidenceRows,
    totalAttachments,
    totalTeachingHours,
    completionPercent,
    paDomains,
    outcomeCards,
  };
}

export function flattenEvidenceBankRows(topics: KmTopic[]): FlattenedEvidenceRow[] {
  const rows: FlattenedEvidenceRow[] = [];
  for (const topic of topics) {
    for (const ev of topic.evidenceRows ?? []) {
      rows.push({ topic, ev });
    }
  }
  return rows;
}

export function filterEvidenceBankRows(
  rows: FlattenedEvidenceRow[],
  query: string,
  fileType: string
): FlattenedEvidenceRow[] {
  const q = query.trim().toLowerCase();
  return rows.filter(({ topic, ev }) => {
    const matchType = fileType === 'all' || ev.fileType === fileType;
    const matchQ =
      !q ||
      ev.title.toLowerCase().includes(q) ||
      topic.menuTitle.toLowerCase().includes(q) ||
      ev.note.toLowerCase().includes(q);
    return matchType && matchQ;
  });
}
