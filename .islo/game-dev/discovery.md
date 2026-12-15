# Verify discovery and author results

Repository: `islo-demo-env/software-factory-game`.
Recorded default: `18b6a2d2fe2306eee7edd695736614c1665cd7a6`.
Machine: `game-dev`, verify level, reserved revision 3.

## Discovery

- **patch-bay (already defined), included.** Docs and code module: README.md, GAME_SPEC.md, package.json, package-lock.json, server.mjs, network.mjs, client.js, index.html, and dock.test.mjs. HTTP server, browser game and WebSocket room simulation are one application with one start command. No CI workflows or applicable CI jobs exist. No nested AGENTS.md, agent.md, README.md, or linked build/test/configuration documents were found. Existing Machine files were inspected and preserved except the metadata and instructions updated for verify.
- No other modules discovered, and none left out. three and ws are dependencies, not separately built or run services. No fixtures required.

## Commands and results

- Install: existing script installs CA certificates, curl and xz, official Node 22.14.0 with npm, then documented `npm ci`. Component install succeeded in this author turn; existing setup steps unchanged.
- Build: no supported compilation/build command; no entrypoint invented. Component build correctly skipped with `missing_entrypoint`. Dependency installation supplies the runnable application. Output is isolated under ignored node_modules; runtime PID and logs use node_modules/.cache/islo/patch-bay/.
- Test: existing `node --test dock.test.mjs` unchanged. The prior build reported both dock tests passing. No full test suite rerun during verify authoring; Finalize will run this entrypoint. No test exclusions.
- Start: documented `npm start` starts network.mjs on fixed port 8080, all interfaces. Thin start and start-verification entrypoints use a shared Machine runtime helper to launch that repository command and manage its process group. Target URL is http://127.0.0.1:8080. Component start-verification and HTTP health passed. Status reported running, and stop succeeded. Normal start uses the same helper path; repeated lifecycle is left to Finalize.
- Goal: a targeted live WebSocket interaction joined a fresh room, selected Loop, and observed app=Loop and the repository message “Collect a ticket at Inbox”. HTTP served the Patch Bay page. Browser rendering was not separately exercised.
- Surface: published web port 8080, label Patch Bay. https://ch0h4n5rwsl0v66icafjxk8i2.ca-1.share.islo.dev (availability follows sandbox service lifetime).
- Required setting names: none. Optional settings: none. No secrets, remote services, registry credentials or missing configuration needed.
- No failed commands requiring workarounds, memory kills, source changes, or follow-up product fixes. No tests excluded and no modules omitted.

## Changed Machine files

- manifest.toml: reserved revision 3 and patch-bay verification target.
- components/patch-bay/component.toml: concise observable verification goal.
- components/patch-bay/instructions.md: verify usage and runtime details.
- components/patch-bay/{start,start-verification,health,stop,status}: thin runtime entrypoints.
- components/patch-bay/runtime.mjs: process management and repository HTTP health check.
- discovery.md: discovery, inclusion decisions and targeted verification results.

Existing install and test entrypoints are unchanged. Finalize owns full tests and repeated Machine verification after preparation.
