import { ArrowUpRight, MapPin, Briefcase, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import type { JobListing } from '../types/job';
import { formatIndianDate } from '../utils/jobPipeline';
import { isSafeExternalUrl } from '../utils/matchingEngine';
import CompanyLogo from './CompanyLogo';
import { BOTANICAL_EASE, SpotlightSurface } from './MotionReveal';

type JobCardProps = {
  job: JobListing;
  index?: number;
  onSelectCompany: (company: string) => void;
  onSelectJob: (job: JobListing) => void;
};

export default function JobCard({
  job,
  index = 0,
  onSelectCompany,
  onSelectJob,
}: JobCardProps) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      whileHover={{ y: -4 }}
      transition={{
        duration: 0.34,
        delay: Math.min(index * 0.03, 0.18),
        ease: BOTANICAL_EASE,
      }}
      className="h-full"
    >
      <SpotlightSurface className="group h-full bg-white/85 backdrop-blur-md border border-[#1f2a1d]/10 rounded-2xl p-6 transition-all duration-300 hover:bg-white hover:shadow-md hover:border-[#336443]/30 flex flex-col justify-between">
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="transition-transform duration-300 group-hover:scale-105">
                <CompanyLogo company={job.company} />
              </div>
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectCompany(job.company)}
                  className="text-sm font-medium text-[#336443] hover:text-[#1f2a1d] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#336443] rounded cursor-pointer"
                >
                  {job.company}
                </button>
                <h3 className="text-lg font-semibold text-[#1f2a1d] leading-snug mt-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="text-left hover:text-[#336443] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#336443] rounded"
                  >
                    {job.title}
                  </button>
                </h3>
              </div>
            </div>
          </div>

          {/* Clean unboxed metadata with typographic separators */}
          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#4b5b47]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#336443]" />
              {job.city}, {job.state}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="w-3.5 h-3.5 text-[#336443]" />
              {job.experienceRequired}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#2d3a2a]">{job.jobType}</span>
            {job.isRemote && job.jobType !== 'Remote' && (
              <>
                <span aria-hidden="true">·</span>
                <span>Remote</span>
              </>
            )}
            {job.salary && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#1f2a1d] tabular-nums">{job.salary}</span>
              </>
            )}
          </div>

          <p className="mt-3.5 text-sm text-[#4b5b47] leading-relaxed line-clamp-3">
            {job.description}
          </p>
        </div>

        <div className="relative z-10 mt-6 pt-4 border-t border-[#1f2a1d]/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#4b5b47] tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#85AB8B]" />
            <span>Posted {formatIndianDate(job.postedDate)}</span>
            <span aria-hidden="true">·</span>
            <span>{job.sourceName}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectJob(job)}
              className="text-xs font-medium text-[#336443] hover:text-[#1f2a1d] px-2.5 py-2 rounded-full transition-colors cursor-pointer"
            >
              Details
            </button>
            {isSafeExternalUrl(job.applyUrl) ? (
              <motion.a
                href={job.applyUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="group/btn inline-flex items-center gap-1.5 bg-[#1f2a1d] hover:bg-[#2a3827] text-white text-xs font-semibold px-4 py-2.5 rounded-full transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#336443] focus-visible:ring-offset-2"
              >
                Apply Officially
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
              </motion.a>
            ) : (
              <button
                type="button"
                onClick={() => onSelectJob(job)}
                className="inline-flex items-center gap-1.5 border border-[#1f2a1d]/15 text-[#4b5b47] text-xs font-semibold px-4 py-2.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer"
              >
                Link Unavailable
              </button>
            )}
          </div>
        </div>
      </SpotlightSurface>
    </motion.article>
  );
}
