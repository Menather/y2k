import { useEffect } from "react";
import { currentMail } from "../game";
import { Guide } from "./guide/Guide";
import { startWithComputer } from "../music";
import { useGame } from "./session";
import { workplace } from "./workplace";

/** Le déroulé de la démo : ouvre la bonne fenêtre au démarrage, puis à l'arrivée de chaque message, et fait parler le responsable. */
export function Story({ open }: { open: (id: string) => void }) {
  const game = useGame();
  const mail = currentMail(game);
  const read = game.readMail === mail;

  useEffect(startWithComputer, []);

  // Lire le message ne doit rien ouvrir : seule l'arrivée d'un autre message relance ceci.
  useEffect(() => {
    // Le responsable accueille le joueur en personne : son message de bienvenue attend dans la messagerie.
    if (!read && mail !== "assignment") open("messages");
    else open(workplace(game));
  }, [mail, open]);

  return <Guide open={open} />;
}
