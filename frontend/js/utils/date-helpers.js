/**
 * Timezone-aware date/time helpers for Phase 2 Productivity
 */
export function getTodayIso(timeZone = 'Asia/Kolkata') {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${d}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function shiftIsoDate(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function getNowMinutes(timeZone = 'Asia/Kolkata') {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value || 0) % 24;
    const m = Number(parts.find((p) => p.type === 'minute')?.value || 0);
    return h * 60 + m;
  } catch {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
}

export function hhmmToMinutes(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Finds index of current and next upcoming enabled routine activity.
 */
export function classifyRoutineActivities(activities = [], timeZone = 'Asia/Kolkata') {
  const nowMin = getNowMinutes(timeZone);
  let currentId = null;
  let upcomingId = null;

  for (const a of activities) {
    if (!a.enabled) continue;
    const start = hhmmToMinutes(a.startTime);
    const end = hhmmToMinutes(a.endTime);
    if (start !== null && end !== null) {
      if (nowMin >= start && nowMin < end) {
        currentId = a.id;
      } else if (upcomingId === null && start > nowMin) {
        upcomingId = a.id;
      }
    } else if (start !== null) {
      if (Math.abs(nowMin - start) <= 10 && currentId === null) {
        currentId = a.id;
      } else if (upcomingId === null && start > nowMin) {
        upcomingId = a.id;
      }
    }
  }
  return { currentId, upcomingId };
}
