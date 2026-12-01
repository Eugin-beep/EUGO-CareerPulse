import type { JobFilterState, JobListing, PipelineStats } from '../types/job';

const RECENT_DAYS_THRESHOLD = 7;

export function normalizeAndCleanJobs(
  rawJobs: JobListing[],
  lastUpdated: string,
  referenceNow: Date = new Date()
): { jobs: JobListing[]; stats: PipelineStats } {
  const seenKeys = new Set<string>();
  const activeJobs: JobListing[] = [];
  let duplicatesRemoved = 0;
  let expiredRemoved = 0;

  const todayMidnight = new Date(
    referenceNow.getFullYear(),
    referenceNow.getMonth(),
    referenceNow.getDate()
  ).getTime();

  for (const job of rawJobs) {
    if (!job || !job.title || !job.company || !job.applyUrl) continue;

    const expiryTime = Date.parse(job.expiresAt);
    if (!Number.isNaN(expiryTime) && expiryTime < todayMidnight) {
      expiredRemoved += 1;
      continue;
    }

    const dedupKey = `${job.title.trim().toLowerCase()}::${job.company.trim().toLowerCase()}::${job.city.trim().toLowerCase()}`;
    if (seenKeys.has(dedupKey)) {
      duplicatesRemoved += 1;
      continue;
    }

    seenKeys.add(dedupKey);
    activeJobs.push(job);
  }

  activeJobs.sort((a, b) => Date.parse(b.postedDate) - Date.parse(a.postedDate));

  return {
    jobs: activeJobs,
    stats: {
      totalRaw: rawJobs.length,
      duplicatesRemoved,
      expiredRemoved,
      activeCount: activeJobs.length,
      lastUpdated,
    },
  };
}

export function isRecentlyPosted(postedDate: string, referenceNow: Date = new Date()): boolean {
  const postedMs = Date.parse(postedDate);
  if (Number.isNaN(postedMs)) return false;
  const diffDays = (referenceNow.getTime() - postedMs) / (1000 * 60 * 60 * 24);
  return diffDays <= RECENT_DAYS_THRESHOLD;
}

export function filterJobs(
  jobs: JobListing[],
  filters: JobFilterState,
  referenceNow: Date = new Date()
): JobListing[] {
  const q = filters.query.trim().toLowerCase();

  return jobs.filter((job) => {
    if (q) {
      const searchable = [
        job.title,
        job.company,
        job.category,
        job.city,
        job.state,
        job.description,
        job.experienceRequired,
        job.jobType,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    if (filters.category && job.category !== filters.category) {
      return false;
    }

    if (filters.state && job.state !== filters.state) {
      return false;
    }

    if (filters.city && job.city !== filters.city) {
      return false;
    }

    if (filters.company && job.company !== filters.company) {
      return false;
    }

    switch (filters.quickFilter) {
      case 'Fresher':
        return job.experienceLevel === 'Fresher';
      case 'Experienced':
        return job.experienceLevel === 'Experienced';
      case 'Internship':
        return job.jobType === 'Internship' || job.category === 'Internships';
      case 'Full-Time':
        return job.jobType === 'Full-Time';
      case 'Remote':
        return job.isRemote || job.jobType === 'Remote';
      case 'Walk-in':
        return job.isWalkIn || job.jobType === 'Walk-in';
      case 'Recently Posted':
        return isRecentlyPosted(job.postedDate, referenceNow);
      case 'All':
      default:
        return true;
    }
  });
}

export function formatIndianDate(isoDate: string): string {
  if (!isoDate || !isoDate.trim()) return 'Not specified';
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(parsed));
}
