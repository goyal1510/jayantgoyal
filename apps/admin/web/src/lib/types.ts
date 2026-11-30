/**
 * Admin Types
 */

import type {
  PortfolioAboutRecord,
  PortfolioBlogPostRecord,
  PortfolioCertificateRecord,
  PortfolioContactRecord,
  PortfolioEducationRecord,
  PortfolioExperienceRecord,
  PortfolioHeroRecord,
  PortfolioNavigationRecord,
  PortfolioPersonalInfo,
  PortfolioPrinciple as PortfolioPrincipleRecord,
  PortfolioWorkRecord,
  PortfolioSectionContentRecord,
  PortfolioSkillCategoryRecord,
  PortfolioSkillRecord,
  PortfolioSocialLink,
} from "@jayantgoyal/portfolio-contracts";
import type { UserProductAccess } from "./user-access";

export type UserRole = "viewer" | "full_access";
export type AdminRoleKey = "admin.viewer" | "admin.full_access";

export interface Profile {
  user_id: string;
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  avatar_mode: "provider" | "upload" | "initials";
  avatar_provider: string | null;
  avatar_storage_path: string | null;
  avatar_updated_at: string | null;
  admin_role: AdminRoleKey | null;
  status?: string;
  product_access?: UserProductAccess;
  auth_access?: boolean;
  created_at: string;
  updated_at: string;
  email?: string; // Joined from auth.users
}

/**
 * Auth context type
 */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
}

/**
 * Portfolio Types
 */

export type Hero = PortfolioHeroRecord;
export type About = PortfolioAboutRecord;
export type PortfolioPrinciple = PortfolioPrincipleRecord;
export type PersonalInfo = PortfolioPersonalInfo;
export type Education = PortfolioEducationRecord;
export type Experience = PortfolioExperienceRecord;
export type SkillCategory = PortfolioSkillCategoryRecord;
export type Skill = PortfolioSkillRecord;

export interface SkillCategoryWithSkills extends SkillCategory {
  skills: Skill[];
}

export type WorkItem = PortfolioWorkRecord;
export type Certificate = PortfolioCertificateRecord;
export type Contact = PortfolioContactRecord;
export type SocialLink = PortfolioSocialLink;
export type NavItem = PortfolioNavigationRecord;
export type SectionContent = PortfolioSectionContentRecord;

/**
 * Blog Types
 */

export type BlogPost = PortfolioBlogPostRecord;
