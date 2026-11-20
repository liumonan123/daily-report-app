# Workspace organization and visual preview

Date: 2026-11-20

## Scope

- Separate browser and Electron sources into `web/` and `desktop/`.
- Duplicate the current server, frontend and push scripts for independent maintenance.
- Preserve current production appearance, layout, behavior and external report data.
- Keep a root server compatibility entry for the existing Windows startup registration.
- Build a browser-openable visual preview under `desktop/preview/`.
- Cover all six tabs, the startup reminder, form feedback and interaction states.
- Keep preview edits in browser memory and prevent connections to production APIs.

## Verification plan

1. Inventory and move files; verify shared source SHA-256 hashes.
2. Check both server entry points with isolated data and stop the test processes.
3. Check Electron startup from its new directory.
4. Compare preview and original control geometry at matching viewport sizes.
5. Exercise all six preview tabs, record/task editing, settings, and reduced motion.
6. Capture desktop and narrow viewport evidence; publish the HTML preview.

## Progress

- [x] Inspect launch, package, frontend and scheduler dependencies.
- [x] Organize source, dependencies, build outputs and historical material.
- [x] Verify independent source copies and startup.
- [x] Implement isolated preview with a shared visual theme.
- [x] Complete browser checks and visual review.

## Design direction

Use the existing layout and text verbatim. Apply neutral light surfaces, translucent
glass navigation and panels, clear blue primary controls, thin reflective borders,
short press feedback and a moving selection highlight. Keep success, warning and
error colors distinct. Respect reduced motion. Do not add sound or persistent
background animation.

The earlier green Soft UI design remains authoritative for production. The new
glass appearance is a separate proposal until the user approves it.

## Completed verification

- All 14 shared source copies match the original SHA-256 manifest.
- Both standalone services and the root compatibility entry serve the original
  frontend and persist records to temporary directories.
- The relocated Electron entry opens all six tabs on an injected test port.
- The existing live service on port 3456 was preserved.
- Windows sandbox ACLs prevented the first Electron launch; the same verification
  passed outside the sandbox without changing file permissions or app settings.
- PowerShell registration and push scripts passed parser checks.
- The standalone preview passed all six tab checks, record/template/task CRUD,
  settings validation, report copying, refresh reset, and reduced-motion checks.
- Preview requests never reached an HTTP service; no JavaScript errors occurred.
- At 1440px and 390px across six tabs, plus the entry page at 1280px and 1024px,
  original and preview control geometry differed by no more than one CSS pixel.
- The mechanical design detector ran in degraded regex mode because parser modules
  were unavailable. Its one width-transition warning was removed. This was not a
  full computed-contrast audit.
- Dependency command shims and pnpm store/workspace metadata were rebased to the
  desktop directory; the relocated Forge CLI reports version 8.0.1.
- The Codex in-app browser disallows file URLs. Deliver the HTML path for the
  user's normal browser; do not introduce a server just to bypass that policy.
- A read-only check outside the sandbox confirmed the existing WeeklyReportPush
  task calls the unchanged HTTP URL, without a source-directory dependency.
  No DailyReportPush task is currently registered. No scheduler or registry
  settings were changed.
- The full visual review accepted the page coverage, typography, glass materials
  and neutral field. It found one invalid-field specificity regression.
  That selector was corrected; record, task and settings fields passed computed
  border/fill assertions and focused/blurred screenshot checks. The reviewer
  scored that fix resolved with `disposition: ship`, no remaining listed fixes.

## Existing behavior outside this change

`web/stop.bat` retains the legacy `taskkill /F /IM node.exe` command, which stops
all Node.js processes rather than identifying the report service. It was moved
without altering its behavior and should not be used when other Node tools run.
