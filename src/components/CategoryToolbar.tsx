import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Film, Home, Search, X } from 'lucide-react';
import type { SiteSettings } from '../shared/types.ts';

interface CategoryToolbarProps {
  settings: SiteSettings;
  activeCategory: string;
  activeGenre: string;
  activeQuality: string;
  only4K: boolean;
  searchQuery: string;
  onSelectHome: () => void;
  onToggle4K: () => void;
  onSelectCategory: (cat: string) => void;
  onSelectGenre: (genre: string) => void;
  onSelectQuality: (quality: string) => void;
  onSearchChange: (q: string) => void;
}

const QUALITY_OPTIONS = ['4K', '1080p', '720p', '480p'];

export function CategoryToolbar({
  settings,
  activeCategory,
  activeGenre,
  activeQuality,
  only4K,
  searchQuery,
  onSelectHome,
  onToggle4K,
  onSelectCategory,
  onSelectGenre,
  onSelectQuality,
  onSearchChange,
}: CategoryToolbarProps) {
  const [genreOpen, setGenreOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setGenreOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const isHomeActive = !only4K && !activeCategory && !activeGenre && !activeQuality;

  return (
    <div ref={toolbarRef} className="bg-[#0d0f15] border-b border-white/[0.08]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Featured Champagne-Gold 4K Movies Button */}
          <button
            type="button"
            onClick={onToggle4K}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
              only4K
                ? 'bg-white text-[#08090d]'
                : 'bg-[#f5b942] text-[#08090d] hover:bg-[#fbca65]'
            }`}
          >
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{settings.featuredButtonLabel}</span>
          </button>

          {/* Home Button */}
          <button
            type="button"
            onClick={onSelectHome}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              isHomeActive
                ? 'bg-white/[0.1] text-white'
                : 'text-zinc-300 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Home className="h-3.5 w-3.5 text-[#f5b942]" aria-hidden="true" />
            <span>Home</span>
          </button>

          {/* Dynamic Categories */}
          {settings.categories.map((cat) => {
            const active = activeCategory.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(active ? '' : cat)}
                className={`px-3 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#e11d48] text-white'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                {cat}
              </button>
            );
          })}

          {/* Genres Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setGenreOpen((o) => !o);
                setMoreOpen(false);
              }}
              aria-expanded={genreOpen}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeGenre
                  ? 'bg-[#e11d48] text-white'
                  : 'text-zinc-300 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <span>{activeGenre || 'Genres'}</span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {genreOpen && (
              <div className="absolute left-0 mt-1.5 w-48 rounded-lg bg-[#151822] border border-white/[0.12] shadow-2xl z-30 py-1.5 grid grid-cols-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectGenre('');
                    setGenreOpen(false);
                  }}
                  className="text-left px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/[0.08] hover:text-white"
                >
                  All Genres
                </button>
                {settings.genres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => {
                      onSelectGenre(genre);
                      setGenreOpen(false);
                    }}
                    className={`text-left px-3.5 py-2 text-xs transition-colors ${
                      activeGenre === genre
                        ? 'bg-[#e11d48] text-white font-semibold'
                        : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quality / More Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setMoreOpen((o) => !o);
                setGenreOpen(false);
              }}
              aria-expanded={moreOpen}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeQuality
                  ? 'bg-[#e11d48] text-white'
                  : 'text-zinc-300 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <span>{activeQuality ? `Quality: ${activeQuality}` : 'More'}</span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            {moreOpen && (
              <div className="absolute left-0 mt-1.5 w-44 rounded-lg bg-[#151822] border border-white/[0.12] shadow-2xl z-30 py-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectQuality('');
                    setMoreOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs text-zinc-300 hover:bg-white/[0.08] hover:text-white"
                >
                  All Qualities
                </button>
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => {
                      onSelectQuality(q);
                      setMoreOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors ${
                      activeQuality === q
                        ? 'bg-[#e11d48] text-white font-semibold'
                        : 'text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    {q} Releases
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Integrated Obsidian Search Input */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="relative w-full sm:w-64 lg:w-72 shrink-0"
          role="search"
        >
          <label htmlFor="catalog-search" className="sr-only">
            Search movies and web series
          </label>
          <input
            id="catalog-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search titles, genres, years..."
            className="w-full h-10 pl-3.5 pr-9 rounded-md bg-[#161923] border border-white/[0.12] text-white placeholder:text-zinc-400 text-sm font-medium focus:outline-none focus:border-[#f5b942] focus:bg-[#1a1e2a] transition-colors"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <Search
              className="h-4 w-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          )}
        </form>
      </div>
    </div>
  );
}
