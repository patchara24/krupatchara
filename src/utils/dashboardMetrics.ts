import { SUPERVISION_EVALUATION } from '../data/realCurriculumData';
import { EvidenceStatus, KmDatabaseState, KmTopic } from '../types/km';
import { IconName } from '../html/icons';

export type PdcaPhase = 'all' | 'P' | 'D' | 'C' | 'A' | 'E';

export interface PdcaStageMeta {
  code: Exclude<PdcaPhase, 'all'>;
  nameEn: string;
  titleTh: string;
  subtitleTh: string;
  accentHex: string;
  softBgClass: string;
  textClass: string;
}

export const PDCA_STAGES: PdcaStageMeta[] = [
  {
    code: 'P',
    nameEn: 'Plan',
    titleTh: 'วิเคราะห์ ออกแบบ',
    subtitleTh: 'โครงการสอน · แผนการสอน · PA',
    accentHex: '#2563EB',
    softBgClass: 'bg-blue-50',
    textClass: 'text-blue-700',
  },
  {
    code: 'D',
    nameEn: 'Do',
    titleTh: 'ดำเนินการ',
    subtitleTh: 'จัดการเรียนรู้ · สื่อ · ดูแลผู้เรียน',
    accentHex: '#742B90',
    softBgClass: 'bg-[#F6EFF9]',
    textClass: 'text-[#742B90]',
  },
  {
    code: 'C',
    nameEn: 'Check',
    titleTh: 'ประเมินผล',
    subtitleTh: 'นิเทศ · ผลการใช้หลักสูตร · T-SAR',
    accentHex: '#D97706',
    softBgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
  },
  {
    code: 'A',
    nameEn: 'Act',
    titleTh: 'ปรับปรุงพัฒนา',
    subtitleTh: 'วิจัย CAR · PLC · พัฒนาต่อเนื่อง',
    accentHex: '#16A34A',
    softBgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
  },
  {
    code: 'E',
    nameEn: 'Evidence',
    titleTh: 'หลักฐานเชิงประจักษ์',
    subtitleTh: 'ชิ้นงาน · ไฟล์ PDF · Google Drive',
    accentHex: '#531D69',
    softBgClass: 'bg-purple-50',
    textClass: 'text-[#531D69]',
  },
];

export interface DashboardModuleSpec {
  order: number;
  topicId: string;
  title: string;
  subtitle: string;
  icon: IconName;
  pdca: Array<Exclude<PdcaPhase, 'all'>>;
}

export const DASHBOARD_MODULE_SPECS: DashboardModuleSpec[] = [
  {
    order: 1,
    topicId: 'd1-lesson-plan',
    title: 'จัดการเรียนรู้',
    subtitle: 'แผนการสอน 8 หน่วย / กระบวนการเรียนรู้',
    icon: 'lesson-plan',
    pdca: ['P', 'D'],
  },
  {
    order: 2,
    topicId: 'd1-research',
    title: 'วิจัยในชั้นเรียน',
    subtitle: 'แก้ปัญหาและพัฒนาการเรียนรู้ (CAR)',
    icon: 'classroom-research',
    pdca: ['C', 'A'],
  },
  {
    order: 3,
    topicId: 'd1-media',
    title: 'สื่อ นวัตกรรมและเทคโนโลยี',
    subtitle: 'พัฒนาสื่อ/ใบงาน 1.1–5.4 เพื่อการเรียนรู้',
    icon: 'teaching-media',
    pdca: ['D', 'E'],
  },
  {
    order: 4,
    topicId: 'd2-student-works',
    title: 'ผลงานและผลลัพธ์นักเรียน',
    subtitle: 'ภาระงาน 7 ชิ้นงาน / ความสำเร็จผู้เรียน',
    icon: 'student-works',
    pdca: ['D', 'E'],
  },
  {
    order: 5,
    topicId: 'd2-character',
    title: 'คุณลักษณะอันพึงประสงค์',
    subtitle: 'ปลูกฝังคุณธรรม วินัย 9 ประการ',
    icon: 'desirable-traits',
    pdca: ['D', 'C'],
  },
  {
    order: 6,
    topicId: 'd2-competency',
    title: 'ระบบดูแลช่วยเหลือนักเรียน',
    subtitle: 'โฮมรูมที่ปรึกษา · ชุมนุม · ลูกเสือ ม.2',
    icon: 'student-support-sys',
    pdca: ['D', 'A'],
  },
  {
    order: 7,
    topicId: 'syllabus-s22107-s23105',
    title: 'โครงการสอนและสมรรถนะผู้เรียน',
    subtitle: 'โครงการสอน ส22107 & ส23105 · สมรรถนะ 5 ด้าน',
    icon: 'student-competency',
    pdca: ['P', 'D'],
  },
  {
    order: 8,
    topicId: 'd4-curriculum',
    title: 'รายงานผลการใช้หลักสูตร',
    subtitle: 'กรอบหลักสูตร 2551 และมาตรฐานสากล',
    icon: 'curriculum-report',
    pdca: ['P', 'C'],
  },
  {
    order: 9,
    topicId: 'd3-tsar',
    title: 'T-SAR (ประเมินตนเอง)',
    subtitle: 'รายงานผลการดำเนินงานและคลัง PDF',
    icon: 'menu-tsar',
    pdca: ['C', 'E'],
  },
  {
    order: 10,
    topicId: 'd1-supervision',
    title: 'นิเทศการสอนและตรวจแผนฯ',
    subtitle: 'ผลตรวจแผนฯ 29/30 (ระดับดีมาก)',
    icon: 'supervision',
    pdca: ['C', 'A'],
  },
  {
    order: 11,
    topicId: 'd3-plc',
    title: 'PLC (ชุมชนการเรียนรู้)',
    subtitle: 'แลกเปลี่ยนเรียนรู้กลุ่มสาระฯ สังคมศึกษาฯ',
    icon: 'menu-plc',
    pdca: ['A', 'E'],
  },
  {
    order: 12,
    topicId: 'd3-pa',
    title: 'PA (ข้อตกลงพัฒนางาน)',
    subtitle: 'ข้อตกลง ว9/2564 · เป้าหมายและประเด็นท้าทาย',
    icon: 'menu-pa',
    pdca: ['P', 'E'],
  },
];

export interface DashboardModuleItem extends DashboardModuleSpec {
  status: EvidenceStatus;
  evidenceCount: number;
  completedEvidenceCount: number;
  attachmentCount: number;
  domainId: string;
}

export interface PaDimensionMetric {
  id: string;
  label: string;
  subtitle: string;
  percent: number;
  completedTopics: number;
  totalTopics: number;
  completedEvidence: number;
  totalEvidence: number;
  firstTopicId: string;
  barColorHex: string;
}

export interface OutcomeHighlight {
  id: string;
  label: string;
  value: string;
  caption: string;
  targetTopicId: string;
}

export interface ReportShortcutItem {
  id: string;
  shortLabel: string;
  subLabel: string;
  kind: 'pdf' | 'topic';
  pdfUrl?: string;
  topicId: string;
}

export interface DashboardSummary {
  modules: DashboardModuleItem[];
  totalModules: number;
  completedModules: number;
  inProgressModules: number;
  pendingModules: number;
  totalEvidence: number;
  completedEvidence: number;
  overallProgressPercent: number;
  paDimensions: PaDimensionMetric[];
  outcomes: OutcomeHighlight[];
  reportShortcuts: ReportShortcutItem[];
}

function buildTopicMap(topics: KmTopic[]): Map<string, KmTopic> {
  const map = new Map<string, KmTopic>();
  for (const t of topics) {
    map.set(t.id, t);
  }
  return map;
}

function calcEvidenceRatioPercent(topics: KmTopic[]): {
  completedEvidence: number;
  totalEvidence: number;
  percent: number;
} {
  let totalEvidence = 0;
  let completedEvidence = 0;
  for (const t of topics) {
    for (const row of t.evidenceRows) {
      totalEvidence += 1;
      if (row.status === 'ครบถ้วน') {
        completedEvidence += 1;
      }
    }
  }
  const percent =
    totalEvidence > 0 ? Math.round((completedEvidence / totalEvidence) * 100) : 0;
  return { completedEvidence, totalEvidence, percent };
}

export function computeDashboardSummary(state: KmDatabaseState): DashboardSummary {
  const topicMap = buildTopicMap(state.topics);

  const modules: DashboardModuleItem[] = DASHBOARD_MODULE_SPECS.map((spec) => {
    const matched = topicMap.get(spec.topicId);
    const evidenceRows = matched?.evidenceRows ?? [];
    const completedEvidenceCount = evidenceRows.filter(
      (r) => r.status === 'ครบถ้วน'
    ).length;

    return {
      ...spec,
      status: matched?.status ?? 'รอตรวจสอบ',
      evidenceCount: evidenceRows.length,
      completedEvidenceCount,
      attachmentCount: matched?.attachments.length ?? 0,
      domainId: matched?.domainId ?? '',
    };
  });

  const completedModules = modules.filter((m) => m.status === 'ครบถ้วน').length;
  const inProgressModules = modules.filter((m) => m.status === 'กำลังดำเนินการ').length;
  const pendingModules = modules.filter((m) => m.status === 'รอตรวจสอบ').length;

  const { completedEvidence, totalEvidence, percent: evidencePercent } =
    calcEvidenceRatioPercent(state.topics);

  const paDimensionDefs: Array<{
    id: string;
    domainId: string;
    label: string;
    subtitle: string;
    barColorHex: string;
  }> = [
    {
      id: 'pa-learning',
      domainId: 'cat-curriculum',
      label: 'ด้านการจัดการเรียนรู้',
      subtitle: 'หลักสูตร · โครงการสอน · แผนฯ 8 หน่วย · นิเทศ',
      barColorHex: '#16A34A',
    },
    {
      id: 'pa-support',
      domainId: 'cat-learners',
      label: 'ด้านการส่งเสริมและสนับสนุน',
      subtitle: 'สื่อ/ใบงาน · ภาระงาน · คุณลักษณะ · ดูแลผู้เรียน',
      barColorHex: '#2563EB',
    },
    {
      id: 'pa-professional',
      domainId: 'cat-professional',
      label: 'ด้านการพัฒนาตนเองและวิชาชีพ',
      subtitle: 'PLC · วิจัย CAR · PA ว9/2564 · T-SAR',
      barColorHex: '#742B90',
    },
  ];

  const paDimensions: PaDimensionMetric[] = paDimensionDefs.map((def) => {
    const domainTopics = state.topics.filter((t) => t.domainId === def.domainId);
    const stats = calcEvidenceRatioPercent(domainTopics);
    return {
      id: def.id,
      label: def.label,
      subtitle: def.subtitle,
      percent: stats.percent,
      completedTopics: domainTopics.filter((t) => t.status === 'ครบถ้วน').length,
      totalTopics: domainTopics.length,
      completedEvidence: stats.completedEvidence,
      totalEvidence: stats.totalEvidence,
      firstTopicId: domainTopics[0]?.id ?? 'd1-lesson-plan',
      barColorHex: def.barColorHex,
    };
  });

  const teachingHours = state.workload.reduce(
    (sum, item) => sum + (Number(item.hoursPerWeek) || 0),
    0
  );

  const outcomes: OutcomeHighlight[] = [
    {
      id: 'out-supervision',
      label: 'ผลตรวจแผนฯ',
      value: `${SUPERVISION_EVALUATION.totalScore}/${SUPERVISION_EVALUATION.maxTotalScore}`,
      caption: `ส22107 · ระดับ${SUPERVISION_EVALUATION.qualityLevel}`,
      targetTopicId: 'd1-supervision',
    },
    {
      id: 'out-workload',
      label: 'ภาระงานสอน',
      value: `${teachingHours} ชม.`,
      caption: '17 คาบ + กิจกรรม',
      targetTopicId: 'd2-competency',
    },
    {
      id: 'out-character',
      label: 'คุณลักษณะฯ',
      value: '9 ประการ',
      caption: 'สมรรถนะ 5 ด้าน',
      targetTopicId: 'd2-character',
    },
  ];

  const reportShortcuts: ReportShortcutItem[] = [
    {
      id: 'rep-tsar',
      shortLabel: 'T-SAR',
      subLabel: 'ประเมินตนเอง / PDF',
      kind: 'topic',
      topicId: 'd3-tsar',
    },
    {
      id: 'rep-pa',
      shortLabel: 'PA',
      subLabel: 'ผลการพัฒนางาน',
      kind: 'topic',
      topicId: 'd3-pa',
    },
    {
      id: 'rep-plc',
      shortLabel: 'PLC',
      subLabel: 'รายงานกลุ่มสาระฯ',
      kind: 'topic',
      topicId: 'd3-plc',
    },
    {
      id: 'rep-supervision',
      shortLabel: 'นิเทศการสอน',
      subLabel: 'ผลตรวจ 29/30',
      kind: 'topic',
      topicId: 'd1-supervision',
    },
    {
      id: 'rep-plan-pdf',
      shortLabel: 'แผนฯ ส22107',
      subLabel: 'ไฟล์ PDF 89 หน้า',
      kind: 'pdf',
      pdfUrl: '/assets/aistudio/_22107_472163ee.pdf',
      topicId: 'd1-lesson-plan',
    },
  ];

  return {
    modules,
    totalModules: modules.length,
    completedModules,
    inProgressModules,
    pendingModules,
    totalEvidence,
    completedEvidence,
    overallProgressPercent: evidencePercent,
    paDimensions,
    outcomes,
    reportShortcuts,
  };
}

export function filterModulesByPdca(
  modules: DashboardModuleItem[],
  phase: PdcaPhase
): DashboardModuleItem[] {
  if (phase === 'all') return modules;
  return modules.filter((m) => m.pdca.includes(phase));
}
