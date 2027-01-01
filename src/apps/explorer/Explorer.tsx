import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { ContentProps } from "../../desktop/types";
import { moveFocus } from "../../desktop/Menu";
import { fileAt, filesLeft, findFolder, foldersOf, heldByGuide, isDone, openFile, openFolder, type Extension, type Folder } from "../../game";
import { opens, usePhone } from "../../phone";
import { count, explorerText as t, fill, guideText, inspectorText, messagesText } from "../../text";
import { FileIcon } from "../inspector/FileIcon";
import { showTab } from "../Tabs";
import { act, useGame, useGameClock } from "../session";
import "./explorer.css";
import { DoneIcon, DriveIcon, FolderIcon, UpIcon } from "./icons";

const address = (path: string): string => (!path.includes("\\") ? `${path}\\` : path);

/** L'arborescence des fichiers à traiter. Un double-clic, ou un appui sur téléphone, ouvre un dossier ici, ou un fichier dans File Inspector. */
export function Explorer({ open }: ContentProps) {
  const game = useGame();
  useGameClock();
  const phone = usePhone();
  const { folder: path, done } = game;
  const [notice, setNotice] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const folders = foldersOf(game.disk);
  const drive = folders[0].path;
  const folder = findFolder(path)!;
  const subfolders = folders.filter((candidate) => candidate.parent === path);

  const show = useCallback((next: string) => {
    setNotice(null);
    act((current) => openFolder(current, next));
  }, []);
  const up = () => folder.parent !== null && show(folder.parent);

  const openRow = (id: number, name: string) => {
    if (isDone(done, id)) return setNotice(fill(t.alreadyProcessed, { name }));
    if (heldByGuide(game, id)) {
      if (game.disk > 0) return setNotice(fill(guideText.heldScript, { manager: messagesText.manager }));
      const { path: first } = fileAt(game.seed, 1);
      return setNotice(fill(guideText.held, { manager: messagesText.manager, folder: first.slice(first.lastIndexOf("\\") + 1) }));
    }
    setNotice(null);
    act((current) => openFile(current, id));
    showTab("inspector", "file");
    open("inspector");
  };

  // Toujours la même fonction pour les lignes, qui ne se redessinent alors que si elles changent.
  const latestRun = useRef<(target: Target) => void>(() => {});
  latestRun.current = ({ path: target, id, name }) => (id === undefined ? show(target) : openRow(id, name));
  const run = useCallback((target: Target) => latestRun.current(target), []);

  // Sur téléphone, un dossier se parcourt souvent jusqu'en bas : le suivant se montre depuis le début.
  useLayoutEffect(() => {
    if (phone) list.current!.parentElement!.scrollTop = 0;
  }, [path]);

  // La ligne ouverte au clavier a disparu avec l'ancien dossier : le clavier passe à la première utile.
  useEffect(() => {
    if (document.activeElement === document.body) list.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [path]);

  // Le dossier ouvert reste visible dans l'arborescence, plus longue que son cadre.
  const tree = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const pane = tree.current!;
    const row = pane.querySelector<HTMLElement>("[aria-current]");
    if (!row) return;
    const above = row.getBoundingClientRect().top - pane.getBoundingClientRect().top;
    const below = above + row.offsetHeight - pane.clientHeight;
    if (above < 0) pane.scrollTop += above - row.offsetHeight;
    else if (below > 0) pane.scrollTop += below + row.offsetHeight;
  }, [path]);

  const onArrows = (event: KeyboardEvent<HTMLElement>) => {
    if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
  };

  // Le clavier commence sur le premier travail à faire.
  const firstFolder = subfolders.find((candidate) => filesLeft(done, candidate.path) > 0)?.path;
  const firstFile = folder.files.find((id) => !isDone(done, id));
  const nothingLeft = firstFolder === undefined && firstFile === undefined;
  // Les fichiers d'un dossier se relisent seulement si l'un d'eux vient d'être traité, ouvert ou planté.
  const left = filesLeft(done, path);
  const files = useMemo(() => folder.files.map((id) => {
    const file = fileAt(game.seed, id);
    const processed = isDone(done, id);
    return (
      <Row
        key={id}
        path={path}
        id={id}
        extension={file.extension}
        name={file.name}
        size={fill(inspectorText.sizeValue, { size: count(file.sizeKb) })}
        type={inspectorText.types[file.extension]}
        status={processed ? t.processed : id === game.fileId ? t.open : game.crashed.includes(id) ? t.crashed : ""}
        done={processed}
        first={firstFolder === undefined && id === firstFile}
        guide={id === 1 ? "file" : undefined}
        run={run}
      />
    );
  }), [path, left, game.seed, game.fileId, game.crashed, firstFile]);

  return (
    <div
      className="explorer"
      onKeyDown={(event) => {
        if (event.key !== "Backspace") return;
        event.preventDefault();
        up();
      }}
    >
      <div className="explorer-bar">
        <button type="button" className="push" aria-disabled={folder.parent === null} onClick={up} data-autofocus={nothingLeft || undefined}>
          <UpIcon />
          {t.up}
        </button>
        <span>{t.address}</span>
        <p className="sunken">
          {folder.parent === null ? <DriveIcon /> : <FolderIcon open />}
          {address(path)}
        </p>
      </div>
      <div className="explorer-panes">
        <nav ref={tree} className="explorer-tree sunken" data-guide="tree" aria-label={t.folders} onKeyDown={onArrows}>
          {folders.map((candidate) => (
            <TreeRow key={candidate.path} folder={candidate} folders={folders} left={filesLeft(done, candidate.path)} current={candidate.path === path} show={show} />
          ))}
        </nav>
        <div className="explorer-list sunken" data-guide="files">
          <div className="explorer-row explorer-header" aria-hidden="true">
            {Object.values(t.columns).map((name) => <span key={name}>{name}</span>)}
          </div>
          <div ref={list} role="group" aria-label={fill(t.contents, { folder: address(path) })} onKeyDown={onArrows}>
            {subfolders.map((sub) => {
              const left = filesLeft(done, sub.path);
              return (
                <Row
                  key={sub.path}
                  path={sub.path}
                  name={sub.name}
                  size=""
                  type={t.folderType}
                  status={left ? fill(t.left, { count: count(left) }) : t.folderDone}
                  done={left === 0}
                  first={sub.path === firstFolder}
                  run={run}
                />
              );
            })}
            {files}
          </div>
        </div>
      </div>
      <div className="explorer-status">
        <span role="status">{notice ?? fill(t.leftHere, { count: count(left) })}</span>
        <span>{fill(t.leftTotal, { drive, count: count(filesLeft(done, drive)) })}</span>
      </div>
    </div>
  );
}

const parentOf = (folder: Folder): Folder | undefined => (folder.parent === null ? undefined : findFolder(folder.parent));
const isLastChild = (folder: Folder, folders: readonly Folder[]): boolean => {
  let last = lastChildren.get(folders);
  if (!last) lastChildren.set(folders, (last = new Set(new Map(folders.map((child) => [child.parent, child])).values())));
  return last.has(folder);
};
/** Le dernier enfant de chaque dossier d'un disque, cherché une seule fois. */
const lastChildren = new WeakMap<readonly Folder[], Set<Folder>>();

/** Les pointillés devant un dossier, de la racine vers lui : un trait passe s'il reste un voisin plus bas. */
function branches(folder: Folder, folders: readonly Folder[]): string[] {
  const shapes = [isLastChild(folder, folders) ? "corner" : "tee"];
  let above = parentOf(folder);
  if (!above) return [];
  for (; above.parent !== null; above = parentOf(above)!) {
    shapes.unshift(isLastChild(above, folders) ? "gap" : "line");
  }
  return shapes;
}

// Le dernier disque a près de 400 dossiers : seules les lignes qui changent se redessinent.
const TreeRow = memo(function TreeRow({ folder, folders, left, current, show }: { folder: Folder; folders: readonly Folder[]; left: number; current: boolean; show: (path: string) => void }) {
  return (
    <button
      type="button"
      className={left ? undefined : "done"}
      aria-current={current || undefined}
      onClick={() => show(folder.path)}
    >
      {branches(folder, folders).map((shape, level) => <i key={level} className={shape} />)}
      {folder.parent === null ? <DriveIcon /> : <FolderIcon open={current} />}
      <span>{folder.parent === null ? address(folder.path) : folder.name}</span>
      {left ? <b>({left})</b> : <><DoneIcon /><span className="spoken">{t.folderDone}</span></>}
    </button>
  );
});

/** Ce que montre une ligne : un fichier, avec son numéro, ou un dossier. */
interface Target {
  path: string;
  name: string;
  id?: number;
}

interface RowProps extends Target {
  /** Le type d'un fichier. Sans lui : un dossier. */
  extension?: Extension;
  size: string;
  type: string;
  status: string;
  done: boolean;
  first: boolean;
  /** Nom que cherche le tutoriel pour entourer cette ligne. */
  guide?: string;
  run: (target: Target) => void;
}

// Un dossier a jusqu'à 1 600 fichiers, et l'équipe en traite sans arrêt.
const Row = memo(function Row({ path, id, name, extension, size, type, status, done, first, guide, run }: RowProps) {
  const open = () => run({ path, id, name });
  return (
    <button
      type="button"
      className={`explorer-row${done ? " done" : ""}`}
      data-autofocus={first || undefined}
      data-guide={guide}
      onDoubleClick={open}
      onClick={(event) => opens(event) && open()}
    >
      <span>{extension ? <FileIcon extension={extension} size={20} /> : <FolderIcon />}<span className="explorer-name">{name}</span></span>
      <span>{size}</span>
      <span>{type}</span>
      <span>{done && <DoneIcon />}{status}</span>
    </button>
  );
});
