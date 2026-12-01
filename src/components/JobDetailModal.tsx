import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  MapPin,
  Briefcase,
  Calendar,
  Clock,
  ArrowUpRight,
  Copy,
  Check,
  Building2,
} from 'lucide-react';
import type { JobListing } from '../types/job';
import { formatIndianDate } from '../utils/jobPipeline';
import { isSafeExternalUrl } from '../utils/matchingEngine';
import CompanyLogo from './CompanyLogo';
import { BOTANICAL_EASE } from './MotionReveal';

type JobDetailModalProps = {
  job: JobListing | null;
  onClose: () => void;
  onFilterCompany: (company: string) => void;
};

export default function JobDetailModal({
  job,
  onClose,
  onFilterCompany,
}: JobDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!job) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [job, onClose]);

  const hasSafeApplyUrl = Boolean(job && isSafeExternalUrl(job.applyUrl));

  const handleCopyUrl = async () => {
    if (!job || !hasSafeApplyUrl) return;
    try {
      await navigator.clipboard.writeText(job.applyUrl.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {job && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-drawer-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1f2a1d]/45 backdrop-blur-sm"
          />

          {/* Slide-over Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.42, ease: BOTANICAL_EASE }}
            className="relative z-10 w-full max-w-lg bg-[#f9fbf8] h-full shadow-2xl border-l border-[#1f2a1d]/10 flex flex-col justify-between overflow-y-auto"
          >
            <div className="p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#1f2a1d]/10">
                <div className="flex items-start gap-4 min-w-0">
                  <CompanyLogo company={job.company} />
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        onFilterCompany(job.company);
                        onClose();
                      }}
                      className="text-sm font-medium text-[#336443] hover:text-[#1f2a1d] transition-colors cursor-pointer"
                    >
                      {job.company} · View all openings
                    </button>
                    <h2
                      id="job-drawer-title"
                      className="mt-1 text-2xl font-semibold text-[#1f2a1d] leading-snug"
                    >
                      {job.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close job preview"
                  className="w-9 h-9 rounded-full bg-white border border-[#1f2a1d]/10 flex items-center justify-center text-[#1f2a1d] hover:bg-[#e8efe6] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Key Role Summary Grid */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-[#1f2a1d]/10 rounded-2xl p-5">
                <div>
                  <span className="text-xs text-[#4b5b47] block">Location</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#1f2a1d]">
                    <MapPin className="w-3.5 h-3.5 text-[#336443]" />
                    {job.city}, {job.state}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] block">Experience Required</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#1f2a1d]">
                    <Briefcase className="w-3.5 h-3.5 text-[#336443]" />
                    {job.experienceRequired}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] block">Employment Type</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#1f2a1d]">
                    <Building2 className="w-3.5 h-3.5 text-[#336443]" />
                    {job.jobType}
                    {job.isRemote && job.jobType !== 'Remote' ? ' · Remote' : ''}
                  </span>
                </div>

                {job.salary && (
                  <div>
                    <span className="text-xs text-[#4b5b47] block">Compensation</span>
                    <span className="mt-1 block text-sm font-semibold text-[#1f2a1d] tabular-nums">
                      {job.salary}
                    </span>
                  </div>
                )}

                <div>
                  <span className="text-xs text-[#4b5b47] block">Posted Date</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#1f2a1d] tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[#336443]" />
                    {formatIndianDate(job.postedDate)}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-[#4b5b47] block">Apply Before</span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#1f2a1d] tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#336443]" />
                    {formatIndianDate(job.expiresAt)}
                  </span>
                </div>
              </div>

              {/* Description */}
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-[#1f2a1d]">Role Overview</h3>
                <p className="mt-2.5 text-sm text-[#4b5b47] leading-relaxed">
                  {job.description}
                </p>
              </div>

              {/* Source & Verification Note */}
              <div className="mt-6 pt-5 border-t border-[#1f2a1d]/10 text-xs text-[#4b5b47] space-y-1.5">
                <p>
                  Category: <strong className="text-[#1f2a1d]">{job.category}</strong> · Level:{' '}
                  <strong className="text-[#1f2a1d]">{job.experienceLevel}</strong>
                </p>
                <p>
                  Original Source: <strong className="text-[#1f2a1d]">{job.sourceName}</strong> — applications go directly to the official employer portal with zero intermediary fees.
                </p>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="p-6 sm:p-8 bg-white border-t border-[#1f2a1d]/10 flex flex-wrap items-center justify-between gap-3">
              {hasSafeApplyUrl ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#1f2a1d]/15 text-xs font-medium text-[#1f2a1d] hover:bg-[#f4f7f3] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#336443]" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Official Link
                      </>
                    )}
                  </button>

                  <motion.a
                    href={job.applyUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 bg-[#1f2a1d] hover:bg-[#2a3827] text-white text-sm font-semibold px-6 py-3 rounded-full transition-colors whitespace-nowrap"
                  >
                    Apply Officially
                    <ArrowUpRight className="w-4 h-4" />
                  </motion.a>
                </>
              ) : (
                <span className="text-xs font-medium text-[#4b5b47]">
                  Official application link is currently unavailable for this listing.
                </span>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
