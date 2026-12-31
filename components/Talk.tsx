"use client";

import { useState } from "react";
import { TALK } from "@/lib/talk";

const COLORS: Record<string, string> = {
  asikter: "bg-wine2 text-white",
  vem: "bg-gold text-navy",
  eller: "bg-latt text-white",
  beratta: "bg-[#3b5bb5] text-white",
  vuxna: "bg-[#2a1030] text-[#f2c14e]",
};

/** Samtalsspelet: slumpar frågor ur en hög, utan upprepningar tills högen är slut. */
export default function Talk() {
  const [deckKey, setDeckKey] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [asking, setAsking] = useState(false);
  // Korten som visats i varje hög, i ordning. pos pekar på det som visas nu, så att man kan bläddra bakåt.
  const [seen, setSeen] = useState<Record<string, number[]>>({});
  const [pos, setPos] = useState<Record<string, number>>({});

  const deck = TALK.find((d) => d.key === deckKey) ?? null;
  const list = deck ? (seen[deck.key] ?? []) : [];
  const at = deck ? (pos[deck.key] ?? -1) : -1;

  function next() {
    if (!deck) return;
    if (at < list.length - 1) return setPos({ ...pos, [deck.key]: at + 1 });
    let pool = deck.cards.map((_, i) => i).filter((i) => !list.includes(i));
    let base = list;
    if (!pool.length) {
      // Högen är slut: börja om, men inte med kortet som just visades.
      pool = deck.cards.map((_, i) => i).filter((i) => i !== list[list.length - 1]);
      base = [];
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setSeen({ ...seen, [deck.key]: [...base, pick] });
    setPos({ ...pos, [deck.key]: base.length });
  }

  function open(key: string) {
    setDeckKey(key);
    if (!(seen[key] ?? []).length) {
      const d = TALK.find((x) => x.key === key)!;
      const pick = Math.floor(Math.random() * d.cards.length);
      setSeen({ ...seen, [key]: [pick] });
      setPos({ ...pos, [key]: 0 });
    }
  }

  if (!deck)
    return (
      <>
        <h1 className="font-display text-4xl text-gold">Samtalsspelet</h1>
        <p className="mt-1 text-sm text-cream/80">Välj en hög, läs högt och låt diskussionen gå. Skicka telefonen vidare efter varje kort.</p>
        <div className="mt-5 grid gap-3">
          {TALK.filter((d) => !d.adult).map((d) => (
            <button key={d.key} onClick={() => open(d.key)} className={`rounded-3xl ${COLORS[d.key]} px-5 py-5 text-left shadow-[0_5px_0_rgba(0,0,0,0.35)] active:translate-y-1 active:shadow-none`}>
              <span className="block font-display text-2xl">{d.name}</span>
              <span className="text-sm font-bold opacity-90">{d.cards.length} kort · för alla åldrar</span>
            </button>
          ))}
        </div>

        <h2 className="mt-8 font-display text-xl text-gold">När barnen har somnat</h2>
        {TALK.filter((d) => d.adult).map((d) =>
          unlocked ? (
            <button key={d.key} onClick={() => open(d.key)} className={`mt-3 w-full rounded-3xl ${COLORS[d.key]} border-2 border-gold px-5 py-5 text-left`}>
              <span className="block font-display text-2xl">{d.name}</span>
              <span className="text-sm font-bold opacity-90">{d.cards.length} kort · bara vuxna</span>
            </button>
          ) : asking ? (
            <div key={d.key} className="mt-3 rounded-3xl border-2 border-gold bg-[#2a1030] p-5">
              <p className="font-bold text-cream">De här korten är fräckare och bara till för de vuxna. Sover barnen?</p>
              <div className="mt-3 flex gap-2">
                <button onClick={() => setUnlocked(true)} className="flex-1 rounded-xl bg-gold py-3 font-display text-lg text-navy">Ja, lås upp</button>
                <button onClick={() => setAsking(false)} className="flex-1 rounded-xl bg-white/10 py-3 font-display text-lg text-cream">Inte än</button>
              </div>
            </div>
          ) : (
            <button key={d.key} onClick={() => setAsking(true)} className="mt-3 w-full rounded-3xl border-2 border-dashed border-gold/60 px-5 py-5 text-left">
              <span className="block font-display text-2xl text-gold">{d.name} · låst</span>
              <span className="text-sm font-bold text-cream/70">Lite fräckare frågor. Tryck för att låsa upp.</span>
            </button>
          ),
        )}
      </>
    );

  const text = at >= 0 ? deck.cards[list[at]] : "";
  return (
    <>
      <button onClick={() => setDeckKey(null)} className="mb-4 self-start rounded-full bg-white/10 px-4 py-2 text-sm font-bold text-cream active:bg-white/20">
        ← Byt hög
      </button>
      <div className="flex items-end justify-between">
        <h1 className="font-display text-3xl text-gold">{deck.name}</h1>
        <span className="text-sm font-bold text-cream/70">
          {at + 1} av {deck.cards.length}
        </span>
      </div>

      <article key={`${deck.key}-${at}`} className={`pop mt-4 flex min-h-[18rem] flex-col justify-center rounded-3xl ${COLORS[deck.key]} p-6`}>
        {deck.key === "vem" && <p className="font-display text-xl opacity-80">Vem i rummet …</p>}
        <p className="font-display text-4xl leading-tight">{text}</p>
      </article>
      <p className="mt-3 rounded-2xl bg-white/5 p-3 text-sm text-cream/80">{deck.how}</p>

      <div className="mt-4 flex gap-3">
        <button
          onClick={() => setPos({ ...pos, [deck.key]: at - 1 })}
          disabled={at <= 0}
          className="rounded-3xl bg-white/10 px-5 py-4 font-display text-xl text-cream disabled:opacity-30"
        >
          ← Förra
        </button>
        <button onClick={next} className="flex-1 rounded-3xl bg-gold py-4 font-display text-2xl text-navy shadow-[0_5px_0_#7a1736] active:translate-y-1 active:shadow-none">
          Nästa kort
        </button>
      </div>
    </>
  );
}
