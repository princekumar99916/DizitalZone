import { useState } from 'react';
import { ArrowLeft, Plus, Save, Trash2, Upload } from 'lucide-react';
import type { DownloadLink, MovieItem, SiteSettings } from '../shared/types.ts';

const BUILTIN_POSTERS = [
  { label: 'Action Rooftop', url: '/src/assets/images/poster_crimson_meridian_1795784917526.jpg' },
  { label: 'Sci-Fi Orbit', url: '/src/assets/images/poster_orbital_drift_1795784917784.jpg' },
  { label: 'Palace Mystery', url: '/src/assets/images/poster_shadow_of_jaipur_1795784918067.jpg' },
  { label: 'South Blockbuster', url: '/src/assets/images/poster_iron_horizon_1795784917674.jpg' },
  { label: 'Highway Thriller', url: '/src/assets/images/poster_midnight_signal_1795784917404.jpg' },
  { label: 'Monsoon Drama', url: '/src/assets/images/poster_last_monsoon_1795784918881.jpg' },
  { label: 'Cyber Vault', url: '/src/assets/images/poster_protocol_zero_1795784918294.jpg' },
  { label: 'Noir Motel', url: '/src/assets/images/poster_velvet_mirage_1795784919073.jpg' },
];

interface AdminMovieEditorProps {
  movie: MovieItem | null;
  settings: SiteSettings;
  authToken: string;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}

export function AdminMovieEditor({
  movie,
  settings,
  authToken,
  onCancel,
  onSaved,
}: AdminMovieEditorProps) {
  const isEditing = Boolean(movie);

  const [title, setTitle] = useState(movie?.title || '');
  const [releaseDisplayTitle, setReleaseDisplayTitle] = useState(movie?.releaseDisplayTitle || '');
  const [year, setYear] = useState(String(movie?.year || 2026));
  const [posterUrl, setPosterUrl] = useState(
    movie?.posterUrl || BUILTIN_POSTERS[0].url,
  );
  const [screenshotsText, setScreenshotsText] = useState((movie?.screenshots || []).join('\n'));
  const [categories, setCategories] = useState<string[]>(movie?.categories || ['Hollywood']);
  const [genres, setGenres] = useState<string[]>(movie?.genres || ['Action']);
  const [languagesText, setLanguagesText] = useState((movie?.languages || ['Hindi', 'English']).join(', '));
  const [qualityTags, setQualityTags] = useState<string[]>(
    movie?.qualityTags || ['4K', '1080p', '720p', '480p'],
  );
  const [format, setFormat] = useState(movie?.format || 'WEB-DL');
  const [runtime, setRuntime] = useState(movie?.runtime || '2h 10m');
  const [rating, setRating] = useState(movie?.rating || '8.2');
  const [director, setDirector] = useState(movie?.director || '');
  const [cast, setCast] = useState(movie?.cast || '');
  const [synopsis, setSynopsis] = useState(movie?.synopsis || '');
  const [featuredInCarousel, setFeaturedInCarousel] = useState(movie?.featuredInCarousel ?? true);
  const [is4K, setIs4K] = useState(movie?.is4K ?? true);

  const [downloads, setDownloads] = useState<DownloadLink[]>(
    movie?.downloads && movie.downloads.length > 0
      ? movie.downloads
      : [
          {
            id: `dl-${Date.now()}-1`,
            label: '1080p Full HD [x264 / ESubs]',
            server: 'Dizital Server (India)',
            quality: '1080p',
            size: '2.0 GB',
            url: 'https://example.com/download/1080p',
          },
          {
            id: `dl-${Date.now()}-2`,
            label: '720p HD [HEVC]',
            server: 'Dizital Server (India) #2',
            quality: '720p',
            size: '950 MB',
            url: 'https://example.com/download/720p',
          },
        ],
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleSelection = (list: string[], item: string, setter: (next: string[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((x) => x !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleAutoGenerateTitle = () => {
    const cleanTitle = title.trim() || 'Untitled';
    const langs = languagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' & ');
    const quals = qualityTags.join(' ');
    const typeLabel = categories.includes('Web Series') ? 'Full Series' : 'Full Movie';
    setReleaseDisplayTitle(
      `${cleanTitle} (${year || '2026'}) ${format} [${langs || 'Hindi'}] ${quals} | ${typeLabel}`,
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload-poster', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Poster upload failed.');
      } else {
        setPosterUrl(data.url);
      }
    } catch {
      setError('Failed to upload poster image.');
    } finally {
      setUploading(false);
    }
  };

  const addDownloadRow = () => {
    setDownloads((prev) => [
      ...prev,
      {
        id: `dl-${Date.now()}-${prev.length + 1}`,
        label: '1080p HD Mirror',
        server: 'Dizital Server (India)',
        quality: '1080p',
        size: '1.5 GB',
        url: 'https://',
      },
    ]);
  };

  const updateDownloadRow = (idx: number, field: keyof DownloadLink, value: string) => {
    setDownloads((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const removeDownloadRow = (idx: number) => {
    setDownloads((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Movie title is required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        releaseDisplayTitle: releaseDisplayTitle.trim() || undefined,
        year: Number(year) || 2026,
        posterUrl: posterUrl.trim(),
        screenshots: screenshotsText
          .split(/\n|,/)
          .map((s) => s.trim())
          .filter(Boolean),
        categories,
        genres,
        languages: languagesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        qualityTags,
        format: format.trim(),
        runtime: runtime.trim(),
        rating: rating.trim(),
        director: director.trim(),
        cast: cast.trim(),
        synopsis: synopsis.trim(),
        featuredInCarousel,
        is4K,
        downloads: downloads.filter((d) => d.url.trim().length > 0),
      };

      const endpoint = isEditing && movie ? `/api/admin/movies/${movie.id}` : '/api/admin/movies';
      const method = isEditing ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save release.');
        return;
      }
      await onSaved();
    } catch {
      setError('Network error while saving release.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg bg-[#11131a] border border-white/10 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white px-2.5 py-1.5 rounded bg-white/5"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <h2 className="font-display text-lg font-bold text-white">
            {isEditing ? `Edit Release: ${movie?.title}` : 'Upload New Movie / Series'}
          </h2>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded bg-red-950/60 border border-red-500/40 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Title & Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="ed-title" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Movie / Series Name *
            </label>
            <input
              id="ed-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Crimson Meridian"
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#f5b942]"
            />
          </div>
          <div>
            <label htmlFor="ed-year" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Release Year
            </label>
            <input
              id="ed-year"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-[#f5b942]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="ed-display-title" className="block text-xs font-medium text-zinc-300">
              Full Card Display Title
            </label>
            <button
              type="button"
              onClick={handleAutoGenerateTitle}
              className="text-xs font-medium text-[#f5b942] hover:underline"
            >
              Auto-generate format title
            </button>
          </div>
          <input
            id="ed-display-title"
            type="text"
            value={releaseDisplayTitle}
            onChange={(e) => setReleaseDisplayTitle(e.target.value)}
            placeholder="Title (2026) WEB-DL [Hindi & English] 4K 1080p 720p | Full Movie"
            className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#f5b942]"
          />
        </div>

        {/* Poster Section */}
        <div className="grid grid-cols-1 md:grid-cols-[140px_1fr] gap-4 items-start bg-[#0a0c11] border border-white/10 rounded p-4">
          <div className="aspect-[2/3] w-[120px] rounded overflow-hidden border border-white/15 bg-[#11131a]">
            <img
              src={posterUrl}
              alt="Poster preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="space-y-3">
            <div>
              <label htmlFor="ed-poster" className="block text-xs font-medium text-zinc-300 mb-1">
                Poster Image URL
              </label>
              <input
                id="ed-poster"
                type="text"
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="https://... or upload from device"
                className="w-full rounded bg-[#11131a] border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#f5b942]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploading ? 'Uploading...' : 'Upload Poster File'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
              <select
                aria-label="Choose a built-in studio poster"
                value=""
                onChange={(e) => {
                  if (e.target.value) setPosterUrl(e.target.value);
                }}
                className="rounded bg-[#11131a] border border-white/15 px-3 py-2 text-xs text-zinc-200"
              >
                <option value="">Pick Built-in Poster...</option>
                {BUILTIN_POSTERS.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Specs Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label htmlFor="ed-format" className="block text-xs font-medium text-zinc-300 mb-1">
              Format
            </label>
            <input
              id="ed-format"
              type="text"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="ed-runtime" className="block text-xs font-medium text-zinc-300 mb-1">
              Runtime / Episodes
            </label>
            <input
              id="ed-runtime"
              type="text"
              value={runtime}
              onChange={(e) => setRuntime(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="ed-rating" className="block text-xs font-medium text-zinc-300 mb-1">
              Rating
            </label>
            <input
              id="ed-rating"
              type="text"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="ed-langs" className="block text-xs font-medium text-zinc-300 mb-1">
              Languages (comma separated)
            </label>
            <input
              id="ed-langs"
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        {/* Categories, Genres, Quality Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">Categories</span>
            <div className="flex flex-wrap gap-2">
              {settings.categories.map((cat) => {
                const active = categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleSelection(categories, cat, setCategories)}
                    className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#e11d48] border-[#e11d48] text-white'
                        : 'bg-[#0a0c11] border-white/15 text-zinc-300 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300 mb-2">Genres</span>
            <div className="flex flex-wrap gap-2">
              {settings.genres.map((g) => {
                const active = genres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleSelection(genres, g, setGenres)}
                    className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#f5b942] border-[#f5b942] text-black font-semibold'
                        : 'bg-[#0a0c11] border-white/15 text-zinc-300 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-zinc-300 mr-1">Quality Tags:</span>
            {['4K', '1080p', '720p', '480p'].map((q) => {
              const active = qualityTags.includes(q);
              return (
                <button
                  key={q}
                  type="button"
                  onClick={() => toggleSelection(qualityTags, q, setQualityTags)}
                  className={`px-2.5 py-1 rounded text-xs font-mono border ${
                    active
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-[#0a0c11] text-zinc-300 border-white/15'
                  }`}
                >
                  {q}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={featuredInCarousel}
              onChange={(e) => setFeaturedInCarousel(e.target.checked)}
              className="rounded accent-[#f5b942]"
            />
            <span>Feature in Top Carousel</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-200 cursor-pointer">
            <input
              type="checkbox"
              checked={is4K}
              onChange={(e) => setIs4K(e.target.checked)}
              className="rounded accent-[#f5b942]"
            />
            <span>Include in 4K Movies</span>
          </label>
        </div>

        {/* Director, Cast, Synopsis */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ed-director" className="block text-xs font-medium text-zinc-300 mb-1">
              Director
            </label>
            <input
              id="ed-director"
              type="text"
              value={director}
              onChange={(e) => setDirector(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label htmlFor="ed-cast" className="block text-xs font-medium text-zinc-300 mb-1">
              Cast
            </label>
            <input
              id="ed-cast"
              type="text"
              value={cast}
              onChange={(e) => setCast(e.target.value)}
              className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ed-synopsis" className="block text-xs font-medium text-zinc-300 mb-1">
            Synopsis / Storyline
          </label>
          <textarea
            id="ed-synopsis"
            rows={3}
            value={synopsis}
            onChange={(e) => setSynopsis(e.target.value)}
            className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label htmlFor="ed-shots" className="block text-xs font-medium text-zinc-300 mb-1">
            Screenshot URLs (optional, one per line)
          </label>
          <textarea
            id="ed-shots"
            rows={2}
            value={screenshotsText}
            onChange={(e) => setScreenshotsText(e.target.value)}
            className="w-full rounded bg-[#0a0c11] border border-white/15 px-3 py-2 text-xs font-mono text-white"
          />
        </div>

        {/* Download Links Builder */}
        <div className="pt-4 border-t border-white/10">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display text-base font-bold text-white">Download Links & Mirrors</h3>
              <p className="text-xs text-zinc-400">
                Add multi-resolution download URLs (4K, 1080p, 720p, 480p) for visitors.
              </p>
            </div>
            <button
              type="button"
              onClick={addDownloadRow}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#f5b942] text-black text-xs font-bold hover:bg-[#ffd633]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Download Link</span>
            </button>
          </div>

          <div className="space-y-3">
            {downloads.map((dl, idx) => (
              <div
                key={dl.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#0a0c11] border border-white/10 rounded p-3"
              >
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-zinc-400 mb-1">Button Label</label>
                  <input
                    type="text"
                    value={dl.label}
                    onChange={(e) => updateDownloadRow(idx, 'label', e.target.value)}
                    placeholder="1080p Full HD"
                    className="w-full rounded bg-[#11131a] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-zinc-400 mb-1">Server</label>
                  <input
                    type="text"
                    value={dl.server}
                    onChange={(e) => updateDownloadRow(idx, 'server', e.target.value)}
                    placeholder="Dizital Server (India)"
                    className="w-full rounded bg-[#11131a] border border-white/15 px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[11px] text-zinc-400 mb-1">Quality</label>
                  <input
                    type="text"
                    value={dl.quality}
                    onChange={(e) => updateDownloadRow(idx, 'quality', e.target.value)}
                    placeholder="1080p"
                    className="w-full rounded bg-[#11131a] border border-white/15 px-2 py-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-[11px] text-zinc-400 mb-1">Size</label>
                  <input
                    type="text"
                    value={dl.size}
                    onChange={(e) => updateDownloadRow(idx, 'size', e.target.value)}
                    placeholder="2.1 GB"
                    className="w-full rounded bg-[#11131a] border border-white/15 px-2 py-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] text-zinc-400 mb-1">Download URL *</label>
                  <input
                    type="url"
                    value={dl.url}
                    onChange={(e) => updateDownloadRow(idx, 'url', e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded bg-[#11131a] border border-white/15 px-2.5 py-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end pt-4 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => removeDownloadRow(idx)}
                    aria-label={`Remove download link ${idx + 1}`}
                    className="p-2 rounded text-zinc-400 hover:text-red-400 hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded border border-white/15 text-sm font-medium text-zinc-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-[#e11d48] hover:bg-[#be123c] text-white text-sm font-semibold disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>{saving ? 'Publishing...' : isEditing ? 'Save & Sync Live' : 'Publish & Sync Live'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
