import "./tick.css";

interface Props {
  label: string;
  checked: boolean;
  toggle: () => void;
}

/** La case d'une ligne, à cocher pour envoyer plusieurs scripts ou stagiaires d'un coup. Toute la hauteur de la ligne se touche. */
export function Tick({ label, checked, toggle }: Props) {
  return (
    <label className="tick">
      <input type="checkbox" aria-label={label} checked={checked} onChange={toggle} />
    </label>
  );
}

/** La liste avec cet élément en plus, ou en moins. */
export const toggled = <T,>(list: readonly T[], item: T): T[] => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);
