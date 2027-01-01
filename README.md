# Y2K: The Million File Project

A tiny Y2K-era office job simulator. Process files, upgrade your beige PC, and automate the world's least urgent emergency.

**Early prototype.** Learn the job on 50 files, then clean ten bigger and bigger disks with scripts that almost work and interns who mostly do. It takes about 5 hours. 50 files will remain.

**[Play in your browser](https://menather.github.io/y2k/)** on a computer, in Chrome, Edge or Firefox. Nothing to install, no account.

![The first day at work: Mr Sylvester greets you in MillenniOS Explorer](docs/screenshots/first-day.png)

![File Inspector, with a file to validate, correct or delete, and the upgrades](docs/screenshots/file-inspector.png)

![AutoExec 2000 running a script on a folder, with the map of its files, the log and the next upgrade for sale](docs/screenshots/autoexec.png)

## Feedback

[Open an issue](https://github.com/Menather/y2k/issues) and tell us what you think. The figures from your Performance Report, at the end of the demo, help us adjust the pace.

## Run it locally

Requires Node.js 22 or later.

    npm ci
    npm run dev

`npm run check` runs the type checker and the tests. `sh tools/publish.sh` builds the game and pushes it to the `gh-pages` branch, which GitHub Pages serves.

Credits: [ASSET_CREDITS.md](ASSET_CREDITS.md). This is an original parody of late-1990s office software, not affiliated with Microsoft.
