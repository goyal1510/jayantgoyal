import { operatorConnection } from "./operator";
import { withLinkedProject } from "./linked";
import { createDatabase } from "@jayantgoyal/database/node";
import {
  catalogQuery,
  catalogSql,
  checkCatalog,
  type CatalogColumn,
} from "./catalog";
import { withLocalPostgres } from "./local-postgres";

async function checkConnection(url: string, caCertificate?: string) {
  const connection = createDatabase({ connectionString: url, caCertificate });
  try {
    const rows = await connection.db.transaction(
      async (tx) => {
        return await tx.execute<CatalogColumn>(catalogQuery);
      },
      { accessMode: "read only" },
    );
    checkCatalog([...rows]);
  } finally {
    await connection.close();
  }
}

async function main() {
  try {
    const mode = process.argv[2] ?? "--local";
    if (mode === "--local") {
      await withLocalPostgres((url) => checkConnection(url));
    } else if (mode === "--linked") {
      const payload = withLinkedProject((query) => query(catalogSql)) as {
        rows?: CatalogColumn[];
      };
      if (!Array.isArray(payload.rows))
        throw new Error("The linked metadata query did not return columns.");
      checkCatalog(payload.rows);
    } else if (mode === "--database") {
      const options = operatorConnection();
      await checkConnection(options.connectionString, options.caCertificate);
    } else {
      throw new Error("Usage: pnpm db:orm:check [--local|--linked|--database]");
    }
  } catch (error) {
    const safe =
      error instanceof Error &&
      /^(ORM|Database (query|column)|[0-9]+ database columns|Usage:|Set DATABASE_URL|The linked)/.test(
        error.message,
      );
    console.error(
      safe
        ? (error as Error).message
        : "ORM metadata verification failed; check connectivity and configuration. Credentials were not logged.",
    );
    process.exitCode = 1;
  }
}

void main();
