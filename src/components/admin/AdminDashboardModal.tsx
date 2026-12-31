import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  CloudUpload,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { AdminCertificationsTab } from './AdminCertificationsTab';
import { AdminExperienceTab } from './AdminExperienceTab';
import { AdminProfileTab } from './AdminProfileTab';
import { AdminProjectsTab } from './AdminProjectsTab';
import {
  AdminInboxTab,
  AdminMediaTab,
  AdminResumeTab,
  AdminSkillsTab,
} from './AdminSkillsMediaResumeTabs';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'certifications', label: 'Certifications', icon: Award },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'experience', label: 'Experience', icon: Briefcase },
  { id: 'skills', label: 'Skills', icon: Wrench },
  { id: 'resume', label: 'Resume PDF', icon: FileText },
  { id: 'media', label: 'Photos & Media', icon: ImageIcon },
  { id: 'profile', label: 'Profile & Links', icon: User },
  { id: 'inbox', label: 'Inbox', icon: Mail },
];

export function AdminDashboardModal() {
  const {
    adminModalOpen,
    closeAdminModal,
    adminInitialTab,
    isAdmin,
    user,
    signInAdmin,
    signOutAdmin,
    portfolio,
    cloudSynced,
    syncDefaultsToCloud,
    notify,
  } = usePortfolio();
  const [activeTab, setActiveTab] = useState(adminInitialTab || 'overview');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (adminModalOpen) {
      setActiveTab(adminInitialTab || 'overview');
    }
  }, [adminModalOpen, adminInitialTab]);

  useEffect(() => {
    if (!adminModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAdminModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adminModalOpen, closeAdminModal]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await syncDefaultsToCloud();
    } catch {
      notify('Could not sync defaults to Firestore.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <AnimatePresence>
      {adminModalOpen && (
        <motion.div
          key="admin-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeAdminModal}
          className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-2 sm:p-6"
        >
          <motion.div
            key="admin-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Portfolio Content Management"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-6xl h-[92vh] rounded-2xl overflow-hidden bg-white dark:bg-[#0B0E14] border border-slate-900/15 dark:border-white/15 shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-semibold text-[#0B0F19] dark:text-white truncate">
                  Portfolio Admin Dashboard
                </h2>
                {isAdmin && user?.email && (
                  <p className="text-xs text-slate-500 dark:text-[#7D879C] truncate">
                    Signed in as {user.email}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={signOutAdmin}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/12 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeAdminModal}
                  aria-label="Close admin dashboard"
                  className="w-8 h-8 rounded-lg border border-slate-900/12 dark:border-white/12 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Auth Gate */}
            {!isAdmin ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-14 h-14 rounded-2xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#121620] flex items-center justify-center mb-5">
                  <Lock className="w-6 h-6 text-[#2563EB] dark:text-[#60A5FA]" />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#0B0F19] dark:text-white">
                  Administrator Sign-In
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 dark:text-[#9BA3B4] max-w-md leading-relaxed">
                  Sign in with your verified Google account to add or edit projects, upload certificate PDFs and images, replace your resume, manage photos, and view contact messages.
                </p>
                <button
                  type="button"
                  onClick={signInAdmin}
                  className="mt-7 inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-[#2563EB] dark:bg-[#3B82F6] text-white text-sm font-medium hover:opacity-92 transition-opacity cursor-pointer"
                >
                  <span>Continue with Google</span>
                </button>
                <p className="mt-5 text-xs text-slate-500 dark:text-[#727C91] max-w-sm">
                  Access is restricted to verified administrator accounts configured in Firestore security rules.
                </p>
              </div>
            ) : (
              <div className="flex-1 flex flex-col md:flex-row min-h-0">
                {/* Sidebar navigation */}
                <aside className="md:w-56 shrink-0 border-b md:border-b-0 md:border-r border-slate-900/10 dark:border-white/10 overflow-x-auto md:overflow-y-auto p-3 flex md:flex-col gap-1 bg-[#F6F7F9] dark:bg-[#080A0F]">
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#141923] text-[#0B0F19] dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-[#9BA3B4] hover:text-[#0B0F19] dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </aside>

                {/* Active panel */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#0B0F19] dark:text-white">
                          Content Overview
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-[#9BA3B4] mt-1">
                          Every change updates your live portfolio and persists in Firestore. Uploaded PDFs and images are stored on the server.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {[
                          { label: 'Projects', count: portfolio.projects.length, tab: 'projects' },
                          {
                            label: 'Internships',
                            count: portfolio.experiences.length,
                            tab: 'experience',
                          },
                          {
                            label: 'Certifications',
                            count: portfolio.certifications.length,
                            tab: 'certifications',
                          },
                          { label: 'Skills', count: portfolio.skills.length, tab: 'skills' },
                        ].map((card) => (
                          <button
                            key={card.tab}
                            type="button"
                            onClick={() => setActiveTab(card.tab)}
                            className="text-left p-4 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0D1016] hover:border-[#2563EB]/40 transition-colors cursor-pointer"
                          >
                            <p className="font-mono text-2xl font-medium text-[#0B0F19] dark:text-white tabular-nums">
                              {card.count}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-[#9BA3B4] mt-1">
                              {card.label}
                            </p>
                          </button>
                        ))}
                      </div>

                      <div className="p-5 rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h4 className="text-sm font-semibold text-[#0B0F19] dark:text-white">
                            {cloudSynced
                              ? 'Sync Remaining Default Records to Firestore'
                              : 'Initialize Firestore with Your Resume Data'}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-[#9BA3B4] mt-1">
                            {cloudSynced
                              ? 'Push any default internships, projects, certifications, or skills that have not been saved to Firestore yet. Your uploaded photo, resume, and links are safe.'
                              : 'Push your verified profile, 4 internships, 4 projects, 3 certifications, and skills to Firestore so you can edit and reorder everything online.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleSync}
                          disabled={syncing}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                        >
                          <CloudUpload className="w-4 h-4" />
                          <span>{syncing ? 'Syncing...' : 'Sync to Firestore'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTab === 'certifications' && <AdminCertificationsTab />}
                  {activeTab === 'projects' && <AdminProjectsTab />}
                  {activeTab === 'experience' && <AdminExperienceTab />}
                  {activeTab === 'skills' && <AdminSkillsTab />}
                  {activeTab === 'resume' && <AdminResumeTab />}
                  {activeTab === 'media' && <AdminMediaTab />}
                  {activeTab === 'profile' && <AdminProfileTab />}
                  {activeTab === 'inbox' && <AdminInboxTab />}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
