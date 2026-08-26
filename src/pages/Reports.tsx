import { useMemo, useState } from "react";
import { BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Empty, PageHead, Sel, Tabs, critTone, prioTone, inputCls } from "../lib/ui";
import { faNum, fmtDay, fmtDayShort, fmtMoney, pWeekday, todayJ } from "../lib/jalali";
import { useStore, eq, unit, usr, statusLabel } from "../state/store";
import type { AppState } from "../lib/types";

type Row = Record<string, string | number>;
interface Def {
  id: string; group: string; title: string; desc: string; icon: string;
  cols: { key: string; label: string; money?: boolean }[];
  rows: (s: AppState, r: [number, number], f: { unit: string; crit: string }) => Row[];
  dims: { key: string; label: string }[];
  metrics: { key: string; label: string }[];
  summary?: (rows: Row[]) => { l: string; v: string }[];
}

const wo = (s: AppState, r: [number, number], f: { unit: string; crit: string }) =>
  s.workOrders.filter((w) => {
    if (w.createdAt > r[1] || w.createdAt < r[0]) return false;
    const e = s.equipment.find((x) => x.id === w.equipmentId);
    if (f.unit && e?.unitId !== f.unit) return false;
    if (f.crit && e?.criticality !== f.crit) return false;
    return true;
  });

const DEFS: Def[] = [
  {
    id: "pm-compliance", group: "نگهداری", title: "انطباق PM", desc: "برنامه‌های پیشگیرانه، وضعیت سررسید و درصد انطباق", icon: "shield",
    cols: [{ key: "code", label: "کد PM" }, { key: "name", label: "شرح" }, { key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "cycle", label: "سیکل" }, { key: "next", label: "سررسید" }, { key: "state", label: "وضعیت" }],
    rows: (s) => s.pmDefs.map((p) => {
      const e = s.equipment.find((x) => x.id === p.equipmentId);
      return { code: p.code, name: p.name, eq: e?.name || "", unit: s.units.find((u) => u.id === e?.unitId)?.name || "", cycle: p.cycle, next: p.nextDue < 0 ? `${-p.nextDue} روز معوق` : p.nextDue === 0 ? "امروز" : `${p.nextDue} روز دیگر`, state: p.nextDue < 0 ? "معوق" : p.nextDue <= 1 ? "سررسید" : "در مهلت", est: p.estHours };
    }),
    dims: [{ key: "unit", label: "واحد" }, { key: "state", label: "وضعیت" }],
    metrics: [{ key: "est", label: "ساعت برآوردی" }],
    summary: (rows) => [
      { l: "انطباق", v: `${Math.round((rows.filter((r) => r.state !== "معوق").length / Math.max(1, rows.length)) * 100)}٪` },
      { l: "معوق", v: faNum(rows.filter((r) => r.state === "معوق").length) },
      { l: "سررسید امروز/فردا", v: faNum(rows.filter((r) => r.state === "سررسید").length) },
    ],
  },
  {
    id: "em", group: "تعمیرات", title: "تعمیرات اضطراری (EM)", desc: "فهرست کامل EMها با نوع خرابی، توقف و هزینه", icon: "bolt",
    cols: [{ key: "number", label: "شماره" }, { key: "title", label: "عنوان" }, { key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "fail", label: "نوع خرابی" }, { key: "prio", label: "اولویت" }, { key: "status", label: "وضعیت" }, { key: "down", label: "توقف (دقیقه)" }, { key: "cost", label: "هزینه (ریال)", money: true }],
    rows: (s, r, f) => wo(s, r, f).filter((w) => w.kind === "EM").map((w) => {
      const e = s.equipment.find((x) => x.id === w.equipmentId);
      return { number: w.number, title: w.title, eq: e?.name || "", unit: s.units.find((u) => u.id === e?.unitId)?.name || "", fail: w.failureType || "—", prio: w.priority, status: statusLabel(w.status), down: w.downtimeMin, cost: w.costParts + w.costLabor + w.costContractor, unitId: e?.unitId || "" };
    }),
    dims: [{ key: "unit", label: "واحد" }, { key: "fail", label: "نوع خرابی" }, { key: "status", label: "وضعیت" }],
    metrics: [{ key: "down", label: "توقف (دقیقه)" }, { key: "cost", label: "هزینه" }],
    summary: (rows) => [
      { l: "تعداد EM", v: faNum(rows.length) },
      { l: "مجموع توقف", v: `${faNum(Math.round(rows.reduce((a, r) => a + Number(r.down), 0) / 60))} ساعت` },
      { l: "بحرانی (P1)", v: faNum(rows.filter((r) => r.prio === 1).length) },
    ],
  },
  {
    id: "downtime", group: "تعمیرات", title: "توقفات", desc: "توقفات برنامه‌ریزی‌نشده به تفکیک تجهیز و علت", icon: "alert",
    cols: [{ key: "number", label: "شماره" }, { key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "fail", label: "علت" }, { key: "day", label: "تاریخ" }, { key: "down", label: "مدت (دقیقه)" }],
    rows: (s, r, f) => wo(s, r, f).filter((w) => w.kind === "EM" && w.downtimeMin > 0).map((w) => {
      const e = s.equipment.find((x) => x.id === w.equipmentId);
      return { number: w.number, eq: e?.name || "", unit: s.units.find((u) => u.id === e?.unitId)?.name || "", fail: w.failureType || "—", day: fmtDayShort(w.actualStart ?? w.createdAt), down: w.downtimeMin };
    }),
    dims: [{ key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "fail", label: "علت" }],
    metrics: [{ key: "down", label: "دقیقه توقف" }],
    summary: (rows) => [{ l: "کل توقف", v: `${faNum(Math.round(rows.reduce((a, r) => a + Number(r.down), 0) / 60))} ساعت` }, { l: "بیشترین توقف", v: String(rows.reduce<Row | null>((m, r) => (!m || Number(r.down) > Number(m.down) ? r : m), null)?.eq || "—") }],
  },
  {
    id: "mttr", group: "شاخص‌ها", title: "MTTR", desc: "میانگین زمان تعمیر به تفکیک تجهیز، واحد و تکنسین", icon: "clock",
    cols: [{ key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "n", label: "تعداد خرابی" }, { key: "down", label: "مجموع توقف (دقیقه)" }, { key: "mttr", label: "MTTR (ساعت)" }],
    rows: (s, r, f) => {
      const map = new Map<string, { n: number; down: number; unit: string }>();
      wo(s, r, f).filter((w) => w.kind === "EM" && w.downtimeMin > 0).forEach((w) => {
        const e = s.equipment.find((x) => x.id === w.equipmentId)!;
        const m = map.get(e.id) || { n: 0, down: 0, unit: s.units.find((u) => u.id === e.unitId)?.name || "" };
        m.n++; m.down += w.downtimeMin; map.set(e.id, m);
      });
      return [...map.entries()].map(([id, m]) => ({ eq: s.equipment.find((x) => x.id === id)!.name, unit: m.unit, n: m.n, down: m.down, mttr: +(m.down / m.n / 60).toFixed(1) }));
    },
    dims: [{ key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }],
    metrics: [{ key: "mttr", label: "MTTR (ساعت)" }, { key: "down", label: "مجموع توقف" }],
    summary: (rows) => [{ l: "MTTR کل", v: `${faNum(+(rows.reduce((a, r) => a + Number(r.down), 0) / Math.max(1, rows.reduce((a, r) => a + Number(r.n), 0)) / 60).toFixed(1))} ساعت` }],
  },
  {
    id: "mtbf", group: "شاخص‌ها", title: "MTBF", desc: "میانگین فاصله بین خرابی‌ها بر اساس کارکرد تجهیز", icon: "shield",
    cols: [{ key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }, { key: "meter", label: "کارکرد (ساعت)" }, { key: "n", label: "خرابی‌ها" }, { key: "mtbf", label: "MTBF (ساعت)" }],
    rows: (s, r, f) => {
      const fails = new Map<string, number>();
      wo(s, [-365, r[1]], f).filter((w) => w.kind === "EM").forEach((w) => fails.set(w.equipmentId, (fails.get(w.equipmentId) || 0) + 1));
      return s.equipment.filter((e) => e.meter > 0 && (!f.unit || e.unitId === f.unit) && (!f.crit || e.criticality === f.crit)).map((e) => {
        const n = fails.get(e.id) || 0;
        return { eq: e.name, unit: s.units.find((u) => u.id === e.unitId)?.name || "", meter: e.meter, n, mtbf: n ? Math.round(e.meter / n) : e.meter };
      });
    },
    dims: [{ key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }],
    metrics: [{ key: "mtbf", label: "MTBF" }, { key: "n", label: "تعداد خرابی" }],
  },
  {
    id: "availability", group: "شاخص‌ها", title: "دسترس‌پذیری", desc: "Availability به تفکیک واحد در بازه انتخابی", icon: "gauge",
    cols: [{ key: "unit", label: "واحد" }, { key: "eqs", label: "تجهیزات" }, { key: "down", label: "توقف (دقیقه)" }, { key: "avail", label: "دسترس‌پذیری ٪" }],
    rows: (s, r, f) => {
      const span = Math.max(1, r[1] - r[0] + 1);
      return s.units.map((u) => {
        const eqs = s.equipment.filter((e) => e.unitId === u.id);
        if (eqs.length === 0) return null;
        if (f.unit && u.id !== f.unit) return null;
        const down = wo(s, r, { unit: u.id, crit: "" }).filter((w) => w.kind === "EM").reduce((a, w) => a + w.downtimeMin, 0);
        return { unit: u.name, eqs: eqs.length, down, avail: +(100 - (down / (eqs.length * span * 24 * 60)) * 100).toFixed(2) };
      }).filter(Boolean) as Row[];
    },
    dims: [{ key: "unit", label: "واحد" }],
    metrics: [{ key: "avail", label: "دسترس‌پذیری ٪" }, { key: "down", label: "توقف" }],
  },
  {
    id: "cost", group: "هزینه", title: "هزینه تعمیرات", desc: "هزینه قطعات، نفرساعت و پیمانکار به تفکیک دستورکار", icon: "chart",
    cols: [{ key: "number", label: "شماره" }, { key: "kind", label: "نوع" }, { key: "eq", label: "تجهیز" }, { key: "parts", label: "قطعات", money: true }, { key: "labor", label: "نفرساعت", money: true }, { key: "cont", label: "پیمانکار", money: true }, { key: "total", label: "جمع", money: true }],
    rows: (s, r, f) => wo(s, r, f).filter((w) => w.costParts + w.costLabor + w.costContractor > 0).map((w) => {
      const e = s.equipment.find((x) => x.id === w.equipmentId);
      return { number: w.number, kind: w.kind, eq: e?.name || "", unit: s.units.find((u) => u.id === e?.unitId)?.name || "", parts: w.costParts, labor: w.costLabor, cont: w.costContractor, total: w.costParts + w.costLabor + w.costContractor };
    }),
    dims: [{ key: "kind", label: "PM / EM" }, { key: "eq", label: "تجهیز" }, { key: "unit", label: "واحد" }],
    metrics: [{ key: "total", label: "جمع هزینه" }, { key: "parts", label: "قطعات" }, { key: "labor", label: "نفرساعت" }],
    summary: (rows) => [{ l: "جمع کل", v: `${fmtMoney(rows.reduce((a, r) => a + Number(r.total), 0) / 1000000)} م.ریال` }, { l: "قطعات", v: `${fmtMoney(rows.reduce((a, r) => a + Number(r.parts), 0) / 1000000)} م.ریال` }, { l: "پیمانکار", v: `${fmtMoney(rows.reduce((a, r) => a + Number(r.cont), 0) / 1000000)} م.ریال` }],
  },
  {
    id: "manhour", group: "هزینه", title: "نفرساعت", desc: "کارکرد ثبت‌شده به تفکیک تکنسین", icon: "user",
    cols: [{ key: "tech", label: "تکنسین" }, { key: "unit", label: "واحد" }, { key: "n", label: "دستورکار" }, { key: "mh", label: "نفرساعت" }],
    rows: (s, r, f) => s.users.filter((u) => u.role === "technician").map((t) => {
      const ws = wo(s, r, f).filter((w) => w.technicianId === t.id && w.manHours > 0);
      return { tech: t.name, unit: s.units.find((u) => u.id === t.unitId)?.name || "", n: ws.length, mh: +ws.reduce((a, w) => a + w.manHours, 0).toFixed(1) };
    }),
    dims: [{ key: "tech", label: "تکنسین" }, { key: "unit", label: "واحد" }],
    metrics: [{ key: "mh", label: "نفرساعت" }, { key: "n", label: "دستورکار" }],
  },
  {
    id: "parts", group: "انبار", title: "مصرف قطعات", desc: "قطعات حواله‌شده در دستورکارهای بازه", icon: "box",
    cols: [{ key: "code", label: "کد" }, { key: "name", label: "قطعه" }, { key: "group", label: "گروه" }, { key: "qty", label: "مصرف" }, { key: "cost", label: "ارزش (ریال)", money: true }],
    rows: (s, r, f) => {
      const map = new Map<string, number>();
      wo(s, r, f).forEach((w) => w.parts.filter((p) => p.issued).forEach((p) => map.set(p.partId, (map.get(p.partId) || 0) + p.qty)));
      return [...map.entries()].map(([pid, q]) => {
        const p = s.parts.find((x) => x.id === pid)!;
        return { code: p.code, name: p.name, group: p.group, qty: q, cost: p.price * q };
      });
    },
    dims: [{ key: "group", label: "گروه قطعه" }, { key: "name", label: "قطعه" }],
    metrics: [{ key: "cost", label: "ارزش ریالی" }, { key: "qty", label: "تعداد" }],
  },
  {
    id: "daily", group: "عملیات", title: "کنترل روزانه", desc: "سوابق بازرسی روزانه و موارد NOK", icon: "clip",
    cols: [{ key: "eq", label: "تجهیز" }, { key: "day", label: "تاریخ" }, { key: "op", label: "اپراتور" }, { key: "ok", label: "سالم" }, { key: "nok", label: "NOK" }, { key: "state", label: "وضعیت" }],
    rows: (s, r) => s.daily.filter((d) => d.day >= r[0] && d.day <= r[1]).map((d) => ({
      eq: s.equipment.find((e) => e.id === d.equipmentId)?.name || "", day: fmtDay(d.day), op: d.operator,
      ok: d.values.filter((v) => v.result === "ok").length, nok: d.values.filter((v) => v.result === "nok").length,
      state: d.status === "draft" ? "پیش‌نویس" : d.emId ? "EM خودکار" : "ثبت شده",
    })),
    dims: [{ key: "eq", label: "تجهیز" }, { key: "state", label: "وضعیت" }],
    metrics: [{ key: "nok", label: "موارد NOK" }, { key: "ok", label: "موارد سالم" }],
  },
  {
    id: "sla", group: "شاخص‌ها", title: "SLA و تعهدات", desc: "پیشرفت زمان پاسخ‌گویی در برابر SLA هر اولویت", icon: "clock",
    cols: [{ key: "number", label: "شماره" }, { key: "title", label: "عنوان" }, { key: "prio", label: "اولویت" }, { key: "sla", label: "SLA (ساعت)" }, { key: "age", label: "گذشته (ساعت)" }, { key: "progress", label: "مصرف ٪" }, { key: "breach", label: "نقض" }],
    rows: (s, r, f) => wo(s, r, f).filter((w) => !["closed", "cancelled", "notdone"].includes(w.status)).map((w) => {
      const age = Math.max(0, -w.createdAt * 24);
      const progress = Math.round((age / w.slaHours) * 100);
      return { number: w.number, title: w.title, prio: w.priority, sla: w.slaHours, age: Math.round(age), progress, breach: progress >= 100 ? "بله" : "خیر", unit: s.units.find((u) => u.id === w.unitId)?.name || "" };
    }),
    dims: [{ key: "breach", label: "نقض" }, { key: "unit", label: "واحد" }],
    metrics: [{ key: "progress", label: "مصرف SLA ٪" }],
    summary: (rows) => [{ l: "در معرض نقض", v: faNum(rows.filter((r) => Number(r.progress) >= 80).length) }, { l: "نقض شده", v: faNum(rows.filter((r) => r.breach === "بله").length) }],
  },
  {
    id: "backlog", group: "شاخص‌ها", title: "Backlog", desc: "پرونده‌های باز و عمر آن‌ها", icon: "layers",
    cols: [{ key: "number", label: "شماره" }, { key: "title", label: "عنوان" }, { key: "eq", label: "تجهیز" }, { key: "kind", label: "نوع" }, { key: "age", label: "عمر (روز)" }, { key: "status", label: "وضعیت" }],
    rows: (s, r, f) => wo(s, [-999, r[1]], f).filter((w) => !["closed", "cancelled", "notdone"].includes(w.status)).map((w) => {
      const e = s.equipment.find((x) => x.id === w.equipmentId);
      return { number: w.number, title: w.title, eq: e?.name || "", kind: w.kind, age: Math.max(0, -w.createdAt), status: statusLabel(w.status), unit: s.units.find((u) => u.id === e?.unitId)?.name || "" };
    }),
    dims: [{ key: "kind", label: "PM / EM" }, { key: "status", label: "وضعیت" }, { key: "unit", label: "واحد" }],
    metrics: [{ key: "age", label: "میانگین عمر" }],
    summary: (rows) => [{ l: "باز", v: faNum(rows.length) }, { l: "بیش از ۳۰ روز", v: faNum(rows.filter((r) => Number(r.age) > 30).length) }],
  },
];

const PRESETS: { l: string; r: [number, number] }[] = [
  { l: "امروز", r: [0, 0] },
  { l: "دیروز", r: [-1, -1] },
  { l: "هفته جاری", r: [-pWeekday(0), 0] },
  { l: "ماه جاری", r: [-(todayJ().jd - 1), 0] },
  { l: "۳ ماه اخیر", r: [-90, 0] },
  { l: "۶ ماه اخیر", r: [-180, 0] },
  { l: "سال جاری", r: [-(todayJ().jm - 1) * 30 - todayJ().jd, 0] },
  { l: "یک سال", r: [-365, 0] },
];

const COLORS = ["#e8590c", "#0b7285", "#2b8a3e", "#e67700", "#1971c2", "#5f3dc4", "#c2255c", "#868e96"];

export function ReportsCatalog() {
  const { go } = useStore();
  const groups = [...new Set(DEFS.map((d) => d.group))];
  return (
    <div>
      <PageHead title="مرکز گزارش‌ها" sub="هر گزارش مستقل است — دو نمای LIST و CHART روی یک Dataset مشترک، با فیلتر، Drill-Down و خروجی" />
      {groups.map((g) => (
        <div key={g} className="mb-6 anim-fadeup">
          <p className="text-[11px] font-bold text-mute mb-2.5 tracking-wide">{g}</p>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {DEFS.filter((d) => d.group === g).map((d) => (
              <button key={d.id} onClick={() => go("report-detail", d.id)}
                className="text-start bg-card border border-line rounded-xl p-4 hover:border-accent hover:shadow-lg hover:shadow-accent/8 hover:-translate-y-0.5 transition-all duration-200 group">
                <span className="w-10 h-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center group-hover:scale-105 transition-transform"><I n={d.icon} s={19} /></span>
                <p className="font-display text-[15.5px] mt-2.5 group-hover:text-accent transition-colors">{d.title}</p>
                <p className="text-[10.5px] text-mute mt-1 leading-5">{d.desc}</p>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-accent mt-2">LIST + CHART ←</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReportDetail({ id }: { id: string }) {
  const { s, go, toast } = useStore();
  const def = DEFS.find((d) => d.id === id)!;
  const [preset, setPreset] = useState(5);
  const [custom, setCustom] = useState<[string, string]>(["", ""]);
  const [fUnit, setFUnit] = useState("");
  const [fCrit, setFCrit] = useState("");
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("list");
  const [sortKey, setSortKey] = useState("");
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [chart, setChart] = useState<{ kind: string; dim: string; metric: string }>(() => {
    try { const sv = JSON.parse(localStorage.getItem(`nipco-chart-${id}`) || "null"); if (sv) return sv; } catch { /* noop */ }
    return { kind: "bar", dim: def.dims[0].key, metric: def.metrics[0].key };
  });
  const [drill, setDrill] = useState<{ dim: string; value: string } | null>(null);

  const range: [number, number] = custom[0] !== "" ? [-Math.abs(+custom[0]), custom[1] === "" ? 0 : -Math.abs(+custom[1])] : PRESETS[preset].r;

  const baseRows = useMemo(() => def.rows(s, range, { unit: fUnit, crit: fCrit }), [def, s, range, fUnit, fCrit]);
  const rows = useMemo(() => {
    let r = baseRows;
    if (drill) r = r.filter((x) => String(x[drill.dim]) === drill.value);
    if (q) r = r.filter((x) => Object.values(x).some((v) => String(v).toLowerCase().includes(q.toLowerCase())));
    if (sortKey) r = [...r].sort((a, b) => {
      const av = a[sortKey], bv = b[sortKey];
      return (typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), "fa")) * sortDir;
    });
    return r;
  }, [baseRows, drill, q, sortKey, sortDir]);

  const agg = useMemo(() => {
    const m = new Map<string, number>();
    baseRows.forEach((r) => { const k = String(r[chart.dim] ?? "—"); m.set(k, (m.get(k) || 0) + Number(r[chart.metric] || 0)); });
    return [...m.entries()].map(([name, value]) => ({ name, value: +value.toFixed(1) })).sort((a, b) => b.value - a.value).slice(0, 10);
  }, [baseRows, chart]);

  const saveChart = () => {
    localStorage.setItem(`nipco-chart-${id}`, JSON.stringify(chart));
    toast("تنظیمات نمودار برای این گزارش ذخیره شد و دفعه بعد بازیابی می‌شود.", "ok");
  };

  const exportCSV = () => {
    const head = def.cols.map((c) => c.label).join(",");
    const body = rows.map((r) => def.cols.map((c) => `"${r[c.key]}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + head + "\n" + body], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${def.id}-report.csv`;
    a.click();
    toast("خروجی Excel/CSV با کدینگ UTF-8 دانلود شد.", "ok");
  };

  const sort = (k: string) => { if (sortKey === k) setSortDir((d) => (d === 1 ? -1 : 1)); else { setSortKey(k); setSortDir(-1); } };

  const tooltipStyle = { fontFamily: "Vazirmatn", fontSize: 11, direction: "rtl" as const, borderRadius: 10, borderColor: "var(--color-line)" };
  const metricLabel = def.metrics.find((m) => m.key === chart.metric)?.label || "";

  return (
    <div>
      <button onClick={() => go("reports")} className="flex items-center gap-1.5 text-[11.5px] font-bold text-mute hover:text-accent transition-colors mb-3 anim-fadeup print:hidden"><I n="arrow" s={14} />همه گزارش‌ها</button>
      <PageHead title={def.title} sub={def.desc}>
        <span className="print:hidden flex gap-2">
          <Btn onClick={exportCSV}><I n="dl" s={14} />Excel / CSV</Btn>
          <Btn onClick={() => window.print()}><I n="print" s={14} />چاپ / PDF</Btn>
        </span>
      </PageHead>

      {/* range + filters */}
      <Card className="mb-4 anim-fadeup print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10.5px] font-bold text-mute me-1">بازه زمانی:</span>
          {PRESETS.map((p, i) => (
            <button key={p.l} onClick={() => { setPreset(i); setCustom(["", ""]); }}
              className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold border transition-all ${preset === i && custom[0] === "" ? "bg-ink text-paper border-ink" : "bg-card border-line text-ink-soft hover:border-ink/30"}`}>{p.l}</button>
          ))}
          <div className="flex items-center gap-1.5 text-[10.5px] text-mute">
            <span>دلخواه: از</span>
            <input value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} type="number" placeholder="90" className={`${inputCls} !w-[64px] !py-1 !text-[11px] font-mono text-center`} dir="ltr" />
            <span>تا</span>
            <input value={custom[1]} onChange={(e) => setCustom([custom[0], e.target.value])} type="number" placeholder="0" className={`${inputCls} !w-[64px] !py-1 !text-[11px] font-mono text-center`} dir="ltr" />
            <span>روز قبل</span>
          </div>
          <div className="flex-1" />
          <div className="w-[120px]"><Sel value={fUnit} onChange={setFUnit} placeholder="همه واحدها" options={s.units.map((u) => ({ v: u.id, l: u.name }))} /></div>
          <div className="w-[110px]"><Sel value={fCrit} onChange={setFCrit} placeholder="بحرانیت" options={["A", "B", "C", "D"].map((c) => ({ v: c, l: `کلاس ${c}` }))} /></div>
        </div>
        <p className="text-[10px] text-mute mt-2">بازه فعال: {fmtDay(range[0])} تا {fmtDay(range[1])} • {faNum(baseRows.length)} رکورد</p>
      </Card>

      {def.summary && (
        <div className="grid grid-cols-3 gap-3 mb-4 anim-fadeup">
          {def.summary(baseRows).map((x) => (
            <Card key={x.l} className="text-center py-3.5">
              <p className="font-display text-[22px] text-accent">{x.v}</p>
              <p className="text-[10px] font-bold text-mute mt-0.5">{x.l}</p>
            </Card>
          ))}
        </div>
      )}

      <Tabs active={tab} onChange={setTab} tabs={[{ id: "list", label: `LIST — فهرست (${faNum(rows.length)})` }, { id: "chart", label: "CHART — نمودار" }]} />

      {tab === "list" && (
        <Card pad={false} className="mt-4 anim-fadeup">
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-line print:hidden">
            <div className="relative flex-1 min-w-[180px]">
              <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="search" s={14} /></span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو در نتایج…" className={`${inputCls} ps-8`} />
            </div>
            {drill && (
              <button onClick={() => setDrill(null)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent/10 border border-accent/30 text-accent text-[10.5px] font-bold">
                Drill-Down: {drill.value}<I n="x" s={12} />
              </button>
            )}
          </div>
          {rows.length === 0 ? <Empty title="رکوردی در این بازه و فیلترها نیست" desc="بازه زمانی را وسیع‌تر کنید یا فیلترها را بردارید." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-[11.5px]">
                <thead>
                  <tr className="text-[10px] text-mute bg-ink/[.03]">
                    {def.cols.map((c) => (
                      <th key={c.key} onClick={() => sort(c.key)} className="text-start font-bold px-3 py-2.5 cursor-pointer hover:text-ink whitespace-nowrap">
                        {c.label}{sortKey === c.key && <span className="text-accent"> {sortDir === -1 ? "↓" : "↑"}</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-t border-line/70 hover:bg-accent/[.03] transition-colors">
                      {def.cols.map((c) => (
                        <td key={c.key} className={`px-3 py-2.5 whitespace-nowrap ${c.key === "number" || c.key === "code" ? "font-mono text-[10.5px] text-teal" : c.money ? "font-mono text-[10.5px]" : ""}`} dir={c.key === "number" || c.key === "code" || c.money ? "ltr" : undefined}>
                          {c.money ? fmtMoney(Number(r[c.key])) : typeof r[c.key] === "number" ? faNum(r[c.key] as number) : String(r[c.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === "chart" && (
        <Card className="mt-4 anim-fadeup print:hidden">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-[10.5px] font-bold text-mute">نوع نمودار:</span>
            {[{ k: "bar", l: "ستونی", i: "chart" }, { k: "line", l: "خطی", i: "gauge" }, { k: "area", l: "سطحی", i: "chart" }, { k: "pie", l: "دایره‌ای", i: "gauge" }].map((t) => (
              <button key={t.k} onClick={() => setChart({ ...chart, kind: t.k })}
                className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold border transition-all ${chart.kind === t.k ? "bg-accent text-white border-accent" : "bg-card border-line text-ink-soft hover:border-ink/30"}`}>{t.l}</button>
            ))}
            <div className="flex-1" />
            <div className="w-[130px]"><Sel value={chart.dim} onChange={(v) => setChart({ ...chart, dim: v })} options={def.dims.map((d) => ({ v: d.key, l: `بر اساس: ${d.label}` }))} /></div>
            <div className="w-[130px]"><Sel value={chart.metric} onChange={(v) => setChart({ ...chart, metric: v })} options={def.metrics.map((m) => ({ v: m.key, l: `سنجه: ${m.label}` }))} /></div>
            <Btn sm onClick={saveChart}><I n="star" s={12} />ذخیره نمودار</Btn>
          </div>

          {agg.length === 0 ? <Empty title="داده‌ای برای ترسیم نیست" /> : (
            <div dir="ltr" className="h-[330px]">
              <ResponsiveContainer>
                {chart.kind === "pie" ? (
                  <PieChart>
                    <Pie data={agg} dataKey="value" nameKey="name" innerRadius={60} outerRadius={110} paddingAngle={2} strokeWidth={0}
                      onClick={(d: { name?: string }) => { if (d?.name) { setDrill({ dim: chart.dim, value: String(d.name) }); setTab("list"); } }}>
                      {agg.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} className="cursor-pointer" />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => faNum(v)} />
                    <LegendF names={agg.map((a) => a.name)} />
                  </PieChart>
                ) : chart.kind === "line" ? (
                  <LineChart data={agg}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#8a94a3", fontFamily: "Vazirmatn" }} axisLine={false} tickLine={false} interval={0} angle={-18} height={52} />
                    <YAxis tick={{ fontSize: 10, fill: "#8a94a3" }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [faNum(v), metricLabel]} />
                    <Line dataKey="value" stroke="#e8590c" strokeWidth={2.5} dot={{ r: 4, fill: "#e8590c", cursor: "pointer" }}
                      activeDot={{ r: 6, cursor: "pointer" }} onClick={(d) => { const name = (d as { payload?: { name?: string } })?.payload?.name; if (name) { setDrill({ dim: chart.dim, value: name }); setTab("list"); } }} />
                  </LineChart>
                ) : chart.kind === "area" ? (
                  <AreaChart data={agg}>
                    <defs>
                      <linearGradient id="gA" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0b7285" stopOpacity={0.35} /><stop offset="100%" stopColor="#0b7285" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#8a94a3", fontFamily: "Vazirmatn" }} axisLine={false} tickLine={false} interval={0} angle={-18} height={52} />
                    <YAxis tick={{ fontSize: 10, fill: "#8a94a3" }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [faNum(v), metricLabel]} />
                    <Area dataKey="value" stroke="#0b7285" strokeWidth={2.5} fill="url(#gA)" onClick={(d) => { const name = (d as { payload?: { name?: string } })?.payload?.name; if (name) { setDrill({ dim: chart.dim, value: name }); setTab("list"); } }} />
                  </AreaChart>
                ) : (
                  <BarChart data={agg}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#8a94a3", fontFamily: "Vazirmatn" }} axisLine={false} tickLine={false} interval={0} angle={-18} height={52} />
                    <YAxis tick={{ fontSize: 10, fill: "#8a94a3" }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [faNum(v), metricLabel]} cursor={{ fill: "rgba(20,26,38,.05)" }} />
                    <Bar dataKey="value" radius={[5, 5, 0, 0]} maxBarSize={44}
                      onClick={(d) => { const name = (d as { payload?: { name?: string } })?.payload?.name; if (name) { setDrill({ dim: chart.dim, value: name }); setTab("list"); } }}
                      cursor="pointer">
                      {agg.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
          <p className="text-[10px] text-mute mt-3 flex items-center gap-1.5"><I n="filter" s={12} />روی هر ستون یا برش نمودار کلیک کنید تا Drill-Down به LIST فیلترشده انجام شود — فیلترها و بازه زمانی حفظ می‌شوند.</p>
        </Card>
      )}
    </div>
  );
}

const LegendF = ({ names }: { names: string[] }) => (
  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, fontFamily: "Vazirmatn", fontSize: 10 }}>
    {names.map((n, i) => (
      <span key={n} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
        <span style={{ width: 9, height: 9, borderRadius: 3, background: COLORS[i % COLORS.length], display: "inline-block" }} />{n}
      </span>
    ))}
  </div>
);
