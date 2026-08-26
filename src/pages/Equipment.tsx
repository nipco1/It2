import { useMemo, useState } from "react";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Empty, Field, Modal, PageHead, Sel, Tabs, critTone, inputCls, Bar as PBar } from "../lib/ui";
import { faNum, fmtDay, fmtDayShort, relTime } from "../lib/jalali";
import { useStore, eq, unit, usr, statusLabel, isOpenWO } from "../state/store";
import type { Equipment } from "../lib/types";

/* deterministic pseudo-QR for labels */
export function FakeQR({ seed, size = 132 }: { seed: string; size?: number }) {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
    const n = 21, grid: boolean[] = [];
    for (let i = 0; i < n * n; i++) grid.push(rnd() > 0.52);
    return { n, grid };
  }, [seed]);
  const { n, grid } = cells;
  const c = size / n;
  const finder = (x: number, y: number) => (
    <g key={`${x}${y}`}>
      <rect x={x * c} y={y * c} width={7 * c} height={7 * c} fill="#141a26" />
      <rect x={(x + 1) * c} y={(y + 1) * c} width={5 * c} height={5 * c} fill="#fff" />
      <rect x={(x + 2) * c} y={(y + 2) * c} width={3 * c} height={3 * c} fill="#141a26" />
    </g>
  );
  return (
    <svg width={size} height={size} className="bg-white rounded-lg border border-line">
      {grid.map((v, i) => {
        const x = i % n, y = Math.floor(i / n);
        const inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        return v && !inFinder ? <rect key={i} x={x * c + 0.5} y={y * c + 0.5} width={c - 1} height={c - 1} fill="#141a26" /> : null;
      })}
      {finder(0, 0)}{finder(14, 0)}{finder(0, 14)}
    </svg>
  );
}

const statusMeta: Record<string, { l: string; tone: "ok" | "warn" | "info" | "danger" }> = {
  active: { l: "در سرویس", tone: "ok" }, standby: { l: "رزرو", tone: "info" },
  repair: { l: "تحت تعمیر", tone: "warn" }, stopped: { l: "متوقف", tone: "danger" },
};

export function EquipmentList() {
  const { s, go } = useStore();
  const [q, setQ] = useState("");
  const [fUnit, setFUnit] = useState("");
  const [fCrit, setFCrit] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fGroup, setFGroup] = useState("");

  const groups = useMemo(() => [...new Set(s.equipment.map((e) => e.group))], [s]);
  const list = useMemo(() => s.equipment.filter((e) => {
    const t = `${e.name} ${e.code} ${e.tag} ${e.serial}`.toLowerCase();
    if (q && !t.includes(q.toLowerCase())) return false;
    if (fUnit && e.unitId !== fUnit) return false;
    if (fCrit && e.criticality !== fCrit) return false;
    if (fStatus && e.status !== fStatus) return false;
    if (fGroup && e.group !== fGroup) return false;
    return true;
  }), [s, q, fUnit, fCrit, fStatus, fGroup]);

  const stats = [
    { l: "کل تجهیزات", v: s.equipment.length, i: "layers", c: "text-ink" },
    { l: "در سرویس", v: s.equipment.filter((e) => e.status === "active").length, i: "check", c: "text-ok" },
    { l: "تحت تعمیر", v: s.equipment.filter((e) => e.status === "repair").length, i: "wrench", c: "text-warn" },
    { l: "بحرانی (A)", v: s.equipment.filter((e) => e.criticality === "A").length, i: "alert", c: "text-danger" },
    { l: "کلیدی", v: s.equipment.filter((e) => e.key).length, i: "star", c: "text-accent" },
  ];

  return (
    <div>
      <PageHead title="ثبت تجهیزات" sub={`${faNum(s.equipment.length)} قلم دارایی فنی در ${faNum(s.units.filter((u) => u.active).length)} واحد فعال`}>
        <Badge tone="teal" dot>شناسنامه دارایی‌ها</Badge>
      </PageHead>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        {stats.map((k) => (
          <Card key={k.l} className="anim-fadeup flex items-center gap-3">
            <span className={`w-9 h-9 rounded-lg bg-ink/5 border border-line flex items-center justify-center ${k.c}`}><I n={k.i} s={17} /></span>
            <div><p className="font-display text-[22px] leading-7">{faNum(k.v)}</p><p className="text-[10px] text-mute font-bold">{k.l}</p></div>
          </Card>
        ))}
      </div>

      <Card pad={false} className="anim-fadeup">
        <div className="flex flex-wrap items-center gap-2 p-3 border-b border-line">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="search" s={15} /></span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجو بر اساس نام، کد، تگ یا شماره سریال…" className={`${inputCls} ps-9`} />
          </div>
          <div className="w-[130px]"><Sel value={fUnit} onChange={setFUnit} placeholder="همه واحدها" options={s.units.map((u) => ({ v: u.id, l: u.name }))} /></div>
          <div className="w-[130px]"><Sel value={fGroup} onChange={setFGroup} placeholder="همه گروه‌ها" options={groups.map((g) => ({ v: g, l: g }))} /></div>
          <div className="w-[120px]"><Sel value={fCrit} onChange={setFCrit} placeholder="بحرانیت" options={[{ v: "A", l: "کلاس A" }, { v: "B", l: "کلاس B" }, { v: "C", l: "کلاس C" }, { v: "D", l: "کلاس D" }]} /></div>
          <div className="w-[120px]"><Sel value={fStatus} onChange={setFStatus} placeholder="وضعیت" options={[{ v: "active", l: "در سرویس" }, { v: "standby", l: "رزرو" }, { v: "repair", l: "تحت تعمیر" }, { v: "stopped", l: "متوقف" }]} /></div>
        </div>

        {list.length === 0 ? <Empty title="تجهیزی با این فیلترها یافت نشد" desc="عبارت جستجو یا فیلترها را تغییر دهید." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="text-[10.5px] text-mute bg-ink/[.03]">
                  <th className="text-start font-bold px-4 py-2.5">کد دارایی</th>
                  <th className="text-start font-bold px-2 py-2.5">نام تجهیز</th>
                  <th className="text-start font-bold px-2 py-2.5">گروه</th>
                  <th className="text-start font-bold px-2 py-2.5">واحد</th>
                  <th className="text-start font-bold px-2 py-2.5">محل نصب</th>
                  <th className="text-start font-bold px-2 py-2.5">بحرانیت</th>
                  <th className="text-start font-bold px-2 py-2.5">کارکرد</th>
                  <th className="text-start font-bold px-2 py-2.5">وضعیت</th>
                  <th className="px-2 py-2.5"></th>
                </tr>
              </thead>
              <tbody>
                {list.map((e) => (
                  <tr key={e.id} onClick={() => go("equipment-detail", e.id)} className="border-t border-line/70 hover:bg-accent/[.04] cursor-pointer transition-colors group">
                    <td className="px-4 py-3 font-mono text-[11px] text-teal" dir="ltr">{e.code}</td>
                    <td className="px-2 py-3 font-bold group-hover:text-accent transition-colors whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">{e.key && <span className="text-accent"><I n="star" s={12} /></span>}{e.name}</span>
                    </td>
                    <td className="px-2 py-3 text-mute whitespace-nowrap">{e.group}</td>
                    <td className="px-2 py-3 whitespace-nowrap">{unit(s, e.unitId)?.name}</td>
                    <td className="px-2 py-3 text-mute whitespace-nowrap">{e.location}</td>
                    <td className="px-2 py-3"><Badge tone={critTone(e.criticality)}>کلاس {e.criticality}</Badge></td>
                    <td className="px-2 py-3 text-mute whitespace-nowrap font-mono" dir="ltr">{e.meter ? faNum(e.meter.toLocaleString("en-US")) : "—"}</td>
                    <td className="px-2 py-3"><Badge tone={statusMeta[e.status].tone} dot>{statusMeta[e.status].l}</Badge></td>
                    <td className="px-2 py-3 text-mute"><I n="arrow" s={15} className="rotate-180 group-hover:text-accent transition-colors" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export function EquipmentDetail({ id }: { id: string }) {
  const { s, go, toast, addDoc } = useStore();
  const e = eq(s, id);
  const [tab, setTab] = useState("overview");
  const [qr, setQr] = useState(false);
  const [up, setUp] = useState(false);
  const [docName, setDocName] = useState("");
  const [docCat, setDocCat] = useState("Manual");
  if (!e) return <Empty title="تجهیز یافت نشد" action={<Btn onClick={() => go("equipment")}>بازگشت</Btn>} />;

  const wos = s.workOrders.filter((w) => w.equipmentId === e.id);
  const pms = s.pmDefs.filter((p) => p.equipmentId === e.id);
  const docs = s.docs.filter((dc) => dc.equipmentId === e.id);
  const dailies = s.daily.filter((d) => d.equipmentId === e.id);
  const bom = useMemo(() => {
    const map = new Map<string, number>();
    wos.forEach((w) => w.parts.forEach((p) => map.set(p.partId, (map.get(p.partId) || 0) + p.qty)));
    return [...map.entries()].map(([pid, qty]) => ({ p: s.parts.find((x) => x.id === pid)!, qty }));
  }, [wos, s.parts]);

  const timeline = useMemo(() => {
    const ev: { day: number; title: string; sub: string; icon: string }[] = [];
    wos.forEach((w) => {
      ev.push({ day: w.createdAt, title: `${w.kind === "PM" ? "صدور PM" : "ثبت EM"} — ${w.title}`, sub: `${w.number} • ${statusLabel(w.status)}`, icon: w.kind === "PM" ? "shield" : "bolt" });
      if (w.actualEnd !== null) ev.push({ day: w.actualEnd, title: `تکمیل — ${w.title}`, sub: `${w.number} • ${faNum(w.manHours)} نفرساعت`, icon: "check" });
    });
    dailies.filter((d) => d.status === "submitted").forEach((d) => ev.push({ day: d.day, title: "کنترل روزانه ثبت شد", sub: `${d.operator} • ${faNum(d.values.filter((v) => v.result === "nok").length)} مورد NOK`, icon: "clip" }));
    return ev.sort((a, b) => b.day - a.day).slice(0, 12);
  }, [wos, dailies]);

  const catOptions = ["Manual", "Operation Manual", "Maintenance Manual", "Datasheet", "Catalog", "Mechanical Drawing", "Electrical Drawing", "P&ID", "Calibration Certificate", "Inspection Certificate", "Warranty", "Repair Report", "Photo"];

  const docBadge = (d: (typeof docs)[number]) => {
    if (d.expiryDay === null) return <Badge tone="neutral">{d.version}</Badge>;
    if (d.expiryDay < 0) return <Badge tone="danger" dot>منقضی شده</Badge>;
    if (d.expiryDay < 30) return <Badge tone="warn" dot>{faNum(d.expiryDay)} روز تا انقضا</Badge>;
    return <Badge tone="ok">معتبر تا {fmtDayShort(d.expiryDay)}</Badge>;
  };

  return (
    <div>
      <button onClick={() => go("equipment")} className="flex items-center gap-1.5 text-[11.5px] font-bold text-mute hover:text-accent transition-colors mb-3 anim-fadeup"><I n="arrow" s={14} />بازگشت به فهرست تجهیزات</button>

      <Card className="mb-4 anim-fadeup">
        <div className="flex flex-wrap items-start gap-4">
          <span className={`w-14 h-14 rounded-xl flex items-center justify-center ${e.status === "active" ? "bg-ok/10 text-ok" : e.status === "repair" ? "bg-warn/10 text-warn" : "bg-info/10 text-info"}`}><I n="layers" s={26} /></span>
          <div className="flex-1 min-w-[240px]">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-[24px] leading-8">{e.name}</h1>
              <Badge tone={critTone(e.criticality)}>کلاس {e.criticality}</Badge>
              {e.key && <Badge tone="accent"><I n="star" s={11} />کلیدی</Badge>}
              <Badge tone={statusMeta[e.status].tone} dot>{statusMeta[e.status].l}</Badge>
            </div>
            <p className="text-[11.5px] text-mute mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              <span className="font-mono" dir="ltr">{e.code}</span>
              <span>تگ: <b className="font-mono" dir="ltr">{e.tag}</b></span>
              <span>واحد: <b>{unit(s, e.unitId)?.name}</b></span>
              <span>محل: <b>{e.location}</b></span>
              <span>سریال: <b className="font-mono" dir="ltr">{e.serial}</b></span>
            </p>
          </div>
          <div className="flex gap-2">
            <Btn onClick={() => setQr(true)}><I n="qr" s={15} />برچسب QR</Btn>
            <Btn kind="primary" onClick={() => go("newrequest", e.id)}><I n="bolt" s={15} />ثبت خرابی</Btn>
          </div>
        </div>
      </Card>

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "overview", label: "نمای کلی" }, { id: "tech", label: "مشخصات فنی" },
        { id: "docs", label: `مدارک (${faNum(docs.length)})` }, { id: "pm", label: `PM (${faNum(pms.length)})` },
        { id: "em", label: `EM (${faNum(wos.filter((w) => w.kind === "EM").length)})` }, { id: "daily", label: "کنترل روزانه" },
        { id: "bom", label: "قطعات (BOM)" }, { id: "hist", label: "تاریخچه" },
      ]} />

      <div className="pt-4 anim-fadeup" key={tab}>
        {tab === "overview" && (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            <Card>
              <SectionTitleSmall>شناسنامه</SectionTitleSmall>
              <KV k="سازنده" v={e.manufacturer} /><KV k="مدل" v={e.model} mono /><KV k="گروه تجهیز" v={e.group} /><KV k="سال نصب" v={faNum(e.installYear)} /><KV k="ضمانت" v={e.warrantyDay === null ? "—" : e.warrantyDay < 0 ? "منقضی شده" : `تا ${fmtDayShort(e.warrantyDay)}`} />
            </Card>
            <Card>
              <SectionTitleSmall>کارکرد و عمر</SectionTitleSmall>
              <p className="font-display text-[30px] text-teal">{faNum(e.meter.toLocaleString("en-US"))} <span className="text-[13px] text-mute font-body font-medium">{e.meterUnit}</span></p>
              <div className="mt-3"><PBar v={e.meter} max={40000} label="نسبت به عمر مفید برآوردی" tone="teal" /></div>
              <p className="text-[10.5px] text-mute mt-3">آخرین قرائت کنتور در کنترل روزانه ثبت می‌شود و مبنای سیکل‌های ساعتی PM است.</p>
            </Card>
            <Card>
              <SectionTitleSmall>فعالیت</SectionTitleSmall>
              <div className="grid grid-cols-2 gap-2 text-center">
                <MiniStat l="EM کل" v={wos.filter((w) => w.kind === "EM").length} i="bolt" c="text-accent" />
                <MiniStat l="PM تعریف‌شده" v={pms.length} i="shield" c="text-teal" />
                <MiniStat l="باز" v={wos.filter(isOpenWO).length} i="clock" c="text-warn" />
                <MiniStat l="مدرک" v={docs.length} i="doc" c="text-info" />
              </div>
            </Card>
          </div>
        )}

        {tab === "tech" && (
          <Card pad={false}>
            <table className="w-full text-[12.5px]">
              <tbody>
                {e.specs.map(([k, v], i) => (
                  <tr key={k} className={`border-t border-line/70 ${i === 0 ? "border-t-0" : ""}`}>
                    <td className="px-4 py-3 w-[38%] text-mute font-semibold bg-ink/[.025]">{k}</td>
                    <td className="px-4 py-3 font-bold">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {tab === "docs" && (
          <Card pad={false}>
            <div className="flex items-center justify-between p-3 border-b border-line">
              <p className="text-[11.5px] text-mute font-semibold">مرکز مدارک تجهیز — نسخه‌بندی، انقضا و دسترسی امن</p>
              <Btn sm kind="primary" onClick={() => setUp(true)}><I n="plus" s={13} />بارگذاری مدرک</Btn>
            </div>
            {docs.length === 0 ? <Empty title="مدرکی ثبت نشده" action={<Btn kind="primary" sm onClick={() => setUp(true)}>بارگذاری اولین مدرک</Btn>} /> : docs.map((dc) => (
              <div key={dc.id} className="flex items-center gap-3 px-4 py-3 border-t border-line/70 hover:bg-ink/[.02] transition-colors">
                <span className="w-9 h-9 rounded-lg bg-teal/10 text-teal flex items-center justify-center"><I n="doc" s={16} /></span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12.5px] font-bold truncate">{dc.name}</p>
                  <p className="text-[10.5px] text-mute mt-0.5">{dc.category} • صادره {fmtDayShort(dc.issueDay)} • نسخه <span className="font-mono">{dc.version}</span></p>
                </div>
                {docBadge(dc)}
                <button onClick={() => toast("دریافت با ثبت در Audit و کنترل دسترسی انجام شد.", "info")} className="p-2 rounded-lg hover:bg-ink/8 text-mute hover:text-ink transition-colors" title="دانلود"><I n="dl" s={16} /></button>
              </div>
            ))}
          </Card>
        )}

        {tab === "pm" && (
          <div className="space-y-3">
            {pms.length === 0 ? <Card><Empty title="برنامه PM برای این تجهیز تعریف نشده" /></Card> : pms.map((p) => (
              <Card key={p.id} className="flex flex-wrap items-center gap-3">
                <span className="w-10 h-10 rounded-lg bg-teal/10 text-teal flex items-center justify-center"><I n="shield" s={18} /></span>
                <div className="flex-1 min-w-[220px]">
                  <p className="text-[13px] font-bold">{p.name} <span className="font-mono text-[10.5px] text-mute" dir="ltr">{p.code}</span></p>
                  <p className="text-[11px] text-mute mt-0.5">سیکل: {p.cycle}{p.combined === "earlier" && " — هرکدام زودتر"}{p.combined === "later" && " — هرکدام دیرتر"} • برآورد {faNum(p.estHours)} ساعت • مهارت: {p.skill}</p>
                </div>
                <div className="text-[10.5px] text-mute">آخرین انجام: <b className="text-ink">{fmtDayShort(p.lastDone)}</b></div>
                <Badge tone={p.nextDue < 0 ? "danger" : p.nextDue <= 1 ? "warn" : "ok"} dot>
                  {p.nextDue < 0 ? `${faNum(-p.nextDue)} روز معوق` : p.nextDue === 0 ? "سررسید امروز" : `سررسید ${fmtDayShort(p.nextDue)}`}
                </Badge>
              </Card>
            ))}
          </div>
        )}

        {tab === "em" && (
          <Card pad={false}>
            {wos.filter((w) => w.kind === "EM").length === 0 ? <Empty title="خرابی برای این تجهیز ثبت نشده" /> :
              wos.filter((w) => w.kind === "EM").map((w) => (
                <button key={w.id} onClick={() => go("workorders", w.id)} className="w-full flex flex-wrap items-center gap-3 px-4 py-3 border-t border-line/70 first:border-t-0 hover:bg-accent/[.04] transition-colors text-start">
                  <span className="w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center"><I n="bolt" s={16} /></span>
                  <span className="flex-1 min-w-[200px]">
                    <span className="block text-[12.5px] font-bold">{w.title}</span>
                    <span className="block text-[10.5px] text-mute mt-0.5"><span className="font-mono" dir="ltr">{w.number}</span> • {fmtDayShort(w.createdAt)} • توقف {faNum(w.downtimeMin)} دقیقه</span>
                  </span>
                  <Badge tone={w.status === "closed" || w.status === "complete" ? "ok" : w.status === "waiting" ? "warn" : "accent"} dot>{statusLabel(w.status)}</Badge>
                </button>
              ))}
          </Card>
        )}

        {tab === "daily" && (
          <Card pad={false}>
            {dailies.length === 0 ? <Empty title="رکورد کنترل روزانه‌ای وجود ندارد" action={<Btn sm kind="primary" onClick={() => go("daily")}>شروع کنترل روزانه</Btn>} /> :
              dailies.map((dr) => {
                const noks = dr.values.filter((v) => v.result === "nok");
                return (
                  <div key={dr.id} className="px-4 py-3 border-t border-line/70 first:border-t-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={dr.status === "draft" ? "warn" : noks.length ? "danger" : "ok"} dot>{dr.status === "draft" ? "پیش‌نویس" : noks.length ? `${faNum(noks.length)} مورد NOK` : "سالم"}</Badge>
                      <span className="text-[11px] text-mute">{fmtDay(dr.day)} • توسط {dr.operator}</span>
                      {dr.emId && <button onClick={() => go("workorders", dr.emId)} className="text-[10.5px] font-bold text-accent hover:underline">EM خودکار ایجاد شد ←</button>}
                    </div>
                    {noks.length > 0 && <p className="text-[11px] text-danger mt-1.5 leading-5">{noks.map((v) => s.checklist.find((c) => c.id === v.itemId)?.label).join(" • ")}</p>}
                  </div>
                );
              })}
          </Card>
        )}

        {tab === "bom" && (
          <Card pad={false}>
            {bom.length === 0 ? <Empty title="قطعه‌ای در تاریخچه کار این تجهیز مصرف نشده" desc="قطعات مصرفی دستورکارها به‌صورت خودکار به BOM تجهیز اضافه می‌شوند." /> :
              bom.map(({ p, qty }) => p && (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3 border-t border-line/70 first:border-t-0">
                  <span className="w-9 h-9 rounded-lg bg-ink/5 text-ink-soft flex items-center justify-center"><I n="box" s={16} /></span>
                  <div className="flex-1">
                    <p className="text-[12.5px] font-bold">{p.name}</p>
                    <p className="text-[10.5px] text-mute font-mono" dir="ltr">{p.code} • {p.bin}</p>
                  </div>
                  <span className="text-[11px] text-mute">مصرف تجمیعی: <b className="text-ink">{faNum(qty)} {p.uom}</b></span>
                  <Badge tone={p.stock < p.min ? "warn" : "ok"}>موجودی {faNum(p.stock)}</Badge>
                </div>
              ))}
          </Card>
        )}

        {tab === "hist" && (
          <Card>
            <div className="relative ps-5">
              <span className="absolute inset-y-1 start-[7px] w-px bg-line" />
              {timeline.map((ev, i) => (
                <div key={i} className="relative pb-5 last:pb-0">
                  <span className="absolute -start-5 top-0.5 w-[15px] h-[15px] rounded-full bg-card border-2 border-accent flex items-center justify-center" />
                  <p className="text-[12px] font-bold">{ev.title}</p>
                  <p className="text-[10.5px] text-mute mt-0.5">{ev.sub} • {fmtDayShort(ev.day)}</p>
                </div>
              ))}
              {timeline.length === 0 && <Empty title="رویدادی ثبت نشده" />}
            </div>
          </Card>
        )}
      </div>

      <Modal open={qr} onClose={() => setQr(false)} title="برچسب QR تجهیز">
        <div className="flex flex-col items-center gap-4">
          <FakeQR seed={e.code} size={168} />
          <div className="text-center">
            <p className="font-bold text-[14px]">{e.name}</p>
            <p className="font-mono text-[12px] text-mute mt-1" dir="ltr">{e.code}</p>
            <p className="text-[10.5px] text-mute mt-2 leading-5 max-w-[260px]">با اسکن این برچسب، نمای تجهیز، کنترل روزانه، PM/EM، مدارک و تاریخچه بدون جستجو باز می‌شود.</p>
          </div>
          <div className="flex gap-2">
            <Btn onClick={() => toast("برچسب به صف چاپ ارسال شد.", "info")}><I n="print" s={14} />چاپ برچسب</Btn>
            <Btn kind="primary" onClick={() => { setQr(false); go("daily", e.id); }}><I n="scan" s={14} />شبیه‌سازی اسکن</Btn>
          </div>
        </div>
      </Modal>

      <Modal open={up} onClose={() => setUp(false)} title="بارگذاری مدرک جدید">
        <div className="space-y-4">
          <Field label="نام مدرک" req><input className={inputCls} value={docName} onChange={(e2) => setDocName(e2.target.value)} placeholder="مثلاً دستورالعمل تعمیرات اساسی" /></Field>
          <Field label="دسته‌بندی" req><Sel value={docCat} onChange={setDocCat} options={catOptions.map((c) => ({ v: c, l: c }))} /></Field>
          <div className="border-2 border-dashed border-line rounded-xl p-6 text-center bg-ink/[.02]">
            <I n="doc" s={26} className="mx-auto text-mute" />
            <p className="text-[11.5px] font-bold mt-2 text-ink-soft">فایل را اینجا رها کنید</p>
            <p className="text-[10px] text-mute mt-1">PDF, DWG, JPG — حداکثر ۵۰ مگابایت • اسکن ویروس فعال</p>
          </div>
          <Btn kind="primary" className="w-full" disabled={!docName.trim()} onClick={() => { addDoc(e.id, docName.trim(), docCat); setDocName(""); setUp(false); }}>
            <I n="check" s={14} />ثبت مدرک (نسخه v1.0)
          </Btn>
        </div>
      </Modal>
    </div>
  );
}

const SectionTitleSmall = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[11px] font-bold text-mute mb-3 tracking-wide">{children}</p>
);
const KV = ({ k, v, mono }: { k: string; v: string; mono?: boolean }) => (
  <div className="flex justify-between py-1.5 border-b border-line/60 last:border-0 text-[12px]">
    <span className="text-mute">{k}</span><span className={`font-bold ${mono ? "font-mono" : ""}`} dir={mono ? "ltr" : undefined}>{v}</span>
  </div>
);
const MiniStat = ({ l, v, i, c }: { l: string; v: number; i: string; c: string }) => (
  <div className="bg-ink/[.03] border border-line rounded-lg py-3">
    <span className={`mx-auto block w-fit ${c}`}><I n={i} s={16} /></span>
    <p className="font-display text-[20px] mt-1">{faNum(v)}</p>
    <p className="text-[9.5px] text-mute font-bold">{l}</p>
  </div>
);
