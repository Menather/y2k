# Technical Brief for Claude Code

## Role

Act as the lead frontend/gameplay engineer for a small browser game
prototype called **Y2K --- The Million File Project**.

The product is a faithful Windows 98-inspired desktop simulation
containing an incremental file-processing game. The initial goal is a
public GitHub demo to validate the core loop before expanding toward an
itch.io release.

Read all project Markdown documents before implementation: -
`README.md` - `GAME_DESIGN.md` - `PROTOTYPE_MVP.md` -
`UI_AND_ART_DIRECTION.md` - `SYSTEMS_AND_BALANCING.md` -
`VISUAL_REFERENCES.md`

## Non-negotiable direction

-   Keep the Windows 98 visual identity. Do not modernize it into a
    generic dashboard.
-   Use the hybrid structure: simulated desktop plus useful in-game
    information.
-   Manual processing is one file at a time.
-   The player has no hard penalties or game-over.
-   The first public demo is deliberately small.
-   Do not implement the full campaign before the MVP is fun.
-   Do not create a real million file objects in memory.
-   Do not add a backend, accounts, analytics service, or multiplayer
    unless explicitly requested.

## Suggested stack

-   Vite
-   React
-   TypeScript
-   CSS modules or organized plain CSS
-   Zustand only if shared state complexity justifies it; avoid
    unnecessary dependencies.
-   IndexedDB for local persistence when the save system is introduced.

Do not add libraries just because they are familiar. Explain
dependencies before adding them.

## Working method

1.  Inspect the repository and report its current state.
2.  Summarize the MVP implementation plan.
3.  Propose the component and state architecture.
4.  Implement in small, testable milestones.
5.  Run the build and available checks after each milestone.
6.  Fix errors before moving on.
7.  Keep README and implementation notes current.
8.  Do not silently expand scope.

Before large architectural choices, explain the trade-offs and ask for
confirmation if the choice would materially change the project.

## First implementation milestone

Build only the desktop shell: - Desktop background. - Windows 98-style
icons. - Start button and taskbar. - Clock. - Window manager. - Movable
windows. - Minimize, maximize/restore, close. - Taskbar buttons for open
windows. - File Inspector window with static sample data.

The File Inspector may initially use static data. Do not implement the
full economy or automation until the desktop shell feels correct.

## Second implementation milestone

Make File Inspector playable: - Generate a small set of file records. -
Display one pending file. - Show file name, extension, size, and
anomaly. - Validate / Correct / Delete actions. - Update processed-file
counter and budget. - Show a short feedback message. - Add one
meaningful upgrade. - Persist the state locally.

## Third milestone

Add the simplest possible automation teaser or first rule: - One
condition such as extension equals TXT. - One action such as validate. -
Explain the rule match in the UI. Do not build a complex visual rule
editor until the simple rule is fun and understandable.

## Architecture guidance

Keep these concerns separate: - Desktop/window manager state. - Game
progression state. - File generation and processing. - Economy and
upgrades. - Persistence.

Use typed data models. Keep balancing values in data/config files rather
than scattering magic numbers through components.

Prefer a deterministic random seed or reproducible test fixtures for
debugging file generation.

## Quality requirements

-   Responsive enough to fit common desktop browser sizes, but
    desktop-first.
-   No fake interactive controls.
-   No inaccessible text contrast.
-   Keyboard focus should remain usable.
-   Avoid unnecessary animation.
-   Add a mute control if sounds are introduced.
-   Handle refresh and corrupted/missing local saves gracefully.
-   Include a clear reset-save option with confirmation.
-   Keep the browser console free of avoidable errors.

## GitHub demo requirements

-   Include a clear README with setup and run instructions.
-   Include build/deploy instructions for GitHub Pages.
-   Include screenshots or a short GIF once the UI is stable.
-   Clearly label the build as an early prototype.
-   Provide a feedback route using GitHub Issues or Discussions.
-   Add a licence only after the owner has chosen one.
-   Record asset sources and licences in `ASSET_CREDITS.md`.

## Stop condition

Do not continue adding features just because they are listed in the full
design. The first milestone is complete when a new player can process
files, buy an upgrade, understand the loop, and wants to continue.
