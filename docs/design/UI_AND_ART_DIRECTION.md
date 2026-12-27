# UI and Art Direction --- Faithful Windows 98

## 1. Direction

The game should look like a lovingly recreated Windows 98 desktop, not a
modern dashboard with retro colours.

The visual reference is late-1990s Windows desktop software: - Grey
window chrome. - Deep blue active title bars. - Raised and sunken
borders. - Square system buttons. - Classic desktop icons. - Start
button and taskbar. - Small system fonts. - Simple menus, toolbars, and
dialog boxes.

Do not use: - Modern rounded cards. - Glassmorphism. - Large modern
typography. - Gradient-heavy contemporary UI. - Smooth mobile-app style
transitions. - Windows 11 visual language.

## 2. Core desktop layout

### Desktop layer

-   Wallpaper: classic Windows 98-era blue/green abstract or simple
    corporate wallpaper.
-   Desktop icons arranged in a left-side grid.
-   Icons can be double-clicked to open applications.
-   Right-click context menu is a later enhancement.

### Window manager

Every application window should support: - Dragging by title bar. -
Minimize. - Maximize / restore. - Close. - Focus and z-order. - Taskbar
representation. - Restore by clicking its taskbar item.

For keyboard and accessibility support, provide sensible focus states
and keyboard-operable controls.

### Taskbar

-   Start button on the left.
-   Open application buttons.
-   System tray on the right.
-   Clock.
-   Optional sound / status icons.

### Start menu

A compact Windows 98-inspired menu with links to the main applications
and a Shut Down option. "Shut Down" can initially open a humorous
confirmation dialog rather than actually closing the game.

## 3. Applications

  Application       MVP status            Purpose
  ----------------- --------------------- ----------------------------
  File Inspector    Required              Process one file at a time
  My Computer       Placeholder / later   Hardware and machines
  Task Manager      Optional              Processing stats
  Outlook Express   Optional              Missions and narrative
  Rule Manager      Later                 Player-authored automation
  Control Panel     Later                 Settings and upgrades
  File Explorer     Later                 Browse file queue
  Recycle Bin       Later                 Deleted file flavour

Keep the desktop visually populated, but do not make placeholder icons
misleading. Mark unavailable applications clearly or show a believable
"Not installed" dialog.

## 4. File Inspector window

Suggested layout: - Title bar: `FILE INSPECTOR 1.0` - Toolbar: Back /
Next / Properties, if useful. - Filename and extension. - File path. -
File size. - Detected anomaly panel. - Short plain-language
explanation. - Three clear actions: VALIDATE, CORRECT, DELETE. - Status
line at the bottom.

The file must be readable at a glance. Do not bury the anomaly in tiny
text.

## 5. Suggested palette

These are starting points, not a rigid theme library:

  Use                       Colour
  ------------------------- -----------
  Classic window grey       `#C0C0C0`
  Light highlight           `#FFFFFF`
  Mid grey                  `#DFDFDF`
  Dark shadow               `#808080`
  Deep shadow               `#404040`
  Active title bar          `#000080`
  Active title highlight    `#1084D0`
  Desktop teal (optional)   `#008080`
  Text                      `#000000`

Use classic bevels and borders to create the raised/sunken appearance.

## 6. Typography

-   Prefer a period-appropriate system font stack.
-   Use small, compact UI text.
-   Avoid oversized headings inside application windows.
-   Preserve readability; do not make text microscopic for the sake of
    authenticity.

Potential CSS stack: `Tahoma, "MS Sans Serif", Arial, sans-serif`

If a legally usable font asset is chosen, document its licence and
include attribution where required.

## 7. Interaction details

-   Double-click desktop icons to open.
-   Single-click taskbar item to focus/restore.
-   Window controls behave consistently.
-   Dialogs should be modal only when necessary.
-   Do not let draggable windows cover essential game progress
    permanently.
-   Provide a way to restore a useful default layout.
-   Respect browser viewport boundaries.

## 8. Sound

Optional, with a master mute: - Startup sound. - Window open / close. -
Error notification. - Message received. - File processed. - Upgrade
purchased.

Use original sounds or properly licensed assets. Do not assume that
classic Windows sound files can be redistributed freely.

## 9. Reference fidelity versus usability

The visual language should be faithful, but the game should remain
comfortable: - Scale the desktop to the available viewport. - Avoid tiny
hit targets. - Keep the main File Inspector easy to find. - Use tooltips
for unfamiliar actions. - Make the game usable without sound. - Do not
require pixel-perfect dragging.
