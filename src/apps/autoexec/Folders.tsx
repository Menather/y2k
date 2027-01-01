import { filesLeft, foldersOf, type GameState } from "../../game";
import { moveFocus } from "../../desktop/Menu";
import { count } from "../../text";
import { FolderIcon } from "../explorer/icons";

interface Props {
  game: GameState;
  title: string;
  columns: Record<string, string>;
  allowed: (path: string) => boolean;
  /** Nombre de fichiers que le travail à lancer y trouverait. */
  found: (path: string) => number;
  folder: string | null;
  choose: (path: string) => void;
}

/** Choix du dossier à confier à un script ou à un stagiaire. */
export function Folders({ game, title, columns, allowed, found: foundIn, folder, choose }: Props) {
  return (
    <div className="folders sunken">
      <div className="folders-row folders-header" aria-hidden="true">{Object.values(columns).map((name) => <span key={name}>{name}</span>)}</div>
      <div
        role="group"
        aria-label={title}
        onKeyDown={(event) => {
          if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
        }}
      >
        {foldersOf(game.disk).filter(({ path }) => allowed(path)).map(({ path, files }) => {
          const found = foundIn(path);
          return (
            <button
              key={path}
              type="button"
              className={`folders-row${found ? "" : " empty"}${files.length ? "" : " department"}`}
              aria-current={path === folder || undefined}
              // Le clavier arrive sur le dossier déjà choisi.
              ref={path === folder ? (row) => { if (row && !row.parentElement!.contains(document.activeElement)) row.focus(); } : undefined}
              onClick={() => choose(path)}
            >
              <span><FolderIcon open={path === folder} />{path}</span>
              <span>{count(found)}</span>
              <span>{count(filesLeft(game.done, path))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
