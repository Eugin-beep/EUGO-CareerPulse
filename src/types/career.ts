export type WorkMode = 'On-site' | 'Hybrid' | 'Remote';

export type OpportunityJobType =
  | 'Full-Time'
  | 'Permanent'
  | 'Internship'
  | 'Part-Time'
  | 'Apprenticeship'
  | 'Government';

export type ApplicationStage =
  | 'Saved'
  | 'Applied'
  | 'Assessment'
  | 'Interview'
  | 'Selected'
  | 'Rejected';

export type NotificationType = 'match' | 'deadline' | 'status' | 'internship';

export type NavSection =
  | 'dashboard'
  | 'jobs'
  | 'tracker'
  | 'profile'
  | 'notifications'
  | 'resources'
  | 'admin';

export interface Opportunity {
  id: string;
  title: string;
  company: string;
  location: string;
  state: string;
  workMode: WorkMode;
  jobType: OpportunityJobType;
  category: string;
  department?: string;
  fresherEligible: boolean;
  experienceRequired?: string;
  degreeRequired: string;
  minPercentage: number;
  skillsRequired: string[];
  salaryOrStipend: string;
  deadline: string;
  postedDate: string;
  description: string;
  applyUrl: string;
  sourceName: string;
  verified: boolean;
  isDemo: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  degree: string;
  ugQualification: string;
  mcaGradYear: number;
  academicPercentage: number;
  skills: string[];
  preferredLocations: string[];
  preferredRoles: string[];
  internshipAvailable: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  opportunityId: string;
  jobTitle: string;
  company: string;
  location: string;
  deadline: string;
  applyUrl: string;
  stage: ApplicationStage;
  notes: string;
  appliedDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedOpportunityId: string;
  isRead: boolean;
  dedupKey: string;
  createdAt?: unknown;
}

export interface AdminRecord {
  uid: string;
  email: string;
  grantedBy: string;
  createdAt?: unknown;
}

export interface MatchResult {
  matchPercentage: number;
  eligibilityStatus: 'Eligible' | 'Partial Match' | 'Not Eligible';
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
  isExpired: boolean;
}

export type QuickFilterPill =
  | 'all'
  | 'internship'
  | 'full-time'
  | 'part-time'
  | 'apprenticeship'
  | 'government'
  | 'fresher'
  | 'experienced'
  | 'wfh'
  | 'on-site'
  | 'hybrid';

export interface SearchFilterState {
  query: string;
  categories: string[];
  company: string;
  location: string;
  jobType: '' | OpportunityJobType | 'Full-Time-All';
  experienceLevel: '' | 'Fresher' | 'Experienced';
  fresherOnly: boolean;
  degree: string;
  salaryFilter: '' | 'disclosed' | '3lpa-plus' | '6lpa-plus' | '15k-stipend' | 'high-stipend';
  workMode: '' | WorkMode;
  deadlineWindow: '' | '7days' | '15days' | '30days' | 'active';
  quickPill: QuickFilterPill;
}
