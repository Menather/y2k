import data from "../../data/balance.json";

export type FileAction = "validate" | "correct" | "delete";
export type Extension = keyof typeof data.families;
export type Problem = "none" | "twoDigitYear" | "damaged" | "duplicate" | "formatting" | "metadata" | "header";
/** Les améliorations de File Inspector, puis celles d'AutoExec 2000. */
export type InspectorUpgradeId = "ram" | "inspector" | "mouse";
export type AutoUpgradeId =
  | "turbo" | "cpu1" | "fan" | "cpu2" | "fastTxt" | "fastJpg" | "fastXls" | "fastDoc" | "glasses" | "lamp" | "subfolders" | "secondScript"
  | "cord" | "alphabet" | "coffee" | "fastZip" | "defrag" | "blackWhite" | "cooling" | "abacus" | "monitor" | "thirdScript" | "margins" | "overclock"
  | "vacuum" | "generator" | "cpu3" | "chair";
export type UpgradeId = InspectorUpgradeId | AutoUpgradeId;
export type ScriptId = "txt" | "doc" | "xls" | "jpg" | "duplicates" | "approval" | "zip";
/** 0 pour le disque C: du tutoriel, puis les disques du jeu, dans l'ordre de data/balance.json. */
export type Disk = number;

export interface Family {
  weight: number;
  reward: [number, number];
  sizeKb: [number, number];
  problems: Problem[];
}

export interface Upgrade<Id extends UpgradeId = UpgradeId> {
  id: Id;
  cost: number;
  analysisMs?: number;
  highlightAction?: boolean;
  autoOpenNext?: boolean;
  /** Gain de vitesse des scripts, qui se multiplie avec les autres : 0.25 pour « 25% faster ». */
  faster?: number;
  /** Le gain ne vaut que pour ce type de fichier. */
  extension?: Extension;
  /** Même gain, pour l'analyse d'un fichier ouvert à la main. */
  analysisFaster?: number;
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
    /** Part des fichiers sur lesquels un script plante : ils restent à traiter à la main. */
    crashShare: number;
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
}

// TypeScript lit les valeurs d'un JSON comme de simples chaînes : on précise ici leur vrai type.
export const balance = data as unknown as Balance;
