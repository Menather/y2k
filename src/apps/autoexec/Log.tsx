import { useEffect, useRef } from "react";
import { fileAt, ownRuns, type GameState, type LogEntry } from "../../game";
import { autoexecText as t, count, fill } from "../../text";

const lines = t.logLines;

function lineOf(seed: number, entry: LogEntry): string {
  switch (entry.kind) {
    case "ok": {
      const { name, correctAction, problem, realType } = fileAt(seed, entry.fileId);
      return fill(lines.ok, { file: name, action: problem === "misnamed" ? fill(t.renamed, { type: realType! }) : t.actions[correctAction], reward: String(entry.reward) });
    }
    case "crashed":
    case "skipped": return fill(lines[entry.kind], { file: fileAt(seed, entry.fileId).name });
    case "finished":
    case "stopped": {
      const model = entry.files === 1 ? lines[`${entry.kind}One`] : lines[entry.kind];
      return fill(model, { files: count(entry.files), earned: count(entry.earned), fee: count(entry.fee) });
    }
    default: return lines[entry.kind];
  }
}

/** Le journal d'exécution : les dernières lignes, puis les fichiers en cours. */
export function Log({ game }: { game: GameState }) {
  const box = useRef<HTMLDivElement>(null);
  const runs = ownRuns(game);
  const current = runs.map((run) => run.fileId).join(" ");
  useEffect(() => {
    box.current!.scrollTop = box.current!.scrollHeight;
  }, [game.log, current]);
  return (
    <div className="log sunken" ref={box} role="log" aria-label={t.log} tabIndex={0} data-guide="log">
      {game.log.map((entry, index) => <p key={index}>{lineOf(game.seed, entry)}</p>)}
      {runs.map((run) => <p key={`${run.script} ${run.folder}`}>{fill(lines.current, { file: fileAt(game.seed, run.fileId).name })}</p>)}
    </div>
  );
}
