"use client";

import { useEffect, useState } from "react";
import { DATING, LEVELS, MOORD, QUESTIONS, type Level } from "@/lib/cards";

type Game = "dating" | "moord";
type View = "home" | Game | "rules" | "questions";
type Used = Record<string, number[]>;

const TEAMS = [1, 2, 3, 4];
const STORE = "nyarsspelen-v1";

const LEVEL_STYLE: Record<Level, { bg: string; text: string; soft: string; ink: string }> = {
  latt: { bg: "bg-latt", text: "text-white", soft: "bg-[#cfe8df]", ink: "text-[#17604f]" },
  mellan: { bg: "bg-gold", text: "text-navy", soft: "bg-[#f6e3a9]", ink: "text-[#8a5a00]" },
  svar: { bg: "bg-wine2", text: "text-white", soft: "bg-[#f3d5dd]", ink: "text-wine" },
  extra: { bg: "bg-[#3b5bb5]", text: "text-white", soft: "bg-[#d7def3]", ink: "text-navy2" },
};

const GAME_NAME: Record<Game, string> = { dating: "Datingshow", moord: "Het moordspel" };

function deckSize(game: Game, level: Level) {
  return (game === "dating" ? DATING[level] : MOORD[level])?.length ?? 0;
}

/** Varje lag får var fjärde kort, så att två lag aldrig drar samma kort. */
function teamDeck(game: Game, level: Level, team: number) {
  const out: number[] = [];
  for (let i = 0; i < deckSize(game, level); i++) if (i % TEAMS.length === team - 1) out.push(i);
  return out;
}

function Stars({ n }: { n: number }) {
  return <span aria-hidden className="tracking-widest">{"★".repeat(n)}</span>;
}

export default function Page() {
  const [ready, setReady] = useState(false);
  const [team, setTeam] = useState<number | null>(null);
  const [used, setUsed] = useState<Used>({});
  const [view, setView] = useState<View>("home");
  const [level, setLevel] = useState<Level | null>(null);
  const [card, setCard] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  const [question, setQuestion] = useState<string | null>(null);

  // Läs sparat lag och dragna kort från telefonen (finns kvar om sidan laddas om).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const s = JSON.parse(raw) as { team?: number; used?: Used };
        if (s.team && TEAMS.includes(s.team)) setTeam(s.team);
        if (s.used) setUsed(s.used);
      }
    } catch {
      /* privat läge eller trasig data – börja om från början */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ team, used }));
    } catch {
      /* går inte att spara – appen fungerar ändå tills sidan laddas om */
    }
  }, [ready, team, used]);

  function go(v: View) {
    setView(v);
    setLevel(null);
    setCard(null);
    setShown(false);
    window.scrollTo(0, 0);
  }

  function pickTeam(t: number) {
    if (t !== team) setUsed({});
    setTeam(t);
  }

  const game = view === "dating" || view === "moord" ? view : null;
  const key = game && level ? `${game}-${level}` : "";
  const deck = game && level && team ? teamDeck(game, level, team) : [];
  const left = deck.filter((i) => !(used[key] ?? []).includes(i));

  function draw() {
    if (!left.length) return;
    const pick = left[Math.floor(Math.random() * left.length)];
    setUsed((u) => ({ ...u, [key]: [...(u[key] ?? []), pick] }));
    setCard(pick);
    setShown(false);
  }

  function reshuffle() {
    setUsed((u) => ({ ...u, [key]: [] }));
    setCard(null);
    setShown(false);
  }

  function chooseLevel(l: Level | null) {
    setLevel(l);
    setCard(null);
    setShown(false);
  }

  if (!ready) return <main className="min-h-dvh" />;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
      {view !== "home" && (
        <button
          onClick={() => (game && level ? chooseLevel(null) : go("home"))}
          className="mb-4 self-start rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-cream active:bg-white/20"
        >
          ← {game && level ? "Byt svårighetsgrad" : "Till start"}
        </button>
      )}

      {view === "home" && (
        <>
          <header className="pb-6 pt-6 text-center">
            <p className="text-[0.7rem] font-extrabold uppercase tracking-[0.3em] text-gold">
              Gott nytt år · Gelukkig Nieuwjaar
            </p>
            <h1 className="mt-2 font-display text-6xl leading-none text-gold [text-shadow:0_4px_0_#7a1736]">
              Nyårsspelen
            </h1>
          </header>

          <section className="rounded-3xl border border-gold/40 bg-white/5 p-4">
            <h2 className="font-display text-xl text-gold">1. Vilket lag är ni?</h2>
            <p className="mt-1 text-sm text-cream/80">
              Varje lag väljer sitt eget nummer. Då får inga lag samma kort.
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2">
              {TEAMS.map((t) => (
                <button
                  key={t}
                  onClick={() => pickTeam(t)}
                  aria-pressed={team === t}
                  className={`rounded-2xl py-3 font-display text-2xl transition ${
                    team === t ? "bg-gold text-navy shadow-[0_4px_0_#7a1736]" : "bg-cream/10 text-cream active:bg-cream/20"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </section>

          <section className={`mt-5 transition ${team ? "" : "pointer-events-none opacity-40"}`}>
            <h2 className="font-display text-xl text-gold">2. Välj spel</h2>
            <div className="mt-3 grid gap-3">
              <button
                onClick={() => go("dating")}
                className="rounded-3xl bg-cream p-5 text-left text-ink shadow-[0_6px_0_#f2c14e] active:translate-y-1 active:shadow-[0_2px_0_#f2c14e]"
              >
                <span className="font-display text-3xl text-wine">♥ Datingshow</span>
                <span className="mt-1 block text-sm font-bold">Dra hemliga roller till panelen</span>
              </button>
              <button
                onClick={() => go("moord")}
                className="rounded-3xl bg-cream p-5 text-left text-ink shadow-[0_6px_0_#a0274b] active:translate-y-1 active:shadow-[0_2px_0_#a0274b]"
              >
                <span className="font-display text-3xl text-wine">Het moordspel</span>
                <span className="mt-1 block text-sm font-bold">Vem, var och med vad – som charad i kedja</span>
              </button>
            </div>
          </section>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button onClick={() => go("questions")} className="rounded-2xl bg-white/10 px-3 py-4 font-display text-lg text-cream active:bg-white/20">
              Dejtarens frågor
            </button>
            <button onClick={() => go("rules")} className="rounded-2xl bg-white/10 px-3 py-4 font-display text-lg text-cream active:bg-white/20">
              Regler
            </button>
          </div>
        </>
      )}

      {game && !level && (
        <>
          <h1 className="font-display text-4xl text-gold">{GAME_NAME[game]}</h1>
          <p className="mt-1 text-sm font-bold text-cream/80">Lag {team} · välj svårighetsgrad</p>
          <div className="mt-5 grid gap-3">
            {LEVELS.filter((l) => deckSize(game, l.key) > 0).map((l) => {
              const s = LEVEL_STYLE[l.key];
              const k = `${game}-${l.key}`;
              const n = teamDeck(game, l.key, team!).filter((i) => !(used[k] ?? []).includes(i)).length;
              return (
                <button
                  key={l.key}
                  onClick={() => chooseLevel(l.key)}
                  className={`flex items-center justify-between rounded-3xl ${s.bg} ${s.text} px-5 py-5 text-left shadow-[0_5px_0_rgba(0,0,0,0.35)] active:translate-y-1 active:shadow-none`}
                >
                  <span>
                    <span className="block font-display text-2xl">{l.name}</span>
                    <span className="text-sm font-bold opacity-90">
                      <Stars n={l.points} /> · {n} kort kvar
                    </span>
                  </span>
                  <span className="font-display text-3xl">{l.points} p</span>
                </button>
              );
            })}
          </div>
          <p className="mt-5 text-sm text-cream/70">
            {game === "dating"
              ? "Poäng: varje rätt gissad roll ger kortets poäng. Säger du ett förbjudet ord ger ditt kort 0."
              : "Poäng: varje rätt del – vem, var och med vad – ger kortets poäng."}
          </p>
        </>
      )}

      {game && level && (
        <CardScreen
          game={game}
          level={level}
          team={team!}
          card={card}
          shown={shown}
          left={left.length}
          onShow={() => setShown(true)}
          onHide={() => setShown(false)}
          onDraw={draw}
          onReshuffle={reshuffle}
        />
      )}

      {view === "questions" && (
        <>
          <h1 className="font-display text-4xl text-gold">Dejtarens frågor</h1>
          <p className="mt-1 text-sm text-cream/80">Välj tre frågor – eller låt slumpen bestämma.</p>
          <button
            onClick={() => {
              const all = QUESTIONS.flatMap((q) => q.items);
              setQuestion(all[Math.floor(Math.random() * all.length)]);
            }}
            className="mt-4 rounded-3xl bg-gold px-5 py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none"
          >
            Slumpa en fråga
          </button>
          {question && (
            <p key={question} className="pop mt-4 rounded-3xl bg-cream p-5 font-display text-2xl leading-snug text-wine">
              {question}
            </p>
          )}
          {QUESTIONS.map((q) => (
            <section key={q.title} className="mt-6">
              <h2 className="border-b-2 border-gold/60 pb-1 font-display text-xl text-gold">{q.title}</h2>
              <ul className="mt-2 grid gap-2">
                {q.items.map((it) => (
                  <li key={it} className="rounded-xl bg-white/5 px-3 py-2 text-[0.95rem]">
                    {it}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      {view === "rules" && <Rules />}
    </main>
  );
}

function CardScreen(p: {
  game: Game;
  level: Level;
  team: number;
  card: number | null;
  shown: boolean;
  left: number;
  onShow: () => void;
  onHide: () => void;
  onDraw: () => void;
  onReshuffle: () => void;
}) {
  const lvl = LEVELS.find((l) => l.key === p.level)!;
  const s = LEVEL_STYLE[p.level];
  const dating = p.game === "dating" && p.card !== null ? DATING[p.level][p.card] : null;
  const moord = p.game === "moord" && p.card !== null ? MOORD[p.level]?.[p.card] : null;

  return (
    <>
      <div className="flex items-end justify-between">
        <h1 className="font-display text-3xl text-gold">{GAME_NAME[p.game]}</h1>
        <span className={`rounded-full ${s.bg} ${s.text} px-3 py-1 text-sm font-extrabold`}>
          {lvl.name} · {lvl.points} p
        </span>
      </div>
      <p className="mt-1 text-sm font-bold text-cream/70">
        Lag {p.team} · {p.left} kort kvar i högen
      </p>

      <div className="mt-5 flex min-h-[23rem] flex-col">
        {p.card === null && (
          <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-cream/30 p-6 text-center">
            {p.left > 0 ? (
              <p className="text-cream/80">
                {p.game === "dating"
                  ? "Varje kandidat drar ett eget kort. Dejtaren får inte se skärmen!"
                  : "Bara den första i kedjan får se kortet."}
              </p>
            ) : (
              <p className="text-cream/80">Den här högen är slut för ert lag. Byt svårighetsgrad eller blanda om.</p>
            )}
          </div>
        )}

        {p.card !== null && !p.shown && (
          <button
            key={`cover-${p.card}`}
            onClick={p.onShow}
            className="pop flex flex-1 flex-col items-center justify-center rounded-3xl bg-navy2 p-6 text-center shadow-[inset_0_0_0_3px_#f2c14e]"
          >
            <span className="font-display text-5xl text-gold">★</span>
            <span className="mt-3 font-display text-2xl text-cream">Kortet är draget</span>
            <span className="mt-2 text-sm text-cream/80">
              {p.game === "dating" ? "Ge telefonen till den som ska spela rollen." : "Ge telefonen till den första i kedjan."}
            </span>
            <span className="mt-5 rounded-full bg-gold px-5 py-2 font-extrabold text-navy">Tryck för att visa</span>
          </button>
        )}

        {p.card !== null && p.shown && (
          <article key={`card-${p.card}`} className="pop flex flex-1 flex-col overflow-hidden rounded-3xl bg-cream text-ink">
            <div className={`${s.bg} ${s.text} flex items-center justify-between px-5 py-2 text-sm font-extrabold uppercase tracking-wider`}>
              <span>{GAME_NAME[p.game]}</span>
              <Stars n={lvl.points} />
            </div>

            {dating && (
              <div className="flex flex-1 flex-col p-5">
                <h2 className={`font-display text-4xl leading-tight ${s.ink}`}>{dating.role}</h2>
                <p className="mt-4 text-[0.7rem] font-extrabold uppercase tracking-widest text-ink/60">Speltips</p>
                <p className="mt-1 text-lg leading-snug">{dating.tip}</p>
                <div className={`mt-auto rounded-2xl ${s.soft} p-3`}>
                  <p className="text-[0.7rem] font-extrabold uppercase tracking-widest text-[#8f1027]">Säg inte</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {dating.forbidden.map((w) => (
                      <span key={w} className="rounded-full bg-white px-3 py-1 text-base font-extrabold text-[#8f1027] line-through decoration-2">
                        {w}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {moord && (
              <div className="flex flex-1 flex-col justify-around p-5">
                {(
                  [
                    ["Vem", moord.vem],
                    ["Var", moord.var],
                    ["Med vad", moord.medVad],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="border-b border-dotted border-ink/25 py-3 last:border-0">
                    <span className={`rounded-full ${s.soft} px-3 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-widest`}>{label}</span>
                    <p className={`mt-1 font-display text-3xl leading-tight ${s.ink}`}>{value}</p>
                  </div>
                ))}
              </div>
            )}
          </article>
        )}
      </div>

      <div className="mt-5 grid gap-3">
        {p.card !== null && p.shown && (
          <button onClick={p.onHide} className="rounded-2xl bg-white/10 py-3 font-display text-xl text-cream active:bg-white/20">
            Dölj kortet
          </button>
        )}
        {p.left > 0 ? (
          <button
            onClick={p.onDraw}
            className="rounded-3xl bg-gold py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none"
          >
            {p.card === null ? "Dra kort" : "Dra nästa kort"}
          </button>
        ) : (
          <button onClick={p.onReshuffle} className="rounded-3xl bg-wine2 py-4 font-display text-xl text-white active:opacity-80">
            Blanda om högen
          </button>
        )}
      </div>
    </>
  );
}

function Rules() {
  const box = "mt-4 rounded-3xl bg-cream p-5 text-ink";
  const h = "font-display text-2xl text-wine";
  const ol = "mt-2 list-decimal space-y-1.5 pl-5 text-[0.95rem] leading-snug";
  return (
    <>
      <h1 className="font-display text-4xl text-gold">Regler</h1>
      <div className="mt-3 flex flex-wrap gap-2 text-sm font-extrabold">
        {LEVELS.map((l) => (
          <span key={l.key} className={`rounded-full px-3 py-1 ${LEVEL_STYLE[l.key].bg} ${LEVEL_STYLE[l.key].text}`}>
            {l.name} {l.points} p
          </span>
        ))}
      </div>

      <section className={box}>
        <h2 className={h}>♥ Datingshow</h2>
        <ol className={ol}>
          <li>Laget väljer en dejtare som går ut ur rummet.</li>
          <li>Tre lagkamrater drar varsitt kort i appen. Skicka telefonen mellan er och dölj kortet emellan.</li>
          <li>Dejtaren ställer tre frågor. Alla tre svarar i roll på varje fråga.</li>
          <li>Dejtaren gissar vem var och en är.</li>
        </ol>
        <p className="mt-3 rounded-xl bg-[#f3e6bf] p-3 text-sm">
          <b>Poäng:</b> rätt roll ger kortets poäng. Säger du ett förbjudet ord ger ditt kort 0.
        </p>
      </section>

      <section className={box}>
        <h2 className={h}>Het moordspel</h2>
        <ol className={ol}>
          <li>Laget ställer sig på rad. Alla utom den första vänder sig bort.</li>
          <li>Den första drar ett kort och spelar upp vem, var och med vad – bara charader och rappakalja, inga riktiga ord. Max 1 minut.</li>
          <li>Tvåan visar för trean, och så vidare.</li>
          <li>Den sista gissar alla tre delarna.</li>
        </ol>
        <p className="mt-3 rounded-xl bg-[#f3e6bf] p-3 text-sm">
          <b>Poäng:</b> varje rätt del ger kortets poäng.
        </p>
      </section>

      <section className={box}>
        <h2 className="font-display text-2xl text-navy2">Sjoelen</h2>
        <ol className={ol}>
          <li>Alla spelar för sig själva, med 30 puckar.</li>
          <li>Puckar som inte gick in skjuts om – högst tre varv.</li>
          <li>Facken ger 2 · 3 · 4 · 1 poäng per puck.</li>
          <li>En puck i alla fyra fack ger 20 poäng i stället för 10.</li>
        </ol>
        <p className="mt-3 rounded-xl bg-[#f3e6bf] p-3 text-sm">
          <b>Egen tävling:</b> två försök var, det bästa räknas.
        </p>
      </section>

      <section className="mt-4 rounded-3xl border border-gold/40 bg-white/5 p-5 text-[0.95rem] leading-snug">
        <h2 className="font-display text-xl text-gold">Bra att veta</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Fyra lag med fyra spelare: två vuxna, ett större och ett mindre barn.</li>
          <li>De yngsta är jokrar. De hoppar in och ut och kan bara ge bonuspoäng.</li>
          <li>De andra lagen dömer, och ”nästan rätt” räknas.</li>
          <li>Börja med de lätta korten första varvet.</li>
        </ul>
      </section>
    </>
  );
}
