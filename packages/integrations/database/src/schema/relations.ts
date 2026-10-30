import { relations } from "drizzle-orm";
import { portfolioSkills } from "./portfolio/skills";
import { portfolioSkillCategories } from "./portfolio/skill_categories";
import { studioScratchpadBoards } from "./studio/scratchpad_boards";
import { studioScratchpadEntries } from "./studio/scratchpad_entries";

export const portfolioSkillCategoryRelations = relations(
  portfolioSkillCategories,
  ({ many }) => ({ skills: many(portfolioSkills) }),
);
export const portfolioSkillRelations = relations(
  portfolioSkills,
  ({ one }) => ({
    category: one(portfolioSkillCategories, {
      fields: [portfolioSkills.category_id],
      references: [portfolioSkillCategories.id],
    }),
  }),
);
export const scratchpadBoardRelations = relations(
  studioScratchpadBoards,
  ({ many }) => ({ entries: many(studioScratchpadEntries) }),
);
export const scratchpadEntryRelations = relations(
  studioScratchpadEntries,
  ({ one }) => ({
    board: one(studioScratchpadBoards, {
      fields: [
        studioScratchpadEntries.board_id,
        studioScratchpadEntries.user_id,
      ],
      references: [studioScratchpadBoards.id, studioScratchpadBoards.user_id],
    }),
  }),
);
