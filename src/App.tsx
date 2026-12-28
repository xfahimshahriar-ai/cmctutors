import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AppView,
  Gender,
  GenderPreference,
  GuardianNotification,
  GuardianSession,
  GuardianTuitionRecord,
  Language,
  ThemeMode,
  TuitionApplication,
  TuitionPost,
  TutorDocument,
  TutorProfile,
  TutorSession,
  UserRole,
  VerificationStatus,
} from './types';
import { auth, googleProvider } from './lib/firebase';
import {
  confirmApplicationContact,
  createTuitionPost,
  deleteTuitionPost,
  deleteTutorAdmin,
  fetchAllApplicationsAdmin,
  fetchAllTuitionsAdmin,
  fetchAllTutorsAdmin,
  fetchGuardianApplicationsByPhoneKey,
  fetchGuardianTuitionsByPhoneKey,
  fetchOpenTuitions,
  fetchOwnTutorProfile,
  fetchTutorApplications,
  fetchTutorDocument,
  loginGuardianWithPhonePin,
  loginTutorWithPhonePin,
  markGuardianNotificationsRead,
  registerGuardianWithPhonePin,
  registerTutorWithPhonePin,
  respondToApplication,
  saveTutorProfileAndDocs,
  shareTutorPhoneOnAcceptedApp,
  submitTuitionApplication,
  subscribeGuardianNotifications,
  updateTutorCooldown,
  updateTutorVerificationAdmin,
} from './lib/firestoreService';
import { computeCooldownState, isAuthorizedAdminEmail } from './utils/rules';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EntryGateway } from './components/EntryGateway';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './components/HomeView';
import { TuitionBoard } from './components/TuitionBoard';
import { GuardianDashboard } from './components/GuardianDashboard';
import { TutorDashboard } from './components/TutorDashboard';
import { AdminPanel } from './components/AdminPanel';
import { VercelGuideView } from './components/VercelGuideView';

function MainApp() {
  const [enteredApp, setEnteredApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return (
      sessionStorage.getItem('omega_entered') === 'true' ||
      Boolean(sessionStorage.getItem('omega_tutor_session')) ||
      Boolean(sessionStorage.getItem('omega_guardian_session'))
    );
  });

  const [view, setView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      if (sessionStorage.getItem('omega_guardian_session')) return 'guardian';
      if (sessionStorage.getItem('omega_tutor_session')) return 'tuitions';
    }
    return 'tuitions';
  });

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('omega_lang');
    return saved === 'en' ? 'en' : 'bn';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('omega_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  // Firebase Auth is reserved for Admin oversight only
  const [fbUser, setFbUser] = useState<User | null>(null);

  // Tutor Mobile + PIN session (no PIN/hash ever stored)
  const [tutorSession, setTutorSession] = useState<TutorSession | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem('omega_tutor_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as TutorSession;
      if (parsed && parsed.uid && parsed.phoneKey && parsed.name) return parsed;
    } catch {
      return null;
    }
    return null;
  });

  // Guardian Mobile + PIN session (no PIN/hash ever stored)
  const [guardianSession, setGuardianSession] = useState<GuardianSession | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem('omega_guardian_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GuardianSession;
      if (parsed && parsed.phoneKey && parsed.phone && parsed.name) return parsed;
    } catch {
      return null;
    }
    return null;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('tutor');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [publicTuitions, setPublicTuitions] = useState<TuitionPost[]>([]);

  // Tutor state (scoped to logged-in tutor only)
  const [ownTutorProfile, setOwnTutorProfile] = useState<TutorProfile | null>(null);
  const [ownTutorDoc, setOwnTutorDoc] = useState<TutorDocument | null>(null);
  const [tutorApplications, setTutorApplications] = useState<TuitionApplication[]>([]);

  // Guardian state (scoped strictly to authenticated guardianSession.phoneKey)
  const [guardianTuitions, setGuardianTuitions] = useState<GuardianTuitionRecord[]>([]);
  const [guardianApplications, setGuardianApplications] = useState<TuitionApplication[]>([]);
  const [guardianNotifications, setGuardianNotifications] = useState<GuardianNotification[]>([]);
  const prevUnreadCountRef = useRef(0);

  // Admin state
  const [adminTutors, setAdminTutors] = useState<TutorProfile[]>([]);
  const [adminTuitions, setAdminTuitions] = useState<TuitionPost[]>([]);
  const [adminApps, setAdminApps] = useState<TuitionApplication[]>([]);

  const [toast, setToast] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('omega_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('omega_lang', lang);
  }, [lang]);

  const loadPublicTuitions = async () => {
    const remoteTuitions = await fetchOpenTuitions();
    setPublicTuitions(remoteTuitions);
  };

  useEffect(() => {
    void loadPublicTuitions();
  }, []);

  // Firebase Auth listener (Admin Google Sign-In)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
    });
    return () => unsub();
  }, []);

  const isAdmin = useMemo(() => {
    return isAuthorizedAdminEmail(fbUser?.email, fbUser?.emailVerified);
  }, [fbUser]);

  // Load tutor's own profile, private docs, and own applications when logged in
  useEffect(() => {
    if (!tutorSession) {
      setOwnTutorProfile(null);
      setOwnTutorDoc(null);
      setTutorApplications([]);
      return;
    }

    let cancelled = false;
    const loadTutorData = async () => {
      try {
        const [tProf, tDoc, tApps] = await Promise.all([
          fetchOwnTutorProfile(tutorSession.uid).catch(() => null),
          fetchTutorDocument(tutorSession.uid).catch(() => null),
          fetchTutorApplications(tutorSession.uid).catch(() => []),
        ]);
        if (cancelled) return;
        setOwnTutorProfile(tProf);
        setOwnTutorDoc(tDoc);
        setTutorApplications(tApps);

        if (tProf && tProf.cooldownUntilMs > 0) {
          const check = computeCooldownState(
            tApps.map((a) => ({
              id: a.id,
              status: a.status,
              createdAtMs: a.createdAtMs ?? 0,
              tuitionTitle: a.tuitionTitle,
            })),
            tProf.cooldownUntilMs,
            Date.now()
          );
          if (check.reason === 'declined_reset') {
            await updateTutorCooldown(tutorSession.uid, 0, '').catch(() => undefined);
            if (!cancelled) {
              setOwnTutorProfile({ ...tProf, cooldownUntilMs: 0, activeApplicationId: '' });
            }
          }
        }
      } catch (err) {
        console.error('Failed loading tutor data:', err);
      }
    };
    void loadTutorData();
    return () => {
      cancelled = true;
    };
  }, [tutorSession]);

  // Load guardian's own tuitions, applications, and live notifications when logged in
  useEffect(() => {
    if (!guardianSession) {
      setGuardianTuitions([]);
      setGuardianApplications([]);
      setGuardianNotifications([]);
      prevUnreadCountRef.current = 0;
      return;
    }
    const gKey = guardianSession.phoneKey;
    prevUnreadCountRef.current = -1;
    void Promise.all([
      fetchGuardianTuitionsByPhoneKey(gKey).catch(() => []),
      fetchGuardianApplicationsByPhoneKey(gKey).catch(() => []),
    ]).then(([posts, apps]) => {
      setGuardianTuitions(posts);
      setGuardianApplications(apps);
    });

    const unsub = subscribeGuardianNotifications(gKey, (items) => {
      setGuardianNotifications(items);
      const unread = items.filter((n) => !n.read).length;
      if (unread > prevUnreadCountRef.current && prevUnreadCountRef.current >= 0) {
        showToast(
          lang === 'bn'
            ? `নতুন আবেদন এসেছে! (${unread})`
            : `New application! (${unread} unread)`
        );
        void fetchGuardianApplicationsByPhoneKey(gKey)
          .then(setGuardianApplications)
          .catch(() => undefined);
      }
      prevUnreadCountRef.current = unread;
    });
    return () => unsub();
  }, [guardianSession, lang]);

  // Admin data loader
  const loadAdminData = async () => {
    if (!isAdmin) return;
    try {
      const [allTutors, allTuitions, allApps] = await Promise.all([
        fetchAllTutorsAdmin(),
        fetchAllTuitionsAdmin(),
        fetchAllApplicationsAdmin(),
      ]);
      setAdminTutors(allTutors);
      setAdminTuitions(allTuitions);
      setAdminApps(allApps);
    } catch (err) {
      console.error('Admin fetch error:', err);
    }
  };

  useEffect(() => {
    if (view === 'admin' && isAdmin) {
      void loadAdminData();
    }
  }, [view, isAdmin]);

  const cooldown = useMemo(() => {
    return computeCooldownState(
      tutorApplications.map((a) => ({
        id: a.id,
        status: a.status,
        createdAtMs: a.createdAtMs ?? 0,
        tuitionTitle: a.tuitionTitle,
      })),
      ownTutorProfile?.cooldownUntilMs ?? 0,
      nowMs
    );
  }, [tutorApplications, ownTutorProfile, nowMs]);

  const hasActiveContactTimer = useMemo(() => {
    const check = (apps: TuitionApplication[]) =>
      apps.some(
        (a) =>
          a.status === 'accepted' &&
          !a.contactConfirmed &&
          typeof a.contactWindowUntilMs === 'number' &&
          a.contactWindowUntilMs > nowMs
      );
    return check(tutorApplications) || check(guardianApplications);
  }, [tutorApplications, guardianApplications, nowMs]);

  useEffect(() => {
    if (!cooldown.locked && !hasActiveContactTimer) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown.locked, hasActiveContactTimer]);

  const appliedTuitionIds = useMemo(() => {
    return new Set(tutorApplications.map((a) => a.tuitionId));
  }, [tutorApplications]);

  const hasCompleteTutorProfile = Boolean(
    ownTutorProfile && ownTutorProfile.hasDocuments && ownTutorDoc?.studentIdImage && ownTutorDoc?.nidImage
  );

  const openAuthModal = (role: UserRole) => {
    setAuthError(null);
    setAuthRole(role);
    setAuthModalOpen(true);
  };

  const formatAuthError = (err: unknown): string => {
    const code = err instanceof Error ? err.message : '';
    const bn = lang === 'bn';
    if (code === 'PHONE_EXISTS') {
      return bn
        ? 'এই নম্বরে অ্যাকাউন্ট আছে। লগইন করুন।'
        : 'Account already exists. Please sign in.';
    }
    if (code === 'INVALID_CREDENTIALS') {
      return bn ? 'মোবাইল বা পিন সঠিক নয়।' : 'Invalid mobile number or PIN.';
    }
    if (code === 'INVALID_PHONE') {
      return bn ? 'সঠিক মোবাইল নম্বর দিন।' : 'Enter a valid BD mobile number.';
    }
    if (code === 'INVALID_PIN') {
      return bn ? '৪–৬ সংখ্যার পিন দিন।' : 'Enter a 4–6 digit PIN.';
    }
    return bn ? 'লগইন হয়নি। আবার চেষ্টা করুন।' : 'Authentication failed.';
  };

  const handleTutorLogin = async (phone: string, pin: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await loginTutorWithPhonePin(phone, pin);
      setGuardianSession(null);
      sessionStorage.removeItem('omega_guardian_session');
      setTutorSession(session);
      sessionStorage.setItem('omega_tutor_session', JSON.stringify(session));
      sessionStorage.setItem('omega_entered', 'true');
      setEnteredApp(true);
      setAuthModalOpen(false);
      setView('tuitions');
      showToast(lang === 'bn' ? `স্বাগতম, ${session.name}!` : `Welcome, ${session.name}!`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleTutorRegister = async (params: {
    phone: string;
    pin: string;
    name: string;
    year: string;
    batch: string;
    course: string;
    gender: Gender;
    photoUrl: string;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await registerTutorWithPhonePin(params);
      setGuardianSession(null);
      sessionStorage.removeItem('omega_guardian_session');
      setTutorSession(session);
      sessionStorage.setItem('omega_tutor_session', JSON.stringify(session));
      sessionStorage.setItem('omega_entered', 'true');
      setEnteredApp(true);
      setAuthModalOpen(false);
      setView('tutor');
      showToast(
        lang === 'bn'
          ? 'রেজিস্ট্রেশন সফল! আইডি ও এনআইডি আপলোড করুন।'
          : 'Registered! Upload Student ID & NID first.'
      );
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuardianLogin = async (phone: string, pin: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await loginGuardianWithPhonePin(phone, pin);
      setTutorSession(null);
      sessionStorage.removeItem('omega_tutor_session');
      setGuardianSession(session);
      sessionStorage.setItem('omega_guardian_session', JSON.stringify(session));
      sessionStorage.setItem('omega_entered', 'true');
      setEnteredApp(true);
      setAuthModalOpen(false);
      setView('guardian');
      showToast(lang === 'bn' ? `স্বাগতম, ${session.name}!` : `Welcome, ${session.name}!`);
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuardianRegister = async (params: {
    phone: string;
    pin: string;
    name: string;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await registerGuardianWithPhonePin(params);
      setTutorSession(null);
      sessionStorage.removeItem('omega_tutor_session');
      setGuardianSession(session);
      sessionStorage.setItem('omega_guardian_session', JSON.stringify(session));
      sessionStorage.setItem('omega_entered', 'true');
      setEnteredApp(true);
      setAuthModalOpen(false);
      setView('guardian');
      showToast(lang === 'bn' ? 'অ্যাকাউন্ট তৈরি হয়েছে!' : 'Account created!');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = () => {
    setTutorSession(null);
    setGuardianSession(null);
    sessionStorage.removeItem('omega_tutor_session');
    sessionStorage.removeItem('omega_guardian_session');
    sessionStorage.removeItem('omega_entered');
    setOwnTutorProfile(null);
    setOwnTutorDoc(null);
    setTutorApplications([]);
    setGuardianTuitions([]);
    setGuardianApplications([]);
    setGuardianNotifications([]);
    setEnteredApp(false);
    setView('tuitions');
    showToast(lang === 'bn' ? 'লগআউট হয়েছে।' : 'Signed out.');
  };

  const handleAdminGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(lang === 'bn' ? 'অ্যাডমিন লগইন সফল।' : 'Admin sign-in successful.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Admin sign-in failed.');
    }
  };

  const handleAdminSignOut = async () => {
    await signOut(auth);
  };

  const handleSaveTutorProfile = async (params: {
    name: string;
    phone: string;
    year: string;
    batch: string;
    course: string;
    subjects: string[];
    experience: string;
    preferredAreas: string[];
    expectedSalary: number;
    gender: Gender;
    bio: string;
    photoUrl: string;
    birthYear: number;
    studentIdImage: string;
    nidImage: string;
  }) => {
    if (!tutorSession) return;
    await saveTutorProfileAndDocs({
      uid: tutorSession.uid,
      ...params,
    });
    const [updatedProf, updatedDoc] = await Promise.all([
      fetchOwnTutorProfile(tutorSession.uid),
      fetchTutorDocument(tutorSession.uid),
    ]);
    setOwnTutorProfile(updatedProf);
    setOwnTutorDoc(updatedDoc);
  };

  const handlePostTuition = async (data: {
    title: string;
    studentClass: string;
    curriculum: string;
    subjects: string[];
    area: string;
    addressHint: string;
    daysPerWeek: number;
    duration: string;
    salary: number;
    genderPreference: GenderPreference;
    notes: string;
    guardianPhone: string;
    fullAddress: string;
  }) => {
    const { guardianPhoneKey: gKey } = await createTuitionPost(data);
    await loadPublicTuitions();

    if (guardianSession && guardianSession.phoneKey === gKey) {
      const [posts, apps] = await Promise.all([
        fetchGuardianTuitionsByPhoneKey(gKey),
        fetchGuardianApplicationsByPhoneKey(gKey),
      ]);
      setGuardianTuitions(posts);
      setGuardianApplications(apps);
    }

    if (isAdmin) {
      const allTuitions = await fetchAllTuitionsAdmin();
      setAdminTuitions(allTuitions);
    }
  };

  const handleDeleteTuition = async (tuitionId: string, gPhoneKey?: string) => {
    await deleteTuitionPost(tuitionId, gPhoneKey);
    setGuardianTuitions((prev) => prev.filter((x) => x.id !== tuitionId));
    setAdminTuitions((prev) => prev.filter((x) => x.id !== tuitionId));
    void loadPublicTuitions();
    showToast(lang === 'bn' ? 'টিউশন মুছে ফেলা হয়েছে।' : 'Tuition deleted.');
  };

  const handleDeleteTutor = async (tutorId: string) => {
    await deleteTutorAdmin(tutorId);
    setAdminTutors((prev) => prev.filter((x) => x.uid !== tutorId));
    showToast(lang === 'bn' ? 'টিউটর মুছে ফেলা হয়েছে।' : 'Tutor deleted.');
  };

  const handleSubmitApplication = async (tuition: TuitionPost, message: string) => {
    if (!tutorSession || !ownTutorProfile) return;
    const { cooldownUntilMs } = await submitTuitionApplication({
      tuition,
      tutor: ownTutorProfile,
      message,
    });
    const updatedApps = await fetchTutorApplications(tutorSession.uid);
    setTutorApplications(updatedApps);
    setOwnTutorProfile({ ...ownTutorProfile, cooldownUntilMs });
    setNowMs(Date.now());
    showToast(lang === 'bn' ? 'আবেদন পাঠানো হয়েছে।' : 'Application sent.');
  };

  const handleRespondApp = async (
    app: TuitionApplication,
    decision: 'accepted' | 'declined'
  ) => {
    const post = guardianTuitions.find((p) => p.id === app.tuitionId);
    await respondToApplication(
      app,
      decision,
      post ? { phone: post.guardianPhone, fullAddress: post.fullAddress } : undefined
    );
    if (guardianSession) {
      const [gApps, gPosts] = await Promise.all([
        fetchGuardianApplicationsByPhoneKey(guardianSession.phoneKey),
        fetchGuardianTuitionsByPhoneKey(guardianSession.phoneKey),
      ]);
      setGuardianApplications(gApps);
      setGuardianTuitions(gPosts);
    }
    void loadPublicTuitions();
    setNowMs(Date.now());
    showToast(
      decision === 'accepted'
        ? lang === 'bn'
          ? 'একসেপ্ট হয়েছে। উভয়ের নম্বর আনলক।'
          : 'Accepted. Full details & phones unlocked.'
        : lang === 'bn'
        ? 'ডিক্লাইন হয়েছে। টিউশনটি হাইড হয়েছে।'
        : 'Declined & hidden from that tutor.'
    );
  };

  const handleConfirmContact = async (app: TuitionApplication) => {
    await confirmApplicationContact(app);
    if (guardianSession) {
      const [gApps, gPosts] = await Promise.all([
        fetchGuardianApplicationsByPhoneKey(guardianSession.phoneKey),
        fetchGuardianTuitionsByPhoneKey(guardianSession.phoneKey),
      ]);
      setGuardianApplications(gApps);
      setGuardianTuitions(gPosts);
    }
    if (tutorSession) {
      const tApps = await fetchTutorApplications(tutorSession.uid);
      setTutorApplications(tApps);
    }
    void loadPublicTuitions();
    showToast(lang === 'bn' ? 'যোগাযোগ নিশ্চিত হয়েছে।' : 'Contact confirmed.');
  };

  const handleMarkNotificationsRead = async () => {
    if (!guardianSession) return;
    const unreadIds = guardianNotifications.filter((n) => !n.read).map((n) => n.id);
    await markGuardianNotificationsRead(guardianSession.phoneKey, unreadIds);
    setGuardianNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleSharePhone = async (app: TuitionApplication, phone: string) => {
    await shareTutorPhoneOnAcceptedApp(app, phone);
    if (tutorSession) {
      const updated = await fetchTutorApplications(tutorSession.uid);
      setTutorApplications(updated);
    }
    showToast(lang === 'bn' ? 'নম্বর শেয়ার হয়েছে।' : 'Phone shared.');
  };

  const handleVerifyTutor = async (tutorId: string, status: VerificationStatus) => {
    await updateTutorVerificationAdmin(tutorId, status);
    await loadAdminData();
    showToast(
      status === 'approved'
        ? lang === 'bn'
          ? 'টিউটর অনুমোদিত হয়েছে।'
          : 'Tutor approved.'
        : lang === 'bn'
        ? 'টিউটর বাতিল করা হয়েছে।'
        : 'Tutor rejected.'
    );
  };

  const handleTriggerAdmin = () => {
    sessionStorage.setItem('omega_entered', 'true');
    setEnteredApp(true);
    setView('admin');
    window.scrollTo(0, 0);
    showToast(lang === 'bn' ? 'অ্যাডমিন প্যানেল।' : 'Admin panel opened.');
  };

  // Enforce mandatory login for dashboards & strict role isolation
  const navigate = (next: AppView) => {
    if (next === 'home' && !tutorSession && !guardianSession) {
      setEnteredApp(false);
      window.scrollTo(0, 0);
      return;
    }
    if (next === 'guardian') {
      if (!guardianSession) {
        openAuthModal('guardian');
        return;
      }
      setView('guardian');
    } else if (next === 'tutor') {
      if (!tutorSession) {
        openAuthModal('tutor');
        return;
      }
      setView('tutor');
    } else if (tutorSession && next === 'home') {
      setView('tuitions');
    } else {
      setView(next);
    }
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      <Navbar
        view={enteredApp ? view : 'home'}
        onNavigate={navigate}
        lang={lang}
        onSetLang={setLang}
        theme={theme}
        onToggleTheme={() => setTheme((m) => (m === 'dark' ? 'light' : 'dark'))}
        tutorSession={tutorSession}
        guardianSession={guardianSession}
        onOpenAuth={openAuthModal}
        onSignOut={handleSignOut}
      />

      {!enteredApp && view !== 'admin' ? (
        <EntryGateway
          lang={lang}
          onChooseTutor={() => openAuthModal('tutor')}
          onChooseGuardian={() => openAuthModal('guardian')}
          onBrowseTuitions={() => {
            sessionStorage.setItem('omega_entered', 'true');
            setEnteredApp(true);
            setView('tuitions');
            window.scrollTo(0, 0);
          }}
          onTriggerAdmin={handleTriggerAdmin}
        />
      ) : (
        <>
          <main className="flex-1">
            {view === 'home' && !tutorSession && !guardianSession && (
              <HomeView
                lang={lang}
                tuitions={publicTuitions}
                onNavigate={navigate}
                onApplyTuition={() => openAuthModal('tutor')}
              />
            )}

            {view === 'tuitions' && (
              <TuitionBoard
                lang={lang}
                tuitions={publicTuitions}
                applications={tutorApplications}
                appliedTuitionIds={appliedTuitionIds}
                cooldown={cooldown}
                nowMs={nowMs}
                hasCompleteTutorProfile={hasCompleteTutorProfile}
                isSignedIn={Boolean(tutorSession)}
                onRequireAuth={() => openAuthModal('tutor')}
                onGoTutorProfile={() => navigate('tutor')}
                onSubmitApplication={handleSubmitApplication}
              />
            )}

            {view === 'guardian' && !tutorSession && (
              <GuardianDashboard
                lang={lang}
                guardianSession={guardianSession}
                myTuitions={guardianTuitions}
                applications={guardianApplications}
                notifications={guardianNotifications}
                nowMs={nowMs}
                onRequireAuth={() => openAuthModal('guardian')}
                onPostTuition={handlePostTuition}
                onDeleteTuition={handleDeleteTuition}
                onRespondApp={handleRespondApp}
                onConfirmContact={handleConfirmContact}
                onMarkNotificationsRead={handleMarkNotificationsRead}
              />
            )}

            {view === 'tutor' && (
              <TutorDashboard
                lang={lang}
                tutorSession={tutorSession}
                tutorProfile={ownTutorProfile}
                tutorDoc={ownTutorDoc}
                applications={tutorApplications}
                cooldown={cooldown}
                nowMs={nowMs}
                onRequireAuth={() => openAuthModal('tutor')}
                onSaveProfile={handleSaveTutorProfile}
                onSharePhone={handleSharePhone}
                onConfirmContact={handleConfirmContact}
              />
            )}

            {view === 'admin' && (
              <AdminPanel
                lang={lang}
                isAdmin={isAdmin}
                tutors={adminTutors}
                tuitions={adminTuitions}
                applications={adminApps}
                onAdminGoogleSignIn={async () => {
                  if (fbUser && !isAdmin) await handleAdminSignOut();
                  await handleAdminGoogleSignIn();
                }}
                onVerifyTutor={handleVerifyTutor}
                onDeleteTutor={handleDeleteTutor}
                onDeleteTuition={handleDeleteTuition}
                onPostTuition={handlePostTuition}
              />
            )}

            {view === 'deploy' && <VercelGuideView lang={lang} onNavigate={navigate} />}
          </main>

          <Footer lang={lang} onNavigate={navigate} onTriggerAdmin={handleTriggerAdmin} />
        </>
      )}

      <AuthModal
        open={authModalOpen}
        defaultRole={authRole}
        lang={lang}
        loading={authLoading}
        error={authError}
        onClose={() => setAuthModalOpen(false)}
        onTutorLogin={handleTutorLogin}
        onTutorRegister={handleTutorRegister}
        onGuardianLogin={handleGuardianLogin}
        onGuardianRegister={handleGuardianRegister}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 glass-panel-strong px-5 py-3 rounded-2xl text-sm font-medium text-[var(--text-primary)] max-w-[92vw] text-center"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
