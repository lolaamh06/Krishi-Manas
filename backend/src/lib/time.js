export const addMinutes = (iso, minutes) =>
  new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();

export const addDays = (iso, days) => addMinutes(iso, days * 24 * 60);

export const minutesBetween = (fromIso, toIso) =>
  (new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60_000;

/** A clock the tests and the seed can move. */
export function createManualClock(start) {
  let current = new Date(start);
  return {
    now: () => new Date(current),
    set(value) {
      current = new Date(value);
    },
    advanceMinutes(minutes) {
      current = new Date(current.getTime() + minutes * 60_000);
    },
  };
}

export const systemClock = { now: () => new Date() };
