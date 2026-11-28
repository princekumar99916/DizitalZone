import { useRef, useState } from 'react';
import { Menu, ShieldCheck, X } from 'lucide-react';
import type { ActiveRoute, SiteSettings } from '../shared/types.ts';

interface TopBarProps {
  settings: SiteSettings;
  route: ActiveRoute;
  isAdminAuthed: boolean;
  onNavigate: (route: ActiveRoute) => void;
}

export function TopBar({ settings, route, isAdminAuthed, onNavigate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminRevealed, setAdminRevealed] = useState(false);
  const lastTapRef = useRef<number>(0);

  const navItems: {
    label: string;
    target: Extract<ActiveRoute, { view: 'page' }>;
  }[] = [
    { label: 'Disclaimer', target: { view: 'page', page: 'disclaimer' } },
    { label: 'How To Download ?', target: { view: 'page', page: 'how-to-download' } },
    { label: 'Join Our Group !', target: { view: 'page', page: 'join-group' } },
    { label: 'Movie Request Page', target: { view: 'page', page: 'request-movie' } },
    { label: 'Report Issue', target: { view: 'page', page: 'report-issue' } },
  ];

  const handleNav = (target: ActiveRoute) => {
    setMobileOpen(false);
    onNavigate(target);
  };

  const revealAdmin = () => {
    setAdminRevealed(true);
  };

  const handlePointerDoubleTap = (e: React.PointerEvent) => {
    // Support double-tap across touch and mouse without breaking single-click
    if (e.pointerType === 'mouse') return;
    const now = Date.now();
    if (now - lastTapRef.current < 420) {
      revealAdmin();
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const showAdminButton = isAdminAuthed || adminRevealed || route.view === 'admin';

  return (
    <header className="sticky top-0 z-40 bg-[#08090d]/88 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Clean Editorial Wordmark (double-tap also reveals Admin Login) */}
        <button
          type="button"
          onClick={() => handleNav({ view: 'home' })}
          onDoubleClick={revealAdmin}
          onPointerUp={handlePointerDoubleTap}
          className="inline-flex items-baseline font-display text-xl sm:text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942] rounded-md px-1 py-0.5"
          aria-label={`${settings.brandName}${settings.brandAccent} Home`}
        >
          <span className="text-white">{settings.brandName}</span>
          {settings.brandAccent && (
            <span className="text-[#f5b942]">{settings.brandAccent}</span>
          )}
        </button>

        {/* Zone 2: Concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300" aria-label="Main">
          {navItems.map((item) => {
            const active = route.view === 'page' && route.page === item.target.page;
            return (
              <button
                key={item.target.page}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-white underline-offset-8 ${
                  active ? 'text-[#f5b942] underline decoration-2' : 'hover:underline decoration-white/30'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Hidden Admin Login (revealed on double-tap) + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {showAdminButton ? (
            <button
              type="button"
              onClick={() => handleNav({ view: 'admin' })}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942] ${
                route.view === 'admin'
                  ? 'bg-[#f5b942] text-[#08090d]'
                  : 'bg-[#e11d48] text-white hover:bg-[#be123c]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span>{isAdminAuthed ? 'Admin Console' : 'Admin Login'}</span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="hidden-admin-trigger"
              aria-label="Double-tap to reveal admin login"
              onDoubleClick={revealAdmin}
              onPointerUp={handlePointerDoubleTap}
              className="h-9 w-24 sm:w-28 opacity-0 cursor-default focus-visible:opacity-100 focus-visible:bg-white/10 focus-visible:text-zinc-300 focus-visible:text-xs rounded-md"
            >
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-zinc-300 hover:text-white hover:bg-white/10"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          className="md:hidden border-t border-white/[0.08] bg-[#0e1017] px-4 py-3 flex flex-col gap-1.5"
          aria-label="Mobile Navigation"
        >
          <button
            type="button"
            onClick={() => handleNav({ view: 'home' })}
            className="text-left px-3 py-2.5 rounded-md text-sm font-medium text-zinc-200 hover:bg-white/[0.06]"
          >
            Home
          </button>
          {navItems.map((item) => (
            <button
              key={item.target.page}
              type="button"
              onClick={() => handleNav(item.target)}
              className="text-left px-3 py-2.5 rounded-md text-sm font-medium text-zinc-200 hover:bg-white/[0.06]"
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
