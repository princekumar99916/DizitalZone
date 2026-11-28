import type { MovieItem } from '../shared/types.ts';

export interface CatalogFilterOptions {
  category?: string;
  genre?: string;
  quality?: string;
  only4K?: boolean;
  search?: string;
}

export function slugifyTitle(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return cleaned || `release-${Date.now()}`;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeImageSource(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) {
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed);
  }
  return isSafeHttpUrl(trimmed);
}

export function isValidEmail(rawEmail: string): boolean {
  const trimmed = rawEmail.trim();
  if (trimmed.length < 5 || trimmed.length > 160) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function filterMovies(movies: MovieItem[], options: CatalogFilterOptions): MovieItem[] {
  const category = options.category?.trim().toLowerCase() || '';
  const genre = options.genre?.trim().toLowerCase() || '';
  const quality = options.quality?.trim().toLowerCase() || '';
  const search = options.search?.trim().toLowerCase() || '';

  return movies.filter((movie) => {
    if (options.only4K && !movie.is4K) {
      return false;
    }

    if (category && category !== 'all' && category !== 'home') {
      const matchesCat = movie.categories.some((c) => c.toLowerCase() === category);
      if (!matchesCat) return false;
    }

    if (genre && genre !== 'all') {
      const matchesGenre = movie.genres.some((g) => g.toLowerCase() === genre);
      if (!matchesGenre) return false;
    }

    if (quality && quality !== 'all') {
      const matchesQuality =
        movie.qualityTags.some((q) => q.toLowerCase() === quality) ||
        movie.downloads.some((d) => d.quality.toLowerCase().includes(quality));
      if (!matchesQuality) return false;
    }

    if (search) {
      const haystack = [
        movie.title,
        movie.releaseDisplayTitle,
        String(movie.year),
        movie.director,
        movie.cast,
        movie.format,
        ...movie.categories,
        ...movie.genres,
        ...movie.languages,
        ...movie.qualityTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }

    return true;
  });
}

export function paginateMovies(
  movies: MovieItem[],
  page: number,
  perPage: number,
): { items: MovieItem[]; currentPage: number; totalPages: number; totalItems: number } {
  const safePerPage = Math.max(1, Math.floor(perPage) || 15);
  const totalItems = movies.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePerPage));
  const currentPage = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (currentPage - 1) * safePerPage;
  return {
    items: movies.slice(start, start + safePerPage),
    currentPage,
    totalPages,
    totalItems,
  };
}
