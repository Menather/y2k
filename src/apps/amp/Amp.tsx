import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../../desktop/icons";
import { Menu, moveFocus, type MenuItem } from "../../desktop/Menu";
import type { ContentProps } from "../../desktop/types";
import * as music from "../../music";
import { tracks } from "../../synth";
import { ampText as t, fill } from "../../text";
import { keyOf, plain } from "../inspector/Button";
import type { BoxId } from "./boxes";
import { Digits, Glyph, SpeakerIcon } from "./icons";
import "./amp.css";

const COLUMNS = 13;
const CELLS = 9; // carrés dans une colonne
const REFRESH_MS = 60;
const SEEK_STEP = 5;
const VOLUME_STEP = 10;

const clock = (time: number): string => {
  const whole = Math.floor(time);
  return `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
};
const fileName = (track: number): string => fill(t.file, { title: tracks[track]!.title });

/** Un libellé dont la lettre soulignée sert de raccourci. */
function Label({ text }: { text: string }) {
  const [before, after] = text.split("&");
  return after === undefined ? text : <>{before}<u>{after[0]}</u>{after.slice(1)}</>;
}

/** Bouton qui ouvre un menu, en haut ou en bas de la fenêtre. Avec un menu vide, il fait `whenEmpty`. */
function MenuButton({ label, className, items, up, whenEmpty }: { label: string; className: string; items: MenuItem[]; up?: boolean; whenEmpty?: () => void }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div className="amp-menu" data-menu-owner>
      <button ref={button} type="button" className={`${className}${open ? " pressed" : ""}`} data-key={keyOf(label)} aria-haspopup="menu" aria-expanded={open} onClick={() => (items.length ? setOpen(!open) : whenEmpty?.())}>
        <Label text={label} />
      </button>
      {open && (
        <div className={`amp-popup raised${up ? " up" : ""}`}>
          <Menu
            label={plain(label)}
            items={items}
            onClose={() => {
              // Même après un choix, le clavier reste dans la fenêtre : ses raccourcis marchent encore.
              setOpen(false);
              button.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}

function Spectrum() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setInterval(() => {
      music.levels(COLUMNS).forEach((level, index) => {
        (box.current!.children[index] as HTMLElement).style.height = `${(Math.round(level * CELLS) / CELLS) * 100}%`;
      });
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
  return <div className="amp-spectrum" ref={box} aria-hidden="true">{Array.from({ length: COLUMNS }, (_, index) => <i key={index} />)}</div>;
}

/** Curseur : à la souris ou aux flèches. */
function Slider({ label, value, max, step, spoken, className, onChange }: { label: string; value: number; max: number; step: number; spoken: string; className: string; onChange: (value: number) => void }) {
  return (
    <input
      type="range"
      className={className}
      aria-label={label}
      aria-valuetext={spoken}
      title={label}
      min={0}
      max={max}
      step={step}
      value={value}
      style={{ "--done": value / max } as CSSProperties}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

const quarter = (): number => Math.floor(music.position() * 4) / 4;

/** L'heure et la position avancent toutes seules : elles ont leur propre rythme. */
function usePosition(): number {
  const [time, setTime] = useState(quarter);
  useEffect(() => {
    const timer = setInterval(() => setTime(quarter()), REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
  return time;
}

function Seek({ track }: { track: number }) {
  const time = usePosition();
  const max = Math.floor(music.seconds[track]!);
  // Les flèches avancent de cinq secondes, la souris va où elle veut.
  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: SEEK_STEP, ArrowUp: SEEK_STEP, ArrowLeft: -SEEK_STEP, ArrowDown: -SEEK_STEP }[event.key];
    if (!step) return;
    event.preventDefault();
    music.seek(music.position() + step);
  };
  return (
    <div onKeyDown={onKeyDown}>
      <Slider className="amp-seek" label={t.position} value={Math.min(time, max)} max={max} step={0.25} spoken={clock(time)} onChange={music.seek} />
    </div>
  );
}

function Time() {
  const time = clock(usePosition());
  return <div role="img" aria-label={`${t.elapsed} ${time}`}><Digits time={time} /></div>;
}

export function Amp({ close, open }: ContentProps) {
  const player = music.usePlayer();
  const { list, current, status, shuffle, repeat, volume } = player;
  const [picked, setPicked] = useState(current);
  const selected = list.includes(picked) ? picked : current;
  const rows = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // Le morceau qui change est aussi celui qu'on voit sélectionné.
  useEffect(() => setPicked(current), [current]);

  const box = (id: BoxId) => open(id);
  const remove = () => {
    if (!music.remove(selected)) box("lastTrack");
  };
  const missing = music.removed();
  const add = missing.map((track) => ({ label: fileName(track), run: () => music.add(track) }));

  const transport: { name: "previous" | "play" | "pause" | "stop" | "next"; run: () => void; on?: boolean }[] = [
    { name: "previous", run: () => music.skip(-1) },
    { name: "play", run: () => music.play(), on: status === "playing" },
    { name: "pause", run: music.pause, on: status === "paused" },
    { name: "stop", run: music.stop },
    { name: "next", run: () => music.skip(1) },
  ];
  const options: { name: "shuffle" | "repeat"; run: () => void; on: boolean }[] = [
    { name: "shuffle", run: music.toggleShuffle, on: shuffle },
    { name: "repeat", run: music.toggleRepeat, on: repeat },
  ];
  const sorting: MenuItem[] = [
    { label: t.sortTitle, run: () => music.sort("title") },
    { label: t.sortTime, run: () => music.sort("time") },
    { label: t.reset, separated: true, run: music.resetList },
  ];
  const menus: [string, MenuItem[]][] = [
    [t.menus.file, [...(add.length ? add : [{ label: t.addLong, run: () => box("nothingToAdd") }]), { label: t.exit, separated: true, run: close }]],
    [t.menus.playback, transport.map(({ name, run }) => ({ label: t[name], run }))],
    [t.menus.playlist, [{ label: t.selectLong, run: () => setPicked(current) }, { label: t.removeLong, run: remove }, ...sorting.map((item, index) => (index ? item : { ...item, separated: true }))]],
    [t.menus.options, [
      ...options.map(({ name, run, on }) => ({ label: t[name], checked: on, run })),
      { label: t.louder, separated: true, disabled: volume === 100, run: () => music.setVolume(volume + VOLUME_STEP) },
      { label: t.quieter, disabled: volume === 0, run: () => music.setVolume(volume - VOLUME_STEP) },
    ]],
    [t.menus.help, [{ label: t.about, run: () => box("aboutAmp") }]],
  ];

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const button = root.current!.querySelector<HTMLButtonElement>(`[data-key="${CSS.escape(event.key.toLowerCase())}"]`);
    if (!button) return;
    event.preventDefault();
    button.focus();
    button.click();
  };

  const iconButton = (name: Parameters<typeof Glyph>[0]["name"], run: () => void, on?: boolean, toggle?: boolean): ReactNode => (
    <button key={name} type="button" className={`push${on ? " pressed" : ""}`} aria-label={t[name]} aria-pressed={toggle ? on : undefined} title={t[name]} onClick={run} data-autofocus={name === "play" || undefined}>
      <Glyph name={name} />
    </button>
  );

  return (
    <div className="amp" ref={root} onKeyDown={onKeyDown}>
      <div className="amp-menus">
        {menus.map(([label, items]) => <MenuButton key={label} label={label} className="amp-menu-button" items={items} />)}
      </div>
      <div className="amp-deck">
        <div className="amp-screen">
          <div className="amp-meter">
            <Spectrum />
            <Time />
          </div>
          <div className="amp-now">
            <p>{String(list.indexOf(current) + 1).padStart(2, "0")}. {fileName(current)}</p>
            <p>{player.loading ? t.loading : t.format.map((part) => <span key={part}>{part}</span>)}</p>
          </div>
          <div className="amp-badge"><Icon name="amp" size={48} /></div>
        </div>
        <Seek track={current} />
        <div className="amp-controls">
          {transport.map(({ name, run, on }) => iconButton(name, run, on))}
          <hr />
          {options.map(({ name, run, on }) => iconButton(name, run, on, true))}
          <hr />
          <SpeakerIcon />
          <Slider className="amp-volume" label={t.volume} value={volume} max={100} step={5} spoken={`${volume}%`} onChange={music.setVolume} />
        </div>
      </div>
      <div className="amp-list" role="group" aria-label={t.playlist}>
        <div className="amp-row amp-header" aria-hidden="true">
          <span>{t.columns.number}</span><span>{t.columns.title}</span><span>{t.columns.time}</span><span />
        </div>
        <div
          className="amp-rows"
          ref={rows}
          onKeyDown={(event) => {
            if (event.key === "Delete") remove();
            else if (!moveFocus(event.key, event.currentTarget)) return;
            event.preventDefault();
          }}
        >
          {list.map((track, index) => (
            <button
              key={track}
              type="button"
              className={`amp-row${track === selected ? " selected" : ""}`}
              aria-current={track === current}
              tabIndex={track === selected ? 0 : -1}
              onFocus={() => setPicked(track)}
              onDoubleClick={() => music.play(track)}
              // Un « clic » sans souris vient du clavier ou d'un lecteur d'écran : il joue tout de suite.
              onClick={(event) => event.detail === 0 && music.play(track)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <span>{fileName(track)}</span>
              <span>{clock(music.seconds[track]!)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="amp-foot">
        <MenuButton label={t.add} className="push" items={add} up whenEmpty={() => box("nothingToAdd")} />
        <button type="button" className="push" data-key={keyOf(t.remove)} title={t.removeLong} onClick={remove}><Label text={t.remove} /></button>
        <button type="button" className="push" data-key={keyOf(t.select)} title={t.selectLong} onClick={() => setPicked(current)}><Label text={t.select} /></button>
        <MenuButton label={t.misc} className="push" items={sorting} up />
        <hr />
        <p className="amp-total">
          {fill(list.length === 1 ? t.totalOne : t.total, { count: String(list.length), time: clock(list.reduce((sum, track) => sum + Math.floor(music.seconds[track]!), 0)) })}
        </p>
      </div>
    </div>
  );
}
