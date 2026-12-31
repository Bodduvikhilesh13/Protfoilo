import { FileText, Mail, Plus, Trash2, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { deleteAssetFile, uploadAssetFile } from '../../lib/api';
import {
  fetchContactMessages,
  makeSafeId,
  removeContactMessage,
  updateContactMessageStatus,
} from '../../lib/portfolioService';
import { PdfCanvasViewer } from '../PdfCanvasViewer';
import type { ContactMessage, MediaCategory, SkillCategory } from '../../types';

const inputCls =
  'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-900/12 dark:border-white/12 bg-white dark:bg-[#060709] text-[#0B0F19] dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6]';

/* ---------- Skills Tab ---------- */
export function AdminSkillsTab() {
  const { portfolio, saveSkillItem, deleteSkillItem, notify } = usePortfolio();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Languages');
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await saveSkillItem(
        {
          id: makeSafeId('skill'),
          name: name.trim(),
          category,
          iconKey: category === 'Cloud' ? 'cloud' : category === 'Frameworks' ? 'cpu' : category === 'Tools' ? 'terminal' : 'code',
          order: portfolio.skills.filter((s) => s.category === category).length,
        },
        true
      );
      setName('');
    } catch {
      notify('Could not add skill.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAdd}
        className="p-5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="flex-1 w-full">
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Skill Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., LangChain, PostgreSQL"
            className={inputCls}
          />
        </div>
        <div className="w-full sm:w-44">
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as SkillCategory)}
            className={inputCls}
          >
            <option value="Languages">Languages</option>
            <option value="Frameworks">Frameworks</option>
            <option value="Tools">Tools</option>
            <option value="Cloud">Cloud</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white h-[38px] whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(['Languages', 'Frameworks', 'Tools', 'Cloud'] as SkillCategory[]).map((cat) => (
          <div
            key={cat}
            className="p-4 rounded-xl border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0D1016] space-y-2.5"
          >
            <h4 className="text-xs font-semibold text-[#0B0F19] dark:text-white">{cat}</h4>
            <div className="space-y-1.5">
              {portfolio.skills
                .filter((s) => s.category === cat)
                .map((skill) => (
                  <div
                    key={skill.id}
                    className="flex items-center justify-between text-sm py-1 border-b border-slate-900/5 dark:border-white/5 last:border-b-0"
                  >
                    <span className="text-slate-800 dark:text-[#E5EAF3]">{skill.name}</span>
                    <button
                      type="button"
                      onClick={() => deleteSkillItem(skill.id)}
                      aria-label={`Remove ${skill.name}`}
                      className="text-red-500 hover:opacity-80 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Resume Tab ---------- */
export function AdminResumeTab() {
  const { portfolio, updateProfileData, notify } = usePortfolio();
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      notify('Please upload a PDF file for your resume.', 'error');
      return;
    }
    setUploading(true);
    try {
      const res = await uploadAssetFile(file);
      const oldUrl = portfolio.profile.resumeUrl;
      await updateProfileData({
        ...portfolio.profile,
        resumeUrl: res.url,
        resumeFileName: res.fileName,
        resumeUpdatedLabel: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      });
      if (oldUrl && oldUrl !== res.url) {
        await deleteAssetFile(oldUrl);
      }
      notify('Resume PDF replaced. Hero download button is now updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Resume upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleClear = async () => {
    const oldUrl = portfolio.profile.resumeUrl;
    await updateProfileData({
      ...portfolio.profile,
      resumeUrl: '',
      resumeFileName: '',
      resumeUpdatedLabel: '',
    });
    if (oldUrl) await deleteAssetFile(oldUrl);
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] space-y-4">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#11151E] border border-slate-900/10 dark:border-white/10 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" />
          </div>
          <div>
            <h4 className="font-display text-base font-semibold text-[#0B0F19] dark:text-white">
              {portfolio.profile.resumeUrl ? 'Current Resume PDF' : 'No Resume Uploaded'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-[#9BA3B4] mt-1">
              {portfolio.profile.resumeUrl
                ? `${portfolio.profile.resumeFileName} · Updated ${portfolio.profile.resumeUpdatedLabel}`
                : 'Upload your latest PDF resume (max 10 MB). It automatically powers the inline viewer and the Hero Download Resume button.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white hover:opacity-90 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>
              {uploading
                ? 'Uploading PDF...'
                : portfolio.profile.resumeUrl
                  ? 'Replace Resume PDF'
                  : 'Upload Resume PDF'}
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleUpload}
              disabled={uploading}
              className="sr-only"
            />
          </label>
          {portfolio.profile.resumeUrl && (
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2.5 text-xs font-medium rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
            >
              Remove Resume
            </button>
          )}
        </div>
      </div>

      {portfolio.profile.resumeUrl && (
        <div className="h-[520px] rounded-xl overflow-hidden border border-slate-900/10 dark:border-white/10">
          <PdfCanvasViewer
            url={portfolio.profile.resumeUrl}
            fileName={portfolio.profile.resumeFileName || 'Resume.pdf'}
            showToolbarActions
          />
        </div>
      )}
    </div>
  );
}

/* ---------- Media & Photo Management Tab ---------- */
export function AdminMediaTab() {
  const { portfolio, updateProfileData, createMediaItem, deleteMediaItem, notify } = usePortfolio();
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<MediaCategory>('personal');
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);

  useEffect(() => {
    setPreviewBroken(false);
  }, [portfolio.profile.profilePhotoUrl]);

  const handleProfilePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadingTarget('profile');
    try {
      const res = await uploadAssetFile(file);
      await updateProfileData({ ...portfolio.profile, profilePhotoUrl: res.url });
      notify('Profile photo updated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setUploadError(`Profile photo error: ${msg}`);
      notify(msg, 'error');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  const handleHeroBg = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadingTarget('hero');
    try {
      const res = await uploadAssetFile(file);
      await updateProfileData({ ...portfolio.profile, heroBackgroundUrl: res.url });
      notify('Hero background updated.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setUploadError(`Hero background error: ${msg}`);
      notify(msg, 'error');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadError(null);
    setUploadingTarget('gallery');
    try {
      for (const file of files) {
        const res = await uploadAssetFile(file);
        await createMediaItem({
          id: makeSafeId('media'),
          title: title.trim() || res.fileName.replace(/\.[^.]+$/, ''),
          caption: caption.trim(),
          category,
          url: res.url,
        });
      }
      setTitle('');
      setCaption('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gallery upload failed.';
      setUploadError(`Gallery upload error: ${msg}`);
      notify(msg, 'error');
    } finally {
      setUploadingTarget(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8">
      {uploadError && (
        <div
          role="alert"
          className="p-4 rounded-xl border border-red-500/35 bg-red-500/10 text-xs sm:text-sm text-red-700 dark:text-red-300"
        >
          {uploadError}
        </div>
      )}

      {/* Primary slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] space-y-3">
          <h4 className="text-sm font-semibold text-[#0B0F19] dark:text-white">Profile Picture</h4>
          <p className="text-[11px] text-slate-500 dark:text-[#7D879C]">
            Accepts JPG, PNG, WebP, GIF, or AVIF (auto-resized if large).
          </p>
          {portfolio.profile.profilePhotoUrl && !previewBroken && (
            <img
              src={portfolio.profile.profilePhotoUrl}
              alt="Profile preview"
              onError={() => setPreviewBroken(true)}
              className="w-24 h-28 rounded-xl object-cover object-top border border-slate-900/10 dark:border-white/10"
            />
          )}
          {portfolio.profile.profilePhotoUrl && previewBroken && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              Previous photo file could not be loaded. Please upload a fresh copy.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingTarget === 'profile' ? 'Uploading...' : 'Upload / Replace Photo'}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={Boolean(uploadingTarget)}
                onChange={handleProfilePhoto}
                className="sr-only"
              />
            </label>
            {portfolio.profile.profilePhotoUrl && (
              <button
                type="button"
                onClick={() => updateProfileData({ ...portfolio.profile, profilePhotoUrl: '' })}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] space-y-3">
          <h4 className="text-sm font-semibold text-[#0B0F19] dark:text-white">Hero Background</h4>
          {portfolio.profile.heroBackgroundUrl && (
            <img
              src={portfolio.profile.heroBackgroundUrl}
              alt="Hero background preview"
              className="w-full h-24 rounded-xl object-cover border border-slate-900/10 dark:border-white/10"
            />
          )}
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>
              {uploadingTarget === 'hero' ? 'Uploading...' : 'Replace Hero Background'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={Boolean(uploadingTarget)}
              onChange={handleHeroBg}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Add to personal / achievement / project gallery */}
      <div className="p-5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] space-y-4">
        <h4 className="text-sm font-semibold text-[#0B0F19] dark:text-white">
          Upload Personal, Project, or Achievement Photos
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Photo title (optional)"
            className={inputCls}
          />
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Short caption (optional)"
            className={inputCls}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as MediaCategory)}
            className={inputCls}
          >
            <option value="personal">Personal</option>
            <option value="achievement">Achievement</option>
            <option value="project">Project</option>
          </select>
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#0B0F19] dark:bg-white text-white dark:text-[#060709] cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploadingTarget === 'gallery' ? 'Uploading...' : 'Select Photos to Upload'}</span>
          <input
            type="file"
            multiple
            accept="image/*"
            disabled={Boolean(uploadingTarget)}
            onChange={handleGalleryUpload}
            className="sr-only"
          />
        </label>
      </div>

      {/* Existing gallery */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {portfolio.media.map((asset) => (
          <div
            key={asset.id}
            className="rounded-xl overflow-hidden border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0D1016]"
          >
            <img
              src={asset.url}
              alt={asset.title}
              className="w-full h-32 object-cover"
            />
            <div className="p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium truncate text-[#0B0F19] dark:text-white">
                  {asset.title}
                </p>
                <p className="text-[11px] text-slate-500 capitalize">{asset.category}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await deleteMediaItem(asset.id);
                  await deleteAssetFile(asset.url);
                }}
                aria-label={`Delete ${asset.title}`}
                className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Contact Inbox Tab ---------- */
export function AdminInboxTab() {
  const { notify } = usePortfolio();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const rows = await fetchContactMessages();
      setMessages(rows);
    } catch {
      notify('Unable to load inbox messages.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading) {
    return <p className="text-sm text-slate-500 py-8">Loading contact submissions...</p>;
  }

  if (messages.length === 0) {
    return (
      <div className="py-12 text-center border border-slate-900/10 dark:border-white/10 rounded-xl">
        <Mail className="w-6 h-6 text-slate-400 mx-auto mb-2" />
        <p className="text-sm text-slate-600 dark:text-[#9BA3B4]">No inquiries yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className="p-5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0D1016] space-y-2.5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#0B0F19] dark:text-white">
                {msg.subject}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#7D879C] mt-0.5">
                {msg.name} · {msg.email} · Status: {msg.status}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {msg.status === 'new' && (
                <button
                  type="button"
                  onClick={async () => {
                    await updateContactMessageStatus(msg.id, 'read');
                    setMessages((prev) =>
                      prev.map((m) => (m.id === msg.id ? { ...m, status: 'read' } : m))
                    );
                  }}
                  className="px-2.5 py-1 text-xs rounded-lg border border-slate-900/12 dark:border-white/12 cursor-pointer"
                >
                  Mark Read
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await removeContactMessage(msg.id);
                  setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                }}
                aria-label="Delete message"
                className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <p className="text-sm text-slate-700 dark:text-[#B5BCCD] leading-relaxed whitespace-pre-wrap">
            {msg.message}
          </p>
        </div>
      ))}
    </div>
  );
}
