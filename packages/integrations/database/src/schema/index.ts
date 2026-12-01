// Maintained application schema; platform and security objects remain in reviewed SQL.
export { iamAccessAuditEvents } from "./iam/access_audit_events";
export { iamAccessRules } from "./iam/access_rules";
export { iamUserPermissionOverrides } from "./iam/user_permission_overrides";
export { iamCapabilities } from "./iam/capabilities";
export { iamPolicyAcceptances } from "./iam/policy_acceptances";
export { iamPolicyVersions } from "./iam/policy_versions";
export { iamProductMemberships } from "./iam/product_memberships";
export { iamProductRoleAssignments } from "./iam/product_role_assignments";
export { iamProducts } from "./iam/products";
export { iamProfiles } from "./iam/profiles";
export { iamRoleCapabilities } from "./iam/role_capabilities";
export { iamRoles } from "./iam/roles";
export { iamWorkforceMemberships } from "./iam/workforce_memberships";
export { iamWorkforceRoleAssignments } from "./iam/workforce_role_assignments";
export { iamWorkforces } from "./iam/workforces";
export { portfolioAbout } from "./portfolio/about";
export { portfolioBlogPosts } from "./portfolio/blog_posts";
export { portfolioCertificates } from "./portfolio/certificates";
export { portfolioContact } from "./portfolio/contact";
export { portfolioContactRateLimits } from "./portfolio/contact_rate_limits";
export { portfolioEducation } from "./portfolio/education";
export { portfolioExperience } from "./portfolio/experience";
export { portfolioHero } from "./portfolio/hero";
export { portfolioLinkedinPosts } from "./portfolio/linkedin_posts";
export { portfolioNavItems } from "./portfolio/nav_items";
export { portfolioSectionContent } from "./portfolio/section_content";
export { portfolioSkillCategories } from "./portfolio/skill_categories";
export { portfolioSkills } from "./portfolio/skills";
export { portfolioWork } from "./portfolio/work";
export { studioFileEntries } from "./studio/file_entries";
export { studioFileTypeCategories } from "./studio/file_type_categories";
export { studioFinanceAccounts } from "./studio/finance_accounts";
export { studioFinanceBudgets } from "./studio/finance_budgets";
export { studioFinanceCategories } from "./studio/finance_categories";
export { studioFinanceSettings } from "./studio/finance_settings";
export { studioFinanceTransactions } from "./studio/finance_transactions";
export { studioGameSessionMoves } from "./studio/game_session_moves";
export { studioGameSessionParticipants } from "./studio/game_session_participants";
export { studioGameSessionResults } from "./studio/game_session_results";
export { studioGameSessions } from "./studio/game_sessions";
export { studioScratchpadAttachments } from "./studio/scratchpad_attachments";
export { studioScratchpadBoards } from "./studio/scratchpad_boards";
export { studioScratchpadCardTags } from "./studio/scratchpad_card_tags";
export { studioScratchpadEntries } from "./studio/scratchpad_entries";
export { studioScratchpadLinks } from "./studio/scratchpad_links";
export { studioScratchpadStatuses } from "./studio/scratchpad_statuses";
export { studioScratchpadTags } from "./studio/scratchpad_tags";
export { studioToolFavorites } from "./studio/tool_favorites";
export { studioToolHistory } from "./studio/tool_history";
export { studioTypingTestResults } from "./studio/typing_test_results";
export { studioWorkspacePreferences } from "./studio/workspace_preferences";
export { iam, studio, portfolio, studioGameSessionStatus } from "./schemas";
export * from "./relations";

export {
  iamCurrentProducts,
  iamCurrentCapabilities,
  iamCurrentGameSessions,
  iamAdminTargets,
} from "./iam/current-access";
