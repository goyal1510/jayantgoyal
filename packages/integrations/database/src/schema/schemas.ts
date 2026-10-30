// Maintained application schema; platform and security objects remain in reviewed SQL.
import { pgSchema } from "drizzle-orm/pg-core";

export const iam = pgSchema("iam");
export const studio = pgSchema("studio");
export const portfolio = pgSchema("portfolio");
export const studioGameSessionStatus = studio.enum("game_session_status", [
  "waiting",
  "active",
  "completed",
  "abandoned",
]);
