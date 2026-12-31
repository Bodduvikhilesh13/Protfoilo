import { ExternalLink, FileText, Image as ImageIcon, Plus, Trash2, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { usePortfolio } from '../../context/PortfolioContext';
import { deleteAssetFile, uploadAssetFile } from '../../lib/api';
import { makeSafeId } from '../../lib/portfolioService';
import type { CertificateFileType, CertificationItem } from '../../types';

const EMPTY_FORM: Omit<CertificationItem, 'id' | 'order'> = {
  title: '',
  issuer: '',
  completionDate: '',
  category: 'Data Analytics',
  credentialId: '',
  verificationUrl: '',
  certificateUrl: '',
  fileType: 'none',
  fileName: '',
};

export function AdminCertificationsTab() {
  const { portfolio, saveCertificationItem, deleteCertificationItem, notify } = usePortfolio();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [batchUploading, setBatchUploading] = useState(false);

  const startNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const startEdit = (cert: CertificationItem) => {
    setEditingId(cert.id);
    setForm({
      title: cert.title,
      issuer: cert.issuer,
      completionDate: cert.completionDate,
      category: cert.category,
      credentialId: cert.credentialId || '',
      verificationUrl: cert.verificationUrl || '',
      certificateUrl: cert.certificateUrl || '',
      fileType: cert.fileType || 'none',
      fileName: cert.fileName || '',
    });
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadAssetFile(file);
      if (uploaded.fileType === 'video') {
        notify('Certificates must be a PDF or image file (JPG, PNG, WebP).', 'error');
        return;
      }
      const fileType = uploaded.fileType;
      setForm((prev) => ({
        ...prev,
        certificateUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileType,
      }));
      notify(`Uploaded ${uploaded.fileName}. Save to apply.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'File upload failed.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleBatchUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setBatchUploading(true);
    let created = 0;
    try {
      for (const file of files) {
        const uploaded = await uploadAssetFile(file);
        if (uploaded.fileType === 'video') {
          notify(`Skipped ${uploaded.fileName}: certificates must be PDF or image files.`, 'error');
          continue;
        }
        const cleanTitle = uploaded.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        await saveCertificationItem(
          {
            id: makeSafeId('cert'),
            title: cleanTitle || 'Uploaded Certificate',
            issuer: 'Issuer (Click Edit to update)',
            completionDate: new Date().toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            }),
            category: 'General',
            credentialId: '',
            verificationUrl: '',
            certificateUrl: uploaded.url,
            fileType: uploaded.fileType,
            fileName: uploaded.fileName,
            order: portfolio.certifications.length + created,
          },
          true
        );
        created += 1;
      }
      notify(`Added ${created} certificate${created === 1 ? '' : 's'} from uploaded files.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Batch upload stopped with an error.', 'error');
    } finally {
      setBatchUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.issuer.trim() || !form.completionDate.trim()) {
      notify('Title, issuing organization, and completion date are required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const isNew = !editingId;
      const existing = portfolio.certifications.find((c) => c.id === editingId);
      let fileType: CertificateFileType = form.fileType;
      if (form.certificateUrl && fileType === 'none') {
        fileType = form.certificateUrl.toLowerCase().endsWith('.pdf') ? 'pdf' : 'link';
      }
      await saveCertificationItem(
        {
          id: editingId || makeSafeId('cert'),
          title: form.title.trim(),
          issuer: form.issuer.trim(),
          completionDate: form.completionDate.trim(),
          category: form.category.trim() || 'General',
          credentialId: form.credentialId.trim(),
          verificationUrl: form.verificationUrl.trim(),
          certificateUrl: form.certificateUrl.trim(),
          fileType,
          fileName: form.fileName.trim(),
          order: existing ? existing.order : portfolio.certifications.length,
        },
        isNew
      );
      startNew();
    } catch {
      notify('Could not save certificate to Firestore.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cert: CertificationItem) => {
    try {
      await deleteCertificationItem(cert.id);
      if (cert.certificateUrl) await deleteAssetFile(cert.certificateUrl);
      if (editingId === cert.id) startNew();
    } catch {
      notify('Could not delete certificate.', 'error');
    }
  };

  const inputCls =
    'w-full px-3.5 py-2 text-sm rounded-lg border border-slate-900/12 dark:border-white/12 bg-white dark:bg-[#060709] text-[#0B0F19] dark:text-white focus:outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6]';

  return (
    <div className="space-y-8">
      {/* Batch multi-upload bar */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-semibold text-[#0B0F19] dark:text-white">
            Bulk Upload Certificates
          </h4>
          <p className="text-xs text-slate-600 dark:text-[#9BA3B4] mt-0.5">
            Select multiple PDF, JPG, PNG, or WEBP files to auto-generate certificate cards immediately.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#0B0F19] dark:bg-white text-white dark:text-[#060709] hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{batchUploading ? 'Uploading...' : 'Upload Multiple Files'}</span>
          <input
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            onChange={handleBatchUpload}
            disabled={batchUploading}
            className="sr-only"
          />
        </label>
      </div>

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 rounded-xl border border-slate-900/10 dark:border-white/10 bg-[#F6F7F9] dark:bg-[#0A0C12] space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h4 className="font-display text-base font-semibold text-[#0B0F19] dark:text-white">
            {editingId ? 'Edit Certificate' : 'Add New Certificate'}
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
              Certificate Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g., Data Analytics Essentials"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Issuing Organization *
            </label>
            <input
              type="text"
              required
              value={form.issuer}
              onChange={(e) => setForm((f) => ({ ...f, issuer: e.target.value }))}
              placeholder="e.g., Cisco Networking Academy"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Completion Date *
            </label>
            <input
              type="text"
              required
              value={form.completionDate}
              onChange={(e) => setForm((f) => ({ ...f, completionDate: e.target.value }))}
              placeholder="e.g., April 2026"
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
              placeholder="e.g., Data Analytics, Cloud, Programming"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Credential ID
            </label>
            <input
              type="text"
              value={form.credentialId}
              onChange={(e) => setForm((f) => ({ ...f, credentialId: e.target.value }))}
              placeholder="Optional credential ID"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-[#C5CCD9] mb-1.5">
              Verification URL
            </label>
            <input
              type="url"
              value={form.verificationUrl}
              onChange={(e) => setForm((f) => ({ ...f, verificationUrl: e.target.value }))}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        </div>

        {/* File upload OR external URL */}
        <div className="pt-2 border-t border-slate-900/8 dark:border-white/8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-medium text-slate-700 dark:text-[#C5CCD9]">
              Certificate File (PDF, JPG, PNG, WEBP — max 10 MB) or Direct URL
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/15 dark:border-white/15 bg-white dark:bg-[#11151E] text-[#0B0F19] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                disabled={uploading}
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
                fileType: e.target.value ? (e.target.value.toLowerCase().endsWith('.pdf') ? 'pdf' : f.fileType === 'none' ? 'link' : f.fileType) : 'none',
              }))
            }
            placeholder="Uploaded file URL will appear here, or paste https://..."
            className={inputCls}
          />
          {form.fileName && (
            <p className="text-xs text-slate-500 dark:text-[#7D879C] font-mono">
              Attached: {form.fileName} ({form.fileType})
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-lg bg-[#2563EB] dark:bg-[#3B82F6] text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Certificate'}</span>
        </button>
      </form>

      {/* Existing Certificates List */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-500 dark:text-[#727C91]">
          Saved Certificates ({portfolio.certifications.length})
        </h4>
        {portfolio.certifications.map((cert) => (
          <div
            key={cert.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0D1016]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-[#141923] flex items-center justify-center shrink-0 overflow-hidden">
                {cert.fileType === 'image' && cert.certificateUrl ? (
                  <img
                    src={cert.certificateUrl}
                    alt={cert.title}
                    className="w-full h-full object-cover"
                  />
                ) : cert.fileType === 'pdf' ? (
                  <FileText className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                ) : cert.fileType === 'link' ? (
                  <ExternalLink className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#0B0F19] dark:text-white truncate">
                  {cert.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-[#7D879C] truncate">
                  {cert.issuer} · {cert.completionDate} · {cert.category}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(cert)}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-900/12 dark:border-white/12 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cert)}
                aria-label={`Delete ${cert.title}`}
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
