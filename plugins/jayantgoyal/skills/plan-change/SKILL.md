---
name: plan-change
description: Plan a jayantgoyal code change by locating owners, affected files, synchronized contracts/registries, UI/data/security implications, and required validation. Use for impact analysis before implementation.
---

Start with [source access and evidence](../jayantgoyal/references/source-access.md).
Use an assigned checkout or read public GitHub source at one verified commit;
installation alone does not provide a repository connection. For additional
related documentation, use the [knowledge map](../jayantgoyal/references/knowledge-map.md).

# Plan A Change

Read `docs/architecture/change-placement-guide.md`, the owning product guide,
relevant shared-system contracts and `docs/engineering/testing.md`. Trace the
existing feature before proposing files or dependencies.

Return the user outcome, current behavior, smallest owning change locations,
synchronized sources, relevant checks and material unknowns. Link actual source;
do not invent filenames as though they exist. Mark genuinely new files as proposed.
Consider style/component reuse, state/URL/async effects, authorization and storage,
public metadata/navigation/proxy classification, schema/migration queue, environment
exposure, caches, provider costs and accessible responsive states when applicable.

Keep stable product rules local. Applications must not import another client's
source; packages cannot import clients. Source files stay at most 500 physical
lines, with 401–500 a refactoring warning. Keep docs current-state only. Avoid
speculative clients or generic packages without real reuse. Do not treat proposing
checks as permission to run linked database writes, deploy, publish or change access.

A planning request alone does not authorize implementation. If the user also asks
to implement, proceed within their scope using a writable assigned checkout and
its repository operating/validation rules. Remote public source is useful for
analysis but is not itself a writable checkout.
