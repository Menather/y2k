import data from "../../data/balance.json";

export type FileAction = "validate" | "correct" | "delete";
export type Extension = keyof typeof data.families;
export type Problem = "none" | "twoDigitYear" | "damaged" | "duplicate";
export type UpgradeId = "ram" | "inspector" | "mouse";

export interface Family {
  weight: number;
  reward: [number, number];
  sizeKb: [number, number];
  problems: Problem[];
}

export interface Upgrade {
  id: UpgradeId;
  cost: number;
  analysisMs?: number;
  highlightAction?: boolean;
  autoOpenNext?: boolean;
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
  upgrades: Upgrade[];
}

// TypeScript lit les valeurs d'un JSON comme de simples chaînes : on précise ici leur vrai type.
export const balance = data as unknown as Balance;
