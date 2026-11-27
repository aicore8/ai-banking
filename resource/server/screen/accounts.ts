import { definitions, online } from "@aicore8/lib/server";
import { Locale } from "common";
import type { AccountView } from "common/bank";
import { core } from "../core";

/** Job accounts the player runs: the bank account of every job where the player's grade is a boss grade. */
export function bossJobs(source: number): string[] {
  return online.jobs(source).filter((job) => {
    const grade = online.jobGrade(source, job);
    return grade !== null && definitions.job(job)?.grades[grade]?.boss === true;
  });
}

/** Gang accounts the player runs: the bank account of every gang where the player's grade is a boss grade. */
export function bossGangs(source: number): string[] {
  return online.gangs(source).filter((gang) => {
    const grade = online.gangGrade(source, gang);
    return (
      grade !== null && definitions.gang(gang)?.grades[grade]?.boss === true
    );
  });
}

/** A society account: a job's or a gang's `bank` (account keys `job:<name>` / `gang:<name>`). */
export interface Society {
  type: "job" | "gang";
  id: string;
}

/** The society an account key names; null for the personal account (or any other key). */
export function societyOf(key: string): Society | null {
  const at = key.indexOf(":");
  const type = key.slice(0, at);
  const id = key.slice(at + 1);
  return at > 0 && id && (type === "job" || type === "gang")
    ? { type, id }
    : null;
}

/** Whether the player is a boss of that job or gang right now. */
export const runs = (source: number, society: Society): boolean =>
  (society.type === "job" ? bossJobs(source) : bossGangs(source)).includes(
    society.id,
  );

export function accounts(source: number): AccountView[] {
  const list: AccountView[] = [
    {
      key: "personal",
      label: Locale("ACCOUNT_PERSONAL"),
      balance: core.GetMoney(source, "bank") ?? 0,
    },
  ];
  for (const job of bossJobs(source))
    list.push({
      key: `job:${job}`,
      label: definitions.job(job)?.label ?? job,
      balance: core.GetSharedMoney("job", job, "bank") ?? 0,
    });
  // Gang money (idea from kora_banking's gang accounts, GPL-3.0).
  for (const gang of bossGangs(source))
    list.push({
      key: `gang:${gang}`,
      label: definitions.gang(gang)?.label ?? gang,
      balance: core.GetSharedMoney("gang", gang, "bank") ?? 0,
    });
  return list;
}
