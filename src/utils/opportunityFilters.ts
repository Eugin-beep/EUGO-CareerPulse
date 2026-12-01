import { normalizeIndustryCategory } from '../data/portalMetadata';
import type { MatchResult, Opportunity, SearchFilterState } from '../types/career';
import { daysUntilDeadline, isOpportunityExpired } from './matchingEngine';

export type SortOrder = 'match' | 'deadline' | 'newest';

export type EvaluatedOpportunity = {
  opportunity: Opportunity;
  match: MatchResult;
};

function extractSalaryNumbers(text: string): number[] {
  const matches = text.replace(/,/g, '').match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map((m) => Number.parseFloat(m)).filter((n) => Number.isFinite(n));
}

function matchesQualificationFilter(degreeRequired: string, filterValue: string): boolean {
  const req = (degreeRequired || '').toLowerCase();
  const f = filterValue.toLowerCase();
  if (!f) return true;
  if (!req || req === 'not specified') return false;
  if (req.includes(f)) return true;

  switch (f) {
    case 'any graduate':
      return req.includes('any') || req.includes('graduate');
    case 'b.com':
      return req.includes('b.com') || req.includes('m.com') || req.includes('ca ') || req.includes('commerce');
    case 'mba':
      return req.includes('mba') || req.includes('bba') || req.includes('pgdm');
    case 'b.tech':
      return req.includes('b.tech') || req.includes('b.e') || req.includes('diploma') || req.includes('engineering');
    case 'mca':
      return req.includes('mca') || req.includes('bca') || req.includes('b.sc it') || req.includes('computer');
    case 'nursing':
      return req.includes('nursing') || req.includes('gnm') || req.includes('anm') || req.includes('medical');
    case 'b.pharm':
      return req.includes('b.pharm') || req.includes('m.pharm') || req.includes('pharm');
    case 'b.ed':
      return req.includes('b.ed') || req.includes('teaching') || req.includes('ctet') || req.includes('tet');
    case 'llb':
      return req.includes('llb') || req.includes('llm') || req.includes('law');
    case 'b.sc':
      return req.includes('b.sc') || req.includes('m.sc');
    case '12th':
      return req.includes('12th') || req.includes('hsc');
    default:
      return req.includes(f);
  }
}

function isExperiencedRole(opp: Opportunity): boolean {
  if (!opp.fresherEligible) return true;
  const exp = (opp.experienceRequired || '').toLowerCase();
  return /\b[1-9]\+?\s*(yr|year)|experience|senior|lead|manager/i.test(exp);
}

export function filterAndSortOpportunities(
  evaluated: EvaluatedOpportunity[],
  filters: SearchFilterState,
  sortOrder: SortOrder = 'match',
  referenceDate: Date = new Date()
): EvaluatedOpportunity[] {
  const rawQuery = filters.query.trim().toLowerCase();
  const queryTokens = rawQuery
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const meaningfulTokens =
    queryTokens.length > 1
      ? queryTokens.filter((t) => t !== 'job' && t !== 'jobs' && t !== 'role' && t !== 'roles')
      : queryTokens;

  return evaluated
    .filter(({ opportunity }) => {
      const normCategory = normalizeIndustryCategory(opportunity.category);

      // Free-text multi-field search
      if (rawQuery) {
        const haystack = [
          opportunity.title,
          opportunity.company,
          opportunity.category,
          normCategory,
          opportunity.department || '',
          opportunity.location,
          opportunity.state,
          opportunity.jobType,
          opportunity.workMode,
          opportunity.degreeRequired,
          opportunity.experienceRequired || '',
          opportunity.description,
          ...opportunity.skillsRequired,
        ]
          .join(' ')
          .toLowerCase();

        const phraseMatch = haystack.includes(rawQuery);
        const tokenMatch =
          meaningfulTokens.length > 0 &&
          meaningfulTokens.every((token) => {
            if (token === 'govt' || token === 'government') {
              return (
                haystack.includes('government') ||
                haystack.includes('govt') ||
                haystack.includes('public sector') ||
                opportunity.jobType === 'Government'
              );
            }
            if (token === 'wfh') {
              return opportunity.workMode === 'Remote' || haystack.includes('work from home') || haystack.includes('remote');
            }
            return haystack.includes(token);
          });

        if (!phraseMatch && !tokenMatch) return false;
      }

      // Quick filter pill
      switch (filters.quickPill) {
        case 'internship':
          if (opportunity.jobType !== 'Internship') return false;
          break;
        case 'full-time':
          if (opportunity.jobType !== 'Full-Time' && opportunity.jobType !== 'Permanent') return false;
          break;
        case 'part-time':
          if (opportunity.jobType !== 'Part-Time') return false;
          break;
        case 'apprenticeship':
          if (opportunity.jobType !== 'Apprenticeship') return false;
          break;
        case 'government':
          if (
            opportunity.jobType !== 'Government' &&
            normCategory !== 'Government & Public Sector'
          ) {
            return false;
          }
          break;
        case 'fresher':
          if (!opportunity.fresherEligible) return false;
          break;
        case 'experienced':
          if (!isExperiencedRole(opportunity)) return false;
          break;
        case 'wfh':
          if (opportunity.workMode !== 'Remote' && normCategory !== 'Work From Home') return false;
          break;
        case 'on-site':
          if (opportunity.workMode !== 'On-site') return false;
          break;
        case 'hybrid':
          if (opportunity.workMode !== 'Hybrid') return false;
          break;
        case 'all':
        default:
          break;
      }

      // Multi-select industry categories
      if (filters.categories.length > 0 && !filters.categories.includes(normCategory)) {
        return false;
      }

      if (filters.company && opportunity.company !== filters.company) {
        return false;
      }

      if (filters.location) {
        const locNorm = filters.location.toLowerCase();
        const locMatches =
          opportunity.location.toLowerCase().includes(locNorm) ||
          opportunity.state.toLowerCase() === locNorm ||
          (locNorm === 'remote' && opportunity.workMode === 'Remote');
        if (!locMatches) return false;
      }

      if (filters.jobType) {
        if (filters.jobType === 'Full-Time-All') {
          if (opportunity.jobType !== 'Full-Time' && opportunity.jobType !== 'Permanent') {
            return false;
          }
        } else if (opportunity.jobType !== filters.jobType) {
          return false;
        }
      }

      if (filters.workMode && opportunity.workMode !== filters.workMode) {
        return false;
      }

      if (filters.experienceLevel === 'Fresher' && !opportunity.fresherEligible) {
        return false;
      }
      if (filters.experienceLevel === 'Experienced' && !isExperiencedRole(opportunity)) {
        return false;
      }

      if (filters.fresherOnly && !opportunity.fresherEligible) {
        return false;
      }

      if (filters.degree && !matchesQualificationFilter(opportunity.degreeRequired, filters.degree)) {
        return false;
      }

      // Salary / Stipend filter
      const salaryRaw = (opportunity.salaryOrStipend || '').trim();
      const salaryLower = salaryRaw.toLowerCase();
      if (filters.salaryFilter === 'disclosed') {
        if (!salaryRaw || salaryLower === 'not specified') return false;
      } else if (filters.salaryFilter === '3lpa-plus') {
        const nums = extractSalaryNumbers(salaryRaw);
        const maxVal = nums.length > 0 ? Math.max(...nums) : 0;
        const ok =
          (salaryLower.includes('lpa') && maxVal >= 3) ||
          salaryLower.includes('pay level') ||
          (salaryLower.includes('month') && maxVal >= 25000);
        if (!ok) return false;
      } else if (filters.salaryFilter === '6lpa-plus') {
        const nums = extractSalaryNumbers(salaryRaw);
        const maxVal = nums.length > 0 ? Math.max(...nums) : 0;
        const ok = (salaryLower.includes('lpa') && maxVal >= 6) || salaryLower.includes('pay level');
        if (!ok) return false;
      } else if (filters.salaryFilter === '15k-stipend') {
        const nums = extractSalaryNumbers(salaryRaw);
        const maxVal = nums.length > 0 ? Math.max(...nums) : 0;
        if (!salaryLower.includes('month') || maxVal < 15000) return false;
      } else if (filters.salaryFilter === 'high-stipend') {
        const nums = extractSalaryNumbers(salaryRaw);
        const maxVal = nums.length > 0 ? Math.max(...nums) : 0;
        if (!salaryLower.includes('month') || maxVal < 25000) return false;
      }

      // Deadline filter
      if (filters.deadlineWindow) {
        if (isOpportunityExpired(opportunity.deadline, referenceDate)) return false;
        if (filters.deadlineWindow !== 'active') {
          const days = daysUntilDeadline(opportunity.deadline, referenceDate);
          if (days === null) return false;
          if (filters.deadlineWindow === '7days' && days > 7) return false;
          if (filters.deadlineWindow === '15days' && days > 15) return false;
          if (filters.deadlineWindow === '30days' && days > 30) return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      if (sortOrder === 'deadline') {
        const aTime = a.opportunity.deadline ? Date.parse(a.opportunity.deadline) : Infinity;
        const bTime = b.opportunity.deadline ? Date.parse(b.opportunity.deadline) : Infinity;
        return (Number.isNaN(aTime) ? Infinity : aTime) - (Number.isNaN(bTime) ? Infinity : bTime);
      }
      if (sortOrder === 'newest') {
        const aTime = Date.parse(a.opportunity.postedDate);
        const bTime = Date.parse(b.opportunity.postedDate);
        return (Number.isNaN(bTime) ? 0 : bTime) - (Number.isNaN(aTime) ? 0 : aTime);
      }
      return b.match.matchPercentage - a.match.matchPercentage;
    });
}
