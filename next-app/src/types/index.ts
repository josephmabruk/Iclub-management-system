// Shared TypeScript types. Keep these in sync with your backend's API responses.
import {
  MEMBER_STATUS_LABELS,
  ATTENDANCE_LABELS,
  MEMBERSHIP_SOURCES,
  ACCESS_LEVELS,
  PERMISSIONS,
  DOCUMENT_TYPES,
  RECORD_KINDS,
} from "@/constants";

export type User = {
  id: string;
  name: string;
  email: string;
  club?: Club;
  permissions?: Permission[];
  offices?: string[];
};

export type ProjectStatus = "active" | "paused" | "done";

export type LoginRequest = {
  email: string;
  password: string;
};

export type SignupRequest = LoginRequest & {
  name: string;
};

export type Club = {
  id: string;
  name: string;
  readonly shortCode: string;
  purpose: string;
  foundingDate: string;
  institution?: string;
  units: Unit[];
  membershipSource?: MembershipSource;
  positions: PositionDraft[];
  term?: Term;
  setupStatus: SetupStatus;
};

export type CreateClubRequest = Pick<
  Club,
  "name" | "shortCode" | "purpose" | "foundingDate"
>;

export type UpdateClubRequest = Partial<
  Pick<
    Club,
    "institution" | "units" | "membershipSource" | "positions" | "term"
  >
>;

//THE TYPES FOR THE FIELD INSIDE THE CLUB
export type SetupStatus = "in_progress" | "complete";

export type MembershipSource = "import_roster" | "officer_added";

export type Unit = {
  id: string;
  name: string;
};

export type PositionDraft = {
  id: string;
  name: string;
  unitId: string | null;
  requiredOffice: boolean;
  inVerifiedRoster: boolean;
  accessLevel?: AccessLevel;
};

export type Term = {
  name: string;
  startDate: string;
  endDate: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  updatedAt: string;
};

//what is shown on the home page
export type HomeSummary = {
  activeMembers: number;
  leadershipVacancies: number;
  upcomingActivities: {
    id: string;
    name: string;
    date: string;
    startTime: string;
    endTime: string;
  }[];
};

//TYPES FOR MEMBERS PAGE
export type MemberStatus = keyof typeof MEMBER_STATUS_LABELS;

export type Member = {
  id: string;
  memberNumber: string;
  fullName: string;
  unitId: string | null;
  status: MemberStatus;
  history: MemberEvent[];
};

export type AddMemberRequest = Pick<
  Member,
  "memberNumber" | "fullName" | "unitId"
>;

export type MemberEvent = {
  id: string;
  at: string;
  by: string;
  text: string;
};

//TYPES FOR THE CASE OF IMPORT ROSTER
export type ImportRowInput = {
  rowNumber: number;
  memberNumber: string;
  fullName: string;
  unit: string;
};

export type ImportIssue = {
  rowNumber: number;
  memberNumber: string;
  fullName: string;
  reason: string;
  kind: "duplicate" | "missing" | "unit";
};

export type ImportAddition = {
  rowNumber: number;
  memberNumber: string;
  fullName: string;
  unitId: string | null;
};

export type ImportDeparture = {
  memberId: string;
  memberNumber: string;
  fullName: string;
};

export type ImportReport = {
  id: string;
  createdAt: string;
  expiresAt: string;
  totalRows: number;
  additions: ImportAddition[];
  departures: ImportDeparture[];
  unchanged: number;
  duplicates: ImportIssue[];
  unmatched: ImportIssue[];
};

export type DryRunRequest = { rows: ImportRowInput[] };

export type RowResolution =
  { action: "exclude" } | { action: "match_unit"; unitId: string };

export type CommitImportRequest = {
  reportId: string;
  resolutions: Record<number, RowResolution>;
};

export type CommitImportResult = {
  added: number;
  departed: number;
  excluded: number;
};

//TYPES FOR IMPORT ROSTER
export type Appointment = {
  id: string;
  positionId: string;
  memberId: string;
  termName: string;
  appointedAt: string;
  appointedBy: string;
  endedAt?: string;
};

export type LeadershipStatus = "verified" | "vacant" | "attention";

export type LeadershipRow = {
  positionId: string;
  positionName: string;
  unitId: string | null;
  requiredOffice: boolean;
  inVerifiedRoster: boolean;
  status: LeadershipStatus;
  holder: { memberId: string; fullName: string; memberNumber: string } | null;
  hasAccount: boolean;
};

export type AppointRequest = { positionId: string; memberId: string };
export type EndAppointmentRequest = { positionId: string };

//ATTENDANCE TYPES
export type AttendanceStatus = keyof typeof ATTENDANCE_LABELS;
export type ActivityStatus = "scheduled" | "cancelled";

export type Activity = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string;
  location: string;
  unitId: string | null; // null = the whole club
  status: ActivityStatus;
  cancelReason?: string;
  history: MemberEvent[];
};

export type CreateActivityRequest = Pick<
  Activity,
  "name" | "date" | "startTime" | "endTime" | "location" | "unitId"
>;
export type RescheduleRequest = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
};
export type CancelRequest = { id: string; reason: string };

export type AttendanceMark = {
  status: AttendanceStatus;
  by: string;
  at: string;
};
export type AttendanceRow = {
  memberId: string;
  memberNumber: string;
  fullName: string;
  unitId: string | null;
  mark: AttendanceMark | null;
};
export type AttendanceSheet = { activity: Activity; rows: AttendanceRow[] };
export type MarkRequest = {
  activityId: string;
  memberId: string;
  status: AttendanceStatus;
};

export type ParticipationRow = {
  memberId: string;
  memberNumber: string;
  fullName: string;
  inScope: number;
  present: number;
  excused: number;
  absent: number;
  rate: number | null;
};

export type AccessLevel = keyof typeof ACCESS_LEVELS;

export type Permission = (typeof PERMISSIONS)[number];

export type Invitation = {
  token: string;
  email: string;
  memberId: string;
  clubId: string;
  expiresAt: string;
};

export type InviteRequest = { memberId: string; email: string };

export type InviteResult = { link: string };

export type InvitationInfo = {
  email: string;
  memberName: string;
  clubName: string;
};

export type AcceptInvitationRequest = { token: string; password: string };

export type Direction = "income" | "expenditure";

export type BudgetLine = {
  id: string;
  name: string;
  category: string;
  direction: Direction; // my addition: the SRS says an entry must reference one line, income included
  planned: number; // cents
};

export type FinancialYear = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: "open" | "closed";
  lines: BudgetLine[];
};

export type LedgerEntry = {
  id: string;
  yearId: string;
  direction: Direction;
  amount: number; // cents, always greater than zero
  currency: "KES";
  date: string;
  budgetLineId: string;
  counterparty: string;
  description: string;
  receiptRefs: string[];
  postedBy: string;
  postedAt: string;
  reversesId?: string;
  reversed?: boolean;
  history: MemberEvent[];
};

export type OpenYearRequest = {
  startDate: string;
  endDate: string;
  lines: Omit<BudgetLine, "id">[];
};

export type RecordEntryRequest = {
  direction: Direction;
  amount: number;
  date: string;
  budgetLineId: string;
  counterparty: string;
  description: string;
  receiptRef?: string;
};

export type ReverseRequest = { entryId: string; reason: string };
export type AddReceiptRequest = { entryId: string; reference: string };
export type CloseYearRequest = { yearId: string };

export type BudgetReportRow = {
  lineId: string;
  name: string;
  category: string;
  direction: Direction;
  planned: number;
  actual: number;
  variance: number; // actual minus planned, in cents
  variancePct: number | null; // null when planned is zero
  attention: boolean; // over budget (expenditure) or below target (income)
};
export type BudgetReport = {
  from: string;
  to: string;
  rows: BudgetReportRow[];
};

export type DocumentType = keyof typeof DOCUMENT_TYPES;
export type RecordKind = keyof typeof RECORD_KINDS;
export type RecordState = "held" | "lost" | "disposed" | "written_off";

export type CustodyEvent = {
  id: string;
  at: string;
  by: string;
  fromOfficeId: string | null;
  toOfficeId: string | null;
  reason: string;
  handoverId?: string;
};

export type RecordItem = {
  id: string;
  kind: RecordKind;
  name: string;
  docType?: DocumentType;
  period?: string;
  description: string;
  mark: string; // an asset's identifying mark or an account's handle, never a credential
  location: string;
  officeId: string; // a position id
  state: RecordState;
  stateNote?: string;
  stateDate?: string;
  outstanding?: { note: string; handoverId: string; since: string };
  custodyLog: CustodyEvent[];
  registeredBy: string;
  registeredAt: string;
};

export type RecordView = RecordItem & {
  officeName: string;
  custodian: string | null; // null when the office is vacant
};

export type RegisterRecordRequest = {
  kind: RecordKind;
  name: string;
  description: string;
  mark: string;
  location: string;
  officeId: string;
  docType?: DocumentType;
  period?: string;
};
export type TransferCustodyRequest = {
  id: string;
  toOfficeId: string;
  reason: string;
};
export type ChangeStateRequest = {
  id: string;
  state: "lost" | "disposed" | "written_off";
  date: string;
  reason: string;
};

export type Disposition = "transferred" | "outstanding";

export type HandoverItem = {
  recordId: string;
  name: string;
  kind: RecordKind;
  location: string;
  disposition: Disposition | null;
  note: string;
};

export type HandoverReceipt = {
  office: string;
  outgoing: string;
  incoming: string;
  closedAt: string;
  transferred: { name: string; location: string }[];
  outstanding: { name: string; location: string; note: string }[];
};

export type Handover = {
  id: string;
  positionId: string;
  positionName: string;
  outgoingMemberId: string;
  incomingMemberId: string;
  status: "open" | "closed";
  items: HandoverItem[];
  openedAt: string;
  openedBy: string;
  outgoingConfirmedAt?: string;
  incomingConfirmedAt?: string;
  closedAt?: string;
  receipt?: HandoverReceipt;
  history: MemberEvent[];
};

export type HandoverView = Handover & {
  outgoingName: string;
  incomingName: string;
  outgoingHasAccount: boolean;
  incomingHasAccount: boolean;
  viewerRole: "outgoing" | "incoming" | null;
  escalated: boolean;
};

export type StartHandoverRequest = {
  positionId: string;
  incomingMemberId: string;
};
export type MarkItemRequest = {
  handoverId: string;
  recordId: string;
  disposition: Disposition;
  note: string;
};
export type ConfirmHandoverRequest = { handoverId: string };
export type ReceiveRecordRequest = { id: string };
