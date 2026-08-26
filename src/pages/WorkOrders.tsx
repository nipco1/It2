import { useEffect, useMemo, useState } from "react";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Drawer, Empty, Field, Modal, PageHead, Sel, inputCls, prioTone } from "../lib/ui";
import { faNum, fmtDay, fmtDayFull, fmtDayShort, fmtMoney, relTime, todayJ } from "../lib/jalali";
import { useStore, eq, unit, usr, statusLabel, isOpenWO } from "../state/store";
import { woTone } from "./Dashboard";
import type { WOStatus, WorkOrder } from "../lib/types";

const statusOrder: WOStatus[] = ["registered", "review", "approved", "scheduled", "assigned", "inprogress", "waiting", "test", "complete", "closed"];

export function WorkOrdersPage({ param }: { param?: string }) {
  const { s, user, go } = useStore();
  const [kind, setKind] = useState<"all" | "EM" | "PM">("all");
  const [fStatus, setFStatus] = useState("");
  const [fPrio, setFPrio] = useState("");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(param || null);
  useEffect(() => { if (param) setOpenId(param); }, [param]);

  const scoped = useMemo(() => {
    if (user!.role === "requester") return s.workOrders.filter((w) => w.requesterId === user!.id || w.unitId === user!.unitId);
    if (user!.role === "technician") return s.workOrders.filter((w) => w.technicianId === user!.id || w.unitId === user!.unitId);
    return s.workOrders;
  }, [s, user]);

  const list = useMemo(() => scoped.filter((w) => {
    if (kind !== "all" && w.kind !== kind) return false;
    if (fStatus && w.status !== fStatus) return false;
    if (fPrio && w.priority !== +fPrio) return false;
    if (q) {
      const e = eq(s, w.equipmentId);
      const t = `${w.number} ${w.title} ${e?.name || ""}`.toLowerCase();
      if (!t.includes(q.toLowerCase())) return false;
    }
    return true;
  }).sort((a, b) => b.createdAt - a.createdAt), [scoped, kind, fStatus, fPrio, q, s]);

  const counts = { all: scoped.length, em: scoped.filter((w) => w.kind === "EM").length, pm: scoped.filter((w) => w.kind === "PM").length, open: scoped.filter(isOpenWO).length };

  return (
    <div>
      <PageHead title="دستورکارهای نگهداری و تعمیرات" sub={`${faNum(counts.open)} دستورکار باز • گردش کار پویا بر اساس نقش`}>
        <Btn kind="primary" onClick={() => go("newrequest")}><I n="plus" s={14} />درخواست جدید</Btn>
      </PageHead>

      <div className="flex flex-wrap items-center gap-2 mb-4 anim-fadeup">
        {([["all", `همه (${faNum(counts.all)})`], ["EM", `تعمیرات اضطراری (${faNum(counts.em)})`], ["PM", `نت پیشگیرانه (${faNum(counts.pm)})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k as typeof kind)}
            className={`px-3.5 py-2 rounded-lg text-[12px] font-bold border transition-all ${kind === k ? "bg-ink text-paper border-ink shadow-sm" : "bg-card border-line text-ink-soft hover:border-ink/30"}`}>{l}</button>
        ))}
        <div className="flex-1" />
        <div className="relative w-[220px]">
          <span className="absolute inset-y-0 start-3 flex items-center text-mute"><I n="search" s={14} /></span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی شماره یا عنوان…" className={`${inputCls} ps-8`} />
        </div>
        <div className="w-[130px]"><Sel value={fStatus} onChange={setFStatus} placeholder="وضعیت" options={statusOrder.map((st) => ({ v: st, l: statusLabel(st) }))} /></div>
        <div className="w-[110px]"><Sel value={fPrio} onChange={setFPrio} placeholder="اولویت" options={[1, 2, 3, 4].map((p) => ({ v: String(p), l: `اولویت ${faNum(p)}` }))} /></div>
      </div>

      <Card pad={false} className="anim-fadeup">
        {list.length === 0 ? <Empty title="دستورکاری یافت نشد" desc="فیلترها را تغییر دهید یا درخواست جدید ثبت کنید." action={<Btn kind="primary" sm onClick={() => go("newrequest")}><I n="plus" s={13} />ثبت درخواست</Btn>} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="text-[10.5px] text-mute bg-ink/[.03]">
                  <th className="text-start font-bold px-4 py-2.5">شماره</th>
                  <th className="text-start font-bold px-2 py-2.5">نوع</th>
                  <th className="text-start font-bold px-2 py-2.5">عنوان</th>
                  <th className="text-start font-bold px-2 py-2.5">تجهیز</th>
                  <th className="text-start font-bold px-2 py-2.5">اولویت</th>
                  <th className="text-start font-bold px-2 py-2.5">تکنسین</th>
                  <th className="text-start font-bold px-2 py-2.5">برنامه</th>
                  <th className="text-start font-bold px-2 py-2.5">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {list.map((w) => {
                  const e = eq(s, w.equipmentId);
                  const t = usr(s, w.technicianId);
                  return (
                    <tr key={w.id} onClick={() => setOpenId(w.id)} className="border-t border-line/70 hover:bg-accent/[.04] cursor-pointer transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-mono text-[11px] text-teal" dir="ltr">{w.number}</span>
                        {w.pendingSync && <Badge tone="warn">در صف Sync</Badge>}
                      </td>
                      <td className="px-2 py-3"><Badge tone={w.kind === "EM" ? "accent" : "teal"}>{w.kind}</Badge></td>
                      <td className="px-2 py-3 font-bold max-w-[240px] truncate">{w.title}</td>
                      <td className="px-2 py-3 text-mute whitespace-nowrap max-w-[160px] truncate">{e?.name}</td>
                      <td className="px-2 py-3"><Badge tone={prioTone(w.priority)}>P{faNum(w.priority)}</Badge></td>
                      <td className="px-2 py-3 whitespace-nowrap">{t ? (
                        <span className="inline-flex items-center gap-1.5"><span className="w-5 h-5 rounded-md text-white text-[9px] font-bold flex items-center justify-center" style={{ background: t.color }}>{t.name.slice(0, 2)}</span>{t.name.split(" ").slice(-1)[0]}</span>
                      ) : <span className="text-mute">—</span>}</td>
                      <td className="px-2 py-3 text-mute whitespace-nowrap">{fmtDayShort(w.plannedDay)}</td>
                      <td className="px-2 py-3"><Badge tone={woTone(w.status)} dot>{statusLabel(w.status)}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <WODrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

/* ── Work Order drawer with workflow actions ── */
export function WODrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { s, user, advanceWO, assignTech, issuePart, go, mutate } = useStore();
  const [waitModal, setWaitModal] = useState(false);
  const [notDoneModal, setNotDoneModal] = useState(false);
  const [assignModal, setAssignModal] = useState(false);
  const [closeModal, setCloseModal] = useState(false);
  const [sat, setSat] = useState(3);
  const [reason, setReason] = useState("");
  const [addPart, setAddPart] = useState("");

  const w = s.workOrders.find((x) => x.id === id) || null;
  if (!w) return null;
  const e = eq(s, w.equipmentId);
  const t = usr(s, w.technicianId);
  const req = usr(s, w.requesterId);
  const isTech = user!.role === "technician";
  const canSeeCost = user!.role !== "technician";

  const A = ({ to, label, icon, kind = "ghost" as const, modal }: { to?: WOStatus; label: string; icon: string; kind?: "primary" | "ghost" | "soft" | "danger"; modal?: () => void }) => (
    <Btn sm kind={kind} onClick={() => (modal ? modal() : to && advanceWO(w.id, to))}><I n={icon} s={13} />{label}</Btn>
  );

  const totalCost = w.costParts + w.costLabor + w.costContractor;

  return (
    <Drawer open onClose={onClose} title={<span className="flex items-center gap-2"><Badge tone={w.kind === "EM" ? "accent" : "teal"}>{w.kind}</Badge><span className="font-mono text-[13px]" dir="ltr">{w.number}</span>{w.pendingSync && <Badge tone="warn" dot>در صف همگام‌سازی</Badge>}</span>}>
      <div className="space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={woTone(w.status)} dot>{statusLabel(w.status)}</Badge>
            <Badge tone={prioTone(w.priority)}>اولویت {faNum(w.priority)}</Badge>
            <Badge tone="neutral">SLA: {faNum(w.slaHours)} ساعت</Badge>
            {w.failureType && <Badge tone="neutral">{w.failureType}</Badge>}
          </div>
          <h2 className="font-display text-[20px] leading-8 mt-2.5">{w.title}</h2>
          <p className="text-[12px] text-ink-soft leading-6 mt-2 whitespace-pre-line">{w.description}</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
          <InfoBox l="تجهیز" v={e?.name || "—"} sub={e?.code} onGo={() => go("equipment-detail", w.equipmentId)} />
          <InfoBox l="واحد متقاضی" v={unit(s, w.unitId)?.name || "—"} />
          <InfoBox l="درخواست‌دهنده" v={req?.name || "—"} />
          <InfoBox l="تکنسین" v={t?.name || "تخصیص نیافته"} />
          <InfoBox l="تاریخ ایجاد" v={fmtDay(w.createdAt)} />
          <InfoBox l="برنامه اجرا" v={fmtDayFull(w.plannedDay)} />
          <InfoBox l="توقف" v={w.downtimeMin ? `${faNum(w.downtimeMin)} دقیقه` : "—"} />
          <InfoBox l="نفرساعت" v={w.manHours ? `${faNum(w.manHours)}` : "—"} />
        </div>

        {w.waitingReason && w.status === "waiting" && (
          <div className="flex items-center gap-2 bg-warn/8 border border-warn/25 rounded-lg px-3 py-2.5 text-warn text-[11.5px] font-bold"><I n="clock" s={15} />در انتظار: {w.waitingReason}</div>
        )}

        {/* workflow actions — hidden for requester (role-based) */}
        {user!.role !== "requester" && <div className="bg-ink/[.03] border border-line rounded-xl p-3.5">
          <p className="text-[10.5px] font-bold text-mute mb-2.5">گردش کار — مرحله بعدی</p>
          <div className="flex flex-wrap gap-2">
            {w.status === "registered" && <A to="review" label="بررسی فنی" icon="eye" kind="primary" />}
            {w.status === "review" && <><A to="approved" label="تأیید" icon="check" kind="primary" /><A to="cancelled" label="رد / لغو" icon="x" kind="danger" /></>}
            {w.status === "approved" && <><A to="scheduled" label="زمان‌بندی" icon="cal" kind="primary" /><A label="انجام نشد…" icon="alert" modal={() => setNotDoneModal(true)} /></>}
            {w.status === "scheduled" && <><A label="تخصیص تکنسین" icon="user" kind="primary" modal={() => setAssignModal(true)} /><A label="انجام نشد…" icon="alert" modal={() => setNotDoneModal(true)} /></>}
            {w.status === "assigned" && <A to="inprogress" label="شروع کار" icon="play" kind="primary" />}
            {w.status === "inprogress" && <><A label="توقف / انتظار…" icon="pause" modal={() => setWaitModal(true)} /><A to="test" label="پایان تعمیر → تست" icon="gauge" kind="primary" /></>}
            {w.status === "waiting" && <A to="inprogress" label="ادامه کار" icon="play" kind="primary" />}
            {w.status === "test" && <A to="complete" label="تأیید تست و تکمیل" icon="check" kind="primary" />}
            {w.status === "complete" && <A label="بستن با ثبت رضایت" icon="star" kind="primary" modal={() => setCloseModal(true)} />}
            {["closed", "cancelled", "notdone"].includes(w.status) && <p className="text-[11.5px] text-mute font-semibold">این دستورکار به پایان چرخه رسیده است.{w.status === "notdone" && w.waitingReason && ` علت: ${w.waitingReason}`}</p>}
          </div>
        </div>}

        {/* parts */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-bold text-mute">قطعات دستورکار</p>
            {!["closed", "cancelled"].includes(w.status) && (
              <div className="flex gap-1.5">
                <select value={addPart} onChange={(ev) => setAddPart(ev.target.value)} className={`${inputCls} !w-[170px] !py-1 !text-[11px]`}>
                  <option value="">افزودن قطعه…</option>
                  {s.parts.map((p) => <option key={p.id} value={p.id}>{p.name} (موجودی {p.stock})</option>)}
                </select>
                <Btn sm disabled={!addPart} onClick={() => { const p = s.parts.find((x) => x.id === addPart); if (!p) return; mutate((st) => ({ ...st, workOrders: st.workOrders.map((x) => (x.id === w.id ? { ...x, parts: [...x.parts, { partId: p.id, qty: 1, issued: false }] } : x)) })); setAddPart(""); }}><I n="plus" s={12} /></Btn>
              </div>
            )}
          </div>
          {w.parts.length === 0 ? <p className="text-[11px] text-mute bg-ink/[.03] rounded-lg px-3 py-2.5 border border-dashed border-line">قطعه‌ای ثبت نشده — در صورت نیاز از فهرست بالا اضافه کنید. کمبود قطعه مانع ادامه کار نمی‌شود (فقط هشدار).</p> : (
            <div className="border border-line rounded-xl overflow-hidden">
              {w.parts.map((wp) => {
                const p = s.parts.find((x) => x.id === wp.partId);
                if (!p) return null;
                const short = p.stock < wp.qty && !wp.issued;
                return (
                  <div key={wp.partId} className="flex items-center gap-2.5 px-3 py-2.5 border-t border-line/70 first:border-t-0">
                    <I n="box" s={15} className="text-mute" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-bold truncate">{p.name}</p>
                      <p className="text-[10px] text-mute font-mono" dir="ltr">{p.code} • موجودی {p.stock} {p.uom}</p>
                    </div>
                    <span className="text-[11px] font-bold">{faNum(wp.qty)} {p.uom}</span>
                    {short && <Badge tone="warn" dot>کسری</Badge>}
                    {wp.issued ? <Badge tone="ok" dot>حواله شد</Badge> :
                      <Btn sm kind="soft" onClick={() => issuePart(wp.partId, wp.qty, w.id)}><I n="check" s={12} />حواله</Btn>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* cost — field-level permission */}
        <div className="grid grid-cols-3 gap-2.5">
          {canSeeCost ? (
            <>
              <CostBox l="قطعات" v={w.costParts} />
              <CostBox l="نفرساعت" v={w.costLabor} />
              <CostBox l="پیمانکار" v={w.costContractor} />
              <div className="col-span-3 flex items-center justify-between bg-ink text-paper rounded-xl px-4 py-3">
                <span className="text-[11.5px] font-bold">جمع هزینه</span>
                <span className="font-display text-[19px]">{faNum(totalCost.toLocaleString("en-US"))} <span className="text-[10px] font-body">ریال</span></span>
              </div>
            </>
          ) : (
            <div className="col-span-3 flex items-center gap-2.5 bg-ink/[.04] border border-dashed border-line rounded-xl px-4 py-3 text-mute text-[11.5px] font-semibold">
              <I n="lock" s={16} />نمایش هزینه برای نقش تکنسین محدود شده است (Field-Level Permission).
            </div>
          )}
        </div>

        {/* history */}
        <div>
          <p className="text-[11px] font-bold text-mute mb-2">گردش وضعیت‌ها (Audit Trail)</p>
          <div className="relative ps-4">
            <span className="absolute inset-y-1 start-[5px] w-px bg-line" />
            {[...w.history].reverse().map((h, i) => (
              <div key={i} className="relative pb-3.5 last:pb-0">
                <span className={`absolute -start-4 top-1 w-[11px] h-[11px] rounded-full border-2 ${i === 0 ? "bg-accent border-accent" : "bg-card border-line"}`} />
                <p className="text-[12px] font-bold">{h.status}</p>
                <p className="text-[10px] text-mute mt-0.5">{h.by} • {relTime(h.at)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* modals */}
      <Modal open={waitModal} onClose={() => setWaitModal(false)} title="ثبت توقف / انتظار">
        <Field label="دلیل انتظار" req>
          <Sel value={reason} onChange={setReason} placeholder="انتخاب کنید…" options={s.settings.waitingCauses.map((c) => ({ v: c, l: c }))} />
        </Field>
        <p className="text-[10.5px] text-mute mt-2 leading-5">زمان انتظار در گزارش Waiting و SLA ثبت می‌شود؛ دلایل کاملاً پویا و از مدیریت قابل ویرایش‌اند.</p>
        <Btn kind="primary" className="w-full mt-4" disabled={!reason} onClick={() => { advanceWO(w.id, "waiting", { reason }); setWaitModal(false); setReason(""); }}><I n="pause" s={14} />ثبت انتظار</Btn>
      </Modal>

      <Modal open={notDoneModal} onClose={() => setNotDoneModal(false)} title="ثبت علت انجام نشدن PM">
        <Field label="علت" req hint="طبق قانون سامانه، ثبت علت برای PM انجام‌نشده الزامی است.">
          <Sel value={reason} onChange={setReason} placeholder="انتخاب کنید…" options={s.settings.notDoneCauses.map((c) => ({ v: c, l: c }))} />
        </Field>
        <Btn kind="danger" className="w-full mt-4" disabled={!reason} onClick={() => { advanceWO(w.id, "notdone", { reason }); setNotDoneModal(false); setReason(""); }}><I n="alert" s={14} />ثبت انجام نشد</Btn>
      </Modal>

      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="تخصیص تکنسین (Skill Matching)">
        <div className="space-y-2">
          {s.users.filter((u) => u.role === "technician").map((u) => {
            const load = s.workOrders.filter((x) => x.technicianId === u.id && isOpenWO(x)).length;
            return (
              <button key={u.id} onClick={() => { assignTech(w.id, u.id); setAssignModal(false); }}
                className="w-full flex items-center gap-3 border border-line rounded-xl px-3.5 py-3 hover:border-accent hover:bg-accent/[.04] transition-all text-start">
                <span className="w-9 h-9 rounded-lg text-white text-[12px] font-bold flex items-center justify-center" style={{ background: u.color }}>{u.name.slice(0, 2)}</span>
                <span className="flex-1">
                  <span className="block text-[12.5px] font-bold">{u.name}</span>
                  <span className="block text-[10.5px] text-mute">{u.position} • {unit(s, u.unitId)?.name}</span>
                </span>
                <Badge tone={load > 3 ? "warn" : "ok"}>{faNum(load)} کار باز</Badge>
              </button>
            );
          })}
        </div>
      </Modal>

      <Modal open={closeModal} onClose={() => setCloseModal(false)} title="بستن دستورکار و ثبت رضایت متقاضی">
        <p className="text-[12px] text-ink-soft leading-6 mb-4">در صورت فعال بودن قانون رضایت متقاضی، نتیجه را ثبت کنید:</p>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[{ v: 3, l: "راضی", i: "check", c: "border-ok text-ok" }, { v: 2, l: "نسبتاً راضی", i: "clock", c: "border-warn text-warn" }, { v: 1, l: "ناراضی", i: "x", c: "border-danger text-danger" }].map((o) => (
            <button key={o.v} onClick={() => setSat(o.v)} className={`rounded-xl border-2 py-3 text-[11.5px] font-bold transition-all flex flex-col items-center gap-1.5 ${sat === o.v ? `${o.c} bg-ink/[.03]` : "border-line text-mute hover:border-ink/25"}`}>
              <I n={o.i} s={18} />{o.l}
            </button>
          ))}
        </div>
        {sat === 1 && <Field label="دلیل عدم رضایت" req><input className={inputCls} placeholder="شرح نارضایتی…" /></Field>}
        <Btn kind="primary" className="w-full mt-4" onClick={() => { advanceWO(w.id, "closed", { satisfaction: sat }); setCloseModal(false); }}><I n="check" s={14} />بستن دستورکار</Btn>
      </Modal>
    </Drawer>
  );
}

const InfoBox = ({ l, v, sub, onGo }: { l: string; v: string; sub?: string; onGo?: () => void }) => (
  <div className="bg-card border border-line rounded-lg px-3 py-2.5">
    <p className="text-[9.5px] font-bold text-mute">{l}</p>
    {onGo ? <button onClick={onGo} className="text-[12px] font-bold text-teal hover:underline truncate block max-w-full">{v}</button> : <p className="text-[12px] font-bold truncate">{v}</p>}
    {sub && <p className="text-[9.5px] text-mute font-mono" dir="ltr">{sub}</p>}
  </div>
);

const CostBox = ({ l, v }: { l: string; v: number }) => (
  <div className="bg-card border border-line rounded-xl px-3 py-2.5 text-center">
    <p className="text-[9.5px] font-bold text-mute">{l}</p>
    <p className="font-display text-[16px] mt-0.5">{v ? fmtMoney(v) : "—"}</p>
  </div>
);

/* ── New Request page ── */
export function NewRequestPage({ param }: { param?: string }) {
  const { s, user, createEM, go, online } = useStore();
  const [eqId, setEqId] = useState(param || "");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [ftype, setFtype] = useState("خرابی مکانیکی");
  const [prio, setPrio] = useState(2);
  const [okWo, setOkWo] = useState<WorkOrder | null>(null);
  const [eqQ, setEqQ] = useState("");

  const eqOptions = useMemo(() => s.equipment.filter((e) => !eqQ || e.name.includes(eqQ) || e.code.toLowerCase().includes(eqQ.toLowerCase())), [s, eqQ]);
  const selEq = eq(s, eqId);
  const selUnit = selEq ? unit(s, selEq.unitId) : null;

  const previewNum = useMemo(() => {
    if (!selUnit) return "—";
    const cfg = s.settings.numbering;
    const jy = todayJ().jy;
    const ps: string[] = [];
    if (cfg.useCompany) ps.push(cfg.companyCode);
    if (cfg.useUnit) ps.push(selUnit.code);
    if (cfg.useYear) ps.push(String(jy));
    return [...ps, String(selUnit.counter + 1).padStart(cfg.counterLength, "0")].join(cfg.separator);
  }, [selUnit, s.settings.numbering]);

  if (okWo) {
    return (
      <div className="max-w-lg mx-auto pt-10 anim-pop">
        <Card className="text-center py-10">
          <span className="w-16 h-16 mx-auto rounded-2xl bg-ok/10 text-ok flex items-center justify-center"><I n="check" s={30} /></span>
          <h2 className="font-display text-[24px] mt-4">درخواست ثبت شد</h2>
          <p className="text-[12.5px] text-mute mt-2 leading-6">
            {okWo.pendingSync ? "درخواست در صف همگام‌سازی قرار گرفت؛ شماره نهایی پس از اتصال تخصیص می‌یابد." : <>شماره درخواست: <b className="font-mono text-teal" dir="ltr">{okWo.number}</b></>}
          </p>
          <p className="text-[11px] text-mute mt-1">واحد نت پس از بررسی، اولویت و زمان‌بندی را اعلام می‌کند. از طریق اعلان‌ها باخبر می‌شوید.</p>
          <div className="flex justify-center gap-2 mt-6">
            <Btn onClick={() => { setOkWo(null); setTitle(""); setDesc(""); setEqId(""); }}>درخواست دیگر</Btn>
            <Btn kind="primary" onClick={() => go("workorders", okWo.id)}>پیگیری درخواست</Btn>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <PageHead title="ثبت درخواست تعمیر (EM)" sub="اطلاعات هویتی شما و واحد به‌صورت خودکار تکمیل می‌شود — فقط موارد ضروری را وارد کنید." />

      {!online && (
        <div className="flex items-center gap-2.5 bg-warn/8 border border-warn/30 text-warn rounded-xl px-4 py-3 mb-4 text-[12px] font-bold anim-fadeup">
          <I n="wifioff" s={17} />اتصال قطع است — درخواست با وضعیت «در صف همگام‌سازی» ثبت و شماره یکتا پس از اتصال، بدون تکرار، تخصیص می‌یابد.
        </div>
      )}

      <Card className="anim-fadeup">
        <div className="space-y-4">
          <Field label="تجهیز موضوع خرابی" req hint="با تایپ، فهرست فیلتر می‌شود — یا از اسکن QR در صفحه تجهیز استفاده کنید.">
            <input value={eqQ} onChange={(e) => setEqQ(e.target.value)} placeholder="جستجوی تجهیز…" className={`${inputCls} mb-2`} />
            <div className="grid sm:grid-cols-2 gap-2 max-h-[220px] overflow-auto scroll-thin pe-1">
              {eqOptions.map((e) => (
                <button key={e.id} onClick={() => setEqId(e.id)}
                  className={`text-start border rounded-lg px-3 py-2.5 transition-all ${eqId === e.id ? "border-accent bg-accent/[.06] ring-2 ring-accent/15" : "border-line hover:border-ink/25"}`}>
                  <p className="text-[12px] font-bold truncate">{e.name}</p>
                  <p className="text-[10px] text-mute mt-0.5 font-mono" dir="ltr">{e.code}</p>
                </button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <AutoBox l="درخواست‌دهنده" v={user!.name} />
            <AutoBox l="واحد" v={selUnit?.name || unit(s, user!.unitId)?.name || "—"} />
            <AutoBox l="تاریخ" v={fmtDayFull(0)} />
            <AutoBox l="پیش‌شماره درخواست" v={online ? previewNum : "PENDING-SYNC"} mono />
          </div>

          <Field label="عنوان خرابی" req><input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً صدای غیرعادی از گیربکس" /></Field>
          <Field label="شرح و علائم" req><textarea className={`${inputCls} h-24 resize-none`} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="چه اتفاقی افتاده؟ از کی شروع شده؟ شرایط هنگام بروز…" /></Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="نوع خرابی"><Sel value={ftype} onChange={setFtype} options={["خرابی مکانیکی", "خرابی برقی", "خرابی سنسور", "نشتی", "لرزش غیرعادی", "افت فشار", "خرابی مشعل", "خطای اندازه‌گیری", "سایر"].map((x) => ({ v: x, l: x }))} /></Field>
            <Field label="اولویت پیشنهادی" req>
              <div className="grid grid-cols-4 gap-1.5">
                {[{ v: 1, l: "بحرانی", c: "danger" }, { v: 2, l: "بالا", c: "warn" }, { v: 3, l: "متوسط", c: "info" }, { v: 4, l: "کم", c: "neutral" }].map((p) => (
                  <button key={p.v} onClick={() => setPrio(p.v)}
                    className={`rounded-lg border py-2 text-[11px] font-bold transition-all ${prio === p.v ? p.c === "danger" ? "border-danger bg-danger/10 text-danger" : p.c === "warn" ? "border-warn bg-warn/10 text-warn" : p.c === "info" ? "border-info bg-info/10 text-info" : "border-ink bg-ink/8 text-ink" : "border-line text-mute hover:border-ink/25"}`}>{p.l}</button>
                ))}
              </div>
            </Field>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-line">
            <p className="text-[10.5px] text-mute max-w-[300px] leading-5">شماره‌گذاری توسط Numbering Engine سمت سرور، یکتا و Transaction-Safe انجام می‌شود.</p>
            <Btn kind="primary" disabled={!eqId || !title.trim() || !desc.trim()} onClick={() => setOkWo(createEM({ equipmentId: eqId, title: title.trim(), description: desc.trim(), priority: prio, failureType: ftype }))}>
              <I n="send" s={15} />ثبت درخواست
            </Btn>
          </div>
        </div>
      </Card>
    </div>
  );
}

const AutoBox = ({ l, v, mono }: { l: string; v: string; mono?: boolean }) => (
  <div className="bg-ink/[.04] border border-dashed border-line rounded-lg px-3 py-2">
    <p className="text-[9px] font-bold text-mute">{l} <span className="text-teal">(خودکار)</span></p>
    <p className={`text-[11.5px] font-bold mt-0.5 truncate ${mono ? "font-mono" : ""}`} dir={mono ? "ltr" : undefined}>{v}</p>
  </div>
);
