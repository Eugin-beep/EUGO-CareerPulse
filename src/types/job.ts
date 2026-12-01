export type ExperienceLevel = 'Fresher' | 'Experienced';

export type JobType = 'Full-Time' | 'Internship' | 'Walk-in' | 'Remote';

export interface JobListing {
  id: string;
  title: string;
  company: string;
  category: string;
  city: string;
  state: string;
  experienceLevel: ExperienceLevel;
  experienceRequired: string;
  salary: string | null;
  jobType: JobType;
  isRemote: boolean;
  isWalkIn: boolean;
  postedDate: string;
  expiresAt: string;
  description: string;
  sourceName: string;
  applyUrl: string;
}

export interface JobFeedPayload {
  schemaVersion: string;
  lastUpdated: string;
  sourceNote?: string;
  jobs: JobListing[];
}

export type QuickFilterType =
  | 'All'
  | 'Fresher'
  | 'Experienced'
  | 'Internship'
  | 'Full-Time'
  | 'Remote'
  | 'Walk-in'
  | 'Recently Posted';

export interface JobFilterState {
  query: string;
  category: string;
  state: string;
  city: string;
  company: string;
  quickFilter: QuickFilterType;
}

export interface PipelineStats {
  totalRaw: number;
  duplicatesRemoved: number;
  expiredRemoved: number;
  activeCount: number;
  lastUpdated: string;
}

export interface CompanyInfo {
  name: string;
  shortCode: string;
  hqIndia: string;
  focus: string;
  careersUrl: string;
}

export interface CareerResource {
  id: string;
  category: 'Career Resources' | 'Interview Preparation';
  title: string;
  summary: string;
  checklist: string[];
  estimatedRead: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
