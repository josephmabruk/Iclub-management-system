import { PERMISSIONS } from "@/constants";
import type { AccessLevel, Permission } from "@/types";

/** PROVISIONAL: the team must approve this table. Mirrors the backend. */
export const LEVEL_PERMISSIONS: Record<AccessLevel, readonly Permission[]> = {
  administrator: PERMISSIONS,
  coordinator: [
    "members.view",
    "members.manage",
    "activities.manage",
    "attendance.record",
    "records.manage",
    "finance.view",
  ],
  officeholder: [
    "members.view",
    "members.manage",
    "activities.manage",
    "attendance.record",
    "records.manage",
  ],
  treasurer: ["members.view", "finance.view", "finance.post"],
  patron: ["members.view", "finance.view"],
  viewer: ["members.view"],
};