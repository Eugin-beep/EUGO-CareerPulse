import { normalizeIndustryCategory } from '../data/portalMetadata';
import type { MatchResult, Opportunity, UserProfile } from '../types/career';

const DEFAULT_PREVIEW_PROFILE: UserProfile = {
  uid: 'guest-preview',
  name: 'All-Industry Candidate Preview',
  email: '',
  role: 'student',
  degree: 'Any Graduate',
  ugQualification: 'Graduate / Diploma',
  mcaGradYear: 2026,
  academicPercentage: 70,
  skills: ['MS Excel', 'Communication', 'Customer Service', 'Accounting', 'Java', 'Python', 'SQL'],
  preferredLocations: ['Chennai', 'Bengaluru', 'Hyderabad', 'Mumbai', 'Delhi'],
  preferredRoles: [],
  internshipAvailable: true,
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

export function isOpportunityExpired(deadline: string, referenceDate: Date = new Date()): boolean {
  if (!deadline || !deadline.trim()) return false;
  const parsed = Date.parse(deadline);
  if (Number.isNaN(parsed)) return false;
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  ).getTime();
  return parsed < todayMidnight;
}

export function isSafeExternalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function daysUntilDeadline(deadline: string, referenceDate: Date = new Date()): number | null {
  if (!deadline || !deadline.trim()) return null;
  const parsed = Date.parse(deadline);
  if (Number.isNaN(parsed)) return null;
  const todayMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  ).getTime();
  return Math.ceil((parsed - todayMidnight) / (1000 * 60 * 60 * 24));
}

export function evaluateOpportunityMatch(
  opportunity: Opportunity,
  profile: UserProfile | null,
  referenceDate: Date = new Date()
): MatchResult {
  const effectiveProfile = profile ?? DEFAULT_PREVIEW_PROFILE;
  const isExpired = isOpportunityExpired(opportunity.deadline, referenceDate);
  const normalizedCategory = normalizeIndustryCategory(opportunity.category);

  const userSkills = effectiveProfile.skills ?? [];
  const oppSkills = opportunity.skillsRequired ?? [];
  const userSkillsSet = new Set(userSkills.map(normalizeToken).filter(Boolean));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const reqSkill of oppSkills) {
    const normalized = normalizeToken(reqSkill);
    const matched =
      userSkillsSet.has(normalized) ||
      Array.from(userSkillsSet).some(
        (s) => s.includes(normalized) || normalized.includes(s)
      );
    if (matched) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const skillRatio =
    oppSkills.length > 0
      ? matchedSkills.length / oppSkills.length
      : 0.75;
  const skillScore = Math.round(skillRatio * 45);

  // Degree / Qualification & academic percentage check
  const reqDeg = (opportunity.degreeRequired || '').trim().toLowerCase();
  const userDeg = (effectiveProfile.degree || '').trim().toLowerCase();
  const userUg = (effectiveProfile.ugQualification || '').trim().toLowerCase();

  const degreeMatches =
    !reqDeg ||
    reqDeg === 'not specified' ||
    reqDeg.includes('any') ||
    reqDeg.includes('12th') ||
    (userDeg.includes('any') && (reqDeg.includes('graduate') || reqDeg.includes('degree'))) ||
    (userDeg !== '' && reqDeg.includes(userDeg)) ||
    (userUg !== '' && reqDeg.includes(userUg)) ||
    (reqDeg.includes('b.tech') && (userDeg.includes('b.tech') || userUg.includes('b.tech') || userDeg.includes('b.e') || userDeg.includes('engineering'))) ||
    (reqDeg.includes('b.com') && (userDeg.includes('b.com') || userUg.includes('b.com') || userDeg.includes('m.com') || userDeg.includes('ca'))) ||
    (reqDeg.includes('mba') && (userDeg.includes('mba') || userDeg.includes('bba') || userUg.includes('bba') || userDeg.includes('pgdm'))) ||
    (reqDeg.includes('mca') && (userDeg.includes('mca') || userDeg.includes('bca') || userUg.includes('bca'))) ||
    (reqDeg.includes('nursing') && (userDeg.includes('nursing') || userDeg.includes('gnm') || userDeg.includes('anm'))) ||
    (reqDeg.includes('pharm') && (userDeg.includes('pharm') || userUg.includes('pharm'))) ||
    ((reqDeg.includes('b.ed') || reqDeg.includes('teaching')) && (userDeg.includes('b.ed') || userDeg.includes('m.ed') || userDeg.includes('teaching'))) ||
    (reqDeg.includes('llb') && (userDeg.includes('llb') || userDeg.includes('llm') || userDeg.includes('law'))) ||
    (reqDeg.includes('b.sc') && (userDeg.includes('b.sc') || userDeg.includes('m.sc') || userUg.includes('b.sc'))) ||
    (reqDeg.includes('diploma') && (userDeg.includes('diploma') || userUg.includes('diploma') || userDeg.includes('iti')));

  const minPct = Number(opportunity.minPercentage) || 0;
  const meetsPercentage = minPct === 0 || (effectiveProfile.academicPercentage ?? 0) >= minPct;

  let academicScore = 0;
  if (degreeMatches) academicScore += 15;
  if (meetsPercentage) academicScore += 10;

  // Industry / Role & Job Type alignment
  const preferredRolesNorm = (effectiveProfile.preferredRoles ?? []).map(normalizeToken).filter(Boolean);
  const roleAligned =
    preferredRolesNorm.length === 0 ||
    preferredRolesNorm.some(
      (role) =>
        normalizedCategory.toLowerCase().includes(role) ||
        opportunity.category.toLowerCase().includes(role) ||
        (opportunity.department || '').toLowerCase().includes(role) ||
        opportunity.title.toLowerCase().includes(role) ||
        role.includes(normalizedCategory.toLowerCase())
    );
  const internshipAligned =
    opportunity.jobType !== 'Internship' || effectiveProfile.internshipAvailable !== false;
  const roleScore = (roleAligned ? 10 : 3) + (internshipAligned ? 5 : 0);

  // Location alignment
  const prefLocsNorm = (effectiveProfile.preferredLocations ?? []).map(normalizeToken).filter(Boolean);
  const locationAligned =
    opportunity.workMode === 'Remote' ||
    prefLocsNorm.length === 0 ||
    prefLocsNorm.includes('remote') ||
    prefLocsNorm.some(
      (loc) =>
        opportunity.location.toLowerCase().includes(loc) ||
        opportunity.state.toLowerCase().includes(loc)
    );
  const locationScore = locationAligned ? 15 : 4;

  const matchPercentage = Math.min(100, Math.max(0, skillScore + academicScore + roleScore + locationScore));

  let eligibilityStatus: MatchResult['eligibilityStatus'] = 'Eligible';
  if (isExpired || !meetsPercentage || (!degreeMatches && skillRatio < 0.5)) {
    eligibilityStatus = 'Not Eligible';
  } else if (
    (oppSkills.length > 0 && missingSkills.length > matchedSkills.length) ||
    !internshipAligned
  ) {
    eligibilityStatus = 'Partial Match';
  }

  const reasons: string[] = [];
  if (oppSkills.length > 0) {
    reasons.push(
      matchedSkills.length > 0
        ? `Matches ${matchedSkills.length} of ${oppSkills.length} listed skills (${matchedSkills.join(', ')}).`
        : 'Listed domain skills are not yet added to your profile.'
    );
  } else {
    reasons.push(`Open role in ${normalizedCategory}.`);
  }

  if (minPct > 0) {
    reasons.push(
      meetsPercentage
        ? `Your ${effectiveProfile.academicPercentage}% score satisfies the ${minPct}% minimum requirement.`
        : `Requires ${minPct}% minimum academic score (profile currently ${effectiveProfile.academicPercentage}%).`
    );
  } else {
    reasons.push('No minimum academic percentage restriction specified.');
  }

  if (opportunity.degreeRequired?.trim()) {
    if (degreeMatches) {
      reasons.push(`Qualification (${effectiveProfile.degree || effectiveProfile.ugQualification}) fits ${opportunity.degreeRequired}.`);
    } else {
      reasons.push(`Requires ${opportunity.degreeRequired} qualification.`);
    }
  }

  if (opportunity.workMode === 'Remote') {
    reasons.push('Work From Home / Remote mode matches any location.');
  } else if (locationAligned) {
    reasons.push(`Located in your preferred region (${opportunity.location}).`);
  }

  if (missingSkills.length > 0) {
    reasons.push(`Skills to highlight or build: ${missingSkills.join(', ')}.`);
  }
  if (isExpired) {
    reasons.push('Application deadline has already passed.');
  }

  return {
    matchPercentage,
    eligibilityStatus,
    matchedSkills,
    missingSkills,
    reasons,
    isExpired,
  };
}
