import { balance, buy, canBuy, type GameState } from "../../game";
import { fill, inspectorText } from "../../text";
import { act } from "../session";
import { Button } from "./Button";
import { UpgradeIcon } from "./icons";

const t = inspectorText.upgrades;
const seconds = (ms: number): string => String(ms / 1000);

/** La boutique, toujours visible à côté du fichier. */
export function Upgrades({ game }: { game: GameState }) {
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
      </ul>
    </section>
  );
}
