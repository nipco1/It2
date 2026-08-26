import { useEffect, useMemo, useState } from "react";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Empty, PageHead, critTone, inputCls } from "../lib/ui";
import { faNum, fmtDay, uid } from "../lib/jalali";
import { useStore, eq, unit } from "../state/store";
import type { DailyRecord, DailyValue } from "../lib/types";

export default function DailyControl({ param }: { param?: string }) {
  const { s, user, upsertDaily, submitDaily, go, toast, mutate } = useStore();
  const [eqId, setEqId] = useState<string | null>(param || null);
  const [q, setQ] = useState("");
  const [scanning, setScanning] = useState(false);
  const [recId, setRecId] = useState<string | null>(null);
  const [meterVal, setMeterVal] = useState<string>("");
  const [err, setErr] = useState<string | null>(null);

  const selEq = eqId ? eq(s, eqId) : null;

  /* pick / create working record when equipment selected */
  useEffect(() => {
    if (!eqId) { setRecId(null); return; }
    const existing = s.daily.find((d) => d.equipmentId === eqId && d.day === 0 && d.status === "draft");
    if (existing) { setRecId(existing.id); }
    else {
      const id = uid();
      setRecId(id);
      upsertDaily({ id, equipmentId: eqId, day: 0, operator: user!.name, values: [], status: "draft" });
    }
    const e = eq(s, eqId);
    setMeterVal(e && e.meter ? String(e.meter) : "");
    setErr(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eqId]);

  const rec = s.daily.find((d) => d.id === recId) || null;

  const setVal = (itemId: string, patch: Partial<DailyValue>) => {
    if (!rec) return;
    const exists = rec.values.some((v) => v.itemId === itemId);
    const values = exists
      ? rec.values.map((v) => (v.itemId === itemId ? { ...v, ...patch } : v))
      : [...rec.values, { itemId, ...patch } as DailyValue];
    upsertDaily({ ...rec, values });
  };
  const val = (itemId: string) => rec?.values.find((v) => v.itemId === itemId);

  const scan = () => {
    setScanning(true);
    window.setTimeout(() => {
      const pool = s.equipment.filter((e) => e.status !== "standby");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      setEqId(pick.id);
      setScanning(false);
      toast(`QR اسکن شد — ${pick.name}`, "info");
    }, 1100);
  };

  const validation = useMemo(() => {
    if (!rec) return { ok: false, msg: "" };
    for (const item of s.checklist) {
      const v = rec.values.find((x) => x.itemId === item.id);
      if (item.required && !v) return { ok: false, msg: `آیتم «${item.label}» هنوز پاسخ داده نشده است.` };
      if (v) {
        if (item.kind === "oknok" && !v.result) return { ok: false, msg: `وضعیت «${item.label}» مشخص نشده است.` };
        if (item.kind === "numeric" && (v.num === undefined || v.num === null)) return { ok: false, msg: `مقدار «${item.label}» وارد نشده است.` };
        if (item.kind === "select" && !v.text) return { ok: false, msg: `گزینه «${item.label}» انتخاب نشده است.` };
        if (v.result === "nok" && !v.desc?.trim()) return { ok: false, msg: `شرح برای مورد NOK «${item.label}» الزامی است.` };
        if (item.kind === "numeric" && v.num !== undefined && v.num !== null) {
          if (item.min !== undefined && v.num < item.min) return { ok: false, msg: `مقدار «${item.label}» کمتر از حد مجاز (${faNum(item.min)}) است.` };
          if (item.max !== undefined && v.num > item.max) return { ok: false, msg: `مقدار «${item.label}» بیشتر از حد مجاز (${faNum(item.max)}) است — NOK ثبت کنید.` };
        }
      }
    }
    return { ok: true, msg: "" };
  }, [rec, s.checklist]);

  const submit = () => {
    if (!rec || !selEq) return;
    if (!validation.ok) { setErr(validation.msg); return; }
    if (meterVal && selEq.meter) mutate((st) => ({ ...st, equipment: st.equipment.map((e) => (e.id === selEq.id ? { ...e, meter: +meterVal } : e)) }));
    submitDaily(rec.id);
    setEqId(null);
    setRecId(null);
  };

  const todays = s.daily.filter((d) => d.day === 0);
  const noks = rec ? rec.values.filter((v) => v.result === "nok") : [];
  const done = rec ? rec.values.filter((v) => v.result || v.num !== undefined && v.num !== null || v.text).length : 0;

  /* ── Step 1: select equipment ── */
  if (!selEq) {
    return (
      <div>
        <PageHead title="کنترل روزانه تجهیزات" sub="QR را اسکن کنید یا تجهیز را انتخاب کنید — فرم کنترل بلافاصله باز می‌شود. پیش‌نویس‌ها به‌صورت خودکار ذخیره می‌شوند.">
          <Btn kind="dark" onClick={scan}><I n={scanning ? "sync" : "qr"} s={15} className={scanning ? "animate-spin" : ""} />{scanning ? "در حال اسکن…" : "اسکن QR"}</Btn>
        </PageHead>

        <div className="grid lg:grid-cols-[1fr_320px] gap-4">
          <div>
            <div className="relative mb-3 anim-fadeup">
              <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="search" s={16} /></span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی تجهیز بر اساس نام یا کد…" className={`${inputCls} ps-10 !py-3 !text-[13.5px] bg-card`} />
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {s.equipment.filter((e) => !q || e.name.includes(q) || e.code.toLowerCase().includes(q.toLowerCase())).map((e, i) => (
                <button key={e.id} onClick={() => setEqId(e.id)}
                  className="text-start bg-card border border-line rounded-xl p-4 hover:border-accent hover:shadow-lg hover:shadow-accent/8 hover:-translate-y-0.5 transition-all duration-200 anim-fadeup group"
                  style={{ animationDelay: `${i * 30}ms` }}>
                  <div className="flex items-start justify-between">
                    <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${e.status === "active" ? "bg-ok/10 text-ok" : e.status === "repair" ? "bg-warn/10 text-warn" : "bg-info/10 text-info"}`}><I n="layers" s={17} /></span>
                    <Badge tone={critTone(e.criticality)}>A{e.criticality === "A" ? "" : ""}{e.criticality}</Badge>
                  </div>
                  <p className="text-[13px] font-bold mt-2.5 group-hover:text-accent transition-colors">{e.name}</p>
                  <p className="text-[10.5px] text-mute mt-1 font-mono" dir="ltr">{e.code}</p>
                  <p className="text-[10.5px] text-mute mt-1">{unit(s, e.unitId)?.name} • {e.location}</p>
                  {s.daily.some((d) => d.equipmentId === e.id && d.day === 0 && d.status === "submitted") ? (
                    <Badge tone="ok" dot>امروز کنترل شده</Badge>
                  ) : s.daily.some((d) => d.equipmentId === e.id && d.day === 0) ? (
                    <Badge tone="warn" dot>پیش‌نویس نیمه‌تمام</Badge>
                  ) : (
                    <span className="text-[10px] font-bold text-accent">شروع کنترل ←</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <Card className="h-fit anim-fadeup" pad={false}>
            <p className="px-4 pt-4 font-display text-[15px]">ثبت‌های امروز <span className="text-mute text-[11px] font-body">({fmtDay(0)})</span></p>
            <div className="p-4">
              {todays.length === 0 ? <Empty title="هنوز کنترلی ثبت نشده" desc="اولین کنترل روزانه را شروع کنید." /> : todays.map((d) => {
                const e = eq(s, d.equipmentId);
                const nk = d.values.filter((v) => v.result === "nok").length;
                return (
                  <button key={d.id} onClick={() => setEqId(d.equipmentId)} className="w-full text-start flex items-center gap-2.5 py-2.5 border-b border-line/70 last:border-0">
                    <I n="clip" s={15} className={d.status === "draft" ? "text-warn" : nk ? "text-danger" : "text-ok"} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[12px] font-bold truncate">{e?.name}</span>
                      <span className="block text-[10px] text-mute">{d.operator}</span>
                    </span>
                    <Badge tone={d.status === "draft" ? "warn" : nk ? "danger" : "ok"}>{d.status === "draft" ? "پیش‌نویس" : nk ? `${faNum(nk)} NOK` : "سالم"}</Badge>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  /* ── Step 2: checklist ── */
  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={() => setEqId(null)} className="flex items-center gap-1.5 text-[11.5px] font-bold text-mute hover:text-accent transition-colors mb-3"><I n="arrow" s={14} />تغییر تجهیز</button>

      <Card className="mb-4 anim-fadeup">
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-12 h-12 rounded-xl bg-teal/10 text-teal flex items-center justify-center"><I n="layers" s={22} /></span>
          <div className="flex-1 min-w-[200px]">
            <h1 className="font-display text-[20px] leading-7">{selEq.name}</h1>
            <p className="text-[11px] text-mute mt-0.5"><span className="font-mono" dir="ltr">{selEq.code}</span> • اپراتور: <b>{user!.name}</b> • {fmtDay(0)}</p>
          </div>
          <Badge tone={rec?.status === "draft" ? "warn" : "ok"} dot>{rec?.status === "draft" ? "پیش‌نویس — ذخیره خودکار" : "ثبت شده"}</Badge>
          <span className="text-[11px] font-bold text-mute">پیشرفت: <b className="text-ink">{faNum(done)} از {faNum(s.checklist.length)}</b></span>
          <div className="w-full h-1.5 rounded-full bg-ink/8 overflow-hidden">
            <div className="h-full bg-teal rounded-full transition-all duration-500" style={{ width: `${(done / s.checklist.length) * 100}%` }} />
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        {selEq.meter > 0 && (
          <Card className="anim-fadeup flex flex-wrap items-center gap-3">
            <span className="w-10 h-10 rounded-lg bg-ink/5 text-ink-soft flex items-center justify-center"><I n="gauge" s={18} /></span>
            <div className="flex-1">
              <p className="text-[12.5px] font-bold">قرائت کنتور {selEq.meterUnit}</p>
              <p className="text-[10.5px] text-mute">مبنای سیکل‌های ساعتی PM — اختلاف با قرائت قبل محاسبه می‌شود.</p>
            </div>
            <input value={meterVal} onChange={(e) => setMeterVal(e.target.value)} type="number" className={`${inputCls} !w-[140px] font-mono text-center`} dir="ltr" />
          </Card>
        )}

        {s.checklist.map((item, idx) => {
          const v = val(item.id);
          const nok = v?.result === "nok";
          return (
            <Card key={item.id} className={`anim-fadeup transition-colors ${nok ? "!border-danger/40 bg-danger/[.02]" : v ? "" : ""}`} >
              <div className="flex flex-wrap items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-ink/5 text-ink-soft text-[11px] font-bold flex items-center justify-center">{faNum(idx + 1)}</span>
                <div className="flex-1 min-w-[180px]">
                  <p className="text-[13px] font-bold">{item.label} {item.required && <span className="text-danger">*</span>} {item.critical && <Badge tone="danger">بحرانی</Badge>}</p>
                  {item.kind === "numeric" && <p className="text-[10px] text-mute mt-0.5">محدوده مجاز: {faNum(item.min ?? 0)} تا {faNum(item.max ?? "∞")} {item.unit}</p>}
                </div>

                {item.kind === "oknok" && (
                  <div className="flex gap-2">
                    <button onClick={() => setVal(item.id, { result: "ok", desc: undefined, severity: undefined })}
                      className={`px-5 py-2.5 rounded-lg text-[12.5px] font-bold border-2 transition-all active:scale-95 flex items-center gap-1.5 ${v?.result === "ok" ? "bg-ok text-white border-ok shadow-md shadow-ok/25" : "border-line text-mute hover:border-ok hover:text-ok"}`}>
                      <I n="check" s={15} />سالم
                    </button>
                    <button onClick={() => setVal(item.id, { result: "nok", severity: v?.severity || 2 })}
                      className={`px-5 py-2.5 rounded-lg text-[12.5px] font-bold border-2 transition-all active:scale-95 flex items-center gap-1.5 ${nok ? "bg-danger text-white border-danger shadow-md shadow-danger/25" : "border-line text-mute hover:border-danger hover:text-danger"}`}>
                      <I n="x" s={15} />NOK
                    </button>
                  </div>
                )}

                {item.kind === "numeric" && (
                  <div className="flex items-center gap-2">
                    <input type="number" step="0.1" value={v?.num ?? ""} placeholder="—"
                      onChange={(e) => setVal(item.id, { num: e.target.value === "" ? null : +e.target.value })}
                      className={`${inputCls} !w-[110px] font-mono text-center ${v?.num !== undefined && v?.num !== null && item.max !== undefined && v.num > item.max ? "!border-danger !ring-2 !ring-danger/15" : ""}`} dir="ltr" />
                    <span className="text-[11px] font-bold text-mute w-10">{item.unit}</span>
                  </div>
                )}

                {item.kind === "select" && (
                  <div className="flex gap-1.5">
                    {item.options!.map((o) => (
                      <button key={o} onClick={() => setVal(item.id, { text: o })}
                        className={`px-3.5 py-2 rounded-lg text-[11.5px] font-bold border transition-all ${v?.text === o ? "bg-teal text-white border-teal" : "border-line text-mute hover:border-teal hover:text-teal"}`}>{o}</button>
                    ))}
                  </div>
                )}

                {item.kind === "text" && <input value={v?.text || ""} onChange={(e) => setVal(item.id, { text: e.target.value })} placeholder="توضیحات…" className={`${inputCls} !w-[240px]`} />}
              </div>

              {nok && (
                <div className="mt-3 pt-3 border-t border-danger/20 grid sm:grid-cols-[1fr_auto] gap-3 anim-fadeup">
                  <div>
                    <p className="text-[10.5px] font-bold text-danger mb-1.5">شرح مغایرت (الزامی) {item.critical && "— مورد بحرانی: در صورت فعال بودن قاعده، EM خودکار ایجاد می‌شود"}</p>
                    <textarea value={v?.desc || ""} onChange={(e) => setVal(item.id, { desc: e.target.value })}
                      className={`${inputCls} h-16 resize-none !border-danger/30`} placeholder="مثلاً نشتی روغن از شلنگ فشارقوی سمت اپراتور…" />
                  </div>
                  <div>
                    <p className="text-[10.5px] font-bold text-ink-soft mb-1.5">شدت</p>
                    <div className="flex gap-1.5">
                      {[{ v: 1 as const, l: "کم" }, { v: 2 as const, l: "متوسط" }, { v: 3 as const, l: "بحرانی" }].map((sv) => (
                        <button key={sv.v} onClick={() => setVal(item.id, { severity: sv.v })}
                          className={`px-3 py-2 rounded-lg text-[10.5px] font-bold border transition-all ${v?.severity === sv.v ? sv.v === 3 ? "bg-danger text-white border-danger" : sv.v === 2 ? "bg-warn text-white border-warn" : "bg-info text-white border-info" : "border-line text-mute"}`}>{sv.l}</button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}

        {err && (
          <div className="flex items-center gap-2.5 bg-danger/8 border border-danger/25 text-danger rounded-xl px-4 py-3 text-[12px] font-bold anim-pop"><I n="alert" s={16} />{err}</div>
        )}

        {noks.length > 0 && s.settings.autoEM && (
          <div className="flex items-center gap-2.5 bg-accent/8 border border-accent/25 text-accent rounded-xl px-4 py-3 text-[12px] font-bold anim-fadeup">
            <I n="bolt" s={16} />با ثبت این فرم، برای {faNum(noks.length)} مورد NOK به‌صورت خودکار دستورکار EM ایجاد می‌شود (قاعده Daily → Failure → EM فعال است).
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pb-8">
          <p className="text-[10.5px] text-mute">در حالت آفلاین، فرم در IndexedDB ذخیره و پس از اتصال همگام‌سازی می‌شود.</p>
          <div className="flex gap-2">
            <Btn onClick={() => { setEqId(null); toast("پیش‌نویس ذخیره شد و از فهرست امروز قابل ادامه است.", "info"); }}><I n="pause" s={14} />ذخیره و خروج</Btn>
            <Btn kind="primary" onClick={submit}><I n="check" s={14} />ثبت نهایی کنترل</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
