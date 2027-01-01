// État des fenêtres, sans React : ce fichier se teste seul.

export interface Area { width: number; height: number }

export interface WindowState {
  id: string;
  x: number;
  y: number;
  width: number;
  /** Celle de tout son contenu, mesurée à l'écran. Plus grande que la zone : la fenêtre défile. */
  height: number;
  /** `false` : elle vient de s'ouvrir et attend sa place. */
  placed: boolean;
  /** Une boîte de message se met au centre, par-dessus tout. */
  dialog: boolean;
  z: number;
  minimized: boolean;
  maximized: boolean;
}

export interface DesktopState {
  area: Area;
  /** Dans l'ordre d'ouverture, celui de la barre des tâches. */
  windows: WindowState[];
  activeId: string | null;
  topZ: number;
  /** Augmente quand le clavier doit rejoindre la fenêtre active. */
  focusRequest: number;
  /** Fenêtre qui vient de partir : le clavier revient à son icône ou à son bouton. */
  left: { id: string; how: "closed" | "minimized" } | null;
}

export type DesktopAction =
  | { type: "open"; id: string; width: number; dialog?: boolean }
  /** Donne sa place à chaque fenêtre qui l'attend, une fois les hauteurs connues. */
  | { type: "place"; heights: Record<string, number> }
  /** Le contenu a changé de hauteur. */
  | { type: "measure"; id: string; height: number }
  | { type: "focus"; id: string }
  | { type: "deactivate" }
  | { type: "close"; id: string }
  | { type: "minimize"; id: string }
  | { type: "toggleMaximize"; id: string }
  | { type: "move"; id: string; x: number; y: number }
  | { type: "arrange" }
  | { type: "resize"; area: Area };

const GRIP = 96; // largeur de barre de titre toujours attrapable
const BUTTONS = 80; // à gauche, les boutons de la fenêtre occupent le bout visible
const TITLE = 29;
const CASCADE = 29;
// Un programme s'ouvre à côté des autres, avec un petit écart et un décalage irrégulier, jamais bien aligné.
const GAP = 6;
const SHIFTS = [40, 33, 47, 36, 43];
const ICONS = 134; // colonne des icônes, à laisser visible si possible
const ICONS_WEIGHT = 1.5;
const top = (area: Area): number => Math.max(24, area.height * 0.16 - 84);

export function initialState(area: Area): DesktopState {
  return { area, windows: [], activeId: null, topZ: 0, focusRequest: 0, left: null };
}

/** Garde la barre de titre à portée, quelle que soit la taille du navigateur. */
export function clamp(x: number, y: number, width: number, area: Area): { x: number; y: number } {
  return {
    x: Math.round(Math.max(GRIP + BUTTONS - width, Math.min(x, area.width - GRIP))),
    y: Math.round(Math.max(0, Math.min(y, area.height - TITLE))),
  };
}

/** Place numéro `step` de la cascade, pour les boîtes de message. */
function cascade(step: number, width: number, area: Area): { x: number; y: number } {
  return clamp((area.width - width) / 2 + step * CASCADE, top(area) + step * CASCADE, width, area);
}

interface Box { x: number; y: number; width: number; height: number }
const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/** La place d'un programme : à côté d'une fenêtre visible, là où il en cache le moins. */
function beside({ width, height }: WindowState, others: WindowState[], step: number, area: Area): { x: number; y: number } {
  const inside = (x: number, y: number): Box => ({
    x: Math.round(Math.max(0, Math.min(x, area.width - width))),
    y: Math.round(Math.max(0, Math.min(y, area.height - height))),
    width,
    height,
  });
  // Le premier laisse à sa droite la place d'un voisin.
  if (others.length === 0) return inside(Math.max(ICONS, (area.width - 2 * width - GAP) / 2), top(area));
  const shift = SHIFTS[step % SHIFTS.length];
  const spots = [...others].sort((a, b) => b.z - a.z).flatMap((w) => [
    inside(w.x + w.width + GAP, w.y + shift),
    inside(w.x + shift / 2, w.y + w.height + GAP),
    inside(w.x - width - GAP, w.y + shift),
    inside(w.x + shift / 2, w.y - height - GAP),
    inside(ICONS + shift, area.height - height - shift),
  ]);
  const icons: Box = { x: 0, y: 0, width: ICONS, height: area.height };
  const hidden = spots.map((spot) => others.reduce((sum, w) => sum + overlap(spot, w), ICONS_WEIGHT * overlap(spot, icons)));
  const { x, y } = spots[hidden.indexOf(Math.min(...hidden))];
  return { x, y };
}

function place(state: DesktopState, heights: Record<string, number>): DesktopState {
  // Une fenêtre réduite n'a pas de hauteur à l'écran : elle garde la dernière connue.
  let windows = state.windows.map((w) => ({ ...w, height: heights[w.id] || w.height }));
  windows.forEach(({ id }, step) => {
    const w = windows[step];
    if (w.placed) return;
    const others = windows.filter((other) => other.placed && !other.dialog && !other.minimized && !other.maximized);
    const spot = w.dialog ? cascade(step, w.width, state.area) : beside(w, others, step, state.area);
    windows = windows.map((other) => (other.id === id ? { ...other, ...spot, placed: true } : other));
  });
  return { ...state, windows };
}

function update(state: DesktopState, id: string, change: Partial<WindowState>): DesktopState {
  return { ...state, windows: state.windows.map((w) => (w.id === id ? { ...w, ...change } : w)) };
}

function activate(state: DesktopState, id: string): DesktopState {
  const z = state.topZ + 1;
  return {
    ...update(state, id, { z, minimized: false }),
    activeId: id,
    topZ: z,
    focusRequest: state.focusRequest + 1,
    left: null,
  };
}

/** Après un départ, la fenêtre visible la plus haute prend la main. */
function activateNext(state: DesktopState, left: DesktopState["left"]): DesktopState {
  const next = state.windows.filter((w) => !w.minimized).sort((a, b) => b.z - a.z)[0];
  return next ? activate(state, next.id) : { ...state, activeId: null, focusRequest: state.focusRequest + 1, left };
}

export function reduce(state: DesktopState, action: DesktopAction): DesktopState {
  if (action.type === "deactivate") return state.activeId === null ? state : { ...state, activeId: null, left: null };
  if (action.type === "resize") {
    const { area } = action;
    // Une fenêtre trop haute prend toute la hauteur : elle part d'en haut, pour que son bas reste visible.
    return { ...state, area, windows: state.windows.map((w) => ({ ...w, ...clamp(w.x, w.height > area.height ? 0 : w.y, w.width, area) })) };
  }
  if (action.type === "arrange") {
    return { ...state, windows: state.windows.map((w) => ({ ...w, maximized: false, placed: false })) };
  }
  if (action.type === "place") return state.windows.every((w) => w.placed) ? state : place(state, action.heights);
  const current = state.windows.find((w) => w.id === action.id);
  if (action.type === "open") {
    if (current) return activate(state, action.id);
    const { id, width, dialog = false } = action;
    const opened = { id, x: 0, y: 0, width, height: 0, placed: false, dialog, z: 0, minimized: false, maximized: false };
    return activate({ ...state, windows: [...state.windows, opened] }, action.id);
  }
  if (!current) return state;
  switch (action.type) {
    case "focus":
      return state.activeId === action.id && !current.minimized ? state : activate(state, action.id);
    case "close":
      return activateNext(
        { ...state, windows: state.windows.filter((w) => w.id !== action.id) },
        { id: action.id, how: "closed" },
      );
    case "minimize":
      return activateNext(update(state, action.id, { minimized: true }), { id: action.id, how: "minimized" });
    case "measure": {
      const { height, y } = current;
      if (height === action.height || !current.placed || current.minimized || current.maximized) return state;
      // Elle tenait au-dessus de la barre des tâches : elle y reste. Une fenêtre que le joueur a poussée plus bas ne bouge pas.
      const fitted = y + height <= state.area.height;
      return update(state, action.id, { height: action.height, y: fitted ? Math.max(0, Math.min(y, state.area.height - action.height)) : y });
    }
    case "toggleMaximize":
      return activate(update(state, action.id, { maximized: !current.maximized }), action.id);
    case "move":
      return current.maximized ? state : update(state, action.id, clamp(action.x, action.y, current.width, state.area));
  }
}
