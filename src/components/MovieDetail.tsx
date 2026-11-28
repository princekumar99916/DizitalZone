import { useState } from 'react';
import { ArrowLeft, Download, ExternalLink, Film, Flag, Server, Star } from 'lucide-react';
import { motion } from 'motion/react';
import type { DownloadLink, MovieItem } from '../shared/types.ts';
import { isSafeHttpUrl } from '../utils/catalog.ts';
import { PosterImage } from './PosterImage.tsx';

interface MovieDetailProps {
  movie: MovieItem;
  relatedMovies: MovieItem[];
  onBack: () => void;
  onSelectMovie: (slug: string) => void;
  onTrackDownload: (movieId: string) => void;
  onReportIssue: (movieTitle: string) => void;
}

export function MovieDetail({
  movie,
  relatedMovies,
  onBack,
  onSelectMovie,
  onTrackDownload,
  onReportIssue,
}: MovieDetailProps) {
  const [activeNotice, setActiveNotice] = useState<string | null>(null);

  const handleDownloadClick = (link: DownloadLink) => {
    onTrackDownload(movie.id);
    if (!isSafeHttpUrl(link.url)) {
      setActiveNotice('This link is currently unavailable.');
      return;
    }
    setActiveNotice(`Starting download from ${link.server} (${link.quality})...`);
    window.setTimeout(() => setActiveNotice(null), 3500);
  };

  return (
    <article className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7">
      {/* Breadcrumb Back Action */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-[#f5b942] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Latest Releases</span>
        </button>

        <div className="text-xs text-zinc-400 flex items-center gap-2">
          <span>{movie.categories.join(' / ') || 'Catalog'}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{movie.year}</span>
        </div>
      </div>

      {/* Main Details Panel */}
      <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-5 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-7 items-start">
          {/* Poster Column */}
          <div>
            <div className="aspect-[2/3] w-full max-w-[280px] mx-auto rounded-lg overflow-hidden border border-white/[0.12] bg-[#08090d]">
              <PosterImage
                src={movie.posterUrl}
                alt={movie.title}
                title={movie.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-zinc-300 bg-[#0a0c11] border border-white/[0.08] rounded-lg p-3.5">
              <div>
                <span className="block text-zinc-500">Rating</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#f5b942] tabular-nums mt-0.5">
                  <Star className="h-3.5 w-3.5 fill-[#f5b942]" aria-hidden="true" />
                  {movie.rating || '8.0'} / 10
                </span>
              </div>
              <div>
                <span className="block text-zinc-500">Downloads</span>
                <span className="font-semibold text-white tabular-nums mt-0.5 block">
                  {(movie.downloadCount || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Info & Synopsis Column */}
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance]">
              {movie.releaseDisplayTitle}
            </h1>

            {/* Unboxed Metadata Row */}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-zinc-300">
              <span className="font-semibold text-[#f5b942] tabular-nums">{movie.year}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>{movie.format}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="tabular-nums">{movie.runtime}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span>{movie.languages.join(', ') || 'Hindi / English'}</span>
            </div>

            {/* Structured Release Specifications */}
            <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm border-y border-white/[0.08] py-4">
              <div>
                <dt className="text-xs text-zinc-400">Title</dt>
                <dd className="text-zinc-100 font-medium">{movie.title}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-400">Genres</dt>
                <dd className="text-zinc-100 font-medium">{movie.genres.join(', ') || 'Drama'}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-400">Director</dt>
                <dd className="text-zinc-100 font-medium">{movie.director || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-400">Quality Formats</dt>
                <dd className="text-zinc-100 font-medium font-mono text-xs pt-0.5">
                  {movie.qualityTags.join(' / ')}
                </dd>
              </div>
              {movie.cast && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-zinc-400">Cast</dt>
                  <dd className="text-zinc-200">{movie.cast}</dd>
                </div>
              )}
            </dl>

            {/* Synopsis */}
            <div className="mt-5">
              <h2 className="font-display text-base font-semibold text-white mb-1.5">Storyline</h2>
              <p className="text-sm leading-relaxed text-zinc-300">
                {movie.synopsis || 'Synopsis will be updated shortly by the administrator.'}
              </p>
            </div>
          </div>
        </div>

        {/* Screenshots Gallery if additional screenshots exist */}
        {movie.screenshots.length > 1 && (
          <div className="mt-8 pt-6 border-t border-white/[0.08]">
            <h2 className="font-display text-base font-semibold text-white mb-3 flex items-center gap-2">
              <Film className="h-4 w-4 text-[#f5b942]" aria-hidden="true" />
              <span>Preview Frames</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {movie.screenshots.map((shot, idx) => (
                <div key={`${shot}-${idx}`} className="rounded-lg overflow-hidden border border-white/[0.08] bg-[#08090d]">
                  <PosterImage
                    src={shot}
                    alt={`${movie.title} screenshot ${idx + 1}`}
                    className="w-full h-56 object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Styled & Animated Download Links Section — Dizital Server From India */}
        <div className="mt-8 pt-6 border-t border-white/[0.08]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Download className="h-5 w-5 text-[#e11d48]" aria-hidden="true" />
                <span>Download Links</span>
              </h2>
              <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-[#f5b942]" aria-hidden="true" />
                <span>Direct high-speed download from <strong className="text-zinc-200">Dizital Server — India</strong></span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              {activeNotice && (
                <span className="text-xs font-medium text-[#f5b942]">{activeNotice}</span>
              )}
              <button
                type="button"
                onClick={() => onReportIssue(`${movie.title} (${movie.year})`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/[0.12] bg-[#0a0c11] hover:border-[#e11d48] text-xs font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap"
              >
                <Flag className="h-3.5 w-3.5 text-[#e11d48]" aria-hidden="true" />
                <span>Report Issue</span>
              </button>
            </div>
          </div>

          {movie.downloads.length === 0 ? (
            <div className="rounded-lg bg-[#0a0c11] border border-white/[0.08] p-5 text-center text-sm text-zinc-400">
              Download mirrors are being prepared. Check back soon or request on the Movie Request Page.
            </div>
          ) : (
            <div className="space-y-3">
              {movie.downloads.map((link, idx) => {
                const safeHref = isSafeHttpUrl(link.url) ? link.url : '#';
                return (
                  <motion.div
                    key={link.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-white/[0.08] bg-gradient-to-r from-[#0a0c12] via-[#121520] to-[#0a0c12] px-4 sm:px-5 py-4 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#f5b942]/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-semibold text-white truncate group-hover:text-[#f5b942] transition-colors">
                        {link.label}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-zinc-300 font-medium">
                          From {link.server || 'Dizital Server (India)'}
                        </span>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className="font-mono font-semibold text-[#f5b942]">{link.quality}</span>
                        <span aria-hidden="true" className="text-zinc-600">·</span>
                        <span className="font-mono tabular-nums text-zinc-300">{link.size}</span>
                      </p>
                    </div>

                    <motion.a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleDownloadClick(link)}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="group/btn relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-md bg-gradient-to-r from-[#e11d48] to-[#be123c] hover:from-[#f43f5e] hover:to-[#e11d48] text-white text-xs sm:text-sm font-bold whitespace-nowrap shadow-lg shadow-[#e11d48]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942] shrink-0"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full group-hover/btn:translate-x-full transition-transform duration-500 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                      />
                      <Download
                        className="h-4 w-4 transition-transform duration-150 group-hover/btn:translate-y-0.5"
                        aria-hidden="true"
                      />
                      <span>Download Now</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
                    </motion.a>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Related Releases */}
      {relatedMovies.length > 0 && (
        <section className="mt-8" aria-label="More Releases">
          <h2 className="font-display text-lg font-bold text-white mb-4">More Releases You May Like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {relatedMovies.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMovie(item.slug)}
                className="group text-left flex flex-col"
              >
                <div className="aspect-[2/3] w-full rounded-lg overflow-hidden border border-white/[0.08] bg-[#11131a] group-hover:border-[#f5b942]/60 transition-colors">
                  <PosterImage
                    src={item.posterUrl}
                    alt={item.title}
                    title={item.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <p className="mt-2 text-xs font-medium text-zinc-200 group-hover:text-[#f5b942] line-clamp-2">
                  {item.releaseDisplayTitle}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
