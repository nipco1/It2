import { useEffect, useRef, useState, type ReactNode } from "react";
import { I } from "./icons";
import { faNum } from "./jalali";
import { useStore } from "../state/store";

/* ── Buttons ── */
export function Btn({ children, onClick, kind = "ghost", sm, className = "", disabled, title }: {
  children: ReactNode; onClick?: () => void; kind?: "primary" | "ghost" | "soft" | "danger" | "dark";
  sm?: boolean; className?: string; disabled?: boolean; title?: string;
}) {
  const base = `inline-flex items-center justify-center gap-1.5 font-semibold transition-all duration-150 active:scale-[.97] disabled:opacity-40 disabled:pointer-events-none select-none`;
  const size = sm ? "text-[11.5px] px-2.5 py-1.5 rounded-md" : "text-[12.5px] px-3.5 py-2 rounded-lg";
  const kinds = {
    primary: "bg-accent text-white hover:bg-accent-deep shadow-sm shadow-accent/30",
    dark: "bg-ink text-paper hover:opacity-90",
    ghost: "border border-line bg-card text-ink hover:border-ink/30 hover:shadow-sm",
    soft: "bg-ink/6 text-ink hover:bg-ink/10",
    danger: "bg-danger/10 text-danger border border-danger/25 hover:bg-danger/15",
  }[kind];
  return (
    <button title={title} disabled={disabled} onClick={onClick} className={`${base} ${size} ${kinds} ${className}`}>
      {children}
    </button>
  );
}

/* ── Badges ── */
export type Tone = "ok" | "warn" | "danger" | "info" | "neutral" | "accent" | "teal";
export function Badge({ tone = "neutral", children, dot }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  const map: Record<Tone, string> = {
    ok: "bg-ok/10 text-ok border-ok/25",
    warn: "bg-warn/10 text-warn border-warn/30",
    danger: "bg-danger/10 text-danger border-danger/25",
    info: "bg-info/10 text-info border-info/25",
    neutral: "bg-ink/6 text-ink-soft border-ink/12",
    accent: "bg-accent/10 text-accent border-accent/25",
    teal: "bg-teal/10 text-teal border-teal/25",
  };
  const dotMap: Record<Tone, string> = { ok: "bg-ok", warn: "bg-warn", danger: "bg-danger", info: "bg-info", neutral: "bg-ink-soft", accent: "bg-accent", teal: "bg-teal" };
  return (
    <span className={`inline-flex items-center gap-1.5 border rounded-md px-2 py-[3px] text-[10.5px] font-bold leading-none whitespace-nowrap ${map[tone]}`}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotMap[tone]}`} />}
      {children}
    </span>
  );
}

export const critTone = (c: string): Tone => (c === "A" ? "danger" : c === "B" ? "warn" : c === "C" ? "info" : "neutral");
export const prioTone = (p: number): Tone => (p === 1 ? "danger" : p === 2 ? "warn" : p === 3 ? "info" : "neutral");

/* ── Cards ── */
export function Card({ children, className = "", onClick, pad = true }: { children: ReactNode; className?: string; onClick?: () => void; pad?: boolean }) {
  return (
    <div onClick={onClick}
      className={`bg-card border border-line rounded-xl ${pad ? "p-4" : ""} ${onClick ? "cursor-pointer transition-all duration-200 hover:shadow-lg hover:shadow-ink/6 hover:-translate-y-0.5 hover:border-ink/20" : ""} ${className}`}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub, action }: { children: ReactNode; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 mb-3">
      <div>
        <h2 className="font-display text-[19px] leading-6 text-ink">{children}</h2>
        {sub && <p className="text-[11px] text-mute mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* ── Count-up number ── */
export function CountUp({ to, suffix = "", duration = 700 }: { to: number; suffix?: string; duration?: number }) {
  const [v, setV] = useState(0);
  const ref = useRef<number | null>(null);
  useEffect(() => {
    const start = performance.now();
    const from = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(from + (to - from) * eased);
      if (p < 1) ref.current = requestAnimationFrame(step);
    };
    ref.current = requestAnimationFrame(step);
    return () => { if (ref.current) cancelAnimationFrame(ref.current); };
  }, [to, duration]);
  const rounded = Math.abs(to) >= 100 ? Math.round(v) : Math.round(v * 10) / 10;
  return <span className="tabular-nums">{faNum(rounded)}{suffix}</span>;
}

/* ── Sparkline ── */
export function Spark({ data, color = "#e8590c", h = 34, w = 110 }: { data: number[]; color?: string; h?: number; w?: number }) {
  const max = Math.max(...data, 1), min = Math.min(...data, 0);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - min) / (max - min || 1)) * (h - 6)}`).join(" ");
  return (
    <div dir="ltr">
      <svg width={w} height={h} className="overflow-visible">
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={w} cy={h - 3 - ((data[data.length - 1] - min) / (max - min || 1)) * (h - 6)} r="2.6" fill={color} />
      </svg>
    </div>
  );
}

/* ── Progress bar ── */
export function Bar({ v, max, tone = "accent", label }: { v: number; max: number; tone?: Tone; label?: string }) {
  const pct = Math.min(100, (v / (max || 1)) * 100);
  const c = { ok: "bg-ok", warn: "bg-warn", danger: "bg-danger", info: "bg-info", neutral: "bg-ink-soft", accent: "bg-accent", teal: "bg-teal" }[tone];
  return (
    <div>
      {label && <div className="flex justify-between text-[10.5px] text-mute mb-1"><span>{label}</span><span className="font-bold text-ink">{faNum(Math.round(pct))}٪</span></div>}
      <div className="h-1.5 rounded-full bg-ink/8 overflow-hidden">
        <div className={`h-full rounded-full ${c} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ── Modal & Drawer ── */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-ink/55 backdrop-blur-[2px] anim-fade" onClick={onClose} />
      <div className={`relative bg-card border border-line rounded-2xl shadow-2xl shadow-black/30 w-full ${wide ? "max-w-2xl" : "max-w-md"} anim-pop max-h-[88vh] overflow-auto`}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line sticky top-0 bg-card rounded-t-2xl z-10">
          <h3 className="font-display text-[16px] text-ink">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-ink/8 text-mute hover:text-ink transition-colors"><I n="x" s={16} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink/50 anim-fade" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-full max-w-[560px] bg-paper border-e border-line shadow-2xl anim-slide overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-3 bg-paper/95 backdrop-blur border-b border-line">
          <div className="font-display text-[16px] text-ink">{title}</div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-ink/8 text-mute hover:text-ink transition-colors"><I n="x" s={16} /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ── Tabs ── */
export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: ReactNode }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="flex items-center gap-1 border-b border-line overflow-x-auto">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => onChange(t.id)}
          className={`relative px-3.5 py-2.5 text-[12.5px] font-bold whitespace-nowrap transition-colors ${active === t.id ? "text-accent" : "text-mute hover:text-ink"}`}>
          {t.label}
          {active === t.id && <span className="absolute inset-x-2 -bottom-px h-[2.5px] rounded-full bg-accent" />}
        </button>
      ))}
    </div>
  );
}

/* ── Form primitives ── */
export function Field({ label, children, req, hint }: { label: string; children: ReactNode; req?: boolean; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-[11px] font-bold text-ink-soft mb-1.5">{label} {req && <span className="text-danger">*</span>}</span>
      {children}
      {hint && <span className="block text-[10px] text-mute mt-1">{hint}</span>}
    </label>
  );
}

export const inputCls = "w-full bg-card border border-line rounded-lg px-3 py-2 text-[12.5px] text-ink placeholder:text-mute/70 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 transition-all";

export function Sel({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: { v: string; l: string }[]; placeholder?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex items-center gap-2 group" type="button">
      <span className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${on ? "bg-ok" : "bg-ink/20"}`}>
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200 ${on ? "right-0.5" : "right-[18px]"}`} />
      </span>
      {label && <span className="text-[11.5px] font-semibold text-ink-soft group-hover:text-ink">{label}</span>}
    </button>
  );
}

/* ── Empty state ── */
export function Empty({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center anim-fadeup">
      <div className="w-14 h-14 rounded-2xl bg-ink/5 border border-line flex items-center justify-center text-mute mb-3"><I n="layers" s={26} /></div>
      <p className="font-bold text-[13.5px] text-ink">{title}</p>
      {desc && <p className="text-[11.5px] text-mute mt-1 max-w-xs leading-5">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ── Toasts ── */
export function Toasts() {
  const { toasts } = useStore();
  const icons = { ok: "check", warn: "alert", err: "alert", info: "bell" } as const;
  const colors = { ok: "border-ok/40 text-ok", warn: "border-warn/40 text-warn", err: "border-danger/40 text-danger", info: "border-info/40 text-info" } as const;
  return (
    <div className="fixed bottom-4 start-4 z-[70] flex flex-col gap-2 max-w-[340px]" dir="rtl">
      {toasts.map((t) => (
        <div key={t.id} className={`anim-toast bg-ink text-paper border-s-[3px] ${colors[t.kind]} rounded-lg shadow-xl shadow-black/25 px-3.5 py-3 flex items-start gap-2.5`}>
          <span className="mt-0.5"><I n={icons[t.kind]} s={15} /></span>
          <p className="text-[12px] leading-5 font-medium">{t.msg}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Page header ── */
export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5 anim-fadeup">
      <div>
        <h1 className="font-display text-[26px] leading-8 text-ink">{title}</h1>
        {sub && <p className="text-[12px] text-mute mt-1">{sub}</p>}
      </div>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  );
}
