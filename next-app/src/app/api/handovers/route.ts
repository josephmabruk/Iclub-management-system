import { NextResponse } from "next/server";
import {
  db,
  delay,
  errorResponse,
  forbid,
  getSessionRecord,
} from "@/app/api/_mock/db";
import { daysUntil } from "@/lib/format";
import type {
  Handover,
  HandoverItem,
  HandoverView,
  StartHandoverRequest,
} from "@/types";

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/** GET /api/handovers: every handover. Any officer and the patron may read them (AUD-024.1). */
export async function GET() {
  await delay();
  const user = await getSessionRecord();
  const club = user?.club;
  if (!user || !club) return errorResponse("Not signed in", 401);

  const members = db.members?.[club.id] ?? [];
  const nameOf = (id: string) =>
    members.find((m) => m.id === id)?.fullName ?? "Unknown";
  const hasAccount = (id: string) => db.users.some((u) => u.memberId === id);

  const views: HandoverView[] = (db.handovers?.[club.id] ?? [])
    .map((h) => ({
      ...h,
      outgoingName: nameOf(h.outgoingMemberId),
      incomingName: nameOf(h.incomingMemberId),
      outgoingHasAccount: hasAccount(h.outgoingMemberId),
      incomingHasAccount: hasAccount(h.incomingMemberId),
      viewerRole:
        user.memberId === h.outgoingMemberId
          ? ("outgoing" as const)
          : user.memberId === h.incomingMemberId
            ? ("incoming" as const)
            : null,
      // BR-024.4: unconfirmed for over 30 days, so it is flagged for the patron
      escalated:
        h.status === "open" && Date.now() - Date.parse(h.openedAt) > MONTH_MS,
    }))
    .sort((a, b) =>
      a.status === b.status
        ? b.openedAt.localeCompare(a.openedAt)
        : a.status === "open"
          ? -1
          : 1,
    );
  return NextResponse.json(views);
}

/** POST /api/handovers: open a handover for an office. */
export async function POST(request: Request) {
  const { positionId, incomingMemberId } =
    (await request.json()) as StartHandoverRequest;
  await delay();

  const user = await getSessionRecord();
  const club = user?.club;
  if (!user || !club?.term) return errorResponse("Not signed in", 401);
  const denied = forbid(user, "handover.manage");
  if (denied) return denied;
  const term = club.term;

  // PRE-024.2: only in the last 30 days of the term, or after it has ended
  if (daysUntil(term.endDate) > 30)
    return errorResponse(
      `A handover can start in the last 30 days of the term. This term ends on ${term.endDate}.`,
      409,
    );

  const position = club.positions.find((p) => p.id === positionId);
  if (!position) return errorResponse("That office does not exist", 404);

  const outgoingAppointment = (db.appointments?.[club.id] ?? []).find(
    (a) =>
      a.positionId === positionId && !a.endedAt && a.termName === term.name,
  );
  if (!outgoingAppointment)
    return errorResponse(
      "This office has no current holder to hand over from",
      409,
    );

  const members = db.members?.[club.id] ?? [];
  const incoming = members.find((m) => m.id === incomingMemberId);
  if (!incoming || incoming.status !== "active")
    return errorResponse("Choose an active member to take over", 409);
  if (incoming.id === outgoingAppointment.memberId)
    return errorResponse("The incoming holder must be a different person", 409);

  const list = ((db.handovers ??= {})[club.id] ??= []);
  // BR-024.2: one open handover per office
  if (list.some((h) => h.positionId === positionId && h.status === "open"))
    return errorResponse("A handover for this office is already open", 409);

  const items: HandoverItem[] = (db.records?.[club.id] ?? [])
    .filter((r) => r.officeId === positionId && r.state === "held")
    .map((r) => ({
      recordId: r.id,
      name: r.name,
      kind: r.kind,
      location: r.location,
      disposition: null,
      note: "",
    }));

  const now = new Date().toISOString();
  const handover: Handover = {
    id: crypto.randomUUID(),
    positionId,
    positionName: position.name,
    outgoingMemberId: outgoingAppointment.memberId,
    incomingMemberId: incoming.id,
    status: "open",
    items,
    openedAt: now,
    openedBy: user.name,
    history: [
      {
        id: crypto.randomUUID(),
        at: now,
        by: user.name,
        text: "Handover opened",
      },
    ],
  };
  list.push(handover);
  return NextResponse.json(handover, { status: 201 });
}
