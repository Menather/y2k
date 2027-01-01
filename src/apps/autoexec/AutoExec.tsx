import { useRef, useState } from "react";
import type { ContentProps } from "../../desktop/types";
import { moveFocus } from "../../desktop/Menu";
import {
  answerGuide, balance, buy, buyScript, canBuy, canBuyScript, canChoose, canRun, canSave, countFree, crashedLeft, heldByGuide, isRepaired, isRunning, maxRuns, nextScript, nextUpgrade, openFile, ownRuns, progressOf, runScript, runScripts, saveScript, scriptMs, stopScript,
  fileAt, firstFileOf, targetsLeft, type AutoUpgradeId, type GameState, type Run, type ScriptId,
} from "../../game";
import { autoexecText as t, clock, count, fill } from "../../text";
import { Button } from "../inspector/Button";
import { usePhone } from "../../phone";
import { act, useGame, useGameClock } from "../session";
import { useShortcuts } from "../shortcuts";
import { showTab, Tabs, useTab } from "../Tabs";
import { Tick, toggled } from "../Tick";
import "./autoexec.css";
import { Crashed } from "./Crashed";
import { Folders } from "./Folders";
import { Log } from "./Log";
import { Mosaic } from "./Mosaic";
import { Repair } from "./Repair";

type ItemId = ScriptId | AutoUpgradeId;
const { scripts, upgrades, fee } = balance.autoexec;
/** Au-delà, la liste se resserre : la prochaine amélioration reste visible sans défiler. */
const ROOMY_SCRIPTS = 9;
const isScript = (id: ItemId): id is ScriptId => scripts.some((script) => script.id === id);

/** AutoExec 2000 : les scripts et les améliorations à gauche, le script ou la mosaïque au centre, le journal en bas. */
export function AutoExec({ open }: ContentProps) {
  const game = useGame();
  useGameClock();
  const runs = ownRuns(game);
  // Sur téléphone, les scripts, les améliorations et le script choisi ont chacun leur onglet.
  const phone = usePhone();
  const tab = useTab("autoexec");
  const [picked, setSelected] = useState<ItemId>(runs[0]?.script ?? "txt");
  const lastScript = useRef<ScriptId>("txt");
  if (isScript(picked)) lastScript.current = picked;
  const selected = !phone
    ? picked
    : tab !== "upgrades"
      ? lastScript.current
      : isScript(picked) ? nextUpgrade(game) ?? upgrades.at(-1)!.id : picked;
  const [folder, setFolder] = useState(() => {
    const wanted = runs[0]?.folder ?? game.folder;
    return canChoose(game, wanted) ? wanted : fileAt(game.seed, firstFileOf(game.disk)).path;
  });
  // Liste ouverte au centre, à la place du script ou de la mosaïque.
  const [view, setView] = useState<"folders" | "crashed" | null>(null);
  const picking = view === "folders";
  // Les scripts cochés partent ensemble. Ils le restent ensuite : le dossier suivant ne demande pas de tout recocher.
  const [ticked, setTicked] = useState<readonly ScriptId[]>([]);
  const root = useRef<HTMLDivElement>(null);

  const id = isScript(selected) && game.scripts[selected] ? selected : null;
  const run = id && runs.find((candidate) => candidate.script === id);
  const progress = run && progressOf(game, run);
  // Un script à réparer se lance toujours seul : ses blocs sont peut-être faux.
  const group = id && !isRepaired(game.scripts[id]) ? [] : scripts.map((script) => script.id).filter((script) => ticked.includes(script));
  const grouped = group.length > 0;
  // Pas plus de cases cochées que de scripts autorisés ensemble.
  const full = ticked.length >= maxRuns(game);
  const starting = grouped ? runScripts(game, group, folder).runs.slice(game.runs.length).map(({ script }) => script) : [];
  const choose = (path: string) => {
    setFolder(path);
    // Le joueur a changé de dossier tout seul : le responsable n'a plus à l'expliquer.
    act((current) => (current.guide === "folder" ? answerGuide(current) : current));
    setView(null);
    root.current?.querySelector<HTMLElement>("[data-guide=run]")?.focus();
  };
  const select = (item: ItemId) => {
    setSelected(item);
    setView(null);
    if (phone && isScript(item)) showTab("autoexec", "run");
  };

  const listed = scripts.filter((script) => game.scripts[script.id] || script.id === nextScript(game));
  const canBuyItem = isScript(selected) ? canBuyScript(game, selected) : canBuy(game, selected);
  const crashed = crashedLeft(game);
  const commands = [
    { label: t.save, enabled: id !== null && canSave(game, id), run: () => act((current) => saveScript(current, id!)) },
    {
      label: grouped ? fill(t.runChecked, { count: String(starting.length || group.length) }) : t.run,
      enabled: grouped ? starting.length > 0 : id !== null && canRun(game, id, folder),
      run: () => {
        setView(null);
        // L'avancement montré est celui d'un script qui vient de partir.
        if (grouped && !starting.some((script) => script === id)) setSelected(starting[0]);
        act((current) => (grouped ? runScripts(current, group, folder) : runScript(current, id!, folder)));
      },
    },
    { label: t.stop, enabled: Boolean(run), run: () => act((current) => stopScript(current, id!)) },
    { label: t.folder, enabled: id !== null || grouped, run: () => setView(picking ? null : "folders") },
    {
      label: t.crashedFiles,
      enabled: crashed.length > 0 && !heldByGuide(game, crashed[0]),
      run: () => setView(view === "crashed" ? null : "crashed"),
    },
    {
      label: t.buy,
      enabled: canBuyItem,
      run: () => {
        act((current) => (isScript(selected) ? buyScript(current, selected) : buy(current, selected)));
        // La prochaine amélioration prend la place de celle qui vient d'être achetée.
        const following = isScript(selected) ? undefined : nextUpgrade(buy(game, selected));
        if (following) setSelected(following);
      },
    },
  ];
  const [save, start, stop, pick, crashes, purchase] = commands;

  useShortcuts(root, commands);

  const script = nextScript(game);
  const upgrade = nextUpgrade(game);
  return (
    <>
    {phone && (
      <Tabs
        app="autoexec"
        tabs={[
          { id: "scripts", signal: script !== undefined && canBuyScript(game, script) },
          { id: "upgrades", signal: upgrade !== undefined && canBuy(game, upgrade) },
          { id: "run" },
        ]}
      />
    )}
    <div
      className={`autoexec${phone ? ` tab-${tab}` : ""}`}
      ref={root}
      tabIndex={-1}
      data-autofocus
      onKeyDown={(event) => {
        if (event.key === "Escape" && view) setView(null);
      }}
    >
      <div className="autoexec-bar">
        <Button guide="save" label={save.label} disabled={!save.enabled} onClick={save.run} />
        <Button guide="run" label={start.label} disabled={!start.enabled} onClick={start.run} />
        <Button label={stop.label} disabled={!stop.enabled} onClick={stop.run} />
        <Button guide="folder" className={`autoexec-folder${picking ? " pressed" : ""}`} label={fill(pick.label, { folder: (!grouped && run?.folder) || folder })} disabled={!pick.enabled} onClick={pick.run} />
        <Button className={`autoexec-crashed${crashes.enabled ? " waiting" : ""}${view === "crashed" ? " pressed" : ""}`} label={fill(crashes.label, { count: count(crashed.length) })} disabled={!crashes.enabled} onClick={crashes.run} />
      </div>
      <div className="autoexec-panes">
        <nav
          className={`autoexec-list sunken${listed.length > ROOMY_SCRIPTS ? " tight" : ""}`}
          onKeyDown={(event) => {
            if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
          }}
        >
          {!phone && <h2>{t.scriptsTitle}</h2>}
          {(!phone || tab === "scripts") && listed.map(({ id: script }) => {
            const item = <Item key={script} game={game} id={script} selected={selected} select={select} />;
            if (maxRuns(game) === 1) return item;
            return (
              <div key={script} className="tick-row">
                {item}
                {isRepaired(game.scripts[script]) && <Tick label={fill(t.check, { script: t.scripts[script].name })} checked={ticked.includes(script)} blocked={full && !ticked.includes(script) ? fill(t.checkFull, { count: String(maxRuns(game)) }) : undefined} toggle={() => setTicked(toggled(ticked, script))} />}
              </div>
            );
          })}
          {!phone && <h2>{t.upgradesTitle}</h2>}
          {/* À vendre en premier, puis la dernière achetée : la suite reste visible sans faire défiler. */}
          {(!phone || tab === "upgrades") && upgrades.filter((upgrade) => game.upgrades.includes(upgrade.id) || upgrade.id === nextUpgrade(game)).reverse().map((upgrade) => <Item key={upgrade.id} game={game} id={upgrade.id} selected={selected} select={select} />)}
        </nav>
        <div className="autoexec-center" data-guide="autoexec">
          <p className="autoexec-hint" role="status">{view === "crashed" ? t.hints.crashed : grouped && isScript(selected) && !picking ? groupHint(game, group, starting, folder) : hintOf(game, selected, folder, picking)}</p>
          {view === "crashed" ? (
            <Crashed
              game={game}
              choose={(file) => {
                act((current) => openFile(current, file));
                showTab("inspector", "file");
                open("inspector");
              }}
            />
          ) : picking && (id || grouped) ? (
            <Folders game={game} title={t.pickFolder} columns={grouped ? { ...t.columns, script: t.forChecked } : t.columns} allowed={(path) => canChoose(game, path)} found={(path) => (grouped ? countFree(game, group, path) : targetsLeft(game, id!, path))} folder={folder} choose={choose} />
          ) : id && (run || isRepaired(game.scripts[id])) ? (
            <Mosaic
              seed={game.seed}
              disk={game.disk}
              folder={run?.folder ?? folder}
              done={game.done}
              crashed={game.crashed}
              current={game.runs.map(({ fileId }) => fileId).join(" ")}
            />
          ) : id ? (
            <Repair game={game} id={id} />
          ) : (
            <Offer game={game} id={selected} enabled={purchase.enabled} run={purchase.run} />
          )}
          <div className="autoexec-progress sunken" aria-hidden="true">
            <div style={{ clipPath: `inset(0 ${progress ? 100 - barOf(game, run!, progress.total) : 100}% 0 0)` }} />
          </div>
        </div>
      </div>
      <Log game={game} />
      <div className="autoexec-status">
        <span>{progress ? fill(t.progress, { files: count(progress.files), total: count(progress.total) }) : t.nothingRunning}</span>
        <span>{progress ? fill(t.timeLeft, { time: clock(progress.leftMs) }) : t.noTime}</span>
        <span className="autoexec-money">{fill(t.money, { money: count(game.money) })}</span>
        <span>{fill(t.fee, { fee: `${Math.round(fee * 100)}%` })}</span>
      </div>
    </div>
    </>
  );
}

/** Remplissage de la barre, fichier en cours compris. */
const barOf = (game: GameState, { visited, fileId, leftMs }: Run, total: number): number =>
  (100 * (visited + 1 - Math.min(1, leftMs / scriptMs(game, fileId)))) / total;

function groupHint(game: GameState, group: readonly ScriptId[], starting: readonly ScriptId[], folder: string): string {
  const h = t.hints;
  if (game.phase === "finished") return h.finished;
  if (starting.length > 0) return fill(h.checked, { ready: String(starting.length), checked: String(group.length), count: count(countFree(game, starting, folder)) });
  if (ownRuns(game).some((run) => run.folder === folder && group.includes(run.script))) return h.running;
  return countFree(game, group, folder) === 0 ? h.checkedEmpty : h.busy;
}

function hintOf(game: GameState, item: ItemId, folder: string, picking: boolean): string {
  const h = t.hints;
  if (game.phase === "finished") return h.finished;
  if (!isScript(item)) return `${t.upgrades[item].name}. ${game.upgrades.includes(item) ? h.owned : h.buyUpgrade}`;
  const script = game.scripts[item];
  if (!script) return `${t.scripts[item].name}. ${h.buy}`;
  if (picking) return h.folder;
  if (isRunning(game, item)) return h.running;
  if (script.blocks.includes(null)) return script.refused.some((blocks) => blocks.length > 0) ? h.wrong : h.missing;
  if (!script.saved) return h.save;
  if (!isRepaired(script)) return canRun(game, item, folder) ? h.run : h.busy;
  const found = targetsLeft(game, item, folder);
  if (found === 0) return h.empty;
  return !canRun(game, item, folder) ? h.busy : fill(h.ready, { count: count(found) });
}

function statusOf(game: GameState, id: ItemId): string {
  const s = t.status;
  const cost = count((isScript(id) ? scripts : upgrades).find((item) => item.id === id)!.cost);
  if (!isScript(id)) {
    if (game.upgrades.includes(id)) return s.installed;
    return fill(canBuy(game, id) ? s.affordable : s.price, { cost });
  }
  const script = game.scripts[id];
  if (!script) return fill(canBuyScript(game, id) ? s.affordable : s.price, { cost });
  const run = ownRuns(game).find((candidate) => candidate.script === id);
  if (run) return fill(s.running, { time: clock(progressOf(game, run).leftMs) });
  const missing = script.blocks.filter((block) => block === null).length;
  if (missing) return missing === 1 ? s.missingOne : fill(s.missing, { count: String(missing) });
  if (!script.saved) return s.unsaved;
  if (script.files === 0) return s.saved;
  return script.files === 1 ? s.readyOne : fill(s.ready, { count: count(script.files) });
}

function Item({ game, id, selected, select }: { game: GameState; id: ItemId; selected: ItemId; select: (id: ItemId) => void }) {
  const available = isScript(id) ? canBuyScript(game, id) : canBuy(game, id);
  const owned = isScript(id) ? game.scripts[id] !== undefined : game.upgrades.includes(id);
  return (
    <button
      type="button"
      className={available ? "available" : owned ? undefined : "locked"}
      aria-current={id === selected || undefined}
      data-guide={id === nextScript(game) ? "shop" : undefined}
      onClick={() => select(id)}
    >
      <span>{(isScript(id) ? t.scripts[id] : t.upgrades[id]).name}</span>
      <small>{statusOf(game, id)}</small>
    </button>
  );
}

/** Ce que fait un script ou une amélioration, et son prix. */
function Offer({ game, id, enabled, run }: { game: GameState; id: ItemId; enabled: boolean; run: () => void }) {
  const { name, effect } = isScript(id) ? t.scripts[id] : t.upgrades[id];
  const { cost } = (isScript(id) ? scripts : upgrades).find((item) => item.id === id)!;
  const upgrade = upgrades.find((candidate) => candidate.id === id);
  const gain = upgrade?.faster ?? 0;
  const owned = !isScript(id) && game.upgrades.includes(id);
  return (
    <div className="offer sunken">
      <p className="offer-name">{name}</p>
      <p>{fill(effect, { percent: String(Math.round(gain * 100)) })}</p>
      {owned
        ? <p><b>{t.status.installed}</b></p>
        : <Button label={fill(t.buy, { cost: count(cost) })} disabled={!enabled} onClick={run} />}
    </div>
  );
}
