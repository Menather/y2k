import { useEffect } from "react";
import { currentMail } from "../game";
import { useGame } from "./session";
import { workplace } from "./workplace";

/** Le déroulé de la démo : ouvre la bonne fenêtre au démarrage, puis à l'arrivée de chaque message. */
export function Story({ open }: { open: (id: string) => void }) {
  const game = useGame();
  const mail = currentMail(game);
  const read = game.readMail === mail;

  // Lire le message ne doit rien ouvrir : seule l'arrivée d'un autre message relance ceci.
  useEffect(() => {
    if (!read) open("messages");
    else open(workplace(game));
  }, [mail, open]);

  return null;
}
