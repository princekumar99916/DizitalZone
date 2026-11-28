import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  HelpCircle,
  Mail,
  Send,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import type { MovieRequest, PageContent, PublicIssueSummary } from '../shared/types.ts';
import { isSafeHttpUrl, isValidEmail } from '../utils/catalog.ts';

const MY_REQUESTS_STORAGE_KEY = 'dizitalzone_my_request_ids';

function loadStoredRequestIds(): string[] {
  try {
    const raw = window.localStorage.getItem(MY_REQUESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map((id) => String(id)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function saveStoredRequestIds(ids: string[]): void {
  try {
    window.localStorage.setItem(MY_REQUESTS_STORAGE_KEY, JSON.stringify(ids.slice(0, 50)));
  } catch {
    // Storage unavailable
  }
}

interface StaticPagesProps {
  page: 'disclaimer' | 'how-to-download' | 'join-group' | 'request-movie' | 'report-issue';
  content: PageContent;
  publicRequests: MovieRequest[];
  publicIssues: PublicIssueSummary[];
  initialSubject?: string;
  onBack: () => void;
}

export function StaticPages({
  page,
  content,
  publicRequests,
  publicIssues,
  initialSubject,
  onBack,
}: StaticPagesProps) {
  // Movie request state
  const [title, setTitle] = useState('');
  const [yearOrLanguage, setYearOrLanguage] = useState('');
  const [requesterName, setRequesterName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [myRequestIds, setMyRequestIds] = useState<string[]>(() => loadStoredRequestIds());

  // Report issue state
  const [contactEmail, setContactEmail] = useState('');
  const [issueType, setIssueType] = useState('Broken Download Link');
  const [subject, setSubject] = useState(initialSubject || '');
  const [description, setDescription] = useState('');
  const [issueSubmitting, setIssueSubmitting] = useState(false);
  const [issueSuccess, setIssueSuccess] = useState(false);
  const [issueError, setIssueError] = useState('');

  useEffect(() => {
    if (initialSubject) {
      setSubject(initialSubject);
    }
  }, [initialSubject]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess(false);
    if (!title.trim()) {
      setSubmitError('Please enter the movie or web series name.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, yearOrLanguage, requesterName, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not submit request.');
      } else {
        const created = data.request as MovieRequest;
        const nextIds = [created.id, ...myRequestIds.filter((id) => id !== created.id)];
        saveStoredRequestIds(nextIds);
        setMyRequestIds(nextIds);
        setSubmitSuccess(true);
        setTitle('');
        setYearOrLanguage('');
        setRequesterName('');
        setNotes('');
      }
    } catch {
      setSubmitError('Network error while submitting request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIssueError('');
    setIssueSuccess(false);

    if (!isValidEmail(contactEmail)) {
      setIssueError('A valid contact email address is required before submitting an issue report.');
      return;
    }
    if (!subject.trim()) {
      setIssueError('Please enter the affected movie title or subject.');
      return;
    }
    if (!description.trim()) {
      setIssueError('Please describe the issue in detail.');
      return;
    }

    setIssueSubmitting(true);
    try {
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactEmail: contactEmail.trim(),
          issueType,
          subject: subject.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIssueError(data.error || 'Could not submit issue report.');
      } else {
        setIssueSuccess(true);
        setContactEmail('');
        setSubject('');
        setDescription('');
      }
    } catch {
      setIssueError('Network error while submitting issue report.');
    } finally {
      setIssueSubmitting(false);
    }
  };

  const myRequestIdSet = new Set(myRequestIds);

  return (
    <section className="max-w-[900px] mx-auto px-4 sm:px-6 py-7">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 hover:text-[#f5b942] mb-5 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Home</span>
      </button>

      {page === 'disclaimer' && (
        <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-4">
            <ShieldAlert className="h-6 w-6 text-[#e11d48]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-white">{content.disclaimerTitle}</h1>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-zinc-300 whitespace-pre-line">
            {content.disclaimerBody}
          </p>
        </div>
      )}

      {page === 'how-to-download' && (
        <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-4">
            <HelpCircle className="h-6 w-6 text-[#f5b942]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-white">{content.howToDownloadTitle}</h1>
          </div>
          <ol className="space-y-3 text-sm sm:text-base text-zinc-200 list-decimal list-inside">
            {content.howToDownloadSteps.map((step, idx) => (
              <li key={idx} className="leading-relaxed bg-[#0a0c11] border border-white/[0.08] rounded-lg px-4 py-3">
                {step}
              </li>
            ))}
          </ol>
          {content.howToDownloadNote && (
            <p className="mt-5 text-sm text-[#f5b942] bg-[#17150f] border border-[#f5b942]/30 rounded-lg px-4 py-3">
              {content.howToDownloadNote}
            </p>
          )}
        </div>
      )}

      {page === 'join-group' && (
        <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-3">
            <Users className="h-6 w-6 text-[#f5b942]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-white">{content.joinGroupTitle}</h1>
          </div>
          <p className="text-sm sm:text-base text-zinc-300 mb-6">{content.joinGroupDescription}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {content.joinGroupLinks.map((lnk) => (
              <a
                key={lnk.id}
                href={isSafeHttpUrl(lnk.url) ? lnk.url : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-lg bg-[#0a0c11] border border-white/[0.08] hover:border-[#f5b942]/60 px-5 py-4 transition-colors"
              >
                <div>
                  <p className="font-semibold text-white text-sm">{lnk.label}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{lnk.handle}</p>
                </div>
                <ExternalLink className="h-4 w-4 text-[#f5b942] shrink-0" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}

      {page === 'request-movie' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
            <h1 className="font-display text-2xl font-bold text-white mb-2">{content.requestPageTitle}</h1>
            <p className="text-sm text-zinc-300 mb-6">{content.requestPageSubtitle}</p>

            {submitSuccess && (
              <div className="mb-5 flex items-center gap-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Your movie request has been sent to PRINCE and is now live below and in the Admin Console.</span>
              </div>
            )}

            {submitError && (
              <div className="mb-5 rounded-lg bg-red-950/60 border border-red-500/40 px-4 py-3 text-sm text-red-200">
                {submitError}
              </div>
            )}

            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <label htmlFor="req-title" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Movie or Web Series Title *
                </label>
                <input
                  id="req-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Crimson Meridian 2 (2026)"
                  className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="req-lang" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Preferred Year / Language / Quality
                  </label>
                  <input
                    id="req-lang"
                    type="text"
                    value={yearOrLanguage}
                    onChange={(e) => setYearOrLanguage(e.target.value)}
                    placeholder="e.g. 2026 · Hindi Dual Audio 1080p"
                    className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                  />
                </div>

                <div>
                  <label htmlFor="req-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="req-name"
                    type="text"
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="req-notes" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Additional Notes
                </label>
                <textarea
                  id="req-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Season/episode details or preferred server..."
                  className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting...' : 'Submit Request'}</span>
              </button>
            </form>
          </div>

          {/* Live Requests List (synced across all devices) */}
          <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Live Movie Requests</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  All submitted requests and live fulfillment status across DizitalZone.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#f5b942] tabular-nums">
                Total Requests Sent: {publicRequests.length}
              </span>
            </div>

            {publicRequests.length === 0 ? (
              <p className="text-sm text-zinc-400">
                No movie requests have been sent yet. Submit a title above to see it tracked live here.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[#0a0c11]">
                {publicRequests.map((reqItem) => {
                  const statusInfo =
                    reqItem.status === 'Fulfilled'
                      ? { icon: CheckCircle2, color: 'text-emerald-400', label: 'Fulfilled' }
                      : reqItem.status === 'Closed'
                        ? { icon: XCircle, color: 'text-zinc-400', label: 'Closed' }
                        : { icon: Clock, color: 'text-[#f5b942]', label: 'Pending' };
                  const StatusIcon = statusInfo.icon;
                  const isMine = myRequestIdSet.has(reqItem.id);

                  return (
                    <li
                      key={reqItem.id}
                      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">
                          {reqItem.title}
                          {isMine && (
                            <span className="ml-2 text-[11px] font-medium text-[#f5b942]">(Sent by you)</span>
                          )}
                        </p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {reqItem.yearOrLanguage && <span>{reqItem.yearOrLanguage} · </span>}
                          <span className="tabular-nums">
                            {new Date(reqItem.createdAt).toLocaleDateString()}
                          </span>
                          {reqItem.requesterName && reqItem.requesterName !== 'Guest' && (
                            <span> · Requested by {reqItem.requesterName}</span>
                          )}
                        </p>
                        {reqItem.notes && (
                          <p className="text-xs text-zinc-300 mt-1">{reqItem.notes}</p>
                        )}
                      </div>

                      <div className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusInfo.color}`}>
                        <StatusIcon className="h-4 w-4" aria-hidden="true" />
                        <span>{statusInfo.label}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {page === 'report-issue' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-2">
              <Flag className="h-6 w-6 text-[#e11d48]" aria-hidden="true" />
              <h1 className="font-display text-2xl font-bold text-white">Report an Issue</h1>
            </div>
            <p className="text-sm text-zinc-300 mb-6">
              Found a broken download link, missing audio track, or page bug? Submit a report with your contact email so PRINCE can resolve it and reply.
            </p>

            {issueSuccess && (
              <div className="mb-5 flex items-center gap-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Your issue report has been sent directly to the Admin Console and is listed live below.</span>
              </div>
            )}

            {issueError && (
              <div
                role="alert"
                className="mb-5 rounded-lg bg-red-950/60 border border-red-500/40 px-4 py-3 text-sm text-red-200"
              >
                {issueError}
              </div>
            )}

            <form onSubmit={handleIssueSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="iss-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Contact Email (Required) *
                  </label>
                  <div className="relative">
                    <Mail
                      className="h-4 w-4 text-zinc-500 pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="iss-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="iss-type" className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Issue Category
                  </label>
                  <select
                    id="iss-type"
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f5b942]"
                  >
                    <option value="Broken Download Link">Broken Download Link</option>
                    <option value="Wrong Audio / Quality">Wrong Audio / Quality</option>
                    <option value="Subtitle / Sync Issue">Subtitle / Sync Issue</option>
                    <option value="Website Bug / Other">Website Bug / Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="iss-subject" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Movie Title or Page Subject *
                </label>
                <input
                  id="iss-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Crimson Meridian (2026) — 1080p Mirror"
                  className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                />
              </div>

              <div>
                <label htmlFor="iss-desc" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Issue Description *
                </label>
                <textarea
                  id="iss-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain what went wrong so we can fix it fast..."
                  className="w-full rounded-md bg-[#0a0c11] border border-white/[0.12] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                />
              </div>

              <button
                type="submit"
                disabled={issueSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                <span>{issueSubmitting ? 'Submitting...' : 'Submit Issue Report'}</span>
              </button>
            </form>
          </div>

          {/* Live Reported Issues Tracker (emails hidden publicly) */}
          <div className="rounded-xl bg-[#11131a] border border-white/[0.08] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-white">Live Issue Tracker</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Contact emails stay private for Admin review only.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#f5b942] tabular-nums">
                Total Issues Reported: {publicIssues.length}
              </span>
            </div>

            {publicIssues.length === 0 ? (
              <p className="text-sm text-zinc-400">
                No issues reported yet. Everything is running smoothly.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-[#0a0c11]">
                {publicIssues.map((iss) => {
                  const statusInfo =
                    iss.status === 'Resolved'
                      ? { icon: CheckCircle2, color: 'text-emerald-400', label: 'Resolved' }
                      : iss.status === 'In Review'
                        ? { icon: Clock, color: 'text-sky-400', label: 'In Review' }
                        : { icon: Flag, color: 'text-[#f5b942]', label: 'Open' };
                  const StatusIcon = statusInfo.icon;

                  return (
                    <li
                      key={iss.id}
                      className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{iss.subject}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          <span>{iss.issueType}</span>
                          <span> · </span>
                          <span className="tabular-nums">
                            {new Date(iss.createdAt).toLocaleDateString()}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-300 mt-1">{iss.description}</p>
                      </div>

                      <div className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${statusInfo.color}`}>
                        <StatusIcon className="h-4 w-4" aria-hidden="true" />
                        <span>{statusInfo.label}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
