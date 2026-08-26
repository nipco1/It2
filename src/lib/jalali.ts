// ── Jalali (Hijri-Shamsi) calendar engine — exact conversion algorithm ──

const div = (a: number, b: number) => Math.floor(a / b);
const mod = (a: number, b: number) => a - Math.floor(a / b) * b;

function jalCal(jy: number) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const gy = jy + 621;
  let leapJ = -14, jp = breaks[0], jump = 0;
  for (let i = 1; i < breaks.length; i += 1) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  let n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
    + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
}

export interface JDate { jy: number; jm: number; jd: number }

export const toJalali = (date: Date): JDate =>
  d2j(g2d(date.getFullYear(), date.getMonth() + 1, date.getDate()));

export const jalaliToDate = (jy: number, jm: number, jd: number): Date => {
  const g = d2g(j2d(jy, jm, jd));
  return new Date(g.gy, g.gm - 1, g.gd);
};

export const isJalaliLeap = (jy: number) => jalCal(jy).leap === 0;

export const jalaliMonthLength = (jy: number, jm: number) =>
  jm <= 6 ? 31 : jm <= 11 ? 30 : isJalaliLeap(jy) ? 30 : 29;

// ── Formatting ──

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
export const faNum = (n: number | string): string =>
  String(n).replace(/\d/g, (d) => FA_DIGITS[+d]);

export const MONTHS_FA = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
export const WEEKDAYS_FA = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
export const WEEKDAYS_SHORT = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

/** day offset (0 = today) → Date */
export const dayToDate = (offset: number): Date => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};

/** day offset → Jalali date */
export const dayToJ = (offset: number): JDate => toJalali(dayToDate(offset));

/** day offset → "۱۴۰۴/۰۹/۱۵" */
export const fmtDay = (offset: number): string => {
  const j = dayToJ(offset);
  return faNum(`${j.jy}/${String(j.jm).padStart(2, "0")}/${String(j.jd).padStart(2, "0")}`);
};

/** day offset → "۱۵ آذر" */
export const fmtDayShort = (offset: number): string => {
  const j = dayToJ(offset);
  return `${faNum(j.jd)} ${MONTHS_FA[j.jm - 1]}`;
};

/** day offset → "دوشنبه ۱۵ آذر" */
export const fmtDayFull = (offset: number): string => {
  const wd = WEEKDAYS_FA[(dayToDate(offset).getDay() + 1) % 7];
  return `${wd} ${fmtDayShort(offset)}`;
};

export const todayJ = (): JDate => toJalali(new Date());

/** Persian weekday index, Saturday = 0 */
export const pWeekday = (offset: number): number => (dayToDate(offset).getDay() + 1) % 7;

/** relative time from minutes-ago */
export const relTime = (minutesAgo: number): string => {
  if (minutesAgo < 1) return "همین حالا";
  if (minutesAgo < 60) return `${faNum(minutesAgo)} دقیقه پیش`;
  const h = Math.floor(minutesAgo / 60);
  if (h < 24) return `${faNum(h)} ساعت پیش`;
  const d = Math.floor(h / 24);
  return `${faNum(d)} روز پیش`;
};

export const fmtMoney = (n: number): string =>
  faNum(Math.round(n).toLocaleString("en-US"));

export const fmtHours = (min: number): string => {
  const h = Math.floor(min / 60), m = min % 60;
  if (h === 0) return `${faNum(m)} دقیقه`;
  if (m === 0) return `${faNum(h)} ساعت`;
  return `${faNum(h)} ساعت و ${faNum(m)} دقیقه`;
};

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export const uid = (): string => Math.random().toString(36).slice(2, 10);
