import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { uploadAssetFile } from '../../lib/api';
import { makeSafeId } from '../../lib/portfolioService';
import type { ProjectItem } from '../../types';

const EMPTY_FORM = {
  title: '',
  shortSummary: '',
  description: '',
  category: 'Generative AI',
  technologies: '',
  achievement: '',
  coverImageUrl: '',
  architectureDiagramUrl: '',
  demoVideoUrl: '',
  screenshots: [] as string[],
  githubUrl: '',
  liveDemoUrl: '',
  featured: true,
};

export function AdminProjectsTab() {
  const { portfolio, saveProjectItem, deleteProjectItem, reorderProjectsList, notify } =
    usePortfolio();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      shortSummary: p.shortSummary,
      description: p.description,
      category: p.category,
      technologies: p.technologies.join(', '),
      achievement: p.achievement || '',
      coverImageUrl: p.coverImageUrl || '',
      architectureDiagramUrl: p.architectureDiagramUrl || '',
      demoVideoUrl: p.demoVideoUrl || '',
      screenshots: p.screenshots || [],
      githubUrl: p.githubUrl || '',
      liveDemoUrl: p.liveDemoUrl || '',
      featured: Boolean(p.featured),
    });
  };

  const handleUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    field: 'cover' | 'architecture' | 'video' | 'screenshots'
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingField(field);
    try {
      if (field === 'screenshots') {
        const added: string[] = [];
        for (const f of files) {
          const res = await uploadAssetFile(f);
          added.push(res.url);
        }
        setForm((prev) => ({
          ...prev,
          screenshots: [...prev.screenshots, ...added].slice(0, 10),
        }));
      } else {
        const res = await uploadAssetFile(files[0]);
        if (field === 'cover') setForm((prev) => ({ ...prev, coverImageUrl: res.url }));
        else if (field === 'video') setForm((prev) => ({ ...prev, demoVideoUrl: res.url }));
        else setForm((prev) => ({ ...prev, architectureDiagramUrl: res.url }));
      }
      notify('Media uploaded. Save project to apply.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.shortSummary.trim() || !form.description.trim()) {
      notify('Title, summary, and description are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const isNew = !editingId;
      const existing = portfolio.projects.find((p) => p.id === editingId);
      const techs = form.technologies
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      await saveProjectItem(
        {
          id: editingId || makeSafeId('proj'),
          title: form.title.trim(),
          shortSummary: form.shortSummary.trim(),
          description: form.description.trim(),
          category: form.category.trim() || 'Engineering',
          technologies: techs,
          achievement: form.achievement.trim(),
          coverImageUrl: form.coverImageUrl.trim(),
          screenshots: form.screenshots,
          architectureDiagramUrl: form.architectureDiagramUrl.trim(),
          demoVideoUrl: form.demoVideoUrl.trim(),
          githubUrl: form.githubUrl.trim(),
          liveDemoUrl: form.liveDemoUrl.trim(),
          featured: form.featured,
          order: existing ? existing.order : portfolio.projects.length,
        },
        isNew
      );
      startNew();
    } catch {
      notify('Could not save project.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const move = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= portfolio.projects.length) return;
    const copy = [...portfolio.projects];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await reorderProjectsList(copy);
  };

  const inputCls =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-900/12 dark:border-white/12 bg-white dark:bg-[#060709] text-[#0B0F19] dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6]';

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h4 className="font-display text-base font-semibold text-[#0B0F19] dark:text-white">
            {editingId ? 'Edit Project' : 'Add New Project'}
          </h4>
          {editingId && (
            <button
              type="button"
              onClick={startNew}
              className="text-xs text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Category
            </label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              placeholder="e.g., Generative AI, Data Analytics"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Short Summary *
          </label>
          <input
            type="text"
            required
            maxLength={320}
            value={form.shortSummary}
            onChange={(e) => setForm((f) => ({ ...f, shortSummary: e.target.value }))}
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Full Description *
          </label>
          <textarea
            rows={4}
            required
            maxLength={2400}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Technologies (comma-separated)
            </label>
            <input
              type="text"
              value={form.technologies}
              onChange={(e) => setForm((f) => ({ ...f, technologies: e.target.value }))}
              placeholder="Python, FastAPI, Gemini API"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Verified Achievement (optional)
            </label>
            <input
              type="text"
              value={form.achievement}
              onChange={(e) => setForm((f) => ({ ...f, achievement: e.target.value }))}
              placeholder="e.g., Reduced manual entry time by 70%."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              GitHub Repository URL
            </label>
            <input
              type="url"
              value={form.githubUrl}
              onChange={(e) => setForm((f) => ({ ...f, githubUrl: e.target.value }))}
              placeholder="https://github.com/..."
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Live Demo URL
            </label>
            <input
              type="url"
              value={form.liveDemoUrl}
              onChange={(e) => setForm((f) => ({ ...f, liveDemoUrl: e.target.value }))}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        </div>

        {/* Media uploads */}
        <div className="pt-3 border-t border-slate-900/8 dark:border-white/8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700 dark:text-[#C5CCD9]">Cover Image</p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingField === 'cover' ? 'Uploading...' : 'Upload Cover'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleUpload(e, 'cover')}
                className="sr-only"
              />
            </label>
            {form.coverImageUrl && (
              <p className="text-[11px] font-mono text-slate-500 truncate">{form.coverImageUrl}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700 dark:text-[#C5CCD9]">
              Architecture Diagram
            </p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingField === 'architecture' ? 'Uploading...' : 'Upload Diagram'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleUpload(e, 'architecture')}
                className="sr-only"
              />
            </label>
            {form.architectureDiagramUrl && (
              <p className="text-[11px] font-mono text-slate-500 truncate">
                {form.architectureDiagramUrl}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700 dark:text-[#C5CCD9]">
              Extra Screenshots ({form.screenshots.length})
            </p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>
                {uploadingField === 'screenshots' ? 'Uploading...' : 'Add Screenshots'}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleUpload(e, 'screenshots')}
                className="sr-only"
              />
            </label>
            {form.screenshots.length > 0 && (
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, screenshots: [] }))}
                className="block text-[11px] text-red-500 hover:underline cursor-pointer"
              >
                Clear screenshots
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-700 dark:text-[#C5CCD9]">
              Demo Video (MP4 / WebM)
            </p>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingField === 'video' ? 'Uploading...' : 'Upload Video'}</span>
              <input
                type="file"
                accept="video/mp4,video/webm"
                onChange={(e) => handleUpload(e, 'video')}
                className="sr-only"
              />
            </label>
            <p className="text-[11px] text-slate-500">Max 35 MB</p>
            {form.demoVideoUrl && (
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-slate-500 truncate">
                  {form.demoVideoUrl}
                </p>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, demoVideoUrl: '' }))}
                  className="block text-[11px] text-red-500 hover:underline cursor-pointer"
                >
                  Remove video
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || Boolean(uploadingField)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Project'}</span>
        </button>
      </form>

      {/* Existing Projects List with Reordering */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-500 dark:text-[#727C91]">
          Projects ({portfolio.projects.length}) — Use arrows to reorder
        </h4>
        {portfolio.projects.map((p, idx) => (
          <div
            key={p.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0D1016]"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0B0F19] dark:text-white truncate">
                {p.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#7D879C] truncate mt-0.5">
                {p.category} · {p.technologies.join(', ')}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => move(idx, -1)}
                disabled={idx === 0}
                aria-label="Move project up"
                className="p-2 rounded-lg border border-slate-900/10 dark:border-white/10 disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => move(idx, 1)}
                disabled={idx === portfolio.projects.length - 1}
                aria-label="Move project down"
                className="p-2 rounded-lg border border-slate-900/10 dark:border-white/10 disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => startEdit(p)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/12 dark:border-white/12 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteProjectItem(p.id)}
                aria-label={`Delete ${p.title}`}
                className="p-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
