import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITY_ROOT_FOLDER_ID,
  extractRawAlbumsPayload,
  getDriveFolderUrl,
  getDriveImageUrl,
  normalizeActivityAlbums,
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
