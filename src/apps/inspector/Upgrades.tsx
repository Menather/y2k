import { balance, buy, canBuy, canHire, canTrain, crashedLeft, heldByGuide, internsOn, isSearching, nextManual, openFile, orderProgress, type GameState, type InspectorUpgradeId, type Upgrade } from "../../game";
import { Icon } from "../../desktop/icons";
import { chatText, clock, count, desktopText, fill, inspectorText } from "../../text";
import { affordable } from "../autoexec/shop";
import { act } from "../session";
import { showTab } from "../Tabs";
import { Button } from "./Button";
import { UpgradeIcon } from "./icons";

const t = inspectorText.upgrades;
const seconds = (ms: number): string => String(ms / 1000);

const all: Upgrade<InspectorUpgradeId>[] = [...balance.upgrades, ...balance.manualUpgrades];

const onSaleIn = (game: GameState) => (game.disk === 0 ? balance.upgrades : all.filter(({ id }) => id === nextManual(game)));

/** La boutique a quelque chose que le joueur peut payer : le signal de son onglet, sur téléphone. */
export const canBuyHere = (game: GameState): boolean =>
  onSaleIn(game).some(({ id }) => canBuy(game, id)) || (game.disk > 0 && affordable(game)) || internsOn(game).some((id) => canHire(game, id) || canTrain(game, id));

/** La boutique du travail à la main, à côté du fichier. Après le tutoriel, elle ne montre que le prochain achat. */
export function Upgrades({ game, open }: { game: GameState; open: (id: string) => void }) {
  const onSale = onSaleIn(game);
  // La dernière achetée d'abord : elle reste visible sans faire défiler.
  const owned = game.disk === 0 ? [] : all.filter(({ id }) => game.upgrades.includes(id)).reverse();
  return (
    <section className="upgrades" data-guide="upgrades" aria-label={t.title}>
      <h2>{t.title}</h2>
      <ul>
        {onSale.map((upgrade) => <Card key={upgrade.id} game={game} upgrade={upgrade} />)}
        {game.disk > 0 && <AutoExecCard game={game} open={open} />}
        {internsOn(game).length > 0 && <ChatCard game={game} open={open} />}
      </ul>
      {owned.length > 0 && (
        <div className="upgrades-owned">
          <h2>{t.installed}</h2>
          <ul className="sunken" tabIndex={0} aria-label={t.installed}>
            {owned.map((upgrade) => <li key={upgrade.id} title={effectOf(upgrade)}>{t.items[upgrade.id].name}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Ce que fait une amélioration, avec ses chiffres. Une recherche se compare au niveau précédent. */
function effectOf({ id, analysisMs, searchMs, analysisFaster = 0, handPay = 0 }: Upgrade<InspectorUpgradeId>): string {
  const slower = all.slice(0, all.findIndex((upgrade) => upgrade.id === id)).filter((upgrade) => upgrade.searchMs).at(-1)?.searchMs;
  const [before, after] = searchMs ? [slower ?? 0, searchMs] : [balance.analysisMs, analysisMs ?? 0];
  return fill(t.items[id].effect, { before: seconds(before), after: seconds(after), percent: String(Math.round((analysisFaster || handPay) * 100)) });
}

function Card({ game, upgrade }: { game: GameState; upgrade: Upgrade<InspectorUpgradeId> }) {
  const { id } = upgrade;
  const { name } = t.items[id];
  const cost = count(upgrade.cost);
  const installed = game.upgrades.includes(id);
  const available = canBuy(game, id);
  return (
    <li className={`${available ? "available" : ""}${game.disk > 0 ? " single" : ""}`}>
      <UpgradeIcon id={id} />
      <p className="upgrade-name">{name}</p>
      <p className="upgrade-effect">{effectOf(upgrade)}</p>
      <div>
        <b>{fill(t.price, { cost })}</b>
        <Button
          label={installed ? t.installed : t.buy}
          ariaLabel={installed ? undefined : fill(t.buyLabel, { name, cost })}
          disabled={!available}
          onClick={() => act((current) => buy(current, id))}
        />
      </div>
    </li>
  );
}

interface AppCardProps {
  app: "autoexec" | "chat";
  name?: string;
  text: string;
  available: boolean;
  action?: string;
  run: () => void;
}

/** Une autre application où le joueur peut agir : la carte le prévient quand il a de quoi. */
function AppCard({ app, name = desktopText.apps[app], text, available, action = t.autoexec.open, run }: AppCardProps) {
  return (
    <li className={available ? "available" : undefined}>
      <Icon name={app} size={32} />
      <p className="upgrade-name">{name}</p>
      <p className="upgrade-effect">{text}</p>
      <div>
        <span />
        <Button label={action} ariaLabel={`${action} ${name}`} disabled={false} onClick={run} />
      </div>
    </li>
  );
}

/** Les fichiers sur lesquels un script a planté, sans celui que le joueur a déjà ouvert. */
const crashedIn = (game: GameState): number[] => crashedLeft(game).filter((id) => id !== game.fileId && !heldByGuide(game, id));

/** Après le tutoriel, les scripts s'achètent dans AutoExec 2000. Sans rien à y acheter, la carte mène aux fichiers plantés : un clic ouvre le premier, et les autres suivent. */
function AutoExecCard({ game, open }: { game: GameState; open: (id: string) => void }) {
  const available = affordable(game);
  const crashed = crashedIn(game);
  if (!available && crashed.length > 0) {
    const text = crashed.length === 1 ? t.crashed.one : fill(t.crashed.many, { count: count(crashed.length) });
    const process = () => {
      act((current) => openFile(current, crashed[0]));
      showTab("inspector", "file");
    };
    return <AppCard app="autoexec" name={t.crashed.name} text={text} available action={t.crashed.open} run={process} />;
  }
  return <AppCard app="autoexec" text={available ? t.autoexec.affordable : t.autoexec.nothing} available={available} run={() => open("autoexec")} />;
}

/** Ce que fait le stagiaire qui a le plus besoin du joueur : celui qui attend, sinon celui qu'on peut former ou embaucher. */
function ChatCard({ game, open }: { game: GameState; open: (id: string) => void }) {
  const c = chatText.card;
  const all = internsOn(game).map((id) => {
    const name = chatText.names[id];
    const progress = orderProgress(game, id);
    if (!game.interns[id]) return canHire(game, id) ? { rank: 2, text: fill(c.affordable, { intern: name }) } : { rank: 0, text: fill(c.forHire, { intern: name }) };
    if (!progress && !isSearching(game, id)) return { rank: game.phase === "finished" ? 1 : 3, text: fill(c.idle, { intern: name }) };
    if (canTrain(game, id)) return { rank: 2, text: fill(c.training, { intern: name }) };
    return { rank: 1, text: fill(progress ? c.busy : c.searching, { intern: name, time: clock(progress?.leftMs ?? game.interns[id].searchLeftMs) }) };
  });
  const { rank, text } = all.reduce((best, state) => (state.rank > best.rank ? state : best));
  return <AppCard app="chat" text={text} available={rank > 1} run={() => open("chat")} />;
}
