import { useMemo, useState, type ReactNode } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, Legend } from "recharts";
import { I } from "../lib/icons";
import { Badge, Btn, Card, CountUp, Empty, Spark, Bar as PBar, SectionTitle, prioTone } from "../lib/ui";
import { faNum, fmtDayShort, relTime } from "../lib/jalali";
import { useStore, eq, unit, usr, isOpenWO, statusLabel } from "../state/store";

const WO_STATUS_TONE: Record<string, "ok" | "warn" | "danger" | "info" | "neutral" | "accent" | "teal"> = {
  registered: "neutral", review: "info", approved: "teal", scheduled: "teal", assigned: "accent",
  inprogress: "accent", waiting: "warn", test: "info", complete: "ok", closed: "ok", cancelled: "neutral", notdone: "danger",
};
export const woTone = (s: string) => WO_STATUS_TONE[s] || "neutral";

function Widget({ id, title, children, wide, onEdit, editing }: { id: string; title: string; children: ReactNode; wide?: boolean; onEdit: (id: string) => void; editing: boolean }) {
  const { hiddenWidgets } = useStore();
  if (hiddenWidgets.includes(id)) return null;
  return (
    <Card className={`relative anim-fadeup group/w ${wide ? "xl:col-span-2" : ""}`} pad={false}>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
        <h3 className="font-display text-[14.5px] text-ink">{title}</h3>
        {editing && (
          <button onClick={() => onEdit(id)} title="پنهان کردن ویجت" className="p-1 rounded-md bg-danger/10 text-danger hover:bg-danger/20 transition-colors"><I n="x" s={13} /></button>
        )}
      </div>
      <div className="px-4 pb-4">{children}</div>
    </Card>
  );
}

export default function Dashboard() {
  const { s, user, go, hiddenWidgets, toggleWidget, advanceWO } = useStore();
  const [editing, setEditing] = useState(false);
  const role = user!.role;

  const d = useMemo(() => {
    const wos = s.workOrders;
    const open = wos.filter(isOpenWO);
    const emOpen = open.filter((w) => w.kind === "EM");
    const pmOpen = open.filter((w) => w.kind === "PM");
    const closedEM = wos.filter((w) => w.kind === "EM" && (w.status === "closed" || w.status === "complete"));
    const closedPM = wos.filter((w) => w.kind === "PM" && w.status === "closed");
    const notDone = wos.filter((w) => w.status === "notdone").length;
    const pmOverdue = s.pmDefs.filter((p) => p.nextDue < 0).length;
    const pmDue = s.pmDefs.filter((p) => p.nextDue >= 0 && p.nextDue <= 3).length;
    const downtime30 = closedEM.filter((w) => w.createdAt >= -30).reduce((a, w) => a + w.downtimeMin, 0);
    const nEq = s.equipment.length;
    const availability = Math.max(0, 100 - (downtime30 / (nEq * 30 * 24 * 60)) * 100);
    const mttr = closedEM.length ? closedEM.reduce((a, w) => a + w.downtimeMin, 0) / closedEM.length / 60 : 0;
    const failures30 = closedEM.filter((w) => w.createdAt >= -30).length;
    const mtbf = failures30 ? (nEq * 30 * 24) / failures30 : 0;
    const pmCompliance = closedPM.length + notDone + pmOverdue > 0 ? (closedPM.length / (closedPM.length + notDone + pmOverdue)) * 100 : 100;
    const cost = { parts: wos.reduce((a, w) => a + w.costParts, 0), labor: wos.reduce((a, w) => a + w.costLabor, 0), contractor: wos.reduce((a, w) => a + w.costContractor, 0) };
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const from = -56 + i * 7, to = from + 7;
      return {
        w: fmtDayShort(from).split(" ")[0],
        em: wos.filter((w) => w.kind === "EM" && w.createdAt >= from && w.createdAt < to).length,
        pm: wos.filter((w) => w.kind === "PM" && w.createdAt >= from && w.createdAt < to).length,
      };
    });
    const aging = [
      { l: "۰ تا ۷ روز", v: open.filter((w) => w.createdAt >= -7).length, c: "#0b7285" },
      { l: "۸ تا ۳۰ روز", v: open.filter((w) => w.createdAt < -7 && w.createdAt >= -30).length, c: "#e67700" },
      { l: "۳۱ تا ۹۰ روز", v: open.filter((w) => w.createdAt < -30).length, c: "#c92a2a" },
    ];
    return { open, emOpen, pmOpen, closedEM, pmOverdue, pmDue, availability, mttr, mtbf, pmCompliance, cost, weeks, aging, downtime30 };
  }, [s]);

  const pmQueue = useMemo(() => [...s.pmDefs].sort((a, b) => a.nextDue - b.nextDue).slice(0, 6), [s]);
  const critEq = useMemo(() => s.equipment.filter((e) => e.criticality === "A"), [s]);
  const lowParts = useMemo(() => s.parts.filter((p) => p.stock < p.min), [s]);
  const pie = [
    { name: "قطعات", value: d.cost.parts / 1000000, color: "#e8590c" },
    { name: "نفرساعت", value: d.cost.labor / 1000000, color: "#0b7285" },
    { name: "پیمانکار", value: d.cost.contractor / 1000000, color: "#5f3dc4" },
  ];

  const myWork = s.workOrders.filter((w) => w.technicianId === user!.id && isOpenWO(w));
  const myReqs = s.workOrders.filter((w) => w.requesterId === user!.id);
  const unassigned = d.open.filter((w) => !w.technicianId && ["scheduled", "approved"].includes(w.status));

  const KPI = ({ id, label, value, suffix, icon, tone, spark, sparkColor, sub }: { id: string; label: string; value: number; suffix?: string; icon: string; tone: string; spark?: number[]; sparkColor?: string; sub?: string }) => (
    <Card className="anim-fadeup hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10.5px] font-bold text-mute">{label}</p>
          <p className={`font-display text-[30px] leading-9 mt-1 ${tone}`}><CountUp to={value} suffix={suffix || ""} /></p>
          {sub && <p className="text-[10px] text-mute mt-0.5">{sub}</p>}
        </div>
        <span className="w-9 h-9 rounded-lg bg-ink/5 border border-line flex items-center justify-center text-ink-soft"><I n={icon} s={17} /></span>
      </div>
      {spark && <div className="mt-2 -mb-1"><Spark data={spark} color={sparkColor || "#e8590c"} w={150} h={30} /></div>}
    </Card>
  );

  const WoRow = ({ w, actions }: { w: (typeof s.workOrders)[number]; actions?: ReactNode }) => {
    const e = eq(s, w.equipmentId);
    return (
      <div className="flex items-center gap-3 py-2.5 border-b border-line/70 last:border-0 group">
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${w.kind === "EM" ? "bg-accent/10 text-accent" : "bg-teal/10 text-teal"}`}><I n={w.kind === "EM" ? "bolt" : "shield"} s={15} /></span>
        <button onClick={() => go("workorders", w.id)} className="flex-1 min-w-0 text-start">
          <p className="text-[12px] font-bold text-ink truncate group-hover:text-accent transition-colors">{w.title}</p>
          <p className="text-[10.5px] text-mute mt-0.5 truncate">{e?.name} • <span className="font-mono" dir="ltr">{w.number}</span> • {fmtDayShort(w.plannedDay)}</p>
        </button>
        <Badge tone={prioTone(w.priority)}>اولویت {faNum(w.priority)}</Badge>
        <Badge tone={woTone(w.status)} dot>{statusLabel(w.status)}</Badge>
        {actions}
      </div>
    );
  };

  const hiddenCount = hiddenWidgets.length;

  return (
    <div>
      {/* greeting + layout controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 anim-fadeup">
        <div>
          <h1 className="font-display text-[26px] leading-8">سلام، {user!.name.split(" ")[0] === "مهندس" ? user!.name : user!.name.split(" ")[0]}</h1>
          <p className="text-[12px] text-mute mt-1">
            {role === "manager" && "نمای تحلیلی نت — شاخص‌های کلیدی، ریسک‌ها و وضعیت زنده کارخانه"}
            {role === "planner" && "صف PM، ظرفیت تکنسین‌ها و تعارض‌های برنامه این هفته"}
            {role === "technician" && "کارهای امروز شما — شروع، انتظار و تکمیل با یک کلیک"}
            {role === "requester" && "درخواست‌های شما و وضعیت پیشروی آن‌ها"}
            {role === "admin" && "نمای کامل سامانه — همه شاخص‌ها و هشدارها"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hiddenCount > 0 && <Btn sm onClick={() => hiddenWidgets.forEach(toggleWidget)}><I n="sync" s={13} />بازنشانی چیدمان</Btn>}
          <Btn sm kind={editing ? "primary" : "ghost"} onClick={() => setEditing(!editing)}><I n="edit" s={13} />{editing ? "پایان ویرایش" : "ویرایش داشبورد"}</Btn>
          <Btn sm kind="primary" onClick={() => go("newrequest")}><I n="plus" s={13} />درخواست جدید</Btn>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
        <KPI id="k1" label="دسترس‌پذیری (۳۰ روز)" value={+d.availability.toFixed(1)} suffix="٪" icon="gauge" tone="text-ok" spark={[96, 97.5, 95.8, 98.1, 97.2, 98.6, +d.availability.toFixed(1)]} sparkColor="#2b8a3e" sub="MTBF/MTBF+MTTR" />
        <KPI id="k2" label="MTTR" value={+d.mttr.toFixed(1)} suffix=" ساعت" icon="clock" tone="text-accent" spark={[6.2, 5.1, 7.3, 4.8, 5.6, 4.2, +d.mttr.toFixed(1)]} sparkColor="#e8590c" sub="میانگین زمان تعمیر" />
        <KPI id="k3" label="MTBF" value={Math.round(d.mtbf)} suffix=" ساعت" icon="shield" tone="text-teal" spark={[380, 410, 395, 460, 500, 540, Math.round(d.mtbf)]} sparkColor="#0b7285" sub="میانگین فاصله خرابی" />
        <KPI id="k4" label="انطباق PM" value={Math.round(d.pmCompliance)} suffix="٪" icon="check" tone="text-info" sub={`${faNum(s.pmDefs.length)} برنامه فعال`} />
        <KPI id="k5" label="EM باز" value={d.emOpen.length} icon="bolt" tone="text-danger" sub={`${faNum(d.emOpen.filter((w) => w.priority === 1).length)} بحرانی`} />
        <KPI id="k6" label="توقف (۳۰ روز)" value={Math.round(d.downtime30 / 60)} suffix=" ساعت" icon="alert" tone="text-warn" sub="برنامه‌ریزی‌نشده" />
      </div>

      {(role === "manager" || role === "admin" || role === "planner") && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
          <Widget id="w-pmqueue" title="صف PM — سررسید و معوق" onEdit={toggleWidget} editing={editing}>
            {pmQueue.map((p) => {
              const e = eq(s, p.equipmentId);
              return (
                <div key={p.id} className="flex items-center gap-2.5 py-2 border-b border-line/70 last:border-0">
                  <span className={`w-1.5 h-8 rounded-full ${p.nextDue < 0 ? "bg-danger" : p.nextDue <= 1 ? "bg-warn" : "bg-ok/60"}`} />
                  <button onClick={() => go("equipment-detail", p.equipmentId)} className="flex-1 min-w-0 text-start">
                    <p className="text-[12px] font-bold truncate hover:text-accent transition-colors">{p.name}</p>
                    <p className="text-[10.5px] text-mute truncate">{e?.name} • {p.cycle}</p>
                  </button>
                  <Badge tone={p.nextDue < 0 ? "danger" : p.nextDue <= 1 ? "warn" : "ok"}>
                    {p.nextDue < 0 ? `${faNum(-p.nextDue)} روز معوق` : p.nextDue === 0 ? "امروز" : `${faNum(p.nextDue)} روز دیگر`}
                  </Badge>
                </div>
              );
            })}
          </Widget>

          <Widget id="w-chart" title="روند ۸ هفته — EM در برابر PM" wide onEdit={toggleWidget} editing={editing}>
            <div dir="ltr" className="h-[218px]">
              <ResponsiveContainer>
                <BarChart data={d.weeks} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                  <XAxis dataKey="w" tick={{ fontSize: 10, fill: "#8a94a3", fontFamily: "Vazirmatn" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#8a94a3" }} axisLine={false} tickLine={false} width={26} allowDecimals={false} />
                  <Tooltip contentStyle={{ fontFamily: "Vazirmatn", fontSize: 11, direction: "rtl", borderRadius: 10, borderColor: "var(--color-line)" }} cursor={{ fill: "rgba(20,26,38,.05)" }} />
                  <Legend wrapperStyle={{ fontFamily: "Vazirmatn", fontSize: 11 }} />
                  <Bar dataKey="em" name="EM" fill="#e8590c" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="pm" name="PM" fill="#0b7285" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Widget>

          <Widget id="w-crit" title="تجهیزات بحرانی (کلاس A)" onEdit={toggleWidget} editing={editing}>
            {critEq.map((e) => (
              <button key={e.id} onClick={() => go("equipment-detail", e.id)} className="w-full flex items-center gap-2.5 py-2 border-b border-line/70 last:border-0 text-start group">
                <span className={`w-2 h-2 rounded-full ${e.status === "active" ? "bg-ok anim-pulse-dot" : e.status === "repair" ? "bg-warn" : "bg-info"}`} />
                <span className="flex-1 min-w-0">
                  <span className="block text-[12px] font-bold truncate group-hover:text-accent transition-colors">{e.name}</span>
                  <span className="block text-[10px] text-mute">{unit(s, e.unitId)?.name} • <span className="font-mono" dir="ltr">{e.code}</span></span>
                </span>
                <Badge tone={e.status === "active" ? "ok" : e.status === "repair" ? "warn" : "info"}>{e.status === "active" ? "در سرویس" : e.status === "repair" ? "تحت تعمیر" : "رزرو"}</Badge>
              </button>
            ))}
          </Widget>

          <Widget id="w-cost" title="ترکیب هزینه‌های نت" onEdit={toggleWidget} editing={editing}>
            <div dir="ltr" className="h-[190px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={3} strokeWidth={0}>
                    {pie.map((p) => <Cell key={p.name} fill={p.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ fontFamily: "Vazirmatn", fontSize: 11, direction: "rtl", borderRadius: 10, borderColor: "var(--color-line)" }} formatter={(v: number) => `${faNum(+v.toFixed(1))} میلیون ریال`} />
                  <Legend wrapperStyle={{ fontFamily: "Vazirmatn", fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Widget>

          <Widget id="w-aging" title="عمر پرونده‌های باز (Backlog Aging)" onEdit={toggleWidget} editing={editing}>
            <div className="space-y-3.5 pt-1">
              {d.aging.map((a) => (
                <PBar key={a.l} v={a.v} max={Math.max(...d.aging.map((x) => x.v), 1)} label={a.l} tone={a.l.includes("۳۱") ? "danger" : a.l.includes("۸") ? "warn" : "teal"} />
              ))}
              <p className="text-[10.5px] text-mute pt-1 border-t border-line/70">مجموع باز: <b className="text-ink">{faNum(d.open.length)} دستورکار</b> — {faNum(d.open.filter((w) => w.priority === 1).length)} با اولویت بحرانی</p>
            </div>
          </Widget>

          <Widget id="w-parts" title="هشدار موجودی قطعات" onEdit={toggleWidget} editing={editing}>
            {lowParts.length === 0 ? <Empty title="همه قطعات در حد مجاز هستند" /> : lowParts.map((p) => (
              <div key={p.id} className="flex items-center gap-2.5 py-2 border-b border-line/70 last:border-0">
                <span className="w-8 h-8 rounded-lg bg-warn/10 text-warn flex items-center justify-center"><I n="box" s={15} /></span>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-bold truncate">{p.name}</p>
                  <p className="text-[10px] text-mute font-mono" dir="ltr">{p.code} • {p.bin}</p>
                </div>
                <Badge tone="warn">{faNum(p.stock)} از حداقل {faNum(p.min)}</Badge>
              </div>
            ))}
            <Btn sm className="w-full mt-3" onClick={() => go("parts")}><I n="box" s={13} />مدیریت انبار</Btn>
          </Widget>
        </div>
      )}

      {/* technician / requester boards */}
      {(role === "technician") && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Widget id="w-mywork" title={`کارهای من (${faNum(myWork.length)})`} onEdit={toggleWidget} editing={editing} wide>
            {myWork.length === 0 ? <Empty title="کار بازی به شما تخصیص نیافته" desc="دستورکارهای جدید پس از تخصیص توسط برنامه‌ریز اینجا نمایش داده می‌شوند." /> :
              myWork.map((w) => (
                <WoRow key={w.id} w={w} actions={
                  w.status === "assigned" ? <Btn sm kind="primary" onClick={() => advanceWO(w.id, "inprogress")}><I n="play" s={12} />شروع</Btn> :
                  w.status === "inprogress" ? <Btn sm kind="soft" onClick={() => advanceWO(w.id, "waiting", { reason: "قطعه" })}><I n="pause" s={12} />انتظار</Btn> :
                  w.status === "waiting" ? <Btn sm onClick={() => advanceWO(w.id, "inprogress")}><I n="play" s={12} />ادامه</Btn> :
                  w.status === "test" ? <Btn sm kind="primary" onClick={() => advanceWO(w.id, "complete")}><I n="check" s={12} />تکمیل</Btn> : null
                } />
              ))}
          </Widget>
          <Widget id="w-mynotif" title="آخرین رویدادها" onEdit={toggleWidget} editing={editing}>
            {s.notifs.slice(0, 6).map((n) => (
              <div key={n.id} className="py-2 border-b border-line/70 last:border-0">
                <p className={`text-[12px] font-bold ${n.read ? "text-mute" : "text-ink"}`}>{n.title}</p>
                <p className="text-[10.5px] text-mute mt-0.5">{relTime(n.at)}</p>
              </div>
            ))}
          </Widget>
        </div>
      )}

      {(role === "requester") && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Widget id="w-myreq" title={`درخواست‌های من (${faNum(myReqs.length)})`} onEdit={toggleWidget} editing={editing} wide>
            {myReqs.length === 0 ? <Empty title="هنوز درخواستی ثبت نکرده‌اید" desc="اولین درخواست تعمیر واحد خود را ثبت کنید." action={<Btn kind="primary" onClick={() => go("newrequest")}><I n="plus" s={14} />ثبت درخواست</Btn>} /> :
              myReqs.slice(0, 8).map((w) => <WoRow key={w.id} w={w} />)}
          </Widget>
          <Widget id="w-reqguide" title="راهنمای سریع" onEdit={toggleWidget} editing={editing}>
            <div className="space-y-2.5 text-[11.5px] text-ink-soft leading-6">
              {["درخواست شما پس از ثبت، شماره یکتا دریافت می‌کند (مثل PRD-1404-00048).", "واحد نت درخواست را بررسی و اولویت‌بندی می‌کند.", "پیشرفت هر مرحله از طریق اعلان‌ها اطلاع‌رسانی می‌شود.", "پس از تکمیل، رضایت خود را ثبت کنید."].map((t, i) => (
                <div key={i} className="flex gap-2.5"><span className="w-5 h-5 rounded-md bg-accent/10 text-accent text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">{faNum(i + 1)}</span>{t}</div>
              ))}
            </div>
            <Btn kind="primary" className="w-full mt-4" onClick={() => go("newrequest")}><I n="plus" s={14} />ثبت درخواست جدید</Btn>
          </Widget>
        </div>
      )}

      {/* planner extras */}
      {role === "planner" && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Widget id="w-unassigned" title={`بدون تکنسین (${faNum(unassigned.length)})`} onEdit={toggleWidget} editing={editing}>
            {unassigned.length === 0 ? <Empty title="همه دستورکارها تخصیص یافته‌اند" /> : unassigned.map((w) => <WoRow key={w.id} w={w} />)}
            <Btn sm className="w-full mt-2" onClick={() => go("planning")}><I n="gantt" s={13} />برد برنامه‌ریزی</Btn>
          </Widget>
          <Widget id="w-capacity" title="بار کاری تکنسین‌ها (این هفته)" onEdit={toggleWidget} editing={editing}>
            {s.users.filter((u) => u.role === "technician").map((t) => {
              const hrs = s.workOrders.filter((w) => w.technicianId === t.id && isOpenWO(w) && w.plannedDay >= 0 && w.plannedDay <= 7).reduce((a, w) => {
                const pd = s.pmDefs.find((p) => p.id === w.pmDefId); return a + (pd?.estHours || 3);
              }, 0);
              return <div key={t.id} className="mb-3"><PBar v={hrs} max={40} label={`${t.name} — ${faNum(hrs)} از ۴۰ ساعت`} tone={hrs > 32 ? "danger" : hrs > 20 ? "warn" : "ok"} /></div>;
            })}
          </Widget>
        </div>
      )}

      {/* activity strip for all */}
      <div className="mt-4">
        <SectionTitle sub="آخرین تغییرات ثبت‌شده در سامانه">فعالیت اخیر</SectionTitle>
        <Card pad={false}>
          <div className="grid md:grid-cols-2 xl:grid-cols-3">
            {s.audit.slice(0, 6).map((a) => (
              <div key={a.id} className="flex items-center gap-3 px-4 py-3 border-b md:border-b-0 border-line/70 xl:border-e last:border-e-0 border-line/70">
                <span className="w-8 h-8 rounded-lg bg-ink/5 text-ink-soft flex items-center justify-center"><I n="hist" s={15} /></span>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold truncate">{a.action} — <span className="text-mute font-normal">{a.record}</span></p>
                  <p className="text-[10px] text-mute mt-0.5">{a.user} • {relTime(a.at)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
