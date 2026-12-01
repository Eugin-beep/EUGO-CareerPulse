import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowUpRight,
  BookmarkCheck,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  GraduationCap,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { normalizeIndustryCategory } from '../data/portalMetadata';
import type {
  ApplicationRecord,
  ApplicationStage,
  MatchResult,
  Opportunity,
} from '../types/career';
import { formatIndianDate } from '../utils/jobPipeline';
import { isSafeExternalUrl } from '../utils/matchingEngine';
import CompanyLogo from './CompanyLogo';
import { BOTANICAL_EASE } from './MotionReveal';

const STAGES: ApplicationStage[] = [
  'Saved',
  'Applied',
  'Assessment',
  'Interview',
  'Selected',
  'Rejected',
];

type OpportunityDetailDrawerProps = {
  opportunity: Opportunity | null;
  match: MatchResult | null;
  trackedApp?: ApplicationRecord;
  isSignedIn: boolean;
  onClose: () => void;
  onTrackStage: (opp: Opportunity, stage: ApplicationStage) => Promise<void>;
  onSignIn: () => Promise<void>;
};

export default function OpportunityDetailDrawer({
  opportunity,
  match,
  trackedApp,
  isSignedIn,
  onClose,
  onTrackStage,
  onSignIn,
}: OpportunityDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!opportunity) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [opportunity, onClose]);

  const hasValidApplyUrl = opportunity ? isSafeExternalUrl(opportunity.applyUrl) : false;
  const canApply = Boolean(opportunity && match && !match.isExpired && hasValidApplyUrl);

  const qualificationRaw = opportunity?.degreeRequired?.trim() || '';
  const qualificationText =
    qualificationRaw && qualificationRaw.toLowerCase() !== 'not specified'
      ? (opportunity?.minPercentage ?? 0) > 0
        ? `${qualificationRaw} (Min ${opportunity?.minPercentage}%)`
        : qualificationRaw
      : 'Not specified';
  const experienceText = opportunity?.experienceRequired?.trim()
    ? opportunity.experienceRequired.trim()
    : opportunity?.fresherEligible
    ? 'Fresher Eligible'
    : 'Not specified';
  const salaryText = opportunity?.salaryOrStipend?.trim() || 'Not specified';
  const deadlineText = opportunity?.deadline?.trim()
    ? formatIndianDate(opportunity.deadline)
    : 'Not specified';
  const sourceText = opportunity?.sourceName?.trim() || 'Not specified';
  const industryLabel = opportunity ? normalizeIndustryCategory(opportunity.category) : '';

  const handleCopy = async () => {
    if (!opportunity || !hasValidApplyUrl) return;
    try {
      await navigator.clipboard.writeText(opportunity.applyUrl.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {opportunity && match && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1f2a1d]/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.4, ease: BOTANICAL_EASE }}
            className="relative z-10 w-full max-w-xl bg-[#f9fbf8] dark:bg-[#141d13] text-[#1f2a1d] dark:text-[#eef3ed] h-full shadow-2xl border-l border-[#1f2a1d]/10 dark:border-white/10 flex flex-col justify-between overflow-y-auto"
          >
            <div className="p-6 sm:p-8 space-y-6">
              {/* Top Header */}
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1f2a1d]/10 dark:border-white/10">
                <div className="flex items-start gap-3.5 min-w-0">
                  <CompanyLogo company={opportunity.company} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-xs font-medium text-[#336443] dark:text-[#85AB8B]">
                      <span>{opportunity.company}</span>
                      {opportunity.verified && (
                        <span className="inline-flex items-center gap-1">
                          · <ShieldCheck className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                      {opportunity.isDemo && (
                        <span className="text-amber-700 dark:text-amber-300">· Sample / Demo</span>
                      )}
                    </div>
                    <h2 id="opp-drawer-title" className="mt-1 text-xl sm:text-2xl font-semibold leading-snug">
                      {opportunity.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close details"
                  className="w-9 h-9 rounded-full bg-white dark:bg-[#1e2a1d] border border-[#1f2a1d]/10 dark:border-white/10 flex items-center justify-center hover:bg-[#e8efe6] dark:hover:bg-[#2a3827] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Smart Eligibility Matching Explanation */}
              <div className="bg-white dark:bg-[#1b271a] border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#4b5b47] dark:text-[#a6b8a3]">
                      Smart Eligibility Match
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-3xl font-semibold tabular-nums text-[#336443] dark:text-[#85AB8B]">
                        {match.matchPercentage}%
                      </span>
                      <span className="text-sm font-medium">{match.eligibilityStatus}</span>
                    </div>
                  </div>
                  <div className="w-28 h-2 bg-[#e8efe6] dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#336443] dark:bg-[#85AB8B] rounded-full transition-all duration-500"
                      style={{ width: `${match.matchPercentage}%` }}
                    />
                  </div>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                  {match.reasons.map((reason) => (
                    <li key={reason} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B] shrink-0 mt-0.5" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 pt-4 border-t border-[#1f2a1d]/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold mb-2">Matched Skills</p>
                    {match.matchedSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {match.matchedSkills.map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#e6f0e4] dark:bg-[#243822] text-xs font-medium"
                          >
                            <CheckCircle2 className="w-3 h-3 text-[#336443] dark:text-[#85AB8B]" />
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                        {opportunity.skillsRequired.length === 0 ? 'Skills not listed by source' : 'No matched skills yet'}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold mb-2">Additional / Missing Skills</p>
                    {match.missingSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {match.missingSkills.map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-medium"
                          >
                            <AlertCircle className="w-3 h-3" />
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#336443] dark:text-[#85AB8B] font-medium">
                        {opportunity.skillsRequired.length === 0 ? 'Not specified' : 'All listed skills covered'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Key Attributes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white dark:bg-[#1b271a] border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5 text-sm">
                <div>
                  <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">Industry &amp; Department</span>
                  <span className="mt-1 inline-flex items-start gap-1.5 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B] shrink-0 mt-1" />
                    <span>
                      {industryLabel}
                      {opportunity.department?.trim() ? ` · ${opportunity.department.trim()}` : ''}
                    </span>
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">Location &amp; Mode</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
                    {opportunity.location || 'Not specified'} ·{' '}
                    {opportunity.workMode === 'Remote' ? 'Work From Home / Remote' : opportunity.workMode}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">Job Type &amp; Experience</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 font-medium">
                    <Briefcase className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
                    {opportunity.jobType}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">
                    <Clock className="w-3 h-3 text-[#336443] dark:text-[#85AB8B]" />
                    {experienceText}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">Required Qualification</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 font-medium">
                    <GraduationCap className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
                    {qualificationText}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">Deadline</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 font-medium tabular-nums">
                    <CalendarClock className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
                    {deadlineText}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] block">Compensation / Stipend</span>
                  <span className="mt-1 inline-block font-semibold tabular-nums">
                    {salaryText}
                  </span>
                </div>
              </div>

              {/* Role Description */}
              <div>
                <h3 className="text-sm font-semibold">Role Summary</h3>
                <p className="mt-2 text-sm text-[#4b5b47] dark:text-[#a6b8a3] leading-relaxed">
                  {opportunity.description}
                </p>
                <p className="mt-3 text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                  Source: <strong className="text-[#1f2a1d] dark:text-white">{sourceText}</strong>
                </p>
              </div>

              {/* Application Tracker Controls */}
              <div className="bg-white dark:bg-[#1b271a] border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                    <BookmarkCheck className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />
                    Application Tracker Stage
                  </span>
                  {trackedApp && (
                    <span className="text-xs font-medium text-[#336443] dark:text-[#85AB8B]">
                      Current: {trackedApp.stage}
                    </span>
                  )}
                </div>

                {isSignedIn ? (
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map((stage) => {
                      const active = trackedApp?.stage === stage;
                      return (
                        <button
                          key={stage}
                          type="button"
                          onClick={() => void onTrackStage(opportunity, stage)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                              : 'bg-[#f4f7f3] dark:bg-white/5 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                          }`}
                        >
                          {stage}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                      Sign in with Google to save and track your application progress.
                    </p>
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="text-xs font-semibold bg-[#1f2a1d] dark:bg-[#336443] text-white px-4 py-2 rounded-full cursor-pointer"
                    >
                      Sign In
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Bottom Bar */}
            <div className="p-6 sm:p-8 bg-white dark:bg-[#192318] border-t border-[#1f2a1d]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!hasValidApplyUrl}
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#1f2a1d]/15 dark:border-white/15 text-xs font-medium hover:bg-[#f4f7f3] dark:hover:bg-white/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B]" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    {hasValidApplyUrl ? 'Copy Official URL' : 'URL Unavailable'}
                  </>
                )}
              </button>

              {canApply ? (
                <motion.a
                  href={opportunity.applyUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 bg-[#1f2a1d] dark:bg-[#336443] hover:bg-[#2a3827] text-white text-sm font-semibold px-6 py-3 rounded-full transition-colors whitespace-nowrap"
                >
                  Apply on Official Portal
                  <ArrowUpRight className="w-4 h-4" />
                </motion.a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center gap-2 bg-[#1f2a1d]/10 dark:bg-white/10 text-[#4b5b47] dark:text-[#a6b8a3] text-sm font-semibold px-6 py-3 rounded-full cursor-not-allowed whitespace-nowrap"
                >
                  {match.isExpired ? 'Application Deadline Closed' : 'Official Link Unavailable'}
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
