export interface ProfileData {
  fullName: string;
  headline: string;
  intro: string;
  aboutParagraphs: string[];
  location: string;
  email: string;
  phone: string;
  educationSchool: string;
  educationDegree: string;
  educationGraduation: string;
  availabilityStatus: string;
  availabilityOpen: boolean;
  linkedinUrl: string;
  githubUrl: string;
  leetcodeUrl: string;
  websiteUrl: string;
  profilePhotoUrl: string;
  heroBackgroundUrl: string;
  resumeUrl: string;
  resumeFileName: string;
  resumeUpdatedLabel: string;
}

export type CertificateFileType = 'pdf' | 'image' | 'link' | 'none';

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  collaboration: string;
  startDate: string;
  endDate: string;
  location: string;
  highlights: string[];
  technologies: string[];
  certificateUrl: string;
  certificateFileType: CertificateFileType;
  order: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  shortSummary: string;
  description: string;
  category: string;
  technologies: string[];
  achievement: string;
  coverImageUrl: string;
  screenshots: string[];
  architectureDiagramUrl: string;
  demoVideoUrl?: string;
  githubUrl: string;
  liveDemoUrl: string;
  featured: boolean;
  order: number;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  completionDate: string;
  category: string;
  credentialId: string;
  verificationUrl: string;
  certificateUrl: string;
  fileType: CertificateFileType;
  fileName: string;
  order: number;
}

export type SkillCategory = 'Languages' | 'Frameworks' | 'Tools' | 'Cloud';

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  iconKey: string;
  order: number;
}

export type MediaCategory = 'profile' | 'personal' | 'project' | 'achievement' | 'background';

export interface MediaAsset {
  id: string;
  title: string;
  caption: string;
  category: MediaCategory;
  url: string;
}

export type MessageStatus = 'new' | 'read' | 'archived';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  emailDelivered?: boolean;
  status: MessageStatus;
  createdAt?: unknown;
}

export interface PortfolioData {
  profile: ProfileData;
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  skills: SkillItem[];
  media: MediaAsset[];
}
