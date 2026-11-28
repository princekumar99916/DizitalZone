import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Response } from 'express';
import type {
  AdminSiteData,
  DownloadLink,
  IssueReport,
  MovieItem,
  MovieRequest,
  PageContent,
  PublicSiteData,
  SiteSettings,
} from '../src/shared/types.ts';
import { isSafeHttpUrl, isSafeImageSource, isValidEmail, slugifyTitle } from '../src/utils/catalog.ts';
import { INITIAL_SITE_DATA } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'site-data.json');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

let cachedData: AdminSiteData | null = null;
const sseClients = new Set<Response>();

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function loadSiteData(): AdminSiteData {
  if (cachedData) {
    return cachedData;
  }
  ensureDirs();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as AdminSiteData;
      if (parsed && parsed.settings && parsed.pages && Array.isArray(parsed.movies)) {
        const migratedSettings = { ...INITIAL_SITE_DATA.settings, ...parsed.settings };
        if (migratedSettings.brandName === 'PRINCEHUB') {
          migratedSettings.brandName = 'Dizital';
          migratedSettings.brandAccent = 'Zone';
          migratedSettings.copyrightText = '2026 © DizitalZone';
          migratedSettings.noticePrimaryText = migratedSettings.noticePrimaryText.replace(/PRINCEHUB4U/g, 'DizitalZone');
        }
        const loaded: AdminSiteData = {
          settings: migratedSettings,
          pages: { ...INITIAL_SITE_DATA.pages, ...parsed.pages },
          movies: parsed.movies,
          requests: Array.isArray(parsed.requests) ? parsed.requests : [],
          issues: Array.isArray(parsed.issues) ? parsed.issues : [],
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
        cachedData = loaded;
        return loaded;
      }
    } catch {
      // Fall back to initial seed if file is corrupted
    }
  }
  const initial: AdminSiteData = structuredClone(INITIAL_SITE_DATA);
  cachedData = initial;
  saveSiteData(initial, false);
  return initial;
}

export function getPublicSiteData(): PublicSiteData {
  const data = loadSiteData();
  return {
    settings: data.settings,
    pages: data.pages,
    movies: data.movies,
    publicRequests: data.requests,
    publicIssues: data.issues.map(({ id, issueType, subject, description, status, createdAt }) => ({
      id,
      issueType,
      subject,
      description,
      status,
      createdAt,
    })),
    updatedAt: data.updatedAt,
  };
}

function saveSiteData(data: AdminSiteData, broadcast = true): AdminSiteData {
  ensureDirs();
  data.updatedAt = new Date().toISOString();
  cachedData = data;
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
  if (broadcast) {
    broadcastSiteUpdate();
  }
  return data;
}

export function registerSseClient(res: Response): void {
  sseClients.add(res);
  res.on('close', () => {
    sseClients.delete(res);
  });
}

export function broadcastSiteUpdate(): void {
  const payload = JSON.stringify(getPublicSiteData());
  for (const client of sseClients) {
    try {
      client.write(`event: site-update\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function updateSettings(input: Partial<SiteSettings>): SiteSettings {
  const data = loadSiteData();
  const next: SiteSettings = {
    ...data.settings,
    brandName: (input.brandName ?? data.settings.brandName).trim().slice(0, 40) || 'Dizital',
    brandAccent: (input.brandAccent ?? data.settings.brandAccent).trim().slice(0, 12),
    copyrightText: (input.copyrightText ?? data.settings.copyrightText).trim().slice(0, 80) || '2026 © DizitalZone',
    reservedText: (input.reservedText ?? data.settings.reservedText).trim().slice(0, 100) || 'All Rights Reserved.',
    noticePrimaryEnabled:
      typeof input.noticePrimaryEnabled === 'boolean'
        ? input.noticePrimaryEnabled
        : data.settings.noticePrimaryEnabled,
    noticePrimaryLabel: (input.noticePrimaryLabel ?? data.settings.noticePrimaryLabel).trim().slice(0, 40),
    noticePrimaryText: (input.noticePrimaryText ?? data.settings.noticePrimaryText).trim().slice(0, 320),
    noticePrimaryLinkText: (input.noticePrimaryLinkText ?? data.settings.noticePrimaryLinkText).trim().slice(0, 60),
    noticePrimaryLinkUrl: validateLinkOrAnchor(
      input.noticePrimaryLinkUrl ?? data.settings.noticePrimaryLinkUrl,
      '#how-to-download',
    ),
    noticeSecondaryEnabled:
      typeof input.noticeSecondaryEnabled === 'boolean'
        ? input.noticeSecondaryEnabled
        : data.settings.noticeSecondaryEnabled,
    noticeSecondaryText: (input.noticeSecondaryText ?? data.settings.noticeSecondaryText).trim().slice(0, 320),
    noticeSecondaryLinkText: (input.noticeSecondaryLinkText ?? data.settings.noticeSecondaryLinkText)
      .trim()
      .slice(0, 60),
    noticeSecondaryLinkUrl: validateLinkOrAnchor(
      input.noticeSecondaryLinkUrl ?? data.settings.noticeSecondaryLinkUrl,
      '#join-group',
    ),
    featuredButtonLabel:
      (input.featuredButtonLabel ?? data.settings.featuredButtonLabel).trim().slice(0, 30) || '4K Movies',
    homeSectionTitle:
      (input.homeSectionTitle ?? data.settings.homeSectionTitle).trim().slice(0, 60) || 'Latest Releases',
    itemsPerPage: Math.min(50, Math.max(5, Number(input.itemsPerPage) || data.settings.itemsPerPage)),
    categories: Array.isArray(input.categories)
      ? input.categories.map((c) => String(c).trim()).filter(Boolean).slice(0, 16)
      : data.settings.categories,
    genres: Array.isArray(input.genres)
      ? input.genres.map((g) => String(g).trim()).filter(Boolean).slice(0, 24)
      : data.settings.genres,
  };
  data.settings = next;
  saveSiteData(data);
  return next;
}

function validateLinkOrAnchor(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('#')) return trimmed;
  return isSafeHttpUrl(trimmed) ? trimmed : fallback;
}

export function updatePages(input: Partial<PageContent>): PageContent {
  const data = loadSiteData();
  const next: PageContent = {
    disclaimerTitle: (input.disclaimerTitle ?? data.pages.disclaimerTitle).trim().slice(0, 100) || 'Disclaimer',
    disclaimerBody: (input.disclaimerBody ?? data.pages.disclaimerBody).trim().slice(0, 4000),
    howToDownloadTitle:
      (input.howToDownloadTitle ?? data.pages.howToDownloadTitle).trim().slice(0, 100) || 'How To Download ?',
    howToDownloadSteps: Array.isArray(input.howToDownloadSteps)
      ? input.howToDownloadSteps.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
      : data.pages.howToDownloadSteps,
    howToDownloadNote: (input.howToDownloadNote ?? data.pages.howToDownloadNote).trim().slice(0, 500),
    joinGroupTitle:
      (input.joinGroupTitle ?? data.pages.joinGroupTitle).trim().slice(0, 100) || 'Join Our Group !',
    joinGroupDescription: (input.joinGroupDescription ?? data.pages.joinGroupDescription).trim().slice(0, 1000),
    joinGroupLinks: Array.isArray(input.joinGroupLinks)
      ? input.joinGroupLinks
          .map((lnk, idx) => ({
            id: String(lnk.id || `grp-${idx + 1}`),
            label: String(lnk.label || '').trim().slice(0, 80),
            handle: String(lnk.handle || '').trim().slice(0, 80),
            url: isSafeHttpUrl(String(lnk.url || '')) ? String(lnk.url).trim() : 'https://t.me/',
          }))
          .filter((lnk) => lnk.label.length > 0)
          .slice(0, 12)
      : data.pages.joinGroupLinks,
    requestPageTitle:
      (input.requestPageTitle ?? data.pages.requestPageTitle).trim().slice(0, 100) || 'Movie Request Page',
    requestPageSubtitle: (input.requestPageSubtitle ?? data.pages.requestPageSubtitle).trim().slice(0, 600),
  };
  data.pages = next;
  saveSiteData(data);
  return next;
}

function sanitizeDownloadLinks(links: unknown): DownloadLink[] {
  if (!Array.isArray(links)) return [];
  const clean: DownloadLink[] = [];
  for (const item of links) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Partial<DownloadLink>;
    const url = String(raw.url || '').trim();
    if (!isSafeHttpUrl(url)) continue;
    clean.push({
      id: String(raw.id || crypto.randomUUID()),
      label: String(raw.label || 'Download Link').trim().slice(0, 120),
      server: String(raw.server || 'Dizital Server (India)').trim().slice(0, 60),
      quality: String(raw.quality || '1080p').trim().slice(0, 30),
      size: String(raw.size || '—').trim().slice(0, 30),
      url,
    });
  }
  return clean;
}

function sanitizeStringArray(arr: unknown, max = 12): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => String(item).trim())
    .filter(Boolean)
    .slice(0, max);
}

export function createMovie(input: Partial<MovieItem>): { ok: true; movie: MovieItem } | { ok: false; error: string } {
  const title = String(input.title || '').trim();
  if (!title) {
    return { ok: false, error: 'Movie title is required.' };
  }
  const posterUrl = String(input.posterUrl || '').trim();
  if (posterUrl && !isSafeImageSource(posterUrl)) {
    return { ok: false, error: 'Poster URL must be a valid http(s) URL, relative /uploads path, or image file.' };
  }

  const data = loadSiteData();
  const id = `mov-${crypto.randomUUID().slice(0, 8)}`;
  const baseSlug = slugifyTitle(input.slug ? String(input.slug) : `${title}-${input.year || 2026}`);
  let slug = baseSlug;
  let counter = 2;
  while (data.movies.some((m) => m.slug === slug)) {
    slug = `${baseSlug}-${counter++}`;
  }

  const now = new Date().toISOString();
  const qualityTags = sanitizeStringArray(input.qualityTags, 8);
  const downloads = sanitizeDownloadLinks(input.downloads);
  const year = Number(input.year) || new Date().getFullYear();

  const movie: MovieItem = {
    id,
    slug,
    title: title.slice(0, 140),
    releaseDisplayTitle:
      String(input.releaseDisplayTitle || '').trim().slice(0, 260) ||
      `${title} (${year}) ${String(input.format || 'WEB-DL').trim()} ${qualityTags.join(' ')} | Full Movie`.trim(),
    year,
    posterUrl: posterUrl || '/src/assets/images/poster_crimson_meridian_1795784917526.jpg',
    screenshots: sanitizeStringArray(input.screenshots, 8).filter((u) => isSafeImageSource(u)),
    categories: sanitizeStringArray(input.categories, 10),
    genres: sanitizeStringArray(input.genres, 10),
    languages: sanitizeStringArray(input.languages, 10),
    qualityTags: qualityTags.length > 0 ? qualityTags : ['1080p', '720p'],
    format: String(input.format || 'WEB-DL').trim().slice(0, 40),
    runtime: String(input.runtime || '2h 00m').trim().slice(0, 40),
    rating: String(input.rating || '8.0').trim().slice(0, 16),
    director: String(input.director || 'PRINCE Studio').trim().slice(0, 120),
    cast: String(input.cast || '').trim().slice(0, 300),
    synopsis: String(input.synopsis || '').trim().slice(0, 3000),
    featuredInCarousel: Boolean(input.featuredInCarousel),
    is4K: Boolean(input.is4K) || qualityTags.some((q) => q.toLowerCase().includes('4k')),
    downloads,
    downloadCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  data.movies.unshift(movie);
  saveSiteData(data);
  return { ok: true, movie };
}

export function updateMovie(
  id: string,
  input: Partial<MovieItem>,
): { ok: true; movie: MovieItem } | { ok: false; error: string } {
  const data = loadSiteData();
  const idx = data.movies.findIndex((m) => m.id === id);
  if (idx === -1) {
    return { ok: false, error: 'Movie not found.' };
  }

  const existing = data.movies[idx];
  const title = input.title !== undefined ? String(input.title).trim() : existing.title;
  if (!title) {
    return { ok: false, error: 'Movie title cannot be empty.' };
  }

  const posterUrl = input.posterUrl !== undefined ? String(input.posterUrl).trim() : existing.posterUrl;
  if (posterUrl && !isSafeImageSource(posterUrl)) {
    return { ok: false, error: 'Poster URL must be a valid http(s) URL or uploaded image.' };
  }

  const qualityTags =
    input.qualityTags !== undefined ? sanitizeStringArray(input.qualityTags, 8) : existing.qualityTags;
  const downloads = input.downloads !== undefined ? sanitizeDownloadLinks(input.downloads) : existing.downloads;
  const year = input.year !== undefined ? Number(input.year) || existing.year : existing.year;

  const updated: MovieItem = {
    ...existing,
    title: title.slice(0, 140),
    releaseDisplayTitle:
      input.releaseDisplayTitle !== undefined
        ? String(input.releaseDisplayTitle).trim().slice(0, 260) || existing.releaseDisplayTitle
        : existing.releaseDisplayTitle,
    year,
    posterUrl: posterUrl || existing.posterUrl,
    screenshots:
      input.screenshots !== undefined
        ? sanitizeStringArray(input.screenshots, 8).filter((u) => isSafeImageSource(u))
        : existing.screenshots,
    categories: input.categories !== undefined ? sanitizeStringArray(input.categories, 10) : existing.categories,
    genres: input.genres !== undefined ? sanitizeStringArray(input.genres, 10) : existing.genres,
    languages: input.languages !== undefined ? sanitizeStringArray(input.languages, 10) : existing.languages,
    qualityTags,
    format: input.format !== undefined ? String(input.format).trim().slice(0, 40) : existing.format,
    runtime: input.runtime !== undefined ? String(input.runtime).trim().slice(0, 40) : existing.runtime,
    rating: input.rating !== undefined ? String(input.rating).trim().slice(0, 16) : existing.rating,
    director: input.director !== undefined ? String(input.director).trim().slice(0, 120) : existing.director,
    cast: input.cast !== undefined ? String(input.cast).trim().slice(0, 300) : existing.cast,
    synopsis: input.synopsis !== undefined ? String(input.synopsis).trim().slice(0, 3000) : existing.synopsis,
    featuredInCarousel:
      input.featuredInCarousel !== undefined ? Boolean(input.featuredInCarousel) : existing.featuredInCarousel,
    is4K: input.is4K !== undefined ? Boolean(input.is4K) : existing.is4K,
    downloads,
    updatedAt: new Date().toISOString(),
  };

  data.movies[idx] = updated;
  saveSiteData(data);
  return { ok: true, movie: updated };
}

export function deleteMovie(id: string): boolean {
  const data = loadSiteData();
  const prevLen = data.movies.length;
  data.movies = data.movies.filter((m) => m.id !== id);
  if (data.movies.length === prevLen) return false;
  saveSiteData(data);
  return true;
}

export function incrementDownloadCount(id: string): MovieItem | null {
  const data = loadSiteData();
  const movie = data.movies.find((m) => m.id === id);
  if (!movie) return null;
  movie.downloadCount = (movie.downloadCount || 0) + 1;
  saveSiteData(data);
  return movie;
}

export function addMovieRequest(input: {
  title: string;
  yearOrLanguage?: string;
  notes?: string;
  requesterName?: string;
}): { ok: true; request: MovieRequest } | { ok: false; error: string } {
  const title = String(input.title || '').trim();
  if (!title) {
    return { ok: false, error: 'Please enter the movie or series title.' };
  }
  const data = loadSiteData();
  const reqItem: MovieRequest = {
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    title: title.slice(0, 160),
    yearOrLanguage: String(input.yearOrLanguage || '').trim().slice(0, 100),
    notes: String(input.notes || '').trim().slice(0, 500),
    requesterName: String(input.requesterName || 'Guest').trim().slice(0, 80) || 'Guest',
    status: 'Pending',
    createdAt: new Date().toISOString(),
  };
  data.requests.unshift(reqItem);
  saveSiteData(data);
  return { ok: true, request: reqItem };
}

export function updateMovieRequestStatus(
  id: string,
  status: MovieRequest['status'],
): MovieRequest | null {
  const data = loadSiteData();
  const item = data.requests.find((r) => r.id === id);
  if (!item) return null;
  item.status = status;
  saveSiteData(data);
  return item;
}

export function deleteMovieRequest(id: string): boolean {
  const data = loadSiteData();
  const prev = data.requests.length;
  data.requests = data.requests.filter((r) => r.id !== id);
  if (data.requests.length === prev) return false;
  saveSiteData(data);
  return true;
}

export function getMovieRequestsByIds(ids: string[]): MovieRequest[] {
  const data = loadSiteData();
  const idSet = new Set(ids.map((id) => String(id).trim()).filter(Boolean));
  return data.requests.filter((r) => idSet.has(r.id));
}

export function addIssueReport(input: {
  contactEmail?: string;
  issueType?: string;
  subject?: string;
  description?: string;
}): { ok: true; issue: IssueReport } | { ok: false; error: string } {
  const contactEmail = String(input.contactEmail || '').trim();
  if (!isValidEmail(contactEmail)) {
    return {
      ok: false,
      error: 'A valid contact email address is required so we can follow up on your issue.',
    };
  }
  const subject = String(input.subject || '').trim();
  if (!subject) {
    return { ok: false, error: 'Please specify the movie title or issue subject.' };
  }
  const description = String(input.description || '').trim();
  if (!description) {
    return { ok: false, error: 'Please describe the issue you encountered.' };
  }

  const data = loadSiteData();
  const issue: IssueReport = {
    id: `iss-${crypto.randomUUID().slice(0, 8)}`,
    contactEmail: contactEmail.slice(0, 160),
    issueType: String(input.issueType || 'Broken Download Link').trim().slice(0, 60),
    subject: subject.slice(0, 160),
    description: description.slice(0, 1000),
    status: 'Open',
    createdAt: new Date().toISOString(),
  };
  data.issues.unshift(issue);
  saveSiteData(data);
  return { ok: true, issue };
}

export function updateIssueStatus(id: string, status: IssueReport['status']): IssueReport | null {
  const data = loadSiteData();
  const item = data.issues.find((i) => i.id === id);
  if (!item) return null;
  item.status = status;
  saveSiteData(data);
  return item;
}

export function deleteIssueReport(id: string): boolean {
  const data = loadSiteData();
  const prev = data.issues.length;
  data.issues = data.issues.filter((i) => i.id !== id);
  if (data.issues.length === prev) return false;
  saveSiteData(data);
  return true;
}

export function saveUploadedPoster(dataUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([a-zA-Z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) {
    return { ok: false, error: 'Unsupported image format. Please upload PNG, JPG, or WebP.' };
  }
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    return { ok: false, error: 'Image size must be 4 MB or less.' };
  }
  ensureDirs();
  const filename = `poster-${crypto.randomUUID()}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return { ok: false, error: 'Invalid upload destination.' };
  }
  fs.writeFileSync(resolved, buffer);
  return { ok: true, url: `/uploads/${filename}` };
}
