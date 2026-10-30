import {
  iamPolicyAcceptances,
  iamPolicyVersions,
  iamProductMemberships,
  iamProductRoleAssignments,
  iamProfiles,
  portfolioAbout,
  portfolioBlogPosts,
  portfolioContact,
  portfolioExperience,
  portfolioHero,
  portfolioNavItems,
  portfolioSectionContent,
  portfolioSkills,
  portfolioWork,
  studioFileEntries,
  studioGameSessionMoves,
  studioGameSessionParticipants,
  studioGameSessionResults,
  studioGameSessions,
} from "./schema";

/** Server query allowlist; tables remain owned and typed by the maintained schema. */
export const applicationTables = {
  "iam.policy_acceptances": iamPolicyAcceptances,
  "iam.policy_versions": iamPolicyVersions,
  "iam.product_memberships": iamProductMemberships,
  "iam.product_role_assignments": iamProductRoleAssignments,
  "iam.profiles": iamProfiles,
  "portfolio.about": portfolioAbout,
  "portfolio.blog_posts": portfolioBlogPosts,
  "portfolio.contact": portfolioContact,
  "portfolio.experience": portfolioExperience,
  "portfolio.hero": portfolioHero,
  "portfolio.nav_items": portfolioNavItems,
  "portfolio.section_content": portfolioSectionContent,
  "portfolio.skills": portfolioSkills,
  "portfolio.work": portfolioWork,
  "studio.file_entries": studioFileEntries,
  "studio.game_session_moves": studioGameSessionMoves,
  "studio.game_session_participants": studioGameSessionParticipants,
  "studio.game_session_results": studioGameSessionResults,
  "studio.game_sessions": studioGameSessions,
} as const;
export type ApplicationTable = keyof typeof applicationTables;
type JsonRow<T> = { [P in keyof T]: T[P] extends bigint ? number : T[P] };
export type ApplicationRow<K extends ApplicationTable> = JsonRow<
  (typeof applicationTables)[K]["$inferSelect"]
>;
