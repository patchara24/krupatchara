import { getApp, getApps, initializeApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES: readonly string[] = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
];

export interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
  webContentLink?: string;
  thumbnailLink?: string;
  iconLink?: string;
  parents?: string[];
  starred?: boolean;
}

export interface DriveAboutInfo {
  user?: {
    displayName?: string;
    emailAddress?: string;
    photoLink?: string;
  };
  storageQuota?: {
    limit?: string;
    usage?: string;
    usageInDrive?: string;
  };
}

export interface DriveActivityEntry {
  timestamp: string;
  actionLabel: string;
  targetTitle: string;
  targetName?: string;
  actorLabel: string;
}

export class DriveAuthRequiredError extends Error {
  constructor(message = 'กรุณาเข้าสู่ระบบด้วยบัญชี Google เพื่อเชื่อมต่อ Google Drive') {
    super(message);
    this.name = 'DriveAuthRequiredError';
  }
}

const app: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({
  prompt: 'consent',
  include_granted_scopes: 'true',
});

// Strictly in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let currentAuthUser: User | null = null;

export const initDriveAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
): (() => void) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    currentAuthUser = user;
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleDriveSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('ไม่ได้รับ Access Token จาก Google Auth กรุณาลองใหม่อีกครั้ง');
    }
    cachedAccessToken = credential.accessToken;
    currentAuthUser = result.user;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getDriveAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const getDriveCurrentUser = (): User | null => {
  return currentAuthUser ?? auth.currentUser;
};

export const googleDriveLogout = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
  currentAuthUser = null;
};

function requireToken(): string {
  if (!cachedAccessToken) {
    throw new DriveAuthRequiredError();
  }
  return cachedAccessToken;
}

async function driveFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = requireToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, {
    ...init,
    headers,
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthRequiredError('สิทธิ์การเชื่อมต่อ Google Drive หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
  }

  if (!response.ok) {
    let errDetail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        errDetail = errBody.error.message;
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(`Google Drive API ผิดพลาด: ${errDetail}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export type DriveFileCategoryFilter = 'all' | 'folders' | 'pdf' | 'images' | 'workspace';

function escapeDriveQueryLiteral(value: string): string {
  return value.replaceAll('\\', '\\\\').replaceAll("'", "\\'");
}

export async function listDriveFilesDirect(options: {
  folderId?: string;
  query?: string;
  filter?: DriveFileCategoryFilter;
  pageSize?: number;
  pageToken?: string;
}): Promise<{ files: DriveApiFile[]; nextPageToken?: string }> {
  const clauses: string[] = ['trashed = false'];
  const trimmedFolder = options.folderId?.trim();
  const trimmedSearch = options.query?.trim();

  if (trimmedFolder && trimmedFolder !== 'all-drive') {
    clauses.push(`'${escapeDriveQueryLiteral(trimmedFolder)}' in parents`);
  }

  if (trimmedSearch) {
    clauses.push(`name contains '${escapeDriveQueryLiteral(trimmedSearch)}'`);
  }

  if (options.filter === 'folders') {
    clauses.push(`mimeType = 'application/vnd.google-apps.folder'`);
  } else if (options.filter === 'pdf') {
    clauses.push(`mimeType = 'application/pdf'`);
  } else if (options.filter === 'images') {
    clauses.push(`mimeType contains 'image/'`);
  } else if (options.filter === 'workspace') {
    clauses.push(
      `(mimeType = 'application/vnd.google-apps.document' or mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.presentation')`
    );
  }

  const params = new URLSearchParams({
    q: clauses.join(' and '),
    pageSize: String(options.pageSize ?? 50),
    orderBy: 'folder,modifiedTime desc',
    fields:
      'nextPageToken,files(id,name,mimeType,size,modifiedTime,webViewLink,webContentLink,thumbnailLink,iconLink,parents,starred)',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  if (options.pageToken) {
    params.set('pageToken', options.pageToken);
  }

  return driveFetch<{ files: DriveApiFile[]; nextPageToken?: string }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`
  );
}

export async function getDriveFolderMetadata(folderId: string): Promise<DriveApiFile | null> {
  const cleanId = folderId.trim();
  if (!cleanId || cleanId === 'root' || cleanId === 'all-drive') return null;
  const params = new URLSearchParams({
    fields: 'id,name,mimeType,parents,webViewLink',
    supportsAllDrives: 'true',
  });
  return driveFetch<DriveApiFile>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cleanId)}?${params.toString()}`
  );
}

export async function getDriveAboutDirect(): Promise<DriveAboutInfo> {
  return driveFetch<DriveAboutInfo>(
    'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress,photoLink),storageQuota(limit,usage,usageInDrive)'
  );
}

export async function createDriveFolderDirect(
  folderName: string,
  parentFolderId?: string
): Promise<DriveApiFile> {
  const metadata: Record<string, unknown> = {
    name: folderName.trim(),
    mimeType: 'application/vnd.google-apps.folder',
  };
  const cleanParent = parentFolderId?.trim();
  if (cleanParent && cleanParent !== 'all-drive') {
    metadata.parents = [cleanParent];
  }

  return driveFetch<DriveApiFile>(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,modifiedTime,webViewLink,parents&supportsAllDrives=true',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metadata),
    }
  );
}

export async function uploadDriveFileDirect(
  file: File,
  parentFolderId?: string
): Promise<DriveApiFile> {
  const token = requireToken();
  const metadata: Record<string, unknown> = {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
  };
  const cleanParent = parentFolderId?.trim();
  if (cleanParent && cleanParent !== 'all-drive') {
    metadata.parents = [cleanParent];
  }

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file);

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,size,modifiedTime,webViewLink,webContentLink,thumbnailLink,parents',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    }
  );

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new DriveAuthRequiredError('สิทธิ์การเชื่อมต่อ Google Drive หมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง');
  }

  if (!response.ok) {
    let errDetail = `HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) errDetail = errBody.error.message;
    } catch {
      // ignore
    }
    throw new Error(`อัปโหลดขึ้น Google Drive ไม่สำเร็จ: ${errDetail}`);
  }

  return (await response.json()) as DriveApiFile;
}

export async function renameDriveFileDirect(
  fileId: string,
  newName: string
): Promise<DriveApiFile> {
  return driveFetch<DriveApiFile>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
      fileId
    )}?supportsAllDrives=true&fields=id,name,mimeType,size,modifiedTime,webViewLink,thumbnailLink`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newName.trim() }),
    }
  );
}

export async function deleteDriveFileDirect(
  fileId: string,
  permanent = false
): Promise<void> {
  if (permanent) {
    await driveFetch<void>(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
      {
        method: 'DELETE',
      }
    );
    return;
  }

  await driveFetch<DriveApiFile>(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ trashed: true }),
    }
  );
}

interface RawDriveActivityResponse {
  activities?: Array<{
    timestamp?: string;
    timeRange?: { endTime?: string };
    primaryActionDetail?: Record<string, unknown>;
    targets?: Array<{
      driveItem?: { name?: string; title?: string };
    }>;
    actors?: Array<{
      user?: { knownUser?: { isCurrentUser?: boolean; personName?: string } };
    }>;
  }>;
}

function formatActivityActionLabel(detail?: Record<string, unknown>): string {
  if (!detail) return 'อัปเดตไฟล์';
  if ('create' in detail) return 'สร้างไฟล์/โฟลเดอร์';
  if ('edit' in detail) return 'แก้ไขไฟล์';
  if ('move' in detail) return 'ย้ายตำแหน่ง';
  if ('rename' in detail) return 'เปลี่ยนชื่อ';
  if ('delete' in detail) return 'ลบไฟล์';
  if ('restore' in detail) return 'กู้คืนไฟล์';
  if ('permissionChange' in detail) return 'เปลี่ยนสิทธิ์การแชร์';
  if ('comment' in detail) return 'แสดงความคิดเห็น';
  return 'ดำเนินการบน Drive';
}

export async function listDriveActivityDirect(folderId?: string): Promise<DriveActivityEntry[]> {
  const body: Record<string, unknown> = {
    pageSize: 12,
  };
  const cleanFolder = folderId?.trim();
  if (cleanFolder && cleanFolder !== 'root' && cleanFolder !== 'all-drive') {
    body.ancestorName = `items/${cleanFolder}`;
  }

  const data = await driveFetch<RawDriveActivityResponse>(
    'https://driveactivity.googleapis.com/v2/activity:query',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    }
  );

  return (data.activities ?? []).map((act) => {
    const firstTarget = act.targets?.[0]?.driveItem;
    const firstActor = act.actors?.[0]?.user?.knownUser;
    return {
      timestamp: act.timestamp || act.timeRange?.endTime || '',
      actionLabel: formatActivityActionLabel(act.primaryActionDetail),
      targetTitle: firstTarget?.title || 'ไฟล์ใน Google Drive',
      targetName: firstTarget?.name,
      actorLabel: firstActor?.isCurrentUser ? 'คุณ (เจ้าของบัญชี)' : 'ผู้ร่วมแก้ไข',
    };
  });
}

export function renderGoogleSignInButtonHtml(
  buttonId: string,
  label = 'Sign in with Google',
  disabled = false
): string {
  return `<button type="button" id="${buttonId}" ${disabled ? 'disabled' : ''} class="gsi-material-button inline-flex items-center justify-center rounded-md border border-[#747775] bg-white px-3.5 py-2 text-sm font-medium text-[#1F1F1F] shadow-xs transition hover:bg-[#F8FAFD] hover:shadow-sm disabled:opacity-60">
    <span class="gsi-material-button-content-wrapper flex items-center gap-2.5">
      <span class="gsi-material-button-icon block h-5 w-5 shrink-0" aria-hidden="true">
        <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style="display:block;width:20px;height:20px;">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
          <path fill="none" d="M0 0h48v48H0z"></path>
        </svg>
      </span>
      <span class="gsi-material-button-contents whitespace-nowrap">${label}</span>
    </span>
  </button>`;
}
