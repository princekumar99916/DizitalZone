import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { ActiveRoute, SiteSettings } from '../shared/types.ts';

interface NoticeBannersProps {
  settings: SiteSettings;
  onNavigate: (route: ActiveRoute) => void;
}

export function NoticeBanners({ settings, onNavigate }: NoticeBannersProps) {
  const [dismissPrimary, setDismissPrimary] = useState(false);
  const [dismissSecondary, setDismissSecondary] = useState(false);

  const handleLinkClick = (url: string) => {
    if (url === '#how-to-download') {
      onNavigate({ view: 'page', page: 'how-to-download' });
    } else if (url === '#join-group') {
      onNavigate({ view: 'page', page: 'join-group' });
    } else if (url === '#disclaimer') {
      onNavigate({ view: 'page', page: 'disclaimer' });
    } else if (url === '#request-movie') {
      onNavigate({ view: 'page', page: 'request-movie' });
    } else if (url === '#report-issue') {
      onNavigate({ view: 'page', page: 'report-issue' });
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-3.5 space-y-2">
      {settings.noticePrimaryEnabled && !dismissPrimary && (
        <div className="relative flex items-center justify-between gap-3 rounded-lg bg-[#141219] border border-[#e11d48]/30 px-4 py-2.5 text-xs sm:text-sm text-zinc-200">
          <p className="flex flex-wrap items-center justify-center gap-2 mx-auto text-center pr-6">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#fb7185] uppercase tracking-wider">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {settings.noticePrimaryLabel}
            </span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>{settings.noticePrimaryText}</span>
            {settings.noticePrimaryLinkText && (
              settings.noticePrimaryLinkUrl.startsWith('#') ? (
                <button
                  type="button"
                  onClick={() => handleLinkClick(settings.noticePrimaryLinkUrl)}
                  className="font-semibold text-[#f5b942] hover:underline underline-offset-4"
                >
                  {settings.noticePrimaryLinkText}
                </button>
              ) : (
                <a
                  href={settings.noticePrimaryLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#f5b942] hover:underline underline-offset-4"
                >
                  {settings.noticePrimaryLinkText}
                </a>
              )
            )}
          </p>
          <button
            type="button"
            onClick={() => setDismissPrimary(true)}
            aria-label="Dismiss primary notice"
            className="shrink-0 text-zinc-400 hover:text-white p-1 rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {settings.noticeSecondaryEnabled && !dismissSecondary && (
        <div className="relative flex items-center justify-between gap-3 rounded-lg bg-[#101219] border border-white/[0.08] px-4 py-2 text-xs sm:text-sm text-zinc-300">
          <p className="mx-auto text-center pr-6">
            <span className="text-zinc-200 font-medium">{settings.noticeSecondaryText}</span>{' '}
            {settings.noticeSecondaryLinkText && (
              settings.noticeSecondaryLinkUrl.startsWith('#') ? (
                <button
                  type="button"
                  onClick={() => handleLinkClick(settings.noticeSecondaryLinkUrl)}
                  className="font-semibold text-[#f5b942] hover:underline underline-offset-4"
                >
                  {settings.noticeSecondaryLinkText}
                </button>
              ) : (
                <a
                  href={settings.noticeSecondaryLinkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#f5b942] hover:underline underline-offset-4"
                >
                  {settings.noticeSecondaryLinkText}
                </a>
              )
            )}
          </p>
          <button
            type="button"
            onClick={() => setDismissSecondary(true)}
            aria-label="Dismiss secondary announcement"
            className="shrink-0 text-zinc-400 hover:text-white p-1 rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
