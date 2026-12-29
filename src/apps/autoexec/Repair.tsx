import { blockOrder, canEdit, placeBlock, type GameState, type ScriptId } from "../../game";
import { moveFocus } from "../../desktop/Menu";
import { autoexecText as t, fill } from "../../text";
import { act } from "../session";
import { Button } from "../inspector/Button";

/** Le script à réparer, puis une rangée de blocs par trou. */
export function Repair({ game, id }: { game: GameState; id: ScriptId }) {
  const { lines, blocks } = t.scripts[id];
  const script = game.scripts[id]!;
  const editable = canEdit(game, id);
  return (
    <div className="repair">
      <pre className="repair-code sunken" tabIndex={0}>
        {lines.map((line, index) => (
          <div key={index}>
            {line.split(/(\[\d\])/).map((part, at) => {
              const hole = Number(/^\[(\d)\]$/.exec(part)?.[1]) - 1;
              if (Number.isNaN(hole)) return part;
              const block = script.blocks[hole];
              const number = String(hole + 1);
              return block === null
                ? <b key={at} className="hole" aria-label={fill(t.hole, { number })}>{number}</b>
                : <b key={at} className="hole filled">{blocks[hole][block]}</b>;
            })}
          </div>
        ))}
      </pre>
      <div className="repair-blocks" data-guide="blocks">
        {blocks.map((choices, hole) => {
          const label = fill(t.block, { number: String(hole + 1) });
          return (
            <div
              key={hole}
              role="group"
              aria-label={label}
              onKeyDown={(event) => {
                const key = { ArrowRight: "ArrowDown", ArrowLeft: "ArrowUp" }[event.key];
                if (key && moveFocus(key, event.currentTarget)) event.preventDefault();
              }}
            >
              <b>{label}</b>
              {blockOrder(game.seed, id, hole).map((block) => (
                <Button
                  key={block}
                  label={choices[block]}
                  className={script.blocks[hole] === block ? "pressed" : undefined}
                  pressed={script.blocks[hole] === block}
                  disabled={!editable || script.refused[hole].includes(block)}
                  onClick={() => act((current) => placeBlock(current, id, hole, block))}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
