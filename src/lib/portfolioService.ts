import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { resolveAssetUrl, toStoredAssetUrl } from './api';
import { DEFAULT_PORTFOLIO } from '../data/defaultPortfolio';
import type {
  CertificationItem,
  ContactMessage,
  ExperienceItem,
  MediaAsset,
  MessageStatus,
  PortfolioData,
  ProfileData,
  ProjectItem,
  SkillItem,
} from '../types';

export function makeSafeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${random}`.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 100);
}

function clampStr(value: string | undefined, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function clampUrl(value: string | undefined, max = 500): string {
  const trimmed = toStoredAssetUrl(String(value ?? '').trim()).slice(0, max);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

function clampStringList(values: string[] | undefined, maxItems: number, maxLen = 280): string[] {
  if (!Array.isArray(values)) return [];
  return values
    .map((v) => String(v ?? '').trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

const DELETED_DEFAULTS_KEY = 'bv_deleted_default_ids';

function getDeletedDefaultIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(DELETED_DEFAULTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function markDefaultDeleted(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const set = getDeletedDefaultIds();
    set.add(id);
    window.localStorage.setItem(DELETED_DEFAULTS_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage errors
  }
}

function mergeWithDefaults<T extends { id: string; order: number }>(
  remote: T[],
  defaults: T[]
): T[] {
  const deletedIds = getDeletedDefaultIds();
  const byId = new Map<string, T>();
  for (const item of defaults) {
    if (!deletedIds.has(item.id)) {
      byId.set(item.id, item);
    }
  }
  for (const item of remote) {
    byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function fetchPortfolioData(): Promise<{ data: PortfolioData; seeded: boolean }> {
  let profile: ProfileData = { ...DEFAULT_PORTFOLIO.profile };
  let experiences: ExperienceItem[] = [...DEFAULT_PORTFOLIO.experiences];
  let projects: ProjectItem[] = [...DEFAULT_PORTFOLIO.projects];
  let certifications: CertificationItem[] = [...DEFAULT_PORTFOLIO.certifications];
  let skills: SkillItem[] = [...DEFAULT_PORTFOLIO.skills];
  let media: MediaAsset[] = [];
  let hasRemoteProfile = false;

  try {
    const profileSnap = await getDoc(doc(db, 'profile', 'main'));
    if (profileSnap.exists()) {
      hasRemoteProfile = true;
      const d = profileSnap.data() as Partial<ProfileData>;
      profile = {
        ...DEFAULT_PORTFOLIO.profile,
        ...d,
        aboutParagraphs: Array.isArray(d.aboutParagraphs)
          ? d.aboutParagraphs
          : DEFAULT_PORTFOLIO.profile.aboutParagraphs,
      };
    }
  } catch (err) {
    console.warn('Could not load remote profile, using verified local defaults.', err);
  }

  try {
    const expSnap = await getDocs(
      query(collection(db, 'experiences'), orderBy('order', 'asc'), limit(50))
    );
    if (!expSnap.empty) {
      const remoteExp = expSnap.docs.map((snap) => ({
        ...(snap.data() as Omit<ExperienceItem, 'id'>),
        id: snap.id,
      }));
      experiences = mergeWithDefaults(remoteExp, DEFAULT_PORTFOLIO.experiences);
    }
  } catch (err) {
    console.warn('Could not load remote experiences.', err);
  }

  try {
    const projSnap = await getDocs(
      query(collection(db, 'projects'), orderBy('order', 'asc'), limit(50))
    );
    if (!projSnap.empty) {
      const remoteProj = projSnap.docs.map((snap) => ({
        ...(snap.data() as Omit<ProjectItem, 'id'>),
        id: snap.id,
      }));
      projects = mergeWithDefaults(remoteProj, DEFAULT_PORTFOLIO.projects);
    }
  } catch (err) {
    console.warn('Could not load remote projects.', err);
  }

  try {
    const certSnap = await getDocs(
      query(collection(db, 'certifications'), orderBy('order', 'asc'), limit(100))
    );
    if (!certSnap.empty) {
      const remoteCerts = certSnap.docs.map((snap) => ({
        ...(snap.data() as Omit<CertificationItem, 'id'>),
        id: snap.id,
      }));
      certifications = mergeWithDefaults(remoteCerts, DEFAULT_PORTFOLIO.certifications);
    }
  } catch (err) {
    console.warn('Could not load remote certifications.', err);
  }

  try {
    const skillSnap = await getDocs(
      query(collection(db, 'skills'), orderBy('order', 'asc'), limit(100))
    );
    if (!skillSnap.empty) {
      const remoteSkills = skillSnap.docs.map((snap) => ({
        ...(snap.data() as Omit<SkillItem, 'id'>),
        id: snap.id,
      }));
      skills = mergeWithDefaults(remoteSkills, DEFAULT_PORTFOLIO.skills);
    }
  } catch (err) {
    console.warn('Could not load remote skills.', err);
  }

  try {
    const mediaSnap = await getDocs(
      query(collection(db, 'media'), orderBy('createdAt', 'desc'), limit(60))
    );
    if (!mediaSnap.empty) {
      media = mediaSnap.docs.map((snap) => ({
        ...(snap.data() as Omit<MediaAsset, 'id'>),
        id: snap.id,
      }));
    }
  } catch (err) {
    console.warn('Could not load remote media.', err);
  }

  const resolvedProfile: ProfileData = {
    ...profile,
    profilePhotoUrl: resolveAssetUrl(profile.profilePhotoUrl),
    heroBackgroundUrl: resolveAssetUrl(profile.heroBackgroundUrl),
    resumeUrl: resolveAssetUrl(profile.resumeUrl),
  };

  const resolvedExperiences = experiences.map((exp) => ({
    ...exp,
    certificateUrl: resolveAssetUrl(exp.certificateUrl),
  }));

  const resolvedProjects = projects.map((proj) => ({
    ...proj,
    coverImageUrl: resolveAssetUrl(proj.coverImageUrl),
    architectureDiagramUrl: resolveAssetUrl(proj.architectureDiagramUrl),
    demoVideoUrl: resolveAssetUrl(proj.demoVideoUrl),
    screenshots: Array.isArray(proj.screenshots)
      ? proj.screenshots.map((s) => resolveAssetUrl(s))
      : [],
  }));

  const resolvedCertifications = certifications.map((cert) => ({
    ...cert,
    certificateUrl: resolveAssetUrl(cert.certificateUrl),
  }));

  const resolvedMedia = media.map((asset) => ({
    ...asset,
    url: resolveAssetUrl(asset.url),
  }));

  return {
    data: {
      profile: resolvedProfile,
      experiences: resolvedExperiences,
      projects: resolvedProjects,
      certifications: resolvedCertifications,
      skills,
      media: resolvedMedia,
    },
    seeded: hasRemoteProfile,
  };
}

function buildProfilePayload(profile: ProfileData) {
  return {
    fullName: clampStr(profile.fullName, 100) || DEFAULT_PORTFOLIO.profile.fullName,
    headline: clampStr(profile.headline, 200) || DEFAULT_PORTFOLIO.profile.headline,
    intro: clampStr(profile.intro, 600) || DEFAULT_PORTFOLIO.profile.intro,
    aboutParagraphs: clampStringList(profile.aboutParagraphs, 8, 900),
    location: clampStr(profile.location, 120),
    email: clampStr(profile.email, 160),
    phone: clampStr(profile.phone, 40),
    educationSchool: clampStr(profile.educationSchool, 180),
    educationDegree: clampStr(profile.educationDegree, 180),
    educationGraduation: clampStr(profile.educationGraduation, 80),
    availabilityStatus: clampStr(profile.availabilityStatus, 120),
    availabilityOpen: Boolean(profile.availabilityOpen),
    linkedinUrl: clampUrl(profile.linkedinUrl, 500),
    githubUrl: clampUrl(profile.githubUrl, 500),
    leetcodeUrl: clampUrl(profile.leetcodeUrl, 500),
    websiteUrl: clampUrl(profile.websiteUrl, 500),
    profilePhotoUrl: clampUrl(profile.profilePhotoUrl, 600),
    heroBackgroundUrl: clampUrl(profile.heroBackgroundUrl, 600),
    resumeUrl: clampUrl(profile.resumeUrl, 600),
    resumeFileName: clampStr(profile.resumeFileName, 200),
    resumeUpdatedLabel: clampStr(profile.resumeUpdatedLabel, 80),
    updatedAt: serverTimestamp(),
  };
}

export async function saveProfile(profile: ProfileData): Promise<void> {
  try {
    await setDoc(doc(db, 'profile', 'main'), buildProfilePayload(profile));
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'profile/main');
  }
}

async function upsertWithTimestamp(
  collectionName: 'experiences' | 'projects' | 'certifications' | 'skills',
  id: string,
  base: Record<string, unknown>,
  isNew: boolean
): Promise<void> {
  const ref = doc(db, collectionName, id);
  if (isNew) {
    await setDoc(ref, { ...base, createdAt: serverTimestamp() });
    return;
  }
  const existing = await getDoc(ref);
  if (existing.exists()) {
    await updateDoc(ref, base);
  } else {
    await setDoc(ref, { ...base, createdAt: serverTimestamp() });
  }
}

export async function upsertExperience(item: ExperienceItem, isNew: boolean): Promise<void> {
  const path = `experiences/${item.id}`;
  try {
    const base = {
      company: clampStr(item.company, 160),
      role: clampStr(item.role, 160),
      collaboration: clampStr(item.collaboration, 160),
      startDate: clampStr(item.startDate, 60),
      endDate: clampStr(item.endDate, 60),
      location: clampStr(item.location, 120),
      highlights: clampStringList(item.highlights, 12, 400),
      technologies: clampStringList(item.technologies, 20, 60),
      certificateUrl: clampUrl(item.certificateUrl, 600),
      certificateFileType: item.certificateFileType || 'none',
      order: Math.max(0, Math.min(1000, Number(item.order) || 0)),
      updatedAt: serverTimestamp(),
    };
    await upsertWithTimestamp('experiences', item.id, base, isNew);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeExperience(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'experiences', id));
    markDefaultDeleted(id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `experiences/${id}`);
  }
}

export async function upsertProject(item: ProjectItem, isNew: boolean): Promise<void> {
  const path = `projects/${item.id}`;
  try {
    const base = {
      title: clampStr(item.title, 160),
      shortSummary: clampStr(item.shortSummary, 320),
      description: clampStr(item.description, 2400),
      category: clampStr(item.category, 80) || 'Engineering',
      technologies: clampStringList(item.technologies, 20, 60),
      achievement: clampStr(item.achievement, 280),
      coverImageUrl: clampUrl(item.coverImageUrl, 600),
      screenshots: clampStringList(item.screenshots, 12, 600).filter(
        (u) => u.startsWith('/') || u.startsWith('https://') || u.startsWith('http://')
      ),
      architectureDiagramUrl: clampUrl(item.architectureDiagramUrl, 600),
      demoVideoUrl: clampUrl(item.demoVideoUrl, 600),
      githubUrl: clampUrl(item.githubUrl, 500),
      liveDemoUrl: clampUrl(item.liveDemoUrl, 500),
      featured: Boolean(item.featured),
      order: Math.max(0, Math.min(1000, Number(item.order) || 0)),
      updatedAt: serverTimestamp(),
    };
    await upsertWithTimestamp('projects', item.id, base, isNew);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeProject(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', id));
    markDefaultDeleted(id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
  }
}

export async function upsertCertification(item: CertificationItem, isNew: boolean): Promise<void> {
  const path = `certifications/${item.id}`;
  try {
    const base = {
      title: clampStr(item.title, 180),
      issuer: clampStr(item.issuer, 160),
      completionDate: clampStr(item.completionDate, 60),
      category: clampStr(item.category, 80) || 'General',
      credentialId: clampStr(item.credentialId, 120),
      verificationUrl: clampUrl(item.verificationUrl, 600),
      certificateUrl: clampUrl(item.certificateUrl, 600),
      fileType: item.fileType || 'none',
      fileName: clampStr(item.fileName, 200),
      order: Math.max(0, Math.min(1000, Number(item.order) || 0)),
      updatedAt: serverTimestamp(),
    };
    await upsertWithTimestamp('certifications', item.id, base, isNew);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeCertification(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'certifications', id));
    markDefaultDeleted(id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `certifications/${id}`);
  }
}

export async function upsertSkill(item: SkillItem, isNew: boolean): Promise<void> {
  const path = `skills/${item.id}`;
  try {
    const base = {
      name: clampStr(item.name, 80),
      category: item.category,
      iconKey: clampStr(item.iconKey, 40) || 'code',
      order: Math.max(0, Math.min(1000, Number(item.order) || 0)),
    };
    await upsertWithTimestamp('skills', item.id, base, isNew);
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function removeSkill(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'skills', id));
    markDefaultDeleted(id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `skills/${id}`);
  }
}

export async function addMediaAsset(asset: MediaAsset): Promise<void> {
  try {
    await setDoc(doc(db, 'media', asset.id), {
      title: clampStr(asset.title, 140),
      caption: clampStr(asset.caption, 360),
      category: asset.category,
      url: clampUrl(asset.url, 600),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `media/${asset.id}`);
  }
}

export async function removeMediaAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `media/${id}`);
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  emailDelivered: boolean;
}): Promise<string> {
  const id = makeSafeId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      name: clampStr(payload.name, 120),
      email: clampStr(payload.email, 160),
      subject: clampStr(payload.subject, 200),
      message: clampStr(payload.message, 3000),
      emailDelivered: Boolean(payload.emailDelivered),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<ContactMessage, 'id'>),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'contactMessages');
  }
}

export async function updateContactMessageStatus(id: string, status: MessageStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${id}`);
  }
}

export async function removeContactMessage(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contactMessages', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `contactMessages/${id}`);
  }
}

export async function reorderItems(
  collectionName: 'projects' | 'experiences' | 'certifications',
  orderedIds: string[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    let writes = 0;
    for (let index = 0; index < orderedIds.length; index += 1) {
      const id = orderedIds[index];
      const ref = doc(db, collectionName, id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        batch.update(ref, {
          order: index,
          updatedAt: serverTimestamp(),
        });
        writes += 1;
      }
    }
    if (writes > 0) {
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, collectionName);
  }
}

// Explicit admin action to initialize missing verified resume defaults without overwriting existing edits/uploads
export async function seedDefaultsToFirestore(): Promise<void> {
  try {
    const profileSnap = await getDoc(doc(db, 'profile', 'main'));
    if (!profileSnap.exists()) {
      await saveProfile(DEFAULT_PORTFOLIO.profile);
    }

    for (const exp of DEFAULT_PORTFOLIO.experiences) {
      const snap = await getDoc(doc(db, 'experiences', exp.id));
      if (!snap.exists()) {
        await upsertExperience(exp, true);
      }
    }
    for (const proj of DEFAULT_PORTFOLIO.projects) {
      const snap = await getDoc(doc(db, 'projects', proj.id));
      if (!snap.exists()) {
        await upsertProject(proj, true);
      }
    }
    for (const cert of DEFAULT_PORTFOLIO.certifications) {
      const snap = await getDoc(doc(db, 'certifications', cert.id));
      if (!snap.exists()) {
        await upsertCertification(cert, true);
      }
    }
    for (const skill of DEFAULT_PORTFOLIO.skills) {
      const snap = await getDoc(doc(db, 'skills', skill.id));
      if (!snap.exists()) {
        await upsertSkill(skill, true);
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seed');
  }
}
