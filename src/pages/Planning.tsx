import { useMemo, useState } from "react";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Modal, PageHead, prioTone, Bar as PBar } from "../lib/ui";
import { faNum, fmtDayShort, pWeekday, WEEKDAYS_SHORT } from "../lib/jalali";
import { useStore, eq, isOpenWO, statusLabel } from "../state/store";
import { woTone } from "./Dashboard";
import type { WorkOrder } from "../lib/types";

export default function Planning() {
  const { s, go, setPlannedDay, assignTech, toast, mutate } = useStore();
  const [sel, setSel] = useState<WorkOrder | null>(null);
  const techs = s.users.filter((u) => u.role === "technician");
  const est = (w: WorkOrder) => s.pmDefs.find((p) => p.id === w.pmDefId)?.estHours || (w.kind === "EM" ? 3 : 2);

  const planable = useMemo(() => s.workOrders.filter((w) => isOpenWO(w) && !["registered", "review", "complete", "waiting"].includes(w.status)), [s]);
  const unassigned = planable.filter((w) => !w.technicianId);
  const week = Array.from({ length: 7 }, (_, i) => i);
  const todayIdx = pWeekday(0);

  const dayLoad = (techId: string, day: number) =>
    planable.filter((w) => w.technicianId === techId && w.plannedDay === day).reduce((a, w) => a + est(w), 0);

  const smartAssign = () => {
    let st = s;
    let count = 0;
    const loads = new Map<string, number>(techs.map((t) => [t.id, s.workOrders.filter((w) => w.technicianId === t.id && isOpenWO(w)).length]));
    for (const w of unassigned) {
      const e = eq(st, w.equipmentId)!;
      const candidates = techs.filter((t) => (e.unitId === "ele" || e.unitId === "ins" ? t.id === "u5" : t.id === "u4" || t.unitId !== "ele"));
      const best = [...candidates].sort((a, b) => (loads.get(a.id) || 0) - (loads.get(b.id) || 0))[0] || techs[0];
      st = { ...st, workOrders: st.workOrders.map((x) => (x.id === w.id ? { ...x, technicianId: best.id, status: x.status === "approved" ? "scheduled" : x.status } : x)) };
      loads.set(best.id, (loads.get(best.id) || 0) + 1);
      count++;
    }
    mutate(() => st);
    toast(count > 0 ? `${faNum(count)} دستورکار بر اساس مهارت، شیفت و بار کاری تخصیص یافت.` : "دستورکار بدون تکنسین وجود ندارد.", count > 0 ? "ok" : "info");
  };

  return (
    <div>
      <PageHead title="برنامه‌ریزی و ظرفیت هفته" sub="جدول برنامه‌ریز — جابه‌جایی روز، تخصیص و تشخیص تعارض ظرفیت">
        <Badge tone="teal" dot>هفته جاری</Badge>
        <Btn kind="primary" onClick={smartAssign}><I n="sync" s={14} />تخصیص هوشمند</Btn>
      </PageHead>

      {/* unassigned pool */}
      <Card className="mb-4 anim-fadeup" pad={false}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-line">
          <p className="font-display text-[14px]">صف انتظار تخصیص <span className="text-mute text-[11px] font-body">({faNum(unassigned.length)})</span></p>
          <p className="text-[10.5px] text-mute">برای تخصیص، روی دستورکار کلیک کنید</p>
        </div>
        {unassigned.length === 0 ? <p className="px-4 py-4 text-[11.5px] text-mute font-semibold">صف خالی است — همه دستورکارهای قابل برنامه‌ریزی تخصیص یافته‌اند.</p> : (
          <div className="flex gap-2.5 overflow-x-auto p-4 scroll-thin">
            {unassigned.map((w) => {
              const e = eq(s, w.equipmentId);
              return (
                <button key={w.id} onClick={() => setSel(w)} className="shrink-0 w-[250px] text-start border-2 border-dashed border-line rounded-xl p-3 hover:border-accent hover:bg-accent/[.04] transition-all">
                  <div className="flex items-center gap-2">
                    <Badge tone={w.kind === "EM" ? "accent" : "teal"}>{w.kind}</Badge>
                    <Badge tone={prioTone(w.priority)}>P{faNum(w.priority)}</Badge>
                    <span className="text-[9.5px] text-mute font-mono" dir="ltr">{w.number}</span>
                  </div>
                  <p className="text-[12px] font-bold mt-2 line-clamp-1">{w.title}</p>
                  <p className="text-[10.5px] text-mute mt-0.5 truncate">{e?.name} • ~{faNum(est(w))} ساعت</p>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* weekly board */}
      <Card pad={false} className="anim-fadeup overflow-x-auto">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[150px_repeat(7,1fr)] border-b border-line bg-ink/[.03]">
            <div className="px-3 py-2.5 text-[10.5px] font-bold text-mute">تکنسین / روز</div>
            {week.map((d) => (
              <div key={d} className={`px-2 py-2.5 text-center border-s border-line/70 ${d === todayIdx ? "bg-accent/[.06]" : ""}`}>
                <p className="text-[11px] font-bold">{WEEKDAYS_SHORT[d]}</p>
                <p className={`text-[10px] mt-0.5 ${d === todayIdx ? "text-accent font-bold" : "text-mute"}`}>{fmtDayShort(d)}{d === todayIdx && " • امروز"}</p>
              </div>
            ))}
          </div>

          {techs.map((t) => {
            const weekHrs = week.reduce((a, d) => a + dayLoad(t.id, d), 0);
            return (
              <div key={t.id} className="grid grid-cols-[150px_repeat(7,1fr)] border-b border-line/70 last:border-b-0">
                <div className="px-3 py-3 border-e border-line/70 bg-ink/[.015]">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg text-white text-[10px] font-bold flex items-center justify-center shrink-0" style={{ background: t.color }}>{t.name.slice(0, 2)}</span>
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-bold truncate">{t.name.split(" ").slice(-1)[0]}</p>
                      <p className={`text-[9.5px] font-bold ${weekHrs > 40 ? "text-danger" : weekHrs > 30 ? "text-warn" : "text-mute"}`}>{faNum(weekHrs)} از ۴۰ ساعت</p>
                    </div>
                  </div>
                  <div className="mt-2"><PBar v={weekHrs} max={40} tone={weekHrs > 40 ? "danger" : weekHrs > 30 ? "warn" : "ok"} /></div>
                </div>
                {week.map((d) => {
                  const jobs = planable.filter((w) => w.technicianId === t.id && w.plannedDay === d);
                  const load = jobs.reduce((a, w) => a + est(w), 0);
                  return (
                    <div key={d} className={`p-1.5 border-s border-line/60 min-h-[86px] ${d === todayIdx ? "bg-accent/[.04]" : ""} ${load > 8 ? "bg-danger/[.05]" : ""}`}>
                      {load > 8 && <p className="text-[8.5px] font-bold text-danger flex items-center gap-1 mb-1"><I n="alert" s={10} />تعارض ظرفیت</p>}
                      <div className="space-y-1">
                        {jobs.map((w) => (
                          <button key={w.id} onClick={() => setSel(w)}
                            className={`w-full text-start rounded-lg px-2 py-1.5 border transition-all hover:shadow-md hover:-translate-y-px ${w.kind === "EM" ? "bg-accent/10 border-accent/25 hover:border-accent/60" : "bg-teal/10 border-teal/25 hover:border-teal/60"}`}>
                            <p className="text-[9.5px] font-bold truncate">{w.title}</p>
                            <p className="text-[8.5px] text-mute mt-0.5 flex items-center gap-1">{faNum(est(w))}س <Badge tone={prioTone(w.priority)}>P{faNum(w.priority)}</Badge></p>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </Card>

      <p className="text-[10.5px] text-mute mt-3 anim-fadeup">ظرفیت روزانه هر تکنسین ۸ ساعت در نظر گرفته شده است — سلول‌های قرمز دارای تعارض هستند. تقویم کاری، شیفت‌ها و استثنائات (تعطیلی/اضافه‌کاری) از مدیریت سامانه قابل تنظیم‌اند.</p>

      {/* chip action modal */}
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel ? <span className="font-mono text-[13px]" dir="ltr">{sel.number}</span> : ""}>
        {sel && (() => {
          const e = eq(s, sel.equipmentId);
          return (
            <div className="space-y-4">
              <div>
                <p className="font-bold text-[14px]">{sel.title}</p>
                <p className="text-[11px] text-mute mt-1">{e?.name} • برنامه فعلی: {fmtDayShort(sel.plannedDay)} • وضعیت: {statusLabel(sel.status)} • ~{faNum(est(sel))} ساعت</p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Btn onClick={() => { setPlannedDay(sel.id, sel.plannedDay - 1); setSel({ ...sel, plannedDay: sel.plannedDay - 1 }); }}><I n="arrow" s={13} />روز قبل</Btn>
                <Btn onClick={() => { setPlannedDay(sel.id, sel.plannedDay + 1); setSel({ ...sel, plannedDay: sel.plannedDay + 1 }); }}><I n="arrow" s={13} className="rotate-180" />روز بعد</Btn>
                <Btn kind="soft" onClick={() => { go("workorders", sel.id); }}><I n="eye" s={13} />جزئیات</Btn>
              </div>
              <div>
                <p className="text-[10.5px] font-bold text-mute mb-2">تخصیص تکنسین</p>
                <div className="grid grid-cols-2 gap-2">
                  {techs.map((t) => (
                    <button key={t.id} onClick={() => { assignTech(sel.id, t.id); setSel({ ...sel, technicianId: t.id }); }}
                      className={`flex items-center gap-2 border rounded-lg px-2.5 py-2 text-[11.5px] font-bold transition-all ${sel.technicianId === t.id ? "border-accent bg-accent/[.07] text-accent" : "border-line hover:border-ink/30"}`}>
                      <span className="w-6 h-6 rounded-md text-white text-[9px] flex items-center justify-center" style={{ background: t.color }}>{t.name.slice(0, 2)}</span>
                      {t.name.split(" ").slice(-1)[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
