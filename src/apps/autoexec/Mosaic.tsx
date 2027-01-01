import { memo, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { extensionsOn, fileAt, filesUnder, isDone, type Disk, type Done } from "../../game";
import { autoexecText as t, fill } from "../../text";
import { treemap, type Tile } from "./treemap";

// Proportions de la zone ; la mosaïque s'étire ensuite avec la fenêtre.
const WIDTH = 200;
const HEIGHT = 100;
/** Côté du modèle de chaque couleur, étiré ensuite à la taille des cases. */
const MODEL = 32;

interface Props {
  seed: number;
  disk: Disk;
  folder: string;
  done: Done;
  crashed: readonly number[];
  /** Fichiers en cours, séparés par des espaces : un texte ne change que quand ils changent. */
  current: string;
}

/** Les fichiers d'un dossier, une case chacun, colorée selon son type puis grise une fois traitée. */
export const Mosaic = memo(function Mosaic({ seed, disk, folder, done, crashed, current }: Props) {
  const { tiles, types } = useMemo(() => {
    const files = filesUnder(folder).map((id) => fileAt(seed, id));
    return {
      types: new Map(files.map(({ id, extension }) => [id, extension])),
      // La racine carrée garde les gros fichiers plus gros, sans rendre les petits, ou les vides, invisibles.
      tiles: treemap(files.map(({ id, sizeKb }) => ({ id, weight: Math.sqrt(Math.max(1, sizeKb)) })), WIDTH, HEIGHT),
    };
  }, [seed, folder]);

  // Un service a des milliers de fichiers : ses cases se peignent sur une seule image, et seulement celles qui changent.
  const canvas = useRef<HTMLCanvasElement>(null);
  const legend = useRef<HTMLParagraphElement>(null);
  const [size, setSize] = useState("");
  useEffect(() => {
    const measure = () => {
      const { clientWidth, clientHeight } = canvas.current!;
      setSize(`${Math.round(clientWidth * devicePixelRatio)} ${Math.round(clientHeight * devicePixelRatio)}`);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(canvas.current!);
    return () => observer.disconnect();
  }, []);
  const models = useRef(new Map<string, HTMLCanvasElement>());
  const painted = useRef<{ tiles: Tile[]; size: string; looks: string[] }>({ tiles: [], size: "", looks: [] });
  useEffect(() => {
    const [width, height] = size.split(" ").map(Number);
    if (!width || !height) return;
    const board = canvas.current!;
    const pen = board.getContext("2d")!;
    const last = painted.current;
    if (last.tiles !== tiles || last.size !== size) {
      board.width = width;
      board.height = height;
      painted.current = { tiles, size, looks: [] };
    }
    const { looks } = painted.current;
    const broken = new Set(crashed);
    tiles.forEach((tile, index) => {
      const look = isDone(done, tile.id) ? "gray" : broken.has(tile.id) ? "crash" : types.get(tile.id)!;
      if (looks[index] === look) return;
      looks[index] = look;
      if (!models.current.has(look)) models.current.set(look, modelOf(look, legend.current!));
      const [x, y, w, h] = [(tile.x / WIDTH) * width, (tile.y / HEIGHT) * height, (tile.width / WIDTH) * width, (tile.height / HEIGHT) * height];
      pen.drawImage(models.current.get(look)!, x, y, w, h);
      pen.lineWidth = devicePixelRatio / 2;
      pen.strokeStyle = "rgb(0 0 0 / 0.6)";
      pen.strokeRect(x + pen.lineWidth / 2, y + pen.lineWidth / 2, w - pen.lineWidth, h - pen.lineWidth);
    });
  }, [tiles, types, size, done, crashed]);

  /** Le nom du fichier sous la souris. */
  const name = ({ nativeEvent: { offsetX, offsetY }, currentTarget: board }: MouseEvent<HTMLCanvasElement>) => {
    const [x, y] = [(offsetX / board.clientWidth) * WIDTH, (offsetY / board.clientHeight) * HEIGHT];
    const tile = tiles.find((candidate) => x >= candidate.x && x < candidate.x + candidate.width && y >= candidate.y && y < candidate.y + candidate.height);
    const title = tile ? fileAt(seed, tile.id).name : "";
    if (board.title !== title) board.title = title;
  };

  const running = new Set(current.split(" ").map(Number));
  return (
    <div className="mosaic">
      <div className="mosaic-tiles sunken" role="img" aria-label={fill(t.map, { folder })}>
        <div>
          <canvas ref={canvas} onMouseMove={name} />
          {tiles.filter(({ id }) => running.has(id)).map(({ id, x, y, width, height }) => (
            <i
              key={id}
              className="current"
              style={{ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%`, width: `${(width / WIDTH) * 100}%`, height: `${(height / HEIGHT) * 100}%` }}
            />
          ))}
        </div>
      </div>
      <p className="mosaic-legend" aria-hidden="true" ref={legend}>
        {extensionsOn(disk).map((type) => <span key={type}><i className={type} />{type}</span>)}
        <span><i className="crash" />{t.crashed}</span>
        <span><i className="gray" />{t.processed}</span>
      </p>
    </div>
  );
});

/** Une case de cette allure, dans la couleur que lui donne la légende : un reflet, ou des rayures rouges pour un plantage. */
function modelOf(look: string, legend: HTMLElement): HTMLCanvasElement {
  const model = document.createElement("canvas");
  model.width = model.height = MODEL;
  const pen = model.getContext("2d")!;
  if (look === "crash") {
    pen.fillStyle = "#700000";
    pen.fillRect(0, 0, MODEL, MODEL);
    pen.strokeStyle = "#d00000";
    pen.lineWidth = MODEL / 4;
    for (let x = -MODEL; x <= MODEL; x += MODEL / 1.5) {
      pen.beginPath();
      pen.moveTo(x - MODEL, -MODEL);
      pen.lineTo(x + 2 * MODEL, 2 * MODEL);
      pen.stroke();
    }
    return model;
  }
  const color = getComputedStyle(legend.querySelector(`.${look}`)!).getPropertyValue("--c").split(" ").filter(Boolean).map(Number);
  const [x, y] = [0.35 * MODEL, 0.3 * MODEL];
  const glow = pen.createRadialGradient(x, y, 0, x, y, Math.hypot(MODEL - x, MODEL - y));
  glow.addColorStop(0, `rgb(${color.map((part) => Math.round(part * 0.4 + 255 * 0.6)).join(" ")})`);
  glow.addColorStop(0.75, `rgb(${color.join(" ")})`);
  pen.fillStyle = glow;
  pen.fillRect(0, 0, MODEL, MODEL);
  return model;
}
