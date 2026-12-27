# Prototype MVP --- Public Demo 0.1

## Purpose

The first public demo exists to validate the fun of the core loop. It is
not a miniature version of the entire game.

**Primary question:** Is processing files one at a time, earning money,
buying upgrades, and seeing a retro desktop evolve enjoyable enough to
make players continue?

## Target release

-   Public source repository on GitHub.
-   Public playable demo hosted with GitHub Pages.
-   Desktop browser first.
-   Later, package the polished browser build for itch.io.

## MVP scope

### Must have

1.  Windows 98-inspired desktop.
2.  Start menu and taskbar.
3.  Movable, minimizable, maximizable, closable application windows.
4.  File Inspector application.
5.  A queue of procedurally selected demo files.
6.  Individual file inspection.
7.  Validate / Correct / Delete actions.
8.  Cash reward and processed-file counter.
9.  One or two purchasable upgrades.
10. Local save and load.
11. Basic onboarding message.
12. Clear indication that automation is a future unlock.

### Nice to have, only if cheap

-   Task Manager window with simple stats.
-   Outlook Express with one introductory email.
-   A few Windows-style notification dialogs.
-   Small collection of retro system sounds, with a mute control.

### Explicitly out of scope

-   Full million-file simulation.
-   Full campaign.
-   Full rule editor.
-   Multiple computers.
-   Server infrastructure.
-   Offline progress.
-   User accounts or cloud saves.
-   Mobile layout.
-   Complex event system.
-   Large inventory of upgrades.
-   Real file uploads or execution.

## Suggested first-session flow

1.  Boot screen or brief desktop arrival.
2.  Introductory email or dialog: "Your assignment: process 1,000,000
    files."
3.  File Inspector opens with the first file.
4.  Player processes 5--10 files.
5.  First upgrade becomes affordable.
6.  Upgrade produces a visible effect, such as a faster inspection cycle
    or better manual reward.
7.  A message teases automation: "Management has approved a script
    automation budget. Pending further approval."
8.  Demo ends with a clear "More systems coming" note, without
    pretending the full game exists.

## MVP content budget

-   4 file extensions maximum.
-   3 anomaly types maximum.
-   10--20 filename templates.
-   2--3 upgrades.
-   1 desktop wallpaper.
-   6--9 desktop icons, even if some are "Coming soon".
-   1 introductory email.
-   3--5 short system messages.

## Playtest questions

Ask testers: 1. Did you understand what to do without help? 2. Was
processing a file satisfying? 3. Did you want to buy the first upgrade?
4. Did the upgrade feel meaningful? 5. Did the Windows 98 desktop add to
the experience? 6. At what point did you get bored? 7. What did you
expect to unlock next? 8. Would you play another 10 minutes?

Do not ask only whether they "like the idea". Observe whether they
actually keep playing.

## Release checklist

-   [ ] Works in current desktop Chrome, Firefox, and Edge.
-   [ ] No game-breaking errors after refresh.
-   [ ] Save persists locally.
-   [ ] New player understands the first action.
-   [ ] UI fits common desktop resolutions.
-   [ ] No fake buttons that appear functional but do nothing.
-   [ ] README explains how to run locally.
-   [ ] License and asset credits are included.
-   [ ] Demo is clearly labelled as an early prototype.
-   [ ] Feedback link or GitHub issue link is visible.
