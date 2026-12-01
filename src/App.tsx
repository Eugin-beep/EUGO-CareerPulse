import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  Compass,
  Database,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import BoomerangVideoBg from './BoomerangVideoBg';
import AdminPanelView from './components/AdminPanelView';
import ApplicationTrackerView from './components/ApplicationTrackerView';
import CompanyLogo from './components/CompanyLogo';
import {
  BOTANICAL_EASE,
  BackToTopButton,
  ScrollProgressBar,
  SectionReveal,
} from './components/MotionReveal';
import NotificationsView from './components/NotificationsView';
import OpportunityCard from './components/OpportunityCard';
import OpportunityDetailDrawer from './components/OpportunityDetailDrawer';
import ProfileMatchingView from './components/ProfileMatchingView';
import { useCareerPulse } from './context/CareerPulseContext';
import {
  ALL_INDUSTRY_CATEGORIES,
  CAREER_RESOURCES,
  EXAMPLE_SEARCH_ROLES,
  FAQ_ITEMS,
  INDIAN_STATES,
  POPULAR_CITIES,
  QUALIFICATION_FILTER_OPTIONS,
  TOP_COMPANIES,
} from './data/portalMetadata';
import type {
  NavSection,
  Opportunity,
  QuickFilterPill,
  SearchFilterState,
  WorkMode,
} from './types/career';
import { formatIndianDate } from './utils/jobPipeline';
import {
  daysUntilDeadline,
  evaluateOpportunityMatch,
  isOpportunityExpired,
} from './utils/matchingEngine';
import { filterAndSortOpportunities, type SortOrder } from './utils/opportunityFilters';

const BG_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260511_131941_d136af49-e243-493a-be14-6ff3f24e09e6.mp4';

const INITIAL_SEARCH_FILTERS: SearchFilterState = {
  query: '',
  categories: [],
  company: '',
  location: '',
  jobType: '',
  experienceLevel: '',
  fresherOnly: false,
  degree: '',
  salaryFilter: '',
  workMode: '',
  deadlineWindow: '',
  quickPill: 'all',
};

const QUICK_FILTER_PILLS: Array<{ id: QuickFilterPill; label: string }> = [
  { id: 'all', label: 'All Jobs' },
  { id: 'internship', label: 'Internships' },
  { id: 'full-time', label: 'Full-Time Jobs' },
  { id: 'part-time', label: 'Part-Time Jobs' },
  { id: 'apprenticeship', label: 'Apprenticeships' },
  { id: 'government', label: 'Government Jobs' },
  { id: 'fresher', label: 'Freshers' },
  { id: 'experienced', label: 'Experienced' },
  { id: 'wfh', label: 'Work From Home' },
  { id: 'on-site', label: 'On-Site' },
  { id: 'hybrid', label: 'Hybrid' },
];

export default function App() {
  const {
    user,
    isAdmin,
    profile,
    opportunities,
    usingDemoFallback,
    publicFeedSynced,
    publicFeedStatus,
    opportunitiesError,
    lastUpdatedAt,
    loadingOpportunities,
    applications,
    unreadCount,
    toasts,
    dismissToast,
    signInWithGoogle,
    signOutUser,
    saveOrUpdateApplication,
    seedDemoOpportunities,
  } = useCareerPulse();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('eugo-theme') === 'dark';
  });
  const [searchFilters, setSearchFilters] = useState<SearchFilterState>(INITIAL_SEARCH_FILTERS);
  const [sortOrder, setSortOrder] = useState<SortOrder>('match');
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [resourceTab, setResourceTab] = useState<
    'All' | 'Career Resources' | 'Interview Preparation'
  >('All');
  const [expandedGuideId, setExpandedGuideId] = useState<string>(CAREER_RESOURCES[0]?.id ?? '');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0]?.id ?? '');

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('eugo-theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('eugo-theme', 'light');
    }
  }, [darkMode]);

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Compute match evaluations for all live opportunities
  const evaluatedOpportunities = useMemo(() => {
    return opportunities
      .map((opp) => ({
        opportunity: opp,
        match: evaluateOpportunityMatch(opp, profile),
      }))
      .sort((a, b) => b.match.matchPercentage - a.match.matchPercentage);
  }, [opportunities, profile]);

  const recommendedOpportunities = useMemo(() => {
    const active = evaluatedOpportunities.filter(({ match }) => !match.isExpired);
    return (active.length > 0 ? active : evaluatedOpportunities).slice(0, 4);
  }, [evaluatedOpportunities]);

  // Real dashboard metrics (zero hardcoded fake counts)
  const dashboardStats = useMemo(() => {
    const matchingOpportunities = evaluatedOpportunities.filter(
      ({ match }) => !match.isExpired && match.matchPercentage >= 50
    ).length;

    const nowMs = Date.now();
    const newOpportunities = opportunities.filter((opp) => {
      const postedMs = Date.parse(opp.postedDate);
      if (Number.isNaN(postedMs)) return false;
      return (nowMs - postedMs) / (1000 * 60 * 60 * 24) <= 7;
    }).length;

    const savedJobs = applications.filter((a) => a.stage === 'Saved').length;
    const submittedApps = applications.filter((a) => a.stage !== 'Saved').length;
    const upcomingDeadlines = opportunities.filter((opp) => {
      const d = daysUntilDeadline(opp.deadline);
      return d !== null && d >= 0 && d <= 7;
    }).length;

    return {
      matchingOpportunities,
      newOpportunities,
      savedJobs,
      submittedApps,
      upcomingDeadlines,
    };
  }, [evaluatedOpportunities, opportunities, applications]);

  const upcomingDeadlinesList = useMemo(() => {
    return opportunities
      .map((opp) => ({ opp, daysLeft: daysUntilDeadline(opp.deadline) }))
      .filter((item) => item.daysLeft !== null && item.daysLeft >= 0)
      .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999))
      .slice(0, 5);
  }, [opportunities]);

  // Unique company & location options from live feed
  const companyOptions = useMemo(() => {
    const set = new Set<string>(TOP_COMPANIES.map((c) => c.name));
    for (const o of opportunities) {
      if (o.company?.trim()) set.add(o.company.trim());
    }
    return Array.from(set).sort();
  }, [opportunities]);

  const locationOptions = useMemo(() => {
    const set = new Set<string>([...POPULAR_CITIES, ...INDIAN_STATES]);
    for (const o of opportunities) {
      if (o.location?.trim()) set.add(o.location.trim());
      if (o.state?.trim()) set.add(o.state.trim());
    }
    return Array.from(set);
  }, [opportunities]);

  // Multi-filter search results
  const filteredOpportunities = useMemo(
    () => filterAndSortOpportunities(evaluatedOpportunities, searchFilters, sortOrder),
    [evaluatedOpportunities, searchFilters, sortOrder]
  );

  const activeFiltersCount = useMemo(() => {
    let c = 0;
    if (searchFilters.query) c += 1;
    if (searchFilters.categories.length > 0) c += searchFilters.categories.length;
    if (searchFilters.quickPill !== 'all') c += 1;
    if (searchFilters.company) c += 1;
    if (searchFilters.location) c += 1;
    if (searchFilters.jobType) c += 1;
    if (searchFilters.experienceLevel) c += 1;
    if (searchFilters.workMode) c += 1;
    if (searchFilters.fresherOnly) c += 1;
    if (searchFilters.degree) c += 1;
    if (searchFilters.salaryFilter) c += 1;
    if (searchFilters.deadlineWindow) c += 1;
    return c;
  }, [searchFilters]);

  const formattedLastUpdated = useMemo(() => {
    if (!lastUpdatedAt) return 'Syncing...';
    const ms = Date.parse(lastUpdatedAt);
    if (Number.isNaN(ms)) return 'Recently';
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  }, [lastUpdatedAt]);

  const toggleCategoryFilter = (categoryName: string) => {
    setSearchFilters((prev) => {
      const exists = prev.categories.includes(categoryName);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== categoryName)
          : [...prev.categories, categoryName],
      };
    });
  };

  const visibleResources = useMemo(() => {
    if (resourceTab === 'All') return CAREER_RESOURCES;
    return CAREER_RESOURCES.filter((r) => r.category === resourceTab);
  }, [resourceTab]);

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'jobs', label: 'Job Search', icon: Compass, badge: opportunities.length },
    { id: 'tracker', label: 'Application Tracker', icon: ClipboardList, badge: applications.length },
    { id: 'profile', label: 'Profile & Matching', icon: UserCheck },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'resources', label: 'Career Resources', icon: BookOpen },
    ...(isAdmin || !user
      ? [{ id: 'admin' as NavSection, label: 'Admin Panel', icon: ShieldCheck }]
      : []),
  ];

  const sectionLabelMap: Record<NavSection, string> = {
    dashboard: 'Dashboard',
    jobs: 'Job & Internship Search',
    tracker: 'Application Tracker',
    profile: 'Profile & Smart Matching',
    notifications: 'Notification Center',
    resources: 'Career Resources & FAQ',
    admin: 'Admin Console',
  };

  const selectedOppMatch = selectedOpportunity
    ? evaluateOpportunityMatch(selectedOpportunity, profile)
    : null;

  const selectedOppApp = selectedOpportunity
    ? applications.find((a) => a.opportunityId === selectedOpportunity.id)
    : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#f4f7f3] dark:bg-[#101710] text-[#1f2a1d] dark:text-[#eef3ed] flex">
        <ScrollProgressBar />
        <BackToTopButton />

        {/* Detail & Match Drawer */}
        <OpportunityDetailDrawer
          opportunity={selectedOpportunity}
          match={selectedOppMatch}
          trackedApp={selectedOppApp}
          isSignedIn={Boolean(user)}
          onClose={() => setSelectedOpportunity(null)}
          onTrackStage={async (opp, st) => {
            await saveOrUpdateApplication(opp, st);
          }}
          onSignIn={signInWithGoogle}
        />

        {/* Floating Toasts */}
        <div
          className="fixed bottom-5 left-5 right-5 sm:right-auto z-50 flex flex-col gap-2 max-w-sm"
          aria-live="polite"
        >
          <AnimatePresence>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                className={`rounded-2xl px-4 py-3 text-xs font-medium shadow-lg border flex items-center justify-between gap-3 backdrop-blur-md ${
                  toast.type === 'error'
                    ? 'bg-red-50/95 dark:bg-red-950/90 text-red-900 dark:text-red-100 border-red-200 dark:border-red-800'
                    : toast.type === 'success'
                    ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white border-white/15'
                    : 'bg-white/95 dark:bg-[#192318]/95 text-[#1f2a1d] dark:text-[#eef3ed] border-[#1f2a1d]/15 dark:border-white/15'
                }`}
              >
                <span>{toast.text}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss toast"
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* =========================================================
            DESKTOP SIDEBAR NAVIGATION (256px)
           ========================================================= */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[#1f2a1d]/10 dark:border-white/10 bg-white/75 dark:bg-[#141d13]/85 backdrop-blur-xl sticky top-0 h-screen justify-between p-5">
          <div>
            <button
              type="button"
              onClick={() => navigateTo('dashboard')}
              className="flex items-center gap-2.5 px-2 py-1.5 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-[#1f2a1d] dark:bg-[#336443] text-white flex items-center justify-center font-semibold text-xs">
                EC
              </div>
              <div>
                <div className="text-base font-semibold tracking-tight leading-none">
                  EUGO CareerPulse
                </div>
                <div className="text-[11px] text-[#4b5b47] dark:text-[#a6b8a3] mt-0.5">
                  All-Industry Career Hub
                </div>
              </div>
            </button>

            <nav className="mt-7 space-y-1" aria-label="Main navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white hover:bg-[#e8efe6]/60 dark:hover:bg-white/5'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebarActivePill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                        className="absolute inset-0 bg-[#1f2a1d] dark:bg-[#336443] rounded-xl -z-0"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5 whitespace-nowrap">
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`relative z-10 text-[11px] tabular-nums font-semibold ${
                          active
                            ? 'text-white/90'
                            : 'text-[#336443] dark:text-[#85AB8B]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Candidate Card */}
          <div className="bg-[#f4f7f3] dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-4">
            {user ? (
              <div>
                <div className="text-xs font-semibold truncate">
                  {profile?.name || user.displayName || 'Candidate'}
                </div>
                <div className="text-[11px] text-[#4b5b47] dark:text-[#a6b8a3] mt-0.5 truncate">
                  {profile
                    ? `${profile.degree} (${profile.mcaGradYear}) · ${profile.academicPercentage}%`
                    : user.email}
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('profile')}
                  className="mt-3 text-xs font-semibold text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
                >
                  Update Match Profile →
                </button>
              </div>
            ) : (
              <div>
                <div className="text-xs font-semibold">Smart Profile Matching</div>
                <p className="text-[11px] text-[#4b5b47] dark:text-[#a6b8a3] mt-1 leading-relaxed">
                  Sign in with Google to save applications, track interviews, and unlock personalized match alerts.
                </p>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="mt-3 w-full bg-[#1f2a1d] dark:bg-[#336443] text-white text-xs font-semibold py-2 rounded-full cursor-pointer"
                >
                  Sign in with Google
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSidebarOpen(false)}
                className="absolute inset-0 bg-[#1f2a1d]/45 backdrop-blur-sm"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.35, ease: BOTANICAL_EASE }}
                className="relative z-10 w-72 max-w-[85%] bg-white dark:bg-[#141d13] h-full p-5 flex flex-col justify-between shadow-2xl overflow-y-auto"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-base font-semibold">EUGO CareerPulse</span>
                    <button
                      type="button"
                      onClick={() => setSidebarOpen(false)}
                      aria-label="Close navigation"
                      className="p-2 rounded-full border border-[#1f2a1d]/10 dark:border-white/10"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <nav className="space-y-1">
                    {navItems.map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateTo(item.id)}
                          className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                              : 'text-[#4b5b47] dark:text-[#a6b8a3]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4" />
                            {item.label}
                          </span>
                          {typeof item.badge === 'number' && item.badge > 0 && (
                            <span className="text-xs tabular-nums">{item.badge}</span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div className="pt-4 border-t border-[#1f2a1d]/10 dark:border-white/10">
                  {user ? (
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      className="w-full inline-flex items-center justify-center gap-2 border border-[#1f2a1d]/15 dark:border-white/15 py-2.5 rounded-full text-xs font-semibold"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      className="w-full inline-flex items-center justify-center gap-2 bg-[#1f2a1d] dark:bg-[#336443] text-white py-2.5 rounded-full text-xs font-semibold"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      Sign In with Google
                    </button>
                  )}
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* =========================================================
            MAIN WORKSPACE (Top Bar + Active View + Footer)
           ========================================================= */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          {/* Modern Top Navigation Bar */}
          <header className="sticky top-0 z-30 bg-[#f4f7f3]/85 dark:bg-[#101710]/85 backdrop-blur-xl border-b border-[#1f2a1d]/10 dark:border-white/10 px-4 sm:px-6 lg:px-8 py-3.5">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open menu"
                  className="lg:hidden p-2 rounded-xl bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 cursor-pointer"
                >
                  <Menu className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <div className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] truncate">
                    EUGO CareerPulse <span aria-hidden="true">/</span>{' '}
                    <span className="font-medium text-[#1f2a1d] dark:text-white">
                      {sectionLabelMap[activeSection]}
                    </span>
                  </div>
                </div>
              </div>

              {/* Global Quick Search */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigateTo('jobs');
                }}
                className="hidden md:flex items-center gap-2 bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 rounded-full px-4 py-1.5 w-80 focus-within:border-[#336443] transition-colors"
              >
                <Search className="w-3.5 h-3.5 text-[#336443] dark:text-[#85AB8B] shrink-0" />
                <input
                  type="text"
                  value={searchFilters.query}
                  onChange={(e) => {
                    setSearchFilters((prev) => ({ ...prev, query: e.target.value }));
                    if (activeSection !== 'jobs') setActiveSection('jobs');
                  }}
                  placeholder="Search any job, industry, company, skill..."
                  aria-label="Global job and company search"
                  className="w-full bg-transparent text-xs focus:outline-none placeholder:text-[#4b5b47]/70 dark:placeholder:text-[#a6b8a3]/70"
                />
              </form>

              {/* Right Controls: Notifications, Theme Toggle, Auth */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('notifications')}
                  aria-label="Open notifications"
                  className="relative p-2.5 rounded-full bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 hover:border-[#336443]/40 transition-colors cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#336443] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="p-2.5 rounded-full bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 hover:border-[#336443]/40 transition-colors cursor-pointer"
                >
                  {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
                </button>

                {user ? (
                  <div className="flex items-center gap-2 pl-1">
                    <button
                      type="button"
                      onClick={() => navigateTo('profile')}
                      className="hidden sm:inline-flex items-center gap-2 bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 rounded-full pl-2 pr-3 py-1 text-xs font-medium cursor-pointer"
                    >
                      <span className="w-6 h-6 rounded-full bg-[#336443] text-white flex items-center justify-center text-[10px] font-semibold">
                        {(profile?.name || user.displayName || 'U').slice(0, 2).toUpperCase()}
                      </span>
                      <span className="max-w-[110px] truncate">
                        {profile?.name || user.displayName || 'Account'}
                      </span>
                      {isAdmin && (
                        <span className="text-[10px] font-semibold text-[#336443] dark:text-[#85AB8B]">
                          · Admin
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutUser()}
                      aria-label="Sign out"
                      className="p-2.5 rounded-full bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-1.5 bg-[#1f2a1d] dark:bg-[#336443] text-white text-xs font-semibold px-4 py-2.5 rounded-full hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </motion.button>
                )}
              </div>
            </div>
          </header>

          {/* Main Page Content */}
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
            {/* =====================================================
                VIEW 1: MAIN DASHBOARD
               ===================================================== */}
            {activeSection === 'dashboard' && (
              <div className="space-y-8">
                {/* Preserved Botanical Boomerang Hero Banner */}
                <section className="relative rounded-3xl overflow-hidden min-h-[380px] sm:min-h-[430px] flex flex-col justify-between p-6 sm:p-10 shadow-sm border border-[#1f2a1d]/10 dark:border-white/10">
                  <BoomerangVideoBg src={BG_VIDEO} className="absolute inset-0 w-full h-full" />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(244,247,243,0.68) 0%, rgba(244,247,243,0.34) 55%, rgba(31,42,29,0.72) 100%)',
                    }}
                  />

                  <div className="relative z-10 max-w-3xl">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1f2a1d] bg-white/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/70">
                      <Sparkles className="w-3.5 h-3.5 text-[#336443]" />
                      All-Industry Jobs, Internships &amp; Government Careers
                    </div>
                    <h1
                      className="mt-5 font-normal leading-[0.96] text-[#284e35] text-3xl sm:text-5xl lg:text-6xl text-balance"
                      style={{
                        fontFamily:
                          '"Neue Haas Grotesk Display Pro 55 Roman", "Neue Haas Grotesk Text Pro", "Helvetica Neue", Helvetica, Arial, sans-serif',
                        letterSpacing: '-0.035em',
                      }}
                    >
                      Your Career Pulse{' '}
                      <span className="text-[#4a7456]">Starts Here.</span>
                    </h1>
                    <p className="mt-4 text-sm sm:text-base text-[#1f2a1d] max-w-xl leading-relaxed font-medium">
                      Search verified jobs, internships, apprenticeships, work-from-home roles, and government openings across all 28 career industries and qualifications.
                    </p>
                  </div>

                  {/* Hero Quick Search & Example Role Chips */}
                  <div className="relative z-10 mt-8 space-y-3">
                    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          navigateTo('jobs');
                        }}
                        className="flex-1 max-w-2xl bg-white/90 backdrop-blur-md rounded-2xl sm:rounded-full p-1.5 shadow-md border border-white flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                      >
                        <div className="flex-1 flex items-center gap-2.5 px-3.5 py-2">
                          <Search className="w-4 h-4 text-[#336443] shrink-0" />
                          <input
                            type="text"
                            value={searchFilters.query}
                            onChange={(e) =>
                              setSearchFilters((p) => ({ ...p, query: e.target.value }))
                            }
                            placeholder="Search Accountant, Nurse, Teacher, Mechanical Engineer, Developer..."
                            className="w-full bg-transparent text-sm text-[#1f2a1d] placeholder:text-[#4b5b47] focus:outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="bg-[#1f2a1d] hover:bg-[#2a3827] text-white text-sm font-semibold px-6 py-2.5 rounded-xl sm:rounded-full transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Explore Jobs
                        </button>
                      </form>

                      <div className="flex flex-wrap items-center gap-2.5 text-white text-xs font-medium">
                        {usingDemoFallback && (
                          <span className="bg-black/35 backdrop-blur-sm px-3 py-1.5 rounded-full">
                            Includes Sample / Demo
                          </span>
                        )}
                        {isAdmin && usingDemoFallback && (
                          <button
                            type="button"
                            onClick={() => void seedDemoOpportunities()}
                            className="inline-flex items-center gap-1.5 bg-white text-[#1f2a1d] px-4 py-2 rounded-full font-semibold cursor-pointer"
                          >
                            <Database className="w-3.5 h-3.5" />
                            Publish Multi-Industry Samples
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-white/90 mr-1">
                        Try searching:
                      </span>
                      {EXAMPLE_SEARCH_ROLES.slice(0, 6).map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            setSearchFilters((p) => ({ ...p, query: role }));
                            navigateTo('jobs');
                          }}
                          className="text-[11px] font-medium bg-white/85 hover:bg-white text-[#1f2a1d] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Data Sources & Last Updated Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white/80 dark:bg-[#192318]/80 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl px-4 py-3 text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      <strong className="text-[#1f2a1d] dark:text-white">Sources:</strong> Firestore Live Directory
                      {publicFeedSynced ? ' + Remotive Public API' : ''}
                      {publicFeedStatus === 'loading' ? ' (Syncing Remotive Feed...)' : ''}
                      {publicFeedStatus === 'error' ? ' (Remote feed unavailable)' : ''}
                      {usingDemoFallback ? ' + Sample / Demo Listings' : ''}
                    </span>
                  </div>
                  <span className="tabular-nums">
                    Last updated: <strong className="text-[#1f2a1d] dark:text-white">{formattedLastUpdated}</strong>
                  </span>
                </div>

                {opportunitiesError && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200"
                  >
                    {opportunitiesError} Showing available verified and cached directory opportunities.
                  </div>
                )}

                {/* Real-Time KPI Summary Row */}
                <SectionReveal>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    {[
                      {
                        label: 'Matching Opportunities',
                        value: dashboardStats.matchingOpportunities,
                        sub: '50%+ profile match',
                        action: () => navigateTo('jobs'),
                      },
                      {
                        label: 'New Opportunities',
                        value: dashboardStats.newOpportunities,
                        sub: 'Posted last 7 days',
                        action: () => navigateTo('jobs'),
                      },
                      {
                        label: 'Saved Jobs',
                        value: dashboardStats.savedJobs,
                        sub: user ? 'Ready to apply' : 'Sign in to save',
                        action: () => navigateTo('tracker'),
                      },
                      {
                        label: 'Applications Submitted',
                        value: dashboardStats.submittedApps,
                        sub: user ? 'Active pipeline' : 'Sign in to track',
                        action: () => navigateTo('tracker'),
                      },
                      {
                        label: 'Upcoming Deadlines',
                        value: dashboardStats.upcomingDeadlines,
                        sub: 'Closing within 7 days',
                        action: () => {
                          setSearchFilters({ ...INITIAL_SEARCH_FILTERS, deadlineWindow: '7days' });
                          navigateTo('jobs');
                        },
                      },
                    ].map((metric) => (
                      <button
                        key={metric.label}
                        type="button"
                        onClick={metric.action}
                        className="text-left bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5 hover:border-[#336443]/40 transition-all cursor-pointer"
                      >
                        <div className="text-xs font-medium text-[#4b5b47] dark:text-[#a6b8a3]">
                          {metric.label}
                        </div>
                        <div className="mt-2 text-3xl font-semibold tabular-nums">
                          {metric.value}
                        </div>
                        <div className="mt-1 text-[11px] text-[#336443] dark:text-[#85AB8B]">
                          {metric.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </SectionReveal>

                {/* Recommended Jobs Based on Profile */}
                <SectionReveal delay={0.05}>
                  <div className="flex items-end justify-between gap-4 mb-5">
                    <div>
                      <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
                        Smart Profile Matching
                      </p>
                      <h2 className="text-2xl font-semibold tracking-tight mt-0.5">
                        Recommended For Your Profile
                      </h2>
                      <p className="text-xs sm:text-sm text-[#4b5b47] dark:text-[#a6b8a3] mt-1">
                        {profile
                          ? `Matched against ${profile.degree} (${profile.academicPercentage}%) · Skills: ${profile.skills.slice(0, 4).join(', ')}`
                          : 'Using All-Industry candidate preview — sign in and save your qualification and skills for tailored matching.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateTo('jobs')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#336443] dark:text-[#85AB8B] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      View All ({opportunities.length})
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {loadingOpportunities ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {[1, 2].map((i) => (
                        <div
                          key={i}
                          className="h-56 bg-white/60 dark:bg-[#192318]/60 rounded-2xl animate-pulse border border-[#1f2a1d]/10 dark:border-white/10"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {recommendedOpportunities.map(({ opportunity, match }, idx) => {
                        const existingApp = applications.find(
                          (a) => a.opportunityId === opportunity.id
                        );
                        return (
                          <OpportunityCard
                            key={opportunity.id}
                            opportunity={opportunity}
                            match={match}
                            trackedApp={existingApp}
                            index={idx}
                            onInspect={setSelectedOpportunity}
                            onQuickSave={(opp) => {
                              if (existingApp) {
                                setSelectedOpportunity(opp);
                              } else {
                                void saveOrUpdateApplication(opp, 'Saved');
                              }
                            }}
                            onFilterCompany={(comp) => {
                              setSearchFilters({ ...INITIAL_SEARCH_FILTERS, company: comp });
                              navigateTo('jobs');
                            }}
                          />
                        );
                      })}
                    </div>
                  )}
                </SectionReveal>

                {/* Upcoming Deadlines & Top Hiring Companies Split */}
                <SectionReveal delay={0.08}>
                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    <div className="lg:col-span-2 bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-semibold flex items-center gap-2">
                          <CalendarClock className="w-4 h-4 text-[#336443] dark:text-[#85AB8B]" />
                          Upcoming Deadlines
                        </h3>
                        <button
                          type="button"
                          onClick={() => navigateTo('jobs')}
                          className="text-xs font-medium text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
                        >
                          See all
                        </button>
                      </div>

                      <div className="space-y-3">
                        {upcomingDeadlinesList.length === 0 ? (
                          <p className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] py-4">
                            No active upcoming deadlines at the moment.
                          </p>
                        ) : (
                          upcomingDeadlinesList.map(({ opp, daysLeft }) => (
                            <button
                              key={opp.id}
                              type="button"
                              onClick={() => setSelectedOpportunity(opp)}
                              className="w-full text-left flex items-center justify-between gap-3 p-3 rounded-xl bg-[#f4f7f3] dark:bg-[#111910] hover:border-[#336443]/30 border border-transparent transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
                                  {opp.company} · {formatIndianDate(opp.deadline)}
                                </div>
                                <div className="text-sm font-medium truncate">{opp.title}</div>
                              </div>
                              <span className="shrink-0 text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                                {daysLeft === 0 ? 'Today' : `${daysLeft}d left`}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-3 bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-semibold">Top Hiring Employers</h3>
                        <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                          Click to filter openings
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {TOP_COMPANIES.slice(0, 9).map((comp) => {
                          const count = opportunities.filter(
                            (o) => o.company === comp.name && !isOpportunityExpired(o.deadline)
                          ).length;
                          return (
                            <button
                              key={comp.name}
                              type="button"
                              onClick={() => {
                                setSearchFilters({ ...INITIAL_SEARCH_FILTERS, company: comp.name });
                                navigateTo('jobs');
                              }}
                              className="flex items-center gap-2.5 p-3 rounded-xl bg-[#f4f7f3] dark:bg-[#111910] hover:bg-[#e6f0e4] dark:hover:bg-[#243822] transition-colors text-left cursor-pointer"
                            >
                              <CompanyLogo company={comp.name} size="sm" />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">{comp.name}</div>
                                <div className="text-[11px] text-[#4b5b47] dark:text-[#a6b8a3] tabular-nums">
                                  {count > 0 ? `${count} active` : 'View portal'}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </SectionReveal>
              </div>
            )}

            {/* =====================================================
                VIEW 2: FULL JOB & INTERNSHIP SEARCH
               ===================================================== */}
            {activeSection === 'jobs' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
                      All-Industry Opportunity Directory · Updated {formattedLastUpdated}
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
                      Job, Internship &amp; Govt Search
                    </h1>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {publicFeedStatus === 'loading' && (
                      <span className="text-xs bg-white/80 dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 text-[#4b5b47] dark:text-[#a6b8a3] px-3.5 py-1.5 rounded-full font-medium">
                        Syncing Public Feed...
                      </span>
                    )}
                    {publicFeedStatus === 'synced' && (
                      <span className="text-xs bg-[#e6f0e4] dark:bg-[#243822] text-[#1f2a1d] dark:text-[#d8ead5] px-3.5 py-1.5 rounded-full font-medium">
                        Remotive Public Feed Synced
                      </span>
                    )}
                    {publicFeedStatus === 'error' && (
                      <span className="text-xs bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 px-3.5 py-1.5 rounded-full font-medium">
                        Public remote feed unavailable — showing directory listings
                      </span>
                    )}
                    {usingDemoFallback && (
                      <div className="flex items-center gap-2.5 text-xs bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 px-3.5 py-1.5 rounded-full">
                        <span>Includes Sample / Demo</span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => void seedDemoOpportunities()}
                            className="font-semibold underline cursor-pointer"
                          >
                            Publish to Firestore
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {opportunitiesError && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200"
                  >
                    {opportunitiesError} Showing available verified and cached directory opportunities.
                  </div>
                )}

                {/* Quick Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {QUICK_FILTER_PILLS.map((pill) => {
                    const active = searchFilters.quickPill === pill.id;
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() =>
                          setSearchFilters((p) => ({
                            ...p,
                            quickPill: pill.id,
                          }))
                        }
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                            : 'bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                        }`}
                      >
                        {pill.label}
                      </button>
                    );
                  })}
                </div>

                {/* Comprehensive Multi-Industry Filter Grid */}
                <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="sm:col-span-2 flex items-center gap-2.5 bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5">
                      <Search className="w-4 h-4 text-[#336443] dark:text-[#85AB8B] shrink-0" />
                      <input
                        type="text"
                        value={searchFilters.query}
                        onChange={(e) =>
                          setSearchFilters((p) => ({ ...p, query: e.target.value }))
                        }
                        placeholder="Search job title, company, industry, department, skill, or city..."
                        className="w-full bg-transparent text-sm focus:outline-none"
                      />
                    </div>

                    <select
                      value={searchFilters.company}
                      onChange={(e) =>
                        setSearchFilters((p) => ({ ...p, company: e.target.value }))
                      }
                      aria-label="Filter by company"
                      className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                    >
                      <option value="">All Companies</option>
                      {companyOptions.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <select
                      value={searchFilters.location}
                      onChange={(e) =>
                        setSearchFilters((p) => ({ ...p, location: e.target.value }))
                      }
                      aria-label="Filter by location"
                      className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                    >
                      <option value="">All Locations</option>
                      {locationOptions.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>

                    <select
                      value={searchFilters.jobType}
                      onChange={(e) =>
                        setSearchFilters((p) => ({
                          ...p,
                          jobType: e.target.value as SearchFilterState['jobType'],
                        }))
                      }
                      aria-label="Filter by job type"
                      className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                    >
                      <option value="">All Job Types</option>
                      <option value="Full-Time-All">Full-Time / Permanent</option>
                      <option value="Internship">Internship</option>
                      <option value="Part-Time">Part-Time</option>
                      <option value="Apprenticeship">Apprenticeship</option>
                      <option value="Government">Government Jobs</option>
                    </select>

                    <select
                      value={searchFilters.workMode}
                      onChange={(e) =>
                        setSearchFilters((p) => ({
                          ...p,
                          workMode: e.target.value as '' | WorkMode,
                        }))
                      }
                      aria-label="Filter by work mode"
                      className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                    >
                      <option value="">All Work Modes</option>
                      <option value="On-site">On-Site</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Remote">Work From Home / Remote</option>
                    </select>

                    <select
                      value={searchFilters.degree}
                      onChange={(e) =>
                        setSearchFilters((p) => ({ ...p, degree: e.target.value }))
                      }
                      aria-label="Filter by qualification"
                      className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                    >
                      {QUALIFICATION_FILTER_OPTIONS.map((opt) => (
                        <option key={opt.value || 'all'} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <select
                      value={searchFilters.experienceLevel}
                      onChange={(e) =>
                        setSearchFilters((p) => ({
                          ...p,
                          experienceLevel: e.target.value as SearchFilterState['experienceLevel'],
                        }))
                      }
                      aria-label="Filter by experience level"
                      className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none"
                    >
                      <option value="">All Experience Levels</option>
                      <option value="Fresher">Fresher / Entry Level</option>
                      <option value="Experienced">Experienced Professionals</option>
                    </select>
                  </div>

                  {/* Quick Role Examples */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-medium text-[#4b5b47] dark:text-[#a6b8a3] mr-1">
                      Popular searches:
                    </span>
                    {EXAMPLE_SEARCH_ROLES.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() =>
                          setSearchFilters((p) => ({
                            ...p,
                            query: p.query === role ? '' : role,
                          }))
                        }
                        className={`text-[11px] px-2.5 py-1 rounded-full border transition-colors cursor-pointer ${
                          searchFilters.query.toLowerCase() === role.toLowerCase()
                            ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white border-transparent'
                            : 'border-[#1f2a1d]/15 dark:border-white/15 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>

                  {/* Multi-Select Industry Categories (All 28 Fields + All Industries Default) */}
                  <div className="pt-3 border-t border-[#1f2a1d]/10 dark:border-white/10 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1f2a1d] dark:text-[#eef3ed]">
                        Industry Categories ({searchFilters.categories.length === 0 ? 'All Industries' : `${searchFilters.categories.length} selected`})
                      </span>
                      {searchFilters.categories.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSearchFilters((p) => ({ ...p, categories: [] }))}
                          className="text-[11px] font-semibold text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
                        >
                          Show All Industries
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto sm:max-h-none pr-1">
                      <button
                        type="button"
                        onClick={() => setSearchFilters((p) => ({ ...p, categories: [] }))}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                          searchFilters.categories.length === 0
                            ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                            : 'bg-[#f4f7f3] dark:bg-white/5 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                        }`}
                      >
                        All Industries
                      </button>
                      {ALL_INDUSTRY_CATEGORIES.map((categoryName) => {
                        const selected = searchFilters.categories.includes(categoryName);
                        return (
                          <button
                            key={categoryName}
                            type="button"
                            onClick={() => toggleCategoryFilter(categoryName)}
                            className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#336443] text-white'
                                : 'bg-[#f4f7f3] dark:bg-white/5 text-[#4b5b47] dark:text-[#a6b8a3] hover:text-[#1f2a1d] dark:hover:text-white'
                            }`}
                          >
                            {categoryName}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#1f2a1d]/10 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={searchFilters.fresherOnly}
                          onChange={(e) =>
                            setSearchFilters((p) => ({ ...p, fresherOnly: e.target.checked }))
                          }
                        />
                        Fresher Eligible Only
                      </label>

                      <select
                        value={searchFilters.salaryFilter}
                        onChange={(e) =>
                          setSearchFilters((p) => ({
                            ...p,
                            salaryFilter: e.target.value as SearchFilterState['salaryFilter'],
                          }))
                        }
                        aria-label="Filter by salary or stipend"
                        className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-full px-3 py-1 text-xs focus:outline-none"
                      >
                        <option value="">Any Salary / Stipend</option>
                        <option value="disclosed">Salary Disclosed</option>
                        <option value="3lpa-plus">₹3 LPA+ / Govt Pay</option>
                        <option value="6lpa-plus">₹6 LPA+ / Pay Level</option>
                        <option value="15k-stipend">₹15k+/mo Stipend / Pay</option>
                        <option value="high-stipend">₹25k+/mo Stipend / Pay</option>
                      </select>

                      <select
                        value={searchFilters.deadlineWindow}
                        onChange={(e) =>
                          setSearchFilters((p) => ({
                            ...p,
                            deadlineWindow: e.target.value as SearchFilterState['deadlineWindow'],
                          }))
                        }
                        aria-label="Filter by application deadline"
                        className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-full px-3 py-1 text-xs focus:outline-none"
                      >
                        <option value="">Any Deadline</option>
                        <option value="active">Active (Not Expired)</option>
                        <option value="7days">Closing within 7 Days</option>
                        <option value="15days">Closing within 15 Days</option>
                        <option value="30days">Closing within 30 Days</option>
                      </select>

                      <select
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                        aria-label="Sort opportunities"
                        className="bg-[#f4f7f3] dark:bg-[#111910] border border-[#1f2a1d]/10 dark:border-white/10 rounded-full px-3 py-1 text-xs focus:outline-none"
                      >
                        <option value="match">Sort: Best Match</option>
                        <option value="deadline">Sort: Earliest Deadline</option>
                        <option value="newest">Sort: Newly Posted</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-xs text-[#4b5b47] dark:text-[#a6b8a3] tabular-nums">
                        {filteredOpportunities.length} matching{' '}
                        {filteredOpportunities.length === 1 ? 'opportunity' : 'opportunities'}
                      </span>
                      {(activeFiltersCount > 0 || sortOrder !== 'match') && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchFilters(INITIAL_SEARCH_FILTERS);
                            setSortOrder('match');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#336443] dark:text-[#85AB8B] hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset ({activeFiltersCount})
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Results Grid */}
                {loadingOpportunities && opportunities.length === 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-56 bg-white/60 dark:bg-[#192318]/60 rounded-2xl animate-pulse border border-[#1f2a1d]/10 dark:border-white/10"
                      />
                    ))}
                  </div>
                ) : filteredOpportunities.length === 0 ? (
                  <div className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-12 text-center">
                    <Briefcase className="w-9 h-9 text-[#85AB8B] mx-auto mb-3" />
                    <h2 className="text-xl font-semibold">No matching opportunities found</h2>
                    <p className="mt-1.5 text-sm text-[#4b5b47] dark:text-[#a6b8a3] max-w-md mx-auto">
                      Try clearing a selected industry, qualification, or work mode filter to explore opportunities across all 28 career categories.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchFilters(INITIAL_SEARCH_FILTERS);
                        setSortOrder('match');
                      }}
                      className="mt-5 inline-flex items-center gap-2 bg-[#1f2a1d] dark:bg-[#336443] text-white text-xs font-semibold px-5 py-2.5 rounded-full cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Clear All Filters
                    </button>
                  </div>
                ) : (
                  <motion.div layout className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <AnimatePresence mode="popLayout">
                      {filteredOpportunities.map(({ opportunity, match }, idx) => {
                        const existingApp = applications.find(
                          (a) => a.opportunityId === opportunity.id
                        );
                        return (
                          <OpportunityCard
                            key={opportunity.id}
                            opportunity={opportunity}
                            match={match}
                            trackedApp={existingApp}
                            index={idx}
                            onInspect={setSelectedOpportunity}
                            onQuickSave={(opp) => {
                              if (existingApp) {
                                setSelectedOpportunity(opp);
                              } else {
                                void saveOrUpdateApplication(opp, 'Saved');
                              }
                            }}
                            onFilterCompany={(comp) =>
                              setSearchFilters((p) => ({
                                ...p,
                                company: p.company === comp ? '' : comp,
                              }))
                            }
                          />
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                )}
              </div>
            )}

            {/* =====================================================
                VIEW 3: APPLICATION TRACKER
               ===================================================== */}
            {activeSection === 'tracker' && <ApplicationTrackerView />}

            {/* =====================================================
                VIEW 4: PROFILE & SMART MATCHING
               ===================================================== */}
            {activeSection === 'profile' && (
              <ProfileMatchingView onInspectOpportunity={setSelectedOpportunity} />
            )}

            {/* =====================================================
                VIEW 5: NOTIFICATION CENTER
               ===================================================== */}
            {activeSection === 'notifications' && (
              <NotificationsView onOpenOpportunity={setSelectedOpportunity} />
            )}

            {/* =====================================================
                VIEW 6: CAREER RESOURCES & FAQ (Preserved Feature)
               ===================================================== */}
            {activeSection === 'resources' && (
              <div className="space-y-10">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#336443] dark:text-[#85AB8B]">
                      Interview Readiness
                    </p>
                    <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5">
                      Career Resources &amp; Interview Preparation
                    </h1>
                  </div>

                  <div className="flex items-center gap-1 bg-white dark:bg-[#192318] border border-[#1f2a1d]/10 dark:border-white/10 rounded-full p-1 self-start">
                    {(['All', 'Career Resources', 'Interview Preparation'] as const).map(
                      (tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setResourceTab(tab)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                            resourceTab === tab
                              ? 'bg-[#1f2a1d] dark:bg-[#336443] text-white'
                              : 'text-[#4b5b47] dark:text-[#a6b8a3]'
                          }`}
                        >
                          {tab === 'All' ? 'All Guides' : tab}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {visibleResources.map((guide) => {
                    const isExpanded = expandedGuideId === guide.id;
                    const doneCount = guide.checklist.filter(
                      (_, idx) => checkedSteps[`${guide.id}-${idx}`]
                    ).length;

                    return (
                      <div
                        key={guide.id}
                        className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl p-6"
                      >
                        <div className="flex items-center justify-between text-xs text-[#4b5b47] dark:text-[#a6b8a3]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#336443] dark:text-[#85AB8B]">
                            <BookOpen className="w-3.5 h-3.5" />
                            {guide.category}
                          </span>
                          <span className="tabular-nums">
                            {guide.estimatedRead}
                            {doneCount > 0 ? ` · ${doneCount}/${guide.checklist.length} done` : ''}
                          </span>
                        </div>
                        <h2 className="mt-2.5 text-lg font-semibold">{guide.title}</h2>
                        <p className="mt-2 text-sm text-[#4b5b47] dark:text-[#a6b8a3] leading-relaxed">
                          {guide.summary}
                        </p>

                        <button
                          type="button"
                          onClick={() => setExpandedGuideId(isExpanded ? '' : guide.id)}
                          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#336443] dark:text-[#85AB8B] cursor-pointer"
                        >
                          {isExpanded ? 'Hide Checklist' : 'Open Action Checklist'}
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        {isExpanded && (
                          <ul className="mt-4 pt-4 border-t border-[#1f2a1d]/10 dark:border-white/10 space-y-2.5">
                            {guide.checklist.map((step, idx) => {
                              const key = `${guide.id}-${idx}`;
                              const done = Boolean(checkedSteps[key]);
                              return (
                                <li key={step}>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCheckedSteps((p) => ({ ...p, [key]: !p[key] }))
                                    }
                                    className="w-full flex items-start gap-2.5 text-left text-sm cursor-pointer"
                                  >
                                    {done ? (
                                      <CheckCircle2 className="w-4 h-4 text-[#336443] dark:text-[#85AB8B] shrink-0 mt-0.5" />
                                    ) : (
                                      <Circle className="w-4 h-4 text-[#85AB8B] shrink-0 mt-0.5" />
                                    )}
                                    <span
                                      className={
                                        done
                                          ? 'line-through text-[#4b5b47] dark:text-[#a6b8a3]'
                                          : ''
                                      }
                                    >
                                      {step}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* FAQ */}
                <div className="max-w-3xl space-y-3">
                  <h2 className="text-xl font-semibold">Frequently Asked Questions</h2>
                  {FAQ_ITEMS.map((item) => {
                    const open = openFaqId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="bg-white/90 dark:bg-[#192318]/90 border border-[#1f2a1d]/10 dark:border-white/10 rounded-2xl overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(open ? '' : item.id)}
                          aria-expanded={open}
                          className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold cursor-pointer"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-[#336443] dark:text-[#85AB8B] shrink-0 transition-transform ${
                              open ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {open && (
                          <div className="px-5 pb-4 text-xs sm:text-sm text-[#4b5b47] dark:text-[#a6b8a3] leading-relaxed">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =====================================================
                VIEW 7: PROTECTED ADMIN PANEL
               ===================================================== */}
            {activeSection === 'admin' && <AdminPanelView />}
          </main>

          {/* Botanical Footer preserving original visual identity */}
          <footer className="relative overflow-hidden text-white mt-12">
            <BoomerangVideoBg src={BG_VIDEO} className="absolute inset-0 w-full h-full" />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(31,42,29,0.86) 0%, rgba(18,26,17,0.94) 100%)',
              }}
            />
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="text-lg font-semibold tracking-tight">EUGO CareerPulse</div>
                <p className="text-xs text-white/75 mt-1">
                  All-industry jobs, internships, apprenticeships, work-from-home roles, and government career discovery across every qualification.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-white/80">
                <button type="button" onClick={() => navigateTo('dashboard')} className="hover:text-white cursor-pointer">
                  Dashboard
                </button>
                <button type="button" onClick={() => navigateTo('jobs')} className="hover:text-white cursor-pointer">
                  Job Search
                </button>
                <button type="button" onClick={() => navigateTo('tracker')} className="hover:text-white cursor-pointer">
                  Tracker
                </button>
                <button type="button" onClick={() => navigateTo('profile')} className="hover:text-white cursor-pointer">
                  Profile
                </button>
                <button type="button" onClick={() => navigateTo('resources')} className="hover:text-white cursor-pointer">
                  Resources
                </button>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
