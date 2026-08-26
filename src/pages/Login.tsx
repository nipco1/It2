import { useEffect, useMemo, useState } from "react";
import { I } from "../lib/icons";
import { Toasts, Badge, critTone } from "../lib/ui";
import { faNum, relTime } from "../lib/jalali";
import { isOpenWO, useStore } from "../state/store";

const DEMO = [
  { u: "manager", label: "مدیر نت", icon: "gauge" },
  { u: "planner", label: "برنامه‌ریز", icon: "gantt" },
  { u: "tech-mec", label: "تکنسین", icon: "wrench" },
  { u: "req-prd", label: "درخواست‌دهنده", icon: "user" },
  { u: "admin", label: "مدیر سیستم", icon: "cog" },
];

export default function Login() {
  const { s, login } = useStore();
  const cfg = s.settings.login;
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [lockLeft, setLockLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 3000);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    if (lockLeft <= 0) return;
    const t = window.setTimeout(() => setLockLeft(lockLeft - 1), 1000);
    return () => window.clearTimeout(t);
  }, [lockLeft]);

  const stats = useMemo(() => {
    const open = s.workOrders.filter(isOpenWO);
    return {
      open: open.length,
      em: open.filter((w) => w.kind === "EM").length,
      pm: open.filter((w) => w.kind === "PM").length,
      pmOverdue: s.pmDefs.filter((p) => p.nextDue < 0).length,
      crit: s.equipment.filter((e) => e.criticality === "A").length,
      low: s.parts.filter((p) => p.stock < p.min).length,
    };
  }, [s]);

  const feed = useMemo(() => s.audit.slice(0, 6), [s]);
  const eqTicker = useMemo(() => {
    const start = tick % s.equipment.length;
    return [...s.equipment.slice(start), ...s.equipment.slice(0, start)].slice(0, 6);
  }, [tick, s.equipment]);

  const statusFa: Record<string, string> = { active: "در سرویس", standby: "رزرو", repair: "تحت تعمیر", stopped: "متوقف" };

  const submit = () => {
    if (lockLeft > 0) return;
    setBusy(true);
    window.setTimeout(() => {
      const e = login(username.trim(), password);
      setBusy(false);
      if (e) {
        setErr(e);
        const n = attempts + 1;
        setAttempts(n);
        if (n >= 5) { setLockLeft(30); setAttempts(0); setErr("حساب به‌دلیل ۵ بار ورود ناموفق، ۳۰ ثانیه قفل شد."); }
      }
    }, 650);
  };

  const quick = (u: string) => { setUsername(u); setPassword("123456"); setErr(null); };

  return (
    <div className="min-h-screen grid lg:grid-cols-[1fr_460px] bg-steel" dir="rtl">
      {/* ── Live operations panel ── */}
      <div className="hidden lg:flex flex-col relative overflow-hidden text-[#c3ccd9]">
        <div className="absolute inset-0 blueprint" />
        <div className="absolute -top-32 -start-32 w-[480px] h-[480px] rounded-full opacity-[.14]" style={{ background: `radial-gradient(circle, ${cfg.accent}, transparent 65%)` }} />
        <div className="relative z-10 flex items-center gap-3 px-10 pt-10">
          <span className="text-accent"><I n="logo" s={40} /></span>
          <div>
            <p className="font-display text-[24px] text-paper leading-7">NIPCO <span className="text-accent">CMMS</span></p>
            <p className="text-[10.5px] text-[#7e8b9e] tracking-[0.2em]">ENTERPRISE ASSET MANAGEMENT</p>
          </div>
        </div>

        <div className="relative z-10 flex-1 px-10 py-8 flex flex-col">
          <p className="font-display text-[30px] leading-[46px] text-paper max-w-xl">{cfg.welcome}</p>
          <p className="text-[13px] text-[#8b98ab] leading-6 max-w-lg mt-2">{cfg.subtitle}</p>

          <div className="grid grid-cols-3 gap-3 mt-9 max-w-xl">
            {[
              { l: "دستورکار باز", v: stats.open, i: "wrench", c: "#e8590c" },
              { l: "EM فعال", v: stats.em, i: "bolt", c: "#f08c00" },
              { l: "PM سررسید گذشته", v: stats.pmOverdue, i: "shield", c: "#c92a2a" },
              { l: "تجهیز بحرانی", v: stats.crit, i: "alert", c: "#e8590c" },
              { l: "PM در جریان", v: stats.pm, i: "cal", c: "#0b7285" },
              { l: "کسری موجودی", v: stats.low, i: "box", c: "#e67700" },
            ].map((k) => (
              <div key={k.l} className="bg-white/[.05] border border-white/8 rounded-xl p-3.5 backdrop-blur-sm hover:bg-white/[.08] transition-colors">
                <span className="flex items-center gap-1.5 text-[10px] text-[#8b98ab]"><I n={k.i} s={13} />{k.l}</span>
                <p className="font-display text-[26px] mt-1.5 leading-7" style={{ color: k.c }}>{faNum(k.v)}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-6 mt-8 max-w-2xl">
            <div>
              <p className="text-[10.5px] font-bold text-[#7e8b9e] mb-2.5 tracking-wider">وضعیت زنده تجهیزات</p>
              <div className="space-y-1.5">
                {eqTicker.map((e) => (
                  <div key={e.id} className="flex items-center gap-2.5 bg-white/[.04] border border-white/6 rounded-lg px-3 py-2 anim-fadeup">
                    <span className={`w-2 h-2 rounded-full ${e.status === "active" ? "bg-ok" : e.status === "repair" ? "bg-warn" : e.status === "standby" ? "bg-info" : "bg-danger"} ${e.status === "active" ? "anim-pulse-dot" : ""}`} />
                    <span className="text-[11.5px] text-paper font-semibold flex-1 truncate">{e.name}</span>
                    <span className="text-[10px] text-[#7e8b9e]">{statusFa[e.status]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10.5px] font-bold text-[#7e8b9e] mb-2.5 tracking-wider">رویدادهای اخیر</p>
              <div className="space-y-1.5">
                {feed.map((a) => (
                  <div key={a.id} className="flex items-start gap-2.5 px-3 py-2 border-e-2 border-accent/50 bg-white/[.03] rounded-s-lg">
                    <div className="min-w-0">
                      <p className="text-[11px] text-paper font-semibold truncate">{a.action}</p>
                      <p className="text-[9.5px] text-[#7e8b9e] mt-0.5">{a.user} • {a.record} • {relTime(a.at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <p className="relative z-10 px-10 pb-6 text-[10.5px] text-[#5d6b80]">{cfg.footer}</p>
      </div>

      {/* ── Form side ── */}
      <div className="flex flex-col items-center justify-center p-6 bg-paper relative">
        <div className="absolute inset-0 gridpaper opacity-60 lg:opacity-100" />
        <div className="relative w-full max-w-[400px] anim-fadeup">
          <div className="lg:hidden flex items-center gap-2.5 justify-center mb-7">
            <span className="text-accent"><I n="logo" s={34} /></span>
            <div>
              <p className="font-display text-[20px] text-ink leading-6">{cfg.title}</p>
              <p className="text-[10px] text-mute">{cfg.subtitle}</p>
            </div>
          </div>

          <div className="bg-card border border-line rounded-2xl shadow-xl shadow-ink/8 p-7">
            <div className="hidden lg:block mb-6">
              <h1 className="font-display text-[24px] text-ink">ورود به سامانه</h1>
              <p className="text-[11.5px] text-mute mt-1">برای دسترسی به اتاق فرمان نت، وارد شوید.</p>
            </div>

            <label className="block mb-4">
              <span className="block text-[11px] font-bold text-ink-soft mb-1.5">نام کاربری</span>
              <div className="relative">
                <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="user" s={16} /></span>
                <input value={username} onChange={(e) => { setUsername(e.target.value); setErr(null); }}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  className="w-full bg-paper border border-line rounded-lg ps-9 pe-3 py-2.5 text-[13px] focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                  placeholder="مثلاً manager" autoFocus />
              </div>
            </label>
            <label className="block mb-4">
              <span className="block text-[11px] font-bold text-ink-soft mb-1.5">رمز عبور</span>
              <div className="relative">
                <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="lock" s={16} /></span>
                <input type={show ? "text" : "password"} value={password}
                  onChange={(e) => { setPassword(e.target.value); setErr(null); }}
                  onKeyDown={(e) => e.key === "Enter" && submit()}
                  className="w-full bg-paper border border-line rounded-lg ps-9 pe-10 py-2.5 text-[13px] focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all"
                  placeholder="••••••" />
                <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 end-2.5 flex items-center text-mute hover:text-ink transition-colors" aria-label="نمایش رمز">
                  <I n={show ? "eyeoff" : "eye"} s={16} />
                </button>
              </div>
            </label>

            {err && (
              <div className="flex items-start gap-2 bg-danger/8 border border-danger/25 text-danger rounded-lg px-3 py-2.5 mb-4 anim-pop">
                <I n="alert" s={15} className="mt-0.5" />
                <p className="text-[11.5px] font-semibold leading-5">{err}{lockLeft > 0 && ` (${faNum(lockLeft)} ثانیه)`}</p>
              </div>
            )}

            <button onClick={submit} disabled={busy || lockLeft > 0}
              className="w-full rounded-lg py-2.5 text-[13px] font-bold text-white shadow-md transition-all active:scale-[.98] disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: cfg.accent }}>
              {busy ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <I n="out" s={16} className="rotate-180" />}
              {busy ? "در حال احراز هویت…" : "ورود"}
            </button>

            <button className="w-full mt-2 text-[11px] font-bold text-mute hover:text-accent transition-colors py-1.5">فراموشی رمز عبور؟</button>

            <div className="mt-5 pt-5 border-t border-line">
              <p className="text-[10px] font-bold text-mute mb-2.5 text-center">ورود سریع با حساب‌های دمو — رمز همه: <span className="font-mono text-accent" dir="ltr">123456</span></p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {DEMO.map((d) => (
                  <button key={d.u} onClick={() => quick(d.u)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10.5px] font-bold transition-all ${username === d.u ? "border-accent bg-accent/10 text-accent" : "border-line bg-paper text-ink-soft hover:border-ink/30"}`}>
                    <I n={d.icon} s={13} />{d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 mt-5 text-[10px] text-mute">
            <Badge tone="ok" dot>HTTPS</Badge>
            <span>{cfg.footer}</span>
          </div>
        </div>
      </div>
      <Toasts />
    </div>
  );
}

export { critTone };
