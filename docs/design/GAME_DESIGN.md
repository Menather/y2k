# Game Design --- Y2K: The Million File Project

## 1. High concept

**December 1999.** A company has hired the player to inspect, repair,
validate, and sort one million computer files before the year 2000.

The job is repetitive, the computer is old, the salary is poor, and
management is spectacularly unhelpful. The player starts by handling
files one at a time and gradually builds an automated processing
operation.

The humour should be delivered with a straight face. The company treats
meaningless administrative work as a matter of global importance.

## 2. Pillars

### A. Satisfying repetition

Each manual file should have a clear beginning, a readable problem, a
decision, and a reward. Processing must feel tactile and quick.

### B. Visible technological growth

The player's workstation evolves from a humble late-1990s PC into a
small processing network. Upgrades must have visible and understandable
effects.

### C. Player-authored automation

Automation is not just a passive multiplier. The player creates rules
based on file properties and anomalies, then watches those rules process
matching files.

### D. Windows 98 as the game's identity

The player inhabits a simulated retro desktop. Applications are
represented as desktop windows, with a taskbar, Start menu, icons,
dialogs, and classic controls.

### E. Relaxed workplace comedy

No hard failure, no lost campaign progress, and no punishing mistakes.
The player is here to enjoy the absurdity and the incremental
progression.

## 3. Core loop

1.  A file arrives in the work queue.
2.  The player opens it in File Inspector.
3.  The player examines its extension, size, metadata, and detected
    anomaly.
4.  The player chooses an action: Validate, Correct, or Delete.
5.  The game awards money and increments the processed-file total.
6.  The player spends money on hardware, software, and automation
    capabilities.
7.  New file types and rules become available.
8.  The player gradually replaces manual work with configured
    automation.

Manual clicking is an accelerator and a learning mechanic, not a
permanent requirement. The game should eventually run without constant
input.

## 4. File processing

Each file has: - Unique ID. - Filename. - Extension / file family. -
File size. - Difficulty. - Zero or one primary anomaly in the first
demo. - Correct action. - Reward value. - Processing status.

### Initial file families

  Extension   Example problem                      Suggested correct action
  ----------- ------------------------------------ --------------------------
  TXT         No anomaly / malformed characters    Validate / Correct
  JPG         Damaged image metadata               Correct
  DOC         Missing font or invalid formatting   Correct
  XLS         Two-digit year / Y2K date risk       Correct
  ZIP         Damaged archive header               Correct
  EXE         Unknown executable signature         Quarantine or Delete

For the first demo, implement only 3--4 families and 2--3 anomaly types.
Keep the content readable and funny rather than technically exhaustive.

### Player actions

-   **Validate:** file is already acceptable.
-   **Correct:** repair a detected issue.
-   **Delete:** remove a redundant, useless, or unsafe file.

The game should communicate the likely correct action. Incorrect choices
should not create a hard penalty. For the demo, either award a smaller
reward or show a gentle explanatory message. Do not subtract money or
remove progress.

## 5. Campaign

The full game has one central objective: process **1,000,000 files**.

The campaign is set in December 1999 and is divided into narrative
milestones. The calendar is a narrative device, not a hard real-time
deadline.

Proposed chapter milestones:

  Chapter                 Cumulative files Theme
  --------------------- ------------------ ----------------------------------
  First Day                          1,000 Learn the job
  Getting Serious                   10,000 First meaningful upgrades
  The Automation                    50,000 Build first rules
  The Network                      150,000 Multiple computers
  Corporate Expansion              350,000 More file families and contracts
  The Final Audit                  600,000 Complex rules and audits
  Millennium Panic                 900,000 Management panic
  December 31st                  1,000,000 Finish the contract

The first demo should not implement all chapters. Use a simple milestone
or progress bar to foreshadow the campaign.

## 6. Tone and writing

The humour is dry, understated, and corporate. Avoid constant jokes,
memes, or wacky dialogue.

Examples: - "Congratulations. Your productivity has increased by 4%.
Your salary remains unchanged." - "The IT department has asked you to
contact the IT department." - "Windows Update is ready. Estimated
completion time: 47 minutes." - "Your manager has scheduled a meeting to
discuss why the meeting was not necessary." - "This file is marked
FINAL_FINAL_REALLY_FINAL_v7.doc."

The player is an ordinary employee. The company behaves as if file
processing is a matter of national security.

## 7. Progression

The player progresses through three overlapping stages:

### Stage 1 --- Manual work

-   One file at a time.
-   Basic inspection and decisions.
-   Small cash rewards.
-   First hardware purchase.

### Stage 2 --- Better tools

-   Faster inspection.
-   More file types.
-   Batch analysis or specialist software.
-   First simple rules.

### Stage 3 --- Automation and infrastructure

-   Rule priorities and multiple conditions.
-   Multiple computers.
-   Processing queues.
-   Offline progress.
-   Large throughput.

The first demo only needs to reach the beginning of Stage 2 and tease
Stage 3.

## 8. Success and failure philosophy

There is no game over. No permanent loss. No punishment that makes a
player regret experimenting.

The challenge comes from choosing what to upgrade, deciding which rules
to automate, and making the system more efficient.

## 9. Longer-term content

Potential later additions: - More file families and anomalies. -
Contracts and side objectives. - Office upgrades and coworkers. - Emails
and narrative events. - Multiple computers and servers. - Advanced rule
editor with AND / OR conditions. - Offline progress. - Achievements. -
The Y2K midnight finale. - Post-campaign endless contracts.
