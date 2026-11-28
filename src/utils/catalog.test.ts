import test from 'node:test';
import assert from 'node:assert/strict';
import type { MovieItem } from '../shared/types.ts';
import {
  filterMovies,
  isSafeHttpUrl,
  isSafeImageSource,
  isValidEmail,
  paginateMovies,
  slugifyTitle,
} from './catalog.ts';

function makeMovie(overrides: Partial<MovieItem> = {}): MovieItem {
  return {
    id: 'm1',
    slug: 'crimson-meridian-2026',
    title: 'Crimson Meridian',
    releaseDisplayTitle:
      'Crimson Meridian (2026) WEB-DL [Hindi & English] 4K 1080p 720p Dual Audio | Full Movie',
    year: 2026,
    posterUrl: '/src/assets/images/poster_crimson_meridian_1795784917526.jpg',
    screenshots: [],
    categories: ['Hollywood', 'Hindi Dubbed'],
    genres: ['Action', 'Thriller'],
    languages: ['Hindi', 'English'],
    qualityTags: ['4K', '1080p', '720p'],
    format: 'WEB-DL',
    runtime: '2h 14m',
    rating: '8.4',
    director: 'A. Sharma',
    cast: 'R. Kapoor, E. Vance',
    synopsis: 'An intelligence analyst uncovers a cross-border signal relay.',
    featuredInCarousel: true,
    is4K: true,
    downloads: [
      {
        id: 'd1',
        label: '4K 2160p HEVC [4.2 GB]',
        server: 'Direct Server 1',
        quality: '4K',
        size: '4.2 GB',
        url: 'https://example.com/dl/4k',
      },
    ],
    downloadCount: 0,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

test('slugifyTitle normalizes movie titles cleanly', () => {
  assert.equal(slugifyTitle('Crimson Meridian (2026) 4K!'), 'crimson-meridian-2026-4k');
  assert.equal(slugifyTitle('  Hello   World  '), 'hello-world');
});

test('isSafeHttpUrl rejects javascript and data schemes while allowing http/https/local paths', () => {
  assert.equal(isSafeHttpUrl('https://princehub.example/file.mkv'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000/download'), true);
  assert.equal(isSafeHttpUrl('/uploads/poster.png'), true);
  assert.equal(isSafeHttpUrl('//evil.example/x'), false);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
});

test('isSafeImageSource allows safe base64 image URIs and blocks SVG/script URIs', () => {
  assert.equal(isSafeImageSource('data:image/png;base64,AAAA'), true);
  assert.equal(isSafeImageSource('data:image/svg+xml;base64,AAAA'), false);
  assert.equal(isSafeImageSource('javascript:alert(1)'), false);
});

test('filterMovies filters by category, genre, 4K flag, and search query', () => {
  const movies = [
    makeMovie({ id: '1', title: 'Crimson Meridian', is4K: true, categories: ['Hollywood'] }),
    makeMovie({
      id: '2',
      title: 'Shadow of Jaipur',
      releaseDisplayTitle: 'Shadow of Jaipur (2026) Hindi 1080p',
      is4K: false,
      categories: ['Bollywood'],
      genres: ['Drama', 'Mystery'],
      qualityTags: ['1080p', '720p'],
    }),
  ];

  assert.equal(filterMovies(movies, { only4K: true }).length, 1);
  assert.equal(filterMovies(movies, { category: 'Bollywood' }).length, 1);
  assert.equal(filterMovies(movies, { genre: 'Mystery' })[0].id, '2');
  assert.equal(filterMovies(movies, { search: 'jaipur' })[0].id, '2');
  assert.equal(filterMovies(movies, { search: 'nonexistent' }).length, 0);
});

test('paginateMovies clamps out-of-range page numbers and slices accurately', () => {
  const items = Array.from({ length: 12 }, (_, idx) => makeMovie({ id: `m-${idx + 1}` }));
  const page1 = paginateMovies(items, 1, 5);
  assert.equal(page1.items.length, 5);
  assert.equal(page1.totalPages, 3);
  assert.equal(page1.currentPage, 1);

  const page3 = paginateMovies(items, 99, 5);
  assert.equal(page3.currentPage, 3);
  assert.equal(page3.items.length, 2);
});

test('isValidEmail accepts standard emails and rejects missing or malformed addresses', () => {
  assert.equal(isValidEmail('prince@dizitalzone.com'), true);
  assert.equal(isValidEmail('user.name+1@gmail.com'), true);
  assert.equal(isValidEmail(''), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('user@domain'), false);
});
