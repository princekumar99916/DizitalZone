import { ChevronLeft, ChevronRight, Flame, RotateCcw } from 'lucide-react';
import type { MovieItem } from '../shared/types.ts';
import { PosterImage } from './PosterImage.tsx';

interface MovieGridProps {
  sectionTitle: string;
  movies: MovieItem[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onSelectMovie: (slug: string) => void;
  onPageChange: (page: number) => void;
}

export function MovieGrid({
  sectionTitle,
  movies,
  totalItems,
  currentPage,
  totalPages,
  hasActiveFilters,
  onResetFilters,
  onSelectMovie,
  onPageChange,
}: MovieGridProps) {
  const pageNumbers: number[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - currentPage) <= 1) {
      pageNumbers.push(i);
    }
  }

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6" aria-label={sectionTitle}>
      {/* Editorial Section Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5 mb-6">
        <div className="flex items-center gap-2.5">
          <Flame className="h-5 w-5 text-[#f5b942]" aria-hidden="true" />
          <h1 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight [text-wrap:balance]">
            {sectionTitle}
          </h1>
          <span className="text-xs font-medium text-zinc-400 tabular-nums ml-1">
            ({totalItems} {totalItems === 1 ? 'title' : 'titles'})
          </span>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f5b942] hover:text-white transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Empty State */}
      {movies.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#11131a] py-16 px-6 text-center">
          <p className="font-display text-lg font-semibold text-white mb-2">
            No matching releases found
          </p>
          <p className="text-sm text-zinc-400 max-w-md mx-auto mb-5">
            Try clearing your search or category filter, or request this title on the Movie Request Page.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 rounded-md bg-[#e11d48] text-white text-sm font-semibold hover:bg-[#be123c] transition-colors"
          >
            Show All Releases
          </button>
        </div>
      ) : (
        <>
          {/* 5-Column Poster Catalog Grid */}
          <ul className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {movies.map((movie) => (
              <li key={movie.id} className="flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectMovie(movie.slug)}
                  aria-label={movie.releaseDisplayTitle}
                  className="group text-left flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942] rounded-lg"
                >
                  <div className="relative w-full aspect-[2/3] overflow-hidden rounded-lg bg-[#11131a] border border-white/[0.08] group-hover:border-[#f5b942]/55 group-hover:-translate-y-1 group-hover:shadow-[0_14px_32px_-10px_rgba(0,0,0,0.8)] transition-all duration-200">
                    <PosterImage
                      src={movie.posterUrl}
                      alt={movie.title}
                      title={movie.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-60 group-hover:opacity-90 transition-opacity"
                    />
                  </div>
                  <p className="mt-2.5 text-[13px] leading-snug font-medium text-zinc-100 group-hover:text-[#f5b942] transition-colors line-clamp-3">
                    {movie.releaseDisplayTitle}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500 tabular-nums truncate w-full">
                    {movie.year} · {movie.format} · {movie.qualityTags.slice(0, 2).join(' / ')}
                  </p>
                </button>
              </li>
            ))}
          </ul>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Catalog Pagination"
              className="mt-10 flex flex-wrap items-center justify-center gap-2"
            >
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-[#11131a] border border-white/[0.08] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>

              {pageNumbers.map((num, index) => {
                const prev = pageNumbers[index - 1];
                const showEllipsis = prev !== undefined && num - prev > 1;
                return (
                  <span key={num} className="inline-flex items-center gap-2">
                    {showEllipsis && <span className="text-zinc-500 px-1">...</span>}
                    <button
                      type="button"
                      onClick={() => onPageChange(num)}
                      aria-current={num === currentPage ? 'page' : undefined}
                      className={`min-w-[36px] h-9 px-3 rounded-md text-xs font-semibold tabular-nums transition-colors ${
                        num === currentPage
                          ? 'bg-[#f5b942] text-[#08090d]'
                          : 'bg-[#11131a] border border-white/[0.08] text-zinc-200 hover:bg-white/[0.08]'
                      }`}
                    >
                      {num}
                    </button>
                  </span>
                );
              })}

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-[#11131a] border border-white/[0.08] text-xs font-medium text-zinc-200 hover:bg-white/[0.08] disabled:opacity-40 disabled:pointer-events-none"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
