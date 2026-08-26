export type Role = "admin" | "manager" | "planner" | "technician" | "requester";

export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: Role;
  unitId: string;
  personnelCode: string;
  position: string;
  color: string;
  shift: string;
  active: boolean;
}

export interface Unit {
  id: string;
  code: string;
  name: string;
  manager: string;
  counter: number;
  active: boolean;
}

export interface Shift { id: string; name: string; start: string; end: string }

export type Criticality = "A" | "B" | "C" | "D";
export type EqStatus = "active" | "standby" | "repair" | "stopped";

export interface Equipment {
  id: string;
  code: string;
  tag: string;
  name: string;
  group: string;
  manufacturer: string;
  model: string;
  serial: string;
  unitId: string;
  location: string;
  criticality: Criticality;
  key: boolean;
  status: EqStatus;
  meter: number;
  meterUnit: string;
  installYear: number;
  warrantyDay: number | null;
  specs: [string, string][];
}

export interface PMDef {
  id: string;
  code: string;
  name: string;
  equipmentId: string;
  cycle: string;
  everyDays: number | null;
  everyHours: number | null;
  combined: "earlier" | "later" | null;
  lastDone: number;
  nextDue: number;
  estHours: number;
  skill: string;
  priority: number;
}

export type WOStatus =
  | "registered" | "review" | "approved" | "scheduled" | "assigned"
  | "inprogress" | "waiting" | "test" | "complete" | "closed"
  | "cancelled" | "notdone";

export interface WOPart { partId: string; qty: number; issued: boolean }

export interface WorkOrder {
  id: string;
  number: string;
  kind: "PM" | "EM";
  pmDefId?: string;
  equipmentId: string;
  unitId: string;
  requesterId?: string;
  title: string;
  description: string;
  failureType?: string;
  priority: number;
  status: WOStatus;
  technicianId: string | null;
  plannedDay: number;
  actualStart: number | null;
  actualEnd: number | null;
  downtimeMin: number;
  manHours: number;
  costParts: number;
  costLabor: number;
  costContractor: number;
  parts: WOPart[];
  waitingReason?: string;
  satisfaction?: number;
  slaHours: number;
  createdAt: number;
  history: { status: string; at: number; by: string }[];
  pendingSync?: boolean;
}

export interface Part {
  id: string; code: string; name: string; group: string; uom: string;
  stock: number; min: number; max: number; price: number;
  warehouse: string; bin: string; alt?: string;
}

export type ItemKind = "oknok" | "numeric" | "select" | "text";

export interface ChecklistItem {
  id: string; label: string; kind: ItemKind;
  min?: number; max?: number; unit?: string; options?: string[];
  critical?: boolean; required: boolean;
}

export interface DailyValue {
  itemId: string;
  result?: "ok" | "nok";
  num?: number | null;
  text?: string;
  desc?: string;
  severity?: 1 | 2 | 3;
}

export interface DailyRecord {
  id: string;
  equipmentId: string;
  day: number;
  operator: string;
  values: DailyValue[];
  status: "draft" | "submitted";
  emId?: string;
}

export type NotifType = "pm" | "em" | "part" | "doc" | "sla" | "sys" | "assign";

export interface Notif {
  id: string; type: NotifType; title: string; body: string;
  at: number; read: boolean; page?: string; param?: string;
}

export interface Audit {
  id: string; user: string; action: string; entity: string; record: string; at: number;
}

export interface DocFile {
  id: string; equipmentId: string; name: string; category: string;
  version: string; issueDay: number; expiryDay: number | null;
}

export interface NumberingConfig {
  useCompany: boolean; companyCode: string;
  useUnit: boolean; useYear: boolean;
  separator: string; counterLength: number; start: number; reset: string;
}

export interface LoginConfig {
  title: string; subtitle: string; welcome: string; footer: string; accent: string; dark: boolean;
}

export interface EmStage { id: string; name: string; active: boolean }

export interface AppSettings {
  numbering: NumberingConfig;
  login: LoginConfig;
  autoEM: boolean;
  emStages: EmStage[];
  pmStages: EmStage[];
  waitingCauses: string[];
  notDoneCauses: string[];
  theme: "light" | "dark";
}

export interface AppState {
  users: User[];
  units: Unit[];
  shifts: Shift[];
  equipment: Equipment[];
  pmDefs: PMDef[];
  workOrders: WorkOrder[];
  parts: Part[];
  checklist: ChecklistItem[];
  daily: DailyRecord[];
  notifs: Notif[];
  audit: Audit[];
  docs: DocFile[];
  backups: { id: string; at: number; size: string; kind: string }[];
  settings: AppSettings;
}

export interface Route { page: string; param?: string }

export interface Toast { id: number; msg: string; kind: "ok" | "warn" | "err" | "info" }
