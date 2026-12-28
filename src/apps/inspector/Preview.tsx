import { currentFile, filePreview, type GameState, type Preview } from "../../game";
import { inspectorText as t } from "../../text";
import { Picture } from "./Picture";
import "./preview.css";

/** Ce que contient le fichier ouvert, visible dès l'ouverture : de quoi lire pendant l'analyse. */
export function FilePreview({ game }: { game: GameState }) {
  const file = currentFile(game);
  return (
    <section className={`preview sunken${file ? " preview-open" : ""}`} aria-label={t.preview}>
      {file && <Content preview={filePreview(game.seed, file)} />}
    </section>
  );
}

function Content({ preview }: { preview: Preview }) {
  switch (preview.kind) {
    case "text":
      return <p className="preview-text">{preview.body}</p>;
    case "document":
      return (
        <div className="preview-document">
          <p className="preview-title">{preview.title}</p>
          <p className="preview-date">{preview.date}</p>
          <p>{preview.body}</p>
        </div>
      );
    case "sheet":
      return <Sheet rows={preview.rows} />;
    case "picture":
      return (
        <figure className="preview-picture">
          <Picture name={preview.picture} damaged={preview.damaged} />
          <figcaption>{preview.caption}</figcaption>
        </figure>
      );
  }
}

const SHEET_ROWS = 12;

/** Un tableur : lettres en haut, numéros à gauche, et des lignes vides jusqu'en bas. */
function Sheet({ rows }: { rows: string[][] }) {
  const columns = rows[0].map((_, index) => String.fromCharCode(65 + index));
  const lines = Array.from({ length: SHEET_ROWS }, (_, index) => rows[index] ?? columns.map(() => ""));
  return (
    <table className="preview-sheet">
      <thead aria-hidden="true">
        <tr>
          <th />
          {columns.map((letter) => <th key={letter}>{letter}</th>)}
        </tr>
      </thead>
      <tbody>
        {lines.map((cells, line) => (
          <tr key={line} aria-hidden={line >= rows.length}>
            <th aria-hidden="true">{line + 1}</th>
            {cells.map((cell, index) => <td key={index}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
