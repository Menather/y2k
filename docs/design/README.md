# Y2K --- The Million File Project

> **Working title.** A cozy, absurd incremental/idle browser game set
> inside a faithful Windows 98-inspired desktop in December 1999.

## Project goal

Build a small, genuinely playable public demo before expanding the game.
The first release should test one question:

**Is it satisfying to inspect individual files, process them, earn
money, buy upgrades, and gradually automate the work?**

Do not build the full million-file campaign first. Prove the core loop
with a compact vertical slice.

## Product direction

-   **Platform:** desktop web browser.
-   **Initial distribution:** public GitHub repository and GitHub Pages
    demo.
-   **Longer-term distribution:** itch.io browser game.
-   **Visual identity:** faithful Windows 98 aesthetic. Do not drift
    toward generic modern UI or Windows 11 styling.
-   **Gameplay:** incremental / idle, manual processing first,
    player-configured automation later.
-   **Tone:** dry workplace comedy, bureaucratic absurdity, Y2K anxiety.
-   **Difficulty:** relaxed. No game-over, no destructive penalties, no
    loss of campaign progress.
-   **Campaign premise:** an employee is hired in December 1999 to
    process one million files before the millennium rollover.

## Read these documents

1.  [`GAME_DESIGN.md`](GAME_DESIGN.md) --- core design, mechanics,
    campaign, tone.
2.  [`PROTOTYPE_MVP.md`](PROTOTYPE_MVP.md) --- strict scope for the
    first public demo.
3.  [`UI_AND_ART_DIRECTION.md`](UI_AND_ART_DIRECTION.md) --- desktop
    layout, application windows, Windows 98 visual rules.
4.  [`SYSTEMS_AND_BALANCING.md`](SYSTEMS_AND_BALANCING.md) --- file
    model, economy, upgrades, rules engine, offline progress.
5.  [`TECHNICAL_BRIEF_FOR_CLAUDE_CODE.md`](TECHNICAL_BRIEF_FOR_CLAUDE_CODE.md)
    --- implementation expectations and working method.
6.  [`VISUAL_REFERENCES.md`](VISUAL_REFERENCES.md) --- image references
    and asset guidance.

## Non-goals for the first demo

-   No user accounts.
-   No server-side save system.
-   No multiplayer or leaderboards.
-   No real operating-system integration.
-   No actual execution of uploaded files.
-   No full campaign or elaborate story.
-   No huge content catalogue.
-   No mobile-first interface.

## Design principle

The desktop is the game's identity, not a decorative skin. However, the
game must remain readable and comfortable to use. Reproduce the look and
feel of Windows 98 without reproducing its usability problems.

## Definition of a successful first demo

A new player should be able to: 1. Understand the premise within 30
seconds. 2. Process several files manually without instructions. 3. Earn
money and buy at least one upgrade. 4. Notice that the upgrade changes
the experience. 5. Understand that automation will become available
later. 6. Want to continue for another few minutes.

If the core loop is not fun, revise it before adding more systems.
