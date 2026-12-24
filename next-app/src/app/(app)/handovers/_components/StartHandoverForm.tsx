"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { getErrorMessage } from "@/lib/utils";
import { useStartHandoverMutation } from "@/store/api/handoversApi";
import { useGetLeadershipQuery } from "@/store/api/leadershipApi";
import { useGetMembersQuery } from "@/store/api/membersApi";

type Props = { openPositionIds: string[]; onDone: () => void };

const SELECT =
  "w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm";

const StartHandoverForm = ({ openPositionIds, onDone }: Props) => {
  /**VARIABLES */
  const { data: rows } = useGetLeadershipQuery();
  const { data: members } = useGetMembersQuery();
  const [start, { isLoading, error }] = useStartHandoverMutation();
  const [positionId, setPositionId] = useState("");

  const positions = (rows ?? []).filter(
    (row) => row.holder && !openPositionIds.includes(row.positionId),
  );
  const outgoingId = positions.find((row) => row.positionId === positionId)
    ?.holder?.memberId;
  const candidates = (members ?? []).filter(
    (m) => m.status === "active" && m.id !== outgoingId,
  );

  /**FUNCTIONS */
  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await start({
      positionId,
      incomingMemberId: String(form.get("incomingMemberId")),
    });
    if (!result.error) onDone();
  };

  /**COMPONENT */
  if (positions.length === 0) {
    return (
      <p className="muted text-sm">
        There is no office with a current holder and no open handover. Appoint
        someone on the Leadership page first.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="muted text-sm">
        A handover can start in the last 30 days of the term. It lists every
        item the office holds, and closes only when both people confirm.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="ho-position"
            className="mb-1 block text-sm font-medium"
          >
            Office
          </label>
          <select
            id="ho-position"
            value={positionId}
            onChange={(e) => setPositionId(e.target.value)}
            required
            className={SELECT}
          >
            <option value="">Choose an office</option>
            {positions.map((row) => (
              <option key={row.positionId} value={row.positionId}>
                {row.positionName} (held by {row.holder?.fullName})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="ho-incoming"
            className="mb-1 block text-sm font-medium"
          >
            Incoming holder
          </label>
          <select
            id="ho-incoming"
            name="incomingMemberId"
            required
            className={SELECT}
          >
            <option value="">Choose an active member</option>
            {candidates.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName} · {m.memberNumber}
              </option>
            ))}
          </select>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {getErrorMessage(error)}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" loading={isLoading}>
          Start handover
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

export default StartHandoverForm;
