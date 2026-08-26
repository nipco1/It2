import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { makeSeed } from "../data/seed";
import type { AppState, AppSettings, DailyRecord, Notif, Route, Toast, User, WOStatus, WorkOrder } from "../lib/types";
import { dayToJ, faNum, todayJ, uid } from "../lib/jalali";

const KEY = "nipco-cmms-v1";

interface Persisted { seedDay: string; state: AppState; userId: string | null }

function load(): Persisted {
  const day = `${todayJ().jy}/${todayJ().jm}/${todayJ().jd}`;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Persisted;
      if (p.seedDay === day && p.state?.settings) return p;
    }
  } catch { /* corrupted → reseed */ }
  return { seedDay: day, state: makeSeed(), userId: null };
}

export interface Store {
  s: AppState;
  user: User | null;
  route: Route;
  online: boolean;
  toasts: Toast[];
  hiddenWidgets: string[];
  login: (u: string, p: string) => string | null;
  logout: () => void;
  go: (page: string, param?: string) => void;
  toast: (msg: string, kind?: Toast["kind"]) => void;
  createEM: (d: { equipmentId: string; title: string; description: string; priority: number; failureType: string }) => WorkOrder;
  advanceWO: (id: string, to: WOStatus, extra?: { reason?: string; satisfaction?: number; note?: string }) => void;
  assignTech: (id: string, techId: string | null) => void;
  setPlannedDay: (id: string, day: number) => void;
  issuePart: (partId: string, qty: number, woId?: string) => boolean;
  upsertDaily: (rec: DailyRecord) => void;
  submitDaily: (id: string) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  setSettings: (patch: Partial<AppSettings>) => void;
  updateSettingsDeep: (fn: (st: AppSettings) => AppSettings) => void;
  addUnit: (code: string, name: string, manager: string) => void;
  toggleUnit: (id: string) => void;
  toggleUser: (id: string) => void;
  addDoc: (equipmentId: string, name: string, category: string) => void;
  runBackup: (kind: string) => void;
  toggleOnline: () => void;
  resetData: () => void;
  toggleWidget: (id: string) => void;
  mutate: (fn: (s: AppState) => AppState) => void;
}

const Ctx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(Ctx);

export const eq = (s: AppState, id: string) => s.equipment.find((e) => e.id === id);
export const unit = (s: AppState, id: string) => s.units.find((u) => u.id === id);
export const part = (s: AppState, id: string) => s.parts.find((p) => p.id === id);
export const usr = (s: AppState, id: string | null | undefined) => (id ? s.users.find((u) => u.id === id) : undefined);
export const pmDef = (s: AppState, id?: string) => s.pmDefs.find((p) => p.id === id);

const WO_OPEN: WOStatus[] = ["registered", "review", "approved", "scheduled", "assigned", "inprogress", "waiting", "test", "complete"];
export const isOpenWO = (w: WorkOrder) => WO_OPEN.includes(w.status);

const statusFa: Record<string, string> = {
  registered: "ثبت شده", review: "بررسی", approved: "تأیید شده", scheduled: "زمان‌بندی شده",
  assigned: "تخصیص یافته", inprogress: "در حال انجام", waiting: "در انتظار", test: "تست",
  complete: "تکمیل شده", closed: "بسته شده", cancelled: "لغو شده", notdone: "انجام نشد",
};
export const statusLabel = (st: string) => statusFa[st] ?? st;

const SLA_BY_PRIORITY = [0, 8, 24, 72, 120];

export function StoreProvider({ children }: { children: ReactNode }) {
  const init = useRef(load());
  const [s, setS] = useState<AppState>(init.current.state);
  const [userId, setUserId] = useState<string | null>(init.current.userId);
  const [route, setRoute] = useState<Route>({ page: "dashboard" });
  const [online, setOnline] = useState(true);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hiddenWidgets, setHiddenWidgets] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem("nipco-widgets") || "[]"); } catch { return []; }
  });
  const onlineRef = useRef(online);
  onlineRef.current = online;

  useEffect(() => {
    const day = `${todayJ().jy}/${todayJ().jm}/${todayJ().jd}`;
    localStorage.setItem(KEY, JSON.stringify({ seedDay: day, state: s, userId }));
  }, [s, userId]);

  const user = useMemo(() => s.users.find((u) => u.id === userId) || null, [s, userId]);

  const toast = (msg: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, msg, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  };

  const go = (page: string, param?: string) => {
    setRoute({ page, param });
    window.scrollTo({ top: 0 });
  };

  const mutate = (fn: (st: AppState) => AppState) => setS((prev) => fn(prev));

  // ── Numbering engine (server-side equivalent, transaction-safe) ──
  const genNumber = (state: AppState, unitId: string): { num: string; state: AppState } => {
    const cfg = state.settings.numbering;
    const u = state.units.find((x) => x.id === unitId)!;
    const next = u.counter + 1;
    const jy = todayJ().jy;
    const pieces: string[] = [];
    if (cfg.useCompany && cfg.companyCode) pieces.push(cfg.companyCode);
    if (cfg.useUnit) pieces.push(u.code);
    if (cfg.useYear) pieces.push(String(jy));
    const counter = String(next).padStart(cfg.counterLength, "0");
    const num = [...pieces, counter].join(cfg.separator || "-");
    const st: AppState = { ...state, units: state.units.map((x) => (x.id === unitId ? { ...x, counter: next } : x)) };
    return { num, state: st };
  };

  const pushNotif = (state: AppState, n: Omit<Notif, "id" | "at" | "read">): AppState => ({
    ...state,
    notifs: [{ id: uid(), at: 0, read: false, ...n }, ...state.notifs],
  });

  const pushAudit = (state: AppState, action: string, entity: string, record: string): AppState => ({
    ...state,
    audit: [{ id: uid(), user: user?.name || "سامانه", action, entity, record, at: 0 }, ...state.audit].slice(0, 200),
  });

  // ── Auth ──
  const login = (username: string, password: string): string | null => {
    const u = s.users.find((x) => x.username === username);
    if (!u) return "کاربری با این نام کاربری یافت نشد.";
    if (!u.active) return "این حساب غیرفعال شده است. با مدیر سیستم تماس بگیرید.";
    if (u.password !== password) return "رمز عبور اشتباه است.";
    setUserId(u.id);
    setRoute({ page: "dashboard" });
    mutate((st) => pushAudit(st, "ورود موفق به سامانه", "Auth", u.username));
    toast(`خوش آمدید، ${u.name}`, "ok");
    return null;
  };

  const logout = () => {
    if (user) mutate((st) => pushAudit(st, "خروج از سامانه", "Auth", user.username));
    setUserId(null);
    setRoute({ page: "dashboard" });
  };

  // ── EM request ──
  const createEM: Store["createEM"] = (d) => {
    const offline = !onlineRef.current;
    const u0 = user!;
    const e = eq(s, d.equipmentId)!;
    const g = genNumber(s, e.unitId);
    const wo: WorkOrder = {
      id: uid(), number: offline ? "در صف همگام‌سازی" : g.num, kind: "EM",
      equipmentId: d.equipmentId, unitId: e.unitId, requesterId: u0.id,
      title: d.title, description: d.description, failureType: d.failureType,
      priority: d.priority, status: "registered", technicianId: null,
      plannedDay: 0, actualStart: null, actualEnd: null, downtimeMin: 0, manHours: 0,
      costParts: 0, costLabor: 0, costContractor: 0, parts: [],
      slaHours: SLA_BY_PRIORITY[d.priority] || 24, createdAt: 0,
      history: [{ status: "ثبت درخواست", at: 0, by: u0.name }],
      pendingSync: offline,
    };
    mutate((st0) => {
      let st = offline ? st0 : g.state;
      st = { ...st, workOrders: [wo, ...st.workOrders] };
      st = pushNotif(st, { type: "em", title: "درخواست تعمیر جدید", body: `${d.title} — ${e.name}`, page: "workorders", param: wo.id });
      st = pushAudit(st, offline ? "ثبت درخواست (آفلاین — در صف همگام‌سازی)" : "ثبت درخواست تعمیر (EM)", "WorkOrder", offline ? "PENDING-SYNC" : g.num);
      return st;
    });
    toast(offline ? "درخواست ثبت شد و در صف همگام‌سازی قرار گرفت." : `درخواست ${g.num} با موفقیت ثبت شد.`, offline ? "warn" : "ok");
    return wo;
  };

  // ── Workflow transitions ──
  const advanceWO: Store["advanceWO"] = (id, to, extra) => {
    mutate((st0) => {
      const w = st0.workOrders.find((x) => x.id === id);
      if (!w) return st0;
      let st = st0;
      const by = user?.name || "سامانه";
      const nw: WorkOrder = {
        ...w, status: to,
        actualStart: to === "inprogress" && !w.actualStart ? 0 : w.actualStart,
        actualEnd: to === "closed" || to === "complete" || to === "notdone" ? 0 : w.actualEnd,
        waitingReason: to === "waiting" ? extra?.reason : w.waitingReason,
        satisfaction: extra?.satisfaction ?? w.satisfaction,
        history: [...w.history, { status: statusLabel(to) + (to === "notdone" && extra?.reason ? ` — ${extra.reason}` : "") + (extra?.note ? ` (${extra.note})` : ""), at: 0, by }],
      };
      st = { ...st, workOrders: st.workOrders.map((x) => (x.id === id ? nw : x)) };
      st = pushAudit(st, `تغییر وضعیت به «${statusLabel(to)}»`, "WorkOrder", w.number);
      if (to === "waiting") st = pushNotif(st, { type: "sla", title: "دستورکار در انتظار", body: `${w.number} — دلیل انتظار: ${extra?.reason}`, page: "workorders", param: id });
      if (to === "closed") st = pushNotif(st, { type: "sys", title: "دستورکار بسته شد", body: w.number, page: "workorders", param: id });
      return st;
    });
  };

  const assignTech: Store["assignTech"] = (id, techId) => {
    mutate((st) => {
      const w = st.workOrders.find((x) => x.id === id);
      if (!w) return st;
      const t = st.users.find((u) => u.id === techId);
      let n = { ...st, workOrders: st.workOrders.map((x) => (x.id === id ? { ...x, technicianId: techId, status: techId ? ("assigned" as WOStatus) : x.status, history: [...x.history, { status: techId ? `تخصیص به ${t?.name}` : "لغو تخصیص", at: 0, by: user?.name || "سامانه" }] } : x)) };
      if (techId) n = pushNotif(n, { type: "assign", title: "دستورکار جدید تخصیص یافت", body: `${w.number} به ${t?.name}`, page: "workorders", param: id });
      n = pushAudit(n, techId ? "تخصیص تکنسین" : "لغو تخصیص", "WorkOrder", w.number);
      return n;
    });
  };

  const setPlannedDay: Store["setPlannedDay"] = (id, day) => {
    mutate((st) => ({ ...st, workOrders: st.workOrders.map((x) => (x.id === id ? { ...x, plannedDay: day } : x)) }));
  };

  // ── Parts ──
  const issuePart: Store["issuePart"] = (partId, qty, woId) => {
    const current = s.parts.find((x) => x.id === partId);
    if (!current) return false;
    const short = current.stock < qty;
    mutate((st) => {
      const p = st.parts.find((x) => x.id === partId);
      if (!p) return st;
      let n: AppState = { ...st, parts: st.parts.map((x) => (x.id === partId ? { ...x, stock: Math.max(0, x.stock - qty) } : x)) };
      if (woId) n = { ...n, workOrders: n.workOrders.map((w) => (w.id === woId ? { ...w, parts: w.parts.map((wp) => (wp.partId === partId ? { ...wp, issued: true } : wp)), costParts: w.costParts + p.price * qty } : w)) };
      n = pushAudit(n, short ? `حواله قطعه با کسری موجودی (${p.code})` : "حواله قطعه", "Part", `${p.code} × ${qty}`);
      return n;
    });
    if (short) toast("هشدار: موجودی قطعه کمتر از مقدار درخواستی است — حواله با کسری انجام شد.", "warn");
    else toast("حواله قطعه انجام شد.", "ok");
    return !short;
  };

  // ── Daily control ──
  const upsertDaily: Store["upsertDaily"] = (rec) => {
    mutate((st) => {
      const exists = st.daily.some((d) => d.id === rec.id);
      return { ...st, daily: exists ? st.daily.map((d) => (d.id === rec.id ? rec : d)) : [rec, ...st.daily] };
    });
  };

  const submitDaily: Store["submitDaily"] = (id) => {
    mutate((st0) => {
      const rec = st0.daily.find((d) => d.id === id);
      if (!rec) return st0;
      const e = st0.equipment.find((x) => x.id === rec.equipmentId)!;
      const noks = rec.values.filter((v) => v.result === "nok");
      let st: AppState = { ...st0, daily: st0.daily.map((d) => (d.id === id ? { ...d, status: "submitted" as const } : d)) };
      st = pushAudit(st, "ثبت کنترل روزانه", "DailyControl", e.code);
      if (noks.length > 0 && st.settings.autoEM) {
        const g = genNumber(st, e.unitId);
        const wo: WorkOrder = {
          id: uid(), number: g.num, kind: "EM", equipmentId: e.id, unitId: e.unitId,
          requesterId: user?.id, title: `NOK کنترل روزانه — ${e.name}`,
          description: noks.map((v) => { const item = st0.checklist.find((c) => c.id === v.itemId); return `${item?.label}: ${v.desc || "بدون شرح"}`; }).join("\n"),
          failureType: "کنترل روزانه", priority: noks.some((v) => v.severity === 3) ? 1 : 2,
          status: "registered", technicianId: null, plannedDay: 0, actualStart: null, actualEnd: null,
          downtimeMin: 0, manHours: 0, costParts: 0, costLabor: 0, costContractor: 0, parts: [],
          slaHours: 24, createdAt: 0, history: [{ status: "ثبت درخواست (خودکار از کنترل روزانه)", at: 0, by: "سامانه" }],
        };
        st = g.state;
        st = { ...st, workOrders: [wo, ...st.workOrders] };
        st = { ...st, daily: st.daily.map((d) => (d.id === id ? { ...d, emId: wo.id } : d)) };
        st = pushNotif(st, { type: "em", title: "ایجاد خودکار EM از کنترل روزانه", body: `${e.name} — ${noks.length} مورد NOK`, page: "workorders", param: wo.id });
        st = pushAudit(st, "ایجاد خودکار EM از کنترل روزانه", "WorkOrder", g.num);
      }
      if (noks.some((v) => v.severity === 3)) st = pushNotif(st, { type: "em", title: "NOK بحرانی در کنترل روزانه", body: `${e.name} — نیاز به بررسی فوری`, page: "daily" });
      return st;
    });
    toast("کنترل روزانه ثبت شد.", "ok");
  };

  const markRead = (id: string) => mutate((st) => ({ ...st, notifs: st.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) }));
  const markAllRead = () => mutate((st) => ({ ...st, notifs: st.notifs.map((n) => ({ ...n, read: true })) }));

  const setSettings = (patch: Partial<AppSettings>) => mutate((st) => ({ ...st, settings: { ...st.settings, ...patch } }));
  const updateSettingsDeep: Store["updateSettingsDeep"] = (fn) => mutate((st) => ({ ...st, settings: fn(st.settings) }));

  const addUnit: Store["addUnit"] = (code, name, manager) => {
    mutate((st) => {
      if (st.units.some((u) => u.code.toLowerCase() === code.toLowerCase())) return st;
      return pushAudit({ ...st, units: [...st.units, { id: uid(), code: code.toUpperCase(), name, manager, counter: 0, active: true }] }, "ایجاد واحد سازمانی", "Unit", code);
    });
    toast(`واحد «${name}» با کد ${code} ایجاد شد.`, "ok");
  };

  const toggleUnit = (id: string) => mutate((st) => ({ ...st, units: st.units.map((u) => (u.id === id ? { ...u, active: !u.active } : u)) }));
  const toggleUser = (id: string) => mutate((st) => pushAudit({ ...st, users: st.users.map((u) => (u.id === id ? { ...u, active: !u.active } : u)) }, "تغییر وضعیت کاربر", "User", st.users.find((u) => u.id === id)?.username || ""));

  const addDoc: Store["addDoc"] = (equipmentId, name, category) => {
    mutate((st) => pushAudit({ ...st, docs: [{ id: uid(), equipmentId, name, category, version: "v1.0", issueDay: 0, expiryDay: category.includes("Certificate") || category.includes("کالیبراسیون") ? 365 : null }, ...st.docs] }, "بارگذاری مدرک", "Document", name));
    toast("مدرک بارگذاری شد (نسخه v1.0).", "ok");
  };

  const runBackup = (kind: string) => {
    mutate((st) => pushAudit({ ...st, backups: [{ id: uid(), at: 0, size: "۲.۴ گیگابایت", kind }, ...st.backups] }, "پشتیبان‌گیری", "Backup", kind));
    toast("پشتیبان‌گیری با موفقیت انجام شد و در مخزن امن ذخیره گردید.", "ok");
  };

  const toggleOnline = () => {
    const next = !online;
    setOnline(next);
    if (next) {
      // idempotent sync: finalize pending numbers
      mutate((st0) => {
        const pending = st0.workOrders.filter((w) => w.pendingSync);
        if (pending.length === 0) return st0;
        let st = st0;
        for (const w of pending) {
          const g = genNumber(st, w.unitId);
          st = g.state;
          st = { ...st, workOrders: st.workOrders.map((x) => (x.id === w.id ? { ...x, number: g.num, pendingSync: false } : x)) };
          st = pushAudit(st, "همگام‌سازی و تخصیص شماره نهایی", "Sync", g.num);
        }
        st = pushNotif(st, { type: "sys", title: "همگام‌سازی کامل شد", body: `${faNum(pending.length)} رکورد آفلاین با سرور همگام‌سازی شد.` });
        return st;
      });
      toast("اتصال برقرار شد — صف آفلاین با موفقیت همگام‌سازی شد.", "ok");
    } else {
      toast("حالت آفلاین فعال شد — رکوردها به‌صورت امن در صف ذخیره می‌شوند.", "info");
    }
  };

  const resetData = () => {
    localStorage.removeItem(KEY);
    const fresh = makeSeed();
    setS(fresh);
    toast("داده‌های دمو بازنشانی شد.", "info");
  };

  const toggleWidget = (id: string) => {
    setHiddenWidgets((h) => {
      const n = h.includes(id) ? h.filter((x) => x !== id) : [...h, id];
      localStorage.setItem("nipco-widgets", JSON.stringify(n));
      return n;
    });
  };

  const value: Store = {
    s, user, route, online, toasts, hiddenWidgets,
    login, logout, go, toast, createEM, advanceWO, assignTech, setPlannedDay,
    issuePart, upsertDaily, submitDaily, markRead, markAllRead, setSettings,
    updateSettingsDeep, addUnit, toggleUnit, toggleUser, addDoc, runBackup,
    toggleOnline, resetData, toggleWidget, mutate,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Jalali date of current seed day — used across pages */
export const todayLabel = () => {
  const j = dayToJ(0);
  return `${faNum(j.jd)} ${["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"][j.jm - 1]} ${faNum(j.jy)}`;
};
