import { useEffect, useRef, useState } from "react";
import {
  canGive, canHire, canOrder, canTrain, fileAt, giveOrder, giveOrders, hire, internsOn, internSearchMs, isSearching, nextTraining, orderProgress, stopOrder, suggestFolder, train, workIn, balance,
  type ChatLine, type GameState, type InternId,
} from "../../game";
import { moveFocus } from "../../desktop/Menu";
import { chatText as t, clock, count, fill, messagesText } from "../../text";
import { Folders } from "../autoexec/Folders";
import { Button } from "../inspector/Button";
import { act, useGame, useGameClock } from "../session";
import { useShortcuts } from "../shortcuts";
import { Tick, toggled } from "../Tick";
import "./chat.css";
import { Face } from "./Face";

/** La messagerie : un stagiaire par contact, et sa discussion. Le joueur parle en confiant un dossier. */
export function Chat() {
  const game = useGame();
  useGameClock();
  const contacts = internsOn(game);
  const [id, setId] = useState<InternId>(() => contacts.find((contact) => needsPlayer(game, contact)) ?? contacts[0]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  // Les stagiaires cochés partent ensemble, et le restent pour la fois suivante.
  const [ticked, setTicked] = useState<readonly InternId[]>([]);
  const root = useRef<HTMLDivElement>(null);

  const name = t.names[id];
  const intern = game.interns[id];
  const order = intern?.order;
  const progress = orderProgress(game, id);
  const searching = isSearching(game, id);
  const searchLeftMs = intern?.searchLeftMs ?? 0;
  const filled = progress ? progress.visited / progress.total : searching ? 1 - searchLeftMs / internSearchMs(game, id) : 0;
  // Le dossier fini laisse la place au suivant : le confier ne demande qu'un clic.
  const folder = order?.folder ?? (intern ? (chosen && canOrder(game, id, chosen) ? chosen : suggestFolder(game, id)) : null);
  const team = contacts.filter((contact) => game.interns[contact]);
  const group = team.filter((contact) => ticked.includes(contact));
  const grouped = group.length > 0;
  // Un dossier choisi est pour tous. Sinon, chacun reçoit le sien.
  const together = chosen && group.some((contact) => canOrder(game, contact, chosen)) ? chosen : null;
  const sent = grouped ? giveOrders(game, group, together).runs.length - game.runs.length : 0;
  const shownFolder = grouped ? together ?? t.oneEach : folder ?? t.noFolder;
  const training = nextTraining(game, id);
  const price = intern ? training?.cost : balance.interns.list.find((known) => known.id === id)!.cost;

  const commands = [
    { label: t.folder, enabled: grouped ? sent > 0 : Boolean(intern) && !order && folder !== null, run: () => setPicking(!picking) },
    {
      label: grouped ? fill(t.sendChecked, { count: String(sent || group.length) }) : t.send,
      enabled: grouped ? sent > 0 : folder !== null && canOrder(game, id, folder),
      run: () => {
        setPicking(false);
        setChosen(null);
        act((current) => (grouped ? giveOrders(current, group, together) : giveOrder(current, id, folder!)));
      },
    },
    { label: t.stop, enabled: Boolean(order) || searching, run: () => act((current) => stopOrder(current, id)) },
    intern
      ? { label: t.buy, enabled: canTrain(game, id), run: () => act((current) => train(current, id)) }
      : { label: t.hire, enabled: canHire(game, id), run: () => act((current) => hire(current, id)) },
  ];
  const [pick, send, stop, purchase] = commands;
  useShortcuts(root, commands);
  const buyButton = price !== undefined && <Button label={fill(purchase.label, { cost: count(price) })} disabled={!purchase.enabled} onClick={purchase.run} />;

  return (
    <div
      className="chat"
      ref={root}
      tabIndex={-1}
      data-autofocus
      onKeyDown={(event) => {
        if (event.key === "Escape" && picking) setPicking(false);
      }}
    >
      <div className="chat-panes">
        <div className="chat-side">
          <nav
            className={`chat-contacts sunken${contacts.length > 2 ? " many" : ""}${contacts.length > 4 ? " crowd" : ""}`}
            aria-label={t.interns}
            onKeyDown={(event) => {
              if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
            }}
          >
            <h2>{t.interns}</h2>
            {contacts.map((contact) => (
              <div key={contact} className={team.length > 1 ? "tick-row" : undefined}>
                <button type="button" aria-current={contact === id || undefined} onClick={() => { setId(contact); setChosen(null); setPicking(false); }}>
                  <Face id={contact} away={!game.interns[contact]} />
                  <span>{t.names[contact]}{canAfford(game, contact) && <b role="img" aria-label={t.needsYou}>$</b>}</span>
                  <small>{statusOf(game, contact)}</small>
                </button>
                {team.length > 1 && game.interns[contact] && <Tick label={fill(t.check, { intern: t.names[contact] })} checked={ticked.includes(contact)} toggle={() => setTicked(toggled(ticked, contact))} />}
              </div>
            ))}
          </nav>
          {intern && (
            <section className={`chat-training${purchase.enabled ? " available" : ""}`} aria-label={t.training}>
              <h2>{t.training}</h2>
              {training
                ? <><p className="chat-lesson">{t.upgrades[training.id].name}</p><p>{fill(t.upgrades[training.id].effect, { intern: name, manager: messagesText.manager, percent: String(Math.round((training.faster ?? 0) * 100)), before: seconds(internSearchMs(game, id)), after: seconds(training.searchMs ?? 0) })}</p></>
                : <p>{fill(t.noTraining, { intern: name, count: count(intern.upgrades.length) })}</p>}
              {buyButton}
            </section>
          )}
        </div>
        <div className="chat-main">
          {picking && (grouped || !order) ? (
            <Folders
              game={game}
              title={grouped ? t.pickForChecked : fill(t.pickFolder, { intern: name })}
              columns={{ ...t.columns, found: grouped ? t.forChecked : fill(t.columns.found, { intern: name }) }}
              allowed={(path) => (grouped ? group : [id]).every((contact) => canGive(game, contact, path))}
              found={(path) => workIn(game, path)}
              folder={grouped ? together : folder}
              choose={(path) => {
                setChosen(path);
                setPicking(false);
                root.current?.querySelector<HTMLElement>(".chat-send")?.focus();
              }}
            />
          ) : intern ? (
            <Conversation game={game} id={id} lines={intern.chat} />
          ) : (
            <div className={`chat-offer sunken${purchase.enabled ? " available" : ""}`}>
              <Face id={id} away={false} />
              <p className="chat-lesson">{name}</p>
              <p>{fill(t.offers[id], { search: seconds(internSearchMs(game, id)) })}</p>
              {buyButton}
            </div>
          )}
          <div className="chat-bar">
            <Button className={`chat-folder${picking ? " pressed" : ""}`} label={fill(pick.label, { folder: shownFolder })} disabled={!pick.enabled} onClick={pick.run} />
            <Button className="chat-send" label={send.label} disabled={!send.enabled} onClick={send.run} />
            <Button label={stop.label} disabled={!stop.enabled} onClick={stop.run} />
          </div>
          <div className="chat-progress sunken" aria-hidden="true">
            <div style={{ clipPath: `inset(0 ${100 - 100 * filled}% 0 0)` }} />
          </div>
        </div>
      </div>
      <div className="chat-status">
        <span>{progress ? fill(t.progress, { files: count(progress.files), total: count(progress.total) }) : fill(searching ? t.searching : intern ? t.idle : t.off, { intern: name })}</span>
        <span>{progress || searching ? fill(t.timeLeft, { time: clock(progress?.leftMs ?? searchLeftMs) }) : t.noTime}</span>
        <b>{fill(t.money, { money: count(game.money) })}</b>
      </div>
    </div>
  );
}

/** Il y a de quoi l'embaucher ou le former. */
const canAfford = (game: GameState, id: InternId): boolean => canHire(game, id) || canTrain(game, id);
/** Celui que montre la messagerie à son ouverture : il attend un dossier, ou un achat. */
const needsPlayer = (game: GameState, id: InternId): boolean => canAfford(game, id) || (game.interns[id]?.order === null && !isSearching(game, id));

const seconds = (ms: number): string => String(ms / 1000);

function statusOf(game: GameState, id: InternId): string {
  if (!game.interns[id]) return t.status.forHire;
  const progress = orderProgress(game, id);
  if (isSearching(game, id)) return fill(t.status.searching, { time: clock(game.interns[id].searchLeftMs) });
  return progress ? fill(t.status.busy, { time: clock(progress.leftMs) }) : t.status.idle;
}

/** La discussion, la dernière ligne toujours visible. */
function Conversation({ game, id, lines }: { game: GameState; id: InternId; lines: readonly ChatLine[] }) {
  const box = useRef<HTMLDivElement>(null);
  const last = lines.at(-1)?.n;
  useEffect(() => {
    box.current!.scrollTop = box.current!.scrollHeight;
  }, [id, last]);
  const intern = t.names[id];
  return (
    <div className="chat-lines sunken" ref={box} role="log" aria-label={fill(t.conversation, { intern })} tabIndex={0}>
      {lines.map((line, index) => {
        const mine = isMine(line);
        const same = index > 0 && isMine(lines[index - 1]) === mine;
        return (
          <div key={line.n} className={mine ? "mine" : undefined}>
            {!same && <b>{mine ? t.youSay : fill(t.says, { name: intern })}</b>}
            <p>{wordsOf(game.seed, line, id)}</p>
          </div>
        );
      })}
    </div>
  );
}

const isMine = ({ kind }: ChatLine): boolean => kind === "order" || kind === "stop" || kind === "wait";

function wordsOf(seed: number, line: ChatLine, id: InternId): string {
  if (line.kind === "trained") return t.upgrades[line.upgrade].line;
  // Une commande donne trois lignes, toujours dans le même ordre : sans ce mélange, les mêmes phrases reviendraient.
  const choices = line.kind === "order" || line.kind === "stop" || line.kind === "wait" ? t.playerLines[line.kind] : t.lines[id][line.kind];
  const model = choices[(line.n * 7 + Math.floor(line.n / 3)) % choices.length];
  const folder = "folder" in line ? line.folder : "";
  const names = { intern: t.names[id], manager: messagesText.manager, folder };
  switch (line.kind) {
    case "crashed": return fill(model, { ...names, file: fileAt(seed, line.fileId).name });
    case "finished":
    case "stopped": return fill(model, { ...names, files: count(line.files), net: count(line.earned - line.fee) });
    default: return fill(model, names);
  }
}
