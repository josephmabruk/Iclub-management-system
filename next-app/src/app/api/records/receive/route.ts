import { NextResponse } from "next/server";
import {
  db,
  delay,
  errorResponse,
  forbid,
  getSessionRecord,
} from "@/app/api/_mock/db";
import type { ReceiveRecordRequest } from "@/types";

/** POST /api/records/receive: an outstanding item has now reached its office. */
export async function POST(request: Request) {
  const { id } = (await request.json()) as ReceiveRecordRequest;
  await delay();

  const user = await getSessionRecord();
  const club = user?.club;
  if (!user || !club) return errorResponse("Not signed in", 401);
  const denied = forbid(user, "records.manage");
  if (denied) return denied;

  const item = (db.records?.[club.id] ?? []).find((r) => r.id === id);
  if (!item) return errorResponse("That item does not exist", 404);
  if (!item.outstanding)
    return errorResponse("This item is not outstanding", 409);

  item.custodyLog.push({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    by: user.name,
    fromOfficeId: item.officeId,
    toOfficeId: item.officeId,
    reason: `Outstanding item received by ${user.name}`,
  });
  delete item.outstanding;
  return NextResponse.json(item);
}
