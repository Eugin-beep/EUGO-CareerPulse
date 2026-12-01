import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Sparkles, UserCheck, X } from 'lucide-react';
import { useCareerPulse } from '../context/CareerPulseContext';
import { ALL_INDUSTRY_CATEGORIES, INDIAN_STATES, POPULAR_CITIES } from '../data/portalMetadata';
import type { Opportunity } from '../types/career';
import { evaluateOpportunityMatch } from '../utils/matchingEngine';

const SUGGESTED_SKILLS = [
  'MS Excel',
  'Communication',
  'Tally',
  'GST & Accounting',
  'Customer Support',
  'HR Operations',
  'Digital Marketing',
  'AutoCAD',
  'Patient Care',
  'Teaching',
  'Supply Chain',
  'Data Entry',
  'Java',
  'Python',
  'JavaScript',
  'React',
  'SQL',
  'Git',
];

const LOCATION_OPTIONS = [...POPULAR_CITIES, ...INDIAN_STATES];

type ProfileMatchingViewProps = {
  onInspectOpportunity: (opp: Opportunity) => void;
};

export default function ProfileMatchingView({ onInspectOpportunity }: ProfileMatchingViewProps) {
  const { user, profile, opportunities, signInWithGoogle, saveProfile } = useCareerPulse();

  const [name, setName] = useState('');
  const [degree, setDegree] = useState('Any Graduate');
  const [ugQualification, setUgQualification] = useState('Graduate / Diploma');
  const [mcaGradYear, setMcaGradYear] = useState(2026);
  const [academicPercentage, setAcademicPercentage] = useState(70);
  const [skills, setSkills] = useState<string[]>(['MS Excel', 'Communication', 'Problem Solving']);
  const [skillInput, setSkillInput] = useState('');
  const [preferredLocations, setPreferredLocations] = useState<string[]>(['Chennai', 'Bengaluru']);
  const [preferredRoles, setPreferredRoles] = useState<string[]>([
    'Information Technology & Software',
    'Business & Management',
  ]);
  const [internshipAvailable, setInternshipAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setDegree(profile.degree);
      setUgQualification(profile.ugQualification);
      setMcaGradYear(profile.mcaGradYear);
      setAcademicPercentage(profile.academicPercentage);
      setSkills(profile.skills);
      setPreferredLocations(profile.preferredLocations);
      setPreferredRoles(profile.preferredRoles);
      setInternshipAvailable(profile.internshipAvailable);
    } else if (user) {
      setName(user.displayName || 'CareerPulse Candidate');
    }
  }, [profile, user]);

  const previewProfile = useMemo(
    () => ({
      uid: user?.uid || 'preview',
      name: name || 'Candidate',
      email: user?.email || '',
      role: profile?.role || ('student' as const),
      degree,
      ugQualification,
      mcaGradYear,
      academicPercentage,
      skills,
      preferredLocations,
      preferredRoles,
      internshipAvailable,
    }),
    [
      user,
      profile,
      name,
      degree,
      ugQualification,
      mcaGradYear,
      academicPercentage,
      skills,
      preferredLocations,
      preferredRoles,
      internshipAvailable,
    ]
  );

  const liveMatches = useMemo(() => {
    return opportunities
      .map((opp) => ({
        opp,
        match: evaluateOpportunityMatch(opp, previewProfile),
      }))
      .sort((a, b) => b.match.matchPercentage - a.match.matchPercentage)
      .slice(0, 4);
  }, [opportunities, previewProfile]);

  const addSkill = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    if (skills.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
    if (skills.length >= 30) return;
    setSkills((prev) => [...prev, clean]);
    setSkillInput('');
  };

  const toggleItem = (list: string[], setList: (next: string[]) => void, value: string, max: number) => {
    if (list.includes(value)) {
      setList(list.filter((i) => i !== value));
    } else if (list.length < max) {
      setList([...list, value]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (degree.trim().length < 2) {
      setError('Please specify your highest qualification (e.g. B.Com, B.Sc Nursing, MBA, B.Tech, MCA).');
      return;
    }
    if (mcaGradYear < 2000 || mcaGradYear > 2035) {
      setError('Graduation year must be between 2000 and 2035.');
      return;
    }
    if (academicPercentage < 0 || academicPercentage > 100) {
      setError('Academic percentage must be between 0 and 100.');
      return;
    }
    if (skills.length === 0) {
      setError('Please add at least one skill or certification for smart matching.');
      return;
    }

    setSaving(true);
    try {
      await saveProfile({
        name,
        degree,
        ugQualification,
        mcaGradYear,
        academicPercentage,
        skills,
        preferredLocations,
        preferredRoles,
        internshipAvailable,
      });
    } catch {
      // Context displays error toast
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-10 text-center max-w-2xl mx-auto">
        <UserCheck className="w-10 h-10 text-[#336443] dark:text-[#85AB8B] mx-auto mb-3" />
        <h2 className="text-2xl font-semibold">Candidate Profile &amp; Smart Matching</h2>
        <p className="mt-2 text-sm text-[#4b5b47] dark:text-[#a6b8a3]">
          Sign in with Google to save your qualification, graduation year, skills, preferred industries, and locations for personalized match scoring across all career fields.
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

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-2 bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        <div>
          <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
            Candidate Profile
          </p>
          <h1 className="text-2xl font-semibold mt-0.5">Qualification &amp; Career Preferences</h1>
          <p className="text-sm text-[#4b5b47] dark:text-[#a6b8a3] mt-1">
            Powers eligibility checks, match percentages, and skill gap explanations across all 28 industries.
          </p>
        </div>

        {error && (
          <div className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">Full Name *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#336443]"
            />
          </div>

          <div>
            <label className="text-xs font-medium block mb-1">Highest / Target Qualification *</label>
            <input
              type="text"
              required
              maxLength={120}
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="e.g. B.Com, B.Sc Nursing, MBA, B.Tech, MCA, LLB, Diploma"
              className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#336443]"
            />
          </div>

          <div>
            <label className="text-xs font-medium block mb-1">Prior / Secondary Qualification</label>
            <input
              type="text"
              maxLength={120}
              value={ugQualification}
              onChange={(e) => setUgQualification(e.target.value)}
              placeholder="e.g. BCA, B.Com, Diploma, 12th HSC"
              className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#336443]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium block mb-1">Graduation Year</label>
              <input
                type="number"
                min={2000}
                max={2035}
                value={mcaGradYear}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) setMcaGradYear(val);
                }}
                className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#336443]"
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1">Academic %</label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={academicPercentage}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) setAcademicPercentage(val);
                }}
                className="w-full bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#336443]"
              />
            </div>
          </div>
        </div>

        {/* Skills Editor */}
        <div>
          <label className="text-xs font-medium block mb-1.5">Skills &amp; Certifications *</label>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill(skillInput);
                }
              }}
              placeholder="Add skill or credential (e.g. Tally, AutoCAD, ICU Care, React)..."
              className="flex-1 bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:border-[#336443]"
            />
            <button
              type="button"
              onClick={() => addSkill(skillInput)}
              className="inline-flex items-center gap-1 bg-[#1f2a1d] dark:bg-[#336443] text-white text-xs font-semibold px-4 py-2 rounded-xl cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {skills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1.5 bg-[#e6f0e4] dark:bg-[#243822] text-xs font-medium px-3 py-1 rounded-full"
              >
                {sk}
                <button
                  type="button"
                  onClick={() => setSkills(skills.filter((s) => s !== sk))}
                  aria-label={`Remove ${sk}`}
                  className="hover:text-red-600 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#4b5b47] dark:text-[#a6b8a3] mr-1">Quick add:</span>
            {SUGGESTED_SKILLS.filter(
              (s) => !skills.some((sk) => sk.toLowerCase() === s.toLowerCase())
            )
              .slice(0, 10)
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSkill(s)}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-[#1f2a1d]/15 dark:border-white/15 hover:bg-[#e6f0e4] dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  + {s}
                </button>
              ))}
          </div>
        </div>

        {/* Preferred Locations */}
        <div>
          <label className="text-xs font-medium block mb-2">
            Preferred Locations ({preferredLocations.length}/15)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {LOCATION_OPTIONS.map((loc) => {
              const selected = preferredLocations.includes(loc);
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() =>
                    toggleItem(preferredLocations, setPreferredLocations, loc, 15)
                  }
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                      : 'bg-[#f4f7f3] dark:bg-white/5 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Industries & Career Fields */}
        <div>
          <label className="text-xs font-medium block mb-2">
            Preferred Industries &amp; Career Fields ({preferredRoles.length}/15)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {ALL_INDUSTRY_CATEGORIES.map((role) => {
              const selected = preferredRoles.includes(role);
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleItem(preferredRoles, setPreferredRoles, role, 15)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                      : 'bg-[#f4f7f3] dark:bg-white/5 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                  }`}
                >
                  {role}
                </button>
              );
            })}
          </div>
        </div>

        {/* Internship Availability */}
        <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#1f2a1d]/10 dark:border-white/10">
          <div>
            <p className="text-sm font-medium">Available for Internships &amp; Apprenticeships</p>
            <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
              Boosts matching priority for internships, trainee roles, and NATS/NAPS apprenticeships across industries.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={internshipAvailable}
            onClick={() => setInternshipAvailable((v) => !v)}
            className={`w-12 h-6 rounded-full p-1 transition-colors cursor-pointer ${
              internshipAvailable ? 'bg-[#336443]' : 'bg-[#1f2a1d]/20 dark:bg-white/20'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-white transition-transform ${
                internshipAvailable ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 bg-[#1f2a1d] dark:bg-[#336443] text-white text-sm font-semibold px-6 py-3 rounded-full hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Profile & Recalculate Matches'}
          </button>
        </div>
      </form>

      {/* Live Smart Match Preview Sidebar */}
      <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6 space-y-4 h-fit">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#336443] dark:text-[#85AB8B]">
          <Sparkles className="w-4 h-4" />
          Live Smart Match Preview
        </div>
        <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
          Updates instantaneously as you adjust skills, percentage, or locations.
        </p>

        <div className="space-y-3">
          {liveMatches.map(({ opp, match }) => (
            <button
              key={opp.id}
              type="button"
              onClick={() => onInspectOpportunity(opp)}
              className="w-full text-left p-4 rounded-xl bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 hover:border-[#336443]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
                  {opp.company}
                </span>
                <span className="text-xs font-semibold tabular-nums">
                  {match.matchPercentage}% · {match.eligibilityStatus}
                </span>
              </div>
              <div className="mt-1 text-sm font-semibold line-clamp-1">{opp.title}</div>
              <p className="mt-1 text-xs text-[#4b5b47] dark:text-[#a6b8a3] line-clamp-2">
                {match.reasons[0]}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
