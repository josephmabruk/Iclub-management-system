import { NextResponse } from "next/server";
import { db, delay, errorResponse, getSessionRecord } from "@/app/api/_mock/db";
import type { ConfirmHandoverRequest, HandoverReceipt } from "@/types";

/** POST /api/handovers/confirm: one party confirms. The second confirmation closes the handover. */
export async function POST(request: Request) {
  const { handoverId } = (await request.json()) as ConfirmHandoverRequest;
  await delay();

  const user = await getSessionRecord();
  const club = user?.club;
  if (!user || !club) return errorResponse("Not signed in", 401);

  const handover = (db.handovers?.[club.id] ?? []).find(
    (h) => h.id === handoverId,
  );
  if (!handover) return errorResponse("That handover does not exist", 404);
  if (handover.status === "closed")
    return errorResponse("This handover is already closed", 409);

  // BR-024.1: only the two named parties, never an administrator on their behalf.
  const role =
    user.memberId === handover.outgoingMemberId
      ? "outgoing"
      : user.memberId === handover.incomingMemberId
        ? "incoming"
        : null;
  if (!role)
    return errorResponse(
      "Only the two people named on this handover can confirm it",
      403,
    );

  const key =
    role === "outgoing" ? "outgoingConfirmedAt" : "incomingConfirmedAt";
  if (handover[key])
    return errorResponse("You have already confirmed this handover", 409);

  const members = db.members?.[club.id] ?? [];
  const outgoing = members.find((m) => m.id === handover.outgoingMemberId);
  const incoming = members.find((m) => m.id === handover.incomingMemberId);
  if (!outgoing || !incoming)
    return errorResponse("A member record for this handover is missing", 409);

  // TODO (HANDOVER_INCOMPLETE): if any item in handover.items has no
  //   disposition yet, return a 409 error whose message names them:
  //   `These items are not marked yet: ${names}`   (names joined with ", ")
  const unmarked = handover.items.filter((i) => !i.disposition);
  if (unmarked.length > 0) {
    const names = unmarked.map((i) => i.name).join(", ");
    return errorResponse(`These items are not marked yet: ${names}`, 409);
  }

  const now = new Date().toISOString();
  handover[key] = now;
  handover.history.push({
    id: crypto.randomUUID(),
    at: now,
    by: user.name,
    text: `${role === "outgoing" ? "Outgoing" : "Incoming"} party confirmed`,
  });

  // AC-024.2: one confirmation alone never closes a handover.
  if (!(handover.outgoingConfirmedAt && handover.incomingConfirmedAt))
    return NextResponse.json(handover);

  // Both confirmed: close everything in one go.
  const appointments = ((db.appointments ??= {})[club.id] ??= []);
  const ending = appointments.find(
    (a) =>
      a.positionId === handover.positionId &&
      !a.endedAt &&
      a.memberId === outgoing.id,
  );
  if (ending) ending.endedAt = now;
  appointments.push({
    id: crypto.randomUUID(),
    positionId: handover.positionId,
    memberId: incoming.id,
    termName: ending?.termName ?? club.term?.name ?? "",
    appointedAt: now,
    appointedBy: "Handover",
  });

  const event = (text: string) => ({
    id: crypto.randomUUID(),
    at: now,
    by: "Handover",
    text,
  });
  outgoing.history.push(event(`Left office: ${handover.positionName}`));
  incoming.history.push(
    event(`Appointed ${handover.positionName} by handover`),
  );

  const records = db.records?.[club.id] ?? [];
  const receipt: HandoverReceipt = {
    office: handover.positionName,
    outgoing: outgoing.fullName,
    incoming: incoming.fullName,
    closedAt: now,
    transferred: [],
    outstanding: [],
  };

  for (const item of handover.items) {
    const record = records.find((r) => r.id === item.recordId);
    if (!record) continue;
    const log = (reason: string) =>
      record.custodyLog.push({
        id: crypto.randomUUID(),
        at: now,
        by: "Handover",
        fromOfficeId: record.officeId,
        toOfficeId: record.officeId,
        reason,
        handoverId: handover.id,
      });

    if (item.disposition === "transferred") {
      delete record.outstanding;
      log(`Handed over to ${incoming.fullName}`);
      receipt.transferred.push({ name: item.name, location: item.location });
    } else {
      record.outstanding = {
        note: item.note,
        handoverId: handover.id,
        since: now,
      };
      log(`Left outstanding at handover: ${item.note}`);
      receipt.outstanding.push({
        name: item.name,
        location: item.location,
        note: item.note,
      });
    }
  }

  handover.status = "closed";
  handover.closedAt = now;
  handover.receipt = receipt;
  handover.history.push(event("Handover closed and receipt issued"));
  return NextResponse.json(handover);
}
