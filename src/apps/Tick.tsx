import "./tick.css";

interface Props {
  label: string;
  checked: boolean;
  toggle: () => void;
  /** Pourquoi cette case ne se coche pas pour l'instant. Elle garde le clavier, comme les boutons désactivés. */
  blocked?: string;
}

/** La case d'une ligne, à cocher pour envoyer plusieurs scripts ou stagiaires d'un coup. Toute la hauteur de la ligne se touche. */
export function Tick({ label, checked, toggle, blocked }: Props) {
  return (
    <label className="tick" title={blocked}>
      <input type="checkbox" aria-label={label} aria-disabled={blocked !== undefined} checked={checked} onChange={() => blocked === undefined && toggle()} />
    </label>
  );
}

/** La liste avec cet élément en plus, ou en moins. */
export const toggled = <T,>(list: readonly T[], item: T): T[] => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);
