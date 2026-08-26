import { useState } from "react";
import { I } from "../lib/icons";
import { Badge, Btn, Card, Field, Modal, PageHead, Sel, Tabs, Toggle, inputCls } from "../lib/ui";
import { faNum, relTime, todayJ } from "../lib/jalali";
import { useStore } from "../state/store";
import type { ItemKind } from "../lib/types";

const roleFa: Record<string, string> = { admin: "مدیر سیستم", manager: "مدیر نت", planner: "برنامه‌ریز", technician: "تکنسین", requester: "درخواست‌دهنده" };

export default function Admin() {
  const { s, mutate, setSettings, updateSettingsDeep, addUnit, toggleUnit, toggleUser, runBackup, toast, resetData } = useStore();
  const [tab, setTab] = useState("units");
  const [nCode, setNCode] = useState(""); const [nName, setNName] = useState(""); const [nMgr, setNMgr] = useState("");
  const [stageName, setStageName] = useState(""); const [stageKind, setStageKind] = useState<"em" | "pm">("em");
  const [causeKind, setCauseKind] = useState<"waiting" | "notdone">("waiting"); const [causeNew, setCauseNew] = useState("");
  const [ciLabel, setCiLabel] = useState(""); const [ciKind, setCiKind] = useState<ItemKind>("oknok"); const [ciMin, setCiMin] = useState(""); const [ciMax, setCiMax] = useState(""); const [ciUnit, setCiUnit] = useState(""); const [ciReq, setCiReq] = useState(true);
  const [bkKind, setBkKind] = useState("دستی (FULL)");
  const [restore, setRestore] = useState(false);
  const cfg = s.settings.numbering;

  const previewNum = (() => {
    const u = s.units.find((x) => x.id === "mec")!;
    const ps: string[] = [];
    if (cfg.useCompany && cfg.companyCode) ps.push(cfg.companyCode);
    if (cfg.useUnit) ps.push(u.code);
    if (cfg.useYear) ps.push(String(todayJ().jy));
    return [...ps, String(u.counter + 1).padStart(cfg.counterLength, "0")].join(cfg.separator || "-");
  })();

  const moveStage = (kind: "em" | "pm", idx: number, dir: -1 | 1) => updateSettingsDeep((st) => {
    const arr = [...(kind === "em" ? st.emStages : st.pmStages)];
    const j = idx + dir;
    if (j < 0 || j >= arr.length) return st;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    return kind === "em" ? { ...st, emStages: arr } : { ...st, pmStages: arr };
  });

  const checklist = s.checklist;
  const moveCi = (idx: number, dir: -1 | 1) => mutate((st) => {
    const arr = [...st.checklist]; const j = idx + dir;
    if (j < 0 || j >= arr.length) return st;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    return { ...st, checklist: arr };
  });

  const causes = causeKind === "waiting" ? s.settings.waitingCauses : s.settings.notDoneCauses;

  return (
    <div>
      <PageHead title="مدیریت سامانه" sub="پیکربندی پویا — هیچ قاعده کسب‌وکاری Hard-Code نیست؛ همه‌چیز از اینجا تغییر می‌کند" />
      <Tabs active={tab} onChange={setTab} tabs={[
        { id: "units", label: "واحدها و کدینگ" }, { id: "numbering", label: "موتور شماره‌گذاری" },
        { id: "workflows", label: "گردش کارها" }, { id: "checklist", label: "چک‌لیست‌ساز" },
        { id: "causes", label: "علل و دلایل" }, { id: "users", label: "کاربران" },
        { id: "appearance", label: "ظاهر و ورود" }, { id: "security", label: "امنیت و Audit" },
        { id: "backup", label: "پشتیبان‌گیری" },
      ]} />

      <div className="pt-4 anim-fadeup" key={tab}>
        {tab === "units" && (
          <div className="grid xl:grid-cols-[1fr_320px] gap-4">
            <Card pad={false}>
              <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                <p className="font-display text-[14px]">واحدهای سازمانی</p>
                <Badge tone="teal" dot>کد یکتا الزامی</Badge>
              </div>
              {s.units.map((u) => (
                <div key={u.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 border-t border-line/70 first:border-t-0 ${u.active ? "" : "opacity-50"}`}>
                  <span className="w-11 h-9 rounded-lg bg-steel text-paper font-mono text-[11px] font-bold flex items-center justify-center" dir="ltr">{u.code}</span>
                  <div className="flex-1 min-w-[140px]">
                    <p className="text-[12.5px] font-bold">{u.name}</p>
                    <p className="text-[10px] text-mute">مدیر: {u.manager}</p>
                  </div>
                  <div className="text-[10.5px] text-mute">شمارنده: <b className="font-mono text-teal" dir="ltr">{faNum(u.counter)}</b></div>
                  <div className="text-[10.5px] text-mute">درخواست‌ها: <b className="text-ink">{faNum(s.workOrders.filter((w) => w.unitId === u.id).length)}</b></div>
                  <Toggle on={u.active} onChange={() => toggleUnit(u.id)} label={u.active ? "فعال" : "غیرفعال"} />
                </div>
              ))}
            </Card>
            <Card className="h-fit">
              <p className="font-display text-[14px] mb-3">ایجاد واحد جدید</p>
              <div className="space-y-3">
                <Field label="کد واحد (یونیک)" req><input className={`${inputCls} font-mono`} dir="ltr" value={nCode} onChange={(e) => setNCode(e.target.value.toUpperCase())} placeholder="PRD" /></Field>
                <Field label="نام واحد" req><input className={inputCls} value={nName} onChange={(e) => setNName(e.target.value)} placeholder="مثلاً بسته‌بندی" /></Field>
                <Field label="مدیر واحد"><input className={inputCls} value={nMgr} onChange={(e) => setNMgr(e.target.value)} placeholder="نام مدیر" /></Field>
                <Btn kind="primary" className="w-full" disabled={!nCode.trim() || !nName.trim() || s.units.some((u) => u.code === nCode.trim().toUpperCase())}
                  onClick={() => { addUnit(nCode.trim(), nName.trim(), nMgr.trim() || "—"); setNCode(""); setNName(""); setNMgr(""); }}>
                  <I n="plus" s={14} />ایجاد واحد
                </Btn>
                <p className="text-[10px] text-mute leading-5">هر واحد کانتور شماره‌گذاری مستقل دارد و هیچ واحدی برای ثبت درخواست به واحد دیگر وابسته نیست.</p>
              </div>
            </Card>
          </div>
        )}

        {tab === "numbering" && (
          <div className="grid xl:grid-cols-[1fr_340px] gap-4">
            <Card>
              <p className="font-display text-[14px] mb-4">قاعده شماره‌گذاری درخواست‌ها و دستورکارها</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <Toggle on={cfg.useCompany} onChange={(v) => setSettings({ numbering: { ...cfg, useCompany: v } })} label="پیشوند شرکت" />
                <div><Field label="کد شرکت"><input className={`${inputCls} font-mono`} dir="ltr" value={cfg.companyCode} onChange={(e) => setSettings({ numbering: { ...cfg, companyCode: e.target.value.toUpperCase() } })} /></Field></div>
                <Toggle on={cfg.useUnit} onChange={(v) => setSettings({ numbering: { ...cfg, useUnit: v } })} label="کد واحد (مثل MEC)" />
                <Toggle on={cfg.useYear} onChange={(v) => setSettings({ numbering: { ...cfg, useYear: v } })} label="سال شمسی" />
                <Field label="جداکننده">
                  <Sel value={cfg.separator} onChange={(v) => setSettings({ numbering: { ...cfg, separator: v } })} options={[{ v: "-", l: "خط تیره (-)" }, { v: "/", l: "اسلش (/)" }, { v: "_", l: "آندرلاین (_)" }]} />
                </Field>
                <Field label="طول شمارنده">
                  <Sel value={String(cfg.counterLength)} onChange={(v) => setSettings({ numbering: { ...cfg, counterLength: +v } })} options={[3, 4, 5, 6].map((n) => ({ v: String(n), l: `${faNum(n)} رقم` }))} />
                </Field>
                <Field label="قاعده ریست">
                  <Sel value={cfg.reset} onChange={(v) => setSettings({ numbering: { ...cfg, reset: v } })} options={["سالانه", "ماهانه", "بدون ریست"].map((x) => ({ v: x, l: x }))} />
                </Field>
              </div>
              <div className="mt-5 bg-steel text-paper rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-[#7e8b9e] font-bold">پیش‌نمایش زنده — شماره بعدی واحد مکانیک</p>
                  <p className="font-mono text-[20px] mt-1 text-accent" dir="ltr">{previewNum}</p>
                </div>
                <I n="gauge" s={34} className="text-[#2c3a50]" />
              </div>
              <p className="text-[10.5px] text-mute mt-3 leading-5">تولید شماره سمت سرور، Transaction-Safe و بدون تکرار است؛ در حالت آفلاین شماره موقت «PENDING-SYNC» داده می‌شود و پس از Sync، شماره نهایی Idempotent تخصیص می‌یابد.</p>
            </Card>
            <Card className="h-fit" pad={false}>
              <p className="px-4 pt-4 font-display text-[14px]">شمارنده واحدها</p>
              <div className="p-4">
                {s.units.map((u) => (
                  <div key={u.id} className="flex items-center gap-2 py-1.5 border-b border-line/60 last:border-0">
                    <span className="font-mono text-[11px] font-bold text-teal w-10" dir="ltr">{u.code}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-ink/8 overflow-hidden"><div className="h-full bg-teal rounded-full" style={{ width: `${Math.min(100, (u.counter / 140) * 100)}%` }} /></div>
                    <span className="font-mono text-[11px] w-12 text-end" dir="ltr">{faNum(u.counter)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {tab === "workflows" && (
          <div className="grid md:grid-cols-2 gap-4">
            {(["em", "pm"] as const).map((kind) => {
              const stages = kind === "em" ? s.settings.emStages : s.settings.pmStages;
              return (
                <Card key={kind} pad={false}>
                  <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                    <p className="font-display text-[14px]">گردش کار {kind === "em" ? "EM (تعمیرات اضطراری)" : "PM (پیشگیرانه)"}</p>
                    <Badge tone={kind === "em" ? "accent" : "teal"} dot>{faNum(stages.filter((x) => x.active).length)} مرحله فعال</Badge>
                  </div>
                  {stages.map((st, i) => (
                    <div key={st.id} className={`flex items-center gap-2.5 px-4 py-2.5 border-t border-line/70 first:border-t-0 ${st.active ? "" : "opacity-45"}`}>
                      <span className="text-mute"><I n="drag" s={14} /></span>
                      <span className="w-6 h-6 rounded-md bg-ink/6 text-[10px] font-bold flex items-center justify-center">{faNum(i + 1)}</span>
                      <span className="flex-1 text-[12.5px] font-bold">{st.name}</span>
                      <button onClick={() => moveStage(kind, i, -1)} className="p-1 rounded hover:bg-ink/8 text-mute hover:text-ink"><I n="up" s={13} /></button>
                      <button onClick={() => moveStage(kind, i, 1)} className="p-1 rounded hover:bg-ink/8 text-mute hover:text-ink"><I n="down" s={13} /></button>
                      <Toggle on={st.active} onChange={() => updateSettingsDeep((s2) => kind === "em" ? { ...s2, emStages: s2.emStages.map((x) => (x.id === st.id ? { ...x, active: !x.active } : x)) } : { ...s2, pmStages: s2.pmStages.map((x) => (x.id === st.id ? { ...x, active: !x.active } : x)) })} />
                    </div>
                  ))}
                  <div className="flex gap-2 p-3 border-t border-line">
                    <input className={inputCls} placeholder="مرحله جدید…" value={stageKind === kind ? stageName : ""} onChange={(e) => { setStageKind(kind); setStageName(e.target.value); }} />
                    <Btn sm disabled={!stageName.trim() || stageKind !== kind} onClick={() => {
                      updateSettingsDeep((s2) => {
                        const st = { id: Math.random().toString(36).slice(2, 7), name: stageName.trim(), active: true };
                        return kind === "em" ? { ...s2, emStages: [...s2.emStages, st] } : { ...s2, pmStages: [...s2.pmStages, st] };
                      });
                      setStageName(""); toast("مرحله به گردش کار اضافه شد.", "ok");
                    }}><I n="plus" s={12} /></Btn>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {tab === "checklist" && (
          <div className="grid xl:grid-cols-[1fr_320px] gap-4">
            <Card pad={false}>
              <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-line bg-accent/[.04]">
                <I n="bolt" s={16} className="text-accent" />
                <div className="flex-1 min-w-[200px]">
                  <p className="text-[12px] font-bold">قاعده Daily → Failure → EM خودکار</p>
                  <p className="text-[10px] text-mute mt-0.5">در صورت فعال بودن، هر مورد NOK بحرانی در کنترل روزانه، دستورکار EM ایجاد می‌کند.</p>
                </div>
                <Toggle on={s.settings.autoEM} onChange={(v) => { setSettings({ autoEM: v }); toast(v ? "ایجاد خودکار EM از NOK فعال شد." : "ایجاد خودکار EM غیرفعال شد.", "info"); }} label={s.settings.autoEM ? "فعال" : "غیرفعال"} />
              </div>
              <div className="px-4 py-3 border-b border-line"><p className="font-display text-[14px]">آیتم‌های چک‌لیست کنترل روزانه</p></div>
              {checklist.map((c, i) => (
                <div key={c.id} className="flex flex-wrap items-center gap-2.5 px-4 py-3 border-t border-line/70 first:border-t-0">
                  <span className="w-6 h-6 rounded-md bg-ink/6 text-[10px] font-bold flex items-center justify-center">{faNum(i + 1)}</span>
                  <div className="flex-1 min-w-[150px]">
                    <p className="text-[12.5px] font-bold">{c.label}</p>
                    <p className="text-[9.5px] text-mute mt-0.5">
                      {{ oknok: "سالم / NOK", numeric: `عدد ${c.min ?? ""}–${c.max ?? ""} ${c.unit || ""}`, select: `انتخابی (${c.options?.join("، ")})`, text: "متنی" }[c.kind]}
                    </p>
                  </div>
                  {c.critical && <Badge tone="danger">بحرانی</Badge>}
                  <Toggle on={c.required} onChange={() => mutate((st) => ({ ...st, checklist: st.checklist.map((x) => (x.id === c.id ? { ...x, required: !x.required } : x)) }))} label="الزامی" />
                  <button onClick={() => moveCi(i, -1)} className="p-1 rounded hover:bg-ink/8 text-mute"><I n="up" s={13} /></button>
                  <button onClick={() => moveCi(i, 1)} className="p-1 rounded hover:bg-ink/8 text-mute"><I n="down" s={13} /></button>
                  <button onClick={() => mutate((st) => ({ ...st, checklist: st.checklist.filter((x) => x.id !== c.id) }))} className="p-1 rounded hover:bg-danger/10 text-mute hover:text-danger"><I n="trash" s={13} /></button>
                </div>
              ))}
            </Card>
            <Card className="h-fit">
              <p className="font-display text-[14px] mb-3">افزودن آیتم</p>
              <div className="space-y-3">
                <Field label="عنوان آیتم" req><input className={inputCls} value={ciLabel} onChange={(e) => setCiLabel(e.target.value)} placeholder="مثلاً دمای یاتاقان" /></Field>
                <Field label="نوع ورودی">
                  <Sel value={ciKind} onChange={(v) => setCiKind(v as ItemKind)} options={[{ v: "oknok", l: "سالم / NOK" }, { v: "numeric", l: "عددی (Min/Max)" }, { v: "select", l: "انتخابی" }, { v: "text", l: "متنی" }]} />
                </Field>
                {ciKind === "numeric" && (
                  <div className="grid grid-cols-3 gap-2">
                    <Field label="Min"><input type="number" className={`${inputCls} font-mono`} dir="ltr" value={ciMin} onChange={(e) => setCiMin(e.target.value)} /></Field>
                    <Field label="Max"><input type="number" className={`${inputCls} font-mono`} dir="ltr" value={ciMax} onChange={(e) => setCiMax(e.target.value)} /></Field>
                    <Field label="واحد"><input className={inputCls} value={ciUnit} onChange={(e) => setCiUnit(e.target.value)} placeholder="°C" /></Field>
                  </div>
                )}
                <Toggle on={ciReq} onChange={setCiReq} label="الزامی باشد" />
                <Btn kind="primary" className="w-full" disabled={!ciLabel.trim()} onClick={() => {
                  mutate((st) => ({ ...st, checklist: [...st.checklist, { id: Math.random().toString(36).slice(2, 7), label: ciLabel.trim(), kind: ciKind, min: ciMin ? +ciMin : undefined, max: ciMax ? +ciMax : undefined, unit: ciUnit || undefined, options: ciKind === "select" ? ["خوب", "متوسط", "ضعیف"] : undefined, required: ciReq }] }));
                  setCiLabel(""); toast("آیتم به چک‌لیست اضافه شد.", "ok");
                }}><I n="plus" s={14} />افزودن</Btn>
              </div>
            </Card>
          </div>
        )}

        {tab === "causes" && (
          <Card>
            <div className="flex gap-2 mb-4">
              {([["waiting", "دلایل انتظار (EM)"], ["notdone", "علل انجام‌نشدن PM"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setCauseKind(k)} className={`px-3.5 py-2 rounded-lg text-[12px] font-bold border transition-all ${causeKind === k ? "bg-ink text-paper border-ink" : "bg-card border-line text-ink-soft"}`}>{l}</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {causes.map((c) => (
                <span key={c} className="inline-flex items-center gap-2 bg-ink/5 border border-line rounded-lg px-3 py-2 text-[12px] font-bold anim-pop">
                  {c}
                  <button onClick={() => updateSettingsDeep((st) => causeKind === "waiting" ? { ...st, waitingCauses: st.waitingCauses.filter((x) => x !== c) } : { ...st, notDoneCauses: st.notDoneCauses.filter((x) => x !== c) })} className="text-mute hover:text-danger"><I n="x" s={12} /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 mt-4 max-w-sm">
              <input className={inputCls} placeholder="علت جدید…" value={causeNew} onChange={(e) => setCauseNew(e.target.value)} />
              <Btn kind="primary" disabled={!causeNew.trim()} onClick={() => {
                updateSettingsDeep((st) => causeKind === "waiting" ? { ...st, waitingCauses: [...st.waitingCauses, causeNew.trim()] } : { ...st, notDoneCauses: [...st.notDoneCauses, causeNew.trim()] });
                setCauseNew(""); toast("علت جدید اضافه شد.", "ok");
              }}><I n="plus" s={13} /></Btn>
            </div>
          </Card>
        )}

        {tab === "users" && (
          <Card pad={false}>
            <div className="px-4 py-3 border-b border-line flex items-center justify-between">
              <p className="font-display text-[14px]">کاربران، نقش‌ها و محدوده داده</p>
              <Badge tone="info" dot>Role + Data Scope مستقل</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead><tr className="text-[10.5px] text-mute bg-ink/[.03]">
                  <th className="text-start font-bold px-4 py-2.5">کاربر</th><th className="text-start font-bold px-2 py-2.5">نام کاربری</th>
                  <th className="text-start font-bold px-2 py-2.5">نقش</th><th className="text-start font-bold px-2 py-2.5">واحد</th>
                  <th className="text-start font-bold px-2 py-2.5">کد پرسنلی</th><th className="text-start font-bold px-2 py-2.5">شیفت</th>
                  <th className="text-start font-bold px-2 py-2.5">وضعیت</th></tr></thead>
                <tbody>
                  {s.users.map((u) => (
                    <tr key={u.id} className={`border-t border-line/70 ${u.active ? "" : "opacity-50"}`}>
                      <td className="px-4 py-3"><span className="flex items-center gap-2.5"><span className="w-8 h-8 rounded-lg text-white text-[11px] font-bold flex items-center justify-center" style={{ background: u.color }}>{u.name.slice(0, 2)}</span><span><span className="block font-bold">{u.name}</span><span className="block text-[10px] text-mute">{u.position}</span></span></span></td>
                      <td className="px-2 py-3 font-mono text-[11px]" dir="ltr">{u.username}</td>
                      <td className="px-2 py-3"><Badge tone={u.role === "admin" ? "danger" : u.role === "manager" ? "accent" : u.role === "planner" ? "teal" : u.role === "technician" ? "warn" : "info"}>{roleFa[u.role]}</Badge></td>
                      <td className="px-2 py-3">{s.units.find((x) => x.id === u.unitId)?.name}</td>
                      <td className="px-2 py-3 font-mono text-[11px]" dir="ltr">{u.personnelCode}</td>
                      <td className="px-2 py-3 text-mute">{s.shifts.find((x) => x.id === u.shift)?.name}</td>
                      <td className="px-2 py-3"><Toggle on={u.active} onChange={() => toggleUser(u.id)} label={u.active ? "فعال" : "غیرفعال"} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === "appearance" && (
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <p className="font-display text-[14px] mb-4">شخصی‌سازی صفحه ورود — بدون تغییر کد</p>
              <div className="space-y-3">
                <Field label="عنوان"><input className={inputCls} value={s.settings.login.title} onChange={(e) => setSettings({ login: { ...s.settings.login, title: e.target.value } })} /></Field>
                <Field label="زیرعنوان"><input className={inputCls} value={s.settings.login.subtitle} onChange={(e) => setSettings({ login: { ...s.settings.login, subtitle: e.target.value } })} /></Field>
                <Field label="متن خوش‌آمد"><input className={inputCls} value={s.settings.login.welcome} onChange={(e) => setSettings({ login: { ...s.settings.login, welcome: e.target.value } })} /></Field>
                <Field label="پانوشت"><input className={inputCls} value={s.settings.login.footer} onChange={(e) => setSettings({ login: { ...s.settings.login, footer: e.target.value } })} /></Field>
                <Field label="رنگ سازمانی">
                  <div className="flex gap-2">
                    {["#e8590c", "#c2255c", "#0b7285", "#1971c2", "#2b8a3e", "#5f3dc4"].map((c) => (
                      <button key={c} onClick={() => { setSettings({ login: { ...s.settings.login, accent: c } }); toast("رنگ سازمانی تغییر کرد.", "ok"); }}
                        className={`w-9 h-9 rounded-lg border-4 transition-transform hover:scale-110 ${s.settings.login.accent === c ? "border-ink" : "border-transparent"}`} style={{ background: c }} aria-label={c} />
                    ))}
                  </div>
                </Field>
                <Toggle on={s.settings.theme === "dark"} onChange={(v) => setSettings({ theme: v ? "dark" : "light" })} label="حالت تیره کل سامانه" />
              </div>
            </Card>
            <Card className="bg-steel border-steel text-paper flex flex-col justify-center items-center relative overflow-hidden">
              <div className="blueprint absolute inset-0" />
              <div className="relative text-center">
                <span className="inline-block" style={{ color: s.settings.login.accent }}><I n="logo" s={44} /></span>
                <p className="font-display text-[24px] mt-2">{s.settings.login.title}</p>
                <p className="text-[11px] text-[#8b98ab] mt-1 max-w-[240px]">{s.settings.login.subtitle}</p>
                <div className="mt-4 rounded-lg px-5 py-2.5 text-white text-[12px] font-bold inline-block" style={{ background: s.settings.login.accent }}>ورود</div>
                <p className="text-[9.5px] text-[#5d6b80] mt-4">{s.settings.login.footer}</p>
              </div>
            </Card>
          </div>
        )}

        {tab === "security" && (
          <div className="grid xl:grid-cols-[1fr_300px] gap-4">
            <Card pad={false}>
              <div className="px-4 py-3 border-b border-line"><p className="font-display text-[14px]">Audit Trail — همه تغییرات مهم</p></div>
              <div className="overflow-x-auto max-h-[520px] overflow-y-auto scroll-thin">
                <table className="w-full text-[11.5px]">
                  <thead className="sticky top-0 bg-ink/[.04]"><tr className="text-[10px] text-mute">
                    <th className="text-start font-bold px-4 py-2">زمان</th><th className="text-start font-bold px-2 py-2">کاربر</th>
                    <th className="text-start font-bold px-2 py-2">اقدام</th><th className="text-start font-bold px-2 py-2">موجودیت</th>
                    <th className="text-start font-bold px-2 py-2">رکورد</th></tr></thead>
                  <tbody>
                    {s.audit.map((a) => (
                      <tr key={a.id} className="border-t border-line/70">
                        <td className="px-4 py-2.5 text-mute whitespace-nowrap">{relTime(a.at)}</td>
                        <td className="px-2 py-2.5 font-bold whitespace-nowrap">{a.user}</td>
                        <td className="px-2 py-2.5">{a.action}</td>
                        <td className="px-2 py-2.5"><Badge tone="neutral">{a.entity}</Badge></td>
                        <td className="px-2 py-2.5 font-mono text-[10.5px] text-teal" dir="ltr">{a.record}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="space-y-4">
              <Card>
                <p className="font-display text-[14px] mb-2.5">سیاست‌های امنیتی فعال</p>
                <div className="space-y-1.5 text-[11px] text-ink-soft leading-5">
                  {["قفل حساب پس از ۵ ورود ناموفق", "JWT + Refresh Token و Session Management", "Data Scope سمت سرور برای هر نقش", "Field-Level: قیمت‌ها از تکنسین پنهان است", "رمزها و Secretها خارج از کد (Secret Store)", "HTTPS و Reverse Proxy در Production", "ثبت رویدادهای امنیتی در Audit"].map((t) => (
                    <p key={t} className="flex gap-2"><span className="text-ok mt-0.5"><I n="shield" s={12} /></span>{t}</p>
                  ))}
                </div>
              </Card>
              <Card>
                <p className="font-display text-[14px] mb-2">ورودهای اخیر</p>
                {s.audit.filter((a) => a.entity === "Auth").slice(0, 5).map((a) => (
                  <div key={a.id} className="flex items-center justify-between py-1.5 border-b border-line/60 last:border-0 text-[11px]">
                    <span className="font-mono" dir="ltr">{a.record}</span>
                    <span className="text-mute">{a.action} • {relTime(a.at)}</span>
                  </div>
                ))}
              </Card>
            </div>
          </div>
        )}

        {tab === "backup" && (
          <div className="grid xl:grid-cols-[1fr_320px] gap-4">
            <Card pad={false}>
              <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                <p className="font-display text-[14px]">نسخ پشتیبان</p>
                <div className="flex gap-2">
                  <Sel value={bkKind} onChange={setBkKind} options={["دستی (FULL)", "دستی (FULL + فایل‌ها)", "Diﬀerential"].map((x) => ({ v: x, l: x }))} />
                  <Btn kind="primary" sm onClick={() => runBackup(bkKind)}><I n="dl" s={13} />پشتیبان‌گیری اکنون</Btn>
                </div>
              </div>
              {s.backups.map((b) => (
                <div key={b.id} className="flex items-center gap-3 px-4 py-3 border-t border-line/70 first:border-t-0">
                  <span className="w-9 h-9 rounded-lg bg-ok/10 text-ok flex items-center justify-center"><I n="shield" s={16} /></span>
                  <div className="flex-1">
                    <p className="text-[12.5px] font-bold">{b.kind}</p>
                    <p className="text-[10.5px] text-mute">{relTime(b.at)} • حجم {b.size} • Database + Files + Config</p>
                  </div>
                  <Btn sm onClick={() => setRestore(true)}><I n="sync" s={12} />Restore</Btn>
                </div>
              ))}
            </Card>
            <Card className="h-fit">
              <p className="font-display text-[14px] mb-3">Disaster Recovery</p>
              <div className="space-y-2.5 text-[11.5px]">
                <div className="flex justify-between border-b border-line/60 pb-2"><span className="text-mute">RPO</span><b>۲۴ ساعت</b></div>
                <div className="flex justify-between border-b border-line/60 pb-2"><span className="text-mute">RTO</span><b>۴ ساعت</b></div>
                <div className="flex justify-between border-b border-line/60 pb-2"><span className="text-mute">نگهداری نسخه‌ها</span><b>۳۰ روز + هفتگی ۶ ماه</b></div>
                <div className="flex justify-between"><span className="text-mute">مخزن</span><b>سرور جدای فایل (رمزنگاری‌شده)</b></div>
              </div>
              <p className="text-[10px] text-mute mt-3 leading-5">طبق قانون سامانه، Restore به‌صورت دوره‌ای روی محیط Staging آزمایش می‌شود — پشتیبان بدون تستِ بازیابی کافی نیست.</p>
              <Btn kind="danger" className="w-full mt-4" onClick={resetData}><I n="sync" s={14} />بازنشانی داده‌های دمو</Btn>
            </Card>
          </div>
        )}
      </div>

      <Modal open={restore} onClose={() => setRestore(false)} title="بازیابی نسخه پشتیبان">
        <p className="text-[12px] leading-6 text-ink-soft">بازیابی روی <b>پایگاه داده جاری</b> اعمال می‌شود. فرآیند شامل توقف سرویس، بازیابی DB و فایل‌ها، Migration Review و Smoke Test خودکار است.</p>
        <div className="flex gap-2 mt-5">
          <Btn className="flex-1" onClick={() => setRestore(false)}>انصراف</Btn>
          <Btn kind="primary" className="flex-1" onClick={() => { setRestore(false); toast("بازیابی با موفقیت انجام شد — داده‌ها و ارتباطات بررسی و Smoke Test پاس شد.", "ok"); }}><I n="check" s={14} />شروع بازیابی</Btn>
        </div>
      </Modal>
    </div>
  );
}

/* ── Notification center page ── */
export function NotificationsPage() {
  const { s, markRead, markAllRead, go } = useStore();
  const iconByType: Record<string, { i: string; c: string }> = {
    pm: { i: "shield", c: "bg-teal/10 text-teal" }, em: { i: "bolt", c: "bg-accent/10 text-accent" },
    part: { i: "box", c: "bg-warn/10 text-warn" }, doc: { i: "doc", c: "bg-info/10 text-info" },
    sla: { i: "clock", c: "bg-danger/10 text-danger" }, sys: { i: "sync", c: "bg-ink/6 text-ink-soft" },
    assign: { i: "user", c: "bg-info/10 text-info" },
  };
  return (
    <div className="max-w-3xl">
      <PageHead title="مرکز اعلان‌ها" sub="قواعد اعلان‌دهی پویا — PM Due، SLA، انقضای مدارک، تخصیص و رویدادهای سیستم">
        <Btn onClick={markAllRead}><I n="check" s={14} />خواندن همه</Btn>
      </PageHead>
      <Card pad={false} className="anim-fadeup">
        {s.notifs.length === 0 ? <p className="p-6 text-center text-mute text-[12px]">اعلانی وجود ندارد.</p> : s.notifs.map((n) => (
          <button key={n.id} onClick={() => { markRead(n.id); if (n.page) go(n.page, n.param); }}
            className={`w-full text-start flex items-start gap-3.5 px-4 py-4 border-t border-line/70 first:border-t-0 transition-colors hover:bg-ink/[.03] ${n.read ? "opacity-55" : ""}`}>
            <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconByType[n.type]?.c}`}><I n={iconByType[n.type]?.i || "bell"} s={18} /></span>
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-2"><span className="text-[13px] font-bold">{n.title}</span>{!n.read && <span className="w-2 h-2 rounded-full bg-accent" />}</span>
              <span className="block text-[11.5px] text-mute leading-5 mt-1">{n.body}</span>
              <span className="block text-[10px] text-mute/70 mt-1.5">{relTime(n.at)}</span>
            </span>
            {n.page && <I n="arrow" s={15} className="rotate-180 text-mute mt-1" />}
          </button>
        ))}
      </Card>
    </div>
  );
}
