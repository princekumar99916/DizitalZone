import { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Film,
  FileText,
  Flag,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  Plus,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  AdminSiteData,
  IssueReport,
  MovieItem,
  MovieRequest,
  PageContent,
  SiteSettings,
} from '../shared/types.ts';
import { AdminMovieEditor } from './AdminMovieEditor.tsx';
import { PosterImage } from './PosterImage.tsx';

interface AdminPanelProps {
  authToken: string | null;
  adminUsername: string;
  siteUpdatedAt: string;
  onLoginSuccess: (token: string, username: string) => void;
  onLogout: () => void;
  onViewSite: () => void;
}

type AdminTab = 'movies' | 'branding' | 'pages' | 'requests' | 'issues' | 'security';

export function AdminPanel({
  authToken,
  adminUsername,
  siteUpdatedAt,
  onLoginSuccess,
  onLogout,
  onViewSite,
}: AdminPanelProps) {
  // Login state
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('movies');
  const [adminData, setAdminData] = useState<AdminSiteData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Movies tab state
  const [movieSearch, setMovieSearch] = useState('');
  const [editingMovie, setEditingMovie] = useState<MovieItem | null | undefined>(undefined);

  // Branding & Settings form state
  const [settingsForm, setSettingsForm] = useState<SiteSettings | null>(null);
  const [categoriesText, setCategoriesText] = useState('');
  const [genresText, setGenresText] = useState('');

  // Pages form state
  const [pagesForm, setPagesForm] = useState<PageContent | null>(null);
  const [stepsText, setStepsText] = useState('');

  // Security form state
  const [currentPw, setCurrentPw] = useState('');
  const [newUser, setNewUser] = useState(adminUsername || 'PRINCE');
  const [newPw, setNewPw] = useState('');

  const showSuccess = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(''), 3500);
  };

  const fetchAdminData = async (token: string) => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onLogout();
        return;
      }
      const data = (await res.json()) as AdminSiteData;
      setAdminData(data);
      setSettingsForm(data.settings);
      setCategoriesText(data.settings.categories.join(', '));
      setGenresText(data.settings.genres.join(', '));
      setPagesForm(data.pages);
      setStepsText(data.pages.howToDownloadSteps.join('\n'));
    } catch {
      setErrorMessage('Failed to load admin console data.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authToken) {
      void fetchAdminData(authToken);
    }
  }, [authToken, siteUpdatedAt]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Invalid credentials.');
      } else {
        setPasswordInput('');
        onLoginSuccess(data.token, data.username);
      }
    } catch {
      setLoginError('Network error while signing in.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleDeleteMovie = async (movie: MovieItem) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/admin/movies/${movie.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await fetchAdminData(authToken);
        showSuccess(`Deleted "${movie.title}" across all live devices.`);
      }
    } catch {
      setErrorMessage('Failed to delete movie.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !settingsForm) return;
    setErrorMessage('');
    try {
      const payload: SiteSettings = {
        ...settingsForm,
        categories: categoriesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        genres: genresText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        setErrorMessage(d.error || 'Failed to update site settings.');
        return;
      }
      await fetchAdminData(authToken);
      showSuccess('Site branding, notices, and categories updated live on all devices.');
    } catch {
      setErrorMessage('Network error while saving settings.');
    }
  };

  const handleSavePages = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !pagesForm) return;
    setErrorMessage('');
    try {
      const payload: PageContent = {
        ...pagesForm,
        howToDownloadSteps: stepsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await fetch('/api/admin/pages', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        setErrorMessage(d.error || 'Failed to update page content.');
        return;
      }
      await fetchAdminData(authToken);
      showSuccess('Pages content updated live on all devices.');
    } catch {
      setErrorMessage('Network error while saving pages.');
    }
  };

  const handleUpdateRequestStatus = async (id: string, status: MovieRequest['status']) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/requests/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchAdminData(authToken);
      showSuccess('Request status updated.');
    }
  };

  const handleDeleteRequest = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/requests/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await fetchAdminData(authToken);
      showSuccess('Request deleted.');
    }
  };

  const handleUpdateIssueStatus = async (id: string, status: IssueReport['status']) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/issues/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchAdminData(authToken);
      showSuccess('Issue status updated live across all devices.');
    }
  };

  const handleDeleteIssue = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/issues/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      await fetchAdminData(authToken);
      showSuccess('Issue report deleted.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setErrorMessage('');
    const res = await fetch('/api/auth/change-credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        currentPassword: currentPw,
        newUsername: newUser,
        newPassword: newPw,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMessage(data.error || 'Could not update credentials.');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    onLoginSuccess(data.token, data.username);
    showSuccess('Admin credentials updated.');
  };

  // Unauthenticated Login View
  if (!authToken) {
    return (
      <section className="max-w-md mx-auto px-4 py-14">
        <div className="rounded-lg bg-[#11131a] border border-white/10 p-6 sm:p-8 shadow-xl">
          <div className="flex items-center gap-2.5 mb-2">
            <ShieldCheck className="h-6 w-6 text-[#e11d48]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-white">Admin Console Login</h1>
          </div>
          <p className="text-sm text-zinc-400 mb-6">
            Sign in to upload movies, manage download links, and edit site content live across every device.
          </p>

          {loginError && (
            <div
              role="alert"
              className="mb-4 rounded bg-red-950/60 border border-red-500/40 px-3.5 py-2.5 text-sm text-red-200"
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Admin Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                autoComplete="username"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="Enter admin username"
                className="w-full rounded bg-[#0a0c11] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f5b942]"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-zinc-300 mb-1.5">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded bg-[#0a0c11] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#f5b942]"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              {loggingIn ? 'Verifying...' : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const filteredAdminMovies = (adminData?.movies || []).filter((m) => {
    const q = movieSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.releaseDisplayTitle.toLowerCase().includes(q) ||
      m.categories.some((c) => c.toLowerCase().includes(q))
    );
  });

  const totalRequestsCount = (adminData?.requests || []).length;
  const pendingRequestsCount = (adminData?.requests || []).filter((r) => r.status === 'Pending').length;
  const totalIssuesCount = (adminData?.issues || []).length;
  const openIssuesCount = (adminData?.issues || []).filter((i) => i.status === 'Open').length;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
      {/* Admin Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-[#11131a] border border-white/10 px-5 py-4 mb-6">
        <div>
          <h1 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#f5b942]" aria-hidden="true" />
            <span>DizitalZone Live Control Panel</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Signed in as <strong className="text-zinc-200">{adminUsername}</strong> · Changes broadcast live to all connected viewers
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onViewSite}
            className="px-3.5 py-2 rounded border border-white/15 bg-[#0a0c11] text-xs font-medium text-zinc-200 hover:bg-white/10"
          >
            Preview Live Site
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-white/10 hover:bg-[#e11d48] text-xs font-medium text-white transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Feedback Notifications */}
      {statusMessage && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded bg-emerald-950/70 border border-emerald-500/40 px-4 py-3 text-sm text-emerald-200"
        >
          <Check className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 rounded bg-red-950/70 border border-red-500/40 px-4 py-3 text-sm text-red-200"
        >
          {errorMessage}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-6" role="tablist" aria-label="Admin Sections">
        {[
          { id: 'movies' as const, label: `Movies & Links (${adminData?.movies.length ?? 0})`, icon: Film },
          { id: 'branding' as const, label: 'Branding & Notices', icon: Settings },
          { id: 'pages' as const, label: 'Pages Content', icon: FileText },
          {
            id: 'requests' as const,
            label: `Requests (${totalRequestsCount}${pendingRequestsCount > 0 ? ` · ${pendingRequestsCount} pending` : ''})`,
            icon: Inbox,
          },
          {
            id: 'issues' as const,
            label: `Issues (${totalIssuesCount}${openIssuesCount > 0 ? ` · ${openIssuesCount} open` : ''})`,
            icon: Flag,
          },
          { id: 'security' as const, label: 'Account', icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setEditingMovie(undefined);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#f5b942] text-black'
                  : 'bg-[#11131a] border border-white/10 text-zinc-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loadingData && !adminData ? (
        <div className="rounded-lg bg-[#11131a] border border-white/10 p-12 text-center text-sm text-zinc-400">
          Loading catalog management console...
        </div>
      ) : (
        <>
          {/* TAB 1: MOVIES & DOWNLOAD LINKS */}
          {activeTab === 'movies' && (
            editingMovie !== undefined && settingsForm ? (
              <AdminMovieEditor
                movie={editingMovie}
                settings={settingsForm}
                authToken={authToken}
                onCancel={() => setEditingMovie(undefined)}
                onSaved={async () => {
                  await fetchAdminData(authToken);
                  setEditingMovie(undefined);
                  showSuccess('Movie release saved and synced live across all devices.');
                }}
              />
            ) : (
              <div className="rounded-lg bg-[#11131a] border border-white/10 overflow-hidden">
                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10">
                  <input
                    type="search"
                    value={movieSearch}
                    onChange={(e) => setMovieSearch(e.target.value)}
                    placeholder="Filter releases by title or category..."
                    aria-label="Filter releases in admin catalog"
                    className="w-full sm:w-80 rounded bg-[#0a0c11] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#f5b942]"
                  />

                  <button
                    type="button"
                    onClick={() => setEditingMovie(null)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#e11d48] hover:bg-[#be123c] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Upload New Movie</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0a0c11] text-xs text-zinc-400 border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3 font-medium">Release</th>
                        <th className="px-4 py-3 font-medium">Categories</th>
                        <th className="px-4 py-3 font-medium">Qualities</th>
                        <th className="px-4 py-3 font-medium text-right">Mirrors</th>
                        <th className="px-4 py-3 font-medium text-right">Clicks</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {filteredAdminMovies.map((mov) => (
                        <tr key={mov.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-14 shrink-0 rounded overflow-hidden bg-[#0b0c10] border border-white/10">
                                <PosterImage
                                  src={mov.posterUrl}
                                  alt={mov.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 max-w-md">
                                <p className="font-semibold text-white truncate">{mov.title}</p>
                                <p className="text-xs text-zinc-400 truncate">{mov.releaseDisplayTitle}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-300">
                            {mov.categories.join(', ') || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs font-mono text-[#f5b942]">
                            {mov.qualityTags.join(' / ')}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-200">
                            {mov.downloads.length}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-zinc-400">
                            {mov.downloadCount || 0}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingMovie(mov)}
                                aria-label={`Edit ${mov.title}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white/10 hover:bg-[#f5b942] hover:text-black text-xs font-medium text-white transition-colors"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMovie(mov)}
                                aria-label={`Delete ${mov.title}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-red-950/50 hover:bg-[#e11d48] text-xs font-medium text-red-200 hover:text-white transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          )}

          {/* TAB 2: BRANDING & NOTICES */}
          {activeTab === 'branding' && settingsForm && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-lg bg-[#11131a] border border-white/10 p-5 sm:p-6 space-y-6"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-white mb-1">
                  Site Name, Copyright & Reserve Settings
                </h2>
                <p className="text-xs text-zinc-400">
                  Customize the header wordmark, footer reserve notice, and catalog filter tabs.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="st-brand" className="block text-xs font-medium text-zinc-300 mb-1">
                    Brand Name (Red)
                  </label>
                  <input
                    id="st-brand"
                    type="text"
                    value={settingsForm.brandName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, brandName: e.target.value })}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="st-accent" className="block text-xs font-medium text-zinc-300 mb-1">
                    Brand Suffix (Gold)
                  </label>
                  <input
                    id="st-accent"
                    type="text"
                    value={settingsForm.brandAccent}
                    onChange={(e) => setSettingsForm({ ...settingsForm, brandAccent: e.target.value })}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="st-copy" className="block text-xs font-medium text-zinc-300 mb-1">
                    Copyright Text
                  </label>
                  <input
                    id="st-copy"
                    type="text"
                    value={settingsForm.copyrightText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, copyrightText: e.target.value })}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="st-res" className="block text-xs font-medium text-zinc-300 mb-1">
                    Rights Reserved Text
                  </label>
                  <input
                    id="st-res"
                    type="text"
                    value={settingsForm.reservedText}
                    onChange={(e) => setSettingsForm({ ...settingsForm, reservedText: e.target.value })}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="st-4kbtn" className="block text-xs font-medium text-zinc-300 mb-1">
                    Yellow Featured Button Label
                  </label>
                  <input
                    id="st-4kbtn"
                    type="text"
                    value={settingsForm.featuredButtonLabel}
                    onChange={(e) => setSettingsForm({ ...settingsForm, featuredButtonLabel: e.target.value })}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="st-sec-title" className="block text-xs font-medium text-zinc-300 mb-1">
                    Home Grid Section Title
                  </label>
                  <input
                    id="st-sec-title"
                    type="text"
                    value={settingsForm.homeSectionTitle}
                    onChange={(e) => setSettingsForm({ ...settingsForm, homeSectionTitle: e.target.value })}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="st-per-page" className="block text-xs font-medium text-zinc-300 mb-1">
                    Movies Per Page
                  </label>
                  <input
                    id="st-per-page"
                    type="number"
                    min={5}
                    max={50}
                    value={settingsForm.itemsPerPage}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, itemsPerPage: Number(e.target.value) || 15 })
                    }
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="st-cats" className="block text-xs font-medium text-zinc-300 mb-1">
                    Top Navigation Categories (comma separated)
                  </label>
                  <input
                    id="st-cats"
                    type="text"
                    value={categoriesText}
                    onChange={(e) => setCategoriesText(e.target.value)}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label htmlFor="st-genres" className="block text-xs font-medium text-zinc-300 mb-1">
                    Genres Dropdown Items (comma separated)
                  </label>
                  <input
                    id="st-genres"
                    type="text"
                    value={genresText}
                    onChange={(e) => setGenresText(e.target.value)}
                    className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              {/* Notice Banners */}
              <div className="pt-4 border-t border-white/10 space-y-4">
                <h3 className="font-display text-base font-bold text-white">Announcement Banners</h3>

                <div className="rounded bg-[#0a0c11] border border-white/10 p-4 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsForm.noticePrimaryEnabled}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticePrimaryEnabled: e.target.checked })
                      }
                      className="accent-[#e11d48]"
                    />
                    <span>Show Primary Top Notice Banner</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <input
                      type="text"
                      aria-label="Primary notice label"
                      value={settingsForm.noticePrimaryLabel}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticePrimaryLabel: e.target.value })
                      }
                      placeholder="Badge label"
                      className="rounded bg-[#11131a] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      aria-label="Primary notice message"
                      value={settingsForm.noticePrimaryText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticePrimaryText: e.target.value })
                      }
                      placeholder="Notice message"
                      className="sm:col-span-2 rounded bg-[#11131a] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      aria-label="Primary notice link text"
                      value={settingsForm.noticePrimaryLinkText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticePrimaryLinkText: e.target.value })
                      }
                      placeholder="Link label"
                      className="rounded bg-[#11131a] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="rounded bg-[#0a0c11] border border-white/10 p-4 space-y-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsForm.noticeSecondaryEnabled}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticeSecondaryEnabled: e.target.checked })
                      }
                      className="accent-[#e11d48]"
                    />
                    <span>Show Secondary Announcement Bar</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      aria-label="Secondary notice text"
                      value={settingsForm.noticeSecondaryText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticeSecondaryText: e.target.value })
                      }
                      placeholder="Announcement text"
                      className="sm:col-span-2 rounded bg-[#11131a] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      aria-label="Secondary notice link text"
                      value={settingsForm.noticeSecondaryLinkText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, noticeSecondaryLinkText: e.target.value })
                      }
                      placeholder="Link label"
                      className="rounded bg-[#11131a] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save Site Settings Live</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: PAGES CONTENT */}
          {activeTab === 'pages' && pagesForm && (
            <form
              onSubmit={handleSavePages}
              className="rounded-lg bg-[#11131a] border border-white/10 p-5 sm:p-6 space-y-6"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-white mb-1">
                  Edit Disclaimer, Guide, Group Links & Request Page
                </h2>
                <p className="text-xs text-zinc-400">
                  Every change updates live for all visitors viewing these pages.
                </p>
              </div>

              <div className="space-y-3">
                <label htmlFor="pg-disc" className="block text-xs font-semibold text-zinc-200">
                  Disclaimer Content
                </label>
                <textarea
                  id="pg-disc"
                  rows={4}
                  value={pagesForm.disclaimerBody}
                  onChange={(e) => setPagesForm({ ...pagesForm, disclaimerBody: e.target.value })}
                  className="w-full rounded bg-[#0a0c11] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="space-y-3">
                <label htmlFor="pg-steps" className="block text-xs font-semibold text-zinc-200">
                  How To Download Steps (one step per line)
                </label>
                <textarea
                  id="pg-steps"
                  rows={5}
                  value={stepsText}
                  onChange={(e) => setStepsText(e.target.value)}
                  className="w-full rounded bg-[#0a0c11] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
                <label htmlFor="pg-note" className="block text-xs font-medium text-zinc-300">
                  Download Tip Note
                </label>
                <input
                  id="pg-note"
                  type="text"
                  value={pagesForm.howToDownloadNote}
                  onChange={(e) => setPagesForm({ ...pagesForm, howToDownloadNote: e.target.value })}
                  className="w-full rounded bg-[#0a0c11] border border-white/15 px-3.5 py-2 text-sm text-white"
                />
              </div>

              <div className="space-y-3 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">Join Our Group Links</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPagesForm({
                        ...pagesForm,
                        joinGroupLinks: [
                          ...pagesForm.joinGroupLinks,
                          {
                            id: `grp-${Date.now()}`,
                            label: 'Community Channel',
                            handle: '@PRINCEHUB4U',
                            url: 'https://t.me/',
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#f5b942] hover:underline"
                  >
                    + Add Channel Link
                  </button>
                </div>

                {pagesForm.joinGroupLinks.map((lnk, idx) => (
                  <div key={lnk.id} className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center">
                    <input
                      type="text"
                      value={lnk.label}
                      onChange={(e) => {
                        const next = [...pagesForm.joinGroupLinks];
                        next[idx] = { ...lnk, label: e.target.value };
                        setPagesForm({ ...pagesForm, joinGroupLinks: next });
                      }}
                      placeholder="Label"
                      className="sm:col-span-2 rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={lnk.handle}
                      onChange={(e) => {
                        const next = [...pagesForm.joinGroupLinks];
                        next[idx] = { ...lnk, handle: e.target.value };
                        setPagesForm({ ...pagesForm, joinGroupLinks: next });
                      }}
                      placeholder="Handle"
                      className="sm:col-span-2 rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-xs text-white"
                    />
                    <input
                      type="url"
                      value={lnk.url}
                      onChange={(e) => {
                        const next = [...pagesForm.joinGroupLinks];
                        next[idx] = { ...lnk, url: e.target.value };
                        setPagesForm({ ...pagesForm, joinGroupLinks: next });
                      }}
                      placeholder="https://..."
                      className="sm:col-span-2 rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-xs text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPagesForm({
                          ...pagesForm,
                          joinGroupLinks: pagesForm.joinGroupLinks.filter((_, i) => i !== idx),
                        })
                      }
                      aria-label={`Remove channel ${lnk.label}`}
                      className="p-2 text-zinc-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save Pages Content Live</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: MOVIE REQUESTS INBOX */}
          {activeTab === 'requests' && adminData && (
            <div className="rounded-lg bg-[#11131a] border border-white/10 overflow-hidden">
              <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Visitor Movie Requests</h2>
                  <p className="text-xs text-zinc-400">
                    Review requested titles submitted from the Movie Request Page.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#f5b942] tabular-nums">
                  Total Sent: {totalRequestsCount} ({pendingRequestsCount} pending)
                </span>
              </div>

              {adminData.requests.length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-400">
                  No movie requests submitted yet.
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {adminData.requests.map((reqItem) => (
                    <div
                      key={reqItem.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-white text-sm">{reqItem.title}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          <span>By {reqItem.requesterName}</span>
                          {reqItem.yearOrLanguage && <span> · {reqItem.yearOrLanguage}</span>}
                          <span> · {new Date(reqItem.createdAt).toLocaleDateString()}</span>
                        </p>
                        {reqItem.notes && (
                          <p className="text-xs text-zinc-300 mt-1">{reqItem.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Status for ${reqItem.title}`}
                          value={reqItem.status}
                          onChange={(e) =>
                            handleUpdateRequestStatus(
                              reqItem.id,
                              e.target.value as MovieRequest['status'],
                            )
                          }
                          className="rounded bg-[#0a0c11] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Fulfilled">Fulfilled</option>
                          <option value="Closed">Closed</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDeleteRequest(reqItem.id)}
                          aria-label={`Delete request ${reqItem.title}`}
                          className="p-2 rounded text-zinc-400 hover:text-red-400 hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: REPORTED ISSUES INBOX */}
          {activeTab === 'issues' && adminData && (
            <div className="rounded-lg bg-[#11131a] border border-white/10 overflow-hidden">
              <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Reported Issues & Broken Links</h2>
                  <p className="text-xs text-zinc-400">
                    Every issue includes the reporter&apos;s verified contact email for follow-up.
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#f5b942] tabular-nums">
                  Total Issues: {totalIssuesCount} ({openIssuesCount} open)
                </span>
              </div>

              {(adminData.issues || []).length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-400">
                  No issue reports submitted yet.
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {adminData.issues.map((iss) => (
                    <div
                      key={iss.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-white text-sm">{iss.subject}</p>
                        <p className="text-xs text-zinc-400 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="text-[#f5b942] font-medium">{iss.issueType}</span>
                          <span aria-hidden="true">·</span>
                          <a
                            href={`mailto:${iss.contactEmail}`}
                            className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                          >
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            <span>{iss.contactEmail}</span>
                          </a>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {new Date(iss.createdAt).toLocaleDateString()}
                          </span>
                        </p>
                        <p className="text-xs text-zinc-300 mt-1.5">{iss.description}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          aria-label={`Status for issue ${iss.subject}`}
                          value={iss.status}
                          onChange={(e) =>
                            handleUpdateIssueStatus(
                              iss.id,
                              e.target.value as IssueReport['status'],
                            )
                          }
                          className="rounded bg-[#0a0c11] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="Open">Open</option>
                          <option value="In Review">In Review</option>
                          <option value="Resolved">Resolved</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => handleDeleteIssue(iss.id)}
                          aria-label={`Delete issue ${iss.subject}`}
                          className="p-2 rounded text-zinc-400 hover:text-red-400 hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ACCOUNT SECURITY */}
          {activeTab === 'security' && (
            <form
              onSubmit={handleChangePassword}
              className="max-w-lg rounded-lg bg-[#11131a] border border-white/10 p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-white">Update Admin Credentials</h2>
              <p className="text-xs text-zinc-400">
                Change the administrator username or password stored securely on the server.
              </p>

              <div>
                <label htmlFor="sec-cur" className="block text-xs font-medium text-zinc-300 mb-1">
                  Current Password *
                </label>
                <input
                  id="sec-cur"
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="sec-user" className="block text-xs font-medium text-zinc-300 mb-1">
                  Admin Username
                </label>
                <input
                  id="sec-user"
                  type="text"
                  required
                  value={newUser}
                  onChange={(e) => setNewUser(e.target.value)}
                  className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="sec-new" className="block text-xs font-medium text-zinc-300 mb-1">
                  New Password (minimum 6 characters) *
                </label>
                <input
                  id="sec-new"
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Update Credentials</span>
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
