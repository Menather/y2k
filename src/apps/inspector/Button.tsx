// Comme à l'époque, « & » précède dans data/text.json la lettre soulignée, qui sert de raccourci.

interface Props {
  label: string;
  className?: string;
  disabled: boolean;
  onClick: () => void;
  ariaLabel?: string;
  /** Pour un choix qui reste enfoncé. */
  pressed?: boolean;
  /** Nom que cherche le tutoriel pour entourer ce bouton. */
  guide?: string;
}

export const keyOf = (label: string): string => label.charAt(label.indexOf("&") + 1).toLowerCase();
export const plain = (label: string): string => label.replace("&", "");

/** Bouton qui garde le clavier même quand il est désactivé : le joueur ne perd pas sa place entre deux fichiers. */
export function Button({ label, className, disabled, onClick, ariaLabel, pressed, guide }: Props) {
  const [before, after] = label.split("&");
  return (
    <button
      type="button"
      className={`push${className ? ` ${className}` : ""}`}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      data-guide={guide}
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
    >
      {after === undefined ? label : <>{before}<u>{after[0]}</u>{after.slice(1)}</>}
    </button>
  );
}
