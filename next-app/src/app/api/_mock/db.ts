/**
 * MOCK BACKEND: an in-memory stand-in for your real API so the template works out of the box.
 * Data resets when the server restarts.
 *
 * When your backend is ready: set NEXT_PUBLIC_API_URL in .env.local and delete the src/app/api folder.
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type {
  Project,
  User,
  Member,
  ImportReport,
  Appointment,
  Activity,
  AttendanceMark,
  Invitation,
  Permission,
  FinancialYear,
  LedgerEntry,
  RecordItem,
  Handover,
} from "@/types";
import { PERMISSIONS } from "@/constants";
import { todayInNairobi } from "@/lib/format";
import { LEVEL_PERMISSIONS } from "@/lib/permissions";

type StoredUser = User & {
  password: string;
  isOwner?: boolean;
  memberId?: string;
};
type MockDb = {
  users: StoredUser[];
  projects: Project[];
  members: Record<string, Member[]>;
  importReports: Record<string, ImportReport>;
  appointments: Record<string, Appointment[]>;
  activities: Record<string, Activity[]>;
  attendance: Record<string, Record<string, AttendanceMark>>;
  invitations: Record<string, Invitation>;
  financialYears: Record<string, FinancialYear[]>;
  ledger: Record<string, LedgerEntry[]>;
  records: Record<string, RecordItem[]>;
  handovers: Record<string, Handover[]>;
};

const SESSION_COOKIE = "session";

// Kept on globalThis so every route handler shares the same data during development.
const globalForMock = globalThis as typeof globalThis & { mockDb?: MockDb };

export const db: MockDb = (globalForMock.mockDb ??= {
  users: [
    {
      id: "1",
      name: "Demo User",
      email: "demo@example.com",
      password: "password",
    },
  ],
  projects: [
    {
      id: "1",
      name: "Website redesign",
      description: "Refresh the marketing site with the new brand.",
      status: "active",
      updatedAt: "2026-09-28T10:00:00.000Z",
    },
    {
      id: "2",
      name: "Mobile app",
      description: "Ship the first version of the iOS and Android apps.",
      status: "active",
      updatedAt: "2026-09-20T10:00:00.000Z",
    },
    {
      id: "3",
      name: "Billing migration",
      description: "Move subscriptions to the new payment provider.",
      status: "paused",
      updatedAt: "2026-08-14T10:00:00.000Z",
    },
    {
      id: "4",
      name: "Onboarding emails",
      description: "A welcome email sequence for new sign-ups.",
      status: "done",
      updatedAt: "2026-07-02T10:00:00.000Z",
    },
  ],
  members: {},
  importReports: {},
  appointments: {},
  activities: {},
  attendance: {},
  invitations: {},
  financialYears: {},
  ledger: {},
  records: {},
  handovers: {},
});

export const accessFor = (user: StoredUser) => {
  const none = { permissions: [] as Permission[], offices: [] as string[] };
  const club = user.club;
  if (!club) return none;

  //The registrant is the administrator: there are no positions yet to hold.
  if (user.isOwner)
    return { permissions: [...PERMISSIONS], offices: ["Administrator"] };

  //FR-023: access is valid only inside the term's dates.
  const term = club.term;
  const today = todayInNairobi();
  if (!term || today < term.startDate || today > term.endDate) return none;

  const held = (db.appointments?.[club.id] ?? []).filter(
    (a) =>
      a.memberId === user.memberId && !a.endedAt && a.termName === term.name,
  );

  const positions = club.positions.filter((p) =>
    held.some((a) => a.positionId === p.id),
  );

  const granted = new Set<Permission>();
  for (const position of positions)
    for (const permission of LEVEL_PERMISSIONS[
      position.accessLevel ?? "officeholder"
    ])
      granted.add(permission);

  return { permissions: [...granted], offices: positions.map((p) => p.name) };
};

/** Remove the password before sending a user to the browser. */

const toPublicUser = (user: StoredUser): User => {
  const { id, name, email, club } = user;
  return { id, name, email, club, ...accessFor(user) };
};

/** Respond with the user and set the session cookie. The cookie is just the user id, which is fine for a mock only! */
export const startSession = (user: StoredUser) => {
  const response = NextResponse.json(toPublicUser(user));
  response.cookies.set(SESSION_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return response;
};

export const endSession = () => {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
};

/** The user that owns the current request's session cookie, if any. */
export const getSessionUser = async () => {
  const userId = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = db.users.find((storedUser) => storedUser.id === userId);
  return user && toPublicUser(user);
};

export const getSessionRecord = async () => {
  const userId = (await cookies()).get(SESSION_COOKIE)?.value;

  //Returns stored user not the public copy of the user. This is useful for when you want to modify the user object in the db.

  return db.users.find((storedUser) => storedUser.id === userId);
};

/** Error responses use `{ message }`, which is what `getErrorMessage` in lib/utils expects. */
export const errorResponse = (message: string, status: number) =>
  NextResponse.json({ message }, { status });

/** Fake network latency so loading states are visible. */
export const delay = (ms = 400) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const forbid = (
  user: StoredUser | undefined,
  permissions: Permission,
) => {
  if (!user) return errorResponse("Not signed in", 401);

  return accessFor(user).permissions.includes(permissions)
    ? null
    : errorResponse("You do not have permission to do this", 403);
};
