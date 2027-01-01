import { memo, useMemo } from "react";
import { doneSet, extensionsOn, fileAt, filesUnder, type Disk } from "../../game";
import { autoexecText as t, fill } from "../../text";
import { treemap, type Tile } from "./treemap";

// Proportions de la zone ; la mosaïque s'étire ensuite avec la fenêtre.
const WIDTH = 200;
const HEIGHT = 100;

interface Props {
  seed: number;
  disk: Disk;
  folder: string;
  done: readonly number[];
  crashed: readonly number[];
  /** Fichiers en cours, séparés par des espaces : un texte ne change que quand ils changent. */
  current: string;
}

/** Une case ne se redessine que si son aspect change : un service en a des milliers. */
const TileBox = memo(function TileBox({ tile: { x, y, width, height }, name, look }: { tile: Tile; name: string; look: string }) {
  return (
    <i
      title={name}
      className={look}
      style={{ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%`, width: `${(width / WIDTH) * 100}%`, height: `${(height / HEIGHT) * 100}%` }}
    />
  );
});

/** Les fichiers d'un dossier, une case chacun, colorée selon son type puis grise une fois traitée. */
export const Mosaic = memo(function Mosaic({ seed, disk, folder, done, crashed, current }: Props) {
  const tiles = useMemo(() => {
    const files = filesUnder(folder).map((id) => fileAt(seed, id));
    // La racine carrée garde les gros fichiers plus gros, sans rendre les petits, ou les vides, invisibles.
    return treemap(files.map(({ id, sizeKb }) => ({ id, weight: Math.sqrt(Math.max(1, sizeKb)) })), WIDTH, HEIGHT);
  }, [seed, folder]);
  const processed = doneSet(done);
  const running = current.split(" ").map(Number);
  return (
    <div className="mosaic">
      <div className="mosaic-tiles sunken" role="img" aria-label={fill(t.map, { folder })}>
        <div>
          {tiles.map((tile) => {
            const { id } = tile;
            const file = fileAt(seed, id);
            return (
              <TileBox
                key={id}
                tile={tile}
                name={file.name}
                look={`${processed.has(id) ? "gray" : crashed.includes(id) ? "crash" : file.extension}${running.includes(id) ? " current" : ""}`}
              />
            );
          })}
        </div>
      </div>
      <p className="mosaic-legend" aria-hidden="true">
        {extensionsOn(disk).map((type) => <span key={type}><i className={type} />{type}</span>)}
        <span><i className="crash" />{t.crashed}</span>
        <span><i className="gray" />{t.processed}</span>
      </p>
    </div>
  );
});
