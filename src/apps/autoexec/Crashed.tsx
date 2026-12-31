import { crashedLeft, fileAt, type GameState } from "../../game";
import { moveFocus } from "../../desktop/Menu";
import { autoexecText as t } from "../../text";
import { FileIcon } from "../inspector/FileIcon";

/** Les fichiers sur lesquels un script a planté. En choisir un l'ouvre dans File Inspector. */
export function Crashed({ game, choose }: { game: GameState; choose: (id: number) => void }) {
  const left = crashedLeft(game);
  return (
    <div className="folders crashed sunken">
      <div className="folders-row folders-header" aria-hidden="true">{Object.values(t.crashColumns).map((name) => <span key={name}>{name}</span>)}</div>
      {left.length === 0 && <p>{t.noCrash}</p>}
      <div
        role="group"
        aria-label={t.crashedTitle}
        onKeyDown={(event) => {
          if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
        }}
      >
        {left.map((id) => {
          const file = fileAt(game.seed, id);
          return (
            <button key={id} type="button" className="folders-row" onClick={() => choose(id)}>
              <span><FileIcon extension={file.extension} size={20} />{file.name}</span>
              <span>{file.path}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
