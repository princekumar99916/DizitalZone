export interface DownloadLink {
  id: string;
  label: string;
  server: string;
  quality: string;
  size: string;
  url: string;
}

export interface MovieItem {
  id: string;
  slug: string;
  title: string;
  releaseDisplayTitle: string;
  year: number;
  posterUrl: string;
  screenshots: string[];
  categories: string[];
  genres: string[];
  languages: string[];
  qualityTags: string[];
  format: string;
  runtime: string;
  rating: string;
  director: string;
  cast: string;
  synopsis: string;
  featuredInCarousel: boolean;
  is4K: boolean;
  downloads: DownloadLink[];
  downloadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SiteSettings {
  brandName: string;
  brandAccent: string;
  copyrightText: string;
  reservedText: string;
  noticePrimaryEnabled: boolean;
  noticePrimaryLabel: string;
  noticePrimaryText: string;
  noticePrimaryLinkText: string;
  noticePrimaryLinkUrl: string;
  noticeSecondaryEnabled: boolean;
  noticeSecondaryText: string;
  noticeSecondaryLinkText: string;
  noticeSecondaryLinkUrl: string;
  featuredButtonLabel: string;
  homeSectionTitle: string;
  itemsPerPage: number;
  categories: string[];
  genres: string[];
}

export interface CommunityLink {
  id: string;
  label: string;
  handle: string;
  url: string;
}

export interface PageContent {
  disclaimerTitle: string;
  disclaimerBody: string;
  howToDownloadTitle: string;
  howToDownloadSteps: string[];
  howToDownloadNote: string;
  joinGroupTitle: string;
  joinGroupDescription: string;
  joinGroupLinks: CommunityLink[];
  requestPageTitle: string;
  requestPageSubtitle: string;
}

export interface MovieRequest {
  id: string;
  title: string;
  yearOrLanguage: string;
  notes: string;
  requesterName: string;
  status: 'Pending' | 'Fulfilled' | 'Closed';
  createdAt: string;
}

export interface IssueReport {
  id: string;
  contactEmail: string;
  issueType: string;
  subject: string;
  description: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: string;
}

export type PublicIssueSummary = Omit<IssueReport, 'contactEmail'>;

export interface SiteBaseData {
  settings: SiteSettings;
  pages: PageContent;
  movies: MovieItem[];
  updatedAt: string;
}

export interface PublicSiteData extends SiteBaseData {
  publicRequests: MovieRequest[];
  publicIssues: PublicIssueSummary[];
}

export interface AdminSiteData extends SiteBaseData {
  requests: MovieRequest[];
  issues: IssueReport[];
}

export type ActiveRoute =
  | { view: 'home' }
  | { view: 'movie'; slug: string }
  | {
      view: 'page';
      page: 'disclaimer' | 'how-to-download' | 'join-group' | 'request-movie' | 'report-issue';
      initialSubject?: string;
    }
  | { view: 'admin' };
