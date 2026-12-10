import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITY_ROOT_FOLDER_ID,
  extractRawAlbumsPayload,
  fetchDriveActivityAlbums,
  getDriveFolderUrl,
  getDriveImageUrl,
  isAppsScriptDevUrl,
  normalizeActivityAlbums,
  parseJsonTextSafe,
  pickRandomAlbumCovers,
} from './driveAlbums';

test('getDriveImageUrl formats Drive file IDs as thumbnail URLs and preserves http/https URLs', () => {
  assert.equal(getDriveImageUrl(''), '');
  assert.equal(
    getDriveImageUrl('1AbCdEfGhIjK'),
    'https://drive.google.com/thumbnail?id=1AbCdEfGhIjK&sz=w800'
  );
  assert.equal(
    getDriveImageUrl('https://example.com/photo.jpg'),
    'https://example.com/photo.jpg'
  );
  assert.equal(
    getDriveFolderUrl(),
    `https://drive.google.com/drive/folders/${ACTIVITY_ROOT_FOLDER_ID}`
  );
});

test('normalizeActivityAlbums normalizes diverse album payloads and preserves existing covers when valid', () => {
  const prev = [
    {
      id: 'folder-1',
      name: 'กิจกรรมวันครู',
      url: 'https://drive.google.com/drive/folders/folder-1',
      images: ['img-a', 'img-b'],
      count: 2,
      cover: 'img-b',
    },
  ];

  const normalized = normalizeActivityAlbums(
    [
      {
        folderId: 'folder-1',
        folderName: 'กิจกรรมวันครู 2569',
        photos: [{ id: 'img-a' }, { fileId: 'img-b' }, { id: 'img-c' }],
      },
      {
        id: 'folder-2',
        title: 'ค่ายพัฒนาผู้เรียน',
        coverId: 'img-x',
      },
    ],
    prev
  );

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].id, 'folder-1');
  assert.equal(normalized[0].name, 'กิจกรรมวันครู 2569');
  assert.equal(normalized[0].cover, 'img-b');
  assert.equal(normalized[0].count, 3);
  assert.equal(normalized[1].cover, 'img-x');
  assert.equal(
    normalized[1].url,
    'https://drive.google.com/drive/folders/folder-2'
  );
});

test('pickRandomAlbumCovers picks a different cover when multiple images exist', () => {
  const albums = [
    {
      id: 'f1',
      name: 'อัลบั้ม 1',
      url: 'https://drive.google.com/drive/folders/f1',
      images: ['img-1', 'img-2'],
      count: 2,
      cover: 'img-1',
    },
  ];
  const randomized = pickRandomAlbumCovers(albums);
  assert.equal(randomized[0].cover, 'img-2');
});

test('extractRawAlbumsPayload handles albums, folders, activityAlbums, and top-level arrays', () => {
  assert.deepEqual(extractRawAlbumsPayload({ albums: [{ id: '1' }] }), [{ id: '1' }]);
  assert.deepEqual(extractRawAlbumsPayload({ folders: [{ id: '2' }] }), [{ id: '2' }]);
  assert.deepEqual(extractRawAlbumsPayload({ activityAlbums: [{ id: '3' }] }), [{ id: '3' }]);
  assert.deepEqual(extractRawAlbumsPayload([{ id: '4' }]), [{ id: '4' }]);
  assert.equal(extractRawAlbumsPayload({ ok: false }), null);
});

test('parseJsonTextSafe and isAppsScriptDevUrl handle HTML payloads and /dev endpoints safely', () => {
  assert.equal(parseJsonTextSafe('<html><head><title>404</title></head></html>'), null);
  assert.equal(parseJsonTextSafe('   '), null);
  assert.equal(parseJsonTextSafe('{not valid json'), null);
  assert.deepEqual(parseJsonTextSafe('{"ok":true,"albums":[]}'), { ok: true, albums: [] });

  assert.equal(
    isAppsScriptDevUrl('https://script.google.com/macros/s/AKfycby123/dev'),
    true
  );
  assert.equal(
    isAppsScriptDevUrl('https://script.google.com/macros/s/AKfycby123/exec'),
    false
  );
});

test('fetchDriveActivityAlbums handles /dev URLs and HTML proxy responses without throwing SyntaxError', async () => {
  const origWindow = (globalThis as Record<string, unknown>).window;
  const origDocument = (globalThis as Record<string, unknown>).document;
  const origFetch = globalThis.fetch;

  (globalThis as Record<string, unknown>).window = {};
  (globalThis as Record<string, unknown>).document = {
    head: { appendChild: () => undefined },
    createElement: () => ({}),
  };

  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    return new Response('<html><head><title>Error</title></head><body>HTML</body></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });
  }) as typeof fetch;

  try {
    const devAuto = await fetchDriveActivityAlbums(
      'https://script.google.com/macros/s/AKfycby123/dev',
      ACTIVITY_ROOT_FOLDER_ID,
      { manual: false }
    );
    assert.equal(devAuto, null);
    assert.equal(fetchCalls, 0);

    await assert.rejects(
      () =>
        fetchDriveActivityAlbums(
          'https://script.google.com/macros/s/AKfycby123/dev',
          ACTIVITY_ROOT_FOLDER_ID,
          { manual: true }
        ),
      /โหมดทดสอบ \(\/dev\)/
    );

    const htmlAuto = await fetchDriveActivityAlbums(
      'https://script.google.com/macros/s/AKfycby123/exec',
      ACTIVITY_ROOT_FOLDER_ID,
      { manual: false }
    );
    assert.equal(htmlAuto, null);

    await assert.rejects(
      () =>
        fetchDriveActivityAlbums(
          'https://script.google.com/macros/s/AKfycby123/exec',
          ACTIVITY_ROOT_FOLDER_ID,
          { manual: true }
        ),
      /ไม่ได้ส่งข้อมูล JSON/
    );
  } finally {
    (globalThis as Record<string, unknown>).window = origWindow;
    (globalThis as Record<string, unknown>).document = origDocument;
    globalThis.fetch = origFetch;
  }
});
