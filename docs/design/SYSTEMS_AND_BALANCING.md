# Systems and Balancing

This document defines the first-pass game systems. Values are tuning
hypotheses, not final balance.

## 1. Two core currencies / counters

### Processed files

-   Main campaign progression.
-   Increases only when a file is completed.
-   The full campaign target is 1,000,000.
-   The MVP can use a much smaller demo target.

### Budget

-   Earned by processing files.
-   Spent on hardware, software, and automation.
-   Never subtract money as a punishment in the relaxed design.

Do not add a separate reputation currency unless playtesting
demonstrates a real need.

## 2. File data model

Suggested TypeScript model:

``` ts
type FileAction = "validate" | "correct" | "delete";

interface GameFile {
  id: number;
  name: string;
  extension: string;
  sizeKb: number;
  difficulty: number;
  anomaly: string | null;
  correctAction: FileAction;
  reward: number;
  status: "pending" | "processed";
}
```

The game does not need to instantiate one million file objects. Use
aggregate counts and deterministic/procedural generation. Only
instantiate the currently visible file and a small queue.

## 3. Initial file families

  Extension   Example anomaly
  ----------- ---------------------------
  TXT         Invalid characters
  JPG         Corrupted metadata
  DOC         Missing font
  XLS         Two-digit year / Y2K date

Later families: ZIP, EXE, DLL, DAT.

## 4. Actions and rewards

Actions: - Validate. - Correct. - Delete.

A correct action grants the file's normal reward. A wrong action should
not remove money or campaign progress. For early playtests, use a small
consolation reward and a gentle explanatory message.

First-pass reward bands: - Easy file: \$1--\$3. - Medium file:
\$3--\$6. - Difficult file: \$6--\$12.

Do not balance by file difficulty alone. Reward should account for how
long the file takes to inspect and process.

## 5. Upgrade pricing

A possible starting cost curve:

`cost(level) = ceil(baseCost * growthFactor ** level)`

Try a growth factor between 1.4 and 1.7. Tune it from observed player
income and purchase timing.

Example with base cost \$10 and growth 1.55: - Level 0: \$10 - Level 1:
\$16 - Level 2: \$25 - Level 3: \$37 - Level 4: \$58

Avoid upgrades that only increase a hidden number. Every purchase should
have a visible and understandable effect.

## 6. Upgrade families

### Hardware

-   Better mouse: faster manual interaction or a small manual reward
    bonus.
-   CPU: faster automatic processing.
-   RAM: more concurrent tasks.
-   Storage: larger queue capacity.
-   Additional PC: another processing unit.
-   Dedicated server: high-throughput automation.

### Software

-   File Inspector: faster analysis.
-   Antivirus: detect suspicious executables.
-   Archive utility: unlock ZIP processing.
-   Spreadsheet utility: unlock advanced XLS handling.
-   Recovery utility: unlock damaged-file repair.

### Automation

-   Batch scripts: first simple rules.
-   Visual Basic tools: multiple conditions.
-   Scheduler: continuous processing.
-   Rule Manager Pro: priorities and exceptions.
-   Multi-threading: concurrent jobs.
-   Network processing: share work across machines.

Office cosmetics and comfort upgrades can come later. They should not
compete with core productivity upgrades in the MVP.

## 7. Automation rules

Suggested model:

``` ts
type RuleAction = "validate" | "correct" | "delete";

interface ProcessingRule {
  id: number;
  name: string;
  enabled: boolean;
  priority: number;
  conditions: {
    extension?: string;
    anomaly?: string;
    minSizeKb?: number;
    maxSizeKb?: number;
  };
  action: RuleAction;
}
```

Initial rule evaluation: 1. Sort enabled rules by priority. 2. Evaluate
each rule against the file. 3. Apply the first matching rule. 4. If no
rule matches, leave the file for manual inspection.

Later, support AND / OR groups, exceptions, and more attributes.

Rules should be understandable and predictable. Provide a clear
explanation of why a rule matched a file.

## 8. Processing capacity

Each processing unit can have: - Processing speed. - Concurrent task
limit. - Queue capacity. - Supported file families / software
capabilities.

Do not simulate each operation in a heavy per-file loop. Use aggregate
throughput calculations and small representative queues.

## 9. Offline progress

Not required for the first demo.

Later: - Calculate elapsed time from the last saved timestamp. - Cap
offline progress (initial proposal: 8 hours). - Respect installed
machines, unlocked software, active rules, and queue capacity. - Show a
summary when the player returns. - Avoid granting production for systems
that were not yet unlocked.

## 10. Campaign pacing

Full campaign target: 1,000,000 files.

Suggested cumulative milestones: - 1,000 - 10,000 - 50,000 - 150,000 -
350,000 - 600,000 - 900,000 - 1,000,000

The chapter pacing and economy must be tuned together. Do not hardcode a
six-hour completion promise until tested.

## 11. Balancing instrumentation

During development, expose a debug panel or console output for: - Files
processed per minute. - Average reward per file. - Time to afford next
upgrade. - Manual versus automatic share. - Queue size. - Rule match
rate. - Time to each milestone.

The most useful early metric is **time to next meaningful upgrade**. If
the player waits too long, the game feels stalled. If upgrades arrive
constantly, purchases lose meaning.

## 12. Balance targets for the first demo

Use these as playtest questions rather than fixed requirements: - First
file processed within 30 seconds. - First upgrade purchased within 2--4
minutes. - Player notices the upgrade effect immediately. - The next
goal is obvious. - A 5--10 minute session feels complete but leaves a
clear reason to return.
