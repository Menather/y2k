import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { ContentProps } from "../../desktop/types";
import { moveFocus } from "../../desktop/Menu";
import { fileAt, filesLeft, folders, heldByGuide, openFile, openFolder, type Folder } from "../../game";
import { count, explorerText as t, fill, guideText, inspectorText, messagesText } from "../../text";
import { FileIcon } from "../inspector/FileIcon";
import { act, useGame, useGameClock } from "../session";
import "./explorer.css";
import { DoneIcon, DriveIcon, FolderIcon, UpIcon } from "./icons";

const drive = folders[0].path;
const address = (path: string): string => (path === drive ? `${path}\\` : path);

/** L'arborescence des fichiers à traiter. Un double-clic ouvre un dossier ici, ou un fichier dans File Inspector. */
export function Explorer({ open }: ContentProps) {
  const game = useGame();
  useGameClock();
  const { folder: path, done } = game;
  const [notice, setNotice] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const folder = folders.find((candidate) => candidate.path === path)!;
  const subfolders = folders.filter((candidate) => candidate.parent === path);

  const show = (next: string) => {
    setNotice(null);
    act((current) => openFolder(current, next));
  };
  const up = () => folder.parent !== null && show(folder.parent);

  const openRow = (id: number, name: string) => {
    if (done.includes(id)) return setNotice(fill(t.alreadyProcessed, { name }));
    if (heldByGuide(game, id)) {
      const { path: first } = fileAt(game.seed, 1);
      return setNotice(fill(guideText.held, { manager: messagesText.manager, folder: first.slice(first.lastIndexOf("\\") + 1) }));
    }
    setNotice(null);
    act((current) => openFile(current, id));
    open("inspector");
  };

  // La ligne ouverte au clavier a disparu avec l'ancien dossier : le clavier passe à la première utile.
  useEffect(() => {
    if (document.activeElement === document.body) list.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
  }, [path]);

  const onArrows = (event: KeyboardEvent<HTMLElement>) => {
    if (moveFocus(event.key, event.currentTarget)) event.preventDefault();
  };

  // Le clavier commence sur le premier travail à faire.
  const firstFolder = subfolders.find((candidate) => filesLeft(done, candidate.path) > 0)?.path;
  const firstFile = folder.files.find((id) => !done.includes(id));
  const nothingLeft = firstFolder === undefined && firstFile === undefined;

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
        <nav className="explorer-tree sunken" aria-label={t.folders} onKeyDown={onArrows}>
          {folders.map((candidate) => (
            <TreeRow key={candidate.path} folder={candidate} left={filesLeft(done, candidate.path)} current={candidate.path === path} show={show} />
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
                  icon={<FolderIcon />}
                  name={sub.name}
                  size=""
                  type={t.folderType}
                  status={left ? fill(t.left, { count: count(left) }) : t.folderDone}
                  done={left === 0}
                  first={sub.path === firstFolder}
                  run={() => show(sub.path)}
                />
              );
            })}
            {folder.files.map((id) => {
              const file = fileAt(game.seed, id);
              const processed = done.includes(id);
              return (
                <Row
                  key={id}
                  icon={<FileIcon extension={file.extension} size={20} />}
                  name={file.name}
                  size={fill(inspectorText.sizeValue, { size: count(file.sizeKb) })}
                  type={inspectorText.types[file.extension]}
                  status={processed ? t.processed : id === game.fileId ? t.open : ""}
                  done={processed}
                  first={firstFolder === undefined && id === firstFile}
                  guide={id === 1 ? "file" : undefined}
                  run={() => openRow(id, file.name)}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="explorer-status">
        <span role="status">{notice ?? fill(t.leftHere, { count: count(filesLeft(done, path)) })}</span>
        <span>{fill(t.leftTotal, { drive, count: count(filesLeft(done, drive)) })}</span>
      </div>
    </div>
  );
}

const isLastChild = (folder: Folder): boolean => folders.filter(({ parent }) => parent === folder.parent).at(-1) === folder;

/** Les pointillés devant un dossier, de la racine vers lui : un trait passe s'il reste un voisin plus bas. */
function branches(folder: Folder): string[] {
  const shapes = [isLastChild(folder) ? "corner" : "tee"];
  let above = folders.find(({ path }) => path === folder.parent);
  if (!above) return [];
  for (; above.parent !== null; above = folders.find(({ path }) => path === above!.parent)!) {
    shapes.unshift(isLastChild(above) ? "gap" : "line");
  }
  return shapes;
}

function TreeRow({ folder, left, current, show }: { folder: Folder; left: number; current: boolean; show: (path: string) => void }) {
  return (
    <button
      type="button"
      className={left ? undefined : "done"}
      aria-current={current || undefined}
      onClick={() => show(folder.path)}
    >
      {branches(folder).map((shape, level) => <i key={level} className={shape} />)}
      {folder.parent === null ? <DriveIcon /> : <FolderIcon open={current} />}
      <span>{folder.parent === null ? address(folder.path) : folder.name}</span>
      {left ? <b>({left})</b> : <><DoneIcon /><span className="spoken">{t.folderDone}</span></>}
    </button>
  );
}

interface RowProps {
  icon: ReactNode;
  name: string;
  size: string;
  type: string;
  status: string;
  done: boolean;
  first: boolean;
  /** Nom que cherche le tutoriel pour entourer cette ligne. */
  guide?: string;
  run: () => void;
}

function Row({ icon, name, size, type, status, done, first, guide, run }: RowProps) {
  return (
    <button
      type="button"
      className={`explorer-row${done ? " done" : ""}`}
      data-autofocus={first || undefined}
      data-guide={guide}
      onDoubleClick={run}
      // Un « clic » sans souris vient du clavier ou d'un lecteur d'écran : il ouvre tout de suite.
      onClick={(event) => event.detail === 0 && run()}
    >
      <span>{icon}<span className="explorer-name">{name}</span></span>
      <span>{size}</span>
      <span>{type}</span>
      <span>{done && <DoneIcon />}{status}</span>
    </button>
  );
}
