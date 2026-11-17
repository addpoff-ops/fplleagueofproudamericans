import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentSetter } from "@/lib/lineupSession";
import { getRosters } from "@/lib/sleeper";

/**
 * Save the viewer's ranked bench order. Body: { order: string[] } (player IDs,
 * most wanted first). Only players on the viewer's roster are kept.
 */
export async function POST(req: Request) {
  const setter = await currentSetter();
  if (!setter) return NextResponse.json({ error: "Connect your Sleeper account first." }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.order)) return NextResponse.json({ error: "Body must be { order: [playerId, ...] }" }, { status: 400 });

  const roster = (await getRosters()).find((r) => r.roster_id === setter.rosterId);
  const onRoster = new Set(roster?.players ?? []);
  const wanted = (body.order as unknown[]).filter((id): id is string => typeof id === "string" && onRoster.has(id));
  const order = [...new Set(wanted)].slice(0, 40);

  await prisma.lineupSetter.update({ where: { id: setter.id }, data: { benchOrder: order } });
  return NextResponse.json({ ok: true, order });
}
