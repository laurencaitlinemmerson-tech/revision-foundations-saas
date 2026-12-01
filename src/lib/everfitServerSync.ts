import 'server-only';
import { createClient } from 'everfit-mcp/client';
import { listLifts, saveLift, type LiftSet } from '@/lib/operatorLiftStorage';

/**
 * Everfit → operator lift log, run on the server.
 *
 * Triggered when an Apple Watch strength workout reaches the site (see the
 * Health Auto Export auto-sync route), so a session lands in the portal soon
 * after it is logged rather than on an hourly timer. Read-only against
 * Everfit. Re-running is safe: a lift already in the log for the same day and
 * exercise is skipped.
 *
 * Needs three server secrets, set in Vercel and never in the repo:
 *   EVERFIT_EMAIL, EVERFIT_PASSWORD, and EVERFIT_DEVICE_ID (the device the
 *   account already trusts, so Everfit does not ask for an emailed code).
 */

const LB_TO_KG = 0.45359237;
const TZ = 'Europe/London';

/** A date as YYYY-MM-DD on the UK calendar, which is the one sessions happen on. */
const ukDay = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

const num = (v: unknown) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

type Detail = {
  title?: string;
  day?: string;
  start_date?: string;
  sections_complete?: Array<{ exercises?: Array<{ supersets?: Array<{
    exercise?: { title?: string };
    training_sets?: Array<{ is_completed?: boolean; reps?: { value?: unknown }; weight?: { value?: unknown; set_unit?: { title?: string } } }>;
  }> }> }>;
};

/** Everfit's `day` is MM-DD-YYYY; prefer the UK date of the start time. */
function performedOn(d: Detail): string | null {
  if (d.start_date) {
    const t = new Date(d.start_date);
    if (!Number.isNaN(t.getTime())) return ukDay(t);
  }
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(d.day ?? ''));
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
}

/** The logged sets of one workout. Sets marked done win; if none are marked, every set with reps counts. */
function liftsFrom(detail: Detail): Array<{ exercise: string; sets: LiftSet[] }> {
  const out: Array<{ exercise: string; sets: LiftSet[] }> = [];
  for (const sec of detail.sections_complete ?? []) {
    for (const ex of sec.exercises ?? []) {
      for (const ss of ex.supersets ?? []) {
        const name = ss.exercise?.title?.trim();
        if (!name) continue;
        const all = ss.training_sets ?? [];
        const done = all.filter((s) => s.is_completed);
        const sets = (done.length ? done : all)
          .map((s) => {
            const reps = Math.round(num(s.reps?.value));
            const raw = num(s.weight?.value);
            const unit = String(s.weight?.set_unit?.title ?? 'kg').toLowerCase();
            return { reps, weightKg: unit.startsWith('lb') ? Math.round(raw * LB_TO_KG * 10) / 10 : raw };
          })
          .filter((s) => s.reps > 0);
        if (sets.length) out.push({ exercise: name, sets });
      }
    }
  }
  return out;
}

export type EverfitSyncResult =
  | { ok: true; workouts: number; added: string[]; skipped: number }
  | { ok: false; reason: string };

export function everfitConfigured() {
  return Boolean(process.env.EVERFIT_EMAIL && process.env.EVERFIT_PASSWORD && process.env.EVERFIT_DEVICE_ID);
}

export async function syncEverfit({ days = 2 }: { days?: number } = {}): Promise<EverfitSyncResult> {
  if (!everfitConfigured()) return { ok: false, reason: 'not_configured' };

  const client = createClient({
    email: process.env.EVERFIT_EMAIL,
    password: process.env.EVERFIT_PASSWORD,
    deviceId: process.env.EVERFIT_DEVICE_ID,
    timezone: TZ,
    getOtp: () => { throw new Error('Everfit wants an emailed code for this device'); },
  });

  try {
    const end = new Date();
    const start = new Date(Date.now() - (Math.max(1, days) - 1) * 864e5);
    const sessions = ((await client.listTrainingSessions({ start_date: ukDay(start), end_date: ukDay(end) })) as Array<{ status?: string; assignment_id: string; title?: string }>)
      .filter((w) => w.status === 'completed');
    if (!sessions.length) return { ok: true, workouts: 0, added: [], skipped: 0 };

    const { lifts: existing } = await listLifts(ukDay(start));
    const have = new Set(existing.map((l) => `${String(l.performedOn).slice(0, 10)}|${l.exercise.trim().toLowerCase()}`));

    const added: string[] = [];
    let skipped = 0;
    for (const w of sessions) {
      const d = (await client.getTrainingSession(w.assignment_id, { raw: true })) as Detail;
      const day = performedOn(d);
      if (!day) continue;
      for (const l of liftsFrom(d)) {
        const key = `${day}|${l.exercise.toLowerCase()}`;
        if (have.has(key)) { skipped++; continue; }
        const { lift } = await saveLift({ performedOn: day, exercise: l.exercise, sets: l.sets, note: `Everfit · ${d.title ?? w.title ?? 'workout'}` });
        if (lift) { have.add(key); added.push(`${day} ${l.exercise}`); }
      }
    }
    return { ok: true, workouts: sessions.length, added, skipped };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message.slice(0, 160) : 'everfit_failed' };
  }
}

/**
 * Whether a freshly synced Apple Watch workout looks like a lifting session that
 * Everfit would hold. Everfit sessions arrive from the watch as strength or
 * cross-training workouts.
 */
export function isLiftingWorkout(type: string | null, endedAt: string | null, startedAt: string): boolean {
  if (!type || !/strength|cross\s*training|functional|weight|core\s*training/i.test(type)) return false;
  const end = new Date(endedAt ?? startedAt).getTime();
  // Only recent sessions: older ones re-sent in a later export have been handled.
  return Number.isFinite(end) && Date.now() - end < 18 * 3600e3;
}
