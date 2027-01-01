import { useEffect } from "react";
import { currentMail, isBusy } from "../game";
import { Guide } from "./guide/Guide";
import { startWithComputer } from "../music";
import { tellRefusal, useGame, useGameClock, useRefusal } from "./session";
import { workplace } from "./workplace";

/** Le déroulé de la partie : ouvre la bonne fenêtre au démarrage, puis à l'arrivée de chaque message, et fait parler le responsable. */
export function Story({ open }: { open: (id: string) => void }) {
  const game = useGame();
  const mail = currentMail(game);
  const read = game.readMail === mail;

  // Un script ou un stagiaire travaille même quand toutes les fenêtres sont fermées.
  useGameClock(isBusy(game));
  useEffect(startWithComputer, []);

  // Lire le message ne doit rien ouvrir : seule l'arrivée d'un autre message relance ceci.
  useEffect(() => {
    // Le responsable accueille le joueur en personne : son message de bienvenue attend dans la messagerie.
    if (!read && !["assignment", "monday", "archives", "programs", "libraries", "mysteries", "reinforcements", "holidays", "recruits", "volunteers", "eve"].includes(mail)) open("messages");
    else open(workplace(game));
  }, [mail, open]);

  const refused = useRefusal();
  useEffect(() => {
    if (!refused) return;
    open("notSaved");
    tellRefusal();
  }, [refused, open]);

  return <Guide open={open} />;
}
