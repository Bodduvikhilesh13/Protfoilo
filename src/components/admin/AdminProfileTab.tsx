import { Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import type { ProfileData } from '../../types';

export function AdminProfileTab() {
  const { portfolio, updateProfileData, notify } = usePortfolio();
  const [form, setForm] = useState<ProfileData>(portfolio.profile);
  const [aboutText, setAboutText] = useState(portfolio.profile.aboutParagraphs.join('\n\n'));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(portfolio.profile);
    setAboutText(portfolio.profile.aboutParagraphs.join('\n\n'));
  }, [portfolio.profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const paragraphs = aboutText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
      await updateProfileData({
        ...form,
        aboutParagraphs: paragraphs.length > 0 ? paragraphs : portfolio.profile.aboutParagraphs,
      });
    } catch {
      notify('Could not save profile settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-900/12 dark:border-white/12 bg-white dark:bg-[#060709] text-[#0B0F19] dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6]';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Full Name
          </label>
          <input
            type="text"
            required
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Availability Status
          </label>
          <input
            type="text"
            value={form.availabilityStatus}
            onChange={(e) => setForm((f) => ({ ...f, availabilityStatus: e.target.value }))}
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
          Headline
        </label>
        <input
          type="text"
          value={form.headline}
          onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
          className={inputCls}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
          Hero Introduction
        </label>
        <textarea
          rows={3}
          value={form.intro}
          onChange={(e) => setForm((f) => ({ ...f, intro: e.target.value }))}
          className={inputCls}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
          About Paragraphs (separate paragraphs with a blank line)
        </label>
        <textarea
          rows={6}
          value={aboutText}
          onChange={(e) => setAboutText(e.target.value)}
          className={inputCls}
        />
      </div>

      <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Email
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Phone
          </label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Location
          </label>
          <input
            type="text"
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            className={inputCls}
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Institution
          </label>
          <input
            type="text"
            value={form.educationSchool}
            onChange={(e) => setForm((f) => ({ ...f, educationSchool: e.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Degree
          </label>
          <input
            type="text"
            value={form.educationDegree}
            onChange={(e) => setForm((f) => ({ ...f, educationDegree: e.target.value }))}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Graduation
          </label>
          <input
            type="text"
            value={form.educationGraduation}
            onChange={(e) => setForm((f) => ({ ...f, educationGraduation: e.target.value }))}
            className={inputCls}
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-900/10 dark:border-white/10">
        <h4 className="font-display text-sm font-semibold text-[#0B0F19] dark:text-white mb-4">
          Social &amp; Profile Links
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              GitHub URL
            </label>
            <input
              type="url"
              value={form.githubUrl}
              onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
              placeholder="https://github.com/your-username"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              LinkedIn URL
            </label>
            <input
              type="url"
              value={form.linkedinUrl}
              onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))}
              placeholder="https://linkedin.com/in/your-handle"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              LeetCode URL
            </label>
            <input
              type="url"
              value={form.leetcodeUrl}
              onChange={(e) => setForm((f) => ({ ...f, leetcodeUrl: e.target.value }))}
              placeholder="https://leetcode.com/u/your-handle"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Website URL
            </label>
            <input
              type="url"
              value={form.websiteUrl}
              onChange={(e) => setForm((f) => ({ ...f, websiteUrl: e.target.value }))}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
      >
        <Save className="w-3.5 h-3.5" />
        <span>{saving ? 'Saving...' : 'Save Profile Settings'}</span>
      </button>
    </form>
  );
}
