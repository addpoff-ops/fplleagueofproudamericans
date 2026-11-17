"use client";

import { useState } from "react";

export interface RosterPlayer {
  id: string;
  name: string;
  pos: string;
  team: string | null;
  starting: boolean; // in the current lineup
}

const POS_LABEL: Record<string, string> = { F: "FWD", M: "MID", D: "DEF", GK: "GK" };

/**
 * The member's ranked bench order: when a starter is benched, Lineup Setter
 * brings in the highest-ranked of these who'll play and fits the formation.
 */
export function BenchOrder({ roster, initialOrder, apiUrl }: { roster: RosterPlayer[]; initialOrder: string[]; apiUrl: string }) {
  const byId = new Map(roster.map((p) => [p.id, p]));
  const [order, setOrder] = useState(initialOrder.filter((id) => byId.has(id)));
  const [saved, setSaved] = useState(order);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = order.join() !== saved.join();
  const unranked = roster.filter((p) => !order.includes(p.id));

  const move = (i: number, d: -1 | 1) =>
    setOrder((o) => {
      const j = i + d;
      if (j < 0 || j >= o.length) return o;
      const next = [...o];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  async function save() {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(apiUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ order }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return setStatus(d.error ?? "Couldn't save.");
      setOrder(d.order);
      setSaved(d.order);
      setStatus("Saved ✓");
    } catch {
      setStatus("Couldn't reach the site. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Bench order</h2>
        <div className="flex items-center gap-2">
          {status && <span className="text-sm text-zinc-500">{status}</span>}
          <button onClick={save} disabled={!dirty || busy} className="btn-primary">
            {busy ? "Saving…" : "Save order"}
          </button>
        </div>
      </div>
      <p className="mb-3 text-sm text-zinc-500">
        When a starter is benched, Lineup Setter brings in the highest-ranked player here who is on your bench and will
        play: starting in the same kickoff window, or projected to play in a later game. The swap must keep a legal
        formation, and keepers only replace keepers. If no one here can come in, it picks automatically.
      </p>

      {order.length === 0 ? (
        <p className="mb-3 rounded-lg border border-dashed border-zinc-300 p-3 text-sm text-zinc-500 dark:border-zinc-700">
          No bench order yet, so substitutes are picked automatically. Add players below, most wanted first.
        </p>
      ) : (
        <ol className="mb-3 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
          {order.map((id, i) => {
            const p = byId.get(id)!;
            return (
              <li key={id} className="flex items-center gap-2 border-b border-zinc-100 px-3 py-2 text-sm last:border-0 dark:border-zinc-800">
                <span className="w-6 font-bold tabular-nums text-zinc-500">{i + 1}</span>
                <span className="w-9 rounded bg-zinc-100 px-1 text-center text-[11px] font-bold dark:bg-zinc-800">{POS_LABEL[p.pos] ?? p.pos}</span>
                <span className="min-w-0 flex-1 truncate">
                  {p.name} <span className="text-xs text-zinc-500">{p.team ?? ""}</span>
                  {p.starting && <span className="ml-2 text-[11px] text-zinc-500">(starting now)</span>}
                </span>
                <button className="px-1 text-zinc-400 hover:text-foreground disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} title="Up">
                  ↑
                </button>
                <button
                  className="px-1 text-zinc-400 hover:text-foreground disabled:opacity-30"
                  disabled={i === order.length - 1}
                  onClick={() => move(i, 1)}
                  title="Down"
                >
                  ↓
                </button>
                <button className="px-1 text-zinc-400 hover:text-rose-600" onClick={() => setOrder((o) => o.filter((x) => x !== id))} title="Remove">
                  ✕
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {unranked.length > 0 && (
        <select
          value=""
          onChange={(e) => e.target.value && setOrder((o) => [...o, e.target.value])}
          className="input max-w-sm"
          aria-label="Add a player to your bench order"
        >
          <option value="">+ Add a player…</option>
          {unranked.map((p) => (
            <option key={p.id} value={p.id}>
              {POS_LABEL[p.pos] ?? p.pos} · {p.name}
              {p.team ? ` (${p.team})` : ""}
              {p.starting ? " · starting now" : ""}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
