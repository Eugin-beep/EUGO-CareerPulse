import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, PRIMARY_ADMIN_EMAIL } from '../firebase';
import { DEMO_OPPORTUNITIES } from '../data/demoOpportunities';
import { normalizeIndustryCategory } from '../data/portalMetadata';
import type {
  AdminRecord,
  ApplicationRecord,
  ApplicationStage,
  NotificationItem,
  Opportunity,
  UserProfile,
} from '../types/career';
import {
  formatFriendlyFirestoreError,
  handleFirestoreError,
  OperationType,
} from '../utils/firestoreErrors';
import {
  daysUntilDeadline,
  evaluateOpportunityMatch,
  isOpportunityExpired,
  isSafeExternalUrl,
} from '../utils/matchingEngine';

type ToastMessage = {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
};

export type PublicFeedStatus = 'loading' | 'synced' | 'error';

type CareerPulseContextValue = {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: UserProfile | null;
  opportunities: Opportunity[];
  usingDemoFallback: boolean;
  publicFeedSynced: boolean;
  publicFeedStatus: PublicFeedStatus;
  opportunitiesError: string | null;
  lastUpdatedAt: string | null;
  loadingOpportunities: boolean;
  applications: ApplicationRecord[];
  notifications: NotificationItem[];
  unreadCount: number;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], text: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveProfile: (updates: Omit<UserProfile, 'uid' | 'email' | 'role' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveOrUpdateApplication: (
    opportunity: Opportunity,
    stage: ApplicationStage,
    notes?: string
  ) => Promise<void>;
  addCustomApplication: (payload: {
    jobTitle: string;
    company: string;
    location: string;
    deadline: string;
    applyUrl: string;
    stage: ApplicationStage;
    notes: string;
  }) => Promise<void>;
  updateApplicationStage: (
    appId: string,
    stage: ApplicationStage,
    notes?: string
  ) => Promise<void>;
  deleteApplication: (appId: string) => Promise<void>;
  markNotificationRead: (notifId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (notifId: string) => Promise<void>;
  createOpportunity: (
    data: Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>
  ) => Promise<void>;
  updateOpportunity: (
    id: string,
    data: Partial<Omit<Opportunity, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>>
  ) => Promise<void>;
  deleteOpportunity: (id: string) => Promise<void>;
  removeExpiredOpportunities: () => Promise<number>;
  seedDemoOpportunities: () => Promise<void>;
  listAllUsersForAdmin: () => Promise<UserProfile[]>;
  listAdminsForAdmin: () => Promise<AdminRecord[]>;
  toggleUserAdminRole: (targetUser: UserProfile, makeAdmin: boolean) => Promise<void>;
};

const CareerPulseContext = createContext<CareerPulseContextValue | null>(null);

function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
  return cleaned || `item-${Date.now()}`;
}

export function CareerPulseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdminDocPresent, setIsAdminDocPresent] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [firestoreOpportunities, setFirestoreOpportunities] = useState<Opportunity[]>([]);
  const [publicFeedOpportunities, setPublicFeedOpportunities] = useState<Opportunity[]>([]);
  const [publicFeedStatus, setPublicFeedStatus] = useState<PublicFeedStatus>('loading');
  const [opportunitiesError, setOpportunitiesError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [loadingOpportunities, setLoadingOpportunities] = useState(true);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notificationsLoaded, setNotificationsLoaded] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const syncedNotifKeysRef = useRef<Set<string>>(new Set());

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // 1. Listen to Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setIsAdminDocPresent(false);
        setProfile(null);
        setApplications([]);
        setNotifications([]);
        setNotificationsLoaded(false);
        syncedNotifKeysRef.current.clear();
      }
    });
    return () => unsub();
  }, []);

  // 2. Real-time Firestore listener on public opportunities
  useEffect(() => {
    const oppRef = collection(db, 'opportunities');
    const unsub = onSnapshot(
      oppRef,
      (snapshot) => {
        const items: Opportunity[] = snapshot.docs.map((d) => {
          const raw = d.data() as Omit<Opportunity, 'id'>;
          return {
            id: d.id,
            ...raw,
            category: normalizeIndustryCategory(raw.category || 'Other Jobs'),
          };
        });
        items.sort((a, b) => Date.parse(b.postedDate) - Date.parse(a.postedDate));
        setFirestoreOpportunities(items);
        setOpportunitiesError(null);
        setLastUpdatedAt(new Date().toISOString());
        setLoadingOpportunities(false);
      },
      (error) => {
        setLoadingOpportunities(false);
        setOpportunitiesError(formatFriendlyFirestoreError(error));
        try {
          handleFirestoreError(error, OperationType.LIST, 'opportunities');
        } catch {
          // Handled cleanly; fallback sample items remain safe
        }
      }
    );
    return () => unsub();
  }, []);

  // 2b. Legitimate Public Remote Job Feed (Remotive zero-auth public API, optional & fault-tolerant)
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6500);

    const mapRemotiveCategory = (cat: string): string => {
      const c = cat.toLowerCase();
      if (c.includes('software') || c.includes('data') || c.includes('devops') || c.includes('qa')) {
        return 'Information Technology & Software';
      }
      if (c.includes('marketing') || c.includes('seo')) return 'Marketing & Digital Marketing';
      if (c.includes('customer') || c.includes('sales') || c.includes('business')) {
        return c.includes('business') ? 'Business & Management' : 'Sales & Customer Support';
      }
      if (c.includes('design')) return 'Design & Creative';
      if (c.includes('human')) return 'Human Resources';
      if (c.includes('finance') || c.includes('legal')) {
        return c.includes('legal') ? 'Legal & Law' : 'Banking & Finance';
      }
      if (c.includes('writing') || c.includes('media')) return 'Media & Journalism';
      return 'Work From Home';
    };

    const mapRemotiveJobType = (jt: string): Opportunity['jobType'] => {
      const t = jt.toLowerCase();
      if (t.includes('part')) return 'Part-Time';
      if (t.includes('intern')) return 'Internship';
      return 'Full-Time';
    };

    setPublicFeedStatus('loading');
    fetch('https://remotive.com/api/remote-jobs?limit=15', { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((payload: { jobs?: Array<Record<string, unknown>> }) => {
        if (!Array.isArray(payload?.jobs)) {
          setPublicFeedStatus('error');
          return;
        }
        const parsed: Opportunity[] = payload.jobs
          .filter((j) => typeof j.title === 'string' && typeof j.company_name === 'string')
          .slice(0, 12)
          .map((j) => {
            const rawTags = Array.isArray(j.tags)
              ? j.tags.filter((t): t is string => typeof t === 'string').slice(0, 6)
              : [];
            const pubDate =
              typeof j.publication_date === 'string' && j.publication_date.length >= 10
                ? j.publication_date.slice(0, 10)
                : new Date().toISOString().slice(0, 10);
            const rawDesc =
              typeof j.description === 'string'
                ? j.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 420)
                : 'Remote position sourced from Remotive public feed.';
            const rawUrl = typeof j.url === 'string' ? j.url.trim().slice(0, 500) : '';
            return {
              id: sanitizeId(`remotive-${String(j.id ?? Date.now())}`),
              title: String(j.title).slice(0, 180),
              company: String(j.company_name).slice(0, 120),
              location: String(j.candidate_required_location || 'Remote / Global').slice(0, 120),
              state: 'Other Indian States',
              workMode: 'Remote',
              jobType: mapRemotiveJobType(String(j.job_type || 'full_time')),
              category: mapRemotiveCategory(String(j.category || '')),
              department: String(j.category || '').slice(0, 120),
              fresherEligible: false,
              experienceRequired: 'Not specified',
              degreeRequired: 'Not specified',
              minPercentage: 0,
              skillsRequired: rawTags,
              salaryOrStipend: typeof j.salary === 'string' && j.salary.trim() ? j.salary.trim().slice(0, 80) : '',
              deadline: '',
              postedDate: pubDate,
              description: rawDesc || 'View full job requirements on the official Remotive listing.',
              applyUrl: isSafeExternalUrl(rawUrl) ? rawUrl : '',
              sourceName: 'Remotive Public Feed',
              verified: true,
              isDemo: false,
              createdBy: 'remotive-public-feed',
            };
          });
        setPublicFeedOpportunities(parsed);
        setPublicFeedStatus('synced');
        setLastUpdatedAt(new Date().toISOString());
      })
      .catch(() => {
        // Keep platform functional even if public remote feed is unavailable
        setPublicFeedStatus('error');
      })
      .finally(() => clearTimeout(timer));

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email === PRIMARY_ADMIN_EMAIL || isAdminDocPresent;
  }, [user, isAdminDocPresent]);

  // 3. Listen to admins/{uid}, users/{uid}, applications, notifications when signed in
  useEffect(() => {
    if (!authReady || !user) return;

    const adminRef = doc(db, 'admins', user.uid);
    const unsubAdmin = onSnapshot(
      adminRef,
      (snap) => {
        setIsAdminDocPresent(snap.exists());
      },
      () => {
        setIsAdminDocPresent(false);
      }
    );

    const userRef = doc(db, 'users', user.uid);
    const unsubUser = onSnapshot(
      userRef,
      async (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else if (user.emailVerified) {
          // Initialize clean default all-industry student/candidate profile
          const defaultProfile: UserProfile = {
            uid: user.uid,
            name: (user.displayName || 'CareerPulse Candidate').slice(0, 120),
            email: (user.email || 'candidate@example.com').slice(0, 200),
            role: 'student',
            degree: 'Graduate',
            ugQualification: 'Any Stream',
            mcaGradYear: 2026,
            academicPercentage: 70,
            skills: ['Communication', 'MS Excel', 'Problem Solving'],
            preferredLocations: ['Chennai', 'Bengaluru'],
            preferredRoles: ['Information Technology & Software', 'Business & Management'],
            internshipAvailable: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userRef, defaultProfile);
          } catch (err) {
            console.error('Could not initialize default profile:', err);
          }
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
        } catch (err) {
          pushToast('error', formatFriendlyFirestoreError(err));
        }
      }
    );

    const appsQuery = query(collection(db, 'applications'), where('userId', '==', user.uid));
    const unsubApps = onSnapshot(
      appsQuery,
      (snap) => {
        const list: ApplicationRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ApplicationRecord, 'id'>),
        }));
        list.sort((a, b) => Date.parse(b.appliedDate || '2026-01-01') - Date.parse(a.appliedDate || '2026-01-01'));
        setApplications(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'applications');
        } catch (err) {
          pushToast('error', formatFriendlyFirestoreError(err));
        }
      }
    );

    const notifQuery = query(collection(db, 'notifications'), where('userId', '==', user.uid));
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const list: NotificationItem[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<NotificationItem, 'id'>),
        }));
        for (const item of list) {
          syncedNotifKeysRef.current.add(item.dedupKey);
        }
        list.sort((a, b) => Number(a.isRead) - Number(b.isRead));
        setNotifications(list);
        setNotificationsLoaded(true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'notifications');
        } catch (err) {
          pushToast('error', formatFriendlyFirestoreError(err));
        }
      }
    );

    return () => {
      unsubAdmin();
      unsubUser();
      unsubApps();
      unsubNotifs();
    };
  }, [authReady, user, pushToast]);

  const usingDemoFallback =
    firestoreOpportunities.length === 0 ||
    firestoreOpportunities.every((o) => o.isDemo);

  const publicFeedSynced = publicFeedStatus === 'synced';

  const opportunities: Opportunity[] = useMemo(() => {
    const mergedMap = new Map<string, Opportunity>();
    const seenKeys = new Set<string>();

    const addUnique = (opp: Opportunity) => {
      if (mergedMap.has(opp.id)) return;
      const dedupKey = `${opp.title.trim().toLowerCase()}::${opp.company.trim().toLowerCase()}::${opp.location.trim().toLowerCase()}`;
      if (seenKeys.has(dedupKey)) return;
      seenKeys.add(dedupKey);
      mergedMap.set(opp.id, opp);
    };

    for (const item of firestoreOpportunities) {
      addUnique(item);
    }
    // Include clearly-badged multi-industry sample listings when Firestore has no non-demo listings yet
    if (firestoreOpportunities.length === 0 || firestoreOpportunities.every((o) => o.isDemo)) {
      for (const sample of DEMO_OPPORTUNITIES) {
        addUnique({ ...sample, createdBy: 'demo-system' });
      }
    }
    // Append legitimate public remote job listings (Remotive Public Feed)
    for (const ext of publicFeedOpportunities) {
      addUnique(ext);
    }
    return Array.from(mergedMap.values()).sort(
      (a, b) => Date.parse(b.postedDate) - Date.parse(a.postedDate)
    );
  }, [firestoreOpportunities, publicFeedOpportunities]);

  // 4. Smart Notifications Sync (runs safely after initial notifications snapshot loads)
  useEffect(() => {
    if (!user || !user.emailVerified || !profile || !notificationsLoaded || firestoreOpportunities.length === 0) return;

    const createNotificationIfMissing = async (
      type: NotificationItem['type'],
      title: string,
      message: string,
      relatedOpportunityId: string,
      dedupKey: string
    ) => {
      if (syncedNotifKeysRef.current.has(dedupKey)) return;
      syncedNotifKeysRef.current.add(dedupKey);

      const docId = sanitizeId(`notif-${user.uid.slice(0, 8)}-${dedupKey}`);
      try {
        await setDoc(doc(db, 'notifications', docId), {
          userId: user.uid,
          type,
          title: title.slice(0, 160),
          message: message.slice(0, 500),
          relatedOpportunityId: relatedOpportunityId.slice(0, 128),
          isRead: false,
          dedupKey: dedupKey.slice(0, 160),
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking background sync
      }
    };

    for (const opp of firestoreOpportunities.slice(0, 12)) {
      const match = evaluateOpportunityMatch(opp, profile);
      if (!match.isExpired && match.matchPercentage >= 70 && match.eligibilityStatus === 'Eligible') {
        void createNotificationIfMissing(
          'match',
          `${match.matchPercentage}% Match: ${opp.title}`,
          `${opp.company} in ${opp.location} aligns with your ${profile.degree} profile and skills.`,
          opp.id,
          `match-${opp.id}`
        );
      }

      if (opp.jobType === 'Internship' && !match.isExpired) {
        void createNotificationIfMissing(
          'internship',
          `New Internship: ${opp.company}`,
          `${opp.title} (${opp.salaryOrStipend || 'Stipend not specified'}) ${opp.deadline ? `closes on ${opp.deadline}` : 'is open for applications'}.`,
          opp.id,
          `intern-${opp.id}`
        );
      }

      const daysLeft = daysUntilDeadline(opp.deadline);
      if (daysLeft !== null && daysLeft >= 0 && daysLeft <= 5) {
        void createNotificationIfMissing(
          'deadline',
          `Deadline in ${daysLeft === 0 ? 'Today' : `${daysLeft}d`}: ${opp.company}`,
          `${opp.title} closes on ${opp.deadline}. Submit via official portal before cutoff.`,
          opp.id,
          `deadline-${opp.id}-${opp.deadline}`
        );
      }
    }
  }, [user, profile, notificationsLoaded, firestoreOpportunities]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'Signed in with Google successfully.');
    } catch (error) {
      pushToast('error', formatFriendlyFirestoreError(error));
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      pushToast('info', 'Signed out of EUGO CareerPulse.');
    } catch (error) {
      pushToast('error', formatFriendlyFirestoreError(error));
    }
  };

  const saveProfile: CareerPulseContextValue['saveProfile'] = async (updates) => {
    if (!user) throw new Error('Sign in with Google to save your profile.');
    const userRef = doc(db, 'users', user.uid);
    const cleanedSkills = updates.skills.map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 30);
    const cleanedLocs = updates.preferredLocations.map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 15);
    const cleanedRoles = updates.preferredRoles.map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 15);

    try {
      if (profile) {
        await updateDoc(userRef, {
          name: updates.name.trim().slice(0, 120),
          degree: updates.degree.trim().slice(0, 120),
          ugQualification: updates.ugQualification.trim().slice(0, 120),
          mcaGradYear: Math.min(2035, Math.max(2000, Number(updates.mcaGradYear) || 2026)),
          academicPercentage: Math.min(100, Math.max(0, Number(updates.academicPercentage) || 0)),
          skills: cleanedSkills,
          preferredLocations: cleanedLocs,
          preferredRoles: cleanedRoles,
          internshipAvailable: Boolean(updates.internshipAvailable),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(userRef, {
          uid: user.uid,
          email: (user.email || '').slice(0, 200),
          role: 'student',
          name: updates.name.trim().slice(0, 120),
          degree: updates.degree.trim().slice(0, 120),
          ugQualification: updates.ugQualification.trim().slice(0, 120),
          mcaGradYear: Math.min(2035, Math.max(2000, Number(updates.mcaGradYear) || 2026)),
          academicPercentage: Math.min(100, Math.max(0, Number(updates.academicPercentage) || 0)),
          skills: cleanedSkills,
          preferredLocations: cleanedLocs,
          preferredRoles: cleanedRoles,
          internshipAvailable: Boolean(updates.internshipAvailable),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      pushToast('success', 'Profile saved and smart job matches updated.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const saveOrUpdateApplication: CareerPulseContextValue['saveOrUpdateApplication'] = async (
    opportunity,
    stage,
    notes = ''
  ) => {
    if (!user) {
      pushToast('info', 'Please sign in with Google to save or track applications.');
      return;
    }

    const existingApp = applications.find((a) => a.opportunityId === opportunity.id);
    const todayIso = new Date().toISOString().slice(0, 10);

    try {
      if (existingApp) {
        await updateDoc(doc(db, 'applications', existingApp.id), {
          stage,
          notes: notes ? notes.slice(0, 1000) : existingApp.notes,
          appliedDate: stage !== 'Saved' ? todayIso : existingApp.appliedDate,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `${opportunity.company} moved to ${stage}.`);
      } else {
        const appId = sanitizeId(`app-${user.uid.slice(0, 8)}-${opportunity.id}`);
        await setDoc(doc(db, 'applications', appId), {
          userId: user.uid,
          opportunityId: sanitizeId(opportunity.id),
          jobTitle: opportunity.title.slice(0, 180),
          company: opportunity.company.slice(0, 120),
          location: opportunity.location.slice(0, 120),
          deadline: opportunity.deadline.slice(0, 20),
          applyUrl: opportunity.applyUrl.slice(0, 500),
          stage,
          notes: notes.slice(0, 1000),
          appliedDate: todayIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `${opportunity.title} added to ${stage}.`);
      }

      // Record status notification with unique document ID so repeated stage changes never collide
      const notifId = sanitizeId(`notif-st-${user.uid.slice(0, 8)}-${opportunity.id}-${Date.now()}`);
      await setDoc(doc(db, 'notifications', notifId), {
        userId: user.uid,
        type: 'status',
        title: `Application ${stage}: ${opportunity.company}`,
        message: `${opportunity.title} tracker status updated to ${stage}.`,
        relatedOpportunityId: sanitizeId(opportunity.id),
        isRead: false,
        dedupKey: `status-${opportunity.id}-${stage}-${Date.now()}`,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'applications');
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
      }
    }
  };

  const addCustomApplication: CareerPulseContextValue['addCustomApplication'] = async (payload) => {
    if (!user) {
      pushToast('info', 'Please sign in with Google to add application records.');
      return;
    }
    const appId = sanitizeId(`custom-${user.uid.slice(0, 8)}-${Date.now()}`);
    const todayIso = new Date().toISOString().slice(0, 10);

    try {
      await setDoc(doc(db, 'applications', appId), {
        userId: user.uid,
        opportunityId: appId,
        jobTitle: payload.jobTitle.trim().slice(0, 180),
        company: payload.company.trim().slice(0, 120),
        location: payload.location.trim().slice(0, 120),
        deadline: payload.deadline.trim().slice(0, 20),
        applyUrl: payload.applyUrl.trim().slice(0, 500),
        stage: payload.stage,
        notes: payload.notes.trim().slice(0, 1000),
        appliedDate: todayIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', 'Application record added to your tracker.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `applications/${appId}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const updateApplicationStage: CareerPulseContextValue['updateApplicationStage'] = async (
    appId,
    stage,
    notes
  ) => {
    if (!user) return;
    const target = applications.find((a) => a.id === appId);
    const todayIso = new Date().toISOString().slice(0, 10);

    try {
      await updateDoc(doc(db, 'applications', appId), {
        stage,
        notes: notes !== undefined ? notes.slice(0, 1000) : target?.notes ?? '',
        appliedDate: stage !== 'Saved' ? todayIso : target?.appliedDate ?? todayIso,
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `Application moved to ${stage}.`);

      if (target) {
        const notifId = sanitizeId(`notif-upd-${user.uid.slice(0, 8)}-${appId}-${Date.now()}`);
        await setDoc(doc(db, 'notifications', notifId), {
          userId: user.uid,
          type: 'status',
          title: `Tracker Updated: ${target.company}`,
          message: `${target.jobTitle} moved to ${stage}.`,
          relatedOpportunityId: target.opportunityId,
          isRead: false,
          dedupKey: `upd-${appId}-${stage}-${Date.now()}`,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `applications/${appId}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
      }
    }
  };

  const deleteApplication: CareerPulseContextValue['deleteApplication'] = async (appId) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'applications', appId));
      pushToast('info', 'Application record removed.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `applications/${appId}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
      }
    }
  };

  const markNotificationRead = async (notifId: string) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'notifications', notifId), { isRead: true });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
      }
    }
  };

  const markAllNotificationsRead = async () => {
    if (!user) return;
    const unread = notifications.filter((n) => !n.isRead);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), { isRead: true });
      }
      await batch.commit();
      pushToast('success', 'All notifications marked as read.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, 'notifications');
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
      }
    }
  };

  const deleteNotification = async (notifId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'notifications', notifId));
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `notifications/${notifId}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
      }
    }
  };

  const createOpportunity: CareerPulseContextValue['createOpportunity'] = async (data) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const oppId = sanitizeId(`${data.company}-${data.title}-${Date.now()}`);
    try {
      await setDoc(doc(db, 'opportunities', oppId), {
        title: data.title.trim().slice(0, 180),
        company: data.company.trim().slice(0, 120),
        location: data.location.trim().slice(0, 120),
        state: data.state.trim().slice(0, 80),
        workMode: data.workMode,
        jobType: data.jobType,
        category: data.category.trim().slice(0, 80),
        department: (data.department ?? '').trim().slice(0, 120),
        fresherEligible: Boolean(data.fresherEligible),
        experienceRequired: (data.experienceRequired ?? '').trim().slice(0, 120),
        degreeRequired: data.degreeRequired.trim().slice(0, 120),
        minPercentage: Math.min(100, Math.max(0, Number(data.minPercentage) || 0)),
        skillsRequired: data.skillsRequired.map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 15),
        salaryOrStipend: data.salaryOrStipend.trim().slice(0, 80),
        deadline: data.deadline.trim().slice(0, 20),
        postedDate: data.postedDate.trim().slice(0, 20),
        description: data.description.trim().slice(0, 2500),
        applyUrl: data.applyUrl.trim().slice(0, 500),
        sourceName: data.sourceName.trim().slice(0, 100),
        verified: Boolean(data.verified),
        isDemo: Boolean(data.isDemo),
        createdBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      pushToast('success', `Published "${data.title}" live to Firestore.`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, `opportunities/${oppId}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const updateOpportunity: CareerPulseContextValue['updateOpportunity'] = async (id, data) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.title !== undefined) sanitized.title = data.title.trim().slice(0, 180);
    if (data.company !== undefined) sanitized.company = data.company.trim().slice(0, 120);
    if (data.location !== undefined) sanitized.location = data.location.trim().slice(0, 120);
    if (data.state !== undefined) sanitized.state = data.state.trim().slice(0, 80);
    if (data.workMode !== undefined) sanitized.workMode = data.workMode;
    if (data.jobType !== undefined) sanitized.jobType = data.jobType;
    if (data.category !== undefined) sanitized.category = data.category.trim().slice(0, 80);
    if (data.department !== undefined) sanitized.department = data.department.trim().slice(0, 120);
    if (data.fresherEligible !== undefined) sanitized.fresherEligible = Boolean(data.fresherEligible);
    if (data.experienceRequired !== undefined) sanitized.experienceRequired = data.experienceRequired.trim().slice(0, 120);
    if (data.degreeRequired !== undefined) sanitized.degreeRequired = data.degreeRequired.trim().slice(0, 120);
    if (data.minPercentage !== undefined) sanitized.minPercentage = Math.min(100, Math.max(0, Number(data.minPercentage) || 0));
    if (data.skillsRequired !== undefined) {
      sanitized.skillsRequired = data.skillsRequired.map((s) => s.trim().slice(0, 80)).filter(Boolean).slice(0, 15);
    }
    if (data.salaryOrStipend !== undefined) sanitized.salaryOrStipend = data.salaryOrStipend.trim().slice(0, 80);
    if (data.deadline !== undefined) sanitized.deadline = data.deadline.trim().slice(0, 20);
    if (data.postedDate !== undefined) sanitized.postedDate = data.postedDate.trim().slice(0, 20);
    if (data.description !== undefined) sanitized.description = data.description.trim().slice(0, 2500);
    if (data.applyUrl !== undefined) sanitized.applyUrl = data.applyUrl.trim().slice(0, 500);
    if (data.sourceName !== undefined) sanitized.sourceName = data.sourceName.trim().slice(0, 100);
    if (data.verified !== undefined) sanitized.verified = Boolean(data.verified);
    if (data.isDemo !== undefined) sanitized.isDemo = Boolean(data.isDemo);

    try {
      await updateDoc(doc(db, 'opportunities', id), sanitized);
      pushToast('success', 'Opportunity updated in real time.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, `opportunities/${id}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const deleteOpportunity: CareerPulseContextValue['deleteOpportunity'] = async (id) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    try {
      await deleteDoc(doc(db, 'opportunities', id));
      pushToast('info', 'Opportunity deleted from Firestore.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `opportunities/${id}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const removeExpiredOpportunities = async (): Promise<number> => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    const expired = firestoreOpportunities.filter((o) => isOpportunityExpired(o.deadline));
    if (expired.length === 0) {
      pushToast('info', 'No expired opportunities found in Firestore.');
      return 0;
    }
    try {
      const batch = writeBatch(db);
      for (const item of expired) {
        batch.delete(doc(db, 'opportunities', item.id));
      }
      await batch.commit();
      pushToast('success', `Removed ${expired.length} expired listings.`);
      return expired.length;
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, 'opportunities');
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const seedDemoOpportunities = async () => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    try {
      const existingIds = new Set(firestoreOpportunities.map((o) => o.id));
      const batch = writeBatch(db);
      for (const item of DEMO_OPPORTUNITIES) {
        const { id, ...fields } = item;
        const ref = doc(db, 'opportunities', id);
        if (existingIds.has(id)) {
          batch.update(ref, {
            ...fields,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...fields,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
      pushToast('success', `Published ${DEMO_OPPORTUNITIES.length} multi-industry sample opportunities to Firestore.`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'opportunities');
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const listAllUsersForAdmin = async (): Promise<UserProfile[]> => {
    if (!user || !isAdmin) return [];
    try {
      const snap = await getDocs(collection(db, 'users'));
      return snap.docs.map((d) => d.data() as UserProfile);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        return [];
      }
    }
  };

  const listAdminsForAdmin = async (): Promise<AdminRecord[]> => {
    if (!user || !isAdmin) return [];
    try {
      const snap = await getDocs(collection(db, 'admins'));
      return snap.docs.map((d) => d.data() as AdminRecord);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        return [];
      }
    }
  };

  const toggleUserAdminRole = async (targetUser: UserProfile, makeAdmin: boolean) => {
    if (!user || !isAdmin) throw new Error('Administrator authorization required.');
    try {
      const batch = writeBatch(db);
      const userDocRef = doc(db, 'users', targetUser.uid);
      const adminDocRef = doc(db, 'admins', targetUser.uid);
      const existingAdminSnap = await getDoc(adminDocRef);

      batch.update(userDocRef, {
        role: makeAdmin ? 'admin' : 'student',
        updatedAt: serverTimestamp(),
      });

      if (makeAdmin) {
        if (!existingAdminSnap.exists()) {
          batch.set(adminDocRef, {
            uid: targetUser.uid,
            email: targetUser.email,
            grantedBy: user.uid,
            createdAt: serverTimestamp(),
          });
        }
      } else if (existingAdminSnap.exists()) {
        batch.delete(adminDocRef);
      }

      await batch.commit();
      pushToast(
        'success',
        makeAdmin
          ? `Granted administrator access to ${targetUser.name}.`
          : `Revoked administrator access from ${targetUser.name}.`
      );
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, `admins/${targetUser.uid}`);
      } catch (err) {
        pushToast('error', formatFriendlyFirestoreError(err));
        throw err;
      }
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  return (
    <CareerPulseContext.Provider
      value={{
        user,
        authReady,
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
        notifications,
        unreadCount,
        toasts,
        dismissToast,
        pushToast,
        signInWithGoogle,
        signOutUser,
        saveProfile,
        saveOrUpdateApplication,
        addCustomApplication,
        updateApplicationStage,
        deleteApplication,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        createOpportunity,
        updateOpportunity,
        deleteOpportunity,
        removeExpiredOpportunities,
        seedDemoOpportunities,
        listAllUsersForAdmin,
        listAdminsForAdmin,
        toggleUserAdminRole,
      }}
    >
      {children}
    </CareerPulseContext.Provider>
  );
}

export function useCareerPulse() {
  const ctx = useContext(CareerPulseContext);
  if (!ctx) throw new Error('useCareerPulse must be used inside CareerPulseProvider');
  return ctx;
}
