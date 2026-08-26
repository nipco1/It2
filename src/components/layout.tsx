import { useMemo, useState, type ReactNode } from "react";
import { I } from "../lib/icons";
import { Badge, Toasts } from "../lib/ui";
import { faNum, relTime, todayJ, WEEKDAYS_FA, MONTHS_FA } from "../lib/jalali";
import { isOpenWO, statusLabel, todayLabel, useStore, eq } from "../state/store";
import type { Role } from "../lib/types";

const ALL: Role[] = ["admin", "manager", "planner", "technician", "requester"];
const NAV: { group: string; items: { id: string; label: string; icon: string; roles: Role[] }[] }[] = [
  {
    group: "عملیات", items: [
      { id: "dashboard", label: "داشبورد", icon: "dash", roles: ALL },
      { id: "daily", label: "کنترل روزانه", icon: "clip", roles: ["admin", "manager", "planner", "technician"] },
    ],
  },
  {
    group: "تعمیرات", items: [
      { id: "newrequest", label: "ثبت درخواست", icon: "plus", roles: ALL },
      { id: "workorders", label: "دستورکارها", icon: "wrench", roles: ALL },
      { id: "equipment", label: "تجهیزات", icon: "layers", roles: ["admin", "manager", "planner", "technician"] },
    ],
  },
  {
    group: "برنامه‌ریزی", items: [{ id: "planning", label: "زمان‌بندی و ظرفیت", icon: "gantt", roles: ["admin", "manager", "planner"] }],
  },
  {
    group: "زنجیره تأمین", items: [{ id: "parts", label: "قطعات و انبار", icon: "box", roles: ["admin", "manager", "planner", "technician"] }],
  },
  {
    group: "تحلیل", items: [
      { id: "reports", label: "گزارش‌ها", icon: "chart", roles: ["admin", "manager", "planner"] },
      { id: "notifications", label: "مرکز اعلان‌ها", icon: "bell", roles: ALL },
    ],
  },
  {
    group: "مدیریت", items: [{ id: "admin", label: "مدیریت سامانه", icon: "cog", roles: ["admin", "manager"] }],
  },
];

function NotifBell({ compact }: { compact?: boolean }) {
  const { s, markRead, markAllRead, go } = useStore();
  const [open, setOpen] = useState(false);
  const unread = s.notifs.filter((n) => !n.read).length;
  const iconByType: Record<string, string> = { pm: "shield", em: "bolt", part: "box", doc: "doc", sla: "clock", sys: "sync", assign: "user" };
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative p-2 rounded-lg hover:bg-ink/8 text-ink-soft hover:text-ink transition-colors" aria-label="اعلان‌ها">
        <I n="bell" s={19} />
        {unread > 0 && <span className="absolute -top-0.5 -left-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-danger text-white text-[9.5px] font-bold flex items-center justify-center border-2 border-paper">{faNum(unread)}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute z-40 top-full mt-2 start-1/2 -translate-x-1/2 lg:translate-x-0 lg:start-auto lg:end-0 w-[340px] bg-card border border-line rounded-xl shadow-2xl shadow-black/15 anim-pop overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-line bg-ink/[.03]">
              <span className="font-display text-[14px]">اعلان‌ها</span>
              <button onClick={markAllRead} className="text-[10.5px] font-bold text-accent hover:underline">خواندن همه</button>
            </div>
            <div className="max-h-[330px] overflow-auto">
              {s.notifs.slice(0, 6).map((n) => (
                <button key={n.id} onClick={() => { markRead(n.id); setOpen(false); if (n.page) go(n.page, n.param); }}
                  className={`w-full text-start px-4 py-3 border-b border-line/60 hover:bg-ink/[.04] transition-colors flex gap-3 ${n.read ? "opacity-60" : ""}`}>
                  <span className={`mt-0.5 ${n.read ? "text-mute" : "text-accent"}`}><I n={iconByType[n.type] || "bell"} s={16} /></span>
                  <span className="flex-1">
                    <span className="block text-[12px] font-bold text-ink">{n.title}</span>
                    <span className="block text-[11px] text-mute leading-5 mt-0.5">{n.body}</span>
                    <span className="block text-[10px] text-mute/70 mt-1">{relTime(n.at)}</span>
                  </span>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-accent mt-1.5 shrink-0" />}
                </button>
              ))}
            </div>
            <button onClick={() => { setOpen(false); go("notifications"); }} className="w-full py-2.5 text-[11.5px] font-bold text-accent hover:bg-ink/[.04]">مشاهده همه اعلان‌ها</button>
          </div>
        </>
      )}
      {compact ? null : null}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const { s, user, route, go, logout, online, toggleOnline, toast, setSettings } = useStore();
  const [nav, setNav] = useState(false);
  const j = todayJ();
  const unread = s.notifs.filter((n) => !n.read).length;
  const openCount = useMemo(() => s.workOrders.filter(isOpenWO).length, [s]);

  const navFor = NAV.map((g) => ({ ...g, items: g.items.filter((i) => user && i.roles.includes(user.role)) })).filter((g) => g.items.length > 0);

  const pageTitles: Record<string, string> = {
    dashboard: "داشبورد", daily: "کنترل روزانه", newrequest: "ثبت درخواست تعمیر", workorders: "دستورکارها",
    equipment: "تجهیزات", "equipment-detail": "شناسنامه تجهیز", planning: "برنامه‌ریزی و ظرفیت", parts: "قطعات و انبار",
    reports: "گزارش‌ها", "report-detail": "گزارش تحلیلی", notifications: "مرکز اعلان‌ها", admin: "مدیریت سامانه",
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* ── Sidebar ── */}
      <aside className={`fixed inset-y-0 start-0 z-40 w-[232px] bg-steel text-[#c3ccd9] flex flex-col transition-transform duration-300 lg:translate-x-0 ${nav ? "translate-x-0" : "translate-x-full lg:translate-x-0"}`}>
        <button onClick={() => go("dashboard")} className="flex items-center gap-2.5 px-5 h-[62px] border-b border-white/8 text-paper">
          <span className="text-accent"><I n="logo" s={30} /></span>
          <span>
            <span className="block font-display text-[17px] leading-5">NIPCO <span className="text-accent">CMMS</span></span>
            <span className="block text-[9px] text-[#7e8b9e] tracking-[0.14em]">EAM • نگهداری و تعمیرات</span>
          </span>
        </button>

        <nav className="flex-1 overflow-y-auto py-3 px-3 scroll-thin">
          {navFor.map((g) => (
            <div key={g.group} className="mb-4">
              <p className="px-2.5 mb-1.5 text-[9.5px] font-bold text-[#5d6b80] tracking-wider">{g.group}</p>
              {g.items.map((i) => {
                const active = route.page === i.id || (route.page === "equipment-detail" && i.id === "equipment") || ((route.page === "report-detail" || route.page === "report") && i.id === "reports");
                const count = i.id === "workorders" ? openCount : i.id === "notifications" ? unread : 0;
                return (
                  <button key={i.id} onClick={() => { go(i.id); setNav(false); }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-[9px] rounded-lg mb-0.5 text-[12.5px] font-semibold transition-all duration-150 ${active ? "bg-accent text-white shadow-md shadow-accent/25" : "hover:bg-white/6 hover:text-paper"}`}>
                    <I n={i.icon} s={17} />
                    <span className="flex-1 text-start">{i.label}</span>
                    {count > 0 && <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-md ${active ? "bg-white/20" : "bg-accent/15 text-accent"}`}>{faNum(count)}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/8">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg bg-white/[.05]">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center text-white text-[13px] font-bold shrink-0" style={{ background: user?.color }}>{user?.name.slice(0, 2)}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[11.5px] font-bold text-paper truncate">{user?.name}</span>
              <span className="block text-[9.5px] text-[#7e8b9e]">{user?.position}</span>
            </span>
            <button onClick={logout} title="خروج" className="p-1.5 rounded-md hover:bg-white/10 text-[#7e8b9e] hover:text-paper transition-colors"><I n="out" s={16} /></button>
          </div>
          <p className="text-center text-[9px] text-[#5d6b80] mt-2.5">نسخه ۱.۴.۰ — سرور مرکزی کارخانه</p>
        </div>
      </aside>
      {nav && <div className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={() => setNav(false)} />}

      {/* ── Main ── */}
      <div className="lg:ps-[232px]">
        <header className="sticky top-0 z-20 h-[62px] bg-paper/90 backdrop-blur border-b border-line flex items-center gap-2 px-4 lg:px-6">
          <button className="lg:hidden p-2 -ms-2 rounded-lg hover:bg-ink/8" onClick={() => setNav(true)} aria-label="منو"><I n="gantt" s={19} /></button>
          <div className="min-w-0">
            <p className="text-[10px] text-mute leading-3">نیپکو / {pageTitles[route.page] || "سامانه"}</p>
            <h1 className="font-display text-[16px] leading-6 text-ink truncate">{pageTitles[route.page] || "NIPCO CMMS"}</h1>
          </div>
          <div className="flex-1" />
          <div className="hidden md:flex items-center gap-2 text-[11px] font-semibold text-ink-soft bg-card border border-line rounded-lg px-3 py-1.5">
            <I n="cal" s={14} className="text-accent" />
            <span>{WEEKDAYS_FA[(new Date().getDay() + 1) % 7]}، {todayLabel()}</span>
          </div>
          <Badge tone={online ? "ok" : "warn"} dot>{online ? "آنلاین" : `آفلاین — ${faNum(s.workOrders.filter((w) => w.pendingSync).length)} در صف`}</Badge>
          <button onClick={toggleOnline} title={online ? "شبیه‌سازی قطع شبکه" : "اتصال مجدد و همگام‌سازی"}
            className="p-2 rounded-lg hover:bg-ink/8 text-ink-soft hover:text-ink transition-colors">
            <I n={online ? "wifi" : "wifioff"} s={18} className={online ? "" : "text-warn"} />
          </button>
          <button onClick={() => { const t = s.settings.theme === "dark" ? "light" : "dark"; setSettings({ theme: t }); toast(t === "dark" ? "حالت تیره فعال شد." : "حالت روشن فعال شد.", "info"); }}
            className="p-2 rounded-lg hover:bg-ink/8 text-ink-soft hover:text-ink transition-colors" title="تغییر پوسته">
            <I n={s.settings.theme === "dark" ? "sun" : "moon"} s={18} />
          </button>
          <NotifBell />
        </header>
        <main className="p-4 lg:p-6 max-w-[1440px] mx-auto">{children}</main>
      </div>
      <Toasts />
    </div>
  );
}



export function EqChip({ id }: { id: string }) {
  const { s, go } = useStore();
  const e = eq(s, id);
  if (!e) return null;
  return (
    <button onClick={() => go("equipment-detail", id)} className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-teal hover:underline">
      <I n="layers" s={13} />{e.name}
      <span className="text-mute font-mono text-[10px]">{e.code}</span>
    </button>
  );
}

export { statusLabel };
export const fa = faNum;
export const jMonth = (m: number) => MONTHS_FA[m - 1];
