"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Lottery from "@/components/Lottery";
import Talk from "@/components/Talk";
import { DATING, LEVELS, MOORD, QUESTIONS, type Level } from "@/lib/cards";
import { cardKey, db, isDuplicate, isMissingTable, T, TABLE, type Drawn, type Player, type Point, type SjoelRow } from "@/lib/db";

type Game = "dating" | "moord";
type View = "home" | Game | "rules" | "questions" | "score" | "invite" | "watch" | "sjoelen" | "mine" | "final" | "talk" | "team" | "more" | "lottery";
/** Skärmarna som nås direkt från menyn längst ner. */
const TABS: View[] = ["home", "watch", "score", "team", "more"];
/** off = Supabase är inte inkopplat, nosql = SQL-filen är inte körd, error = ingen kontakt just nu */
type Share = "off" | "checking" | "ok" | "nosql" | "error";
type Sjoeler = { name: string; score: number };
type Used = Record<string, number[]>;

const TEAMS = [1, 2, 3, 4];
const STORE = "nyarsspelen-v1";
const SITE = "nyarsspelen-khaki.vercel.app";
/** Hur länge ett draget kort räknas som "pågående" på tittarsidan och under Mitt kort. */
const FRESH = 30 * 60 * 1000;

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
  const [scores, setScores] = useState<number[]>(TEAMS.map(() => 0));
  const [sjoelen, setSjoelen] = useState<Sjoeler[]>([]);
  const [share, setShare] = useState<Share>(db ? "checking" : "off");
  const [taken, setTaken] = useState<{ niva: string; kort: number }[]>([]);
  const [busy, setBusy] = useState(false);
  /** null = inte kontrollerat, false = SQL-fil 02 är inte körd, true = lag, spelare och poäng delas */
  const [v2, setV2] = useState<boolean | null>(null);
  const [teamNames, setTeamNames] = useState<Record<number, string>>({});
  const [players, setPlayers] = useState<Player[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [sjoelRows, setSjoelRows] = useState<SjoelRow[]>([]);
  const [who, setWho] = useState<string | null>(null);
  /** Vem som håller i den här telefonen (sparas i telefonen). */
  const [me, setMe] = useState<string | null>(null);
  const [cards, setCards] = useState<Drawn[]>([]);
  /** true när SQL-fil 03 är körd (lagledare och ålder). */
  const [v3, setV3] = useState(false);
  const [cardWho, setCardWho] = useState<string | null>(null);

  /** Hämtar lag, spelare, poäng och Sjoelen-resultat som alla telefoner delar. */
  const refresh = useCallback(async () => {
    if (!db) return;
    // Kolumnerna ledare och alder finns först när SQL-fil 03 är körd.
    let sp = await db.from(T.spelare).select("id,lag,namn,joker,ledare,alder").order("id");
    const extra = !sp.error;
    if (sp.error) sp = (await db.from(T.spelare).select("id,lag,namn,joker").order("id")) as unknown as typeof sp;
    const [l, po, sj, ca] = await Promise.all([
      db.from(T.lag).select("lag,namn"),
      db.from(T.poang).select("id,lag,poang,spel,notering,kalla").order("id"),
      db.from(T.sjoelen).select("id,namn,lag,poang").order("id"),
      db.from(TABLE).select("spel,niva,kort,lag,skapad,spelare").order("skapad", { ascending: false }).limit(60),
    ]);
    const err = l.error ?? sp.error ?? po.error ?? sj.error ?? ca.error;
    if (err) {
      if (isMissingTable(err)) setV2(false);
      return;
    }
    setTeamNames(Object.fromEntries((l.data ?? []).map((r) => [r.lag as number, r.namn as string])));
    setPlayers((sp.data ?? []) as Player[]);
    setV3(extra);
    setPoints((po.data ?? []) as Point[]);
    setSjoelRows((sj.data ?? []) as SjoelRow[]);
    setCards((ca.data ?? []) as Drawn[]);
    setV2(true);
  }, []);

  useEffect(() => {
    if (share !== "ok") return;
    void refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [share, refresh]);

  // Finns den delade tabellen? Avgör om korten delas mellan telefonerna.
  useEffect(() => {
    if (!db) return;
    db.from(TABLE).select("kort").limit(1).then(({ error }) => {
      setShare(!error ? "ok" : isMissingTable(error) ? "nosql" : "error");
    });
  }, []);

  /** Hämtar vilka kort som redan är dragna i ett spel, av alla lag. */
  async function loadTaken(g: Game) {
    if (!db || share !== "ok") return null;
    const { data, error } = await db.from(TABLE).select("niva,kort").eq("spel", g);
    if (error) {
      setShare(isMissingTable(error) ? "nosql" : "error");
      return null;
    }
    setTaken(data ?? []);
    return data ?? [];
  }

  // Läs sparat lag och dragna kort från telefonen (finns kvar om sidan laddas om).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const s = JSON.parse(raw) as { team?: number; me?: string; used?: Used; scores?: number[]; sjoelen?: Sjoeler[] };
        if (s.team && TEAMS.includes(s.team)) setTeam(s.team);
        if (s.used) setUsed(s.used);
        if (typeof s.me === "string" && s.me) setMe(s.me);
        if (Array.isArray(s.scores) && s.scores.length === TEAMS.length) setScores(s.scores);
        if (Array.isArray(s.sjoelen)) setSjoelen(s.sjoelen);
      }
    } catch {
      /* privat läge eller trasig data – börja om från början */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ team, me, used, scores, sjoelen }));
    } catch {
      /* går inte att spara – appen fungerar ändå tills sidan laddas om */
    }
  }, [ready, team, me, used, scores, sjoelen]);

  /** Byter skärm. Varje steg läggs i webbläsarens historik, så telefonens bakåtknapp går ett steg bakåt. */
  function apply(v: View, l: Level | null) {
    setView(v);
    setLevel(l);
    setCard(null);
    setShown(false);
    setWho(null);
    setCardWho(null);
    window.scrollTo(0, 0);
    if (v === "dating" || v === "moord") void loadTaken(v);
  }
  const applyRef = useRef(apply);
  useEffect(() => {
    applyRef.current = apply;
  });

  useEffect(() => {
    history.replaceState({ view: "home", level: null }, "");
    const onPop = (e: PopStateEvent) => {
      const st = e.state as { view?: View; level?: Level | null } | null;
      applyRef.current(st?.view ?? "home", st?.level ?? null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function go(v: View) {
    if (v === view && !level) return;
    history.pushState({ view: v, level: null }, "");
    apply(v, null);
  }

  /** Tryck på ditt namn i listan över alla spelare: då väljs både lag och person på en gång. */
  function iAm(m: Player) {
    if (m.lag !== team) setUsed({});
    setTeam(m.lag);
    setMe(m.namn);
    go("home");
  }

  function pickTeam(t: number) {
    if (t !== team) {
      setUsed({});
      setMe(null);
    }
    setTeam(t);
  }

  const game = view === "dating" || view === "moord" ? view : null;
  const shared = share === "ok";
  const key = game && level ? `${game}-${level}` : "";

  /** Kort som går att dra. Delat läge: alla kort som inget lag har dragit. Annars lagets egen fjärdedel. */
  function available(g: Game, l: Level, rows = taken) {
    if (shared) {
      const gone = new Set(rows.filter((r) => r.niva === l).map((r) => r.kort));
      return Array.from({ length: deckSize(g, l) }, (_, i) => i).filter((i) => !gone.has(i));
    }
    const k = `${g}-${l}`;
    return teamDeck(g, l, team ?? 1).filter((i) => !(used[k] ?? []).includes(i));
  }
  const left = game && level ? available(game, level) : [];

  function show(pick: number) {
    setCardWho(who);
    setWho(null);
    setUsed((u) => ({ ...u, [key]: [...(u[key] ?? []), pick] }));
    setCard(pick);
    setShown(false);
  }

  async function draw() {
    if (!game || !level || !team || busy) return;
    if (!db || !shared) {
      if (left.length) show(left[Math.floor(Math.random() * left.length)]);
      return;
    }
    setBusy(true);
    try {
      let rows = (await loadTaken(game)) ?? taken;
      // Två telefoner kan råka välja samma kort samtidigt. Databasen stoppar det andra, och då drar vi om.
      for (let attempt = 0; attempt < 6; attempt++) {
        const free = available(game, level, rows);
        if (!free.length) return;
        const pick = free[Math.floor(Math.random() * free.length)];
        const { error } = await db.from(TABLE).insert({ spel: game, niva: level, kort: pick, lag: team, ...(v2 && who ? { spelare: who } : {}) });
        if (!error) {
          setTaken([...rows, { niva: level, kort: pick }]);
          show(pick);
          return;
        }
        if (isDuplicate(error)) {
          rows = [...rows, { niva: level, kort: pick }];
          continue;
        }
        setShare(isMissingTable(error) ? "nosql" : "error");
        // Ingen kontakt med databasen: dra ur lagets egen hög så att spelet kan fortsätta.
        const own = teamDeck(game, level, team).filter((i) => !(used[key] ?? []).includes(i));
        if (own.length) show(own[Math.floor(Math.random() * own.length)]);
        return;
      }
    } finally {
      setBusy(false);
    }
  }

  async function reshuffle() {
    if (!game || !level) return;
    if (db && shared) {
      const { error } = await db.from(TABLE).delete().eq("spel", game).eq("niva", level);
      if (error) setShare(isMissingTable(error) ? "nosql" : "error");
      await loadTaken(game);
    }
    setUsed((u) => ({ ...u, [key]: [] }));
    setCard(null);
    setShown(false);
  }

  function chooseLevel(l: Level) {
    history.pushState({ view, level: l }, "");
    apply(view, l);
  }

  /** Lägger tillbaka det senast dragna kortet i högen, om någon drog fel. */
  async function undoCard() {
    if (!game || !level || card === null) return;
    const c = card;
    if (db && shared) {
      await db.from(TABLE).delete().eq("spel", game).eq("niva", level).eq("kort", c);
      await loadTaken(game);
      void refresh();
    }
    setUsed((u) => ({ ...u, [key]: (u[key] ?? []).filter((i) => i !== c) }));
    setCard(null);
    setShown(false);
    setCardWho(null);
  }

  const full = shared && !!v2;
  const myCards = full && me && team ? cards.filter((c) => c.lag === team && c.spelare === me && Date.now() - new Date(c.skapad).getTime() < FRESH) : [];
  const total = (t: number) => points.filter((x) => x.lag === t).reduce((a, x) => a + x.poang, 0);

  if (!ready) return <main className="min-h-dvh" />;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-32 pt-[max(1.25rem,env(safe-area-inset-top))]">
      {(!TABS.includes(view) || (game && level)) && (
        <button
          onClick={() => history.back()}
          className="mb-4 self-start rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-cream active:bg-white/20"
        >
          ← {game && level ? "Byt svårighetsgrad" : "Tillbaka"}
        </button>
      )}

      {view === "home" && (
        <>
          <header className="flex items-center justify-between gap-3 pb-5 pt-1">
            <div className="min-w-0">
              <p className="text-[0.6rem] font-extrabold uppercase tracking-[0.25em] text-gold">Gott nytt år · Gelukkig Nieuwjaar</p>
              <h1 className="font-display text-[2.6rem] leading-none text-gold [text-shadow:0_3px_0_#7a1736]">Nyårsspelen</h1>
            </div>
            <button
              onClick={() => go("team")}
              aria-label="Ditt lag"
              className={`shrink-0 rounded-2xl px-3 py-2 text-center leading-tight ${team ? "bg-white/10 text-cream" : "bg-gold text-navy"}`}
            >
              <span className="block font-display text-lg">{team ? `Lag ${team}` : "Välj lag"}</span>
              {team && <span className="block max-w-[6.5rem] truncate text-[0.65rem] font-extrabold opacity-80">{me ?? "Vem är du?"}</span>}
            </button>
          </header>

          {!team && (
            <button onClick={() => go("team")} className="mb-4 rounded-3xl bg-gold p-5 text-left text-navy shadow-[0_5px_0_#7a1736]">
              <span className="font-display text-2xl">Börja här: tryck på ditt namn</span>
              <span className="block text-sm font-extrabold">Då hamnar du i rätt lag, och så är du med.</span>
            </button>
          )}
          {team && (
            <p className="mb-4 text-lg font-bold text-cream">
              {me ? `Hej ${me}!` : "Hej!"} Du spelar i <span className="text-gold">{teamNames[team] || `lag ${team}`}</span>.
              {full && !me && (
                <button onClick={() => go("team")} className="ml-1 underline">Välj ditt namn</button>
              )}
            </p>
          )}

          {myCards.length > 0 && (
            <button onClick={() => go("mine")} className="pop mb-4 rounded-3xl bg-gold p-4 text-left text-navy shadow-[0_5px_0_#7a1736]">
              <span className="font-display text-2xl">★ Du har fått ett kort, {me}!</span>
              <span className="block text-sm font-extrabold">Tryck för att se det – låt ingen annan titta.</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["dating", "Datingshow", "Hemliga roller i panelen", "bg-wine2 text-white", "M12 20.5S3.5 15 3.5 9.2A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 8.5 1.9C20.5 15 12 20.5 12 20.5Z", true],
                ["moord", "Het moordspel", "Charader i kedja", "bg-gold text-navy", "M10.5 3.5a7 7 0 1 0 4.4 12.5l4.3 4.3 1.8-1.8-4.3-4.3A7 7 0 0 0 10.5 3.5Zm0 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z", true],
                ["sjoelen", "Sjoelen", "Topplista och resultat", "bg-[#3b5bb5] text-white", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7Z", false],
                ["talk", "Samtalsspelet", "Heta åsikter och fler", "bg-latt text-white", "M4 4.5h16v11H9.5L5 19.5v-4H4v-11Z", false],
              ] as const
            ).map(([v, name, sub, color, icon, needsTeam]) => (
              <button
                key={v}
                onClick={() => go(needsTeam && !team ? "team" : v)}
                className={`flex aspect-[1/1.02] flex-col justify-between rounded-[1.75rem] ${color} p-4 text-left shadow-[0_6px_0_rgba(0,0,0,0.35)] active:translate-y-1 active:shadow-none`}
              >
                <svg viewBox="0 0 24 24" className="h-12 w-12" aria-hidden>
                  <path d={icon} fill="currentColor" fillRule="evenodd" />
                </svg>
                <span>
                  <span className="block font-display text-[1.45rem] leading-tight">{name}</span>
                  <span className="mt-0.5 block text-xs font-extrabold opacity-85">{sub}</span>
                </span>
              </button>
            ))}
          </div>

          {full && (
            <>
              <section className="mt-6 rounded-3xl bg-white/5 p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-xl text-gold">Ställningen</h2>
                  <button onClick={() => go("score")} className="text-sm font-extrabold text-cream/80 underline">Poängtavlan</button>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {TEAMS.map((t) => {
                    const lead = total(t) > 0 && total(t) === Math.max(...TEAMS.map(total));
                    return (
                      <div key={t} className={`rounded-2xl px-1 py-2 text-center ${lead ? "bg-gold text-navy" : "bg-cream/10 text-cream"}`}>
                        <p className="font-display text-3xl tabular-nums leading-none">{total(t)}</p>
                        <p className="mt-1 truncate text-[0.65rem] font-extrabold">{teamNames[t] || `Lag ${t}`}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section className="mt-3 rounded-3xl bg-white/5 p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-xl text-gold">Sjoelen – topp 5</h2>
                  <button onClick={() => go("sjoelen")} className="text-sm font-extrabold text-cream/80 underline">Lägg in resultat</button>
                </div>
                <SjoelBoard players={players} teamNames={teamNames} sjoelRows={sjoelRows} refresh={refresh} me={me} compact />
              </section>
            </>
          )}
        </>
      )}

      {view === "team" && (
        <>
          <h1 className="font-display text-4xl text-gold">Ditt lag</h1>
          <p className="mb-4 mt-1 text-sm text-cream/80">Välj lag, skriv in spelarna och tryck på ditt eget namn.</p>
          {full && players.length > 0 && (
            <section className="mb-4 rounded-3xl bg-cream p-4 text-ink">
              <h2 className="font-display text-2xl text-wine">Vem är du?</h2>
              <p className="text-sm font-bold text-ink/70">Tryck på ditt namn, så hamnar du i rätt lag direkt.</p>
              {TEAMS.map((t) => {
                const list = players.filter((x) => x.lag === t);
                if (!list.length) return null;
                return (
                  <div key={t} className="mt-3">
                    <p className="text-xs font-extrabold uppercase tracking-widest text-ink/60">{teamNames[t] ? `${teamNames[t]} · lag ${t}` : `Lag ${t}`}</p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {list.map((m) => {
                        const mine = me === m.namn && team === m.lag;
                        return (
                          <button
                            key={m.id}
                            onClick={() => iAm(m)}
                            aria-pressed={mine}
                            className={`rounded-full px-4 py-2 font-extrabold ${mine ? "bg-gold text-navy shadow-[0_3px_0_#7a1736]" : "bg-navy2 text-cream"}`}
                          >
                            {mine ? "✓ " : ""}
                            {m.namn}
                            {m.ledare ? " ⚑" : ""}
                            {m.joker ? " ★" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
          <button onClick={() => go("lottery")} className="mb-4 flex items-center justify-between rounded-3xl border-2 border-gold bg-navy2 px-5 py-4 text-left">
            <span>
              <span className="block font-display text-2xl text-gold">Slumpa lag</span>
              <span className="text-sm font-bold text-cream/80">Skriv in alla med ålder – appen gör rättvisa lag</span>
            </span>
            <span className="font-display text-2xl text-gold">›</span>
          </button>
          <section className="rounded-3xl border border-gold/40 bg-white/5 p-4">
            <h2 className="font-display text-xl text-gold">Vilket lag är ni?</h2>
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
                  {teamNames[t] && <span className="block truncate px-1 font-sans text-[0.65rem] font-extrabold leading-tight">{teamNames[t]}</span>}
                </button>
              ))}
            </div>
          </section>

          {team && shared && v2 && (
            <TeamPanel key={team} team={team} name={teamNames[team] ?? ""} members={players.filter((x) => x.lag === team)} me={me} setMe={setMe} refresh={refresh} />
          )}
          {shared && v2 === false && (
            <p className="mt-4 rounded-2xl bg-wine2 p-4 text-sm font-bold text-white">
              Lagnamn, spelare och gemensam poängtavla är inte igång: SQL-filen 02-lag-spelare-poang.sql är inte körd i
              Supabase. Korten delas ändå mellan telefonerna.
            </p>
          )}

          {share === "nosql" && (
            <p className="mt-4 rounded-2xl bg-wine2 p-4 text-sm font-bold text-white">
              Delningen mellan telefonerna är inte igång: SQL-filen 01-dragna-kort.sql är inte körd i Supabase. Appen
              fungerar ändå, men lagen ser inte varandras kort.
            </p>
          )}
          {share === "error" && (
            <p className="mt-4 rounded-2xl bg-wine2 p-4 text-sm font-bold text-white">
              Ingen kontakt med databasen just nu. Korten dras ur lagets egen hög tills vidare.
            </p>
          )}

          {team && (
            <button onClick={() => go("home")} className="mt-5 rounded-3xl bg-gold py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none">
              Klart – till spelen
            </button>
          )}
        </>
      )}

      {view === "more" && (
        <>
          <h1 className="font-display text-4xl text-gold">Mer</h1>
          <div className="mt-4 grid gap-3">
            {(
              [
                ["questions", "Dejtarens frågor", "30 frågor till Datingshow, med slumpknapp"],
                ["rules", "Regler", "Så spelar ni alla spelen"],
                ["invite", "QR-kod", "Bjud in fler och lägg appen på hemskärmen"],
                ...(full ? ([["final", "★ Kora vinnarna", "Visa kvällens lag och sjoelmästare"]] as const) : []),
              ] as const
            ).map(([v, name, sub]) => (
              <button key={v} onClick={() => go(v)} className="flex items-center justify-between rounded-3xl bg-white/10 px-5 py-4 text-left active:bg-white/20">
                <span>
                  <span className="block font-display text-2xl text-cream">{name}</span>
                  <span className="text-sm font-bold text-cream/70">{sub}</span>
                </span>
                <span className="font-display text-2xl text-gold">›</span>
              </button>
            ))}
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
              const n = available(game, l.key).length;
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
          {game === "dating" && (
            <button onClick={() => go("questions")} className="mt-4 flex items-center justify-between rounded-3xl border-2 border-gold bg-navy2 px-5 py-4 text-left">
              <span>
                <span className="block font-display text-2xl text-gold">Dejtarens frågor</span>
                <span className="text-sm font-bold text-cream/80">30 frågor att ställa till panelen</span>
              </span>
              <span className="font-display text-2xl text-gold">›</span>
            </button>
          )}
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
          busy={busy}
          shared={shared}
          members={shared && v2 ? players.filter((x) => x.lag === team) : []}
          who={who}
          cardWho={cardWho}
          setWho={setWho}
          onDraw={draw}
          onUndo={undoCard}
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
      {view === "score" &&
        (shared && v2 ? (
          <SharedScore teamNames={teamNames} players={players} points={points} sjoelRows={sjoelRows} refresh={refresh} me={me} onFinal={() => go("final")} />
        ) : (
          <Score scores={scores} setScores={setScores} sjoelen={sjoelen} setSjoelen={setSjoelen} />
        ))}
      {view === "invite" && <Invite />}
      {view === "sjoelen" &&
        (full ? (
          <>
            <h1 className="font-display text-4xl text-gold">Sjoelen</h1>
            <p className="mt-1 text-sm text-cream/80">
              30 puckar, högst tre varv. Facken ger 2 · 3 · 4 · 1 poäng, och en puck i alla fyra ger 20. Två försök var – det bästa räknas.
            </p>
            <SjoelBoard players={players} teamNames={teamNames} sjoelRows={sjoelRows} refresh={refresh} me={me} />
          </>
        ) : (
          <Score scores={scores} setScores={setScores} sjoelen={sjoelen} setSjoelen={setSjoelen} />
        ))}
      {view === "talk" && <Talk />}
      {view === "lottery" && <Lottery players={players} canSave={full} hasExtra={v3} refresh={refresh} onDone={() => history.back()} />}
      {view === "mine" && <MyCards cards={myCards} me={me ?? ""} />}
      {view === "final" && <Final teamNames={teamNames} points={points} sjoelRows={sjoelRows} />}

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-gold/30 bg-navy/95 backdrop-blur" aria-label="Meny">
        <div className="mx-auto grid max-w-md grid-cols-5 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5">
          {(
            [
              ["home", "Spela", "M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5Zm5 4v7l6-3.5-6-3.5Z"],
              ["watch", "Titta", "M12 5.5c5 0 8.5 4.3 9.5 6.5-1 2.200-4.5 6.5-9.5 6.5S3.5 14.200 2.5 12C3.5 9.8 7 5.5 12 5.5Zm0 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"],
              ["score", "Poäng", "M7 3.5h10v2h3.5v3.5a4 4 0 0 1-3.900 4A5 5 0 0 1 13.200 15.8V18H16v2.5H8V18h2.8v-2.200A5 5 0 0 1 7.400 13 4 4 0 0 1 3.5 9V5.5H7v-2Zm0 4H5.5V9A2 2 0 0 0 7 10.900V7.5Zm10 0v3.400A2 2 0 0 0 18.5 9V7.5H17Z"],
              ["team", "Laget", "M8.5 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm8 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM2.5 18.5c0-3 2.700-5 6-5s6 2 6 5v1h-12v-1Zm13.5 1v-1c0-1.3-.4-2.5-1.100-3.5.5-.1 1-.2 1.600-.2 2.8 0 5 1.600 5 4v.7H16Z"],
              ["more", "Mer", "M5 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"],
            ] as const
          ).map(([v, label, icon]) => {
            const on = v === view || (v === "home" && !TABS.includes(view));
            return (
              <button key={v} onClick={() => go(v)} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-0.5 rounded-2xl py-1.5 ${on ? "text-gold" : "text-cream/60"}`}>
                <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden>
                  <path d={icon} fill="currentColor" fillRule="evenodd" />
                </svg>
                <span className="text-[0.68rem] font-extrabold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      {view === "watch" && !team && (
        <button onClick={() => go("team")} className="mb-4 rounded-3xl bg-gold p-5 text-left text-navy">
          <span className="font-display text-2xl">Välj lag först</span>
          <span className="block text-sm font-extrabold">Då döljs ert eget kort här.</span>
        </button>
      )}
      {view === "watch" && <Watch team={team ?? 0} share={share} v2={!!v2} points={points} teamNames={teamNames} refresh={refresh} />}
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
  busy: boolean;
  shared: boolean;
  members: Player[];
  who: string | null;
  cardWho: string | null;
  setWho: (n: string | null) => void;
  onShow: () => void;
  onHide: () => void;
  onDraw: () => void;
  onUndo: () => void;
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
        Lag {p.team} · {p.left} kort kvar i högen{p.shared ? " · delas med de andra lagen" : ""}
      </p>

      {p.members.length > 0 && p.left > 0 && (
        <div className="mt-4">
          <p className="text-sm font-extrabold text-gold">
            {p.game === "dating" ? "Vem ska ha nästa roll?" : "Vem börjar kedjan?"}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {p.members.map((m) => (
              <button
                key={m.id}
                onClick={() => p.setWho(p.who === m.namn ? null : m.namn)}
                aria-pressed={p.who === m.namn}
                className={`rounded-full px-4 py-2 font-extrabold ${p.who === m.namn ? "bg-gold text-navy" : "bg-white/10 text-cream"}`}
              >
                {m.namn}
                {m.joker ? " ★" : ""}
              </button>
            ))}
          </div>
        </div>
      )}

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
              <p className="text-cream/80">Den här högen är slut. Byt svårighetsgrad eller blanda om.</p>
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
            <span className="mt-3 font-display text-2xl text-cream">{p.cardWho ? `Kort till ${p.cardWho}` : "Kortet är draget"}</span>
            <span className="mt-2 text-sm text-cream/80">
              {p.cardWho
                ? `Ge telefonen till ${p.cardWho}.`
                : p.game === "dating"
                  ? "Ge telefonen till den som ska spela rollen."
                  : "Ge telefonen till den första i kedjan."}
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

      {p.game === "moord" && p.card !== null && <Timer key={p.card} />}

      <div className="mt-5 grid gap-3">
        {p.card !== null && p.shown && (
          <button onClick={p.onHide} className="rounded-2xl bg-white/10 py-3 font-display text-xl text-cream active:bg-white/20">
            Dölj kortet
          </button>
        )}
        {p.card !== null && (
          <button onClick={p.onUndo} className="rounded-2xl bg-white/5 py-2.5 text-sm font-extrabold text-cream/70 active:bg-white/15">
            Fel kort? Ångra och lägg tillbaka det
          </button>
        )}
        {p.left > 0 ? (
          <button
            onClick={p.onDraw}
            disabled={p.busy}
            className="rounded-3xl bg-gold py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none"
          >
            {p.busy ? "Drar …" : p.who ? `Dra kort åt ${p.who}` : p.card === null ? "Dra kort" : "Dra nästa kort"}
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

/** Nedräkning på en minut för charaderna i Het moordspel. */
function Timer() {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    if (left === null || left <= 0) return;
    const id = setTimeout(() => {
      if (left === 1) navigator.vibrate?.([300, 120, 300]);
      setLeft(left - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [left]);

  if (left === null)
    return (
      <button onClick={() => setLeft(60)} className="mt-4 w-full rounded-2xl border border-gold/50 py-3 font-display text-xl text-gold active:bg-white/10">
        Starta klockan · 1 minut
      </button>
    );

  const done = left <= 0;
  return (
    <button
      onClick={() => setLeft(60)}
      className={`mt-4 flex w-full items-center justify-between rounded-2xl px-5 py-3 ${done ? "bg-wine2 text-white" : "bg-white/10 text-cream"}`}
    >
      <span className="font-display text-4xl tabular-nums">{done ? "Tiden är ute!" : `0:${String(left).padStart(2, "0")}`}</span>
      <span className="text-sm font-bold opacity-80">{done ? "Nästa på tur" : "Tryck för att börja om"}</span>
    </button>
  );
}

function Score(p: {
  scores: number[];
  setScores: (s: number[]) => void;
  sjoelen: Sjoeler[];
  setSjoelen: (s: Sjoeler[]) => void;
}) {
  const [name, setName] = useState("");
  const [pts, setPts] = useState("");
  const [sure, setSure] = useState(false);
  const best = Math.max(...p.scores);
  const add = (i: number, d: number) => p.setScores(p.scores.map((v, j) => (j === i ? Math.max(0, v + d) : v)));
  const ranked = [...p.sjoelen].sort((a, b) => b.score - a.score);

  function save() {
    const n = name.trim();
    const v = parseInt(pts, 10);
    if (!n || Number.isNaN(v) || v < 0) return;
    const old = p.sjoelen.find((x) => x.name.toLowerCase() === n.toLowerCase());
    // Två försök var – det bästa räknas.
    const rest = p.sjoelen.filter((x) => x !== old);
    p.setSjoelen([...rest, { name: old?.name ?? n, score: Math.max(old?.score ?? 0, v) }]);
    setName("");
    setPts("");
  }

  return (
    <>
      <h1 className="font-display text-4xl text-gold">Poängtavla</h1>
      <p className="mt-1 text-sm text-cream/80">Poängen sparas bara i den här telefonen. Låt en person föra protokoll.</p>

      <div className="mt-4 grid gap-3">
        {p.scores.map((v, i) => (
          <div key={i} className={`rounded-3xl p-4 ${v === best && best > 0 ? "bg-gold text-navy" : "bg-cream text-ink"}`}>
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl">Lag {i + 1}</span>
              <span className="font-display text-5xl tabular-nums">{v}</span>
            </div>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {[-1, 1, 2, 3, 4].map((d) => (
                <button key={d} onClick={() => add(i, d)} className="rounded-xl bg-navy2 py-2 font-display text-xl text-cream active:opacity-70">
                  {d > 0 ? `+${d}` : "−1"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-3xl border border-gold/40 bg-white/5 p-4">
        <h2 className="font-display text-2xl text-gold">Sjoelen</h2>
        <p className="mt-1 text-sm text-cream/80">Skriv namn och puckpoäng. Vid ett andra försök sparas det bästa.</p>
        <div className="mt-3 flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Namn" aria-label="Namn"
            className="min-w-0 flex-1 rounded-xl bg-cream px-3 py-3 text-base font-bold text-ink placeholder:text-ink/40" />
          <input value={pts} onChange={(e) => setPts(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Poäng" aria-label="Poäng"
            className="w-20 rounded-xl bg-cream px-3 py-3 text-base font-bold text-ink placeholder:text-ink/40" />
          <button onClick={save} className="rounded-xl bg-gold px-4 font-display text-xl text-navy active:opacity-80">+</button>
        </div>
        <ol className="mt-3 grid gap-2">
          {ranked.map((x, i) => (
            <li key={x.name} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2">
              <span className={`grid h-7 w-7 place-items-center rounded-full font-display ${i === 0 ? "bg-gold text-navy" : "bg-navy2 text-cream"}`}>{i + 1}</span>
              <span className="flex-1 font-bold">{x.name}</span>
              <span className="font-display text-xl tabular-nums">{x.score}</span>
              <button onClick={() => p.setSjoelen(p.sjoelen.filter((y) => y.name !== x.name))} aria-label={`Ta bort ${x.name}`} className="px-1 text-cream/50">✕</button>
            </li>
          ))}
        </ol>
      </section>

      <button
        onClick={() => {
          if (!sure) return setSure(true);
          p.setScores(p.scores.map(() => 0));
          p.setSjoelen([]);
          setSure(false);
        }}
        className={`mt-6 rounded-2xl py-3 text-sm font-extrabold ${sure ? "bg-wine2 text-white" : "bg-white/10 text-cream/70"}`}
      >
        {sure ? "Tryck igen för att nollställa allt" : "Nollställ poängtavlan"}
      </button>
    </>
  );
}

function Invite() {
  return (
    <>
      <h1 className="font-display text-4xl text-gold">Skanna och spela</h1>
      <p className="mt-1 text-sm text-cream/80">Öppna kameran och rikta den mot koden.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/qr.svg" alt={`QR-kod till ${SITE}`} className="mt-4 w-full rounded-3xl" />
      <p className="mt-3 text-center font-display text-xl text-cream">{SITE}</p>

      <section className="mt-6 rounded-3xl bg-cream p-5 text-ink">
        <h2 className="font-display text-2xl text-wine">Lägg appen på hemskärmen</h2>
        <p className="mt-3 font-extrabold">iPhone (Safari)</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-[0.95rem]">
          <li>Tryck på dela-knappen (fyrkanten med en pil uppåt).</li>
          <li>Välj ”Lägg till på hemskärmen”.</li>
          <li>Tryck på ”Lägg till”.</li>
        </ol>
        <p className="mt-4 font-extrabold">Android (Chrome)</p>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-[0.95rem]">
          <li>Tryck på de tre prickarna uppe till höger.</li>
          <li>Välj ”Lägg till på startskärmen” eller ”Installera app”.</li>
        </ol>
      </section>
    </>
  );
}

/** Visar vad de andra lagen har dragit, så att publiken kan följa med och döma. */
function Watch(p: { team: number; share: Share; v2: boolean; points: Point[]; teamNames: Record<number, string>; refresh: () => Promise<void> }) {
  const [game, setGame] = useState<Game>("moord");
  const [rows, setRows] = useState<Drawn[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!db || p.share !== "ok") return;
    let alive = true;
    async function load() {
      const { data, error } = await db!.from(TABLE).select(p.v2 ? "spel,niva,kort,lag,skapad,spelare" : "spel,niva,kort,lag,skapad").order("skapad", { ascending: false }).limit(60);
      if (!alive) return;
      setFailed(!!error);
      if (!error) setRows((data ?? []) as unknown as Drawn[]);
      setNow(Date.now());
    }
    void load();
    const id = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [p.share, p.v2]);

  const tab = (g: Game) =>
    `flex-1 rounded-2xl py-3 font-display text-lg ${game === g ? "bg-gold text-navy" : "bg-white/10 text-cream"}`;

  return (
    <>
      <h1 className="font-display text-4xl text-gold">De andras kort</h1>
      <p className="mt-1 text-sm text-cream/80">
        Ni är lag {p.team}. Ert eget kort visas aldrig här. Sidan uppdateras av sig själv.
      </p>

      {p.share !== "ok" ? (
        <p className="mt-5 rounded-3xl bg-wine2 p-5 font-bold text-white">
          {p.share === "off" && "Delningen mellan telefonerna är inte inkopplad ännu. Visa telefonen för de andra lagen i stället."}
          {p.share === "nosql" && "SQL-filen 01-dragna-kort.sql är inte körd i Supabase, så korten kan inte delas ännu."}
          {p.share === "error" && "Ingen kontakt med databasen just nu. Försök igen om en stund."}
          {p.share === "checking" && "Kopplar upp …"}
        </p>
      ) : (
        <>
          <div className="mt-4 flex gap-2">
            <button className={tab("moord")} onClick={() => setGame("moord")}>Het moordspel</button>
            <button className={tab("dating")} onClick={() => setGame("dating")}>Datingshow</button>
          </div>
          {failed && <p className="mt-3 text-sm font-bold text-[#f3a9b8]">Tappade kontakten – försöker igen …</p>}
          {rows === null && !failed && <p className="mt-5 text-cream/70">Hämtar …</p>}

          {rows !== null &&
            TEAMS.filter((t) => t !== p.team).map((t) => {
              // Bara det som dragits den senaste halvtimmen: ett kort i Het moordspel, tre roller i Datingshow.
              const mine = rows
                .filter((r) => r.spel === game && r.lag === t && now - new Date(r.skapad).getTime() < FRESH)
                .slice(0, game === "moord" ? 1 : 3);
              return (
                <section key={t} className="mt-5">
                  <h2 className="font-display text-2xl text-gold">Lag {t}{p.teamNames[t] ? ` · ${p.teamNames[t]}` : ""}</h2>
                  {mine.length === 0 && <p className="mt-1 rounded-2xl bg-white/5 p-4 text-cream/60">Har inte dragit något kort ännu.</p>}
                  <div className="mt-2 grid gap-2">
                    {mine.map((r) => {
                      const lvl = LEVELS.find((l) => l.key === r.niva);
                      const st = LEVEL_STYLE[r.niva as Level] ?? LEVEL_STYLE.latt;
                      const mins = Math.max(0, Math.round((now - new Date(r.skapad).getTime()) / 60000));
                      const d = game === "dating" ? DATING[r.niva as Level]?.[r.kort] : null;
                      const m = game === "moord" ? MOORD[r.niva as Level]?.[r.kort] : null;
                      return (
                        <article key={`${r.niva}-${r.kort}`} className="pop overflow-hidden rounded-3xl bg-cream text-ink">
                          <div className={`${st.bg} ${st.text} flex justify-between px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider`}>
                            <span>{r.spelare ? `${r.spelare} · ` : ""}{lvl?.name} · {lvl?.points} p</span>
                            <span>{mins === 0 ? "nyss" : `${mins} min sedan`}</span>
                          </div>
                          {m && (
                            <dl className="grid gap-1 p-4">
                              {([["Vem", m.vem], ["Var", m.var], ["Med vad", m.medVad]] as const).map(([k, v]) => (
                                <div key={k} className="flex items-baseline gap-3">
                                  <dt className="w-16 shrink-0 text-[0.65rem] font-extrabold uppercase tracking-widest text-ink/60">{k}</dt>
                                  <dd className={`font-display text-2xl leading-tight ${st.ink}`}>{v}</dd>
                                </div>
                              ))}
                            </dl>
                          )}
                          {d && (
                            <div className="p-4">
                              <p className={`font-display text-2xl leading-tight ${st.ink}`}>{d.role}</p>
                              <p className="mt-2 text-sm font-extrabold text-[#8f1027]">Får inte säga: {d.forbidden.join(" · ")}</p>
                            </div>
                          )}
                          {p.v2 && lvl && (
                            <Judge row={r} value={lvl.points} label={d ? d.role : m ? `${m.vem} · ${m.var} · ${m.medVad}` : ""} points={p.points} refresh={p.refresh} />
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
        </>
      )}
    </>
  );
}

/** Lagets namn och spelare. Delas mellan alla telefoner. */
function TeamPanel(p: { team: number; name: string; members: Player[]; me: string | null; setMe: (n: string | null) => void; refresh: () => Promise<void> }) {
  const [name, setName] = useState(p.name);
  const [edited, setEdited] = useState(false);
  const [player, setPlayer] = useState("");
  const [joker, setJoker] = useState(false);
  const [msg, setMsg] = useState("");
  const shownName = edited ? name : p.name;

  async function saveName() {
    const n = name.trim();
    if (!db || !edited || n === p.name) return setEdited(false);
    // Tomt fält = ta bort lagnamnet.
    const { error } = n
      ? await db.from(T.lag).upsert({ lag: p.team, namn: n.slice(0, 40) })
      : await db.from(T.lag).delete().eq("lag", p.team);
    setMsg(error ? "Kunde inte spara lagnamnet." : "");
    await p.refresh();
    setEdited(false);
  }

  async function addPlayer() {
    const n = player.trim();
    if (!db || !n) return;
    const { error } = await db.from(T.spelare).insert({ lag: p.team, namn: n.slice(0, 30), joker });
    setMsg(error ? (isDuplicate(error) ? `${n} finns redan i laget.` : "Kunde inte lägga till spelaren.") : "");
    if (!error) {
      // Den som lägger till sig själv först blir automatiskt "jag" på den här telefonen.
      if (!p.me) p.setMe(n.slice(0, 30));
      setPlayer("");
      setJoker(false);
    }
    await p.refresh();
  }

  async function remove(id: number) {
    if (!db) return;
    if (p.members.find((m) => m.id === id)?.namn === p.me) p.setMe(null);
    await db.from(T.spelare).delete().eq("id", id);
    await p.refresh();
  }

  const field = "min-w-0 rounded-xl bg-cream px-3 py-3 text-base font-bold text-ink placeholder:text-ink/40";
  return (
    <section className="mt-4 rounded-3xl border border-gold/40 bg-white/5 p-4">
      <h2 className="font-display text-xl text-gold">Lag {p.team}</h2>
      <input
        value={shownName}
        onChange={(e) => {
          setEdited(true);
          setName(e.target.value);
        }}
        onBlur={saveName}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        placeholder="Lagets namn"
        aria-label="Lagets namn"
        maxLength={40}
        className={`${field} mt-2 w-full`}
      />
      {p.members.some((m) => m.ledare) && (
        <p className="mt-3 text-sm font-bold text-cream">
          ⚑ Lagledare: {p.members.filter((m) => m.ledare).map((m) => m.namn).join(", ")} – har appen igång för laget.
        </p>
      )}
      <p className="mt-3 text-sm font-extrabold text-gold">Vem är du? Tryck på ditt namn.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {p.members.map((m) => {
          const mine = p.me === m.namn;
          return (
            <span key={m.id} className={`flex items-center rounded-full font-bold ${mine ? "bg-gold text-navy" : "bg-cream/15 text-cream"}`}>
              <button onClick={() => p.setMe(mine ? null : m.namn)} aria-pressed={mine} className="py-2 pl-4 pr-1">
                {mine ? "✓ " : ""}
                {m.namn}
                {m.ledare ? " ⚑" : ""}
                {m.joker ? " ★" : ""}
              </button>
              <button onClick={() => remove(m.id)} aria-label={`Ta bort ${m.namn}`} className="grid h-9 w-8 place-items-center opacity-60">
                ✕
              </button>
            </span>
          );
        })}
        {p.members.length === 0 && <span className="text-sm text-cream/70">Ingen inlagd ännu. Skriv ditt namn här under.</span>}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={player}
          onChange={(e) => setPlayer(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addPlayer()}
          placeholder="Spelarens namn"
          aria-label="Spelarens namn"
          maxLength={30}
          className={`${field} flex-1`}
        />
        <button onClick={addPlayer} className="rounded-xl bg-gold px-4 font-display text-lg text-navy active:opacity-80">
          Lägg till
        </button>
      </div>
      <label className="mt-2 flex items-center gap-2 text-sm font-bold text-cream/80">
        <input type="checkbox" checked={joker} onChange={(e) => setJoker(e.target.checked)} className="h-5 w-5 accent-[#f2c14e]" />
        Joker ★ (hoppar in och ut, ger bara bonuspoäng)
      </label>
      {msg && <p className="mt-2 text-sm font-bold text-[#f3a9b8]">{msg}</p>}
    </section>
  );
}

/** Domarknappar under ett kort på tittarsidan. Poängen hamnar direkt på den gemensamma tavlan. */
function Judge(p: { row: Drawn; value: number; label: string; points: Point[]; refresh: () => Promise<void> }) {
  const [parts, setParts] = useState<boolean[]>([false, false, false]);
  const [busy, setBusy] = useState(false);
  const key = cardKey(p.row);
  const done = p.points.find((x) => x.kalla === key);

  async function give(n: number) {
    if (!db || busy) return;
    setBusy(true);
    // "kalla" är unik i databasen: trycker två domare samtidigt räknas bara den första.
    await db.from(T.poang).insert({ lag: p.row.lag, poang: n, spel: p.row.spel, notering: `${p.row.spelare ? p.row.spelare + ": " : ""}${p.label}`.slice(0, 200), kalla: key });
    await p.refresh();
    setBusy(false);
  }

  async function undo() {
    if (!db || !done) return;
    await db.from(T.poang).delete().eq("id", done.id);
    await p.refresh();
  }

  if (done)
    return (
      <div className="flex items-center justify-between border-t border-ink/10 bg-[#f3e6bf] px-4 py-2">
        <span className="font-display text-lg text-ink">Dömt: {done.poang > 0 ? `+${done.poang}` : "0"} p</span>
        <button onClick={undo} className="text-sm font-extrabold text-wine underline">Ångra</button>
      </div>
    );

  const btn = "flex-1 rounded-xl py-2.5 font-display text-lg disabled:opacity-50";
  if (p.row.spel === "dating")
    return (
      <div className="flex gap-2 border-t border-ink/10 p-3">
        <button disabled={busy} onClick={() => give(p.value)} className={`${btn} bg-latt text-white`}>Rätt · +{p.value} p</button>
        <button disabled={busy} onClick={() => give(0)} className={`${btn} bg-ink/10 text-ink`}>Fel · 0 p</button>
      </div>
    );

  const n = parts.filter(Boolean).length * p.value;
  return (
    <div className="border-t border-ink/10 p-3">
      <p className="text-xs font-extrabold uppercase tracking-widest text-ink/60">Vad gissade de rätt?</p>
      <div className="mt-2 flex gap-2">
        {["Vem", "Var", "Med vad"].map((l, i) => (
          <button
            key={l}
            aria-pressed={parts[i]}
            onClick={() => setParts(parts.map((v, j) => (j === i ? !v : v)))}
            className={`flex-1 rounded-xl py-2 text-sm font-extrabold ${parts[i] ? "bg-latt text-white" : "bg-ink/10 text-ink"}`}
          >
            {parts[i] ? "✓ " : ""}{l}
          </button>
        ))}
      </div>
      <button disabled={busy} onClick={() => give(n)} className={`${btn} mt-2 w-full bg-navy2 text-cream`}>Ge {n} p</button>
    </div>
  );
}

/** Gemensam poängtavla: alla telefoner ser samma siffror. */
function SharedScore(p: {
  teamNames: Record<number, string>;
  players: Player[];
  points: Point[];
  sjoelRows: SjoelRow[];
  refresh: () => Promise<void>;
  me: string | null;
  onFinal: () => void;
}) {
  const [sure, setSure] = useState(false);
  const total = (t: number) => p.points.filter((x) => x.lag === t).reduce((a, x) => a + x.poang, 0);
  const part = (t: number, spel: string) => p.points.filter((x) => x.lag === t && x.spel === spel).reduce((a, x) => a + x.poang, 0);
  const best = Math.max(...TEAMS.map(total));

  async function bonus(t: number, n: number, text: string) {
    if (!db) return;
    await db.from(T.poang).insert({ lag: t, poang: n, spel: "bonus", notering: text });
    await p.refresh();
  }

  async function resetAll() {
    if (!sure) return setSure(true);
    if (!db) return;
    await Promise.all([
      db.from(T.poang).delete().gte("id", 0),
      db.from(T.sjoelen).delete().gte("id", 0),
      db.from(TABLE).delete().gte("id", 0),
    ]);
    setSure(false);
    await p.refresh();
  }

  return (
    <>
      <h1 className="font-display text-4xl text-gold">Poängtavla</h1>
      <p className="mt-1 text-sm text-cream/80">Gemensam för alla telefoner. Poängen från domarknapparna hamnar här av sig själva.</p>

      <div className="mt-4 grid gap-3">
        {TEAMS.map((t) => {
          const lead = total(t) === best && best > 0;
          return (
            <div key={t} className={`rounded-3xl p-4 ${lead ? "bg-gold text-navy" : "bg-cream text-ink"}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-2xl">{p.teamNames[t] || `Lag ${t}`}</p>
                  <p className="truncate text-xs font-bold opacity-70">
                    {p.teamNames[t] ? `Lag ${t} · ` : ""}
                    {p.players.filter((x) => x.lag === t).map((x) => x.namn + (x.ledare ? " ⚑" : "") + (x.joker ? " ★" : "")).join(", ") || "inga spelare inlagda"}
                  </p>
                </div>
                <span className="font-display text-5xl tabular-nums">{total(t)}</span>
              </div>
              <p className="mt-1 text-xs font-bold opacity-70">
                Datingshow {part(t, "dating")} · Het moordspel {part(t, "moord")} · Bonus {part(t, "bonus")}
              </p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                <button onClick={() => bonus(t, -1, "Justering")} className="rounded-xl bg-navy2 py-2 font-display text-lg text-cream active:opacity-70">−1</button>
                <button onClick={() => bonus(t, 1, "Justering")} className="rounded-xl bg-navy2 py-2 font-display text-lg text-cream active:opacity-70">+1</button>
                <button onClick={() => bonus(t, 1, "Jokerbonus")} className="col-span-2 rounded-xl bg-wine2 py-2 font-display text-lg text-white active:opacity-70">★ Jokerbonus +1</button>
              </div>
            </div>
          );
        })}
      </div>

      <section className="mt-6 rounded-3xl border border-gold/40 bg-white/5 p-4">
        <h2 className="font-display text-2xl text-gold">Senaste poängen</h2>
        <p className="mt-1 text-sm text-cream/80">Blev något fel? Ta bort raden med krysset.</p>
        <ul className="mt-3 grid gap-2">
          {[...p.points].reverse().slice(0, 12).map((x) => (
            <li key={x.id} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2 text-sm">
              <span className="w-10 shrink-0 font-display text-lg tabular-nums">{x.poang > 0 ? `+${x.poang}` : x.poang}</span>
              <span className="min-w-0 flex-1 truncate">
                <b>{p.teamNames[x.lag] || `Lag ${x.lag}`}</b> · {x.notering || x.spel}
              </span>
              <button
                onClick={async () => {
                  await db?.from(T.poang).delete().eq("id", x.id);
                  await p.refresh();
                }}
                aria-label="Ta bort poängraden"
                className="px-1 text-cream/60"
              >
                ✕
              </button>
            </li>
          ))}
          {p.points.length === 0 && <li className="text-sm text-cream/60">Inga poäng utdelade ännu.</li>}
        </ul>
      </section>

      <section className="mt-6 rounded-3xl border border-gold/40 bg-white/5 p-4">
        <h2 className="font-display text-2xl text-gold">Sjoelen</h2>
        <SjoelBoard players={p.players} teamNames={p.teamNames} sjoelRows={p.sjoelRows} refresh={p.refresh} me={p.me} />
      </section>

      <button onClick={p.onFinal} className="mt-6 rounded-3xl bg-gold py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none">
        ★ Kora vinnarna
      </button>

      <button onClick={resetAll} className={`mt-6 rounded-2xl py-3 text-sm font-extrabold ${sure ? "bg-wine2 text-white" : "bg-white/10 text-cream/70"}`}>
        {sure ? "Tryck igen: nollställer poäng, Sjoelen och dragna kort för alla" : "Nollställ kvällen (lag och spelare blir kvar)"}
      </button>
    </>
  );
}

/** Bästa försöket per spelare, bäst först. */
function sjoelRanking(rows: SjoelRow[]) {
  return Object.values(
    rows.reduce<Record<string, { namn: string; lag: number | null; poang: number; tries: SjoelRow[] }>>((acc, r) => {
      const k = r.namn.toLowerCase();
      const cur = acc[k];
      acc[k] = cur
        ? { ...cur, lag: cur.lag ?? r.lag, poang: Math.max(cur.poang, r.poang), tries: [...cur.tries, r] }
        : { namn: r.namn, lag: r.lag, poang: r.poang, tries: [r] };
      return acc;
    }, {}),
  ).sort((a, b) => b.poang - a.poang);
}

/** Sjoelen: skriv in ett försök och se topplistan. compact = bara topp 5, utan inmatning. */
function SjoelBoard(p: {
  players: Player[];
  teamNames: Record<number, string>;
  sjoelRows: SjoelRow[];
  refresh: () => Promise<void>;
  me: string | null;
  compact?: boolean;
}) {
  const [name, setName] = useState(p.me ?? "");
  const [pts, setPts] = useState("");
  const [msg, setMsg] = useState("");
  const board = sjoelRanking(p.sjoelRows);
  // Lagkamraterna till den som håller i telefonen, så att lagledaren snabbt kan fylla i åt barnen.
  const myTeam = p.players.find((x) => x.namn === p.me)?.lag;
  const mates = myTeam ? p.players.filter((x) => x.lag === myTeam) : [];

  async function save() {
    const n = name.trim();
    const v = parseInt(pts, 10);
    if (!n) return setMsg("Skriv ett namn.");
    if (Number.isNaN(v) || v < 0 || v > 500) return setMsg("Skriv puckpoängen som ett tal.");
    if (!db) return;
    const known = p.players.find((x) => x.namn.toLowerCase() === n.toLowerCase());
    const { error } = await db.from(T.sjoelen).insert({ namn: known?.namn ?? n.slice(0, 30), lag: known?.lag ?? null, poang: v });
    if (error) setMsg("Kunde inte spara. Försök igen.");
    if (!error) {
      setPts("");
      setMsg(`Sparat: ${known?.namn ?? n} ${v} poäng.`);
      if (!p.me) setName("");
    }
    await p.refresh();
  }

  async function removeTry(id: number) {
    await db?.from(T.sjoelen).delete().eq("id", id);
    await p.refresh();
  }

  const field = "rounded-xl bg-cream px-3 py-3 text-base font-bold text-ink placeholder:text-ink/40";
  return (
    <>
      {!p.compact && (
        <>
          <p className="mt-3 text-sm font-extrabold text-gold">Lägg in ett försök</p>
          {mates.length > 1 && (
            <>
              <p className="mt-1 text-sm text-cream/80">Fyll i åt någon i laget som inte har appen – tryck på namnet.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {mates.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setName(m.namn)}
                    aria-pressed={name === m.namn}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-extrabold ${name === m.namn ? "bg-gold text-navy" : "bg-white/10 text-cream"}`}
                  >
                    {m.namn}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="mt-2 flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Namn" aria-label="Namn" list="spelare" maxLength={30} className={`${field} min-w-0 flex-1`} />
            <datalist id="spelare">{p.players.map((x) => <option key={x.id} value={x.namn} />)}</datalist>
            <input value={pts} onChange={(e) => setPts(e.target.value.replace(/\D/g, "").slice(0, 3))} onKeyDown={(e) => e.key === "Enter" && save()}
              inputMode="numeric" placeholder="Poäng" aria-label="Poäng" className={`${field} w-20`} />
            <button onClick={save} aria-label="Spara försöket" className="rounded-xl bg-gold px-4 font-display text-xl text-navy active:opacity-80">+</button>
          </div>
          {msg && <p className={`mt-2 text-sm font-bold ${msg.startsWith("Sparat") ? "text-gold" : "text-[#f3a9b8]"}`}>{msg}</p>}
        </>
      )}
      <ol className="mt-3 grid gap-2">
        {(p.compact ? board.slice(0, 5) : board).map((x, i) => (
          <li key={x.namn} className={`rounded-xl px-3 py-2 ${p.me && x.namn === p.me ? "bg-gold/25" : "bg-white/10"}`}>
            <div className="flex items-center gap-3">
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-display ${i === 0 ? "bg-gold text-navy" : "bg-navy2 text-cream"}`}>{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-bold">
                {x.namn}
                <span className="font-normal text-cream/60"> · {x.lag ? p.teamNames[x.lag] || `Lag ${x.lag}` : "utan lag"}</span>
              </span>
              <span className="font-display text-xl tabular-nums">{x.poang}</span>
            </div>
            {!p.compact && (
              <div className="mt-1.5 flex flex-wrap gap-1.5 pl-10">
                {x.tries.map((t, j) => (
                  <button key={t.id} onClick={() => removeTry(t.id)} aria-label={`Ta bort försök ${j + 1} för ${x.namn}`}
                    className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-cream/80">
                    Försök {j + 1}: {t.poang} ✕
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
        {board.length === 0 && <li className="text-sm text-cream/60">Ingen har spelat ännu.</li>}
      </ol>
    </>
  );
}

/** Korten som dragits åt den som håller i telefonen. */
function MyCards(p: { cards: Drawn[]; me: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h1 className="font-display text-4xl text-gold">Ditt kort, {p.me}</h1>
      <p className="mt-1 text-sm text-cream/80">Bara du ska se det här. Kortet försvinner härifrån efter en halvtimme.</p>
      {p.cards.length === 0 && <p className="mt-5 rounded-3xl bg-white/5 p-5 text-cream/70">Du har inget kort just nu.</p>}
      {p.cards.length > 0 && !open && (
        <button onClick={() => setOpen(true)} className="mt-5 flex min-h-[16rem] w-full flex-col items-center justify-center rounded-3xl bg-navy2 p-6 shadow-[inset_0_0_0_3px_#f2c14e]">
          <span className="font-display text-5xl text-gold">★</span>
          <span className="mt-4 rounded-full bg-gold px-5 py-2 font-extrabold text-navy">Tryck för att visa</span>
        </button>
      )}
      {open &&
        p.cards.map((r) => {
          const lvl = LEVELS.find((l) => l.key === r.niva);
          const st = LEVEL_STYLE[r.niva as Level] ?? LEVEL_STYLE.latt;
          const d = r.spel === "dating" ? DATING[r.niva as Level]?.[r.kort] : null;
          const m = r.spel === "moord" ? MOORD[r.niva as Level]?.[r.kort] : null;
          return (
            <article key={cardKey(r)} className="pop mt-5 overflow-hidden rounded-3xl bg-cream text-ink">
              <div className={`${st.bg} ${st.text} flex justify-between px-5 py-2 text-sm font-extrabold uppercase tracking-wider`}>
                <span>{GAME_NAME[r.spel]}</span>
                <span>{lvl?.name} · {lvl?.points} p</span>
              </div>
              {d && (
                <div className="p-5">
                  <h2 className={`font-display text-4xl leading-tight ${st.ink}`}>{d.role}</h2>
                  <p className="mt-3 text-lg leading-snug">{d.tip}</p>
                  <p className={`mt-4 rounded-2xl ${st.soft} p-3 text-base font-extrabold text-[#8f1027]`}>Säg inte: {d.forbidden.join(" · ")}</p>
                </div>
              )}
              {m && (
                <div className="grid gap-3 p-5">
                  {([["Vem", m.vem], ["Var", m.var], ["Med vad", m.medVad]] as const).map(([k, v]) => (
                    <div key={k}>
                      <span className={`rounded-full ${st.soft} px-3 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-widest`}>{k}</span>
                      <p className={`mt-1 font-display text-3xl leading-tight ${st.ink}`}>{v}</p>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      {open && (
        <button onClick={() => setOpen(false)} className="mt-4 w-full rounded-2xl bg-white/10 py-3 font-display text-xl text-cream">
          Dölj kortet
        </button>
      )}
    </>
  );
}

/** Vinnarskärmen vid tolvslaget. */
function Final(p: { teamNames: Record<number, string>; points: Point[]; sjoelRows: SjoelRow[] }) {
  const total = (t: number) => p.points.filter((x) => x.lag === t).reduce((a, x) => a + x.poang, 0);
  const ranked = [...TEAMS].sort((a, b) => total(b) - total(a));
  const top = total(ranked[0]);
  const winners = ranked.filter((t) => total(t) === top && top > 0);
  const sjoel = sjoelRanking(p.sjoelRows);
  const champs = sjoel.filter((x) => x.poang === sjoel[0]?.poang);
  const colors = ["#f2c14e", "#a0274b", "#fbf5e6", "#2b9a80", "#5b7bd6", "#e9a9b8"];
  return (
    <>
      <div className="confetti" aria-hidden>
        {Array.from({ length: 36 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDuration: `${3 + (i % 5) * 0.7}s`, animationDelay: `${-(i % 9) * 0.6}s` }} />
        ))}
      </div>
      <div className="relative z-10 text-center">
        <p className="text-[0.7rem] font-extrabold uppercase tracking-[0.3em] text-gold">Gott nytt år · Gelukkig Nieuwjaar</p>
        <h1 className="mt-2 font-display text-5xl text-gold [text-shadow:0_4px_0_#7a1736]">Kvällens vinnare</h1>

        <section className="mt-6 rounded-3xl bg-gold p-6 text-navy">
          <p className="text-sm font-extrabold uppercase tracking-widest">Kvällens lag</p>
          {winners.length ? (
            <>
              <p className="mt-1 font-display text-5xl leading-tight">{winners.map((t) => p.teamNames[t] || `Lag ${t}`).join(" & ")}</p>
              <p className="mt-1 font-display text-2xl">{top} poäng</p>
            </>
          ) : (
            <p className="mt-1 font-display text-2xl">Inga poäng utdelade ännu</p>
          )}
        </section>

        <ol className="mt-3 grid gap-2">
          {ranked.map((t, i) => (
            <li key={t} className="flex items-center justify-between rounded-2xl bg-cream/10 px-4 py-2 font-bold">
              <span>{i + 1}. {p.teamNames[t] || `Lag ${t}`}</span>
              <span className="font-display text-xl tabular-nums">{total(t)}</span>
            </li>
          ))}
        </ol>

        <section className="mt-6 rounded-3xl bg-cream p-6 text-ink">
          <p className="text-sm font-extrabold uppercase tracking-widest text-navy2">Sjoelmästare</p>
          {champs.length ? (
            <>
              <p className="mt-1 font-display text-4xl leading-tight text-wine">{champs.map((x) => x.namn).join(" & ")}</p>
              <p className="mt-1 font-display text-2xl">{champs[0].poang} puckpoäng</p>
            </>
          ) : (
            <p className="mt-1 font-display text-2xl">Ingen har spelat ännu</p>
          )}
          <p className="mt-3 text-sm font-bold text-ink/70">
            {sjoel.slice(champs.length, champs.length + 4).map((x, i) => `${champs.length + i + 1}. ${x.namn} ${x.poang}`).join("  ·  ")}
          </p>
        </section>
      </div>
    </>
  );
}
