import { balance, buy, canBuy, nextManual, type GameState, type InspectorUpgradeId, type Upgrade } from "../../game";
import { Icon } from "../../desktop/icons";
import { count, desktopText, fill, inspectorText } from "../../text";
import { affordable } from "../autoexec/shop";
import { act } from "../session";
import { Button } from "./Button";
import { UpgradeIcon } from "./icons";

const t = inspectorText.upgrades;
const seconds = (ms: number): string => String(ms / 1000);

const all: Upgrade<InspectorUpgradeId>[] = [...balance.upgrades, ...balance.manualUpgrades];

const onSaleIn = (game: GameState) => (game.disk === 0 ? balance.upgrades : all.filter(({ id }) => id === nextManual(game)));

/** La boutique a quelque chose que le joueur peut payer : le signal de son onglet, sur téléphone. */
export const canBuyHere = (game: GameState): boolean =>
  onSaleIn(game).some(({ id }) => canBuy(game, id)) || (game.disk > 0 && affordable(game));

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

/** Après le tutoriel, les scripts s'achètent dans AutoExec 2000 : cette carte prévient quand il y a de quoi. */
function AutoExecCard({ game, open }: { game: GameState; open: (id: string) => void }) {
  const available = affordable(game);
  return (
    <li className={available ? "available" : undefined}>
      <Icon name="autoexec" size={32} />
      <p className="upgrade-name">{desktopText.apps.autoexec}</p>
      <p className="upgrade-effect">{available ? t.autoexec.affordable : t.autoexec.nothing}</p>
      <div>
        <span />
        <Button label={t.autoexec.open} ariaLabel={`${t.autoexec.open} ${desktopText.apps.autoexec}`} disabled={false} onClick={() => open("autoexec")} />
      </div>
    </li>
  );
}
