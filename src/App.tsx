import { MotionConfig } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AdminDashboardModal } from './components/admin/AdminDashboardModal';
import { CertificationsSection } from './components/CertificationsSection';
import { ContactSection } from './components/ContactSection';
import { CursorSpotlight } from './components/CursorSpotlight';
import { CustomCursor } from './components/CustomCursor';
import { DocumentPreviewModal, type PreviewDoc } from './components/DocumentPreviewModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExperienceSection } from './components/ExperienceSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { IntroLoader } from './components/IntroLoader';
import { Navbar } from './components/Navbar';
import { ProjectsSection } from './components/ProjectsSection';
import { ResumeSection } from './components/ResumeSection';
import { SkillsSection } from './components/SkillsSection';
import { ToastStack } from './components/ToastStack';
import { PortfolioProvider } from './context/PortfolioContext';

function NotFoundView() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F3F4F6] dark:bg-[#030305] text-[#090B10] dark:text-[#F5F7FA] px-6">
      <div className="max-w-md w-full text-center space-y-5">
        <p className="font-mono text-sm text-[#2563EB] dark:text-[#60A5FA] tabular-nums">404</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
          Page not found
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#9AA3B5] leading-relaxed">
          The page you are looking for does not exist or has moved. Return to the main portfolio to explore projects, experience, and certifications.
        </p>
        <a
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-mono uppercase tracking-wider hover:opacity-90 transition-opacity"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </a>
      </div>
    </div>
  );
}

function PortfolioShell() {
  const [previewDoc, setPreviewDoc] = useState<PreviewDoc | null>(null);
  const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const trimmedBase = baseUrl.replace(/\/$/, '') || '/';
  const pathname = typeof window === 'undefined' ? '/' : window.location.pathname;
  const isRootPath =
    pathname === '/' ||
    pathname === '/index.html' ||
    pathname === baseUrl ||
    pathname === trimmedBase ||
    pathname === `${baseUrl}index.html`;

  if (!isRootPath) {
    return <NotFoundView />;
  }

  return (
    <div className="relative min-h-screen bg-[#F3F4F6] dark:bg-[#030305] text-[#090B10] dark:text-[#F5F7FA] transition-colors duration-200">
      {/* Continuous full-page architectural grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 tech-grid opacity-80"
      />
      {/* Continuous pointer-following optical studio lighting */}
      <CursorSpotlight />
      <CustomCursor />
      <IntroLoader />
      <Navbar />
      <main className="relative z-10">
        <HeroSection />
        <AboutSection />
        <ExperienceSection onPreviewDocument={setPreviewDoc} />
        <ProjectsSection />
        <SkillsSection />
        <CertificationsSection onPreviewDocument={setPreviewDoc} />
        <ResumeSection />
        <ContactSection />
      </main>
      <div className="relative z-10">
        <Footer />
      </div>

      <DocumentPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />
      <AdminDashboardModal />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <PortfolioProvider>
          <PortfolioShell />
        </PortfolioProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
