import { auth } from './firebase';

export interface UploadResponse {
  url: string;
  storedFilename: string;
  fileName: string;
  fileType: 'pdf' | 'image' | 'video';
  mimeType: string;
  size: number;
}

export function isSafeHref(url?: string | null): boolean {
  if (!url || !url.trim()) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const APP_BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

export function resolveAssetUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('/src/assets/') || url.startsWith('/api/files/')) {
    return `${APP_BASE}${url.slice(1)}`;
  }
  return url;
}

export function toStoredAssetUrl(url?: string | null): string {
  if (!url) return '';
  if (APP_BASE !== '/' && url.startsWith(APP_BASE)) {
    const stripped = `/${url.slice(APP_BASE.length)}`;
    if (stripped.startsWith('/src/assets/') || stripped.startsWith('/api/files/')) {
      return stripped;
    }
  }
  return url;
}

export function getDownloadUrl(url: string, fileName?: string): string {
  if (!url) return '';
  const resolved = resolveAssetUrl(url);
  if (url.startsWith('/api/files/') || resolved.includes('/api/files/')) {
    const sep = resolved.includes('?') ? '&' : '?';
    const nameParam = fileName ? `&name=${encodeURIComponent(fileName)}` : '';
    return `${resolved}${sep}download=1${nameParam}`;
  }
  return resolved;
}

const DIRECT_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

async function normalizeImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  const isDirectType = DIRECT_IMAGE_TYPES.has(file.type.toLowerCase());
  const isUnderLimit = file.size <= 9.5 * 1024 * 1024;
  if (isDirectType && isUnderLimit) return file;

  // Attempt browser-side conversion/resizing to JPEG for large or non-standard images (e.g., BMP, TIFF, AVIF/HEIC where supported)
  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 2048;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
        const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
            resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.9
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function uploadAssetFile(file: File): Promise<UploadResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in as administrator before uploading files.');
  }

  const preparedFile = await normalizeImageIfNeeded(file);

  const sendUpload = async (forceRefresh: boolean) => {
    const token = await user.getIdToken(forceRefresh);
    const formData = new FormData();
    formData.append('file', preparedFile);
    return fetch('/api/uploads', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
  };

  let response = await sendUpload(false);
  if (response.status === 401) {
    response = await sendUpload(true);
  }

  const data = (await response.json().catch(() => ({}))) as Partial<UploadResponse> & { error?: string };
  if (!response.ok || !data.url) {
    if (response.status === 405 || (response.status === 404 && !data.error)) {
      throw new Error(
        'Direct file uploads require the Node.js server (available in AI Studio or Render/Railway). GitHub Pages is static-only and cannot accept new uploads—upload files in AI Studio and push/sync data/uploads to GitHub.'
      );
    }
    throw new Error(
      data.error ||
        `Upload failed (HTTP ${response.status}). Check file type (JPG, PNG, WebP, GIF, AVIF, PDF) and size (max 10 MB).`
    );
  }
  return data as UploadResponse;
}

export async function deleteAssetFile(url: string): Promise<void> {
  if (!url || !url.startsWith('/api/files/')) return;
  const filename = url.replace('/api/files/', '').split('?')[0];
  const user = auth.currentUser;
  if (!user || !filename) return;
  const token = await user.getIdToken();
  await fetch(`/api/uploads/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export interface ContactNotifyResult {
  ok: boolean;
  emailConfigured: boolean;
  delivered: boolean;
  error?: string;
}

export async function sendContactEmailNotification(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  companyWebsite?: string;
}): Promise<ContactNotifyResult> {
  try {
    const res = await fetch('/api/contact/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as ContactNotifyResult;
    if (!res.ok) {
      return {
        ok: false,
        emailConfigured: Boolean(data.emailConfigured),
        delivered: false,
        error: data.error || 'Email service returned an error.',
      };
    }
    return data;
  } catch {
    return { ok: false, emailConfigured: false, delivered: false, error: 'Unable to reach notification server.' };
  }
}
