import { EvidenceRow, MediaAttachment } from '../types/km';
import {
  createDriveFolderDirect,
  deleteDriveFileDirect,
  DriveAboutInfo,
  DriveActivityEntry,
  DriveApiFile,
  DriveAuthRequiredError,
  DriveFileCategoryFilter,
  getDriveAboutDirect,
  getDriveAccessToken,
  getDriveCurrentUser,
  googleDriveLogout,
  googleDriveSignIn,
  initDriveAuth,
  listDriveActivityDirect,
  listDriveFilesDirect,
  renameDriveFileDirect,
  renderGoogleSignInButtonHtml,
  uploadDriveFileDirect,
} from '../utils/googleDriveClient';
import { getDriveImageUrl } from '../utils/driveAlbums';
import { AppActions, escapeHtml, safeUrl } from './dom';
import { iconSvg } from './icons';

interface FolderCrumb {
  id: string;
  name: string;
}

let driveNeedsAuth = true;
let driveAuthLoggingIn = false;
let driveBusy = false;
let driveNotice = '';
let driveError = '';
let driveQuery = '';
let driveFilter: DriveFileCategoryFilter = 'all';
let driveCurrentFolderId = 'all-drive';
let driveCrumbs: FolderCrumb[] = [{ id: 'all-drive', name: 'ไฟล์ทั้งหมดใน Drive' }];
let driveFiles: DriveApiFile[] = [];
let driveAbout: DriveAboutInfo | null = null;
let driveActivities: DriveActivityEntry[] = [];
let driveShowActivities = false;
let driveShowNewFolder = false;
let driveRenamingId: string | null = null;
let driveAttachFile: DriveApiFile | null = null;
let driveHasLoadedOnce = false;
let unsubscribeAuth: (() => void) | null = null;

function formatBytes(rawSize?: string): string {
  const bytes = Number(rawSize);
  if (!rawSize || Number.isNaN(bytes) || bytes <= 0) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatThaiDateTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('th-TH', {
    year: '2-digit',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getMimeLabel(mimeType: string): {
  label: string;
  badgeClass: string;
  isFolder: boolean;
} {
  if (mimeType === 'application/vnd.google-apps.folder') {
    return {
      label: 'Folder',
      badgeClass: 'border-[#D5B9E1] bg-[#F4ECF7] text-[#742B90]',
      isFolder: true,
    };
  }
  if (mimeType === 'application/pdf') {
    return {
      label: 'PDF',
      badgeClass: 'border-red-200 bg-red-50 text-red-700',
      isFolder: false,
    };
  }
  if (mimeType.startsWith('image/')) {
    return {
      label: 'รูปภาพ',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      isFolder: false,
    };
  }
  if (mimeType === 'application/vnd.google-apps.document') {
    return {
      label: 'Google Docs',
      badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
      isFolder: false,
    };
  }
  if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    return {
      label: 'Google Sheets',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      isFolder: false,
    };
  }
  if (mimeType === 'application/vnd.google-apps.presentation') {
    return {
      label: 'Google Slides',
      badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
      isFolder: false,
    };
  }
  return {
    label: mimeType.split('/').pop() || 'ไฟล์',
    badgeClass: 'border-zinc-200 bg-zinc-50 text-zinc-700',
    isFolder: false,
  };
}

function mapMimeToEvidenceFileType(mimeType: string): EvidenceRow['fileType'] {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType.startsWith('image/')) return 'รูปภาพ';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheets';
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Docs';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
  return 'Google Drive';
}

export function mountGoogleDriveView(container: HTMLElement, actions: AppActions): void {
  const safeRerender = () => {
    if (document.body.contains(container)) {
      render();
    }
  };

  const loadDriveContents = async (resetNotice = false) => {
    const token = await getDriveAccessToken();
    if (!token) {
      driveNeedsAuth = true;
      safeRerender();
      return;
    }

    driveBusy = true;
    driveError = '';
    if (resetNotice) driveNotice = '';
    safeRerender();

    try {
      const [aboutRes, filesRes] = await Promise.all([
        getDriveAboutDirect(),
        listDriveFilesDirect({
          folderId: driveCurrentFolderId,
          query: driveQuery,
          filter: driveFilter,
          pageSize: 60,
        }),
      ]);
      driveAbout = aboutRes;
      driveFiles = filesRes.files;
      driveNeedsAuth = false;
      driveHasLoadedOnce = true;

      if (driveShowActivities) {
        try {
          driveActivities = await listDriveActivityDirect(driveCurrentFolderId);
        } catch {
          driveActivities = [];
        }
      }
    } catch (err) {
      if (err instanceof DriveAuthRequiredError) {
        driveNeedsAuth = true;
        driveError = err.message;
      } else {
        driveError =
          err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลจาก Google Drive ได้';
      }
    } finally {
      driveBusy = false;
      safeRerender();
    }
  };

  if (unsubscribeAuth) {
    unsubscribeAuth();
    unsubscribeAuth = null;
  }

  unsubscribeAuth = initDriveAuth(
    () => {
      driveNeedsAuth = false;
      if (!driveHasLoadedOnce) {
        void loadDriveContents();
      } else {
        safeRerender();
      }
    },
    () => {
      driveNeedsAuth = true;
      driveAbout = null;
      driveHasLoadedOnce = false;
      safeRerender();
    }
  );

  const render = () => {
    const state = actions.getState();
    const kmFolderId = state.sync.driveFolderId.trim();
    const user = getDriveCurrentUser();
    const readOnly = actions.isReadOnlyMode();

    const usageBytes = Number(driveAbout?.storageQuota?.usage || 0);
    const limitBytes = Number(driveAbout?.storageQuota?.limit || 0);
    const usagePercent =
      limitBytes > 0 ? Math.min(100, Math.round((usageBytes / limitBytes) * 100)) : 0;

    const authCardHtml = driveNeedsAuth
      ? `<section class="rounded-2xl border border-[#D5B9E1] bg-gradient-to-br from-[#FAF6FB] to-white p-6 shadow-xs">
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div class="space-y-2">
              <div class="inline-flex items-center gap-2 rounded-md border border-[#D5B9E1] bg-white px-2.5 py-1 text-[11px] font-bold text-[#742B90]">
                ${iconSvg('folder-open', 'h-3.5 w-3.5')}
                <span>เชื่อมต่อบัญชี Google Drive โดยตรง</span>
              </div>
              <h3 class="text-lg font-bold text-[#2A0F35]">เข้าสู่ระบบด้วยบัญชี Google เพื่อจัดการไฟล์บน Drive</h3>
              <p class="max-w-2xl text-xs leading-relaxed text-zinc-600">
                เรียกดูค้นหาโฟลเดอร์และไฟล์แผนการสอน อัปโหลดไฟล์ PDF/รูปภาพผลงานนักเรียน สร้างโฟลเดอร์ใหม่ ตรวจสอบประวัติการแก้ไขไฟล์ และแนบลิงก์จาก Google Drive เข้าสู่หัวข้อ KM ได้โดยตรง
              </p>
            </div>
            <div class="shrink-0">
              ${renderGoogleSignInButtonHtml(
                'gd-sign-in-btn',
                driveAuthLoggingIn ? 'กำลังเชื่อมต่อ...' : 'Sign in with Google',
                driveAuthLoggingIn
              )}
            </div>
          </div>
        </section>`
      : `<section class="rounded-2xl border border-[#D5B9E1] bg-[#FAF6FB] p-4 sm:p-5">
          <div class="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div class="flex items-center gap-3.5 min-w-0">
              ${
                driveAbout?.user?.photoLink || user?.photoURL
                  ? `<img src="${escapeHtml(
                      safeUrl(driveAbout?.user?.photoLink || user?.photoURL || '')
                    )}" alt="Google Account" referrerpolicy="no-referrer" class="h-11 w-11 shrink-0 rounded-xl border border-[#D5B9E1] object-cover" />`
                  : `<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#742B90] text-white">${iconSvg('user', 'h-5 w-5')}</div>`
              }
              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="truncate text-sm font-bold text-[#2A0F35]">
                    ${escapeHtml(
                      driveAbout?.user?.displayName || user?.displayName || 'บัญชี Google Drive'
                    )}
                  </span>
                  <span class="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">เชื่อมต่อแล้ว</span>
                </div>
                <div class="truncate text-xs text-zinc-600">
                  ${escapeHtml(driveAbout?.user?.emailAddress || user?.email || '')}
                </div>
                ${
                  driveAbout?.storageQuota?.usage
                    ? `<div class="mt-1.5 flex items-center gap-2 text-[11px] text-zinc-600">
                        <div class="h-1.5 w-28 overflow-hidden rounded-sm bg-[#E7D8EF]">
                          <div class="h-full bg-[#742B90]" style="width:${usagePercent}%"></div>
                        </div>
                        <span class="tabular-nums">พื้นที่ใช้ไป ${formatBytes(
                          driveAbout.storageQuota.usage
                        )}${
                          driveAbout.storageQuota.limit
                            ? ` / ${formatBytes(driveAbout.storageQuota.limit)}`
                            : ''
                        }</span>
                      </div>`
                    : ''
                }
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" id="gd-refresh-btn" ${driveBusy ? 'disabled' : ''} class="inline-flex items-center gap-1.5 rounded-lg border border-[#D5B9E1] bg-white px-3 py-2 text-xs font-semibold text-[#431853] hover:bg-[#F4ECF7] disabled:opacity-50">
                ${iconSvg('refresh-cw', 'h-3.5 w-3.5')}
                <span>รีเฟรช</span>
              </button>
              <button type="button" id="gd-toggle-activity-btn" class="inline-flex items-center gap-1.5 rounded-lg border ${
                driveShowActivities
                  ? 'border-[#742B90] bg-[#742B90] text-white'
                  : 'border-[#D5B9E1] bg-white text-[#431853] hover:bg-[#F4ECF7]'
              } px-3 py-2 text-xs font-semibold">
                ${iconSvg('clock', 'h-3.5 w-3.5')}
                <span>ประวัติกิจกรรม</span>
              </button>
              <button type="button" id="gd-sign-out-btn" class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-red-300 hover:text-red-700">
                ${iconSvg('lock', 'h-3.5 w-3.5')}
                <span>ออกจากระบบ Google</span>
              </button>
            </div>
          </div>
        </section>`;

    const attachModalPanelHtml = driveAttachFile
      ? `<div class="rounded-xl border-2 border-[#742B90] bg-[#FAF6FB] p-4 shadow-sm space-y-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-xs font-bold text-[#742B90]">แนบไฟล์จาก Google Drive เข้าสู่หัวข้อ KM</div>
              <div class="mt-0.5 text-sm font-bold text-[#2A0F35]">${escapeHtml(driveAttachFile.name)}</div>
            </div>
            <button type="button" id="gd-cancel-attach-btn" class="rounded-lg p-1 text-zinc-500 hover:bg-white hover:text-black">
              ${iconSvg('x', 'h-4 w-4')}
            </button>
          </div>
          <form id="gd-attach-form" class="grid gap-3 sm:grid-cols-3">
            <div>
              <label for="gd-attach-topic" class="block text-xs font-semibold text-black">เลือกหัวข้อ KM ปลายทาง *</label>
              <select id="gd-attach-topic" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black">
                ${state.topics
                  .map(
                    (t) =>
                      `<option value="${escapeHtml(t.id)}">${escapeHtml(t.menuTitle)}</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div>
              <label for="gd-attach-note" class="block text-xs font-semibold text-black">คำอธิบายหลักฐาน</label>
              <input id="gd-attach-note" type="text" value="แนบจาก Google Drive โดยตรง" class="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black" />
            </div>
            <div class="flex items-end gap-2">
              <button type="submit" class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E]">
                ${iconSvg('check', 'h-3.5 w-3.5')}
                <span>แนบเข้าหัวข้อนี้</span>
              </button>
            </div>
          </form>
        </div>`
      : '';

    const activityPanelHtml =
      !driveNeedsAuth && driveShowActivities
        ? `<section class="rounded-xl border border-zinc-200 bg-white p-4 space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-bold text-black">กิจกรรมล่าสุดบน Google Drive (Drive Activity)</h4>
              <span class="text-[11px] text-zinc-500">แสดงล่าสุด ${driveActivities.length} รายการ</span>
            </div>
            ${
              driveActivities.length === 0
                ? `<div class="rounded-lg border border-dashed border-zinc-200 bg-zinc-50 p-4 text-center text-xs text-zinc-500">ยังไม่พบประวัติกิจกรรมล่าสุดในขอบเขตนี้</div>`
                : `<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    ${driveActivities
                      .map(
                        (act) => `<div class="rounded-lg border border-zinc-200 bg-zinc-50/70 p-2.5 text-xs">
                          <div class="flex items-center justify-between gap-2">
                            <span class="font-semibold text-[#742B90]">${escapeHtml(act.actionLabel)}</span>
                            <span class="text-[10px] text-zinc-500">${escapeHtml(
                              formatThaiDateTime(act.timestamp)
                            )}</span>
                          </div>
                          <div class="mt-1 truncate font-medium text-black">${escapeHtml(
                            act.targetTitle
                          )}</div>
                          <div class="text-[11px] text-zinc-500">${escapeHtml(act.actorLabel)}</div>
                        </div>`
                      )
                      .join('')}
                  </div>`
            }
          </section>`
        : '';

    const newFolderFormHtml =
      !driveNeedsAuth && driveShowNewFolder
        ? `<form id="gd-new-folder-form" class="flex flex-wrap items-center gap-2 rounded-xl border border-[#D5B9E1] bg-[#FAF6FB] p-3">
            <input id="gd-new-folder-name" type="text" required placeholder="ระบุชื่อโฟลเดอร์ใหม่ เช่น แผนการสอน ส22107..." class="min-w-[220px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black" />
            <button type="submit" ${driveBusy ? 'disabled' : ''} class="inline-flex items-center gap-1.5 rounded-lg bg-[#742B90] px-4 py-2 text-xs font-semibold text-white hover:bg-[#581E6E] disabled:opacity-50">
              ${iconSvg('folder-plus', 'h-3.5 w-3.5')}
              <span>สร้างโฟลเดอร์</span>
            </button>
            <button type="button" id="gd-cancel-folder-btn" class="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50">ยกเลิก</button>
          </form>`
        : '';

    const explorerHtml = driveNeedsAuth
      ? ''
      : `<section class="space-y-4">
          <div class="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <div class="flex flex-wrap items-center gap-1.5 text-xs">
                <button type="button" data-gd-jump="all-drive" data-gd-jump-name="ไฟล์ทั้งหมดใน Drive" class="rounded-md border px-2.5 py-1 font-semibold transition ${
                  driveCurrentFolderId === 'all-drive'
                    ? 'border-[#742B90] bg-[#742B90] text-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-[#F4ECF7]'
                }">ไฟล์ทั้งหมด</button>
                <button type="button" data-gd-jump="root" data-gd-jump-name="ไดรฟ์ของฉัน (My Drive)" class="rounded-md border px-2.5 py-1 font-semibold transition ${
                  driveCurrentFolderId === 'root'
                    ? 'border-[#742B90] bg-[#742B90] text-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-[#F4ECF7]'
                }">My Drive</button>
                ${
                  kmFolderId
                    ? `<button type="button" data-gd-jump="${escapeHtml(
                        kmFolderId
                      )}" data-gd-jump-name="โฟลเดอร์ Teacher KM" class="rounded-md border px-2.5 py-1 font-semibold transition ${
                        driveCurrentFolderId === kmFolderId
                          ? 'border-[#742B90] bg-[#742B90] text-white'
                          : 'border-[#D5B9E1] bg-[#FAF6FB] text-[#742B90] hover:bg-[#F4ECF7]'
                      }">โฟลเดอร์ KM ครูพัชรา</button>`
                    : ''
                }
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button type="button" id="gd-toggle-folder-btn" class="inline-flex items-center gap-1.5 rounded-lg border border-[#D5B9E1] bg-white px-3 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB]">
                  ${iconSvg('folder-plus', 'h-3.5 w-3.5')}
                  <span>โฟลเดอร์ใหม่</span>
                </button>
                <label class="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white ${
                  driveBusy
                    ? 'cursor-not-allowed bg-zinc-400'
                    : 'cursor-pointer bg-[#742B90] hover:bg-[#581E6E]'
                }">
                  ${iconSvg('cloud-upload', 'h-3.5 w-3.5')}
                  <span>อัปโหลดไฟล์ขึ้น Drive</span>
                  <input id="gd-upload-input" type="file" multiple ${driveBusy ? 'disabled' : ''} class="sr-only" />
                </label>
              </div>
            </div>

            ${
              driveCrumbs.length > 1
                ? `<nav aria-label="ตำแหน่งโฟลเดอร์" class="flex flex-wrap items-center gap-1 text-xs text-zinc-600">
                    ${driveCrumbs
                      .map(
                        (c, i) => `${
                          i > 0 ? '<span class="text-zinc-400">/</span>' : ''
                        }<button type="button" data-gd-crumb-idx="${i}" class="rounded px-1.5 py-0.5 hover:bg-[#F4ECF7] ${
                          i === driveCrumbs.length - 1
                            ? 'font-bold text-[#742B90]'
                            : 'font-medium text-zinc-700'
                        }">${escapeHtml(c.name)}</button>`
                      )
                      .join('')}
                  </nav>`
                : ''
            }

            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <form id="gd-search-form" class="flex flex-1 gap-2">
                <input id="gd-search-input" type="search" value="${escapeHtml(
                  driveQuery
                )}" placeholder="ค้นหาชื่อไฟล์ใน Google Drive..." class="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-black" />
                <button type="submit" class="inline-flex items-center gap-1.5 rounded-lg border border-[#742B90] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB] shrink-0">
                  ${iconSvg('search', 'h-3.5 w-3.5')}
                  <span>ค้นหา</span>
                </button>
              </form>

              <div class="flex flex-wrap gap-1.5 text-xs">
                ${(
                  [
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: 'folders', label: 'โฟลเดอร์' },
                    { id: 'pdf', label: 'PDF' },
                    { id: 'images', label: 'รูปภาพ' },
                    { id: 'workspace', label: 'Docs / Sheets' },
                  ] as Array<{ id: DriveFileCategoryFilter; label: string }>
                )
                  .map(
                    (f) => `<button type="button" data-gd-filter="${f.id}" class="rounded-md border px-2.5 py-1.5 font-semibold transition ${
                      driveFilter === f.id
                        ? 'border-[#742B90] bg-[#742B90] text-white'
                        : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-[#F4ECF7]'
                    }">${escapeHtml(f.label)}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>

          ${newFolderFormHtml}
          ${attachModalPanelHtml}
          ${activityPanelHtml}

          ${
            driveBusy && driveFiles.length === 0
              ? `<div class="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-600">กำลังโหลดข้อมูลจาก Google Drive...</div>`
              : driveFiles.length === 0
                ? `<div class="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center text-sm text-zinc-500">
                    ไม่พบไฟล์หรือโฟลเดอร์ตามเงื่อนไขที่เลือก
                  </div>`
                : `<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    ${driveFiles
                      .map((file) => {
                        const info = getMimeLabel(file.mimeType);
                        const thumbUrl = file.mimeType.startsWith('image/')
                          ? file.thumbnailLink || getDriveImageUrl(file.id)
                          : file.thumbnailLink || '';
                        const isRenaming = driveRenamingId === file.id;

                        return `<article class="flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs transition hover:border-[#B98CCA]">
                          <div>
                            <div class="relative aspect-[16/10] w-full overflow-hidden border-b border-zinc-100 bg-[#FAF6FB]">
                              ${
                                info.isFolder
                                  ? `<button type="button" data-gd-open-folder="${escapeHtml(
                                      file.id
                                    )}" data-gd-folder-name="${escapeHtml(
                                      file.name
                                    )}" class="flex h-full w-full flex-col items-center justify-center gap-2 text-[#742B90] hover:bg-[#F4ECF7]">
                                      ${iconSvg('folder-open', 'h-10 w-10')}
                                      <span class="text-xs font-bold">เปิดโฟลเดอร์</span>
                                    </button>`
                                  : thumbUrl
                                    ? `<img src="${escapeHtml(
                                        safeUrl(thumbUrl)
                                      )}" alt="${escapeHtml(
                                        file.name
                                      )}" referrerpolicy="no-referrer" class="h-full w-full object-cover" />`
                                    : `<div class="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#742B90]">
                                        ${iconSvg('file-text', 'h-9 w-9')}
                                        <span class="text-[11px] font-bold">${escapeHtml(info.label)}</span>
                                      </div>`
                              }
                              <span class="absolute left-2 top-2 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                info.badgeClass
                              }">${escapeHtml(info.label)}</span>
                            </div>

                            <div class="p-3.5 space-y-2">
                              ${
                                isRenaming
                                  ? `<form data-gd-rename-form="${escapeHtml(file.id)}" class="space-y-2">
                                      <input type="text" data-gd-rename-input="${escapeHtml(
                                        file.id
                                      )}" value="${escapeHtml(
                                        file.name
                                      )}" class="w-full rounded-lg border border-[#742B90] px-2.5 py-1.5 text-xs text-black" />
                                      <div class="flex justify-end gap-1.5">
                                        <button type="button" data-gd-rename-cancel="true" class="rounded-md border border-zinc-300 px-2.5 py-1 text-[11px] font-semibold text-zinc-700">ยกเลิก</button>
                                        <button type="submit" class="rounded-md bg-[#742B90] px-2.5 py-1 text-[11px] font-semibold text-white">บันทึกชื่อ</button>
                                      </div>
                                    </form>`
                                  : `<div class="line-clamp-2 text-sm font-bold leading-snug text-[#2A0F35]" title="${escapeHtml(
                                      file.name
                                    )}">${escapeHtml(file.name)}</div>`
                              }
                              <div class="flex items-center justify-between text-[11px] text-zinc-500">
                                <span>${escapeHtml(formatThaiDateTime(file.modifiedTime))}</span>
                                <span class="tabular-nums">${escapeHtml(
                                  info.isFolder ? 'โฟลเดอร์' : formatBytes(file.size)
                                )}</span>
                              </div>
                            </div>
                          </div>

                          <div class="flex flex-wrap items-center justify-between gap-1.5 border-t border-zinc-100 bg-zinc-50/70 px-3 py-2.5">
                            <div class="flex items-center gap-1.5">
                              ${
                                info.isFolder
                                  ? `<button type="button" data-gd-open-folder="${escapeHtml(
                                      file.id
                                    )}" data-gd-folder-name="${escapeHtml(
                                      file.name
                                    )}" class="rounded-md bg-[#742B90] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#581E6E]">เปิด</button>`
                                  : safeUrl(file.webViewLink)
                                    ? `<a href="${escapeHtml(
                                        safeUrl(file.webViewLink)
                                      )}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-md border border-[#D5B9E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#742B90] hover:bg-[#F4ECF7]">
                                        <span>เปิดดู</span>
                                        ${iconSvg('external-link', 'h-3 w-3')}
                                      </a>`
                                    : ''
                              }
                              ${
                                !info.isFolder && !readOnly
                                  ? `<button type="button" data-gd-attach="${escapeHtml(
                                      file.id
                                    )}" class="rounded-md border border-[#D5B9E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#431853] hover:bg-[#F4ECF7]">แนบ KM</button>`
                                  : ''
                              }
                            </div>

                            <div class="flex items-center gap-1">
                              <button type="button" data-gd-start-rename="${escapeHtml(
                                file.id
                              )}" title="เปลี่ยนชื่อไฟล์" aria-label="เปลี่ยนชื่อ ${escapeHtml(
                                file.name
                              )}" class="rounded-md p-1.5 text-zinc-500 hover:bg-white hover:text-[#742B90]">
                                ${iconSvg('pencil', 'h-3.5 w-3.5')}
                              </button>
                              <button type="button" data-gd-delete="${escapeHtml(
                                file.id
                              )}" title="ย้ายลงถังขยะ / ลบไฟล์" aria-label="ลบไฟล์ ${escapeHtml(
                                file.name
                              )}" class="rounded-md p-1.5 text-zinc-500 hover:bg-red-50 hover:text-red-600">
                                ${iconSvg('trash-2', 'h-3.5 w-3.5')}
                              </button>
                            </div>
                          </div>
                        </article>`;
                      })
                      .join('')}
                  </div>`
          }
        </section>`;

    container.innerHTML = `<div class="space-y-6">
      <div class="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <div class="text-xs font-semibold text-[#742B90]">GOOGLE WORKSPACE · GOOGLE DRIVE API v3</div>
          <h2 class="mt-1 text-2xl font-bold text-black">คลังเอกสารและสื่อบน Google Drive</h2>
          <p class="mt-1 text-sm text-zinc-600">
            เชื่อมต่อบัญชี Google ของครูเพื่อจัดการไฟล์แผนการสอน PDF ใบงาน ภาพผลงานนักเรียน และแนบเข้าสู่หัวข้อ KM โดยตรง
          </p>
        </div>
        ${
          kmFolderId
            ? `<a href="https://drive.google.com/drive/folders/${encodeURIComponent(
                kmFolderId
              )}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 rounded-lg border border-[#D5B9E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#742B90] hover:bg-[#FAF6FB] shrink-0">
                ${iconSvg('external-link', 'h-3.5 w-3.5')}
                <span>เปิดบน drive.google.com</span>
              </a>`
            : ''
        }
      </div>

      ${
        driveNotice
          ? `<div role="status" class="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">${escapeHtml(
              driveNotice
            )}</div>`
          : ''
      }
      ${
        driveError
          ? `<div role="alert" class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">${escapeHtml(
              driveError
            )}</div>`
          : ''
      }

      ${authCardHtml}
      ${explorerHtml}
    </div>`;

    bindEvents();
  };

  const bindEvents = () => {
    container.querySelector<HTMLButtonElement>('#gd-sign-in-btn')?.addEventListener('click', async () => {
      driveAuthLoggingIn = true;
      driveError = '';
      driveNotice = '';
      render();
      try {
        await googleDriveSignIn();
        driveNeedsAuth = false;
        driveNotice = 'เชื่อมต่อบัญชี Google Drive สำเร็จแล้ว';
        await loadDriveContents(false);
      } catch (err) {
        driveError =
          err instanceof Error
            ? err.message
            : 'เข้าสู่ระบบ Google ไม่สำเร็จ กรุณาตรวจสอบป๊อปอัปเบราว์เซอร์';
      } finally {
        driveAuthLoggingIn = false;
        render();
      }
    });

    container.querySelector<HTMLButtonElement>('#gd-sign-out-btn')?.addEventListener('click', () => {
      actions.openConfirm({
        title: 'ออกจากระบบบัญชี Google Drive',
        description: 'ต้องการตัดการเชื่อมต่อบัญชี Google Drive ออกจากเซสชันนี้หรือไม่?',
        confirmLabel: 'ออกจากระบบ',
        danger: false,
        onConfirm: async () => {
          await googleDriveLogout();
          driveNeedsAuth = true;
          driveFiles = [];
          driveAbout = null;
          driveActivities = [];
          driveHasLoadedOnce = false;
          driveNotice = 'ออกจากระบบบัญชี Google Drive แล้ว';
          driveError = '';
          render();
        },
      });
    });

    container.querySelector<HTMLButtonElement>('#gd-refresh-btn')?.addEventListener('click', () => {
      void loadDriveContents(true);
    });

    container.querySelector<HTMLButtonElement>('#gd-toggle-activity-btn')?.addEventListener('click', () => {
      driveShowActivities = !driveShowActivities;
      if (driveShowActivities) {
        void loadDriveContents(false);
      } else {
        render();
      }
    });

    container.querySelector<HTMLButtonElement>('#gd-toggle-folder-btn')?.addEventListener('click', () => {
      driveShowNewFolder = !driveShowNewFolder;
      render();
    });

    container.querySelector<HTMLButtonElement>('#gd-cancel-folder-btn')?.addEventListener('click', () => {
      driveShowNewFolder = false;
      render();
    });

    container.querySelector<HTMLFormElement>('#gd-new-folder-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = container.querySelector<HTMLInputElement>('#gd-new-folder-name');
      const folderName = input?.value.trim() ?? '';
      if (!folderName) return;

      driveBusy = true;
      driveError = '';
      render();
      try {
        const created = await createDriveFolderDirect(folderName, driveCurrentFolderId);
        driveShowNewFolder = false;
        driveNotice = `สร้างโฟลเดอร์ "${created.name}" ใน Google Drive สำเร็จแล้ว`;
        await loadDriveContents(false);
      } catch (err) {
        driveError = err instanceof Error ? err.message : 'ไม่สามารถสร้างโฟลเดอร์ได้';
        driveBusy = false;
        render();
      }
    });

    const uploadInput = container.querySelector<HTMLInputElement>('#gd-upload-input');
    uploadInput?.addEventListener('change', async () => {
      const selected = Array.from(uploadInput.files ?? []);
      if (selected.length === 0) return;

      driveBusy = true;
      driveError = '';
      driveNotice = '';
      render();
      let uploadedCount = 0;
      try {
        for (const file of selected) {
          await uploadDriveFileDirect(file, driveCurrentFolderId);
          uploadedCount += 1;
        }
        driveNotice = `อัปโหลดไฟล์ขึ้น Google Drive สำเร็จ ${uploadedCount} ไฟล์`;
        await loadDriveContents(false);
      } catch (err) {
        driveError = err instanceof Error ? err.message : 'อัปโหลดไฟล์ขึ้น Google Drive ไม่สำเร็จ';
        driveBusy = false;
        render();
      } finally {
        uploadInput.value = '';
      }
    });

    container.querySelector<HTMLFormElement>('#gd-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      driveQuery = container.querySelector<HTMLInputElement>('#gd-search-input')?.value ?? '';
      void loadDriveContents(true);
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextFilter = btn.dataset.gdFilter as DriveFileCategoryFilter | undefined;
        if (nextFilter) {
          driveFilter = nextFilter;
          void loadDriveContents(true);
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextId = btn.dataset.gdJump;
        const nextName = btn.dataset.gdJumpName || 'โฟลเดอร์';
        if (!nextId) return;
        driveCurrentFolderId = nextId;
        driveCrumbs = [{ id: nextId, name: nextName }];
        void loadDriveContents(true);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-crumb-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.gdCrumbIdx);
        if (Number.isNaN(idx) || idx < 0 || idx >= driveCrumbs.length) return;
        driveCrumbs = driveCrumbs.slice(0, idx + 1);
        driveCurrentFolderId = driveCrumbs[driveCrumbs.length - 1].id;
        void loadDriveContents(true);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-open-folder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const folderId = btn.dataset.gdOpenFolder;
        const folderName = btn.dataset.gdFolderName || 'โฟลเดอร์';
        if (!folderId) return;
        driveCurrentFolderId = folderId;
        driveCrumbs = [...driveCrumbs, { id: folderId, name: folderName }];
        void loadDriveContents(true);
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-start-rename]').forEach((btn) => {
      btn.addEventListener('click', () => {
        driveRenamingId = btn.dataset.gdStartRename ?? null;
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-rename-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        driveRenamingId = null;
        render();
      });
    });

    container.querySelectorAll<HTMLFormElement>('[data-gd-rename-form]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fileId = form.dataset.gdRenameForm;
        const targetFile = driveFiles.find((f) => f.id === fileId);
        const input = form.querySelector<HTMLInputElement>('[data-gd-rename-input]');
        const newName = input?.value.trim() ?? '';
        if (!fileId || !targetFile || !newName || newName === targetFile.name) {
          driveRenamingId = null;
          render();
          return;
        }

        // Mandatory confirmation dialog before mutating user Drive file metadata
        actions.openConfirm({
          title: 'ยืนยันการเปลี่ยนชื่อไฟล์บน Google Drive',
          description: `ต้องการเปลี่ยนชื่อไฟล์ "${targetFile.name}" เป็น "${newName}" บน Google Drive หรือไม่?`,
          confirmLabel: 'ยืนยันเปลี่ยนชื่อ',
          danger: false,
          onConfirm: async () => {
            driveBusy = true;
            driveError = '';
            render();
            try {
              const updated = await renameDriveFileDirect(fileId, newName);
              driveFiles = driveFiles.map((f) => (f.id === fileId ? { ...f, ...updated } : f));
              driveRenamingId = null;
              driveNotice = `เปลี่ยนชื่อเป็น "${updated.name}" สำเร็จแล้ว`;
            } catch (err) {
              driveError = err instanceof Error ? err.message : 'เปลี่ยนชื่อไฟล์ไม่สำเร็จ';
            } finally {
              driveBusy = false;
              render();
            }
          },
        });
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fileId = btn.dataset.gdDelete;
        const target = driveFiles.find((f) => f.id === fileId);
        if (!fileId || !target) return;

        // Mandatory confirmation dialog before trashing/deleting user Drive file
        actions.openConfirm({
          title: 'ยืนยันการย้ายไฟล์ลงถังขยะ Google Drive',
          description: `ต้องการย้ายไฟล์ "${target.name}" ลงในถังขยะของ Google Drive หรือไม่?`,
          confirmLabel: 'ย้ายลงถังขยะ',
          danger: true,
          onConfirm: async () => {
            driveBusy = true;
            driveError = '';
            render();
            try {
              await deleteDriveFileDirect(fileId, false);
              driveFiles = driveFiles.filter((f) => f.id !== fileId);
              driveNotice = `ย้าย "${target.name}" ลงถังขยะของ Google Drive แล้ว`;
            } catch (err) {
              driveError = err instanceof Error ? err.message : 'ไม่สามารถลบไฟล์ได้';
            } finally {
              driveBusy = false;
              render();
            }
          },
        });
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-gd-attach]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fileId = btn.dataset.gdAttach;
        const target = driveFiles.find((f) => f.id === fileId) ?? null;
        driveAttachFile = target;
        render();
      });
    });

    container.querySelector<HTMLButtonElement>('#gd-cancel-attach-btn')?.addEventListener('click', () => {
      driveAttachFile = null;
      render();
    });

    container.querySelector<HTMLFormElement>('#gd-attach-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!driveAttachFile) return;
      const topicId = container.querySelector<HTMLSelectElement>('#gd-attach-topic')?.value ?? '';
      const note = container.querySelector<HTMLInputElement>('#gd-attach-note')?.value.trim() ?? '';
      const topic = actions.getState().topics.find((t) => t.id === topicId);
      if (!topic) return;

      const fileUrl =
        driveAttachFile.webViewLink || `https://drive.google.com/file/d/${driveAttachFile.id}/view`;
      const newEvidence: EvidenceRow = {
        id: `ev-gd-${Date.now()}`,
        title: driveAttachFile.name,
        fileType: mapMimeToEvidenceFileType(driveAttachFile.mimeType),
        recordedDate: new Date().toISOString().slice(0, 10),
        linkUrl: fileUrl,
        status: 'ครบถ้วน',
        note: note || 'แนบจาก Google Drive',
      };

      const nextAttachments: MediaAttachment[] = [...topic.attachments];
      if (driveAttachFile.mimeType.startsWith('image/') || driveAttachFile.mimeType === 'application/pdf') {
        nextAttachments.push({
          id: `att-gd-${Date.now()}`,
          name: driveAttachFile.name,
          kind: driveAttachFile.mimeType === 'application/pdf' ? 'pdf' : 'image',
          url:
            driveAttachFile.mimeType.startsWith('image/')
              ? getDriveImageUrl(driveAttachFile.id)
              : fileUrl,
          driveFileId: driveAttachFile.id,
          uploadedAt: new Date().toISOString().slice(0, 10),
          caption: note || driveAttachFile.name,
        });
      }

      actions.saveTopic({
        ...topic,
        evidenceRows: [newEvidence, ...topic.evidenceRows],
        attachments: nextAttachments,
        updatedAt: new Date().toISOString().slice(0, 10),
      });

      driveNotice = `แนบไฟล์ "${driveAttachFile.name}" เข้าหัวข้อ "${topic.menuTitle}" เรียบร้อยแล้ว`;
      driveAttachFile = null;
      actions.showToast('แนบไฟล์จาก Google Drive เข้าสู่หัวข้อ KM แล้ว');
      render();
    });
  };

  render();
}
