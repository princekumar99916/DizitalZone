import type { ActiveRoute, SiteSettings } from '../shared/types.ts';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (route: ActiveRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-white/[0.08] bg-[#06070a]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs sm:text-sm text-zinc-400">
        <p className="text-center sm:text-left">
          <span className="font-semibold text-zinc-200">{settings.copyrightText}</span>
          <span className="mx-2 text-zinc-600">|</span>
          <span>{settings.reservedText}</span>
        </p>

        <nav className="flex flex-wrap items-center justify-center gap-5" aria-label="Footer Navigation">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'page', page: 'disclaimer' })}
            className="whitespace-nowrap hover:text-white transition-colors"
          >
            Disclaimer
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'page', page: 'join-group' })}
            className="whitespace-nowrap hover:text-white transition-colors"
          >
            Join Our Group !
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'page', page: 'how-to-download' })}
            className="whitespace-nowrap hover:text-white transition-colors"
          >
            How To Download ?
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'page', page: 'request-movie' })}
            className="whitespace-nowrap hover:text-white transition-colors"
          >
            Movie Request Page
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'page', page: 'report-issue' })}
            className="whitespace-nowrap hover:text-[#f5b942] transition-colors"
          >
            Report Issue
          </button>
        </nav>
      </div>
    </footer>
  );
}
