import { balance, buy, canBuy, type GameState } from "../../game";
import { Icon } from "../../desktop/icons";
import { desktopText, fill, inspectorText } from "../../text";
import { affordable } from "../autoexec/shop";
import { act } from "../session";
import { Button } from "./Button";
import { UpgradeIcon } from "./icons";

const t = inspectorText.upgrades;
const seconds = (ms: number): string => String(ms / 1000);

/** La boutique, toujours visible à côté du fichier. */
export function Upgrades({ game, open }: { game: GameState; open: (id: string) => void }) {
  return (
    <section className="upgrades" data-guide="upgrades" aria-label={t.title}>
      <h2>{t.title}</h2>
      <ul>
        {balance.upgrades.map(({ id, cost, analysisMs = 0 }) => {
          const { name, effect } = t.items[id];
          const installed = game.upgrades.includes(id);
          const available = canBuy(game, id);
          return (
            <li key={id} className={available ? "available" : undefined}>
              <UpgradeIcon id={id} />
              <p className="upgrade-name">{name}</p>
              <p className="upgrade-effect">{fill(effect, { before: seconds(balance.analysisMs), after: seconds(analysisMs) })}</p>
              <div>
                <b>{fill(t.price, { cost: String(cost) })}</b>
                <Button
                  label={installed ? t.installed : t.buy}
                  ariaLabel={installed ? undefined : fill(t.buyLabel, { name, cost: String(cost) })}
                  disabled={!available}
                  onClick={() => act((current) => buy(current, id))}
                />
              </div>
            </li>
          );
        })}
        {game.disk > 0 && <AutoExecCard game={game} open={open} />}
      </ul>
    </section>
  );
}

/** Après le tutoriel, les scripts s'achètent dans AutoExec 2000 : cette carte prévient quand il y a de quoi. */
function AutoExecCard({ game, open }: { game: GameState; open: (id: string) => void }) {
  const available = affordable(game) > 0;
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
