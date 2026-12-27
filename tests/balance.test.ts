import { expect, test } from "vitest";
import balance from "../data/balance.json";

test("la démo peut payer toutes ses améliorations", () => {
  const families = Object.values(balance.families);
  const weight = families.reduce((sum, f) => sum + f.weight, 0);
  const mean = families.reduce((sum, f) => sum + (f.weight * (f.reward[0] + f.reward[1])) / 2, 0) / weight;
  const cost = balance.upgrades.reduce((sum, u) => sum + u.cost, 0);
  expect(weight).toBe(100);
  expect(mean * balance.demoFiles).toBeGreaterThan(cost);
});
