import { NextResponse } from "next/server";
import {
  db,
  delay,
  errorResponse,
  forbid,
  getSessionRecord,
} from "@/app/api/_mock/db";
import type { MarkItemRequest } from "@/types";

/** POST /api/handovers/mark: mark one item transferred or outstanding. */
export async function POST(request: Request) {
  const { handoverId, recordId, disposition, note } =
    (await request.json()) as MarkItemRequest;
  await delay();

  const user = await getSessionRecord();
  const club = user?.club;
  if (!user || !club) return errorResponse("Not signed in", 401);

  const handover = (db.handovers?.[club.id] ?? []).find(
    (h) => h.id === handoverId,
  );
  if (!handover) return errorResponse("That handover does not exist", 404);
  if (handover.status === "closed")
    return errorResponse("A closed handover cannot be changed", 409);

  // The outgoing holder knows what they are handing over. The administrator may also mark.
  if (user.memberId !== handover.outgoingMemberId) {
    const denied = forbid(user, "handover.manage");
    if (denied) return denied;
  }

  const item = handover.items.find((i) => i.recordId === recordId);
  if (!item)
    return errorResponse("That item is not part of this handover", 404);
  if (disposition !== "transferred" && disposition !== "outstanding")
    return errorResponse("Choose transferred or outstanding", 400);

  const why = note?.trim() ?? "";
  if (disposition === "outstanding" && !why)
    return errorResponse("A note is required for an outstanding item", 400);

  const now = new Date().toISOString();
  item.disposition = disposition;
  item.note = disposition === "outstanding" ? why : "";
  handover.history.push({
    id: crypto.randomUUID(),
    at: now,
    by: user.name,
    text: `${item.name}: ${disposition}${why ? ` (${why})` : ""}`,
  });

  // Nobody should have confirmed a state that has since changed.
  if (handover.outgoingConfirmedAt || handover.incomingConfirmedAt) {
    handover.outgoingConfirmedAt = undefined;
    handover.incomingConfirmedAt = undefined;
    handover.history.push({
      id: crypto.randomUUID(),
      at: now,
      by: "System",
      text: "Confirmations were reset because an item changed",
    });
  }
  return NextResponse.json(handover);
}
