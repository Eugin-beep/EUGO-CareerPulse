import { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Database,
  Edit3,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useCareerPulse } from '../context/CareerPulseContext';
import {
  ALL_INDUSTRY_CATEGORIES,
  INDIAN_STATES,
  normalizeIndustryCategory,
} from '../data/portalMetadata';
import type {
  Opportunity,
  OpportunityJobType,
  UserProfile,
  WorkMode,
} from '../types/career';
import { formatIndianDate } from '../utils/jobPipeline';
import { isOpportunityExpired, isSafeExternalUrl } from '../utils/matchingEngine';

const EMPTY_FORM = {
  title: '',
  company: '',
  location: '',
  state: 'Tamil Nadu',
  workMode: 'On-site' as WorkMode,
  jobType: 'Full-Time' as OpportunityJobType,
  category: ALL_INDUSTRY_CATEGORIES[0],
  department: '',
  fresherEligible: true,
  experienceRequired: 'Fresher (0-1 yrs)',
  degreeRequired: 'Any Graduate',
  minPercentage: 0,
  skillsInput: '',
  salaryOrStipend: '',
  deadline: '',
  postedDate: new Date().toISOString().slice(0, 10),
  description: '',
  applyUrl: '',
  sourceName: 'Official Company Career Portal',
  verified: true,
  isDemo: false,
};

export default function AdminPanelView() {
  const {
    user,
    isAdmin,
    opportunities,
    usingDemoFallback,
    createOpportunity,
    updateOpportunity,
    deleteOpportunity,
    removeExpiredOpportunities,
    seedDemoOpportunities,
    listAllUsersForAdmin,
    toggleUserAdminRole,
  } = useCareerPulse();

  const [tab, setTab] = useState<'opportunities' | 'users'>('opportunities');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const fetchUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    const list = await listAllUsersForAdmin();
    setUsersList(list);
    setLoadingUsers(false);
  }, [isAdmin, listAllUsersForAdmin]);

  useEffect(() => {
    if (isAdmin && tab === 'users') {
      void fetchUsers();
    }
  }, [isAdmin, tab, fetchUsers]);

  if (!user || !isAdmin) {
    return (
      <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-10 text-center max-w-2xl mx-auto">
        <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto mb-3" />
        <h2 className="text-2xl font-semibold">Protected Administrator Console</h2>
        <p className="mt-2 text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
          Access is restricted to verified administrators. Sign in with an authorized administrator Google account to add, verify, edit, or clean up opportunities and manage user roles.
        </p>
      </div>
    );
  }

  const startEdit = (opp: Opportunity) => {
    if (opp.createdBy === 'demo-system' || opp.createdBy === 'remotive-public-feed') return;
    setEditingId(opp.id);
    setForm({
      title: opp.title,
      company: opp.company,
      location: opp.location,
      state: opp.state,
      workMode: opp.workMode,
      jobType: opp.jobType,
      category: normalizeIndustryCategory(opp.category),
      department: opp.department || '',
      fresherEligible: opp.fresherEligible,
      experienceRequired: opp.experienceRequired || '',
      degreeRequired: opp.degreeRequired,
      minPercentage: opp.minPercentage,
      skillsInput: opp.skillsRequired.join(', '),
      salaryOrStipend: opp.salaryOrStipend,
      deadline: opp.deadline,
      postedDate: opp.postedDate,
      description: opp.description,
      applyUrl: opp.applyUrl,
      sourceName: opp.sourceName,
      verified: opp.verified,
      isDemo: opp.isDemo,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (form.title.trim().length < 2) {
      setFormError('Job title must be at least 2 characters.');
      return;
    }
    if (form.company.trim().length < 1 || form.location.trim().length < 1) {
      setFormError('Company and location are required.');
      return;
    }
    if (form.deadline.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(form.deadline.trim())) {
      setFormError('Deadline must be blank or a valid YYYY-MM-DD date.');
      return;
    }
    if (form.sourceName.trim().length < 2) {
      setFormError('Source name must be at least 2 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }
    if (form.applyUrl.trim() && !isSafeExternalUrl(form.applyUrl)) {
      setFormError('Official application URL must be blank or start with https:// or http://.');
      return;
    }

    const skillsRequired = form.skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        company: form.company,
        location: form.location,
        state: form.state,
        workMode: form.workMode,
        jobType: form.jobType,
        category: form.category,
        department: form.department.trim(),
        fresherEligible: form.fresherEligible,
        experienceRequired: form.experienceRequired.trim() || (form.fresherEligible ? 'Fresher Eligible' : 'Not specified'),
        degreeRequired: form.degreeRequired.trim() || 'Not specified',
        minPercentage: Number(form.minPercentage) || 0,
        skillsRequired,
        salaryOrStipend: form.salaryOrStipend.trim(),
        deadline: form.deadline.trim(),
        postedDate: editingId
          ? form.postedDate || new Date().toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        description: form.description,
        applyUrl: form.applyUrl.trim(),
        sourceName: form.sourceName,
        verified: form.verified,
        isDemo: form.isDemo,
      };

      if (editingId) {
        await updateOpportunity(editingId, payload);
        setEditingId(null);
      } else {
        await createOpportunity(payload);
      }
      setForm({ ...EMPTY_FORM, postedDate: new Date().toISOString().slice(0, 10) });
    } catch {
      // Toast handled in context
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
            Administrator Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
            Manage All-Industry Opportunities &amp; Users
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('opportunities')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'opportunities'
                ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                : 'bg-white dark:bg-[#192318] border border-[#1f2a1d]/15 dark:border-white/15'
            }`}
          >
            Opportunities ({opportunities.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'users'
                ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                : 'bg-white dark:bg-[#192318] border border-[#1f2a1d]/15 dark:border-white/15'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Manage Users
          </button>

          <button
            type="button"
            onClick={() => void removeExpiredOpportunities()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-amber-500/40 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 hover:opacity-90 cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            Remove Expired Jobs
          </button>

          {usingDemoFallback && (
            <button
              type="button"
              onClick={() => void seedDemoOpportunities()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#336443] text-white hover:opacity-90 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              Seed Multi-Industry Samples
            </button>
          )}
        </div>
      </div>

      {tab === 'opportunities' ? (
        <div className="space-y-6">
          {/* Add / Edit Opportunity Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />
                {editingId ? 'Edit Job Opportunity' : 'Publish New Job / Internship'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setFormError(null);
                    setForm(EMPTY_FORM);
                  }}
                  className="text-xs font-medium text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
                >
                  Cancel Editing
                </button>
              )}
            </div>

            {formError && (
              <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-4 py-3 rounded-xl">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-medium block mb-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Junior Accountant, Staff Nurse, Mechanical Engineer"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Company / Organization *</label>
                <input
                  type="text"
                  required
                  value={form.company}
                  onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                  placeholder="e.g. Apollo Hospitals, L&T, SBI"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">City / Location *</label>
                <input
                  type="text"
                  required
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="e.g. Chennai, Mumbai, Remote"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">State</label>
                <select
                  value={form.state}
                  onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Industry Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                >
                  {ALL_INDUSTRY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Department</label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  placeholder="e.g. Finance & Audit, Plant Operations, ICU"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Job Type</label>
                <select
                  value={form.jobType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, jobType: e.target.value as OpportunityJobType }))
                  }
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Permanent">Permanent</option>
                  <option value="Internship">Internship</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Apprenticeship">Apprenticeship</option>
                  <option value="Government">Government</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Work Mode</label>
                <select
                  value={form.workMode}
                  onChange={(e) => setForm((f) => ({ ...f, workMode: e.target.value as WorkMode }))}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                >
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Work From Home / Remote</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Experience Level</label>
                <input
                  type="text"
                  value={form.experienceRequired}
                  onChange={(e) => setForm((f) => ({ ...f, experienceRequired: e.target.value }))}
                  placeholder="e.g. Fresher (0-1 yrs), 2-4 Years"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Required Qualification</label>
                <input
                  type="text"
                  value={form.degreeRequired}
                  onChange={(e) => setForm((f) => ({ ...f, degreeRequired: e.target.value }))}
                  placeholder="e.g. B.Com, B.Sc Nursing, B.Tech, Any Graduate"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Min Academic % (0 if none)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.minPercentage}
                  onChange={(e) => setForm((f) => ({ ...f, minPercentage: Number(e.target.value) }))}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Salary / Stipend (blank = Not specified)</label>
                <input
                  type="text"
                  value={form.salaryOrStipend}
                  onChange={(e) => setForm((f) => ({ ...f, salaryOrStipend: e.target.value }))}
                  placeholder="e.g. ₹4.5 LPA, ₹18,000 / month"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium block mb-1">Application Deadline (optional)</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-medium block mb-1">Official Apply URL (optional)</label>
                <input
                  type="url"
                  value={form.applyUrl}
                  onChange={(e) => setForm((f) => ({ ...f, applyUrl: e.target.value }))}
                  placeholder="https://careers.company.com/... (leave blank if unavailable)"
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium block mb-1">Skills / Certifications (comma-separated)</label>
                <input
                  type="text"
                  value={form.skillsInput}
                  onChange={(e) => setForm((f) => ({ ...f, skillsInput: e.target.value }))}
                  placeholder="Tally, MS Excel, GST, AutoCAD, Clinical Care..."
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Source Name *</label>
                <input
                  type="text"
                  required
                  value={form.sourceName}
                  onChange={(e) => setForm((f) => ({ ...f, sourceName: e.target.value }))}
                  className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1">Job Description *</label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Responsibilities, selection rounds, and eligibility notes..."
                className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.fresherEligible}
                    onChange={(e) => setForm((f) => ({ ...f, fresherEligible: e.target.checked }))}
                  />
                  Fresher Eligible
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.verified}
                    onChange={(e) => setForm((f) => ({ ...f, verified: e.target.checked }))}
                  />
                  Mark Verified
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isDemo}
                    onChange={(e) => setForm((f) => ({ ...f, isDemo: e.target.checked }))}
                  />
                  Mark as Sample / Demo Data
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-[#1f2a1d] dark:bg-[#336443] text-white text-sm font-semibold px-6 py-2.5 rounded-full hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving
                  ? 'Publishing...'
                  : editingId
                  ? 'Save Changes'
                  : 'Publish Live Opportunity'}
              </button>
            </div>
          </form>

          {/* Live Firestore Opportunities Management Table */}
          <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#1f2a1d]/10 dark:border-white/10 flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {usingDemoFallback
                  ? 'Directory Listings (Includes Sample / Public Feed — Click "Seed Multi-Industry Samples" to persist to Firestore)'
                  : `All Active Directory Listings (${opportunities.length})`}
              </h3>
            </div>

            <div className="divide-y divide-[#1f2a1d]/10 dark:divide-white/10">
              {opportunities.map((opp) => {
                const expired = isOpportunityExpired(opp.deadline);
                const isFirestoreManaged =
                  opp.createdBy !== 'demo-system' && opp.createdBy !== 'remotive-public-feed';
                return (
                  <div
                    key={opp.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-semibold text-[#336443] dark:text-[#85AB8B]">
                          {opp.company}
                        </span>
                        <span>· {normalizeIndustryCategory(opp.category)}</span>
                        <span>· {opp.jobType}</span>
                        <span>· {opp.workMode === 'Remote' ? 'Work From Home' : opp.workMode}</span>
                        {opp.verified && (
                          <span className="inline-flex items-center gap-1 text-[#336443] dark:text-[#85AB8B] font-medium">
                            · <ShieldCheck className="w-3.5 h-3.5" /> Verified
                          </span>
                        )}
                        {opp.isDemo && (
                          <span className="text-amber-700 dark:text-amber-300 font-medium">
                            · Sample / Demo
                          </span>
                        )}
                        {expired && (
                          <span className="text-red-600 dark:text-red-400 font-semibold">
                            · Expired
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-semibold mt-0.5">{opp.title}</h4>
                      <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] tabular-nums mt-0.5">
                        {opp.location} · Deadline:{' '}
                        {opp.deadline ? formatIndianDate(opp.deadline) : 'Not specified'} · Source:{' '}
                        {opp.sourceName}
                      </p>
                    </div>

                    {isFirestoreManaged && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="date"
                          value={opp.deadline || ''}
                          aria-label={`Update deadline for ${opp.title}`}
                          onChange={(e) => {
                            if (e.target.value === '' || /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) {
                              void updateOpportunity(opp.id, { deadline: e.target.value });
                            }
                          }}
                          className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/15 dark:border-white/15 rounded-lg px-2.5 py-1.5 text-xs"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            void updateOpportunity(opp.id, { verified: !opp.verified })
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                            opp.verified
                              ? 'bg-[#e6f0e4] dark:bg-[#243822] border-[#336443]/30'
                              : 'border-[#1f2a1d]/15 dark:border-white/15'
                          }`}
                        >
                          {opp.verified ? 'Verified' : 'Verify'}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEdit(opp)}
                          className="p-2 rounded-full border border-[#1f2a1d]/15 dark:border-white/15 hover:bg-[#f4f7f3] dark:hover:bg-white/5 cursor-pointer"
                          aria-label={`Edit ${opp.title}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void deleteOpportunity(opp.id)}
                          className="p-2 rounded-full text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          aria-label={`Delete ${opp.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* User Management Tab */
        <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#1f2a1d]/10 dark:border-white/10 flex items-center justify-between">
            <h3 className="text-base font-semibold">Registered Candidate Profiles</h3>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="text-xs font-medium text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
            >
              Refresh Users
            </button>
          </div>

          {loadingUsers ? (
            <div className="p-8 text-center text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
              Loading registered users...
            </div>
          ) : usersList.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
              No candidate profiles stored yet.
            </div>
          ) : (
            <div className="divide-y divide-[#1f2a1d]/10 dark:divide-white/10">
              {usersList.map((u) => {
                const isSelf = u.uid === user.uid;
                return (
                  <div
                    key={u.uid}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">{u.name}</span>
                        <span className="text-xs text-[#336443] dark:text-[#85AB8B] font-medium">
                          · {u.role}
                        </span>
                      </div>
                      <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                        {u.email} · {u.degree} ({u.mcaGradYear}) · {u.academicPercentage}%
                      </p>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleUserAdminRole(u, u.role !== 'admin');
                          await fetchUsers();
                        }}
                        className="px-4 py-2 rounded-full border border-[#1f2a1d]/15 dark:border-white/15 text-xs font-medium hover:bg-[#f4f7f3] dark:hover:bg-white/5 cursor-pointer"
                      >
                        {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
