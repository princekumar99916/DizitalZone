import { useEffect, useMemo, useState } from 'react';
import type { ActiveRoute, PublicSiteData } from './shared/types.ts';
import { filterMovies, paginateMovies } from './utils/catalog.ts';
import { TopBar } from './components/TopBar.tsx';
import { PosterCarousel } from './components/PosterCarousel.tsx';
import { CategoryToolbar } from './components/CategoryToolbar.tsx';
import { NoticeBanners } from './components/NoticeBanners.tsx';
import { MovieGrid } from './components/MovieGrid.tsx';
import { MovieDetail } from './components/MovieDetail.tsx';
import { StaticPages } from './components/StaticPages.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';
import { Footer } from './components/Footer.tsx';

export default function App() {
  const [siteData, setSiteData] = useState<PublicSiteData | null>(null);
  const [loadError, setLoadError] = useState('');

  // Navigation & Filters
  const [route, setRoute] = useState<ActiveRoute>({ view: 'home' });
  const [activeCategory, setActiveCategory] = useState('');
  const [activeGenre, setActiveGenre] = useState('');
  const [activeQuality, setActiveQuality] = useState('');
  const [only4K, setOnly4K] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Admin session held strictly in memory
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState('PRINCE');

  // Initial fetch + Real-time Server-Sent Events subscription for multi-device instant updates
  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const res = await fetch('/api/site');
        if (!res.ok) throw new Error('Failed to load catalog');
        const data = (await res.json()) as PublicSiteData;
        if (active) {
          setSiteData(data);
          setLoadError('');
        }
      } catch {
        if (active) {
          setLoadError('Unable to reach server. Retrying connection...');
        }
      }
    };

    void loadInitial();

    const eventSource = new EventSource('/api/events');
    const handleSiteUpdate = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as PublicSiteData;
        if (active && parsed && parsed.settings && Array.isArray(parsed.movies)) {
          setSiteData(parsed);
          setLoadError('');
        }
      } catch {
        // Ignore malformed SSE frame
      }
    };

    eventSource.addEventListener('site-update', handleSiteUpdate as EventListener);

    return () => {
      active = false;
      eventSource.removeEventListener('site-update', handleSiteUpdate as EventListener);
      eventSource.close();
    };
  }, []);

  // Sync browser document title with Admin-edited brandName
  useEffect(() => {
    if (siteData?.settings) {
      document.title = `${siteData.settings.brandName}${siteData.settings.brandAccent} – Download 4K & HD Movies & Web Series`;
    }
  }, [siteData?.settings]);

  const navigate = (next: ActiveRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetFilters = () => {
    setActiveCategory('');
    setActiveGenre('');
    setActiveQuality('');
    setOnly4K(false);
    setSearchQuery('');
    setCurrentPage(1);
    setRoute({ view: 'home' });
  };

  const carouselMovies = useMemo(() => {
    if (!siteData) return [];
    const featured = siteData.movies.filter((m) => m.featuredInCarousel);
    const pool = featured.length > 0 ? featured : siteData.movies;
    if (pool.length >= 14) return pool;
    const extras = siteData.movies.filter((m) => !pool.some((p) => p.id === m.id));
    return [...pool, ...extras].slice(0, 14);
  }, [siteData]);

  const filteredMovies = useMemo(() => {
    if (!siteData) return [];
    return filterMovies(siteData.movies, {
      category: activeCategory,
      genre: activeGenre,
      quality: activeQuality,
      only4K,
      search: searchQuery,
    });
  }, [siteData, activeCategory, activeGenre, activeQuality, only4K, searchQuery]);

  const paginated = useMemo(() => {
    const perPage = siteData?.settings.itemsPerPage || 15;
    return paginateMovies(filteredMovies, currentPage, perPage);
  }, [filteredMovies, currentPage, siteData?.settings.itemsPerPage]);

  const activeMovie = useMemo(() => {
    if (!siteData || route.view !== 'movie') return null;
    return siteData.movies.find((m) => m.slug === route.slug) || null;
  }, [siteData, route]);

  const relatedMovies = useMemo(() => {
    if (!siteData || !activeMovie) return [];
    return siteData.movies.filter((m) => m.id !== activeMovie.id).slice(0, 5);
  }, [siteData, activeMovie]);

  const handleTrackDownload = (movieId: string) => {
    void fetch(`/api/movies/${movieId}/track-download`, { method: 'POST' });
  };

  if (!siteData) {
    return (
      <div className="min-h-screen bg-[#08090d] text-zinc-200 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="inline-block h-8 w-8 rounded-full border-2 border-[#f5b942] border-t-transparent animate-spin" />
          <p className="text-sm text-zinc-400">{loadError || 'Loading DizitalZone catalog...'}</p>
        </div>
      </div>
    );
  }

  const hasActiveFilters = Boolean(
    activeCategory || activeGenre || activeQuality || only4K || searchQuery.trim(),
  );

  const dynamicSectionTitle = (() => {
    if (searchQuery.trim()) return `Search Results for "${searchQuery.trim()}"`;
    if (only4K) return `${siteData.settings.featuredButtonLabel} Releases`;
    if (activeCategory) return `${activeCategory} Releases`;
    if (activeGenre) return `${activeGenre} Releases`;
    if (activeQuality) return `${activeQuality} Releases`;
    return siteData.settings.homeSectionTitle;
  })();

  return (
    <div className="min-h-screen flex flex-col bg-[#08090d] text-[#f4f4f6]">
      <TopBar
        settings={siteData.settings}
        route={route}
        isAdminAuthed={Boolean(authToken)}
        onNavigate={navigate}
      />

      {route.view !== 'admin' && (
        <>
          <PosterCarousel
            movies={carouselMovies}
            onSelectMovie={(slug) => navigate({ view: 'movie', slug })}
          />
          <CategoryToolbar
            settings={siteData.settings}
            activeCategory={activeCategory}
            activeGenre={activeGenre}
            activeQuality={activeQuality}
            only4K={only4K}
            searchQuery={searchQuery}
            onSelectHome={resetFilters}
            onToggle4K={() => {
              setOnly4K((v) => !v);
              setCurrentPage(1);
              setRoute({ view: 'home' });
            }}
            onSelectCategory={(cat) => {
              setActiveCategory(cat);
              setCurrentPage(1);
              setRoute({ view: 'home' });
            }}
            onSelectGenre={(genre) => {
              setActiveGenre(genre);
              setCurrentPage(1);
              setRoute({ view: 'home' });
            }}
            onSelectQuality={(quality) => {
              setActiveQuality(quality);
              setCurrentPage(1);
              setRoute({ view: 'home' });
            }}
            onSearchChange={(q) => {
              setSearchQuery(q);
              setCurrentPage(1);
              if (route.view !== 'home') {
                setRoute({ view: 'home' });
              }
            }}
          />
          <NoticeBanners settings={siteData.settings} onNavigate={navigate} />
        </>
      )}

      <main className="flex-1">
        {route.view === 'home' && (
          <MovieGrid
            sectionTitle={dynamicSectionTitle}
            movies={paginated.items}
            totalItems={paginated.totalItems}
            currentPage={paginated.currentPage}
            totalPages={paginated.totalPages}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            onSelectMovie={(slug) => navigate({ view: 'movie', slug })}
            onPageChange={(p) => {
              setCurrentPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {route.view === 'movie' && activeMovie && (
          <MovieDetail
            movie={activeMovie}
            relatedMovies={relatedMovies}
            onBack={() => navigate({ view: 'home' })}
            onSelectMovie={(slug) => navigate({ view: 'movie', slug })}
            onTrackDownload={handleTrackDownload}
            onReportIssue={(movieTitle) =>
              navigate({ view: 'page', page: 'report-issue', initialSubject: movieTitle })
            }
          />
        )}

        {route.view === 'movie' && !activeMovie && (
          <section className="max-w-xl mx-auto px-4 py-16 text-center">
            <h1 className="font-display text-xl font-bold text-white mb-2">Release Not Found</h1>
            <p className="text-sm text-zinc-400 mb-5">
              This title may have been moved or removed by the administrator.
            </p>
            <button
              type="button"
              onClick={() => navigate({ view: 'home' })}
              className="px-4 py-2 rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold transition-colors"
            >
              Return Home
            </button>
          </section>
        )}

        {route.view === 'page' && (
          <StaticPages
            page={route.page}
            content={siteData.pages}
            publicRequests={siteData.publicRequests || []}
            publicIssues={siteData.publicIssues || []}
            initialSubject={route.initialSubject}
            onBack={() => navigate({ view: 'home' })}
          />
        )}

        {route.view === 'admin' && (
          <AdminPanel
            authToken={authToken}
            adminUsername={adminUsername}
            siteUpdatedAt={siteData.updatedAt}
            onLoginSuccess={(token, user) => {
              setAuthToken(token);
              setAdminUsername(user);
            }}
            onLogout={() => {
              setAuthToken(null);
            }}
            onViewSite={() => navigate({ view: 'home' })}
          />
        )}
      </main>

      <Footer settings={siteData.settings} onNavigate={navigate} />
    </div>
  );
}
