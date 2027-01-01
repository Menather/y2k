import data from "../../data/balance.json";

export type FileAction = "validate" | "correct" | "delete";
export type Extension = keyof typeof data.families;
export type Problem = "none" | "twoDigitYear" | "damaged" | "duplicate" | "formatting" | "metadata" | "header" | "expired" | "untrusted" | "dependency"
  | "misnamed" | "empty" | "unknown";
/** Les améliorations du travail à la main, dans File Inspector, puis celles des scripts, dans AutoExec 2000. */
export type InspectorUpgradeId = "ram" | "inspector" | "mouse" | ManualUpgradeId;
export type ManualUpgradeId = "glasses" | "lamp" | "retriever" | "coffee" | "biscuits" | "monitor" | "chair" | "scooter"
  | "overtime" | "gloves" | "apron" | "ribbon" | "certificate" | "violinist" | "limited"
  | "cards" | "cushion" | "accent" | "waxSeal" | "photo" | "waitingList" | "monocle"
  | "fanClub" | "chandelier" | "butler" | "marbleDesk" | "rope" | "street"
  | "carpet" | "arms" | "perfume" | "bodyguard" | "paparazzi" | "statue"
  | "crown" | "biography" | "postage" | "fountain" | "orchestra" | "museum"
  | "autograph" | "waxFigure" | "anthem" | "parade" | "bridge" | "planet"
  | "holiday" | "constellation" | "timeZone" | "themePark" | "element" | "weekday"
  | "season" | "newLetter" | "newColor" | "ocean" | "law" | "millennium";
export type AutoUpgradeId =
  | "turbo" | "cpu1" | "fan" | "cpu2" | "fastTxt" | "fastJpg" | "fastXls" | "fastDoc" | "subfolders" | "secondScript"
  | "cord" | "alphabet" | "fastZip" | "defrag" | "blackWhite" | "cooling" | "abacus" | "thirdScript" | "margins" | "overclock"
  | "vacuum" | "generator" | "cpu3"
  | "stripes" | "reading" | "cables" | "sky" | "fourthScript" | "stamp" | "poster" | "rounding" | "summary" | "dust" | "shoehorn" | "pen"
  | "tailwind" | "spaces" | "bouncer" | "motor" | "staples" | "cpu4"
  | "wax" | "telegram" | "downhill" | "thumbnails" | "libraryCard" | "flash" | "decimals" | "window" | "shredder" | "strap" | "elastic"
  | "librarian" | "wristband" | "signer" | "fifthScript" | "smallFont" | "glue" | "carpool" | "cpu5"
  | "slippers" | "vowels" | "sunglasses" | "revolving" | "fingers" | "paperKnife" | "crowbar" | "guestBook" | "ladder" | "sixthScript"
  | "labelMaker" | "iceRink" | "magnifier" | "express" | "tinOpener" | "snifferDog" | "elevator" | "fortune" | "loudClock" | "cpu6"
  | "abbreviations" | "schedule" | "groupPhoto" | "estimates" | "fireDrill" | "lastPage" | "seventhScript" | "heavyAccountant" | "bobsleigh"
  | "lieDetector" | "trolley" | "openPlan" | "stickers" | "corridor" | "pistol" | "cpu7"
  | "shorthand" | "conveyor" | "passport" | "calculator" | "trampoline" | "speedReading" | "rowing" | "grease" | "walkway"
  | "fingerprints" | "apprentice" | "showers" | "xray" | "airplanes" | "metronome" | "cpu8"
  | "initials" | "zipLine" | "blink" | "pie" | "espresso" | "spoilers" | "slide" | "suitcase" | "hats"
  | "handshake" | "bookmarks" | "wheelbarrow" | "rod" | "dominoes" | "drum" | "cpu9"
  | "silentLetters" | "dumbwaiter" | "squint" | "toes" | "cannon" | "lastWord" | "skis" | "origami" | "chauffeur"
  | "knock" | "dustJackets" | "baton" | "stethoscope" | "escalator" | "windUp" | "cpu10"
  | "telepathy" | "champagne" | "redEye" | "thumb" | "catapult" | "yesNo" | "pogo" | "corset" | "greenLights"
  | "diplomatic" | "overdue" | "magnet" | "coin" | "overtaking" | "hourglass" | "cpu11";
/** Les stagiaires, et leurs améliorations, vendues dans leur discussion. Chacun a les siennes. */
export type InternId = "first" | "second" | "third" | "fourth" | "fifth" | "sixth" | "seventh";
export type InternUpgradeId = "typing" | "badge" | "drink" | "headphones" | "busPass" | "lunch" | "promise" | "letter" | "senior"
  | "initiative" | "secondMouse" | "floorPlan" | "wheels" | "compass" | "shortTie" | "arrows" | "sleepingBag" | "skates" | "deskPlant" | "firePole" | "month" | "memory"
  | "highlighters" | "calendar" | "secondPhone" | "masterKey" | "jobTitle" | "management"
  | "largeFont" | "tea" | "typewriter" | "blueprints" | "shortLetters" | "addressBook"
  | "whistle" | "runningShoes" | "proteinBars" | "scoreboard" | "teamBus" | "trophy"
  | "tarot" | "crystalBall" | "incense" | "horoscopes" | "pendulum" | "thirdEye"
  | "tinfoil" | "secretMap" | "cans" | "codeName" | "tunnel" | "bunker"
  | "tennisBall" | "lamppost" | "treats" | "necktie" | "squeakyMouse" | "leash"
  | "partyHat" | "resolutions" | "farewellDate" | "countdown" | "almanac" | "parachute" | "earmuffs";
export type UpgradeId = InspectorUpgradeId | AutoUpgradeId;
export type ScriptId = "txt" | "doc" | "xls" | "jpg" | "duplicates" | "approval" | "zip" | "exe" | "dll" | "dat";
/** 0 pour le disque C: du tutoriel, puis les disques du jeu, dans l'ordre de data/balance.json. */
export type Disk = number;

export interface Family {
  weight: number;
  reward: [number, number];
  sizeKb: [number, number];
  /** Les problèmes à corriger. */
  problems: Problem[];
  /** Le problème d'un fichier à supprimer sans qu'il soit une copie. */
  unwanted?: Problem;
  /** Ce qu'aucun script ne reconnaît : un fichier à valider, seulement à la main. */
  puzzling?: Problem;
}

export interface Upgrade<Id extends UpgradeId = UpgradeId> {
  id: Id;
  cost: number;
  analysisMs?: number;
  highlightAction?: boolean;
  autoOpenNext?: boolean;
  /** Durée de la recherche d'un autre dossier, une fois le dossier fini. */
  searchMs?: number;
  /** Gain de vitesse des scripts, qui se multiplie avec les autres : 0.25 pour « 25% faster ». */
  faster?: number;
  /** Le gain ne vaut que pour ce type de fichier. */
  extension?: Extension;
  /** Gain de vitesse de même sorte, pour l'analyse d'un fichier ouvert à la main. */
  analysisFaster?: number;
  /** Part de paie en plus pour une bonne décision à la main, qui se multiplie avec les autres. */
  handPay?: number;
  /** Un lancement couvre aussi les sous-dossiers. */
  subfolders?: boolean;
  /** Nombre de scripts en même temps. */
  runs?: number;
  /** Premier disque où l'achat est en vente. Sans numéro : dès le premier. */
  disk?: Disk;
}

/** Les fichiers qu'un script sait traiter. Sans extension : tous les types. */
export interface Script {
  id: ScriptId;
  cost: number;
  extension?: Extension;
  problems: Problem[];
  /** Premier disque où le script est en vente. Sans numéro : dès le premier. */
  disk?: Disk;
}

export interface Intern {
  id: InternId;
  cost: number;
  /** Premier disque où il s'embauche. */
  disk: Disk;
  /** Sa vitesse à l'embauche : 0.5, deux fois plus lent que le joueur. */
  speed: number;
  /** Il arrive en sachant chercher son prochain dossier, en autant de temps. */
  searchMs?: number;
  /** Il arrive en sachant prendre un service entier. */
  subfolders?: boolean;
  /** Ses leçons, vendues une par une, dans cet ordre. */
  upgrades: InternUpgrade[];
}

export interface InternUpgrade {
  id: InternUpgradeId;
  cost: number;
  /** Gain de vitesse, qui se multiplie avec les autres. */
  faster?: number;
  /** Il prend un service entier. */
  subfolders?: boolean;
  /** Son dossier fini, il en cherche un autre tout seul, en autant de temps. */
  searchMs?: number;
  /** Premier disque où la leçon est en vente. Sans numéro : dès l'embauche. */
  disk?: Disk;
}

export interface Balance {
  demoFiles: number;
  campaignFiles: number;
  /** Nombre de fichiers traités quand arrive l'annonce du budget d'automatisation. */
  budgetMailAt: number;
  /** Durée de l'écran de démarrage. */
  bootMs: number;
  analysisMs: number;
  wrongReward: number;
  /** Nombre de fichiers de chaque dossier de data/text.json. Les limites tombent entre deux blocs d'actions. */
  folderFiles: number[];
  /** Les fichiers du tutoriel, qui remplissent le premier dossier. */
  opening: { extension: Extension; action: FileAction }[];
  actionBlock: FileAction[];
  families: Record<Extension, Family>;
  upgrades: Upgrade<InspectorUpgradeId>[];
  /** La suite, après le tutoriel : elles se vendent une par une, dans cet ordre. */
  manualUpgrades: Upgrade<ManualUpgradeId>[];
  /** Les disques qui suivent le tutoriel. Chacun a ses dossiers dans data/text.json. */
  disks: {
    files: number;
    /** Un par dossier de data/text.json, avec son type de fichier le plus courant. Des multiples d'un bloc d'actions, sauf le dernier. */
    folders: { files: number; mostly: Extension }[];
    /** Part des fichiers d'un dossier qui ont d'office son type courant. */
    mostlyShare: number;
    /** Poids de chaque type de fichier, hors du type courant. Un type absent n'est pas sur ce disque. */
    weights: Partial<Record<Extension, number>>;
    problems: Partial<Record<Extension, Problem[]>>;
    /** Part des fichiers à valider qu'aucun script ne reconnaît, pour les types qui en ont. */
    puzzlingShare?: number;
    /** Part des fichiers sur lesquels un script plante : ils restent à traiter à la main. */
    crashShare: number;
    /** Un disque lent : chaque fichier y demande d'autant plus de temps aux scripts. 1.5, moitié plus long. Sans numéro : 1. */
    slowness?: number;
  }[];
  autoexec: {
    /** Durée d'un fichier dans un script, selon son type, sans amélioration. */
    fileMs: Record<Extension, number>;
    /** Part de l'argent d'un lancement que garde l'entreprise. */
    fee: number;
    runs: number;
    /** Lignes gardées par le journal. */
    logLines: number;
    scripts: Script[];
    upgrades: Upgrade<AutoUpgradeId>[];
  };
  interns: {
    /** Lignes gardées par une discussion. */
    chatLines: number;
    /** Dans l'ordre des embauches. */
    list: Intern[];
  };
}

// TypeScript lit les valeurs d'un JSON comme de simples chaînes : on précise ici leur vrai type.
export const balance = data as unknown as Balance;
