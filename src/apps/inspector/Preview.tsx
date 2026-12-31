import { useEffect, useRef } from "react";
import { currentFile, filePreview, type ByteRow, type GameState, type Line, type Metadata as Sizes, type NeededFile, type PackedFile, type Preview } from "../../game";
import { onPhone } from "../../phone";
import { fill, inspectorText } from "../../text";
import { Picture } from "./Picture";
import "./preview.css";

const t = inspectorText.preview;

/** Ce que contient le fichier, visible dès l'ouverture. L'analyse finie, le problème y est marqué en rouge. */
export function FilePreview({ game }: { game: GameState }) {
  const file = currentFile(game);
  const preview = file && filePreview(game.seed, file);
  const body = useRef<HTMLDivElement>(null);
  // Chaque fichier se montre depuis le début.
  useEffect(() => {
    body.current?.scrollTo(0, 0);
  }, [file?.id]);
  // Sur téléphone, l'aperçu est petit : l'analyse finie, il va jusqu'au problème.
  const analyzed = game.phase === "deciding";
  useEffect(() => {
    const pane = body.current!;
    const found = analyzed && onPhone() && pane.querySelector("mark, .bad");
    if (!found) return;
    const [frame, box] = [pane.getBoundingClientRect(), found.getBoundingClientRect()];
    pane.scrollTop += box.top - frame.top - Math.max(0, (frame.height - box.height) / 2);
    if (box.right > frame.right) pane.scrollLeft += Math.min(box.right - frame.right + 24, box.left - frame.left - 60);
  }, [file?.id, analyzed]);
  return (
    <section className={`preview raised${analyzed ? " preview-analyzed" : ""}`} aria-label={t.title}>
      <p className="preview-bar"><b>{t.title}</b> {preview && subtitle(preview)}</p>
      <div className={`preview-body sunken preview-${preview?.kind ?? "empty"}`} ref={body} tabIndex={preview ? 0 : -1}>
        {preview && <Content preview={preview} />}
      </div>
      {preview?.kind === "sheet" && <p className="preview-tabs" aria-hidden="true"><span>{preview.sheet}</span></p>}
    </section>
  );
}

function subtitle(preview: Preview): string {
  switch (preview.kind) {
    case "text": return fill(t.text, { count: String(preview.lines.length) });
    case "sheet": return fill(t.sheet, { sheet: preview.sheet });
    default: return t[preview.kind];
  }
}

function Content({ preview }: { preview: Preview }) {
  switch (preview.kind) {
    case "text":
      return <ol>{preview.lines.map((line, index) => <li key={index}><Text line={line} /></li>)}</ol>;
    case "document":
      return (
        <div className="preview-page">
          <h3>{preview.title}</h3>
          {preview.paragraphs.map((line, index) => <p key={index}><Text line={line} /></p>)}
        </div>
      );
    case "sheet":
      return <Sheet header={preview.header} rows={preview.rows} />;
    case "picture":
      return (
        <>
          <Picture name={preview.picture} label={preview.label} damaged={preview.damaged} />
          {preview.metadata && <Metadata {...preview.metadata} labels={[t.metadata, t.measured]} />}
        </>
      );
    case "archive":
      return (
        <>
          <Archive files={preview.files} />
          <Metadata {...preview.metadata} labels={[t.header, t.counted]} />
        </>
      );
    case "program":
      return (
        <>
          <Program rows={preview.rows} />
          <dl className="preview-metadata">
            <dt>{t.signer}</dt>
            <dd className={preview.signer.bad ? "bad" : undefined}>{preview.signer.text}</dd>
            <dt>{t.until}</dt>
            <dd className={preview.until.bad ? "bad" : undefined}>{preview.until.text}</dd>
          </dl>
        </>
      );
    case "library":
      return (
        <>
          <Library files={preview.files} />
          <dl className="preview-metadata">
            <dt>{t.neededCount}</dt>
            <dd>{preview.files.length}</dd>
            <dt>{t.missingCount}</dt>
            <dd className={preview.missing ? "bad" : undefined}>{preview.missing}</dd>
          </dl>
        </>
      );
    case "data":
      return (
        <>
          {preview.rows.length > 0 ? <Program rows={preview.rows} /> : <p className="preview-nothing"><mark>{t.empty}</mark></p>}
          <dl className="preview-metadata">
            <dt>{t.extension}</dt>
            <dd className={preview.wrong ? "bad" : undefined}>DAT</dd>
            <dt>{t.realType}</dt>
            <dd>{preview.realType ?? (preview.rows.length > 0 ? t.unknownType : t.noType)}</dd>
          </dl>
        </>
      );
  }
}

const Text = ({ line }: { line: Line }) =>
  line.map((piece, index) => (piece.bad ? <mark key={index}>{piece.fonts ? <Fonts text={piece.text} /> : piece.text}</mark> : piece.text));

/** Chaque mot dans la police suivante. */
const Fonts = ({ text }: { text: string }) =>
  text.split(" ").map((word, index) => <span key={index} className={`font-${index % 4}`}>{word} </span>);

/** Ce que le fichier dit de lui-même, à côté de la vérité. */
const Metadata = ({ written, real, labels }: Sizes & { labels: [string, string] }) => (
  <dl className="preview-metadata">
    <dt>{labels[0]}</dt>
    <dd className={written === real ? undefined : "bad"}>{written}</dd>
    <dt>{labels[1]}</dt>
    <dd>{real}</dd>
  </dl>
);

/** Le contenu d'une archive, un fichier par ligne. */
const Archive = ({ files }: { files: PackedFile[] }) => (
  <table>
    <thead><tr>{Object.values(t.packed).map((name) => <th key={name}>{name}</th>)}</tr></thead>
    <tbody>
      {files.map(({ name, sizeKb, date }) => (
        <tr key={name}>
          <td>{name}</td>
          <td className="number">{fill(inspectorText.sizeValue, { size: String(sizeKb) })}</td>
          <td>{date}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** Les fichiers dont une bibliothèque a besoin, et ceux qui manquent. */
const Library = ({ files }: { files: NeededFile[] }) => (
  <table>
    <thead><tr>{Object.values(t.needed).map((name) => <th key={name}>{name}</th>)}</tr></thead>
    <tbody>
      {files.map(({ name, version, found }) => (
        <tr key={name}>
          <td>{name}</td>
          <td className="number">{version}</td>
          <td className={found ? undefined : "bad"}>{found ? t.found : t.notFound}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

/** Un programme ouvert sans le lancer, ou un fichier de données : ses octets, puis les lettres qu'on y lit. */
const Program = ({ rows }: { rows: ByteRow[] }) => (
  <pre>
    {rows.map(({ bytes, letters }, index) => (
      <span key={index}><span aria-hidden="true">{bytes}</span><b>{letters}</b></span>
    ))}
  </pre>
);

/** Un tableur : lettres en haut, numéros à gauche, et la première ligne pour les titres. */
function Sheet({ header, rows }: { header: string[]; rows: Line[][] }) {
  return (
    <table>
      <thead>
        <tr aria-hidden="true"><th />{header.map((_, index) => <th key={index}>{String.fromCharCode(65 + index)}</th>)}</tr>
      </thead>
      <tbody>
        <tr><th aria-hidden="true">1</th>{header.map((name) => <td key={name} className="heading">{name}</td>)}</tr>
        {rows.map((cells, row) => (
          <tr key={row}>
            <th aria-hidden="true">{row + 2}</th>
            {cells.map((cell, index) => (
              <td key={index} className={cell[0].bad ? "bad" : /^\d+%?$/.test(cell[0].text) ? "number" : undefined}>
                {cell[0].text}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
