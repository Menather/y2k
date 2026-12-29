import { canChoose, filesLeft, foldersOf, targetsLeft, type GameState, type ScriptId } from "../../game";
import { moveFocus } from "../../desktop/Menu";
import { autoexecText as t, count } from "../../text";
import { FolderIcon } from "../explorer/icons";

/** Choix du dossier, avec ce que le script y trouverait. */
export function Folders({ game, id, folder, choose }: { game: GameState; id: ScriptId; folder: string; choose: (path: string) => void }) {
  return (
    <div className="folders sunken">
      <div className="folders-row folders-header" aria-hidden="true">{Object.values(t.columns).map((name) => <span key={name}>{name}</span>)}</div>
      <div
        role="group"
        aria-label={t.pickFolder}
        onKeyDown={(event) => {
          if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
        }}
      >
        {foldersOf(game.disk).filter(({ path }) => canChoose(game, path)).map(({ path, files }) => {
          const found = targetsLeft(game, id, path);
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
