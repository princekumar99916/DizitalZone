import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MovieItem } from '../shared/types.ts';
import { PosterImage } from './PosterImage.tsx';

interface PosterCarouselProps {
  movies: MovieItem[];
  onSelectMovie: (slug: string) => void;
}

export function PosterCarousel({ movies, onSelectMovie }: PosterCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (movies.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const offset = Math.max(320, el.clientWidth * 0.7);
    el.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-label="Featured releases strip"
      className="relative bg-[#06070a] border-b border-white/[0.07] overflow-hidden"
    >
      <button
        type="button"
        onClick={() => scrollByAmount('left')}
        aria-label="Scroll featured posters left"
        className="hidden sm:flex items-center justify-center absolute left-2 top-1/2 -translate-y-1/2 z-20 h-10 w-8 rounded-md bg-black/75 backdrop-blur-md text-white hover:bg-[#f5b942] hover:text-[#08090d] transition-colors border border-white/15"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <div
        ref={scrollRef}
        className="flex items-stretch gap-2 overflow-x-auto no-scrollbar px-2 py-2.5"
      >
        {movies.map((movie) => (
          <button
            key={movie.id}
            type="button"
            onClick={() => onSelectMovie(movie.slug)}
            aria-label={`Open ${movie.title} (${movie.year})`}
            className="group relative shrink-0 w-[108px] sm:w-[124px] aspect-[2/3] rounded-md overflow-hidden bg-[#11131a] border border-white/[0.08] hover:border-[#f5b942]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942]"
          >
            <PosterImage
              src={movie.posterUrl}
              alt={movie.title}
              title={movie.title}
              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-2 text-left opacity-0 group-hover:opacity-100 transition-opacity duration-150">
              <p className="text-[11px] font-semibold text-white truncate">{movie.title}</p>
            </div>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => scrollByAmount('right')}
        aria-label="Scroll featured posters right"
        className="hidden sm:flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 z-20 h-10 w-8 rounded-md bg-black/75 backdrop-blur-md text-white hover:bg-[#f5b942] hover:text-[#08090d] transition-colors border border-white/15"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </section>
  );
}
