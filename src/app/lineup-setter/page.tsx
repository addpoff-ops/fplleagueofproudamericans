import { prisma } from "@/lib/db";
import { currentSetter } from "@/lib/lineupSession";
import { lineupConfigured } from "@/lib/secure";
import { getPlayers, getRosters, getUsers } from "@/lib/sleeper";
import type { RosterPlayer } from "./BenchOrder";
import { PRIORITY_LABEL } from "@/lib/lineup";
import { PageTitle } from "@/components/ui";
import LineupSetterClient from "./LineupSetterClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lineup Setter" };

export default async function LineupSetterPage() {
  const configured = lineupConfigured();
  const setter = configured ? await currentSetter() : null;
  const heartbeat = configured ? await prisma.schedulerHeartbeat.findUnique({ where: { id: "lineup-setter" } }) : null;

  let teamName: string | null = null;
  let roster: RosterPlayer[] = [];
  let runs: { id: string; week: number; blockStart: string; status: string; message: string; seen: boolean; createdAt: string }[] = [];
  if (setter) {
    const [rosters, users, rows, players] = await Promise.all([
      getRosters(),
      getUsers(),
      prisma.lineupRun.findMany({ where: { setterId: setter.id }, orderBy: { createdAt: "desc" }, take: 40 }),
      getPlayers(),
    ]);
    // The member's players for the bench order (injured reserve can't come in), bench first.
    const mine = rosters.find((r) => r.roster_id === setter.rosterId);
    const starting = new Set(mine?.starters ?? []);
    const reserve = new Set(mine?.reserve ?? []);
    const POS = ["F", "M", "D", "GK"];
    roster = (mine?.players ?? [])
      .filter((id) => !reserve.has(id))
      .map((id) => ({ id, name: players[id]?.name ?? `Player ${id}`, pos: players[id]?.pos ?? "?", team: players[id]?.team ?? null, starting: starting.has(id) }))
      .sort((a, b) => Number(a.starting) - Number(b.starting) || POS.indexOf(a.pos) - POS.indexOf(b.pos) || a.name.localeCompare(b.name));
    const owner = rosters.find((r) => r.roster_id === setter.rosterId)?.owner_id;
    teamName = users.find((u) => u.user_id === owner)?.metadata?.team_name ?? null;
    runs = rows.map((r) => ({
      id: r.id,
      week: r.week,
      blockStart: r.blockStart.toISOString(),
      status: r.status,
      message: r.message,
      seen: r.seen,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  return (
    <>
      <PageTitle
        title="Lineup Setter"
        sub="Automatically benches starters who aren't in their club's starting XI, once team sheets come out (about an hour before kickoff)."
      />
      {!configured ? (
        <div className="card p-6 text-sm text-zinc-600 dark:text-zinc-400">
          Lineup Setter isn&apos;t set up on this site yet. The site owner needs to add the <code>LINEUP_SECRET</code> and{" "}
          <code>CRON_SECRET</code> settings (see the README).
        </div>
      ) : (
        <LineupSetterClient
          setter={
            setter
              ? { displayName: setter.displayName, teamName, enabled: setter.enabled, tokenOk: setter.tokenOk, benchOrder: setter.benchOrder, roster }
              : null
          }
          runs={runs}
          priorities={PRIORITY_LABEL}
          schedulerLastRun={heartbeat?.lastRunAt.toISOString() ?? null}
        />
      )}
    </>
  );
}
