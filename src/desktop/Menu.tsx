import { useEffect, useRef, type KeyboardEvent } from "react";
import { Icon, type IconName } from "./icons";

export interface MenuItem {
  label: string;
  icon?: IconName;
  disabled?: boolean;
  /** Pour une option : cochée ou non. */
  checked?: boolean;
  /** Trait de séparation au-dessus. */
  separated?: boolean;
  run: () => void;
}

interface Props {
  label: string;
  items: MenuItem[];
  /** backToButton : le clavier doit revenir au bouton qui a ouvert le menu. */
  onClose: (backToButton: boolean) => void;
}

/** Déplace le clavier dans une liste de boutons, ou d'une case à cocher à l'autre. Renvoie vrai si la touche a servi. */
export function moveFocus(key: string, list: HTMLElement): boolean {
  const current = document.activeElement as HTMLElement;
  const buttons = [...list.querySelectorAll<HTMLElement>(current instanceof HTMLInputElement ? "input" : "button")];
  const at = buttons.indexOf(current);
  const target = {
    ArrowDown: (at + 1) % buttons.length,
    ArrowUp: (at - 1 + buttons.length) % buttons.length,
    Home: 0,
    End: buttons.length - 1,
  }[key];
  if (target === undefined) return false;
  buttons[target]?.focus();
  return true;
}

/** Menu Démarrer, menus des fenêtres et des applications. À placer, avec son bouton, dans un parent marqué data-menu-owner. */
export function Menu({ label, items, onClose }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const latestClose = useRef(onClose);
  latestClose.current = onClose;

  useEffect(() => {
    list.current?.querySelector<HTMLElement>("button:not([aria-disabled=true])")?.focus();
    const outside = (event: PointerEvent) => {
      if (!list.current?.closest("[data-menu-owner]")?.contains(event.target as Node)) latestClose.current(false);
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.key === "Escape") onClose(true);
    else if (event.key === "Tab") onClose(true);
    else if (!moveFocus(event.key, event.currentTarget)) return;
    event.preventDefault();
  };

  return (
    <div className="menu" role="menu" aria-label={label} ref={list} onKeyDown={onKeyDown}>
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          role={item.checked === undefined ? "menuitem" : "menuitemcheckbox"}
          aria-checked={item.checked}
          tabIndex={-1}
          aria-disabled={item.disabled}
          className={item.separated ? "separated" : undefined}
          onPointerEnter={(event) => event.currentTarget.focus()}
          onClick={() => {
            if (item.disabled) return;
            onClose(false);
            item.run();
          }}
        >
          {item.icon && <Icon name={item.icon} size={28} />}
          {item.label}
        </button>
      ))}
    </div>
  );
}
