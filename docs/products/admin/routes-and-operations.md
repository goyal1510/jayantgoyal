# Admin routes and operations

This catalog distinguishes active workspaces, compatibility redirects, public
admission paths, and privileged route handlers.

## Active page routes

| Route                       | Minimum capability         | Purpose                                                      |
| --------------------------- | -------------------------- | ------------------------------------------------------------ |
| `/`                         | `admin.console.enter`      | Admin landing/dashboard                                      |
| `/portfolio`                | `portfolio.content.read`   | Portfolio CMS overview and section presentation              |
| `/portfolio/home`           | `portfolio.content.read`   | Home, hero, proof strip, and resume presentation             |
| `/portfolio/about`          | `portfolio.content.read`   | About and education content                                  |
| `/portfolio/skills`         | `portfolio.content.read`   | Skill categories and skills                                  |
| `/portfolio/experience`     | `portfolio.content.read`   | Experience and credentials                                   |
| `/portfolio/github`         | `portfolio.content.read`   | GitHub contribution source and presentation                  |
| `/portfolio/analytics`      | `portfolio.content.read`   | Public Analytics page copy and navigation                    |
| `/portfolio/work`           | `portfolio.content.read`   | Work records, images, and case studies                       |
| `/portfolio/blog/[id]`      | `portfolio.content.read`   | Read-only article details                                    |
| `/portfolio/blog/[id]/edit` | `portfolio.content.update` | Full-page article editing; viewers redirect to details       |
| `/portfolio/blog/new`       | `portfolio.content.create` | Full-page article creation                                   |
| `/portfolio/blog`           | `portfolio.content.read`   | Blog records and publication                                 |
| `/portfolio/contact`        | `portfolio.content.read`   | Contact presentation and destination                         |
| `/users`                    | `admin.users.read`         | Identities and Admin/Studio access assignments               |
| `/access-control`           | `admin.access.read`        | Roles, permissions, attribute rules, and recent audit events |

## Compatibility page routes

| Existing URL                | Canonical destination      |
| --------------------------- | -------------------------- | ------------------------------------------------------ | ------------------------- |
| `/portfolio/hero`           | `/portfolio/home`          |
| `/portfolio/projects`       | `/portfolio/work`          |
| `/portfolio/activity`       | `/portfolio/github`        |
| `/portfolio/education`      | `/portfolio/about`         |
| `/portfolio/certificates`   | `/portfolio/experience`    |
| `/portfolio/writing`        | `/portfolio/blog/[id]`     | `portfolio.content.read`                               | Read-only article details |
| `/portfolio/blog/[id]/edit` | `portfolio.content.update` | Full-page article editing; viewers redirect to details |
| `/portfolio/blog/new`       | `portfolio.content.create` | Full-page article creation                             |
| `/portfolio/blog`           |
| `/blog`                     | `/portfolio/blog/[id]`     | `portfolio.content.read`                               | Read-only article details |
| `/portfolio/blog/[id]/edit` | `portfolio.content.update` | Full-page article editing; viewers redirect to details |
| `/portfolio/blog/new`       | `portfolio.content.create` | Full-page article creation                             |
| `/portfolio/blog`           |
| `/writing`                  | `/portfolio/blog/[id]`     | `portfolio.content.read`                               | Read-only article details |
| `/portfolio/blog/[id]/edit` | `portfolio.content.update` | Full-page article editing; viewers redirect to details |
| `/portfolio/blog/new`       | `portfolio.content.create` | Full-page article creation                             |
| `/portfolio/blog`           |
| `/portfolio/section-copy`   | `/portfolio`               |
| `/portfolio/navigation`     | `/portfolio`               |

The redirect map is centralized in `src/lib/config/portfolio-route-map.ts` so
page redirects, active navigation, and breadcrumbs share one interpretation.

## Admission and compatibility routes

| Route            | Behavior                                                 |
| ---------------- | -------------------------------------------------------- |
| `/welcome`       | Redirect alias to Auth with a validated return target    |
| `/mfa-verify`    | Redirect alias to Auth MFA                               |
| `/auth/callback` | Compatibility code exchange for already-issued callbacks |
| `/unauthorized`  | Public explanation for an authenticated non-admin user   |

## Portfolio and Blog APIs

| Method and route                          | Minimum capability         | Scope                                                                     |
| ----------------------------------------- | -------------------------- | ------------------------------------------------------------------------- |
| `GET /api/portfolio/[table]`              | `portfolio.content.read`   | Read an allowlisted Portfolio table or record                             |
| `POST /api/portfolio/[table]`             | `portfolio.content.create` | Validate and create an allowlisted record                                 |
| `PUT /api/portfolio/[table]`              | `portfolio.content.update` | Validate and update a record by ID                                        |
| `DELETE /api/portfolio/[table]`           | `portfolio.content.delete` | Delete a record by ID                                                     |
| `POST /api/portfolio/assets`              | `portfolio.content.create` | Validate and upload an allowlisted public asset kind                      |
| `PUT /api/portfolio/section-presentation` | `portfolio.content.update` | Atomically save section copy and navigation through a Drizzle transaction |
| `GET /api/blog/[table]`                   | `portfolio.content.read`   | Read the allowlisted Blog table                                           |
| `POST /api/blog/[table]`                  | `portfolio.content.create` | Validate and create Blog content                                          |
| `PUT /api/blog/[table]`                   | `portfolio.content.update` | Validate and update Blog content                                          |
| `DELETE /api/blog/[table]`                | `portfolio.content.delete` | Delete Blog content                                                       |

The dynamic table segments are allowlists, not general database gateways.
Successful mutations revalidate Portfolio content or Blog paths.

## Account APIs

| Method and route             | Minimum capability                                                          | Scope                                                                               |
| ---------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `GET /api/users`             | `admin.users.read`                                                          | Combine profiles, Auth emails, memberships, and role assignments                    |
| `POST /api/users`            | `admin.users.create`                                                        | Activate Admin membership and assign an allowed role transactionally                |
| `PATCH /api/users`           | `admin.users.update`                                                        | Replace an existing Admin role transactionally                                      |
| `DELETE /api/users`          | `admin.users.delete`                                                        | Revoke Admin membership and role assignments transactionally                        |
| `PATCH /api/users/access`    | live Admin entry plus operation-specific `admin.users.create/update/delete` | Independently grant/revoke an allowed Admin or Studio role with revision protection |
| `DELETE /api/account/delete` | authenticated current user                                                  | Delete the caller's account through the approved account flow                       |

Account APIs recheck the live capability before creating a service-role client.
The Users screen uses `/api/users/access`. Assignable product/role pairs are
Admin and Studio roles from the live product role catalog. System roles remain available alongside custom roles.
Legacy `/api/users` mutation methods retain their Admin-only contract.
The new handler requires same-origin requests and a loaded membership revision;
its locked IAM transaction rechecks the live operation capability and writes an
audit event. Self-edits return 409, stale revisions return 409, unavailable roles
return 400, and authorization failures return 403. User/access responses are
private and uncached. The directory currently supports fewer than 1000 Auth
identities and up to 10000 product memberships; it fails explicitly above these
bounds rather than returning a silently incomplete list.

`GET /api/access-control` requires `admin.access.read` and returns the live role,
capability and attribute-rule catalogs plus the latest 50 access audit events.
`POST /api/access-control` requires `admin.access.manage`, same-origin requests,
and a loaded revision for edits/deletes. It creates, edits or deletes custom
Admin/Studio roles and attribute rules. System roles are immutable, assigned
roles cannot be deleted, and operators cannot edit roles assigned to themselves.
The protected Full access role owns management; Viewer can inspect the catalog.
Each mutation and its audit event share a restricted transaction and lock with
account role assignment. Custom roles cannot receive access-control administration.

## Privileged operation sequence

```text
Request
  → Admin proxy session + MFA + `admin.console.enter`
  → route handler live user lookup
  → route-specific capability check
  → allowlist and payload validation
  → service-role client creation
  → bounded domain operation
  → safe response and relevant revalidation
```

New privileged routes must preserve every step rather than relying on proxy
headers or a hidden UI control as authorization.

## Legal policies

`/policies` and `/api/policy-releases` require `admin.policies.manage`, granted to
`admin.full_access`. The editor manages Markdown Terms, Privacy and Cookie
policy drafts in `iam.policy_versions`. Auth scope covers all account clients;
Studio scope adds product terms. A draft has a unique version, effective UTC
date, summary, content and required-acceptance flag. Publication is explicit and
immutable: subsequent changes require a new version. Draft fingerprints reject
stale editors. Publication and acceptance share a transaction lock.

`/api/policies` loads required release reviews and accepts exact reviewed IDs for
Admin users. Other protected Admin APIs reject requests until required versions
are accepted. The policy review endpoint remains accessible during that gate.

## User permission matrix APIs

`GET /api/access-control/users?user=<uuid>` requires both admin.access.read and
admin.users.read. It returns role sources, explicit overrides, product admission,
MFA/time requirements, and a fingerprint for one selected user. It never
impersonates that user's session. The matrix's allowed state is conditional on
resource ownership and any displayed MFA requirement.

`PATCH /api/access-control/users` requires admin.access.manage and admin.users.read,
a same-origin request, the loaded fingerprint, and a bounded list of changed
permissions. Each change is inherit, allow, or deny. Unknown or protected keys,
self-edits, stale fingerprints and audit failures reject the transaction.
Permission snapshots are private and uncached. Resetting deletes exceptions;
changing a role leaves explicit user exceptions in place.
