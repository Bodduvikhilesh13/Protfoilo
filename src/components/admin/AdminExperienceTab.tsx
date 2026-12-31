import { Plus, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { uploadAssetFile } from '../../lib/api';
import { makeSafeId } from '../../lib/portfolioService';
import type { CertificateFileType, ExperienceItem } from '../../types';

const EMPTY_FORM = {
  company: '',
  role: '',
  collaboration: '',
  startDate: '',
  endDate: '',
  location: 'Virtual Internship',
  highlights: '',
  technologies: '',
  certificateUrl: '',
  certificateFileType: 'none' as CertificateFileType,
};

export function AdminExperienceTab() {
  const { portfolio, saveExperienceItem, deleteExperienceItem, notify } = usePortfolio();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const startNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (e: ExperienceItem) => {
    setEditingId(e.id);
    setForm({
      company: e.company,
      role: e.role,
      collaboration: e.collaboration || '',
      startDate: e.startDate,
      endDate: e.endDate,
      location: e.location || 'Virtual Internship',
      highlights: e.highlights.join('\n'),
      technologies: e.technologies.join(', '),
      certificateUrl: e.certificateUrl || '',
      certificateFileType: e.certificateFileType || 'none',
    });
  };

  const handleCertUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAssetFile(file);
      if (res.fileType === 'video') {
        notify('Certificates must be a PDF or image file (JPG, PNG, WebP).', 'error');
        return;
      }
      const certificateFileType = res.fileType;
      setForm((prev) => ({
        ...prev,
        certificateUrl: res.url,
        certificateFileType,
      }));
      notify(`Uploaded ${res.fileName}. Save experience to apply.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim() || !form.startDate.trim() || !form.endDate.trim()) {
      notify('Company, role, start date, and end date are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const isNew = !editingId;
      const existing = portfolio.experiences.find((x) => x.id === editingId);
      await saveExperienceItem(
        {
          id: editingId || makeSafeId('exp'),
          company: form.company.trim(),
          role: form.role.trim(),
          collaboration: form.collaboration.trim(),
          startDate: form.startDate.trim(),
          endDate: form.endDate.trim(),
          location: form.location.trim(),
          highlights: form.highlights
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          technologies: form.technologies
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          certificateUrl: form.certificateUrl.trim(),
          certificateFileType: form.certificateUrl.trim()
            ? form.certificateFileType === 'none'
              ? 'link'
              : form.certificateFileType
            : 'none',
          order: existing ? existing.order : portfolio.experiences.length,
        },
        isNew
      );
      startNew();
    } catch {
      notify('Could not save experience.', 'error');
    } finally {
      setSaving(false);
    }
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
            {editingId ? 'Edit Experience' : 'Add Experience'}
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
              Role *
            </label>
            <input
              type="text"
              required
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Organization / Company *
            </label>
            <input
              type="text"
              required
              value={form.company}
              onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Collaboration note (optional)
            </label>
            <input
              type="text"
              value={form.collaboration}
              onChange={(e) => setForm((f) => ({ ...f, collaboration: e.target.value }))}
              placeholder="e.g., in collaboration with Google Cloud"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Location / Mode
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Start Date *
            </label>
            <input
              type="text"
              required
              value={form.startDate}
              onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              placeholder="e.g., June 2026"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              End Date *
            </label>
            <input
              type="text"
              required
              value={form.endDate}
              onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
              placeholder="e.g., August 2026"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Description / Highlights (one bullet per line)
          </label>
          <textarea
            rows={4}
            value={form.highlights}
            onChange={(e) => setForm((f) => ({ ...f, highlights: e.target.value }))}
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
            Technologies (comma-separated)
          </label>
          <input
            type="text"
            value={form.technologies}
            onChange={(e) => setForm((f) => ({ ...f, technologies: e.target.value }))}
            className={inputCls}
          />
        </div>

        <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-slate-700 dark:text-[#C5CCD9]">
              Internship Certificate (PDF, Image, or URL)
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Certificate'}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={handleCertUpload}
                className="sr-only"
              />
            </label>
          </div>
          <input
            type="text"
            value={form.certificateUrl}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                certificateUrl: e.target.value,
                certificateFileType: e.target.value ? (e.target.value.toLowerCase().endsWith('.pdf') ? 'pdf' : f.certificateFileType === 'none' ? 'link' : f.certificateFileType) : 'none',
              }))
            }
            placeholder="https://... or uploaded file URL"
            className={inputCls}
          />
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Experience'}</span>
        </button>
      </form>

      <div className="space-y-3">
        {portfolio.experiences.map((exp) => (
          <div
            key={exp.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0D1016]"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#0B0F19] dark:text-white truncate">
                {exp.role}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#7D879C] truncate mt-0.5">
                {exp.company} · {exp.startDate} – {exp.endDate}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(exp)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/12 dark:border-white/12 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => deleteExperienceItem(exp.id)}
                aria-label={`Delete ${exp.role}`}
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
