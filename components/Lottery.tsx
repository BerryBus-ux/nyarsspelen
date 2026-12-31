"use client";

import { useEffect, useState } from "react";
import { db, T, type Player } from "@/lib/db";

type Person = { namn: string; alder: number };
type Placed = Person & { lag: number; joker: boolean; ledare: boolean };

const TEAMS = [1, 2, 3, 4];
const DRAFT = "nyarsspelen-lottning-v1";
/** Åldersgrupper som fördelas jämnt: vuxna, tonåringar, barn 8–12 och de yngsta. */
const band = (a: number) => (a >= 18 ? 0 : a >= 13 ? 1 : a >= 8 ? 2 : 3);

function shuffle<X>(list: X[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Delar ut en åldersgrupp i taget, varv efter varv, så att varje lag får lika många vuxna och barn. */
function makeTeams(people: Person[]): Placed[] {
  const sorted = shuffle(people).sort((x, y) => band(x.alder) - band(y.alder));
  const start = Math.floor(Math.random() * TEAMS.length);
  const out = sorted.map((p, i) => ({ ...p, lag: ((i + start) % TEAMS.length) + 1, joker: p.alder <= 7, ledare: false }));
  // Förslag på lagledare: en vuxen i varje lag (den som kom först i lottningen).
  for (const t of TEAMS) {
    const first = out.find((p) => p.lag === t);
    if (first) first.ledare = true;
  }
  return out;
}

/** Slumpa lag: skriv in alla deltagare med ålder, lotta, justera och spara för alla telefoner. */
export default function Lottery(p: { players: Player[]; canSave: boolean; hasExtra: boolean; refresh: () => Promise<void>; onDone: () => void }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [teams, setTeams] = useState<Placed[] | null>(null);
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  // Utkastet sparas i telefonen, så att listan inte försvinner om sidan laddas om.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT);
      const saved = raw ? (JSON.parse(raw) as Person[]) : [];
      if (Array.isArray(saved) && saved.length) setPeople(saved);
      else {
        // Hämta de som redan är inlagda, men bara om deras ålder är känd.
        const known = p.players.filter((x) => typeof x.alder === "number");
        if (known.length) setPeople(known.map((x) => ({ namn: x.namn, alder: x.alder as number })));
      }
    } catch {
      /* börja med tom lista */
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(DRAFT, JSON.stringify(people));
    } catch {
      /* går inte att spara utkastet */
    }
  }, [loaded, people]);

  function add() {
    const n = name.trim().slice(0, 30);
    const a = parseInt(age, 10);
    if (!n) return setMsg("Skriv ett namn.");
    if (Number.isNaN(a) || a < 0 || a > 120) return setMsg("Skriv åldern som ett tal.");
    if (people.some((x) => x.namn.toLowerCase() === n.toLowerCase())) return setMsg(`${n} finns redan i listan. Lägg till en bokstav om två heter likadant.`);
    setPeople([...people, { namn: n, alder: a }]);
    setName("");
    setAge("");
    setMsg("");
    setTeams(null);
  }

  const edit = (namn: string, change: Partial<Placed>) =>
    setTeams((ts) =>
      (ts ?? []).map((x) => {
        if (x.namn === namn) return { ...x, ...change, ...(change.lag && change.lag !== x.lag ? { ledare: false } : {}) };
        // Bara en lagledare per lag.
        if (change.ledare && x.lag === (ts ?? []).find((y) => y.namn === namn)?.lag) return { ...x, ledare: false };
        return x;
      }),
    );

  async function save() {
    if (!db || !teams) return;
    if (!sure) return setSure(true);
    setBusy(true);
    const del = await db.from(T.spelare).delete().gte("id", 0);
    const ins = del.error
      ? del
      : await db.from(T.spelare).insert(teams.map((x) => ({ lag: x.lag, namn: x.namn, joker: x.joker, ...(p.hasExtra ? { ledare: x.ledare, alder: x.alder } : {}) })));
    setBusy(false);
    setSure(false);
    if (ins.error) return setMsg("Kunde inte spara lagen. Försök igen.");
    await p.refresh();
    p.onDone();
  }

  const field = "rounded-xl bg-cream px-3 py-3 text-base font-bold text-ink placeholder:text-ink/40";
  const counts = [0, 1, 2, 3].map((b) => people.filter((x) => band(x.alder) === b).length);

  return (
    <>
      <h1 className="font-display text-4xl text-gold">Slumpa lag</h1>
      <p className="mt-1 text-sm text-cream/80">Skriv in alla som ska vara med och deras ålder. Appen fördelar vuxna, tonåringar och barn jämnt på fyra lag.</p>

      <section className="mt-4 rounded-3xl border border-gold/40 bg-white/5 p-4">
        <h2 className="font-display text-xl text-gold">1. Deltagare ({people.length})</h2>
        <div className="mt-2 flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Namn" aria-label="Deltagarens namn" maxLength={30} className={`${field} min-w-0 flex-1`} />
          <input value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))} onKeyDown={(e) => e.key === "Enter" && add()}
            inputMode="numeric" placeholder="Ålder" aria-label="Ålder" className={`${field} w-20`} />
          <button onClick={add} aria-label="Lägg till deltagare" className="rounded-xl bg-gold px-4 font-display text-xl text-navy active:opacity-80">+</button>
        </div>
        {msg && <p className="mt-2 text-sm font-bold text-[#f3a9b8]">{msg}</p>}
        <ul className="mt-3 flex flex-wrap gap-2">
          {people.map((x) => (
            <li key={x.namn} className="flex items-center rounded-full bg-cream/15 py-1 pl-3 pr-1 text-sm font-bold">
              {x.namn} <span className="ml-1 font-normal text-cream/70">{x.alder} år</span>
              <button onClick={() => { setPeople(people.filter((y) => y.namn !== x.namn)); setTeams(null); }} aria-label={`Ta bort ${x.namn}`} className="grid h-7 w-7 place-items-center text-cream/60">✕</button>
            </li>
          ))}
        </ul>
        {people.length > 0 && (
          <p className="mt-3 text-xs font-bold text-cream/70">
            {counts[0]} vuxna · {counts[1]} tonåringar · {counts[2]} barn 8–12 år · {counts[3]} yngre (blir jokrar)
            <button onClick={() => { setPeople([]); setTeams(null); }} className="ml-2 underline">Töm listan</button>
          </p>
        )}
      </section>

      <button
        onClick={() => { setTeams(makeTeams(people)); setSure(false); setMsg(""); }}
        disabled={people.length < 4}
        className="mt-4 w-full rounded-3xl bg-gold py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none disabled:opacity-40"
      >
        {teams ? "Slumpa om" : "2. Slumpa lagen"}
      </button>
      {people.length < 4 && <p className="mt-2 text-center text-sm text-cream/60">Lägg in minst fyra deltagare.</p>}

      {teams && (
        <>
          <h2 className="mt-6 font-display text-xl text-gold">3. Justera om ni vill</h2>
          <p className="text-sm text-cream/80">⚑ = lagledare, den som har appen igång för laget. ★ = joker. Byt lag i rullistan.</p>
          <div className="mt-3 grid gap-3">
            {TEAMS.map((t) => {
              const list = teams.filter((x) => x.lag === t);
              return (
                <section key={t} className="rounded-3xl bg-cream p-4 text-ink">
                  <h3 className="flex items-baseline justify-between font-display text-2xl text-wine">
                    Lag {t}
                    <span className="font-sans text-xs font-extrabold text-ink/60">
                      {list.filter((x) => x.alder >= 18).length} vuxna · {list.filter((x) => x.alder < 18).length} barn
                    </span>
                  </h3>
                  <ul className="mt-2 grid gap-1.5">
                    {list.map((x) => (
                      <li key={x.namn} className="flex items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate font-bold">
                          {x.namn} <span className="font-normal text-ink/60">{x.alder}</span>
                        </span>
                        <button onClick={() => edit(x.namn, { ledare: !x.ledare })} aria-pressed={x.ledare} aria-label={`Lagledare ${x.namn}`}
                          className={`h-9 w-9 rounded-xl font-display text-lg ${x.ledare ? "bg-wine2 text-white" : "bg-ink/10 text-ink/40"}`}>⚑</button>
                        <button onClick={() => edit(x.namn, { joker: !x.joker })} aria-pressed={x.joker} aria-label={`Joker ${x.namn}`}
                          className={`h-9 w-9 rounded-xl font-display text-lg ${x.joker ? "bg-gold text-navy" : "bg-ink/10 text-ink/40"}`}>★</button>
                        <select value={x.lag} onChange={(e) => edit(x.namn, { lag: Number(e.target.value) })} aria-label={`Lag för ${x.namn}`}
                          className="h-9 rounded-xl bg-navy2 px-2 font-bold text-cream">
                          {TEAMS.map((n) => <option key={n} value={n}>Lag {n}</option>)}
                        </select>
                      </li>
                    ))}
                    {list.length === 0 && <li className="text-sm text-ink/50">Inga spelare.</li>}
                  </ul>
                  {list.length > 0 && !list.some((x) => x.ledare) && <p className="mt-2 text-xs font-extrabold text-[#8f1027]">Ingen lagledare vald.</p>}
                </section>
              );
            })}
          </div>

          {p.canSave ? (
            <button onClick={save} disabled={busy} className={`mt-5 w-full rounded-3xl py-4 font-display text-2xl shadow-[0_5px_0_rgba(0,0,0,0.35)] active:translate-y-1 active:shadow-none ${sure ? "bg-wine2 text-white" : "bg-latt text-white"}`}>
              {busy ? "Sparar …" : sure ? "Tryck igen: ersätter alla spelare" : "4. Spara lagen för alla"}
            </button>
          ) : (
            <p className="mt-5 rounded-2xl bg-wine2 p-4 text-sm font-bold text-white">Lagen kan inte sparas för alla telefoner förrän databasen är inkopplad (SQL-fil 02). Visa skärmen för gästerna i stället.</p>
          )}
          {p.canSave && !p.hasExtra && <p className="mt-2 text-xs font-bold text-cream/70">Lagledare och ålder sparas inte förrän SQL-filen 03-lagledare-alder.sql är körd.</p>}
        </>
      )}
    </>
  );
}
