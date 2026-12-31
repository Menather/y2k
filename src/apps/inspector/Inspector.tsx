import { useEffect, useRef } from "react";
import {
  analysisMessage, analysisMs, currentFile, decide, feedbackMessage, filesIn, nextFile, openFile, searchMs, stopSearch, suggestedAction, summary,
  type FileAction, type GameState,
} from "../../game";
import type { ContentProps } from "../../desktop/types";
import { count, fill, inspectorText as t } from "../../text";
import { usePhone } from "../../phone";
import { act, useGame, useGameClock } from "../session";
import { Tabs, useTab } from "../Tabs";
import { Button, keyOf, plain } from "./Button";
import { FileIcon } from "./FileIcon";
import { ResultIcon, TipIcon } from "./icons";
import "./inspector.css";
import { FilePreview } from "./Preview";
import { canBuyHere, Upgrades } from "./Upgrades";

const ACTIONS: FileAction[] = ["validate", "correct", "delete"];

export function Inspector({ open }: ContentProps) {
  const game = useGame();
  useGameClock();
  const finished = game.phase === "finished";
  // Après le dernier fichier, le même bouton mène au bilan.
  // Un dossier fini ramène à l'explorateur, pour choisir la suite, même pendant une recherche.
  const folderDone = game.phase === "waiting" && nextFile(game) === null;
  const next = finished
    ? { label: t.report, run: () => open("report") }
    : folderDone
      ? { label: t.explorer, run: () => { act(stopSearch); open("explorer"); } }
      : { label: t.next, run: () => act((current) => openFile(current)) };
  const latestNext = useRef(next);
  latestNext.current = next;
  const root = useRef<HTMLDivElement>(null);
  const suggested = suggestedAction(game);
  const { remaining } = summary(game);
  // Sur téléphone, le fichier et les améliorations ont chacun leur onglet.
  const phone = usePhone();
  const tab = useTab("inspector");

  // Les lettres soulignées marchent partout dans la fenêtre, barre de titre comprise.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      if (!root.current?.closest("[role=dialog]")?.contains(event.target as Node)) return;
      const key = event.key.toLowerCase();
      const action = ACTIONS.find((candidate) => keyOf(t.actions[candidate]) === key);
      if (action) act((current) => decide(current, action));
      else if (key === keyOf(latestNext.current.label)) latestNext.current.run();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
    {phone && <Tabs app="inspector" tabs={[{ id: "file" }, { id: "upgrades", signal: canBuyHere(game) }]} />}
    <div className="inspector" ref={root} tabIndex={-1} data-autofocus>
      <div className="inspector-columns">
        {(!phone || tab === "file") && <div className="inspector-main">
          <FileDetails game={game} />
          <FilePreview game={game} />
          <Analysis game={game} suggested={suggested} />
          <div className="inspector-actions">
            {ACTIONS.map((action) => (
              <Button
                key={action}
                guide={action}
                label={t.actions[action]}
                className={action === suggested ? "suggested" : undefined}
                disabled={game.phase !== "deciding"}
                onClick={() => act((current) => decide(current, action))}
              />
            ))}
          </div>
          <div className="inspector-next">
            <Feedback game={game} suggested={suggested} />
            <Button guide="next" label={next.label} disabled={game.phase !== "waiting" && !finished} onClick={next.run} />
          </div>
        </div>}
        {(!phone || tab === "upgrades") && <Upgrades game={game} open={open} />}
      </div>
      <div className="inspector-status">
        <span className="inspector-processed">{fill(t.processed, { count: count(game.processed) })}</span>
        <span>{fill(t.remaining, { count: count(remaining) })}</span>
        <span className="inspector-money">{fill(t.money, { money: count(game.money) })}</span>
      </div>
    </div>
    </>
  );
}

function FileDetails({ game }: { game: GameState }) {
  const file = currentFile(game);
  return (
    <div className="inspector-file">
      <FileIcon extension={file?.extension} />
      <div>
        <p className="inspector-name">
          {file?.copyOf && game.phase === "deciding" ? <mark>{file.name}</mark> : file?.name ?? t.noFile}
        </p>
        {file && (
          <dl>
            <dt>{t.type}</dt>
            <dd>{t.types[file.extension]}</dd>
            <dt>{t.size}</dt>
            <dd>{fill(t.sizeValue, { size: count(file.sizeKb) })}</dd>
            <dt>{t.path}</dt>
            <dd>{file.path}</dd>
          </dl>
        )}
      </div>
    </div>
  );
}

function Analysis({ game, suggested }: { game: GameState; suggested: FileAction | null }) {
  const file = currentFile(game);
  const message = file && analysisMessage(file, game.done);
  const analyzing = game.phase === "analyzing";
  const searching = game.searchLeftMs > 0;
  const done = analyzing ? 1 - game.analysisLeftMs / analysisMs(game) : searching ? 1 - game.searchLeftMs / searchMs(game) : 0;
  return (
    <section className="inspector-analysis sunken" data-guide="analysis" aria-label={t.analysis} aria-live="polite">
      {(analyzing || searching) && (
        <>
          <p>{searching ? t.searching : t.analyzing}</p>
          <div className="inspector-progress sunken" aria-hidden="true">
            <div style={{ clipPath: `inset(0 ${100 - done * 100}% 0 0)` }} />
          </div>
        </>
      )}
      {game.phase === "deciding" && file && message && (
        <div className="inspector-found">
          <ResultIcon problem={file.problem} />
          <div>
            <p className="inspector-result">{message.result}</p>
            <p className="inspector-detail">{message.detail}</p>
            {suggested && <p>{fill(t.recommended, { action: plain(t.actions[suggested]) })}</p>}
          </div>
        </div>
      )}
      {game.phase === "waiting" && nextFile(game) !== null && <p>{t.ready}</p>}
      {game.phase === "waiting" && !searching && nextFile(game) === null && (
        <div>
          <p className="inspector-result">{t.folderDone}</p>
          <p>{t.folderDoneDetail}</p>
        </div>
      )}
      {game.phase === "finished" && <p className="inspector-result">{fill(t.finished, { count: count(filesIn(game.disk)) })}</p>}
    </section>
  );
}

/** La réponse à la dernière décision. Avec le bouton conseillé, un conseil la remplace si le fichier a un problème. */
function Feedback({ game, suggested }: { game: GameState; suggested: FileAction | null }) {
  const problem = currentFile(game)?.problem;
  if (suggested && problem && problem !== "none") {
    return <p className="inspector-feedback inspector-tip"><TipIcon /><span>{t.tip} {t.tips[problem]}</span></p>;
  }
  const decision = game.lastDecision;
  return (
    <p className="inspector-feedback" role="status">
      {decision && (
        <span>
          <b className={decision.right ? "right" : "wrong"}>{fill(t.earned, { reward: String(decision.reward) })}</b>{" "}
          {feedbackMessage(game)}
        </span>
      )}
    </p>
  );
}
