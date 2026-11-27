import { isNear, PlayerMap } from "@aicore8/lib/server";
import type { Vec3 } from "@aicore8/lib/shared";
import { GTA_ATMS } from "common/atms";
import { EVENTS, type Where } from "common/bank";
import { core } from "../core";
import { runs } from "./accounts";
import { banks } from "../panel";

/** How far from the ATM point it opened at a player may stand (the server cannot see ATM props, so it keeps that point). */
export const ATM_REACH = 3;

/** An open screen: where it is (an ATM only withdraws and transfers), the ATM's point, the society account keys it shows. */
export interface Session {
  where: Where;
  atm: Vec3 | null;
  societies: string[];
}
export const sessions = new PlayerMap<Session>();

export function atBank(source: number): boolean {
  for (const bank of banks.values())
    if (isNear(source, bank, bank.radius + 2)) return true;
  return false;
}

/**
 * Whether a point (an ATM prop's position the client sent) is one of GTA's own machines: within 1.5 m across the
 * ground and 3 m in height of one in `common/atms.ts` (WHIP's `IsNearAtm` idea, LGPL-3.0). 121 entries: a plain walk.
 */
export function knownAtm(point: Vec3): boolean {
  for (const [x, y, z] of GTA_ATMS)
    if (
      Math.abs(z - point.z) <= 3 &&
      Math.hypot(x - point.x, y - point.y) <= 1.5
    )
      return true;
  return false;
}

/** The player still stands where the screen opened (a branch, or the ATM point). */
export function inReach(source: number, session: Session): boolean {
  return session.atm ? isNear(source, session.atm, ATM_REACH) : atBank(source);
}

/** A society account's new balance to every screen that shows it (the acting boss and any other boss of it). */
export function pushBalance(type: "job" | "gang", id: string): void {
  const key = `${type}:${id}`;
  const balance = core.GetSharedMoney(type, id, "bank") ?? 0;
  for (const [viewer, session] of sessions) {
    if (!session.societies.includes(key)) continue;
    // No longer a boss of it (demoted or fired while the screen is open): it stops reaching that screen.
    if (!runs(viewer, { type, id })) {
      session.societies = session.societies.filter((k) => k !== key);
      continue;
    }
    emitNet(EVENTS.balance, viewer, key, balance);
  }
}
