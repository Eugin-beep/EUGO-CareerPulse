import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCareerPulse } from '../context/CareerPulseContext';
import type { ApplicationStage } from '../types/career';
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

export default function ApplicationTrackerView() {
  const {
    user,
    applications,
    signInWithGoogle,
    addCustomApplication,
    updateApplicationStage,
    deleteApplication,
  } = useCareerPulse();

  const [stageFilter, setStageFilter] = useState<'All' | ApplicationStage>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [stage, setStage] = useState<ApplicationStage>('Applied');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState('');

  if (!user) {
    return (
      <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-10 text-center max-w-2xl mx-auto">
        <ClipboardList className="w-10 h-10 text-[#336443] dark:text-[#85AB8B] mx-auto mb-3" />
        <h2 className="text-2xl font-semibold">Application Tracker</h2>
        <p className="mt-2 text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
          Sign in with Google to save opportunities and track every stage from Saved → Applied → Assessment → Interview → Selected / Rejected in real time.
        </p>
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="mt-6 bg-[#1f2a1d] dark:bg-[#336443] text-white text-sm font-semibold px-6 py-3 rounded-full hover:opacity-90 transition-opacity cursor-pointer"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (jobTitle.trim().length < 2) {
      setFormError('Please enter a valid job title (at least 2 characters).');
      return;
    }
    if (company.trim().length < 1) {
      setFormError('Please enter the company name.');
      return;
    }
    if (location.trim().length < 2) {
      setFormError('Please enter the job location.');
      return;
    }
    if (applyUrl.trim() && !isSafeExternalUrl(applyUrl)) {
      setFormError('Please enter a valid https:// or http:// official application URL.');
      return;
    }

    setSubmitting(true);
    try {
      await addCustomApplication({
        jobTitle,
        company,
        location,
        deadline,
        applyUrl: applyUrl.trim(),
        stage,
        notes,
      });
      setJobTitle('');
      setCompany('');
      setLocation('');
      setDeadline('');
      setApplyUrl('');
      setNotes('');
      setStage('Applied');
      setShowAddForm(false);
    } catch {
      // Toast handled by context
    } finally {
      setSubmitting(false);
    }
  };

  const filteredApps =
    stageFilter === 'All'
      ? applications
      : applications.filter((a) => a.stage === stageFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
            Application Pipeline
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
            Track Your Applications
          </h1>
          <p className="text-sm text-[#4b5b47] dark:text-[#a6b8a3] mt-1">
            Saved → Applied → Assessment → Interview → Selected / Rejected
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 bg-[#1f2a1d] dark:bg-[#336443] text-white text-sm font-semibold px-5 py-2.5 rounded-full hover:opacity-90 transition-opacity self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showAddForm ? 'Close Form' : 'Add Application'}
        </button>
      </div>

      {/* Stage Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {STAGES.map((st) => {
          const count = applications.filter((a) => a.stage === st).length;
          const active = stageFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(active ? 'All' : st)}
              className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white border-transparent'
                  : 'bg-white/90 dark:bg-[#192318]/90 border-[#1f2a1d]/10 dark:border-white/10 hover:border-[#336443]/40'
              }`}
            >
              <span className={`text-xs font-medium ${active ? 'text-white/80' : 'text-[#4b5b47] dark:text-[#a6b8a3]'}`}>
                {st}
              </span>
              <div className="mt-1 text-2xl font-semibold tabular-nums">{count}</div>
            </button>
          );
        })}
      </div>

      {/* Add Custom Application Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.form
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: BOTANICAL_EASE }}
            onSubmit={handleAddSubmit}
            className="bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold">Add External or Direct Application</h2>

            {formError && (
              <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 rounded-xl">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium block mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Junior Accountant, Staff Nurse, Software Developer"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#336443]"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Company *</label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Zoho"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#336443]"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Location *</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Chennai"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#336443]"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Stage</label>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value as ApplicationStage)}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Deadline</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Official Application URL</label>
                <input
                  type="url"
                  value={applyUrl}
                  onChange={(e) => setApplyUrl(e.target.value)}
                  placeholder="https://company.com/careers"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1">Preparation / Interview Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Recruiter contact, coding test date, referral notes..."
                className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-xs font-medium rounded-full border border-[#1f2a1d]/15 dark:border-white/15 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 text-xs font-semibold rounded-full bg-[#1f2a1d] dark:bg-[#336443] text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save Application'}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Filter Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStageFilter('All')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
              stageFilter === 'All'
                ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                : 'bg-white dark:bg-[#192318] text-[#4b5b47] dark:text-[#a6b8a3]'
            }`}
          >
            All ({applications.length})
          </button>
          {STAGES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                stageFilter === st
                  ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                  : 'bg-white dark:bg-[#192318] text-[#4b5b47] dark:text-[#a6b8a3]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Applications List */}
      {filteredApps.length === 0 ? (
        <div className="bg-white/85 dark:bg-[#192318]/85 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-12 text-center">
          <CheckCircle2 className="w-8 h-8 text-[#85AB8B] mx-auto mb-3" />
          <h3 className="text-lg font-semibold">No applications in this stage</h3>
          <p className="mt-1 text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
            Save opportunities from Job Search or click &quot;Add Application&quot; above to track your progress.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredApps.map((app) => (
              <motion.div
                layout
                key={app.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.25, ease: BOTANICAL_EASE }}
                className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <CompanyLogo company={app.company} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
                      {app.company} · {app.location}
                    </div>
                    <h3 className="text-base font-semibold truncate">{app.jobTitle}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#4b5b47] dark:text-[#a6b8a3] tabular-nums">
                      <span>Updated {formatIndianDate(app.appliedDate)}</span>
                      {app.deadline && (
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="w-3.5 h-3.5" />
                          Deadline {formatIndianDate(app.deadline)}
                        </span>
                      )}
                    </div>

                    {editingNotesId === app.id ? (
                      <div className="mt-3 flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={draftNotes}
                          onChange={(e) => setDraftNotes(e.target.value)}
                          placeholder="Add interview or test notes..."
                          className="flex-1 bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/15 dark:border-white/15 rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await updateApplicationStage(app.id, app.stage, draftNotes);
                              setEditingNotesId(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#1f2a1d] dark:bg-[#336443] text-white text-xs font-medium cursor-pointer"
                          >
                            Save Note
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNotesId(null)}
                            className="px-3 py-1.5 rounded-lg border border-[#1f2a1d]/15 dark:border-white/15 text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center gap-2 text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                        <span>{app.notes || 'No notes added yet'}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotesId(app.id);
                            setDraftNotes(app.notes || '');
                          }}
                          className="text-[#336443] dark:text-[#85AB8B] font-medium hover:underline cursor-pointer"
                        >
                          Edit Note
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={app.stage}
                    onChange={(e) =>
                      void updateApplicationStage(app.id, e.target.value as ApplicationStage)
                    }
                    aria-label={`Stage for ${app.jobTitle}`}
                    className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/15 dark:border-white/15 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>

                  {isSafeExternalUrl(app.applyUrl) && (
                    <a
                      href={app.applyUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[#1f2a1d]/15 dark:border-white/15 text-xs font-medium hover:bg-[#f4f7f3] dark:hover:bg-white/5 transition-colors"
                    >
                      Portal
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void deleteApplication(app.id)}
                    aria-label={`Delete ${app.jobTitle}`}
                    className="p-2 rounded-full text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
