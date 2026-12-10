import { safeUrl } from '../html/dom';

export const ACTIVITY_ROOT_FOLDER_ID = '1NkaasNsllImra6G4wGQfewpKmbolPP1C';
export const ALBUM_CACHE_KEY = 'ns_teacher_kms_albums_cache_v1';
export const ALBUM_SYNC_INTERVAL_MS = 30000;

export interface DriveActivityAlbum {
  id: string;
  name: string;
  url: string;
  images: string[];
  count: number;
  cover: string;
}

interface RawAlbumImageEntry {
  id?: string;
  fileId?: string;
  url?: string;
}

interface RawDriveAlbumEntry {
  id?: string;
  folderId?: string;
  name?: string;
  title?: string;
  folderName?: string;
  url?: string;
  link?: string;
  images?: Array<string | RawAlbumImageEntry>;
  photos?: Array<string | RawAlbumImageEntry>;
  files?: Array<string | RawAlbumImageEntry>;
  coverId?: string;
  coverUrl?: string;
  count?: number;
}

export function getDriveFolderUrl(folderId = ACTIVITY_ROOT_FOLDER_ID): string {
  const cleanId = (folderId || ACTIVITY_ROOT_FOLDER_ID).trim();
  return `https://drive.google.com/drive/folders/${encodeURIComponent(cleanId)}`;
}

export function getDriveImageUrl(fileId: string): string {
  const trimmed = (fileId ?? '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return safeUrl(trimmed);
  }
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(trimmed)}&sz=w800`;
}

export function normalizeActivityAlbums(
  rawAlbums: unknown,
  prevAlbums: DriveActivityAlbum[] = [],
  rootFolderId = ACTIVITY_ROOT_FOLDER_ID
): DriveActivityAlbum[] {
  if (!Array.isArray(rawAlbums)) return [];
  const prevCoverMap = new Map(prevAlbums.map((a) => [a.id, a.cover]));

  return rawAlbums
    .map((entry, idx): DriveActivityAlbum => {
      const alb = (entry && typeof entry === 'object' ? entry : {}) as RawDriveAlbumEntry;
      const folderId = String(alb.id || alb.folderId || `album-${idx}`).trim();
      const rawImages =
        alb.images ??
        alb.photos ??
        alb.files ??
        (alb.coverId ? [alb.coverId] : alb.coverUrl ? [alb.coverUrl] : []);

      const images = Array.isArray(rawImages)
        ? rawImages
            .map((img) => {
              if (typeof img === 'string') return img.trim();
              if (img && typeof img === 'object') {
                return String(img.id || img.fileId || img.url || '').trim();
              }
              return '';
            })
            .filter(Boolean)
        : [];

      const prevCover = prevCoverMap.get(folderId);
      const cover =
        prevCover && images.includes(prevCover)
          ? prevCover
          : images.length > 0
            ? images[Math.floor(Math.random() * images.length)]
            : '';

      const count = typeof alb.count === 'number' ? alb.count : images.length;
      const rawTargetFolder = alb.id || alb.folderId;
      const fallbackUrl = rawTargetFolder
        ? getDriveFolderUrl(String(rawTargetFolder))
        : getDriveFolderUrl(rootFolderId);
      const url = safeUrl(String(alb.url || alb.link || fallbackUrl), fallbackUrl);

      return {
        id: folderId,
        name: String(alb.name || alb.title || alb.folderName || 'อัลบั้มกิจกรรม').trim(),
        url,
        images,
        count,
        cover,
      };
    })
    .filter((a) => Boolean(a.name));
}

export function pickRandomAlbumCovers(albums: DriveActivityAlbum[]): DriveActivityAlbum[] {
  return albums.map((alb) => {
    if (!alb.images || alb.images.length === 0) return alb;
    let nextCover = alb.images[Math.floor(Math.random() * alb.images.length)];
    if (alb.images.length > 1 && nextCover === alb.cover) {
      const others = alb.images.filter((img) => img !== alb.cover);
      if (others.length > 0) {
        nextCover = others[Math.floor(Math.random() * others.length)];
      }
    }
    return { ...alb, cover: nextCover };
  });
}

export function loadCachedActivityAlbums(
  prevAlbums: DriveActivityAlbum[] = []
): DriveActivityAlbum[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const cached = localStorage.getItem(ALBUM_CACHE_KEY);
    if (!cached) return [];
    const parsed = JSON.parse(cached) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return normalizeActivityAlbums(parsed, prevAlbums);
    }
  } catch {
    // Ignore storage parse failure
  }
  return [];
}

export function saveCachedActivityAlbums(albums: DriveActivityAlbum[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ALBUM_CACHE_KEY, JSON.stringify(albums));
  } catch {
    // Ignore storage quota failure
  }
}

export function extractRawAlbumsPayload(data: unknown): unknown[] | null {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return null;
  const obj = data as Record<string, unknown>;
  const candidate = obj.albums ?? obj.folders ?? obj.activityAlbums;
  return Array.isArray(candidate) ? candidate : null;
}

function fetchViaJsonp(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const cbName = `__kmAlbumJsonp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const script = document.createElement('script');
    const win = window as unknown as Record<string, unknown>;

    const cleanup = () => {
      window.clearTimeout(timer);
      try {
        delete win[cbName];
      } catch {
        win[cbName] = undefined;
      }
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };

    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('หมดเวลาเชื่อมต่อ Google Drive ผ่าน JSONP'));
    }, 12000);

    win[cbName] = (data: unknown) => {
      cleanup();
      resolve(data);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error('ไม่สามารถโหลดข้อมูลอัลบั้มผ่าน JSONP ได้'));
    };

    const sep = url.includes('?') ? '&' : '?';
    script.src = `${url}${sep}callback=${encodeURIComponent(cbName)}`;
    document.head.appendChild(script);
  });
}

interface GoogleScriptRunBridge {
  getKmActivityAlbumsFromDrive?: (folderId: string) => void;
  withSuccessHandler: (cb: (res: unknown) => void) => GoogleScriptRunBridge;
  withFailureHandler: (cb: (err: unknown) => void) => GoogleScriptRunBridge;
}

export async function fetchDriveActivityAlbums(
  appsScriptUrl: string,
  folderId = ACTIVITY_ROOT_FOLDER_ID
): Promise<unknown[] | null> {
  const cleanFolderId = (folderId || ACTIVITY_ROOT_FOLDER_ID).trim();

  // 1. Direct Apps Script HtmlService bridge if hosted inside Google Sites / Apps Script
  const gasRun = (
    window as unknown as { google?: { script?: { run?: GoogleScriptRunBridge } } }
  )?.google?.script?.run;

  if (gasRun && typeof gasRun.getKmActivityAlbumsFromDrive === 'function') {
    const res = await new Promise<unknown>((resolve, reject) => {
      gasRun
        .withSuccessHandler(resolve)
        .withFailureHandler(reject)
        .getKmActivityAlbumsFromDrive?.(cleanFolderId);
    });
    const extracted = extractRawAlbumsPayload(res);
    if (extracted) return extracted;
  }

  const trimmedUrl = appsScriptUrl.trim();
  if (!trimmedUrl) return null;

  const sep = trimmedUrl.includes('?') ? '&' : '?';
  const albumApiUrl = `${trimmedUrl}${sep}action=getAlbums&folderId=${encodeURIComponent(
    cleanFolderId
  )}&_t=${Date.now()}`;

  // 2. Direct GET fetch
  try {
    const res = await fetch(albumApiUrl, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
    });
    const data = JSON.parse(await res.text()) as unknown;
    const extracted = extractRawAlbumsPayload(data);
    if (extracted) return extracted;
  } catch {
    // Fall through to JSONP and backend proxy
  }

  // 3. JSONP GET fallback
  try {
    const data = await fetchViaJsonp(albumApiUrl);
    const extracted = extractRawAlbumsPayload(data);
    if (extracted) return extracted;
  } catch {
    // Fall through to server proxy
  }

  // 4. Server proxy fallback (/api/apps-script)
  const proxyRes = await fetch('/api/apps-script', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      scriptUrl: trimmedUrl,
      action: 'getAlbums',
      payload: { folderId: cleanFolderId },
    }),
  });
  const proxyData = (await proxyRes.json()) as { error?: string };
  if (!proxyRes.ok) {
    throw new Error(proxyData.error || 'ไม่สามารถซิงค์อัลบั้มภาพจาก Google Drive ได้');
  }
  return extractRawAlbumsPayload(proxyData);
}
