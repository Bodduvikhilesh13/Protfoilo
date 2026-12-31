import { usePortfolio } from '../context/PortfolioContext';

export function Footer() {
  const { portfolio, openAdminModal } = usePortfolio();
  const year = new Date().getFullYear();

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="border-t border-slate-900/10 dark:border-white/10 bg-[#F3F4F6] dark:bg-[#030305] py-10">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-[#6D768A]">
        <div>
          <span className="text-[#090B10] dark:text-white font-medium">
            {portfolio.profile.fullName}
          </span>
          <span className="mx-2">·</span>
          <span>© {year}</span>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {['home', 'about', 'experience', 'projects', 'skills', 'certifications', 'resume'].map(
            (id) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                className="hover:text-[#090B10] dark:hover:text-white transition-colors cursor-pointer"
              >
                {id}
              </button>
            )
          )}
          <button
            type="button"
            onClick={() => openAdminModal('overview')}
            className="text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
          >
            Admin
          </button>
        </nav>
      </div>
    </footer>
  );
}
