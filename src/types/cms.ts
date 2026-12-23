import {
  Project,
  Experience,
  Certification,
  SkillCategory,
  EducationItem,
  JourneyMilestone,
} from './portfolio';

export type ContentStatus = 'draft' | 'published' | 'hidden' | 'archived';

export type ProjectOwnershipMode = 'manual' | 'github_synced' | 'hybrid';

export interface CmsProject extends Project {
  status: ContentStatus;
  ownership: ProjectOwnershipMode;
  displayOrder: number;
  featured: boolean;
  githubRepoName?: string;
  githubStars?: number;
  githubForks?: number;
  githubLanguage?: string;
  githubPushedAt?: string;
  githubUnavailable?: boolean;
  isBaseline?: boolean;
  logoUrl?: string;
  galleryImages?: string[];
  solution?: string;
  myContribution?: string;
  seoTitle?: string;
  seoDescription?: string;
  sourceRecordId?: string;
  syncSource?: 'github' | 'linkedin_oauth' | 'linkedin_export' | 'manual';
  sourceState?:
    | 'DISCOVERED'
    | 'IMPORTED'
    | 'ACTIVE'
    | 'UPDATED'
    | 'PENDING_REMOVAL'
    | 'UNPUBLISHED'
    | 'ARCHIVED'
    | 'RESTORED'
    | 'UNVERIFIED'
    | 'SYNC_FAILED';
  lastVerifiedAt?: string;
  firstMissingAt?: string;
  missingCheckCount?: number;
  archivedAt?: string;
  removalReason?: string;
  ownerManagedFields?: string[];
  githubSyncedFields?: string[];
  license?: string;
  readmeSummary?: string;
  updatedAt?: string;
}

export interface CmsSkillItem {
  id: string;
  categoryTitle: string;
  name: string;
  level?: string;
  description: string;
  displayOrder: number;
  status: ContentStatus;
  updatedAt?: string;
}

export interface CmsExperience extends Experience {
  status: ContentStatus;
  displayOrder: number;
  supportingUrls?: { label: string; url: string }[];
  sourceRecordId?: string;
  syncSource?: 'github' | 'linkedin_oauth' | 'linkedin_export' | 'manual';
  sourceState?: string;
  lastVerifiedAt?: string;
  firstMissingAt?: string;
  missingCheckCount?: number;
  archivedAt?: string;
  removalReason?: string;
  updatedAt?: string;
}

export interface CmsEducation extends EducationItem {
  id: string;
  status: ContentStatus;
  statusLabel?: string;
  department?: string;
  academicYear?: string;
  startDate?: string;
  endDate?: string;
  description?: string;
  links?: { label: string; url: string }[];
  displayOrder: number;
  updatedAt?: string;
}

export interface CmsCertification extends Certification {
  status: ContentStatus;
  displayOrder: number;
  featured?: boolean;
  credentialId?: string;
  certificateImageUrl?: string;
  documentUrl?: string;
  sourceRecordId?: string;
  syncSource?: 'github' | 'linkedin_oauth' | 'linkedin_export' | 'manual';
  sourceState?: string;
  lastVerifiedAt?: string;
  firstMissingAt?: string;
  missingCheckCount?: number;
  archivedAt?: string;
  removalReason?: string;
  updatedAt?: string;
}

export interface CmsAchievement {
  id: string;
  title: string;
  issuerOrEvent: string;
  date: string;
  category: 'Hackathon' | 'Competition' | 'Academic' | 'Open Source' | 'Leadership' | 'Recognition';
  description: string;
  proofUrl?: string;
  imageUrl?: string;
  featured: boolean;
  displayOrder: number;
  status: ContentStatus;
  updatedAt?: string;
}

export interface CmsLinkedInUpdate {
  id: string;
  postUrl: string;
  title: string;
  summary: string;
  publishedDate: string;
  imageUrl?: string;
  relatedProjectId?: string;
  useOfficialEmbed: boolean;
  featured: boolean;
  status: ContentStatus;
  displayOrder: number;
  updatedAt?: string;
}

export type ActivitySourceType =
  | 'github'
  | 'linkedin'
  | 'certification'
  | 'achievement'
  | 'experience'
  | 'project'
  | 'milestone';

export interface CmsActivityEvent {
  id: string;
  sourceType: ActivitySourceType;
  verifiedSource: boolean;
  title: string;
  summary: string;
  occurredAt: string;
  externalUrl?: string;
  relatedId?: string;
  status: 'published' | 'hidden' | 'archived';
  updatedAt?: string;
}

export interface NormalizedGithubRepo {
  id: number;
  repoName: string;
  fullName: string;
  description: string;
  htmlUrl: string;
  homepageUrl?: string;
  language: string;
  topics: string[];
  stars: number;
  forks: number;
  pushedAt: string;
  updatedAt: string;
  createdAt: string;
  archived: boolean;
  fork: boolean;
  featured: boolean;
  hidden: boolean;
  unavailable: boolean;
  isLinkedToProject: boolean;
  linkedProjectId?: string;
  visibility?: string;
  license?: string;
  readmeSummary?: string;
  sourceRecordId?: string;
  sourceState?: string;
  lastSyncedAt: string;
}

export interface GithubSyncLogEntry {
  id: string;
  source?: 'github' | 'linkedin' | 'system';
  triggeredBy: string;
  status: 'success' | 'not_modified' | 'rate_limited' | 'error' | 'partial';
  totalRepos: number;
  pagesFetched?: number;
  isComplete?: boolean;
  incompleteReason?: string;
  newRepos: string[];
  updatedRepos: string[];
  unavailableRepos: string[];
  importedCount?: number;
  archivedCount?: number;
  rejectedCount?: number;
  rateLimitRemaining: number | null;
  rateLimitLimit: number | null;
  rateLimitReset: string | null;
  etag?: string;
  durationMs?: number;
  message: string;
  syncedAt: string;
}

export interface SectionVisibilityConfig {
  about: boolean;
  skills: boolean;
  experience: boolean;
  projects: boolean;
  journey: boolean;
  certifications: boolean;
  achievements: boolean;
  education: boolean;
  activity: boolean;
  github: boolean;
  contact: boolean;
}

export type SocialPlatform =
  | 'github'
  | 'linkedin'
  | 'google_skills'
  | 'email'
  | 'website'
  | 'twitter'
  | 'youtube'
  | 'other';

export interface SocialLinkItem {
  id: string;
  label: string;
  platform: SocialPlatform;
  url: string;
  visible: boolean;
  displayOrder: number;
}

export interface HeroCtaButton {
  id: string;
  label: string;
  href: string;
  actionType: 'scroll' | 'external' | 'resume' | 'recruiter' | 'command';
  variant: 'primary' | 'secondary' | 'ghost' | 'cyan';
  visible: boolean;
}

export interface ResumeVersionItem {
  id: string;
  label: string;
  url: string;
  filename: string;
  updatedAt: string;
  sizeBytes: number;
  storageType: 'bundled' | 'external_url' | 'github_repo' | 'local_ephemeral';
  isActive: boolean;
  visible: boolean;
}

export interface AnnouncementBannerConfig {
  enabled: boolean;
  text: string;
  linkText?: string;
  linkUrl?: string;
}

export interface PortfolioSiteConfig {
  name: string;
  tagline: string;
  role: string;
  bio: string;
  heroHeadlinePrefix?: string;
  heroFocusLabel?: string;
  heroFocusBadge?: string;
  heroFocusStack?: string[];
  heroShowThreeBg?: boolean;
  heroCtas?: HeroCtaButton[];
  announcementBanner?: AnnouncementBannerConfig;
  aboutDetailed: string[];
  aboutHighlights: string[];
  location: string;
  email: string;
  github: string;
  linkedin: string;
  googleSkills: string;
  socialLinks?: SocialLinkItem[];
  contactIntro?: string;
  contactAvailabilityNote?: string;
  footerDescription?: string;
  footerCopyright?: string;
  footerVisible?: boolean;
  footerShowSocials?: boolean;
  footerShowBackToTop?: boolean;
  heroImage: string;
  stats: { label: string; value: string }[];
  visibleSections: SectionVisibilityConfig;
  seededCollections: string[];
  suppressedIds: Record<string, string[]>;
  seoTitle: string;
  seoDescription: string;
  resumeUrl: string;
  resumeFilename: string;
  resumeUpdatedAt: string;
  resumeSizeBytes: number;
  resumeVisible: boolean;
  resumeAssetId?: string;
  resumeVersions?: ResumeVersionItem[];
  updatedAt?: string;
}

export type DesignFontFamily =
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'Poppins'
  | 'DM Sans'
  | 'Space Grotesk';

export type DesignHeadingFont =
  | 'Space Grotesk'
  | 'Plus Jakarta Sans'
  | 'Inter'
  | 'Poppins';

export type AnimationIntensity = 'full' | 'balanced' | 'minimal' | 'off';

export type BackgroundMode =
  | 'cosmic'
  | 'aurora'
  | 'neural'
  | 'geometry'
  | 'grid'
  | 'holographic'
  | 'crystal'
  | 'obsidian'
  | 'particle_universe'
  | 'minimal';

export type ThreeScenePreset =
  | 'orbital_core'
  | 'neural_lattice'
  | 'prism_monolith'
  | 'nexus_helix';

export interface CmsDesignSettings {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  defaultTheme: 'dark' | 'light';
  cardRadius: 'sharp' | 'medium' | 'rounded';
  cardStyle: 'glass' | 'solid' | 'bordered';
  fontFamily: DesignFontFamily;
  headingFont: DesignHeadingFont;
  fontScale: 'compact' | 'standard' | 'comfortable';
  spacingDensity: 'compact' | 'normal' | 'spacious';
  buttonStyle: 'rounded' | 'square' | 'pill';
  disableHeavyAnimations: boolean;
  enableThreeBackground: boolean;
  animationIntensity?: AnimationIntensity;
  backgroundMode?: BackgroundMode;
  threeScenePreset?: ThreeScenePreset;
  auroraIntensity?: number;
  particleIntensity?: number;
  showBackgroundGrid?: boolean;
  enableCursorLighting?: boolean;
  enableCardTilt?: boolean;
  enableScrollEffects?: boolean;
  presetId?: string;
  updatedAt?: string;
}

export interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  location: 'header' | 'footer';
  linkType: 'anchor' | 'internal_page' | 'external';
  visible: boolean;
  displayOrder: number;
  parentId?: string;
}

export interface CmsNavigationConfig {
  headerLinks: NavLinkItem[];
  footerLinks: NavLinkItem[];
  updatedAt?: string;
}

export const SAFE_SECTION_BLOCK_TYPES = [
  'hero',
  'about',
  'skills_grid',
  'experience_timeline',
  'projects_showcase',
  'developer_journey',
  'achievements',
  'certifications_grid',
  'education_timeline',
  'activity_feed',
  'github_activity',
  'contact',
  'text_description',
  'image_content',
  'image_gallery',
  'verified_stats',
  'cta',
  'custom_links',
  'announcement_banner',
] as const;

export type CmsSectionBlockType = (typeof SAFE_SECTION_BLOCK_TYPES)[number];

export interface CmsSectionBlockItem {
  label: string;
  value?: string;
  url?: string;
  description?: string;
}

export interface CmsSectionBlock {
  id: string;
  pageSlug: string;
  blockType: CmsSectionBlockType;
  title: string;
  subtitle?: string;
  description?: string;
  imageUrl?: string;
  galleryUrls?: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  items?: CmsSectionBlockItem[];
  status: ContentStatus;
  displayOrder: number;
  isCoreSection?: boolean;
  updatedAt?: string;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  description: string;
  seoTitle?: string;
  seoDescription?: string;
  status: ContentStatus;
  isHome?: boolean;
  displayOrder: number;
  updatedAt?: string;
}

export interface CmsRecycleBinItem {
  id: string;
  originalCollection: string;
  collectionKey: string;
  originalId: string;
  title: string;
  summary?: string;
  deletedAt: string;
  deletedBy: string;
  payload: Record<string, unknown>;
}

export type AuditActionType =
  | 'create'
  | 'update'
  | 'hide'
  | 'restore'
  | 'publish'
  | 'soft_delete'
  | 'permanent_delete'
  | 'empty_bin'
  | 'import'
  | 'export'
  | 'design_update'
  | 'design_reset'
  | 'seed'
  | 'sync';

export interface CmsAuditLogEntry {
  id: string;
  actorEmail: string;
  actionType: AuditActionType;
  targetCollection: string;
  targetId: string;
  targetLabel: string;
  summary: string;
  status: 'success' | 'error';
  createdAt: string;
}

export type ContactInquiryStatus = 'unread' | 'read' | 'replied' | 'archived';

export interface CmsContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  senderId?: string;
  status: ContactInquiryStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CmsResumeAsset {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  isActive: boolean;
  uploadedAt: string;
  uploadedByEmail: string;
}

export interface CmsSnapshot {
  id: string;
  label: string;
  createdBy: string;
  itemCount: number;
  snapshotData: Record<string, unknown>;
  createdAt: string;
}

export interface PortfolioLiveData {
  profile: PortfolioSiteConfig;
  designSettings: CmsDesignSettings;
  navigation: CmsNavigationConfig;
  pages: CmsPage[];
  sections: CmsSectionBlock[];
  projects: CmsProject[];
  skillCategories: SkillCategory[];
  skillsFlat: CmsSkillItem[];
  experiences: CmsExperience[];
  education: CmsEducation[];
  certifications: CmsCertification[];
  achievements: CmsAchievement[];
  linkedinUpdates: CmsLinkedInUpdate[];
  activityFeed: CmsActivityEvent[];
  milestones: JourneyMilestone[];
  cmsLoaded: boolean;
  cmsError: string | null;
}
