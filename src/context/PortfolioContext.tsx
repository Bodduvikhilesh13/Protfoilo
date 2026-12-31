import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, isVerifiedAdminEmail, testConnection } from '../lib/firebase';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import {
  addMediaAsset,
  fetchPortfolioData,
  removeCertification,
  removeExperience,
  removeMediaAsset,
  removeProject,
  removeSkill,
  reorderItems,
  saveProfile,
  seedDefaultsToFirestore,
  upsertCertification,
  upsertExperience,
  upsertProject,
  upsertSkill,
} from '../lib/portfolioService';
import type {
  CertificationItem,
  ExperienceItem,
  MediaAsset,
  PortfolioData,
  ProfileData,
  ProjectItem,
  SkillItem,
} from '../types';

export type ThemeMode = 'dark' | 'light';

export interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

interface PortfolioContextValue {
  portfolio: PortfolioData;
  loading: boolean;
  cloudSynced: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
  adminModalOpen: boolean;
  openAdminModal: (initialTab?: string) => void;
  closeAdminModal: () => void;
  adminInitialTab: string;
  refreshPortfolio: () => Promise<void>;
  updateProfileData: (next: ProfileData) => Promise<void>;
  saveExperienceItem: (item: ExperienceItem, isNew: boolean) => Promise<void>;
  deleteExperienceItem: (id: string) => Promise<void>;
  saveProjectItem: (item: ProjectItem, isNew: boolean) => Promise<void>;
  deleteProjectItem: (id: string) => Promise<void>;
  reorderProjectsList: (nextOrdered: ProjectItem[]) => Promise<void>;
  saveCertificationItem: (item: CertificationItem, isNew: boolean) => Promise<void>;
  deleteCertificationItem: (id: string) => Promise<void>;
  saveSkillItem: (item: SkillItem, isNew: boolean) => Promise<void>;
  deleteSkillItem: (id: string) => Promise<void>;
  createMediaItem: (item: MediaAsset) => Promise<void>;
  deleteMediaItem: (id: string) => Promise<void>;
  syncDefaultsToCloud: () => Promise<void>;
  notify: (text: string, kind?: ToastMessage['kind']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

const THEME_STORAGE_KEY = 'bv_portfolio_theme';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'light' ? 'light' : 'dark';
}

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [portfolio, setPortfolio] = useState<PortfolioData>(DEFAULT_PORTFOLIO);
  const [loading, setLoading] = useState(true);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState('overview');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isAdmin = useMemo(
    () => Boolean(user && isVerifiedAdminEmail(user.email, user.emailVerified)),
    [user]
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, kind: ToastMessage['kind'] = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Startup connection check + initial portfolio fetch
  const refreshPortfolio = useCallback(async () => {
    setLoading(true);
    try {
      await testConnection();
      const { data, seeded } = await fetchPortfolioData();
      setPortfolio(data);
      setCloudSynced(seeded);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortfolio();
  }, [refreshPortfolio]);

  const signInAdmin = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isVerifiedAdminEmail(result.user.email, result.user.emailVerified)) {
        await signOut(auth);
        notify('This Google account is not authorized for portfolio management.', 'error');
        return;
      }
      notify('Signed in as portfolio administrator.', 'success');
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        return;
      }
      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        notify(
          `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`,
          'error'
        );
        return;
      }
      if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
        notify('Popup was blocked by the browser. Allow popups for this site and try again.', 'error');
        return;
      }
      notify(`Could not complete Google sign-in${code ? ` (${code})` : ''}.`, 'error');
    }
  }, [notify]);

  const signOutAdmin = useCallback(async () => {
    await signOut(auth);
    notify('Signed out of admin session.', 'info');
  }, [notify]);

  const openAdminModal = useCallback((initialTab = 'overview') => {
    setAdminInitialTab(initialTab);
    setAdminModalOpen(true);
  }, []);

  const closeAdminModal = useCallback(() => {
    setAdminModalOpen(false);
  }, []);

  const updateProfileData = useCallback(
    async (next: ProfileData) => {
      await saveProfile(next);
      setPortfolio((prev) => ({ ...prev, profile: next }));
      setCloudSynced(true);
      notify('Profile settings saved.', 'success');
    },
    [notify]
  );

  const saveExperienceItem = useCallback(
    async (item: ExperienceItem, isNew: boolean) => {
      await upsertExperience(item, isNew);
      setPortfolio((prev) => {
        const list = isNew
          ? [...prev.experiences, item]
          : prev.experiences.map((e) => (e.id === item.id ? item : e));
        return { ...prev, experiences: list.sort((a, b) => a.order - b.order) };
      });
      notify(isNew ? 'Experience added.' : 'Experience updated.', 'success');
    },
    [notify]
  );

  const deleteExperienceItem = useCallback(
    async (id: string) => {
      await removeExperience(id);
      setPortfolio((prev) => ({
        ...prev,
        experiences: prev.experiences.filter((e) => e.id !== id),
      }));
      notify('Experience removed.', 'info');
    },
    [notify]
  );

  const saveProjectItem = useCallback(
    async (item: ProjectItem, isNew: boolean) => {
      await upsertProject(item, isNew);
      setPortfolio((prev) => {
        const list = isNew
          ? [...prev.projects, item]
          : prev.projects.map((p) => (p.id === item.id ? item : p));
        return { ...prev, projects: list.sort((a, b) => a.order - b.order) };
      });
      notify(isNew ? 'Project added.' : 'Project updated.', 'success');
    },
    [notify]
  );

  const deleteProjectItem = useCallback(
    async (id: string) => {
      await removeProject(id);
      setPortfolio((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
      }));
      notify('Project removed.', 'info');
    },
    [notify]
  );

  const reorderProjectsList = useCallback(
    async (nextOrdered: ProjectItem[]) => {
      const normalized = nextOrdered.map((p, i) => ({ ...p, order: i }));
      setPortfolio((prev) => ({ ...prev, projects: normalized }));
      await reorderItems(
        'projects',
        normalized.map((p) => p.id)
      );
      notify('Project order updated.', 'success');
    },
    [notify]
  );

  const saveCertificationItem = useCallback(
    async (item: CertificationItem, isNew: boolean) => {
      await upsertCertification(item, isNew);
      setPortfolio((prev) => {
        const list = isNew
          ? [...prev.certifications, item]
          : prev.certifications.map((c) => (c.id === item.id ? item : c));
        return { ...prev, certifications: list.sort((a, b) => a.order - b.order) };
      });
      notify(isNew ? 'Certificate added to gallery.' : 'Certificate updated.', 'success');
    },
    [notify]
  );

  const deleteCertificationItem = useCallback(
    async (id: string) => {
      await removeCertification(id);
      setPortfolio((prev) => ({
        ...prev,
        certifications: prev.certifications.filter((c) => c.id !== id),
      }));
      notify('Certificate removed.', 'info');
    },
    [notify]
  );

  const saveSkillItem = useCallback(
    async (item: SkillItem, isNew: boolean) => {
      await upsertSkill(item, isNew);
      setPortfolio((prev) => {
        const list = isNew
          ? [...prev.skills, item]
          : prev.skills.map((s) => (s.id === item.id ? item : s));
        return { ...prev, skills: list.sort((a, b) => a.order - b.order) };
      });
      notify(isNew ? 'Skill added.' : 'Skill updated.', 'success');
    },
    [notify]
  );

  const deleteSkillItem = useCallback(
    async (id: string) => {
      await removeSkill(id);
      setPortfolio((prev) => ({
        ...prev,
        skills: prev.skills.filter((s) => s.id !== id),
      }));
      notify('Skill removed.', 'info');
    },
    [notify]
  );

  const createMediaItem = useCallback(
    async (item: MediaAsset) => {
      await addMediaAsset(item);
      setPortfolio((prev) => ({ ...prev, media: [item, ...prev.media] }));
      notify('Photo added to media library.', 'success');
    },
    [notify]
  );

  const deleteMediaItem = useCallback(
    async (id: string) => {
      await removeMediaAsset(id);
      setPortfolio((prev) => ({ ...prev, media: prev.media.filter((m) => m.id !== id) }));
      notify('Photo removed from media library.', 'info');
    },
    [notify]
  );

  const syncDefaultsToCloud = useCallback(async () => {
    await seedDefaultsToFirestore();
    await refreshPortfolio();
    notify('Portfolio records synced to Firestore.', 'success');
  }, [refreshPortfolio, notify]);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      portfolio,
      loading,
      cloudSynced,
      theme,
      toggleTheme,
      user,
      authReady,
      isAdmin,
      signInAdmin,
      signOutAdmin,
      adminModalOpen,
      openAdminModal,
      closeAdminModal,
      adminInitialTab,
      refreshPortfolio,
      updateProfileData,
      saveExperienceItem,
      deleteExperienceItem,
      saveProjectItem,
      deleteProjectItem,
      reorderProjectsList,
      saveCertificationItem,
      deleteCertificationItem,
      saveSkillItem,
      deleteSkillItem,
      createMediaItem,
      deleteMediaItem,
      syncDefaultsToCloud,
      notify,
      toasts,
      dismissToast,
    }),
    [
      portfolio,
      loading,
      cloudSynced,
      theme,
      toggleTheme,
      user,
      authReady,
      isAdmin,
      signInAdmin,
      signOutAdmin,
      adminModalOpen,
      openAdminModal,
      closeAdminModal,
      adminInitialTab,
      refreshPortfolio,
      updateProfileData,
      saveExperienceItem,
      deleteExperienceItem,
      saveProjectItem,
      deleteProjectItem,
      reorderProjectsList,
      saveCertificationItem,
      deleteCertificationItem,
      saveSkillItem,
      deleteSkillItem,
      createMediaItem,
      deleteMediaItem,
      syncDefaultsToCloud,
      notify,
      toasts,
      dismissToast,
    ]
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
