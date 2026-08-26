import { useMemo, useState } from "react";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Empty, Field, Modal, PageHead, Sel, Toggle, inputCls } from "../lib/ui";
import { faNum, fmtMoney } from "../lib/jalali";
import { useStore } from "../state/store";
import type { Part } from "../lib/types";

export default function Parts() {
  const { s, issuePart, toast, mutate } = useStore();
  const [q, setQ] = useState("");
  const [fGroup, setFGroup] = useState("");
  const [fWh, setFWh] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [issue, setIssue] = useState<Part | null>(null);
  const [qty, setQty] = useState("1");

  const groups = [...new Set(s.parts.map((p) => p.group))];
  const whs = [...new Set(s.parts.map((p) => p.warehouse))];

  const list = useMemo(() => s.parts.filter((p) => {
    if (q && !`${p.name} ${p.code}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (fGroup && p.group !== fGroup) return false;
    if (fWh && p.warehouse !== fWh) return false;
    if (onlyLow && p.stock >= p.min) return false;
    return true;
  }), [s, q, fGroup, fWh, onlyLow]);

  const value = s.parts.reduce((a, p) => a + p.stock * p.price, 0);
  const low = s.parts.filter((p) => p.stock < p.min);

  const stats = [
    { l: "قلم قطعه", v: faNum(s.parts.length), i: "box", c: "text-teal" },
    { l: "کمتر از حد مجاز", v: faNum(low.length), i: "alert", c: "text-warn" },
    { l: "ارزش موجودی", v: `${fmtMoney(value / 10000000)} م.ریال`, i: "chart", c: "text-accent" },
    { l: "انبار فعال", v: faNum(whs.length), i: "layers", c: "text-info" },
  ];

  return (
    <div>
      <PageHead title="قطعات، BOM و انبار" sub="موجودی لحظه‌ای، نقطه سفارش، حواله و جایگزین‌ها">
        <Btn kind="primary" onClick={() => toast("پیش‌نیاز خرید بر اساس نقطه سفارش ایجاد و به تدارکات ارسال شد.", "ok")}><I n="send" s={14} />ایجاد پیش‌نیاز خرید</Btn>
      </PageHead>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        {stats.map((k) => (
          <Card key={k.l} className="anim-fadeup flex items-center gap-3">
            <span className={`w-10 h-10 rounded-lg bg-ink/5 border border-line flex items-center justify-center ${k.c}`}><I n={k.i} s={18} /></span>
            <div><p className="font-display text-[19px] leading-7">{k.v}</p><p className="text-[10px] text-mute font-bold">{k.l}</p></div>
          </Card>
        ))}
      </div>

      <div className="grid xl:grid-cols-[1fr_300px] gap-4">
        <Card pad={false} className="anim-fadeup">
          <div className="flex flex-wrap items-center gap-2 p-3 border-b border-line">
            <div className="relative flex-1 min-w-[180px]">
              <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="search" s={14} /></span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی نام یا کد قطعه…" className={`${inputCls} ps-8`} />
            </div>
            <div className="w-[140px]"><Sel value={fGroup} onChange={setFGroup} placeholder="همه گروه‌ها" options={groups.map((g) => ({ v: g, l: g }))} /></div>
            <div className="w-[140px]"><Sel value={fWh} onChange={setFWh} placeholder="همه انبارها" options={whs.map((w) => ({ v: w, l: w }))} /></div>
            <Toggle on={onlyLow} onChange={setOnlyLow} label="فقط کسری‌ها" />
          </div>

          {list.length === 0 ? <Empty title="قطعه‌ای یافت نشد" /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-[10.5px] text-mute bg-ink/[.03]">
                    <th className="text-start font-bold px-4 py-2.5">کد</th>
                    <th className="text-start font-bold px-2 py-2.5">نام قطعه</th>
                    <th className="text-start font-bold px-2 py-2.5">موقعیت</th>
                    <th className="text-start font-bold px-2 py-2.5">موجودی / حد</th>
                    <th className="text-start font-bold px-2 py-2.5">قیمت (ریال)</th>
                    <th className="text-start font-bold px-2 py-2.5">وضعیت</th>
                    <th className="px-2 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => {
                    const lowP = p.stock < p.min;
                    return (
                      <tr key={p.id} className="border-t border-line/70 hover:bg-teal/[.04] transition-colors">
                        <td className="px-4 py-3 font-mono text-[10.5px] text-teal" dir="ltr">{p.code}</td>
                        <td className="px-2 py-3 font-bold whitespace-nowrap">
                          {p.name}
                          {p.alt && <span className="block text-[9.5px] text-mute font-normal mt-0.5">جایگزین: {s.parts.find((x) => x.id === p.alt)?.code}</span>}
                        </td>
                        <td className="px-2 py-3 text-mute whitespace-nowrap text-[11px]">{p.warehouse}<span className="block font-mono text-[9.5px]" dir="ltr">{p.bin}</span></td>
                        <td className="px-2 py-3 whitespace-nowrap">
                          <span className={`font-display text-[15px] ${lowP ? "text-danger" : ""}`}>{faNum(p.stock)}</span>
                          <span className="text-mute text-[10px]"> {p.uom}</span>
                          <div className="w-[90px] mt-1 h-1 rounded-full bg-ink/8 overflow-hidden">
                            <div className={`h-full rounded-full ${lowP ? "bg-danger" : p.stock < p.min * 1.5 ? "bg-warn" : "bg-ok"}`} style={{ width: `${Math.min(100, (p.stock / p.max) * 100)}%` }} />
                          </div>
                          <span className="text-[9px] text-mute">حداقل {faNum(p.min)} • حداکثر {faNum(p.max)}</span>
                        </td>
                        <td className="px-2 py-3 font-mono text-[10.5px] whitespace-nowrap" dir="ltr">{fmtMoney(p.price)}</td>
                        <td className="px-2 py-3"><Badge tone={lowP ? "danger" : "ok"} dot>{lowP ? "زیر حد مجاز" : "مجاز"}</Badge></td>
                        <td className="px-2 py-3">
                          <div className="flex gap-1">
                            <Btn sm kind="soft" onClick={() => { setIssue(p); setQty("1"); }}><I n="out" s={12} className="rotate-180" />حواله</Btn>
                            <Btn sm kind="ghost" title="ورود کالا" onClick={() => { mutate((st) => ({ ...st, parts: st.parts.map((x) => (x.id === p.id ? { ...x, stock: x.stock + 1 } : x)) })); toast(`یک ${p.uom} به موجودی ${p.name} اضافه شد.`, "ok"); }}><I n="plus" s={12} /></Btn>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="anim-fadeup" pad={false}>
            <p className="px-4 pt-4 font-display text-[14px]">ساختار انبار</p>
            <div className="p-4 space-y-3">
              {whs.map((w) => {
                const items = s.parts.filter((p) => p.warehouse === w);
                const bins = [...new Set(items.map((p) => p.bin.split("-")[0]))];
                return (
                  <div key={w} className="border border-line rounded-xl p-3">
                    <div className="flex items-center gap-2">
                      <I n="layers" s={16} className="text-teal" />
                      <p className="text-[12.5px] font-bold flex-1">{w}</p>
                      <Badge tone="neutral">{faNum(items.length)} قلم</Badge>
                    </div>
                    <p className="text-[10px] text-mute mt-1.5">انبار ← ناحیه ← قفسه ← طبقه: <span className="font-mono" dir="ltr">{bins.map((b) => `${b}-…`).join("  ")}</span></p>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card className="anim-fadeup">
            <p className="font-display text-[14px] mb-2.5">عملیات موجودی</p>
            <div className="space-y-1.5 text-[11px] text-ink-soft leading-5">
              {["حواله: کاهش موجودی با ثبت در دستورکار", "رزرو: پیش‌رزروی قطعه برای PM آینده", "برگشت: عودت قطعه مصرف‌نشده", "انتقال: جابه‌جایی بین انبارها", "تعدیل: اصلاح با مجوز و ثبت در Audit"].map((t) => (
                <p key={t} className="flex gap-2"><span className="text-teal mt-0.5"><I n="check" s={12} /></span>{t}</p>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={!!issue} onClose={() => setIssue(null)} title={`حواله — ${issue?.name || ""}`}>
        {issue && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-ink/[.04] rounded-lg px-3.5 py-3">
              <span className="text-[11.5px] font-bold text-ink-soft">موجودی فعلی</span>
              <span className={`font-display text-[19px] ${issue.stock < issue.min ? "text-danger" : ""}`}>{faNum(issue.stock)} {issue.uom}</span>
            </div>
            <Field label="مقدار حواله" req>
              <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} className={`${inputCls} font-mono text-center`} dir="ltr" />
            </Field>
            {+qty > issue.stock && (
              <p className="flex items-center gap-2 text-warn text-[11px] font-bold bg-warn/8 border border-warn/25 rounded-lg px-3 py-2.5"><I n="alert" s={14} />مقدار از موجودی بیشتر است — حواله با کسری ثبت و هشدار خرید ارسال می‌شود.</p>
            )}
            <Btn kind="primary" className="w-full" disabled={!+qty || +qty < 1} onClick={() => { issuePart(issue.id, +qty); setIssue(null); }}>
              <I n="check" s={14} />ثبت حواله
            </Btn>
          </div>
        )}
      </Modal>
    </div>
  );
}
