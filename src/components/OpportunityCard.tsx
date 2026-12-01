import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { normalizeIndustryCategory } from '../data/portalMetadata';
import type { ApplicationRecord, MatchResult, Opportunity } from '../types/career';
import { formatIndianDate } from '../utils/jobPipeline';
import { daysUntilDeadline, isSafeExternalUrl } from '../utils/matchingEngine';
import CompanyLogo from './CompanyLogo';
import { BOTANICAL_EASE, SpotlightSurface } from './MotionReveal';

type OpportunityCardProps = {
  opportunity: Opportunity;
  match: MatchResult;
  trackedApp?: ApplicationRecord;
  index?: number;
  onInspect: (opp: Opportunity) => void;
  onQuickSave: (opp: Opportunity) => void;
  onFilterCompany: (company: string) => void;
};

export default function OpportunityCard({
  opportunity,
  match,
  trackedApp,
  index = 0,
  onInspect,
  onQuickSave,
  onFilterCompany,
}: OpportunityCardProps) {
  const daysLeft = daysUntilDeadline(opportunity.deadline);
  const urgentDeadline = daysLeft !== null && daysLeft >= 0 && daysLeft <= 5;
  const hasValidApplyUrl = isSafeExternalUrl(opportunity.applyUrl);
  const canApply = !match.isExpired && hasValidApplyUrl;

  const industryLabel = normalizeIndustryCategory(opportunity.category);
  const departmentLabel = opportunity.department?.trim();
  const qualificationRaw = opportunity.degreeRequired?.trim();
  const qualificationText =
    qualificationRaw && qualificationRaw.toLowerCase() !== 'not specified'
      ? opportunity.minPercentage > 0
        ? `${qualificationRaw} (Min ${opportunity.minPercentage}%)`
        : qualificationRaw
      : 'Not specified';
  const experienceText = opportunity.experienceRequired?.trim()
    ? opportunity.experienceRequired.trim()
    : opportunity.fresherEligible
    ? 'Fresher Eligible'
    : 'Not specified';
  const salaryText = opportunity.salaryOrStipend?.trim() || 'Not specified';
  const workModeLabel =
    opportunity.workMode === 'Remote' ? 'Work From Home / Remote' : opportunity.workMode;
  const locationText = opportunity.location?.trim()
    ? opportunity.state?.trim() && opportunity.state !== 'Other Indian States'
      ? `${opportunity.location}, ${opportunity.state}`
      : opportunity.location
    : 'Not specified';
  const deadlineText = opportunity.deadline?.trim()
    ? match.isExpired
      ? `Expired (${formatIndianDate(opportunity.deadline)})`
      : `Deadline ${formatIndianDate(opportunity.deadline)}`
    : 'Deadline Not specified';
  const sourceText = opportunity.sourceName?.trim() || 'Not specified';

  const eligibilityTone =
    match.eligibilityStatus === 'Eligible'
      ? 'text-[#166534] dark:text-[#86efac] bg-[#dcfce7] dark:bg-[#14532d]/40'
      : match.eligibilityStatus === 'Partial Match'
      ? 'text-[#92400e] dark:text-[#fcd34d] bg-[#fef3c7] dark:bg-[#78350f]/40'
      : 'text-[#991b1b] dark:text-[#fca5a5] bg-[#fee2e2] dark:bg-[#7f1d1d]/40';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      whileHover={{ y: -3 }}
      transition={{
        duration: 0.3,
        delay: Math.min(index * 0.03, 0.16),
        ease: BOTANICAL_EASE,
      }}
      className="h-full"
    >
      <SpotlightSurface className="group h-full bg-white/90 dark:bg-[#192318]/90 backdrop-blur-md border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5 sm:p-6 transition-all duration-300 hover:bg-white dark:hover:bg-[#1f2b1e] hover:shadow-md hover:border-[#336443]/35 dark:hover:border-[#85AB8B]/40 flex flex-col justify-between">
        <div className="relative z-10">
          {/* Header: Logo + Company + Match % + Status */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 sm:gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="transition-transform duration-300 group-hover:scale-105">
                <CompanyLogo company={opportunity.company} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => onFilterCompany(opportunity.company)}
                    className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
                  >
                    {opportunity.company}
                  </button>
                  {opportunity.verified && (
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#336443] dark:text-[#85AB8B]"
                      title="Verified listing"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  )}
                  {opportunity.isDemo && (
                    <span className="text-[11px] font-medium text-[#92400e] dark:text-[#fcd34d]">
                      · Sample / Demo
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-[#1f2a1d] dark:text-[#eef3ed] leading-snug mt-0.5">
                  <button
                    type="button"
                    onClick={() => onInspect(opportunity)}
                    className="text-left hover:text-[#336443] dark:hover:text-[#85AB8B] transition-colors cursor-pointer"
                  >
                    {opportunity.title}
                  </button>
                </h3>
              </div>
            </div>

            <div className="shrink-0 sm:text-right">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums ${eligibilityTone}`}
              >
                {match.matchPercentage}% · {match.eligibilityStatus}
              </span>
            </div>
          </div>

          {/* Industry & Department Line */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#336443] dark:text-[#85AB8B] font-medium">
            <span className="inline-flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              {industryLabel}
            </span>
            {departmentLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#4b5b47] dark:text-[#a6b8a3] font-normal">
                  {departmentLabel}
                </span>
              </>
            )}
          </div>

          {/* Location, Work Mode, Job Type & Experience */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
              {locationText}
            </span>
            <span aria-hidden="true">·</span>
            <span>{workModeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#1f2a1d] dark:text-[#eef3ed]">
              <Briefcase className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
              {opportunity.jobType}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
              {experienceText}
            </span>
          </div>

          {/* Qualification & Compensation */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
            <span className="inline-flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
              {qualificationText}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#1f2a1d] dark:text-[#eef3ed] tabular-nums">
              {salaryText}
            </span>
          </div>

          {/* Skills Match Preview */}
          {opportunity.skillsRequired.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-xs">
              {opportunity.skillsRequired.slice(0, 5).map((skill) => {
                const isMatched = match.matchedSkills.includes(skill);
                return (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium ${
                      isMatched
                        ? 'bg-[#e6f0e4] dark:bg-[#243822] text-[#1f2a1d] dark:text-[#d8ead5]'
                        : 'bg-[#f4f7f3] dark:bg-white/5 text-[#4b5b47] dark:text-[#a6b8a3]'
                    }`}
                  >
                    {isMatched && <CheckCircle2 className="w-3 h-3 text-[#336443] dark:text-[#85AB8B]" />}
                    {skill}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Deadline, Source & Actions */}
        <div className="relative z-10 mt-5 pt-4 border-t border-[#1f2a1d]/10 dark:border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
            <div className="flex items-center gap-1.5">
              <CalendarClock
                className={`w-3.5 h-3.5 ${
                  urgentDeadline
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[#85AB8B]'
                }`}
              />
              <span
                className={
                  match.isExpired
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : urgentDeadline
                    ? 'text-amber-700 dark:text-amber-300 font-medium'
                    : 'text-[#4b5b47] dark:text-[#a6b8a3]'
                }
              >
                {deadlineText}
              </span>
            </div>
            <span className="text-[11px] text-[#4b5b47] dark:text-[#a6b8a3] truncate max-w-[200px]">
              Source: {sourceText}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onQuickSave(opportunity)}
              className={`inline-flex items-center gap-1 text-xs font-medium px-3 py-2 rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                trackedApp
                  ? 'bg-[#e6f0e4] dark:bg-[#243822] border-[#336443]/30 text-[#1f2a1d] dark:text-[#eef3ed]'
                  : 'bg-transparent border-[#1f2a1d]/15 dark:border-white/15 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
              }`}
            >
              {trackedApp ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
                  {trackedApp.stage}
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" />
                  Save
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onInspect(opportunity)}
              className="text-xs font-medium text-[#336443] dark:text-[#85AB8B] hover:underline px-2 py-2 cursor-pointer whitespace-nowrap"
            >
              Match Details
            </button>

            {canApply ? (
              <motion.a
                href={opportunity.applyUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="group/btn inline-flex items-center gap-1 bg-[#1f2a1d] dark:bg-[#336443] hover:bg-[#2a3827] dark:hover:bg-[#3d7650] text-white text-xs font-semibold px-4 py-2 rounded-full transition-colors whitespace-nowrap shrink-0"
              >
                Apply
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </motion.a>
            ) : (
              <button
                type="button"
                disabled
                title={
                  match.isExpired
                    ? 'Application deadline has passed'
                    : 'Official application link not specified'
                }
                className="inline-flex items-center gap-1 bg-[#1f2a1d]/10 dark:bg-white/10 text-[#4b5b47] dark:text-[#a6b8a3] text-xs font-semibold px-4 py-2 rounded-full cursor-not-allowed whitespace-nowrap shrink-0"
              >
                {match.isExpired ? 'Closed' : 'Not specified'}
              </button>
            )}
          </div>
        </div>
      </SpotlightSurface>
    </motion.article>
  );
}
