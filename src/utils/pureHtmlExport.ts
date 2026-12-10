import { REAL_PDF_DOCUMENTS } from '../data/realCurriculumData';
import { SCHOOL_LOGO_URL } from '../data/seedData';
import { KmDatabaseState } from '../types/km';

export interface PureHtmlExportOptions {
  spreadsheetId?: string;
  appsScriptUrl?: string;
  assetBaseUrl?: string;
  bannerUrlOverride?: string;
  avatarUrlOverride?: string;
  defaultReadOnly?: boolean;
  embedMode?: 'google-sites' | 'apps-script';
}

function resolveAssetUrl(rawUrl: string | undefined, assetBaseUrl: string): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const cleanBase = assetBaseUrl.trim().replace(/\/+$/, '');
  if (cleanBase && trimmed.startsWith('/')) {
    return `${cleanBase}${trimmed}`;
  }
  return trimmed;
}

function safeJsonForHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function generatePureHtmlGoogleSitesPage(
  sourceState: KmDatabaseState,
  options: PureHtmlExportOptions = {}
): string {
  const assetBaseUrl = (options.assetBaseUrl ?? '').trim();
  const spreadsheetId = (options.spreadsheetId ?? sourceState.sync.spreadsheetId ?? '').trim();
  const appsScriptUrl = (options.appsScriptUrl ?? sourceState.sync.appsScriptUrl ?? '').trim();
  const defaultReadOnly = options.defaultReadOnly ?? true;

  const homeBannerUrl =
    (options.bannerUrlOverride ?? '').trim() ||
    resolveAssetUrl('/assets/aistudio/head300_6401f763.png', assetBaseUrl) ||
    resolveAssetUrl(sourceState.headerBannerUrl, assetBaseUrl);

  const dashboardBannerUrl =
    (options.bannerUrlOverride ?? '').trim() ||
    resolveAssetUrl(sourceState.headerBannerUrl, assetBaseUrl);

  const avatarUrl =
    (options.avatarUrlOverride ?? '').trim() ||
    resolveAssetUrl(sourceState.profile.avatarUrl, assetBaseUrl);

  const schoolLogoUrl = resolveAssetUrl(SCHOOL_LOGO_URL, assetBaseUrl);

  const normalizedTopics = sourceState.topics.map((topic) => ({
    ...topic,
    attachments: topic.attachments.map((att) => ({
      ...att,
      url: resolveAssetUrl(att.url, assetBaseUrl),
      embedUrl: att.embedUrl ? resolveAssetUrl(att.embedUrl, assetBaseUrl) : undefined,
    })),
  }));

  const resolvedPdfDocuments = REAL_PDF_DOCUMENTS.map((doc) => ({
    ...doc,
    url: resolveAssetUrl(doc.url, assetBaseUrl),
  }));

  const cleanSeedState: KmDatabaseState & {
    homeBannerUrl?: string;
    schoolLogoUrl?: string;
    pdfDocuments?: typeof resolvedPdfDocuments;
  } = {
    ...sourceState,
    headerBannerUrl: dashboardBannerUrl,
    homeBannerUrl,
    schoolLogoUrl,
    pdfDocuments: resolvedPdfDocuments,
    scheduleReferenceUrl: resolveAssetUrl(sourceState.scheduleReferenceUrl, assetBaseUrl),
    profile: {
      ...sourceState.profile,
      avatarUrl,
    },
    topics: normalizedTopics,
    sync: {
      ...sourceState.sync,
      spreadsheetId,
      appsScriptUrl,
    },
  };

  const pageTitle = `แผนผังระบบแฟ้มงานครูและ Dashboard ผลงานรายบุคคล · ${sourceState.profile.fullName} · ${sourceState.profile.schoolName}`;
  const seedJson = safeJsonForHtmlScript({
    state: cleanSeedState,
    config: {
      spreadsheetId,
      appsScriptUrl,
      defaultReadOnly,
      embedMode: options.embedMode ?? 'google-sites',
    },
  });

  return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtmlAttr(pageTitle)}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Prompt:wght@500;600;700&display=swap" rel="stylesheet" />
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            display: ['Prompt', 'IBM Plex Sans Thai', 'sans-serif'],
            sans: ['IBM Plex Sans Thai', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace']
          }
        }
      }
    };
  </script>
  <style>
    html, body {
      font-family: 'IBM Plex Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif;
      color: #18181b;
      background: #f5f2f9;
      margin: 0;
      padding: 0;
    }
    h1, h2, h3, h4, .font-display {
      font-family: 'Prompt', 'IBM Plex Sans Thai', sans-serif;
    }
    .tabular-nums {
      font-variant-numeric: tabular-nums;
    }
    @media print {
      .no-print { display: none !important; }
      body { background: #ffffff; }
    }
  </style>
</head>
<body class="min-h-screen bg-[#F5F2F9] text-zinc-900 antialiased selection:bg-[#742B90] selection:text-white">
  <div id="app-shell" class="mx-auto flex min-h-screen max-w-[1480px] flex-col px-2.5 py-2.5 sm:px-4 sm:py-4">
    <header id="top-header" class="mb-3 no-print"></header>

    <div class="flex flex-1 flex-col gap-3 lg:flex-row lg:items-start">
      <aside id="desktop-sidebar" aria-label="ข้อมูลครูและเมนูแฟ้มงาน e-Portfolio" class="hidden w-[272px] shrink-0 lg:block no-print">
        <div id="desktop-sidebar-scroll" class="space-y-3"></div>
      </aside>

      <div id="mobile-drawer" class="fixed inset-0 z-40 hidden lg:hidden" role="dialog" aria-modal="true">
        <div id="mobile-drawer-backdrop" class="fixed inset-0 bg-black/45"></div>
        <aside id="mobile-sidebar-host" class="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto bg-[#F5F2F9] p-3 shadow-2xl"></aside>
      </div>

      <main id="main-viewport" class="min-w-0 flex-1"></main>
    </div>

    <section id="pdca-footer-strip" class="mt-3 no-print"></section>
    <footer id="app-footer" class="mt-2 px-2 py-2 text-xs text-zinc-600 no-print"></footer>
  </div>

  <div id="modal-root"></div>
  <div id="toast-root" role="status" aria-live="polite" class="hidden fixed bottom-5 right-5 z-50 rounded-xl bg-[#2A0F35] px-4 py-3 text-xs font-semibold text-white shadow-xl"></div>

  <script id="km-seed-json" type="application/json">${seedJson}</script>

  <script>
  (function () {
    'use strict';

    var SEED_BUNDLE = JSON.parse(document.getElementById('km-seed-json').textContent || '{}');
    var CONFIG = SEED_BUNDLE.config || {};
    var STORAGE_KEY = 'nssc-km-pure-html-v2-' + (CONFIG.spreadsheetId || 'default');
    var SHEET_NAMES = ['Categories', 'Menus', 'Menu_Content', 'Evidence_Items', 'Schedule', 'Profile_Workload'];
    var DAYS = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];
    var PERIOD_TIMES = {
      0: '07:40–08:35',
      1: '08:35–09:30', 2: '09:30–10:25', 3: '10:25–11:20', 4: '11:20–12:15',
      5: '12:15–13:10', 6: '13:10–14:05', 7: '14:05–15:00', 8: '15:00–15:55'
    };

    var params = new URLSearchParams(window.location.search);
    var SPREADSHEET_ID = (params.get('sheetId') || CONFIG.spreadsheetId || '').trim();
    var APPS_SCRIPT_URL = (params.get('scriptUrl') || CONFIG.appsScriptUrl || '').trim();
    var isAdminUnlocked = false;
    var writePassword = '';
    var activeSection = 'home';
    var activeTopicId = '';
    var editingTopic = false;
    var mobileMenuOpen = false;
    var collapsedGroups = {};
    var activeFlowStep = 0;
    var portfolioFilterStatus = 'all';
    var scheduleFilter = 'all';
    var evidenceSearch = '';
    var evidenceTypeFilter = 'all';
    var lightboxAttachment = null;
    var showUnlockModal = false;
    var unlockError = '';
    var syncStatus = { loading: false, source: 'ข้อมูลเริ่มต้น (Local)', error: '', lastSynced: '' };

    function clone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    function loadInitialState() {
      var base = clone(SEED_BUNDLE.state || {});
      try {
        var cached = localStorage.getItem(STORAGE_KEY);
        if (cached) {
          var parsed = JSON.parse(cached);
          var hasLegacySchedule = parsed && Array.isArray(parsed.schedule) && parsed.schedule.some(function (s) {
            return s.subjectCode === 'ว31103' || s.subjectCode === 'ว32281';
          });
          var isLegacyProfile = parsed && parsed.profile && parsed.profile.subjectGroup === 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี';
          var hasLegacyCats = !parsed || !Array.isArray(parsed.categories) || parsed.categories.some(function (c) {
            return c && (c.id === 'domain1' || c.id === 'domain2' || c.id === 'domain3' || c.id === 'domain4' || c.id === 'workload-12');
          }) || !parsed.categories.some(function (c) { return c && c.id === 'cat-curriculum'; });
          var hasLegacyTopics = parsed && Array.isArray(parsed.topics) && parsed.topics.some(function (t) {
            return t && t.id === 'd4-care';
          });
          if (parsed && Array.isArray(parsed.topics) && parsed.topics.length > 0 && !hasLegacySchedule && !isLegacyProfile) {
            if ((hasLegacyCats || hasLegacyTopics) && Array.isArray(base.categories) && Array.isArray(base.topics)) {
              var oldById = {};
              parsed.topics.forEach(function (t) { oldById[t.id] = t; });
              var baseTopicIds = {};
              var mergedTopics = base.topics.map(function (bt) {
                baseTopicIds[bt.id] = true;
                var prev = oldById[bt.id];
                if (!prev) return bt;
                return Object.assign({}, bt, {
                  evidenceRows: Array.isArray(prev.evidenceRows) ? prev.evidenceRows : bt.evidenceRows,
                  attachments: Array.isArray(prev.attachments) ? prev.attachments : bt.attachments,
                  workspaceLinks: prev.workspaceLinks || bt.workspaceLinks,
                  status: prev.status || bt.status,
                  updatedAt: prev.updatedAt || bt.updatedAt
                });
              });
              parsed.topics.forEach(function (pt) {
                if (!baseTopicIds[pt.id] && pt.id !== 'd4-care') {
                  mergedTopics.push(Object.assign({}, pt, {
                    domainId: 'cat-curriculum',
                    domainTitle: 'หลักสูตร โครงการสอน และแผนการจัดการเรียนรู้',
                    indicatorCountLabel: 'ส22107 · ส23105 · 29/30'
                  }));
                }
              });
              parsed.categories = base.categories;
              parsed.topics = mergedTopics;
            }
            base = Object.assign({}, base, parsed);
          }
        }
      } catch (e) {}
      if (!base.sync) base.sync = {};
      if (!base.sync.driveFolderId && SEED_BUNDLE.state && SEED_BUNDLE.state.sync && SEED_BUNDLE.state.sync.driveFolderId) {
        base.sync.driveFolderId = SEED_BUNDLE.state.sync.driveFolderId;
      }
      if (SEED_BUNDLE.state && Array.isArray(SEED_BUNDLE.state.pdfDocuments)) {
        base.pdfDocuments = SEED_BUNDLE.state.pdfDocuments;
      }
      if (SPREADSHEET_ID) base.sync.spreadsheetId = SPREADSHEET_ID;
      if (APPS_SCRIPT_URL) base.sync.appsScriptUrl = APPS_SCRIPT_URL;
      return base;
    }

    var state = loadInitialState();
    activeTopicId = (state.topics && state.topics[0] && state.topics[0].id) || '';

    function persistLocal() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    }

    function esc(v) {
      return String(v == null ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function safeUrl(raw) {
      var t = String(raw || '').trim();
      if (!t) return '';
      if (t.indexOf('/') === 0) return t;
      if (/^data:(image\\/[a-zA-Z0-9+.-]+|application\\/pdf);base64,/i.test(t)) return t;
      try {
        var u = new URL(t);
        return (u.protocol === 'https:' || u.protocol === 'http:') ? u.toString() : '';
      } catch (e) {
        return '';
      }
    }

    function showToast(msg) {
      var el = document.getElementById('toast-root');
      if (!el) return;
      if (!msg) { el.classList.add('hidden'); return; }
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(window.__kmToastTimer);
      window.__kmToastTimer = setTimeout(function () { el.classList.add('hidden'); }, 3500);
    }

    function schoolCrestSvg(cls) {
      return '<svg viewBox="0 0 64 64" class="' + esc(cls || 'h-10 w-10') + ' shrink-0" role="img" aria-label="ตราโรงเรียนนครสวรรค์">' +
        '<rect width="64" height="64" rx="14" fill="#742B90"/>' +
        '<circle cx="32" cy="32" r="23" fill="none" stroke="#FFFFFF" stroke-width="2.5"/>' +
        '<path d="M32 14 L38 24 L46 24 L40 31 L43 42 L32 36 L21 42 L24 31 L18 24 L26 24 Z" fill="#FFFFFF"/>' +
        '<text x="32" y="53" text-anchor="middle" fill="#FFFFFF" font-size="8" font-weight="700" font-family="sans-serif">นว</text>' +
      '</svg>';
    }

    function svgIcon(name, cls) {
      var c = esc(cls || 'h-4 w-4');
      var paths = {
        home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
        dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
        user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
        calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
        clipboard: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
        folder: '<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
        chevron: '<path d="m6 9 6 6 6-6"/>',
        menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
        x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
        ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
        arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
        file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
        sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
        list: '<line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/>',
        lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        edit: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
        save: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
        sheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/>',
        chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
        award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
        users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
        settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
        check: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
        search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
        target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
        layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'
      };
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' + c + '" aria-hidden="true">' + (paths[name] || paths.file) + '</svg>';
    }

    function getTopicEmoji(topicId, menuTitle) {
      var title = String(menuTitle || '').trim();
      if (topicId === 'syllabus-s22107-s23105' || title.indexOf('โครงการสอน') >= 0) return '📖';
      if (topicId === 'd4-curriculum' || title.indexOf('หลักสูตร') >= 0) return '📘';
      if (topicId === 'd1-lesson-plan' || title.indexOf('แผนการจัดการเรียนรู้') >= 0) return '📚';
      if (topicId === 'd1-media' || title.indexOf('สื่อ') >= 0 || title.indexOf('ใบงาน') >= 0) return '🎓';
      if (topicId === 'd1-supervision' || title.indexOf('นิเทศ') >= 0 || title.indexOf('ผลตรวจ') >= 0) return '👩‍🏫';
      if (topicId === 'd1-research' || title.indexOf('วิจัย') >= 0 || title.indexOf('CAR') >= 0) return '🔬';
      if (topicId === 'd2-competency' || title.indexOf('กิจกรรม') >= 0 || title.indexOf('สมรรถนะ') >= 0) return '🌱';
      if (topicId === 'd2-character' || title.indexOf('คุณลักษณะ') >= 0) return '⭐';
      if (topicId === 'd2-student-works' || title.indexOf('ชิ้นงาน') >= 0 || title.indexOf('ภาระงาน') >= 0) return '🏆';
      if (topicId === 'd3-plc' || title.indexOf('PLC') === 0) return '🧩';
      if (topicId === 'd3-pa' || title.indexOf('PA') === 0) return '📋';
      if (topicId === 'd3-tsar' || title.indexOf('คลังเอกสาร') >= 0 || title.indexOf('T-SAR') >= 0) return '📊';
      return '📁';
    }

    function computeMetrics() {
      var topics = state.topics || [];
      var totalMenus = topics.length;
      var completedMenus = topics.filter(function (t) { return t.status === 'ครบถ้วน'; }).length;
      var inProgressMenus = topics.filter(function (t) { return t.status === 'กำลังดำเนินการ'; }).length;
      var pendingMenus = topics.filter(function (t) { return t.status === 'รอตรวจสอบ'; }).length;
      var totalEvidenceRows = topics.reduce(function (s, t) { return s + (t.evidenceRows || []).length; }, 0);
      var totalAttachments = topics.reduce(function (s, t) { return s + (t.attachments || []).length; }, 0);
      var totalTeachingHours = (state.workload || []).reduce(function (s, w) { return s + (Number(w.hoursPerWeek) || 0); }, 0);
      var completionPercent = totalMenus === 0 ? 0 : Math.round((completedMenus / totalMenus) * 100);

      function scoreGroup(ids) {
        var groupTopics = topics.filter(function (t) { return ids.indexOf(t.id) >= 0; });
        if (groupTopics.length === 0) return 0;
        var sum = groupTopics.reduce(function (acc, t) {
          if (t.status === 'ครบถ้วน') return acc + 100;
          if (t.status === 'กำลังดำเนินการ') return acc + 75;
          return acc + 25;
        }, 0);
        return Math.round(sum / groupTopics.length);
      }

      var paDomains = [
        {
          label: '1. หลักสูตร & แผนการสอน (ส22107/ส23105)',
          percent: scoreGroup(['syllabus-s22107-s23105', 'd1-lesson-plan', 'd1-supervision', 'd4-curriculum']),
          color: 'from-[#0284C7] to-[#38BDF8]',
          firstTopicId: 'syllabus-s22107-s23105'
        },
        {
          label: '2. ชิ้นงาน สื่อ ใบงาน & พัฒนาผู้เรียน',
          percent: scoreGroup(['d2-student-works', 'd1-media', 'd2-character', 'd2-competency']),
          color: 'from-[#742B90] to-[#A855F7]',
          firstTopicId: 'd2-student-works'
        },
        {
          label: '3. PLC · วิจัย CAR · PA · คลังเอกสาร PDF',
          percent: scoreGroup(['d3-plc', 'd1-research', 'd3-pa', 'd3-tsar']),
          color: 'from-[#DB2777] to-[#F472B6]',
          firstTopicId: 'd3-plc'
        }
      ];

      function findMetric(topicId, fallbackVal) {
        var found = topics.find(function (t) { return t.id === topicId; });
        if (found && found.studentMetrics && found.studentMetrics.length > 0) {
          return found.studentMetrics[0].value;
        }
        return fallbackVal;
      }

      var outcomeCards = [
        {
          title: 'ผลตรวจแผนฯ ส22107',
          value: findMetric('d1-supervision', '29 / 30'),
          sub: 'ดีมาก (เฉลี่ย 2.90)',
          topicId: 'd1-supervision',
          tone: 'border-sky-200 bg-sky-50/75 text-sky-900',
          valColor: 'text-sky-700',
          emoji: '👩‍🏫'
        },
        {
          title: 'แผนฯ ส22107',
          value: findMetric('d1-lesson-plan', '8 หน่วย'),
          sub: 'ครบ 20 สัปดาห์',
          topicId: 'd1-lesson-plan',
          tone: 'border-amber-200 bg-amber-50/75 text-amber-900',
          valColor: 'text-amber-700',
          emoji: '📚'
        },
        {
          title: 'ภาระงาน 2 วิชา',
          value: findMetric('d2-student-works', '7 ชิ้นงาน'),
          sub: 'ส22107 (4) · ส23105 (3)',
          topicId: 'd2-student-works',
          tone: 'border-emerald-200 bg-emerald-50/75 text-emerald-900',
          valColor: 'text-emerald-700',
          emoji: '🏆'
        }
      ];

      return {
        totalMenus: totalMenus,
        completedMenus: completedMenus,
        inProgressMenus: inProgressMenus,
        pendingMenus: pendingMenus,
        totalEvidenceRows: totalEvidenceRows,
        totalAttachments: totalAttachments,
        totalTeachingHours: totalTeachingHours,
        completionPercent: completionPercent,
        paDomains: paDomains,
        outcomeCards: outcomeCards
      };
    }

    function normalizeStatus(raw, fallback) {
      return (raw === 'ครบถ้วน' || raw === 'กำลังดำเนินการ' || raw === 'รอตรวจสอบ') ? raw : fallback;
    }

    function applyRelationalTables(tables, sourceLabel) {
      if (!tables || typeof tables !== 'object') return false;
      var changed = false;

      if (Array.isArray(tables.Categories) && tables.Categories.length >= 2) {
        var nextCats = [];
        for (var i = 1; i < tables.Categories.length; i++) {
          var cr = tables.Categories[i];
          if (!cr || !String(cr[0] || '').trim()) continue;
          nextCats.push({
            id: String(cr[0]).trim(),
            title: String(cr[1] || cr[0]).trim(),
            indicatorsLabel: String(cr[2] || 'ตัวชี้วัด').trim(),
            sortOrder: Number(cr[3]) || i
          });
        }
        if (nextCats.length > 0) {
          state.categories = nextCats.sort(function (a, b) { return a.sortOrder - b.sortOrder; });
          changed = true;
        }
      }

      var catMap = {};
      (state.categories || []).forEach(function (c) { catMap[c.id] = c; });

      var contentByMenu = {};
      if (Array.isArray(tables.Menu_Content) && tables.Menu_Content.length >= 2) {
        for (var ci = 1; ci < tables.Menu_Content.length; ci++) {
          var mcr = tables.Menu_Content[ci];
          if (mcr && String(mcr[0] || '').trim()) {
            contentByMenu[String(mcr[0]).trim()] = mcr;
          }
        }
      }

      var evByMenu = {};
      var hasEvSheet = Array.isArray(tables.Evidence_Items) && tables.Evidence_Items.length >= 2;
      if (hasEvSheet) {
        for (var ei = 1; ei < tables.Evidence_Items.length; ei++) {
          var er = tables.Evidence_Items[ei];
          if (!er || !String(er[1] || '').trim()) continue;
          var mid = String(er[1]).trim();
          if (!evByMenu[mid]) evByMenu[mid] = [];
          evByMenu[mid].push({
            id: String(er[0] || ('ev-' + ei)).trim(),
            title: String(er[3] || ''),
            fileType: String(er[4] || 'เอกสาร'),
            recordedDate: String(er[5] || ''),
            linkUrl: String(er[6] || ''),
            status: normalizeStatus(String(er[7] || ''), 'ครบถ้วน'),
            note: String(er[8] || '')
          });
        }
      }

      var existingById = {};
      (state.topics || []).forEach(function (t) { existingById[t.id] = t; });

      if (Array.isArray(tables.Menus) && tables.Menus.length >= 2) {
        var nextTopics = [];
        for (var mi = 1; mi < tables.Menus.length; mi++) {
          var mr = tables.Menus[mi];
          if (!mr || !String(mr[0] || '').trim()) continue;
          var id = String(mr[0]).trim();
          var prev = existingById[id] || {};
          var c = contentByMenu[id];
          var domId = String(mr[1] || prev.domainId || (state.categories[0] && state.categories[0].id) || 'cat-curriculum').trim();
          var catMeta = catMap[domId];

          var metrics = prev.studentMetrics || [];
          if (c && c[5]) {
            try {
              var pm = JSON.parse(c[5]);
              if (Array.isArray(pm)) metrics = pm;
            } catch (err) {}
          }

          var objRaw = c ? String(c[3] || '') : '';
          var objectives = objRaw
            ? objRaw.split('|').map(function (s) { return s.trim(); }).filter(Boolean)
            : (prev.objectives || []);

          nextTopics.push({
            id: id,
            domainId: domId,
            domainTitle: (catMeta && catMeta.title) || String(mr[2] || prev.domainTitle || domId).trim(),
            indicatorCountLabel: (catMeta && catMeta.indicatorsLabel) || prev.indicatorCountLabel || 'ตัวชี้วัด',
            indicatorCode: String(mr[3] != null ? mr[3] : (prev.indicatorCode || '')),
            menuTitle: String(mr[4] || (c && c[1]) || prev.menuTitle || id).trim(),
            academicYear: String(mr[5] || prev.academicYear || '2569').trim(),
            fiscalYear: String(mr[6] || prev.fiscalYear || '2569').trim(),
            status: normalizeStatus(String(mr[7] || ''), prev.status || 'กำลังดำเนินการ'),
            description: c ? String(c[2] || prev.description || '') : (prev.description || ''),
            objectives: objectives,
            studentOutcomes: c ? String(c[4] || prev.studentOutcomes || '') : (prev.studentOutcomes || ''),
            studentMetrics: metrics,
            reflection: c ? String(c[6] || prev.reflection || '') : (prev.reflection || ''),
            improvementNotes: c ? String(c[7] || prev.improvementNotes || '') : (prev.improvementNotes || ''),
            nextSteps: c ? String(c[8] || prev.nextSteps || '') : (prev.nextSteps || ''),
            workspaceLinks: {
              driveFolderUrl: c ? String(c[9] || (prev.workspaceLinks && prev.workspaceLinks.driveFolderUrl) || '') : ((prev.workspaceLinks && prev.workspaceLinks.driveFolderUrl) || ''),
              sheetsUrl: c ? String(c[10] || (prev.workspaceLinks && prev.workspaceLinks.sheetsUrl) || '') : ((prev.workspaceLinks && prev.workspaceLinks.sheetsUrl) || ''),
              docsUrl: c ? String(c[11] || (prev.workspaceLinks && prev.workspaceLinks.docsUrl) || '') : ((prev.workspaceLinks && prev.workspaceLinks.docsUrl) || ''),
              slidesUrl: c ? String(c[12] || (prev.workspaceLinks && prev.workspaceLinks.slidesUrl) || '') : ((prev.workspaceLinks && prev.workspaceLinks.slidesUrl) || ''),
              canvaUrl: c ? String(c[13] || (prev.workspaceLinks && prev.workspaceLinks.canvaUrl) || '') : ((prev.workspaceLinks && prev.workspaceLinks.canvaUrl) || '')
            },
            evidenceRows: evByMenu[id] || (hasEvSheet ? [] : (prev.evidenceRows || [])),
            attachments: prev.attachments || [],
            updatedAt: String(mr[9] || (c && c[14]) || prev.updatedAt || '')
          });
        }
        if (nextTopics.length > 0) {
          state.topics = nextTopics;
          if (!nextTopics.some(function (t) { return t.id === activeTopicId; })) {
            activeTopicId = nextTopics[0].id;
          }
          changed = true;
        }
      }

      if (Array.isArray(tables.Schedule) && tables.Schedule.length >= 2) {
        var nextSch = [];
        for (var si = 1; si < tables.Schedule.length; si++) {
          var sr = tables.Schedule[si];
          if (!sr || !sr[1]) continue;
          nextSch.push({
            id: String(sr[0] || ('sc-' + si)).trim(),
            day: DAYS.indexOf(String(sr[1])) >= 0 ? String(sr[1]) : 'จันทร์',
            period: Number(sr[2]) || 1,
            timeRange: String(sr[3] || ''),
            subjectCode: String(sr[4] || ''),
            subjectName: String(sr[5] || ''),
            classroom: String(sr[6] || ''),
            room: String(sr[7] || ''),
            isActivity: String(sr[8]) === 'true'
          });
        }
        if (nextSch.length > 0) {
          state.schedule = nextSch;
          changed = true;
        }
      }

      if (Array.isArray(tables.Profile_Workload) && tables.Profile_Workload.length >= 2) {
        var nextWl = [];
        for (var wi = 1; wi < tables.Profile_Workload.length; wi++) {
          var wr = tables.Profile_Workload[wi];
          if (!wr || !wr[0]) continue;
          if (wr[0] === 'workload') {
            nextWl.push({
              id: String(wr[1] || ('wl-' + wi)).trim(),
              category: String(wr[2] || 'ภาระงาน'),
              taskTitle: String(wr[3] || ''),
              hoursPerWeek: Number(wr[4]) || 0,
              detail: String(wr[5] || '')
            });
          } else if (wr[0] === 'profile') {
            if (wr[1] === 'name' && wr[3]) state.profile.fullName = String(wr[3]);
            if (wr[1] === 'school' && wr[3]) state.profile.schoolName = String(wr[3]);
            if (wr[1] === 'email' && wr[3]) state.profile.email = String(wr[3]);
          }
        }
        if (nextWl.length > 0) {
          state.workload = nextWl;
          changed = true;
        }
      }

      if (changed) {
        syncStatus.source = sourceLabel;
        syncStatus.lastSynced = new Date().toLocaleString('th-TH');
        syncStatus.error = '';
        persistLocal();
      }
      return changed;
    }

    function toRelationalTables() {
      var cats = (state.categories || []).slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });
      return {
        Categories: [['category_id', 'category_title', 'indicators_label', 'sort_order']].concat(
          cats.map(function (c) { return [c.id, c.title, c.indicatorsLabel || '', String(c.sortOrder || 1)]; })
        ),
        Menus: [['menu_id', 'category_id', 'category_title', 'indicator_code', 'menu_title', 'academic_year', 'fiscal_year', 'status', 'sort_order', 'updated_at']].concat(
          (state.topics || []).map(function (t, i) {
            return [t.id, t.domainId, t.domainTitle, t.indicatorCode, t.menuTitle, t.academicYear, t.fiscalYear, t.status, String(i + 1), t.updatedAt || ''];
          })
        ),
        Menu_Content: [['menu_id', 'menu_title', 'description', 'objectives_pipe', 'student_outcomes', 'student_metrics_json', 'reflection', 'improvement_notes', 'next_steps', 'drive_url', 'sheets_url', 'docs_url', 'slides_url', 'canva_url', 'updated_at']].concat(
          (state.topics || []).map(function (t) {
            var wl = t.workspaceLinks || {};
            return [t.id, t.menuTitle, t.description, (t.objectives || []).join(' | '), t.studentOutcomes, JSON.stringify(t.studentMetrics || []), t.reflection, t.improvementNotes || '', t.nextSteps, wl.driveFolderUrl || '', wl.sheetsUrl || '', wl.docsUrl || '', wl.slidesUrl || '', wl.canvaUrl || '', t.updatedAt || ''];
          })
        ),
        Evidence_Items: [['evidence_id', 'menu_id', 'menu_title', 'title', 'file_type', 'recorded_date', 'link_url', 'status', 'note']].concat(
          (state.topics || []).reduce(function (acc, t) {
            (t.evidenceRows || []).forEach(function (ev) {
              acc.push([ev.id, t.id, t.menuTitle, ev.title, ev.fileType, ev.recordedDate, ev.linkUrl, ev.status, ev.note || '']);
            });
            return acc;
          }, [])
        ),
        Schedule: [['slot_id', 'day', 'period', 'time_range', 'subject_code', 'subject_name', 'classroom', 'room', 'is_activity']].concat(
          (state.schedule || []).map(function (s) {
            return [s.id, s.day, String(s.period), s.timeRange, s.subjectCode, s.subjectName, s.classroom, s.room, s.isActivity ? 'true' : 'false'];
          })
        ),
        Profile_Workload: [
          ['record_type', 'record_id', 'key_or_category', 'title', 'hours_per_week', 'detail'],
          ['profile', 'name', 'ชื่อ-สกุล', state.profile.fullName, '', ''],
          ['profile', 'position', 'ตำแหน่ง/วิทยฐานะ', state.profile.position + ' ' + state.profile.academicStanding, '', ''],
          ['profile', 'school', 'โรงเรียน', state.profile.schoolName, '', ''],
          ['profile', 'email', 'อีเมล', state.profile.email, '', '']
        ].concat(
          (state.workload || []).map(function (w) {
            return ['workload', w.id, w.category, w.taskTitle, String(w.hoursPerWeek), w.detail];
          })
        )
      };
    }

    function parseGvizText(txt) {
      var s = txt.indexOf('{');
      var e = txt.lastIndexOf('}');
      if (s < 0 || e <= s) return null;
      var parsed = JSON.parse(txt.slice(s, e + 1));
      if (!parsed || parsed.status === 'error' || !parsed.table) return null;
      var cols = parsed.table.cols || [];
      var rows = parsed.table.rows || [];
      var header = cols.map(function (c) { return String(c.label || c.id || '').trim(); });
      var hasHeader = header.some(function (h) { return h.length > 0 && !/^[A-Z]+$/.test(h); });
      var matrix = rows.map(function (r) {
        return (r.c || []).map(function (cell) {
          if (!cell) return '';
          if (cell.f !== undefined && cell.f !== null) return String(cell.f);
          if (cell.v !== undefined && cell.v !== null) return String(cell.v);
          return '';
        });
      });
      return hasHeader ? [header].concat(matrix) : matrix;
    }

    function jsonpCall(url) {
      return new Promise(function (resolve, reject) {
        var cbName = '__kmJsonpCb_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
        var script = document.createElement('script');
        var timer = setTimeout(function () {
          cleanup();
          reject(new Error('หมดเวลาเชื่อมต่อ Google Apps Script'));
        }, 12000);
        function cleanup() {
          clearTimeout(timer);
          try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
          if (script.parentNode) script.parentNode.removeChild(script);
        }
        window[cbName] = function (data) {
          cleanup();
          resolve(data);
        };
        script.onerror = function () {
          cleanup();
          reject(new Error('ไม่สามารถโหลด JSONP จาก Apps Script ได้'));
        };
        var sep = url.indexOf('?') >= 0 ? '&' : '?';
        script.src = url + sep + 'callback=' + encodeURIComponent(cbName);
        document.head.appendChild(script);
      });
    }

    function pullFromGoogleSheetsLive(silent) {
      if (!SPREADSHEET_ID && !APPS_SCRIPT_URL && !(window.google && window.google.script && window.google.script.run)) {
        return Promise.resolve(false);
      }
      syncStatus.loading = true;
      if (!silent) renderAll();

      if (window.google && window.google.script && window.google.script.run) {
        return new Promise(function (resolve) {
          window.google.script.run
            .withSuccessHandler(function (res) {
              syncStatus.loading = false;
              if (res && res.tables && applyRelationalTables(res.tables, 'Google Sheets (Apps Script)')) {
                if (!silent) showToast('ซิงค์ฐานข้อมูล 6 ชีตจาก Google Sheets แล้ว');
                renderAll();
                resolve(true);
                return;
              }
              renderAll();
              resolve(false);
            })
            .withFailureHandler(function (err) {
              syncStatus.loading = false;
              syncStatus.error = (err && err.message) || 'ไม่สามารถดึงข้อมูลจาก Apps Script ได้';
              renderAll();
              resolve(false);
            })
            .getKmDatabaseFromSheets(SPREADSHEET_ID);
        });
      }

      if (APPS_SCRIPT_URL) {
        var jsonUrl = APPS_SCRIPT_URL + (APPS_SCRIPT_URL.indexOf('?') >= 0 ? '&' : '?') + 'mode=json&spreadsheetId=' + encodeURIComponent(SPREADSHEET_ID);
        return jsonpCall(jsonUrl)
          .then(function (res) {
            syncStatus.loading = false;
            if (res && res.tables && applyRelationalTables(res.tables, 'Google Sheets (Apps Script)')) {
              if (!silent) showToast('ซิงค์ข้อมูล 6 ชีตจาก Google Sheets สำเร็จ');
              renderAll();
              return true;
            }
            return pullViaGviz(silent);
          })
          .catch(function () {
            return pullViaGviz(silent);
          });
      }

      return pullViaGviz(silent);
    }

    function pullViaGviz(silent) {
      if (!SPREADSHEET_ID) {
        syncStatus.loading = false;
        renderAll();
        return Promise.resolve(false);
      }
      var tables = {};
      var loaded = 0;
      return Promise.all(
        SHEET_NAMES.map(function (name) {
          var url = 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(SPREADSHEET_ID) + '/gviz/tq?tqx=out:json&headers=1&sheet=' + encodeURIComponent(name);
          return fetch(url)
            .then(function (r) { return r.ok ? r.text() : ''; })
            .then(function (txt) {
              if (!txt) return;
              var m = parseGvizText(txt);
              if (m && m.length >= 2) {
                tables[name] = m;
                loaded += 1;
              }
            })
            .catch(function () {});
        })
      ).then(function () {
        syncStatus.loading = false;
        if (loaded > 0 && applyRelationalTables(tables, 'Google Sheets (' + loaded + ' ชีต)')) {
          if (!silent) showToast('อัปเดตข้อมูลจาก Google Sheets (' + loaded + ' ชีต) แล้ว');
          renderAll();
          return true;
        }
        renderAll();
        return false;
      });
    }

    function pushToGoogleSheetsLive() {
      var tables = toRelationalTables();
      if (window.google && window.google.script && window.google.script.run) {
        return new Promise(function (resolve, reject) {
          window.google.script.run
            .withSuccessHandler(function (res) {
              if (res && res.ok === false) { reject(new Error(res.error || 'รหัสผ่านไม่ถูกต้อง')); return; }
              syncStatus.lastSynced = new Date().toLocaleString('th-TH');
              syncStatus.source = 'Google Sheets (Apps Script)';
              resolve(res);
            })
            .withFailureHandler(function (err) { reject(new Error((err && err.message) || 'ซิงค์ไม่สำเร็จ')); })
            .saveKmDatabaseToSheets(tables, writePassword, SPREADSHEET_ID);
        });
      }
      if (!APPS_SCRIPT_URL) {
        return Promise.reject(new Error('กรุณาตั้งค่า Google Apps Script Web App URL เพื่อบันทึกข้อมูลขึ้น Google Sheets'));
      }
      return fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'pushDatabase',
          payload: { spreadsheetId: SPREADSHEET_ID, password: writePassword, tables: tables }
        })
      })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || res.ok === false) throw new Error((res && res.error) || 'บันทึกขึ้น Google Sheets ไม่สำเร็จ');
        syncStatus.lastSynced = new Date().toLocaleString('th-TH');
        syncStatus.source = 'Google Sheets (Apps Script)';
        return res;
      });
    }

    function renderHeader() {
      var host = document.getElementById('top-header');
      if (!host) return;
      var logoUrl = safeUrl(state.schoolLogoUrl);
      var logoHtml = logoUrl
        ? '<img src="' + esc(logoUrl) + '" alt="ตรา' + esc(state.profile.schoolName) + '" referrerpolicy="no-referrer" onerror="this.style.display=\\'none\\';if(this.nextElementSibling)this.nextElementSibling.style.display=\\'block\\';" class="h-11 w-11 shrink-0 rounded-xl bg-white p-1 object-contain ring-1 ring-[#D5B9E1]" /><span style="display:none">' + schoolCrestSvg('h-11 w-11') + '</span>'
        : schoolCrestSvg('h-11 w-11');

      host.innerHTML =
        '<div class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-gradient-to-r from-[#FDFBFE] via-[#FAF5FC] to-[#F3E9FA] px-3 py-2.5 shadow-xs sm:px-4 sm:py-3">' +
          '<div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">' +
            '<div class="flex items-center justify-between gap-2.5 lg:justify-start">' +
              '<div class="flex items-center gap-2.5">' +
                '<button type="button" id="mobile-menu-toggle" aria-label="เปิดเมนูนำทาง" class="rounded-xl border border-[#D5B9E1] bg-white p-2 text-[#742B90] hover:bg-[#F4ECF7] lg:hidden shrink-0">' +
                  svgIcon(mobileMenuOpen ? 'x' : 'menu', 'h-5 w-5') +
                '</button>' +
                '<button type="button" data-nav="home" class="flex items-center gap-2.5 text-left">' +
                  logoHtml +
                  '<div class="min-w-0">' +
                    '<div class="font-display text-sm font-bold text-[#2A0F35] sm:text-base">' + esc(state.profile.schoolName) + '</div>' +
                    '<div class="truncate text-[11px] font-medium text-[#742B90]">' + esc(state.profile.affiliation) + '</div>' +
                  '</div>' +
                '</button>' +
              '</div>' +
              '<div class="flex items-center gap-1.5 lg:hidden shrink-0">' +
                '<button type="button" id="hdr-sync-btn-mob" title="ซิงค์ Google Sheets" class="inline-flex items-center gap-1 rounded-xl border border-[#D5B9E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#742B90]">' +
                  svgIcon('refresh', 'h-3.5 w-3.5 ' + (syncStatus.loading ? 'animate-spin' : '')) +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div class="flex-1 text-center">' +
              '<div class="inline-block rounded-2xl bg-gradient-to-r from-[#5B2072] via-[#742B90] to-[#9333EA] px-4 py-1.5 text-white shadow-sm sm:px-6">' +
                '<h1 class="font-display text-sm font-bold tracking-tight sm:text-lg">แผนผังระบบแฟ้มงานครูและ Dashboard ผลงานรายบุคคล</h1>' +
              '</div>' +
              '<div class="mt-1.5">' +
                '<span class="inline-block rounded-md border border-[#D5B9E1] bg-white/95 px-3 py-0.5 text-[11px] font-semibold text-[#431853]">Integrated Teacher Portfolio System · ส22107 เศรษฐศาสตร์ 2 · ส23105 ศาสนาฯ 6 · ภาคเรียนที่ 2/2569</span>' +
              '</div>' +
            '</div>' +
            '<div class="hidden lg:flex items-center gap-2 shrink-0">' +
              '<button type="button" id="hdr-sync-btn" title="ซิงค์ข้อมูลล่าสุดจาก Google Sheets" class="inline-flex items-center gap-1.5 rounded-xl border border-[#D5B9E1] bg-white px-3 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#F4ECF7] whitespace-nowrap">' +
                svgIcon('refresh', 'h-3.5 w-3.5 ' + (syncStatus.loading ? 'animate-spin' : '')) +
                '<span>' + (syncStatus.loading ? 'กำลังโหลด...' : 'ซิงค์ Sheets') + '</span>' +
              '</button>' +
              (isAdminUnlocked
                ? '<button type="button" id="hdr-lock-btn" class="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap">โหมดแก้ไข (ล็อก)</button>'
                : '<button type="button" id="hdr-unlock-btn" class="inline-flex items-center gap-1.5 rounded-xl border border-[#D5B9E1] bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-[#742B90] hover:text-[#742B90] whitespace-nowrap">' + svgIcon('lock', 'h-3.5 w-3.5') + '<span>ผู้ดูแล</span></button>') +
            '</div>' +
          '</div>' +
        '</div>';
    }

    function buildSidebarHtml() {
      var p = state.profile || {};
      var av = safeUrl(p.avatarUrl);
      var allTopics = state.topics || [];
      var cats = (state.categories || []).slice().sort(function (a, b) { return (a.sortOrder || 0) - (b.sortOrder || 0); });

      var navLinks = [
        { s: 'home', label: 'หน้าแรก (Dashboard)', icon: 'home', accent: 'text-[#742B90]' },
        { s: 'portfolio-12', label: 'แฟ้มงานทั้งหมด (' + allTopics.length + ')', icon: 'folder', accent: 'text-amber-600' },
        { s: 'home-schedule', label: 'ตารางสอน 2/2569', icon: 'calendar', accent: 'text-purple-700' },
        { s: 'outcomes', label: 'ผลการดำเนินงาน', icon: 'chart', accent: 'text-sky-600' },
        { s: 'reports', label: 'เอกสาร T-SAR / PA / PDF', icon: 'clipboard', accent: 'text-indigo-600' },
        { s: 'plc-supervision', label: 'PLC / ผลตรวจแผนฯ 29/30', icon: 'users', accent: 'text-emerald-600' },
        { s: 'awards', label: 'ชิ้นงาน 7 ชิ้น / ใบงาน', icon: 'award', accent: 'text-amber-500' },
        { s: 'evidence-bank', label: 'คลังหลักฐาน (Evidence)', icon: 'cloud', accent: 'text-cyan-600' },
        { s: 'profile-personal', label: 'ประวัติและข้อมูลครู', icon: 'settings', accent: 'text-zinc-600' }
      ];

      var navHtml = navLinks.map(function (it) {
        var isAct = activeSection === it.s || (it.s === 'profile-personal' && (activeSection === 'profile-career' || activeSection === 'profile-subjects' || activeSection === 'home-workload'));
        return '<button type="button" data-nav="' + esc(it.s) + '" class="flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ' +
          (isAct ? 'border-[#742B90] bg-[#742B90] text-white shadow-xs' : 'border-[#E7D8EF] bg-white text-[#2A0F35] hover:border-[#B98CCA] hover:bg-[#FAF6FB]') + '">' +
          '<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ' + (isAct ? 'bg-white/20 text-[#FDE68A]' : 'bg-[#F4ECF7] ' + it.accent) + '">' + svgIcon(it.icon, 'h-4 w-4') + '</span>' +
          '<span class="min-w-0 flex-1 truncate">' + esc(it.label) + '</span>' +
        '</button>';
      }).join('');

      var catGroupsHtml = cats.map(function (cat) {
        var domTopics = allTopics.filter(function (t) { return t.domainId === cat.id; });
        var isCol = !!collapsedGroups[cat.id];
        var topicsHtml = domTopics.map(function (t) {
          var isAct = activeSection === 'topic-view' && activeTopicId === t.id;
          var em = getTopicEmoji(t.id, t.menuTitle);
          return '<button type="button" data-open-topic="' + esc(t.id) + '" class="flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ' +
            (isAct ? 'border-[#742B90] bg-[#814297] font-bold text-white' : 'border-[#E7D8EF] bg-white text-[#2A0F35] hover:border-[#B98CCA] hover:bg-[#FAF6FB]') + '">' +
            '<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs leading-none ' + (isAct ? 'bg-white/20' : 'bg-[#F4ECF7]') + '">' + esc(em) + '</span>' +
            '<span class="min-w-0 flex-1 truncate text-xs">' + esc(t.menuTitle) + '</span>' +
            '<span class="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ' + (isAct ? 'bg-[#FBBF24] text-[#2A0F35]' : 'bg-[#F4ECF7] text-[#742B90]') + '">' + (t.evidenceRows || []).length + '</span>' +
          '</button>';
        }).join('');
        return '<div class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white shadow-xs">' +
          '<button type="button" data-group-toggle="' + esc(cat.id) + '" class="flex w-full items-center justify-between gap-2 bg-[#814297] px-3 py-2 text-left text-white hover:bg-[#742B90]">' +
            '<div class="min-w-0">' +
              '<div class="truncate text-xs font-bold">' + esc(cat.title) + '</div>' +
              '<div class="truncate text-[10px] text-white/85">' + esc(cat.indicatorsLabel || '') + '</div>' +
            '</div>' +
            '<div class="flex items-center gap-1 shrink-0">' +
              '<span class="rounded-md bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-[#431853] tabular-nums">' + domTopics.length + '</span>' +
              svgIcon('chevron', 'h-4 w-4 text-[#FDE68A]') +
            '</div>' +
          '</button>' +
          '<div class="' + (isCol ? 'hidden' : 'block') + ' space-y-1 bg-[#FAF6FB] p-2">' + topicsHtml + '</div>' +
        '</div>';
      }).join('');

      var driveUrl = state.sync && state.sync.driveFolderId
        ? 'https://drive.google.com/drive/folders/' + encodeURIComponent(state.sync.driveFolderId)
        : 'https://drive.google.com/drive/folders/1JzU4mtcXEM2ZDHTSdqS8wbbej-Ce7Mbs';

      return '' +
        '<div class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-gradient-to-b from-white to-[#FAF6FB] p-3.5 shadow-xs">' +
          '<div class="flex items-center gap-3">' +
            (av
              ? '<img src="' + esc(av) + '" alt="' + esc(p.fullName) + '" referrerpolicy="no-referrer" onerror="this.style.display=\\'none\\';if(this.nextElementSibling)this.nextElementSibling.style.display=\\'flex\\';" class="h-20 w-16 shrink-0 rounded-xl border border-[#D5B9E1] object-cover object-top shadow-xs" /><div style="display:none" class="h-20 w-16 shrink-0 items-center justify-center rounded-xl bg-[#F4ECF7] text-[#742B90]">' + svgIcon('user', 'h-8 w-8') + '</div>'
              : '<div class="flex h-20 w-16 shrink-0 items-center justify-center rounded-xl bg-[#F4ECF7] text-[#742B90]">' + svgIcon('user', 'h-8 w-8') + '</div>') +
            '<div class="min-w-0 flex-1">' +
              '<h2 class="font-display text-sm font-bold leading-snug text-[#2A0F35]">' + esc(p.fullName) + '</h2>' +
              '<p class="mt-0.5 text-[11px] font-medium text-zinc-700">ตำแหน่ง ' + esc(p.position) + '</p>' +
              '<p class="text-[11px] font-semibold text-[#742B90]">' + esc(p.academicStanding) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="mt-3 rounded-xl bg-gradient-to-r from-[#5B2072] to-[#742B90] px-3 py-2 text-center text-white">' +
            '<div class="text-[10px] font-medium text-white/85">ภาคเรียนที่ 2/2569</div>' +
            '<div class="font-display text-xs font-bold text-[#FDE68A]">ส22107 · ส23105 · 17 คาบหลัก</div>' +
          '</div>' +
        '</div>' +

        '<div class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white shadow-xs">' +
          '<div class="bg-gradient-to-r from-[#5B2072] to-[#814297] px-3.5 py-2.5 text-center text-xs font-bold text-white">' +
            'ระบบแฟ้มงาน (e-Portfolio)' +
          '</div>' +
          '<div class="space-y-1.5 bg-[#FAF6FB]/75 p-2.5">' + navHtml + '</div>' +
        '</div>' +

        catGroupsHtml +

        '<div class="rounded-2xl border border-[#5B2072]/30 bg-gradient-to-br from-[#5B2072] to-[#2A0F35] p-3.5 text-white shadow-xs">' +
          '<div class="flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">' + svgIcon('sparkles', 'h-4 w-4') + '<span>ฐานข้อมูล Google Workspace</span></div>' +
          '<div class="mt-2.5 space-y-1.5">' +
            '<a href="' + esc(driveUrl) + '" target="_blank" rel="noopener noreferrer" class="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FBBF24] px-3 py-2 text-xs font-bold text-[#2A0F35] hover:bg-[#F59E0B]">' + svgIcon('folder', 'h-3.5 w-3.5') + '<span>เปิดโฟลเดอร์ Google Drive</span></a>' +
            (SPREADSHEET_ID ? '<a href="https://docs.google.com/spreadsheets/d/' + encodeURIComponent(SPREADSHEET_ID) + '/edit" target="_blank" rel="noopener noreferrer" class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20">' + svgIcon('sheet', 'h-3.5 w-3.5') + '<span>เปิดฐานข้อมูล 6 ชีต</span></a>' : '') +
          '</div>' +
        '</div>';
    }

    function renderFlowBannerHtml() {
      var steps = [
        { num: 1, title: 'วิเคราะห์ (Analyze)', desc: 'โครงสร้างหลักสูตร/โครงการสอน', topics: ['syllabus-s22107-s23105', 'd4-curriculum', 'd1-research'], cardTone: 'border-sky-300 bg-sky-50/70', badgeTone: 'bg-sky-600' },
        { num: 2, title: 'ออกแบบ (Design)', desc: 'แผนฯ ส22107 (8 หน่วย) & ใบงาน', topics: ['d1-lesson-plan', 'd1-media'], cardTone: 'border-pink-300 bg-pink-50/70', badgeTone: 'bg-pink-600' },
        { num: 3, title: 'ดำเนินการ (Implement)', desc: 'ตารางสอน 17 คาบ & พัฒนาผู้เรียน', topics: ['d2-competency', 'd2-character'], cardTone: 'border-amber-300 bg-amber-50/70', badgeTone: 'bg-amber-600' },
        { num: 4, title: 'ประเมินผล (Evaluate)', desc: 'ตรวจแผนฯ 29/30 & ชิ้นงาน 7 ชิ้น', topics: ['d1-supervision', 'd2-student-works'], cardTone: 'border-emerald-300 bg-emerald-50/70', badgeTone: 'bg-emerald-600' },
        { num: 5, title: 'ปรับปรุง/ขยายผล (Improve/Share)', desc: 'PLC ศุกร์ คาบ 5 · PA · คลัง PDF', topics: ['d3-plc', 'd3-pa', 'd3-tsar'], cardTone: 'border-cyan-300 bg-cyan-50/70', badgeTone: 'bg-cyan-600' }
      ];
      return '<section class="rounded-2xl border border-[#D5B9E1] bg-white p-3.5 shadow-xs">' +
        '<div class="mb-3 flex flex-wrap items-center justify-between gap-2">' +
          '<span class="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] px-3.5 py-1 text-xs font-bold text-white">' +
            svgIcon('layers', 'h-3.5 w-3.5 text-[#FDE68A]') +
            '<span>กระบวนการพัฒนางานแบบบูรณาการ (Integrated Flow)</span>' +
          '</span>' +
          (activeFlowStep > 0
            ? '<button type="button" data-flow-step="0" class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-2.5 py-1 text-[11px] font-semibold text-[#742B90] hover:bg-[#F4ECF7]">แสดงครบทุกหัวข้อ</button>'
            : '<span class="text-[11px] font-medium text-zinc-500">คลิกขั้นตอนเพื่อกรองหัวข้องานที่เกี่ยวข้อง</span>') +
        '</div>' +
        '<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">' +
          steps.map(function (st) {
            var isAct = activeFlowStep === st.num;
            return '<button type="button" data-flow-step="' + st.num + '" class="relative flex flex-col items-center rounded-xl border p-2.5 text-center transition ' +
              st.cardTone + (isAct ? ' ring-2 ring-[#742B90] shadow-sm' : ' hover:shadow-xs') + '">' +
              '<span class="flex h-6 w-6 items-center justify-center rounded-md text-xs font-bold text-white tabular-nums ' + st.badgeTone + '">' + st.num + '</span>' +
              '<div class="mt-1.5 text-xs font-bold text-zinc-900 leading-snug">' + esc(st.title) + '</div>' +
              '<div class="mt-0.5 text-[11px] leading-snug text-zinc-600">' + esc(st.desc) + '</div>' +
            '</button>';
          }).join('') +
        '</div>' +
      '</section>';
    }

    function getFlowHighlightedIds() {
      var map = {
        1: ['syllabus-s22107-s23105', 'd4-curriculum', 'd1-research'],
        2: ['d1-lesson-plan', 'd1-media'],
        3: ['d2-competency', 'd2-character'],
        4: ['d1-supervision', 'd2-student-works'],
        5: ['d3-plc', 'd3-pa', 'd3-tsar']
      };
      return map[activeFlowStep] || null;
    }

    function renderHomeView() {
      var m = computeMetrics();
      var allTopics = state.topics || [];
      var flowHighlightIds = getFlowHighlightedIds();

      var inputItems = [
        { label: 'โครงการสอน ส22107 · ส23105', topicId: 'syllabus-s22107-s23105' },
        { label: 'โครงสร้างหลักสูตรแกนกลางฯ 2551', topicId: 'd4-curriculum' },
        { label: 'บริบทและข้อมูลครู คศ.3', nav: 'profile-personal' },
        { label: 'ข้อตกลง PA ว9/2564', topicId: 'd3-pa' },
        { label: 'สื่อ ใบงาน และบทบาทสมมติ', topicId: 'd1-media' }
      ];

      var evAll = [];
      allTopics.forEach(function (t) {
        (t.evidenceRows || []).forEach(function (ev) { evAll.push({ ev: ev, topic: t }); });
      });
      var evTypeCounts = [
        { label: 'แผนฯ ส22107 (8 หน่วย)', filter: 'แผน', topicId: 'd1-lesson-plan' },
        { label: 'สื่อ / ใบงาน 1.1–5.4', filter: 'Slides', topicId: 'd1-media' },
        { label: 'ภาระงาน 7 ชิ้น (ส22107/ส23105)', filter: 'Drive', topicId: 'd2-student-works' },
        { label: 'วิจัยในชั้นเรียน (CAR)', filter: 'Sheets', topicId: 'd1-research' },
        { label: 'กิจกรรม & สมรรถนะ 5 ข้อ', filter: 'รูปภาพ', topicId: 'd2-competency' },
        { label: 'คลังเอกสารต้นฉบับ (3 PDF)', filter: 'PDF', topicId: 'd3-tsar' },
        { label: 'ผลตรวจแผนฯ 29/30 (22 ต.ค. 69)', filter: 'Docs', topicId: 'd1-supervision' }
      ];

      var cardAccentPalettes = [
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
        { border: 'border-violet-300 hover:border-violet-500', bg: 'bg-violet-50/75' }
      ];

      var cards12Html = allTopics.map(function (t, idx) {
        var pal = cardAccentPalettes[idx % cardAccentPalettes.length];
        var em = getTopicEmoji(t.id, t.menuTitle);
        var dimmed = flowHighlightIds && flowHighlightIds.indexOf(t.id) < 0;
        var statusDot = t.status === 'ครบถ้วน' ? 'bg-emerald-500' : (t.status === 'กำลังดำเนินการ' ? 'bg-amber-500' : 'bg-zinc-400');
        return '<button type="button" data-open-topic="' + esc(t.id) + '" class="group relative flex flex-col items-center justify-between rounded-xl border p-2.5 text-center transition ' +
          pal.border + ' ' + pal.bg + (dimmed ? ' opacity-40' : ' shadow-2xs') + '">' +
          '<div class="flex w-full items-center justify-end">' +
            '<span class="h-2 w-2 rounded-full ' + statusDot + '" title="' + esc(t.status) + '"></span>' +
          '</div>' +
          '<div class="my-1 text-xl leading-none" aria-hidden="true">' + esc(em) + '</div>' +
          '<div class="line-clamp-2 text-[11px] font-bold leading-tight text-[#2A0F35] group-hover:text-[#742B90]">' + esc(t.menuTitle) + '</div>' +
          '<div class="mt-1 text-[10px] font-medium text-zinc-600 tabular-nums">' + (t.evidenceRows || []).length + ' หลักฐาน</div>' +
        '</button>';
      }).join('');

      var pdfDocs = state.pdfDocuments || [];
      var pdfQuickHtml = pdfDocs.length === 0 ? '' :
        '<section class="rounded-2xl border border-[#D5B9E1] bg-white p-3.5 shadow-xs">' +
          '<div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">' +
            '<span class="inline-flex items-center gap-1.5 text-xs font-bold text-[#742B90]">' + svgIcon('file', 'h-4 w-4') + '<span>เอกสารต้นฉบับ PDF ประจำภาคเรียนที่ 2/2569 (3 ไฟล์ · 101 หน้า)</span></span>' +
            '<button type="button" data-open-topic="d3-tsar" class="text-[11px] font-bold text-[#742B90] hover:underline">เปิดอ่านทั้งหมด →</button>' +
          '</div>' +
          '<div class="grid gap-2.5 sm:grid-cols-3">' +
            pdfDocs.map(function (pd) {
              var href = safeUrl(pd.url);
              return '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/75 p-3 text-left transition hover:border-[#742B90] hover:bg-white">' +
                '<div class="flex items-center justify-between text-[11px] font-bold text-[#742B90]"><span>' + esc(pd.subjectCode) + '</span><span class="tabular-nums">' + esc(pd.pageCount) + ' หน้า</span></div>' +
                '<div class="mt-1 text-xs font-bold text-[#2A0F35] line-clamp-2">' + esc(pd.title) + '</div>' +
              '</a>';
            }).join('') +
          '</div>' +
        '</section>';

      var ringCirc = 2 * Math.PI * 36;
      var ringDash = (m.completionPercent / 100) * ringCirc;

      var centerColumnHtml =
        '<div class="space-y-3 min-w-0">' +
          renderFlowBannerHtml() +

          '<section class="grid gap-3 xl:grid-cols-12">' +
            '<div class="rounded-2xl border border-sky-200 bg-white p-3 shadow-xs xl:col-span-3">' +
              '<div class="rounded-xl bg-gradient-to-r from-[#0369A1] to-[#0284C7] px-3 py-2 text-xs font-bold text-white flex items-center gap-1.5">' +
                svgIcon('book', 'h-4 w-4 text-[#FDE68A]') +
                '<span>INPUT : ปัจจัยนำเข้า</span>' +
              '</div>' +
              '<div class="mt-2.5 space-y-1.5">' +
                inputItems.map(function (inIt) {
                  var attr = inIt.topicId ? 'data-open-topic="' + esc(inIt.topicId) + '"' : 'data-nav="' + esc(inIt.nav) + '"';
                  return '<button type="button" ' + attr + ' class="flex w-full items-center gap-2 rounded-lg border border-sky-100 bg-sky-50/50 px-2.5 py-2 text-left text-xs font-medium text-zinc-800 hover:border-sky-300 hover:bg-sky-50">' +
                    '<span class="text-emerald-600 shrink-0">' + svgIcon('check', 'h-3.5 w-3.5') + '</span>' +
                    '<span class="truncate">' + esc(inIt.label) + '</span>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-3 shadow-xs xl:col-span-6">' +
              '<div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">' +
                '<span class="inline-flex items-center gap-1.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] px-3.5 py-1 text-xs font-bold text-white">' +
                  svgIcon('folder', 'h-3.5 w-3.5 text-[#FDE68A]') +
                  '<span>แฟ้มงานครู ' + allTopics.length + ' หัวข้อ</span>' +
                '</span>' +
                '<button type="button" data-nav="portfolio-12" class="text-[11px] font-bold text-[#742B90] hover:underline">ดูแบบรายการทั้งหมด →</button>' +
              '</div>' +
              '<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">' + cards12Html + '</div>' +
            '</div>' +

            '<div class="rounded-2xl border border-indigo-200 bg-white p-3 shadow-xs xl:col-span-3">' +
              '<div class="rounded-xl bg-gradient-to-r from-[#4338CA] to-[#6366F1] px-3 py-2 text-xs font-bold text-white flex items-center justify-between gap-1">' +
                '<span class="flex items-center gap-1.5 truncate">' + svgIcon('file', 'h-4 w-4 text-[#FDE68A]') + '<span>EVIDENCE : หลักฐาน</span></span>' +
                '<span class="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] tabular-nums">' + m.totalEvidenceRows + '</span>' +
              '</div>' +
              '<div class="mt-2.5 space-y-1.5">' +
                evTypeCounts.map(function (evc) {
                  return '<button type="button" data-open-topic="' + esc(evc.topicId) + '" class="flex w-full items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50/45 px-2.5 py-1.5 text-left text-xs font-medium text-zinc-800 hover:border-indigo-300 hover:bg-indigo-50">' +
                    '<span class="text-emerald-600 shrink-0">' + svgIcon('check', 'h-3.5 w-3.5') + '</span>' +
                    '<span class="truncate flex-1">' + esc(evc.label) + '</span>' +
                  '</button>';
                }).join('') +
                '<button type="button" data-nav="evidence-bank" class="mt-1 flex w-full items-center justify-center gap-1 rounded-lg bg-[#F4ECF7] px-2.5 py-1.5 text-[11px] font-bold text-[#742B90] hover:bg-[#E7D8EF]">' +
                  svgIcon('search', 'h-3 w-3') +
                  '<span>เปิดคลังหลักฐานทั้งหมด (' + m.totalEvidenceRows + ')</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</section>' +

          pdfQuickHtml +

          '<section class="grid gap-3 md:grid-cols-3">' +
            '<div class="rounded-2xl border border-blue-200 bg-white p-3 shadow-xs">' +
              '<div class="rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#7C3AED] px-3 py-2 text-xs font-bold text-white flex items-center gap-1.5">' +
                svgIcon('file', 'h-4 w-4 text-[#FDE68A]') +
                '<span>OUTPUT : ผลผลิตจริง</span>' +
              '</div>' +
              '<ul class="mt-2.5 space-y-1.5 text-xs text-zinc-800">' +
                '<li><button type="button" data-open-topic="d1-lesson-plan" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>แผนฯ ส22107 ครบ 8 หน่วย (89 หน้า)</span></button></li>' +
                '<li><button type="button" data-open-topic="d1-media" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>ใบงานที่ 1.1–5.4 & เกณฑ์ Rubrics</span></button></li>' +
                '<li><button type="button" data-open-topic="d2-student-works" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>ภาระงาน ส22107 (4) & ส23105 (3)</span></button></li>' +
                '<li><button type="button" data-open-topic="d3-tsar" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>คลังเอกสาร PDF ต้นฉบับ (3 ไฟล์)</span></button></li>' +
              '</ul>' +
            '</div>' +

            '<div class="rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs">' +
              '<div class="rounded-xl bg-gradient-to-r from-[#059669] to-[#10B981] px-3 py-2 text-xs font-bold text-white flex items-center gap-1.5">' +
                svgIcon('target', 'h-4 w-4 text-[#FDE68A]') +
                '<span>OUTCOME : ผลลัพธ์</span>' +
              '</div>' +
              '<ul class="mt-2.5 space-y-1.5 text-xs text-zinc-800">' +
                '<li><button type="button" data-open-topic="d1-supervision" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>ผลตรวจแผนฯ ส22107: 29/30 (ดีมาก)</span></button></li>' +
                '<li><button type="button" data-open-topic="d2-competency" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>พัฒนาสมรรถนะ 5 ข้อในคาบ 2/2569</span></button></li>' +
                '<li><button type="button" data-open-topic="d2-character" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>คุณลักษณะ 9 ข้อ (เกณฑ์ประเมิน 10 คะแนน)</span></button></li>' +
                '<li><button type="button" data-open-topic="d1-research" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-emerald-50"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>เตรียมการวิจัยในชั้นเรียน (CAR 2/2569)</span></button></li>' +
              '</ul>' +
            '</div>' +

            '<div class="rounded-2xl border border-purple-200 bg-white p-3 shadow-xs">' +
              '<div class="rounded-xl bg-gradient-to-r from-[#742B90] to-[#9333EA] px-3 py-2 text-xs font-bold text-white flex items-center gap-1.5">' +
                svgIcon('award', 'h-4 w-4 text-[#FDE68A]') +
                '<span>IMPACT : ความเชื่อมโยง</span>' +
              '</div>' +
              '<ul class="mt-2.5 space-y-1.5 text-xs text-zinc-800">' +
                '<li><button type="button" data-open-topic="syllabus-s22107-s23105" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>วัดผล K:P:A = 60:20:20 ครบ 2 วิชา</span></button></li>' +
                '<li><button type="button" data-open-topic="d4-curriculum" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>เทียบเคียงหลักสูตรฯ 2551 & สู่สากล</span></button></li>' +
                '<li><button type="button" data-open-topic="d3-plc" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>PLC กลุ่มสาระฯ วันศุกร์ คาบ 5</span></button></li>' +
                '<li><button type="button" data-open-topic="d3-pa" class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-[#FAF6FB]"><span class="text-emerald-600">' + svgIcon('check', 'h-3.5 w-3.5') + '</span><span>เชื่อมโยงเกณฑ์ PA ว9/2564 (คศ.3)</span></button></li>' +
              '</ul>' +
            '</div>' +
          '</section>' +

          '<section class="rounded-2xl border border-[#D5B9E1] bg-white p-3.5 shadow-xs">' +
            '<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7D8EF] pb-2.5">' +
              '<div class="flex items-center gap-2 text-xs font-bold text-[#742B90]">' +
                svgIcon('calendar', 'h-4 w-4') +
                '<span>สรุปภาระงานและตารางสอน · ภาคเรียนที่ 2/2569 (' + m.totalTeachingHours + ' ชม./สัปดาห์)</span>' +
              '</div>' +
              '<div class="flex gap-2">' +
                '<button type="button" data-nav="home-schedule" class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-2.5 py-1 text-[11px] font-bold text-[#742B90] hover:bg-[#F4ECF7]">เปิดตารางสอน</button>' +
                '<button type="button" data-nav="home-workload" class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-2.5 py-1 text-[11px] font-bold text-[#742B90] hover:bg-[#F4ECF7]">เปิดภาระงาน</button>' +
              '</div>' +
            '</div>' +
            '<div class="mt-2.5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">' +
              (state.workload || []).map(function (w) {
                return '<button type="button" data-nav="home-workload" class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/75 p-2.5 text-left hover:border-[#814297]">' +
                  '<div class="flex items-center justify-between gap-2">' +
                    '<span class="truncate text-[11px] font-bold text-[#742B90]">' + esc(w.category) + '</span>' +
                    '<span class="shrink-0 rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#2A0F35] tabular-nums">' + esc(w.hoursPerWeek) + ' ชม.</span>' +
                  '</div>' +
                  '<div class="mt-1 line-clamp-2 text-[11px] font-medium text-zinc-700">' + esc(w.taskTitle) + '</div>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</section>' +
        '</div>';

      var rightDashboardHtml =
        '<aside class="w-full space-y-3 xl:w-[320px] shrink-0">' +
          '<div class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white shadow-xs">' +
            '<div class="flex items-center justify-center gap-2 bg-gradient-to-r from-[#1E3A8A] via-[#5B2072] to-[#742B90] px-4 py-2.5 text-white">' +
              svgIcon('dashboard', 'h-4 w-4 text-[#FDE68A]') +
              '<h2 class="font-display text-sm font-bold">Dashboard ผลงานครู</h2>' +
            '</div>' +
            '<div class="p-3.5 space-y-3.5">' +
              '<div class="flex items-center gap-3">' +
                '<div class="relative flex h-24 w-24 shrink-0 items-center justify-center">' +
                  '<svg viewBox="0 0 88 88" class="h-24 w-24 -rotate-90">' +
                    '<circle cx="44" cy="44" r="36" fill="none" stroke="#EDE9FE" stroke-width="10"/>' +
                    '<circle cx="44" cy="44" r="36" fill="none" stroke="#16A34A" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + ringDash.toFixed(1) + ' ' + ringCirc.toFixed(1) + '"/>' +
                  '</svg>' +
                  '<div class="absolute inset-0 flex flex-col items-center justify-center text-center">' +
                    '<span class="text-[9px] font-semibold leading-tight text-zinc-600">ความก้าวหน้า</span>' +
                    '<span class="font-display text-lg font-bold leading-none text-[#16A34A] tabular-nums">' + m.completionPercent + '%</span>' +
                  '</div>' +
                '</div>' +
                '<div class="min-w-0 flex-1 space-y-1.5 text-xs">' +
                  '<button type="button" data-filter-portfolio="ครบถ้วน" class="flex w-full items-center justify-between rounded-lg bg-emerald-50 px-2.5 py-1.5 text-left hover:bg-emerald-100">' +
                    '<span class="font-medium text-emerald-900">ดำเนินการแล้ว</span>' +
                    '<span class="font-bold text-emerald-700 tabular-nums">' + m.completedMenus + ' หมวด</span>' +
                  '</button>' +
                  '<button type="button" data-filter-portfolio="กำลังดำเนินการ" class="flex w-full items-center justify-between rounded-lg bg-amber-50 px-2.5 py-1.5 text-left hover:bg-amber-100">' +
                    '<span class="font-medium text-amber-900">กำลังดำเนินการ</span>' +
                    '<span class="font-bold text-amber-700 tabular-nums">' + m.inProgressMenus + ' หมวด</span>' +
                  '</button>' +
                  '<button type="button" data-filter-portfolio="รอตรวจสอบ" class="flex w-full items-center justify-between rounded-lg bg-zinc-100 px-2.5 py-1.5 text-left hover:bg-zinc-200">' +
                    '<span class="font-medium text-zinc-700">ยังไม่ดำเนินการ</span>' +
                    '<span class="font-bold text-zinc-800 tabular-nums">' + m.pendingMenus + ' หมวด</span>' +
                  '</button>' +
                '</div>' +
              '</div>' +

              '<div class="border-t border-[#E7D8EF] pt-3">' +
                '<div class="mb-2 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] py-1 text-center text-xs font-bold text-white">สรุปข้อมูลจริง (Verified Metrics)</div>' +
                '<div class="grid grid-cols-3 gap-2">' +
                  m.outcomeCards.map(function (oc) {
                    return '<button type="button" data-open-topic="' + esc(oc.topicId) + '" class="rounded-xl border p-2 text-center transition hover:shadow-xs ' + oc.tone + '">' +
                      '<div class="text-base leading-none" aria-hidden="true">' + oc.emoji + '</div>' +
                      '<div class="mt-1 text-[10px] font-bold leading-tight">' + esc(oc.title) + '</div>' +
                      '<div class="mt-0.5 font-display text-xs font-bold tabular-nums ' + oc.valColor + '">' + esc(oc.value) + '</div>' +
                    '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +

              '<div class="border-t border-[#E7D8EF] pt-3">' +
                '<div class="mb-2.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] py-1 text-center text-xs font-bold text-white">ความครบถ้วนตามกลุ่มงาน</div>' +
                '<div class="space-y-2.5">' +
                  m.paDomains.map(function (pa) {
                    return '<button type="button" data-open-topic="' + esc(pa.firstTopicId) + '" class="block w-full text-left group">' +
                      '<div class="flex items-center justify-between text-xs font-semibold text-zinc-800">' +
                        '<span class="truncate group-hover:text-[#742B90]">' + esc(pa.label) + '</span>' +
                        '<span class="font-mono font-bold text-[#742B90] tabular-nums">' + pa.percent + '%</span>' +
                      '</div>' +
                      '<div class="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100">' +
                        '<div class="h-full rounded-full bg-gradient-to-r ' + pa.color + '" style="width:' + pa.percent + '%"></div>' +
                      '</div>' +
                    '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +

              '<div class="border-t border-[#E7D8EF] pt-3">' +
                '<div class="mb-2.5 rounded-md bg-gradient-to-r from-[#5B2072] to-[#814297] py-1 text-center text-xs font-bold text-white">เอกสารสำคัญในภาคเรียน 2/2569</div>' +
                '<div class="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">' +
                  [
                    { id: 'syllabus-s22107-s23105', code: 'PDF', label: 'โครงการสอน 2 วิชา', sub: 'ส22107 · ส23105' },
                    { id: 'd1-lesson-plan', code: '89 น.', label: 'แผนฯ ส22107', sub: 'ครบ 8 หน่วย' },
                    { id: 'd1-supervision', code: '29/30', label: 'ผลตรวจแผนฯ', sub: 'ระดับดีมาก' },
                    { id: 'd3-tsar', code: '3 PDF', label: 'คลังเอกสารต้นฉบับ', sub: 'อ่านฉบับเต็ม' }
                  ].map(function (rep) {
                    return '<button type="button" data-open-topic="' + rep.id + '" class="flex flex-col items-center rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] p-2 text-center transition hover:border-[#742B90] hover:bg-white">' +
                      '<span class="rounded-md bg-[#742B90] px-2 py-0.5 font-mono text-[10px] font-bold text-[#FDE68A]">' + rep.code + '</span>' +
                      '<span class="mt-1.5 text-[11px] font-bold leading-tight text-[#2A0F35]">' + esc(rep.label) + '</span>' +
                      '<span class="text-[10px] text-zinc-500">' + esc(rep.sub) + '</span>' +
                    '</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</aside>';

      return '<div class="flex flex-col gap-3 xl:flex-row xl:items-start">' +
        '<div class="min-w-0 flex-1">' + centerColumnHtml + '</div>' +
        rightDashboardHtml +
      '</div>';
    }

    function renderPortfolio12View() {
      var topics = (state.topics || []).filter(function (t) {
        if (portfolioFilterStatus === 'all') return true;
        return t.status === portfolioFilterStatus;
      });
      return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6">' +
        '<div class="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7D8EF] pb-4">' +
          '<div>' +
            '<div class="text-xs font-bold text-[#742B90]">E-PORTFOLIO · ระบบแฟ้มงานครู คศ.3</div>' +
            '<h2 class="mt-0.5 text-xl font-bold text-[#2A0F35]">หัวข้องานทั้งหมด (' + topics.length + ' รายการ)</h2>' +
          '</div>' +
          '<div class="flex flex-wrap gap-1.5">' +
            ['all', 'ครบถ้วน', 'กำลังดำเนินการ', 'รอตรวจสอบ'].map(function (st) {
              var lbl = st === 'all' ? 'ทั้งหมด' : st;
              return '<button type="button" data-filter-portfolio="' + esc(st) + '" class="rounded-lg px-3 py-1.5 text-xs font-semibold ' +
                (portfolioFilterStatus === st ? 'bg-[#742B90] text-white' : 'border border-[#D5B9E1] bg-[#FAF6FB] text-[#2A0F35] hover:bg-[#F4ECF7]') + '">' + esc(lbl) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        (topics.length === 0
          ? '<div class="py-12 text-center text-sm text-zinc-500">ไม่พบหมวดงานในสถานะที่เลือก</div>'
          : '<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">' + topics.map(function (t) {
              var em = getTopicEmoji(t.id, t.menuTitle);
              var stBadge = t.status === 'ครบถ้วน' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : (t.status === 'กำลังดำเนินการ' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-zinc-100 text-zinc-700 border-zinc-200');
              return '<button type="button" data-open-topic="' + esc(t.id) + '" class="flex flex-col justify-between rounded-xl border border-[#D5B9E1] bg-[#FAF6FB]/60 p-4 text-left transition hover:border-[#742B90] hover:bg-white hover:shadow-xs">' +
                '<div>' +
                  '<div class="flex items-center justify-between gap-2">' +
                    '<span class="text-xl leading-none">' + esc(em) + '</span>' +
                    '<span class="rounded-md border px-2 py-0.5 text-[11px] font-bold ' + stBadge + '">' + esc(t.status) + '</span>' +
                  '</div>' +
                  '<h3 class="mt-2.5 text-sm font-bold text-[#2A0F35]">' + esc(t.menuTitle) + '</h3>' +
                  '<p class="mt-1 line-clamp-2 text-xs text-zinc-600">' + esc(t.description) + '</p>' +
                '</div>' +
                '<div class="mt-3 flex items-center justify-between border-t border-[#E7D8EF] pt-2.5 text-[11px] font-semibold text-[#742B90]">' +
                  '<span class="tabular-nums">' + (t.evidenceRows || []).length + ' หลักฐาน · ' + esc(t.indicatorCode) + '</span>' +
                  '<span>เปิดดู →</span>' +
                '</div>' +
              '</button>';
            }).join('') + '</div>') +
      '</div>';
    }

    function renderOutcomesView() {
      var topics = state.topics || [];
      return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-5 sm:p-6">' +
        '<div class="border-b border-[#E7D8EF] pb-4">' +
          '<div class="text-xs font-bold text-[#742B90]">OUTCOMES & IMPACT</div>' +
          '<h2 class="mt-0.5 text-xl font-bold text-[#2A0F35]">สรุปผลการดำเนินงานและผลลัพธ์ที่เกิดกับผู้เรียน</h2>' +
        '</div>' +
        '<div class="grid gap-3 sm:grid-cols-2">' +
          topics.map(function (t) {
            return '<div class="rounded-xl border border-[#D5B9E1] bg-[#FAF6FB]/50 p-4 space-y-2.5">' +
              '<div class="flex items-center justify-between gap-2">' +
                '<button type="button" data-open-topic="' + esc(t.id) + '" class="flex items-center gap-2 text-left text-sm font-bold text-[#742B90] hover:underline">' +
                  '<span>' + esc(getTopicEmoji(t.id, t.menuTitle)) + '</span>' +
                  '<span>' + esc(t.menuTitle) + '</span>' +
                '</button>' +
                '<span class="text-[11px] font-semibold text-zinc-500">' + esc(t.status) + '</span>' +
              '</div>' +
              '<p class="text-xs leading-relaxed text-zinc-800">' + esc(t.studentOutcomes) + '</p>' +
              ((t.studentMetrics || []).length > 0
                ? '<div class="flex flex-wrap gap-2">' + t.studentMetrics.map(function (sm) {
                    return '<div class="rounded-lg border border-[#D5B9E1] bg-white px-2.5 py-1.5 text-[11px]"><span class="text-zinc-500">' + esc(sm.label) + ': </span><strong class="text-[#742B90] tabular-nums">' + esc(sm.value) + '</strong></div>';
                  }).join('') + '</div>'
                : '') +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    }

    function renderGroupShortcutView(title, subtitle, topicIds) {
      var list = (state.topics || []).filter(function (t) { return topicIds.indexOf(t.id) >= 0; });
      return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6">' +
        '<div class="border-b border-[#E7D8EF] pb-4">' +
          '<div class="text-xs font-bold text-[#742B90]">E-PORTFOLIO WORKSPACE</div>' +
          '<h2 class="mt-0.5 text-xl font-bold text-[#2A0F35]">' + esc(title) + '</h2>' +
          '<p class="mt-1 text-xs text-zinc-600">' + esc(subtitle) + '</p>' +
        '</div>' +
        '<div class="space-y-4">' +
          list.map(function (t) {
            return '<div class="rounded-xl border border-[#D5B9E1] bg-[#FAF6FB]/55 p-4 space-y-3">' +
              '<div class="flex flex-wrap items-center justify-between gap-2">' +
                '<div class="flex items-center gap-2">' +
                  '<span class="text-2xl">' + esc(getTopicEmoji(t.id, t.menuTitle)) + '</span>' +
                  '<div>' +
                    '<h3 class="text-base font-bold text-[#2A0F35]">' + esc(t.menuTitle) + '</h3>' +
                    '<div class="text-[11px] text-zinc-600">' + esc(t.indicatorCode) + ' · สถานะ: ' + esc(t.status) + '</div>' +
                  '</div>' +
                '</div>' +
                '<button type="button" data-open-topic="' + esc(t.id) + '" class="rounded-lg bg-[#742B90] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5B2072]">เปิดหน้ารายละเอียด</button>' +
              '</div>' +
              '<p class="text-xs leading-relaxed text-zinc-700">' + esc(t.description) + '</p>' +
              '<div class="space-y-1.5">' +
                (t.evidenceRows || []).map(function (ev) {
                  var href = safeUrl(ev.linkUrl);
                  return '<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E7D8EF] bg-white px-3 py-2 text-xs">' +
                    '<div><span class="font-semibold text-zinc-900">' + esc(ev.title) + '</span> <span class="text-[11px] text-zinc-500">(' + esc(ev.fileType) + ')</span></div>' +
                    (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline">เปิดไฟล์ ' + svgIcon('ext', 'h-3 w-3') + '</a>' : '') +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    }

    function renderEvidenceBankView() {
      var allRows = [];
      (state.topics || []).forEach(function (t) {
        (t.evidenceRows || []).forEach(function (ev) {
          allRows.push({ topic: t, ev: ev });
        });
      });

      var fileTypes = ['all'];
      allRows.forEach(function (r) {
        if (r.ev.fileType && fileTypes.indexOf(r.ev.fileType) < 0) fileTypes.push(r.ev.fileType);
      });

      var q = evidenceSearch.trim().toLowerCase();
      var filtered = allRows.filter(function (r) {
        var matchType = evidenceTypeFilter === 'all' || r.ev.fileType === evidenceTypeFilter;
        var matchQ = !q ||
          (r.ev.title || '').toLowerCase().indexOf(q) >= 0 ||
          (r.topic.menuTitle || '').toLowerCase().indexOf(q) >= 0 ||
          (r.ev.note || '').toLowerCase().indexOf(q) >= 0;
        return matchType && matchQ;
      });

      return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6">' +
        '<div class="flex flex-col justify-between gap-3 border-b border-[#E7D8EF] pb-4 sm:flex-row sm:items-end">' +
          '<div>' +
            '<div class="text-xs font-bold text-[#742B90]">EVIDENCE BANK · หลักฐานเชิงประจักษ์</div>' +
            '<h2 class="mt-0.5 text-xl font-bold text-[#2A0F35]">คลังหลักฐานและเอกสารอ้างอิง (' + filtered.length + ' / ' + allRows.length + ' รายการ)</h2>' +
          '</div>' +
          '<div class="flex flex-wrap gap-2">' +
            '<input id="ev-search-input" type="search" value="' + esc(evidenceSearch) + '" placeholder="ค้นหาชื่อเอกสาร หรือหมวด..." class="rounded-lg border border-[#D5B9E1] bg-[#FAF6FB] px-3 py-1.5 text-xs text-zinc-900" />' +
            '<select id="ev-type-select" class="rounded-lg border border-[#D5B9E1] bg-white px-2.5 py-1.5 text-xs text-zinc-900">' +
              fileTypes.map(function (ft) {
                return '<option value="' + esc(ft) + '" ' + (evidenceTypeFilter === ft ? 'selected' : '') + '>' + esc(ft === 'all' ? 'ทุกประเภทไฟล์' : ft) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        (filtered.length === 0
          ? '<div class="py-10 text-center text-sm text-zinc-500">ไม่พบหลักฐานที่ตรงกับคำค้นหา</div>'
          : '<div class="overflow-x-auto rounded-xl border border-[#E7D8EF]"><table class="w-full text-left text-xs">' +
              '<thead><tr class="bg-[#742B90] text-white"><th class="px-3.5 py-2.5">ที่</th><th class="px-3.5 py-2.5">รายการหลักฐาน</th><th class="px-3.5 py-2.5">หมวดแฟ้มงาน</th><th class="px-3.5 py-2.5">ประเภท</th><th class="px-3.5 py-2.5">วันที่</th><th class="px-3.5 py-2.5 text-right">เชื่อมโยง</th></tr></thead>' +
              '<tbody class="divide-y divide-[#E7D8EF]">' +
                filtered.map(function (r, idx) {
                  var href = safeUrl(r.ev.linkUrl);
                  return '<tr class="hover:bg-[#FAF6FB]">' +
                    '<td class="px-3.5 py-2.5 font-mono text-zinc-500 tabular-nums">' + (idx + 1) + '</td>' +
                    '<td class="px-3.5 py-2.5"><div class="font-bold text-zinc-900">' + esc(r.ev.title) + '</div>' + (r.ev.note ? '<div class="text-[11px] text-zinc-500">' + esc(r.ev.note) + '</div>' : '') + '</td>' +
                    '<td class="px-3.5 py-2.5"><button type="button" data-open-topic="' + esc(r.topic.id) + '" class="font-semibold text-[#742B90] hover:underline">' + esc(r.topic.menuTitle) + '</button></td>' +
                    '<td class="px-3.5 py-2.5">' + esc(r.ev.fileType) + '</td>' +
                    '<td class="px-3.5 py-2.5 font-mono tabular-nums">' + esc(r.ev.recordedDate) + '</td>' +
                    '<td class="px-3.5 py-2.5 text-right">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-semibold text-[#742B90] hover:underline">เปิด ' + svgIcon('ext', 'h-3 w-3') + '</a>' : '—') + '</td>' +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>') +
      '</div>';
    }

    function renderProfileSubNav() {
      var items = [
        { s: 'profile-personal', l: 'ประวัติส่วนตัว' },
        { s: 'profile-career', l: 'ประวัติการทำงาน' },
        { s: 'profile-subjects', l: 'รายวิชาที่สอน' },
        { s: 'home-schedule', l: 'ตารางสอน' },
        { s: 'home-workload', l: 'ภาระงาน' }
      ];
      if (!items.some(function (i) { return i.s === activeSection; })) return '';
      return '<div class="mb-3 rounded-2xl border border-[#D5B9E1] bg-white p-3 flex flex-wrap items-center justify-between gap-2 shadow-xs">' +
        '<span class="px-2 text-xs font-bold text-[#742B90]">ข้อมูลส่วนตัวและภาระงานครู</span>' +
        '<div class="flex flex-wrap gap-1.5">' + items.map(function (i) {
          return '<button type="button" data-nav="' + i.s + '" class="rounded-lg px-3 py-1.5 text-xs font-semibold ' + (activeSection === i.s ? 'bg-[#742B90] text-white' : 'border border-[#E7D8EF] bg-[#FAF6FB] text-[#2A0F35] hover:border-[#742B90]') + '">' + i.l + '</button>';
        }).join('') + '</div>' +
      '</div>';
    }

    function renderProfileView() {
      var p = state.profile || {};
      if (activeSection === 'profile-personal') {
        var av = safeUrl(p.avatarUrl);
        return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-5 sm:p-6">' +
          '<div class="border-b border-[#E7D8EF] pb-4"><div class="text-xs font-semibold text-[#742B90]">PROFILE · ประวัติส่วนตัว</div><h2 class="mt-1 text-2xl font-bold">' + esc(p.fullName) + '</h2><p class="text-sm text-zinc-600">' + esc(p.academicStanding) + ' · ' + esc(p.schoolName) + '</p></div>' +
          '<div class="grid gap-6 lg:grid-cols-3">' +
            '<div class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/75 p-5 text-center">' +
              (av ? '<img src="' + esc(av) + '" alt="' + esc(p.fullName) + '" referrerpolicy="no-referrer" onerror="this.style.display=\\'none\\';if(this.nextElementSibling)this.nextElementSibling.style.display=\\'flex\\';" class="mx-auto h-44 w-44 rounded-xl border border-[#D5B9E1] object-cover object-top" /><div style="display:none" class="mx-auto h-32 w-32 items-center justify-center rounded-xl bg-[#F4ECF7] text-[#742B90]">' + svgIcon('user', 'h-12 w-12') + '</div>' : '<div class="mx-auto flex h-32 w-32 items-center justify-center rounded-xl bg-[#F4ECF7] text-[#742B90]">' + svgIcon('user', 'h-12 w-12') + '</div>') +
              '<h3 class="mt-4 text-lg font-bold">' + esc(p.fullName) + '</h3>' +
              '<p class="text-sm font-medium text-[#742B90]">' + esc(p.academicStanding) + '</p>' +
              '<p class="mt-1 text-xs text-zinc-600">' + esc(p.subjectGroup) + '</p>' +
              '<div class="mt-4 space-y-1 border-t border-[#E7D8EF] pt-3 text-left text-xs text-zinc-700"><div>อีเมล: ' + esc(p.email) + '</div><div>โทร: ' + esc(p.phone) + '</div></div>' +
            '</div>' +
            '<div class="space-y-5 lg:col-span-2">' +
              '<dl class="grid gap-3 text-sm sm:grid-cols-2">' +
                '<div class="rounded-lg bg-[#FAF6FB] p-3"><dt class="text-xs text-zinc-500">สถานศึกษา</dt><dd class="mt-0.5 font-semibold">' + esc(p.schoolName) + '</dd></div>' +
                '<div class="rounded-lg bg-[#FAF6FB] p-3"><dt class="text-xs text-zinc-500">สังกัด</dt><dd class="mt-0.5 font-semibold">' + esc(p.affiliation) + '</dd></div>' +
                '<div class="rounded-lg bg-[#FAF6FB] p-3"><dt class="text-xs text-zinc-500">ตำแหน่ง</dt><dd class="mt-0.5 font-semibold">' + esc(p.position) + ' · ' + esc(p.academicStanding) + '</dd></div>' +
                '<div class="rounded-lg bg-[#FAF6FB] p-3"><dt class="text-xs text-zinc-500">กลุ่มสาระฯ</dt><dd class="mt-0.5 font-semibold">' + esc(p.subjectGroup) + '</dd></div>' +
              '</dl>' +
              '<div><h4 class="text-sm font-bold text-[#742B90]">ประวัติการศึกษา</h4><ul class="mt-2 list-disc space-y-1 pl-5 text-sm">' + (p.education || []).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>' +
              '<div class="rounded-xl border border-[#D5B9E1] bg-[#FAF6FB] p-4"><div class="text-xs font-semibold text-[#742B90]">อุดมการณ์ในการสอน</div><p class="mt-1 text-sm font-medium">“' + esc(p.motto) + '”</p></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }
      if (activeSection === 'profile-career') {
        return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6"><h2 class="text-xl font-bold border-b border-[#E7D8EF] pb-3">ประวัติการทำงาน</h2><div class="space-y-3">' +
          (p.careerHistory || []).map(function (c) {
            return '<div class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB]/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"><div><div class="text-xs font-bold text-[#742B90]">' + esc(c.period) + '</div><div class="font-bold text-zinc-900">' + esc(c.position) + '</div><div class="text-xs text-zinc-600">' + esc(c.department) + ' · ' + esc(c.school) + '</div></div></div>';
          }).join('') + '</div></div>';
      }
      if (activeSection === 'profile-subjects') {
        return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6"><h2 class="text-xl font-bold border-b border-[#E7D8EF] pb-3">รายวิชาที่สอน</h2><div class="overflow-x-auto rounded-xl border border-[#E7D8EF]"><table class="w-full text-left text-sm"><thead><tr class="bg-[#742B90] text-xs text-white"><th class="px-4 py-3">รหัสวิชา</th><th class="px-4 py-3">ชื่อรายวิชา</th><th class="px-4 py-3">ระดับชั้น</th><th class="px-4 py-3 text-right">ชม./สัปดาห์</th><th class="px-4 py-3">ภาคเรียน</th></tr></thead><tbody class="divide-y divide-[#E7D8EF]">' +
          (p.taughtSubjects || []).map(function (s) {
            return '<tr><td class="px-4 py-3 font-mono font-bold text-[#742B90]">' + esc(s.code) + '</td><td class="px-4 py-3 font-medium">' + esc(s.name) + '</td><td class="px-4 py-3">' + esc(s.gradeLevel) + '</td><td class="px-4 py-3 text-right tabular-nums">' + esc(s.hoursPerWeek) + '</td><td class="px-4 py-3 text-xs text-zinc-600">' + esc(s.semester) + '</td></tr>';
          }).join('') + '</tbody></table></div></div>';
      }
      if (activeSection === 'home-schedule') {
        var periodNums = [0, 1, 2, 3, 4, 5, 6, 7, 8];
        var refUrl = safeUrl(state.scheduleReferenceUrl);
        var refCard = refUrl
          ? '<div class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] p-4"><div class="mb-2 text-xs font-semibold text-zinc-900">ภาพตารางสอนต้นฉบับ (ภาคเรียนที่ 2 ปีการศึกษา 2569)</div><img src="' + esc(refUrl) + '" alt="ตารางสอน ภาคเรียนที่ 2 ปีการศึกษา 2569" referrerpolicy="no-referrer" onerror="this.parentElement.style.display=\\'none\\'" class="max-h-[420px] w-full rounded-lg border border-[#E7D8EF] object-contain bg-white" /></div>'
          : '';
        function matchPureSch(sl) {
          if (scheduleFilter === 'all') return true;
          if (scheduleFilter === 'ส22107') return String(sl.subjectCode || '').indexOf('ส22107') >= 0;
          if (scheduleFilter === 'ส23105') return String(sl.subjectCode || '').indexOf('ส23105') >= 0;
          return String(sl.subjectCode || '').indexOf('ส22107') < 0 && String(sl.subjectCode || '').indexOf('ส23105') < 0;
        }
        var filterButtonsHtml = '<div class="flex flex-wrap items-center gap-1.5 text-xs">' +
          [
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'ส22107', label: 'ส22107 ม.2 (12)' },
            { id: 'ส23105', label: 'ส23105 ม.3 (5)' },
            { id: 'other', label: 'ส20232 / กิจกรรม (5)' }
          ].map(function (fb) {
            return '<button type="button" data-pure-sch-filter="' + fb.id + '" class="rounded-lg border px-2.5 py-1 font-semibold ' +
              (scheduleFilter === fb.id ? 'border-[#742B90] bg-[#742B90] text-white' : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#431853]') + '">' + esc(fb.label) + '</button>';
          }).join('') + '</div>';
        var rows = DAYS.map(function (day) {
          var cells = periodNums.map(function (per) {
            var sl = (state.schedule || []).find(function (s) { return s.day === day && Number(s.period) === per; });
            if (!sl) return '<td class="border border-[#E7D8EF] p-2 text-center text-xs text-zinc-400">—</td>';
            var isHit = matchPureSch(sl);
            var cellTone = scheduleFilter !== 'all'
              ? (isHit ? 'bg-[#F4ECF7] ring-1 ring-inset ring-[#742B90]' : 'bg-zinc-50 opacity-35')
              : (sl.isActivity ? 'bg-[#F4ECF7]/75' : 'bg-white');
            return '<td class="border border-[#E7D8EF] p-2 align-top ' + cellTone + '"><div class="text-xs font-bold text-[#742B90]">' + esc(sl.subjectCode) + '</div><div class="text-[11px] font-medium text-zinc-900">' + esc(sl.subjectName) + '</div><div class="text-[10px] text-zinc-500">' + esc(sl.classroom) + (sl.room ? ' · ' + esc(sl.room) : '') + '</div></td>';
          }).join('');
          return '<tr><th class="border border-[#E7D8EF] bg-[#FAF6FB] px-3 py-2 text-left text-xs font-bold text-[#742B90] whitespace-nowrap">' + esc(day) + '</th>' + cells + '</tr>';
        }).join('');
        return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6"><div class="flex flex-wrap items-end justify-between gap-2 border-b border-[#E7D8EF] pb-3"><div><div class="text-xs font-semibold text-[#742B90]">' + esc(p.subjectGroup) + ' · จำนวนคาบสอน 17 คาบ</div><h2 class="mt-1 text-xl font-bold">ตารางสอนภาคเรียนที่ 2 ปีการศึกษา 2569</h2></div>' + filterButtonsHtml + '</div>' + refCard + '<div class="overflow-x-auto rounded-xl border border-[#E7D8EF]"><table class="w-full min-w-[980px] border-collapse text-xs"><thead><tr class="bg-[#742B90] text-white"><th class="border border-[#5B2072] px-3 py-2.5 text-left whitespace-nowrap">วัน / คาบ</th>' + periodNums.map(function (per) { return '<th class="border border-[#5B2072] px-2 py-2.5 text-center whitespace-nowrap">' + per + '<div class="font-normal text-[10px] text-white/80">' + PERIOD_TIMES[per] + '</div></th>'; }).join('') + '</tr></thead><tbody>' + rows + '</tbody></table></div><p class="text-xs text-zinc-600">หมายเหตุ: ตารางเรียน ทดลองใช้งาน ระหว่างวันที่ 26 - 30 ตุลาคม 2569 (ปรับปรุงแก้ไข ณ วันที่ 24 ต.ค. 69)</p></div>';
      }
      var totalH = (state.workload || []).reduce(function (s, w) { return s + (Number(w.hoursPerWeek) || 0); }, 0);
      return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-4 shadow-xs space-y-4 sm:p-6"><div class="flex items-center justify-between border-b border-[#E7D8EF] pb-3"><h2 class="text-xl font-bold">ภาระงานครู คศ.3</h2><span class="rounded-lg bg-[#F4ECF7] px-3 py-1.5 text-xs font-bold text-[#742B90] tabular-nums">รวม ' + totalH + ' ชม./สัปดาห์</span></div><div class="overflow-x-auto rounded-xl border border-[#E7D8EF]"><table class="w-full text-left text-sm"><thead><tr class="bg-[#742B90] text-xs text-white"><th class="px-4 py-3">หมวดภาระงาน</th><th class="px-4 py-3">รายละเอียดงาน</th><th class="px-4 py-3 text-right">ชม./สัปดาห์</th></tr></thead><tbody class="divide-y divide-[#E7D8EF]">' +
        (state.workload || []).map(function (w) {
          return '<tr><td class="px-4 py-3 font-semibold text-[#742B90]">' + esc(w.category) + '</td><td class="px-4 py-3"><div class="font-bold text-zinc-900">' + esc(w.taskTitle) + '</div><div class="text-xs text-zinc-600">' + esc(w.detail) + '</div></td><td class="px-4 py-3 text-right font-mono font-bold tabular-nums">' + esc(w.hoursPerWeek) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    }

    function renderTopicView() {
      var topic = (state.topics || []).find(function (t) { return t.id === activeTopicId; }) || (state.topics || [])[0];
      if (!topic) return '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-8 text-center text-sm text-zinc-500">ไม่พบข้อมูลหัวข้อ KM</div>';

      if (isAdminUnlocked && editingTopic) {
        return '<form id="pure-topic-edit-form" class="space-y-5 rounded-2xl border border-[#742B90]/35 bg-white p-6 shadow-xs">' +
          '<div class="flex items-center justify-between border-b border-[#E7D8EF] pb-3"><h2 class="text-lg font-bold text-[#742B90]">แก้ไขหัวข้อ: ' + esc(topic.menuTitle) + '</h2><button type="button" id="cancel-topic-edit" class="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold">ยกเลิก</button></div>' +
          '<div class="grid gap-4 sm:grid-cols-2">' +
            '<div><label class="block text-xs font-semibold">ชื่อหัวข้อ / เมนู</label><input id="ed-title" type="text" value="' + esc(topic.menuTitle) + '" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm" required /></div>' +
            '<div><label class="block text-xs font-semibold">สถานะ</label><select id="ed-status" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"><option value="ครบถ้วน" ' + (topic.status === 'ครบถ้วน' ? 'selected' : '') + '>ครบถ้วน</option><option value="กำลังดำเนินการ" ' + (topic.status === 'กำลังดำเนินการ' ? 'selected' : '') + '>กำลังดำเนินการ</option><option value="รอตรวจสอบ" ' + (topic.status === 'รอตรวจสอบ' ? 'selected' : '') + '>รอตรวจสอบ</option></select></div>' +
          '</div>' +
          '<div><label class="block text-xs font-semibold">คำอธิบายหัวข้อ</label><textarea id="ed-desc" rows="3" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm">' + esc(topic.description) + '</textarea></div>' +
          '<div><label class="block text-xs font-semibold">วัตถุประสงค์ (บรรทัดละ 1 ข้อ)</label><textarea id="ed-obj" rows="3" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm">' + esc((topic.objectives || []).join('\\n')) + '</textarea></div>' +
          '<div><label class="block text-xs font-semibold">ผลลัพธ์ที่เกิดกับผู้เรียน</label><textarea id="ed-out" rows="2" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm">' + esc(topic.studentOutcomes) + '</textarea></div>' +
          '<div class="grid gap-4 sm:grid-cols-2"><div><label class="block text-xs font-semibold">การสะท้อนผล</label><textarea id="ed-ref" rows="2" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm">' + esc(topic.reflection) + '</textarea></div><div><label class="block text-xs font-semibold">แนวทางพัฒนาต่อยอด</label><textarea id="ed-next" rows="2" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm">' + esc(topic.nextSteps) + '</textarea></div></div>' +
          '<div class="flex justify-end gap-2"><button type="submit" class="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-5 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]">' + svgIcon('save', 'h-4 w-4') + '<span>บันทึกและส่งขึ้น Google Sheets</span></button></div>' +
        '</form>';
      }

      var evTable = (topic.evidenceRows || []).length === 0
        ? '<div class="p-6 text-center text-xs text-zinc-500">ยังไม่มีรายการหลักฐานในหมวดนี้</div>'
        : '<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead><tr class="border-b border-[#E7D8EF] bg-[#FAF6FB] text-xs font-semibold text-zinc-700"><th class="px-4 py-3 text-center">ที่</th><th class="px-4 py-3">รายการหลักฐาน / เอกสาร</th><th class="px-4 py-3">ประเภท</th><th class="px-4 py-3">วันที่</th><th class="px-4 py-3">สถานะ</th><th class="px-4 py-3 text-right">เชื่อมโยง</th></tr></thead><tbody class="divide-y divide-[#E7D8EF]">' +
          topic.evidenceRows.map(function (ev, idx) {
            var href = safeUrl(ev.linkUrl);
            return '<tr class="hover:bg-[#FAF6FB]/75"><td class="px-4 py-3 text-center font-mono text-xs text-zinc-500 tabular-nums">' + (idx + 1) + '</td><td class="px-4 py-3"><div class="font-semibold">' + esc(ev.title) + '</div>' + (ev.note ? '<div class="text-xs text-zinc-500">' + esc(ev.note) + '</div>' : '') + '</td><td class="px-4 py-3 text-xs">' + esc(ev.fileType) + '</td><td class="px-4 py-3 font-mono text-xs tabular-nums">' + esc(ev.recordedDate) + '</td><td class="px-4 py-3 text-xs">' + esc(ev.status) + '</td><td class="px-4 py-3 text-right">' + (href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 text-xs font-semibold text-[#742B90] hover:underline">เปิดไฟล์ ' + svgIcon('ext', 'h-3 w-3') + '</a>' : '—') + '</td></tr>';
          }).join('') + '</tbody></table></div>';

      var attsHtml = (topic.attachments || []).length === 0 ? '' : '<section class="rounded-2xl border border-[#D5B9E1] bg-white p-5 space-y-4"><h3 class="text-base font-bold text-[#742B90]">เอกสาร PDF / ภาพกิจกรรมที่เกี่ยวข้องกับ' + esc(topic.menuTitle) + '</h3><div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' +
        topic.attachments.map(function (att) {
          var u = safeUrl(att.url);
          var emb = safeUrl(att.embedUrl || att.url);
          if (att.kind === 'canva' && emb) {
            return '<div class="overflow-hidden rounded-xl border border-[#E7D8EF]"><iframe src="' + esc(emb) + '" class="aspect-[4/3] w-full border-0" loading="lazy" allowfullscreen></iframe><div class="p-3 text-xs font-bold">' + esc(att.name) + '</div></div>';
          }
          if (att.kind === 'image' && u) {
            return '<button type="button" data-lightbox-url="' + esc(u) + '" data-lightbox-name="' + esc(att.name) + '" class="overflow-hidden rounded-xl border border-[#E7D8EF] text-left hover:border-[#742B90]"><img src="' + esc(u) + '" alt="' + esc(att.name) + '" referrerpolicy="no-referrer" onerror="this.style.display=\\'none\\'" class="aspect-[4/3] w-full object-cover bg-zinc-100" /><div class="p-3"><div class="truncate text-xs font-bold">' + esc(att.name) + '</div><div class="truncate text-[11px] text-zinc-500">' + esc(att.caption || '') + '</div></div></button>';
          }
          return '<div class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] p-4 flex flex-col items-center justify-center text-center"><div class="text-xs font-bold">' + esc(att.name) + '</div>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" class="mt-2 text-xs font-semibold text-[#742B90] hover:underline">เปิดไฟล์</a>' : '') + '</div>';
        }).join('') + '</div></section>';

      var topicEmoji = getTopicEmoji(topic.id, topic.menuTitle);
      return '<article class="space-y-4">' +
        '<header class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-gradient-to-r from-[#5B2072] to-[#814297] px-5 py-5 text-white shadow-xs">' +
          '<div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">' +
            '<div class="flex items-start gap-3.5">' +
              '<span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 text-[#FDE68A] ring-1 ring-white/25"><span class="text-2xl leading-none" aria-hidden="true">' + esc(topicEmoji) + '</span></span>' +
              '<div class="min-w-0">' +
                '<div class="text-xs text-white/85">' + esc(topic.domainTitle) + ' · ' + esc(topic.indicatorCode) + '</div>' +
                '<h2 class="mt-0.5 text-2xl font-bold">' + esc(topic.menuTitle) + '</h2>' +
                '<div class="mt-1.5 text-xs text-white/90">ผู้รับผิดชอบ: ' + esc(state.profile.fullName) + ' · ปีการศึกษา ' + esc(topic.academicYear) + ' · สถานะ: ' + esc(topic.status) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center gap-2 shrink-0">' +
              '<button type="button" data-nav="home" class="rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25">← กลับ Dashboard</button>' +
              (isAdminUnlocked ? '<button type="button" id="start-topic-edit" class="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#742B90] hover:bg-zinc-100">' + svgIcon('edit', 'h-3.5 w-3.5') + '<span>แก้ไขข้อมูล</span></button>' : '') +
            '</div>' +
          '</div>' +
        '</header>' +
        '<section class="rounded-2xl border border-[#D5B9E1] bg-white p-5">' +
          '<h3 class="text-base font-bold text-[#742B90]">สาระสำคัญและวัตถุประสงค์</h3>' +
          '<p class="mt-2 text-sm leading-relaxed text-zinc-800">' + esc(topic.description) + '</p>' +
          '<ol class="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-zinc-800">' + (topic.objectives || []).map(function (o) { return '<li>' + esc(o) + '</li>'; }).join('') + '</ol>' +
        '</section>' +
        '<section class="overflow-hidden rounded-2xl border border-[#D5B9E1] bg-white">' +
          '<div class="border-b border-[#E7D8EF] px-5 py-3.5 flex items-center justify-between"><h3 class="text-base font-bold text-[#742B90]">รายการเอกสาร' + esc(topic.menuTitle) + '</h3><span class="text-xs font-semibold text-zinc-500 tabular-nums">' + (topic.evidenceRows || []).length + ' รายการ</span></div>' +
          evTable +
        '</section>' +
        attsHtml +
        '<section class="rounded-2xl border border-[#D5B9E1] bg-white p-5 space-y-4">' +
          '<h3 class="text-base font-bold text-[#742B90]">ผลลัพธ์และข้อมูลจริง</h3>' +
          '<p class="text-sm text-zinc-800">' + esc(topic.studentOutcomes) + '</p>' +
          ((topic.studentMetrics || []).length > 0 ? '<div class="grid gap-3 sm:grid-cols-3">' + topic.studentMetrics.map(function (m) {
            return '<div class="rounded-xl border border-[#E7D8EF] bg-[#FAF6FB] px-4 py-3"><div class="text-xs text-zinc-600">' + esc(m.label) + '</div><div class="mt-1 text-xl font-bold text-[#742B90] tabular-nums">' + esc(m.value) + '</div></div>';
          }).join('') + '</div>' : '') +
          '<div class="grid gap-4 pt-2 sm:grid-cols-2"><div class="rounded-xl bg-emerald-50 p-4 text-xs"><div class="font-bold text-emerald-800">จุดเด่นและความสำเร็จ</div><p class="mt-1 text-zinc-800">' + esc(topic.reflection) + '</p></div><div class="rounded-xl bg-[#FAF6FB] p-4 text-xs"><div class="font-bold text-[#742B90]">แนวทางพัฒนาต่อยอด</div><p class="mt-1 text-zinc-800">' + esc(topic.nextSteps) + '</p></div></div>' +
        '</section>' +
      '</article>';
    }

    function renderPdcaFooterStrip() {
      var host = document.getElementById('pdca-footer-strip');
      if (!host) return;
      var cycles = [
        { letter: 'P', title: 'วางแผน (Plan)', step: 2, badge: 'bg-sky-600', border: 'border-sky-200 bg-sky-50/70' },
        { letter: 'D', title: 'ดำเนินการ (Do)', step: 3, badge: 'bg-rose-600', border: 'border-rose-200 bg-rose-50/70' },
        { letter: 'C', title: 'ติดตาม/ประเมิน (Check)', step: 4, badge: 'bg-emerald-600', border: 'border-emerald-200 bg-emerald-50/70' },
        { letter: 'A', title: 'ปรับปรุง/พัฒนา (Act)', step: 5, badge: 'bg-purple-600', border: 'border-purple-200 bg-purple-50/70' }
      ];
      host.innerHTML =
        '<div class="rounded-2xl border border-[#D5B9E1] bg-white p-3 shadow-xs">' +
          '<div class="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">' +
            '<div class="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B2072] to-[#814297] px-4 py-2 text-white shrink-0">' +
              svgIcon('refresh', 'h-4 w-4 text-[#FDE68A]') +
              '<span class="font-display text-xs font-bold sm:text-sm">วงจรพัฒนาต่อเนื่อง (Integrated PDCA)</span>' +
            '</div>' +
            '<div class="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">' +
              cycles.map(function (cy) {
                var isAct = activeSection === 'home' && activeFlowStep === cy.step;
                return '<button type="button" data-pdca-step="' + cy.step + '" class="flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ' + cy.border + (isAct ? ' ring-2 ring-[#742B90]' : ' hover:shadow-xs') + '">' +
                  '<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ' + cy.badge + '">' + cy.letter + '</span>' +
                  '<span class="text-xs font-bold text-zinc-900 leading-tight">' + esc(cy.title) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>';
    }

    function renderModals() {
      var host = document.getElementById('modal-root');
      if (!host) return;
      if (lightboxAttachment) {
        host.innerHTML = '<div id="lb-overlay" class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"><div class="max-w-3xl w-full overflow-hidden rounded-xl bg-white"><div class="flex items-center justify-between border-b px-4 py-3"><span class="text-sm font-bold">' + esc(lightboxAttachment.name) + '</span><button type="button" id="lb-close" class="rounded p-1 hover:bg-zinc-100">' + svgIcon('x', 'h-5 w-5') + '</button></div><img src="' + esc(lightboxAttachment.url) + '" class="max-h-[75vh] w-full object-contain bg-zinc-950" /></div></div>';
        document.getElementById('lb-close').onclick = function () { lightboxAttachment = null; renderModals(); };
        document.getElementById('lb-overlay').onclick = function (e) { if (e.target.id === 'lb-overlay') { lightboxAttachment = null; renderModals(); } };
        return;
      }
      if (showUnlockModal) {
        host.innerHTML = '<div id="unlock-overlay" class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"><div class="w-full max-w-md rounded-2xl border bg-white p-6 shadow-2xl space-y-4">' +
          '<div class="flex items-center justify-between"><h3 class="text-base font-bold text-[#742B90]">เข้าสู่โหมดผู้ดูแลระบบ (Google Sheets)</h3><button type="button" id="unlock-close">' + svgIcon('x', 'h-4 w-4') + '</button></div>' +
          '<p class="text-xs text-zinc-600">กรอกรหัสผ่าน KM_WRITE_PASSWORD ที่ตั้งไว้ใน Google Apps Script เพื่อแก้ไขข้อมูลและซิงค์ขึ้น Google Sheets</p>' +
          (unlockError ? '<div class="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">' + esc(unlockError) + '</div>' : '') +
          '<form id="unlock-form" class="space-y-3"><input id="unlock-pw-input" type="password" required placeholder="รหัสผ่าน Apps Script" class="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />' +
          '<div class="flex justify-end gap-2"><button type="button" id="unlock-cancel" class="rounded-lg border px-3 py-2 text-xs font-semibold">ยกเลิก</button><button type="submit" class="rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white">ยืนยันปลดล็อก</button></div></form>' +
        '</div></div>';
        document.getElementById('unlock-close').onclick = document.getElementById('unlock-cancel').onclick = function () { showUnlockModal = false; renderModals(); };
        document.getElementById('unlock-form').onsubmit = function (e) {
          e.preventDefault();
          var pw = document.getElementById('unlock-pw-input').value.trim();
          if (!pw) return;
          if (!APPS_SCRIPT_URL && !(window.google && window.google.script)) {
            unlockError = 'หน้านี้ไม่ได้เชื่อมต่อ Apps Script URL สำหรับแก้ไขข้อมูล';
            renderModals();
            return;
          }
          if (APPS_SCRIPT_URL) {
            fetch(APPS_SCRIPT_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'text/plain;charset=utf-8' },
              body: JSON.stringify({ action: 'verifyPassword', payload: { password: pw } })
            }).then(function (r) { return r.json(); }).then(function (res) {
              if (!res || res.ok === false) {
                unlockError = (res && res.error) || 'รหัสผ่านไม่ถูกต้อง';
                renderModals();
                return;
              }
              writePassword = pw;
              isAdminUnlocked = true;
              showUnlockModal = false;
              unlockError = '';
              showToast('ปลดล็อกโหมดแก้ไขข้อมูลแล้ว');
              renderAll();
            }).catch(function () {
              unlockError = 'ไม่สามารถตรวจสอบรหัสผ่านกับ Google Apps Script ได้';
              renderModals();
            });
          } else {
            writePassword = pw;
            isAdminUnlocked = true;
            showUnlockModal = false;
            renderAll();
          }
        };
        return;
      }
      host.innerHTML = '';
    }

    function renderAll() {
      renderHeader();
      var sbHtml = buildSidebarHtml();
      var deskSb = document.getElementById('desktop-sidebar-scroll');
      if (deskSb) deskSb.innerHTML = sbHtml;
      var mobDrawer = document.getElementById('mobile-drawer');
      var mobHost = document.getElementById('mobile-sidebar-host');
      if (mobDrawer && mobHost) {
        if (mobileMenuOpen) {
          mobDrawer.classList.remove('hidden'); mobDrawer.classList.add('flex');
          mobHost.innerHTML = sbHtml;
        } else {
          mobDrawer.classList.add('hidden'); mobDrawer.classList.remove('flex');
          mobHost.innerHTML = '';
        }
      }

      var main = document.getElementById('main-viewport');
      if (main) {
        var content = '';
        if (activeSection === 'home') content = renderHomeView();
        else if (activeSection === 'portfolio-12') content = renderPortfolio12View();
        else if (activeSection === 'outcomes') content = renderOutcomesView();
        else if (activeSection === 'reports') content = renderGroupShortcutView('รายงานสำคัญ (T-SAR / PA / หลักสูตร)', 'รายงานประเมินตนเอง รายงาน PA และรายงานผลการใช้หลักสูตรสถานศึกษา', ['d3-tsar', 'd3-pa', 'd4-curriculum']);
        else if (activeSection === 'plc-supervision') content = renderGroupShortcutView('PLC และการนิเทศการสอน (Open Class)', 'ชุมชนแห่งการเรียนรู้ทางวิชาชีพและการนิเทศชั้นเรียนอย่างกัลยาณมิตร', ['d3-plc', 'd1-supervision']);
        else if (activeSection === 'awards') content = renderGroupShortcutView('ผลงานนักเรียนและนวัตกรรม', 'โครงงาน ชิ้นงานสร้างสรรค์ รางวัล และสื่อการเรียนรู้ดิจิทัล', ['d2-student-works', 'd1-media', 'd1-research']);
        else if (activeSection === 'evidence-bank') content = renderEvidenceBankView();
        else if (activeSection === 'topic-view') content = renderTopicView();
        else content = renderProfileView();
        main.innerHTML = renderProfileSubNav() + content;
      }

      renderPdcaFooterStrip();

      var foot = document.getElementById('app-footer');
      if (foot) {
        foot.innerHTML = '<div class="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">' +
          '<span>Integrated Teacher Portfolio System · ' + esc(state.profile.fullName) + ' · ' + esc(state.profile.schoolName) + '</span>' +
          '<span>แหล่งข้อมูล: ' + esc(syncStatus.source) + (syncStatus.lastSynced ? ' (' + esc(syncStatus.lastSynced) + ')' : '') + '</span>' +
        '</div>';
      }

      bindDynamicEvents();
      renderModals();
    }

    function bindDynamicEvents() {
      document.querySelectorAll('[data-nav]').forEach(function (el) {
        el.onclick = function () {
          activeSection = el.getAttribute('data-nav') || 'home';
          editingTopic = false;
          mobileMenuOpen = false;
          renderAll();
          window.scrollTo(0, 0);
        };
      });
      document.querySelectorAll('[data-open-topic]').forEach(function (el) {
        el.onclick = function () {
          var tid = el.getAttribute('data-open-topic');
          if (tid) {
            activeTopicId = tid;
            activeSection = 'topic-view';
            editingTopic = false;
            mobileMenuOpen = false;
            renderAll();
            window.scrollTo(0, 0);
          }
        };
      });
      document.querySelectorAll('[data-group-toggle]').forEach(function (el) {
        el.onclick = function () {
          var gid = el.getAttribute('data-group-toggle');
          if (gid) { collapsedGroups[gid] = !collapsedGroups[gid]; renderAll(); }
        };
      });
      document.querySelectorAll('[data-flow-step]').forEach(function (el) {
        el.onclick = function () {
          var n = Number(el.getAttribute('data-flow-step')) || 0;
          activeFlowStep = (activeFlowStep === n) ? 0 : n;
          renderAll();
        };
      });
      document.querySelectorAll('[data-pdca-step]').forEach(function (el) {
        el.onclick = function () {
          var n = Number(el.getAttribute('data-pdca-step')) || 0;
          activeSection = 'home';
          activeFlowStep = n;
          renderAll();
          window.scrollTo(0, 0);
        };
      });
      document.querySelectorAll('[data-filter-portfolio]').forEach(function (el) {
        el.onclick = function () {
          portfolioFilterStatus = el.getAttribute('data-filter-portfolio') || 'all';
          activeSection = 'portfolio-12';
          mobileMenuOpen = false;
          renderAll();
          window.scrollTo(0, 0);
        };
      });
      document.querySelectorAll('[data-pure-sch-filter]').forEach(function (el) {
        el.onclick = function () {
          scheduleFilter = el.getAttribute('data-pure-sch-filter') || 'all';
          renderAll();
        };
      });
      document.querySelectorAll('[data-lightbox-url]').forEach(function (el) {
        el.onclick = function () {
          lightboxAttachment = { url: el.getAttribute('data-lightbox-url'), name: el.getAttribute('data-lightbox-name') || 'ภาพหลักฐาน' };
          renderModals();
        };
      });

      var evSearch = document.getElementById('ev-search-input');
      if (evSearch) {
        evSearch.oninput = function () {
          evidenceSearch = evSearch.value;
          var pos = evSearch.selectionStart;
          renderAll();
          var again = document.getElementById('ev-search-input');
          if (again) {
            again.focus();
            try { again.setSelectionRange(pos, pos); } catch (e) {}
          }
        };
      }
      var evType = document.getElementById('ev-type-select');
      if (evType) {
        evType.onchange = function () { evidenceTypeFilter = evType.value; renderAll(); };
      }

      var mobToggle = document.getElementById('mobile-menu-toggle');
      if (mobToggle) mobToggle.onclick = function () { mobileMenuOpen = !mobileMenuOpen; renderAll(); };
      var mobBack = document.getElementById('mobile-drawer-backdrop');
      if (mobBack) mobBack.onclick = function () { mobileMenuOpen = false; renderAll(); };

      var syncBtn = document.getElementById('hdr-sync-btn');
      if (syncBtn) syncBtn.onclick = function () { pullFromGoogleSheetsLive(false); };
      var syncBtnMob = document.getElementById('hdr-sync-btn-mob');
      if (syncBtnMob) syncBtnMob.onclick = function () { pullFromGoogleSheetsLive(false); };

      var unlockBtn = document.getElementById('hdr-unlock-btn');
      if (unlockBtn) unlockBtn.onclick = function () { showUnlockModal = true; unlockError = ''; renderModals(); };
      var lockBtn = document.getElementById('hdr-lock-btn');
      if (lockBtn) lockBtn.onclick = function () { isAdminUnlocked = false; writePassword = ''; editingTopic = false; renderAll(); showToast('ล็อกเป็นโหมดอ่านอย่างเดียวแล้ว'); };

      var startEdit = document.getElementById('start-topic-edit');
      if (startEdit) startEdit.onclick = function () { editingTopic = true; renderAll(); };
      var cancelEdit = document.getElementById('cancel-topic-edit');
      if (cancelEdit) cancelEdit.onclick = function () { editingTopic = false; renderAll(); };

      var editForm = document.getElementById('pure-topic-edit-form');
      if (editForm) {
        editForm.onsubmit = function (e) {
          e.preventDefault();
          var topic = (state.topics || []).find(function (t) { return t.id === activeTopicId; });
          if (!topic) return;
          topic.menuTitle = document.getElementById('ed-title').value.trim() || topic.menuTitle;
          topic.status = document.getElementById('ed-status').value;
          topic.description = document.getElementById('ed-desc').value;
          topic.objectives = document.getElementById('ed-obj').value.split('\\n').map(function (s) { return s.trim(); }).filter(Boolean);
          topic.studentOutcomes = document.getElementById('ed-out').value;
          topic.reflection = document.getElementById('ed-ref').value;
          topic.nextSteps = document.getElementById('ed-next').value;
          topic.updatedAt = new Date().toISOString().slice(0, 10);
          persistLocal();
          editingTopic = false;
          renderAll();
          pushToGoogleSheetsLive()
            .then(function () { showToast('บันทึกและซิงค์ขึ้น Google Sheets เรียบร้อยแล้ว'); renderAll(); })
            .catch(function (err) { showToast('บันทึกในเครื่องแล้ว (' + err.message + ')'); });
        };
      }
    }

    renderAll();
    pullFromGoogleSheetsLive(true);
  })();
  </script>
</body>
</html>`;
}
