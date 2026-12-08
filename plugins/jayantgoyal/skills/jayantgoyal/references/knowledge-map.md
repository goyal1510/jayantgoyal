# Repository knowledge map

This map points to maintained detail; it does not duplicate the central docs.
Read only the relevant entries using the source-access contract. Paths are
relative to the selected checkout or public GitHub commit.

| Subject                                                                | Canonical reading path                                                                                                                                                               |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Suite and system topology                                              | `docs/overview/product-suite.md`, `docs/overview/system-map.md`, `docs/architecture/runtime-topology.md`                                                                             |
| Repository tree and placement                                          | `docs/architecture/repository-structure.md`, `docs/architecture/change-placement-guide.md`, `docs/architecture/ownership-boundaries.md`                                              |
| Packages and consumers                                                 | `docs/reference/package-catalog.md`, `docs/reference/ownership-matrix.md`, `docs/reference/repository-inventory.md`                                                                  |
| Styling, controls, side sheets, theme, notifications, responsive shell | `docs/shared-systems/design-and-brand/README.md`, `docs/shared-systems/design-and-brand/naming-contract.md`                                                                          |
| Portfolio pages and editorial data                                     | `docs/products/portfolio/README.md`, `docs/products/portfolio/routes-and-data-flows.md`                                                                                              |
| Auth entry, security, MFA, cookies and returns                         | `docs/products/auth/README.md`, `docs/products/auth/flows-and-security.md`, `docs/shared-systems/authentication/cookie-and-return-contract.md`                                       |
| Studio catalog, tools, games and workspaces                            | `docs/products/studio/README.md`, `docs/products/studio/capability-catalog.md`, `docs/products/studio/routes-and-apis.md`                                                            |
| Spreadsheet engine, formulas, cloud saving and limits                  | `docs/products/studio/spreadsheet.md`                                                                                                                                                |
| Admin CMS, users, roles and operations                                 | `docs/products/admin/README.md`, `docs/products/admin/routes-and-operations.md`                                                                                                      |
| Data adapter, schemas, policies and migrations                         | `docs/shared-systems/data/drizzle.md`, `docs/shared-systems/data/README.md`, `docs/shared-systems/data/schema-ownership.md`, `docs/shared-systems/data/schema-catalog.md`            |
| External providers                                                     | `docs/shared-systems/integrations/README.md`                                                                                                                                         |
| Setup, environment, commands and checks                                | `docs/engineering/local-development.md`, `docs/engineering/configuration.md`, `docs/reference/environment-variables.md`, `docs/reference/commands.md`, `docs/engineering/testing.md` |
| Security, reliability and deployment                                   | `docs/operations/security/README.md`, `docs/operations/reliability.md`, `docs/operations/deployment/vercel.md`, `docs/operations/runbooks.md`                                        |
| Documentation and code quality                                         | `docs/engineering/documentation.md`, `docs/engineering/code-quality.md`                                                                                                              |

Every current client is under `apps/<product>/web`; Portfolio/Admin's product
contract is `apps/portfolio/contracts`. Shared code is grouped under
`packages/foundation`, `packages/web`, `packages/integrations`, and
`packages/tooling`. Workspace patterns and package manifests determine the
actual dependency graph. Verify exact inventories from code rather than
hardcoding tool counts, package versions, or route lists into answers.
