"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import StateLoading from "@/components/ui/StateLoading";
import { usePermissions } from "@/hooks/usePermissions";
import { useGetHandoversQuery } from "@/store/api/handoversApi";
import HandoverCard from "./HandoverCard";
import StartHandoverForm from "./StartHandoverForm";

const HandoversContent = () => {
  /**VARIABLES (all hooks first) */
  const { can } = usePermissions();
  const { data: handovers, isLoading, isError } = useGetHandoversQuery();
  const [starting, setStarting] = useState(false);

  /**COMPONENT */
  if (isLoading) return <StateLoading label="Loading handovers..." />;
  if (isError || !handovers) {
    return (
      <p role="alert" className="text-sm text-red-600">
        Could not load handovers. Refresh to try again.
      </p>
    );
  }

  const canManage = can("handover.manage");
  const openIds = handovers
    .filter((h) => h.status === "open")
    .map((h) => h.positionId);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Handovers</h1>
          <p className="muted">
            A clear record of what passes from one officeholder to the next,
            with a receipt both people keep.
          </p>
        </div>
        {canManage && !starting && (
          <Button onClick={() => setStarting(true)}>Start a handover</Button>
        )}
      </header>

      {starting && (
        <Card title="Start a handover">
          <StartHandoverForm
            openPositionIds={openIds}
            onDone={() => setStarting(false)}
          />
        </Card>
      )}

      {handovers.length === 0 ? (
        <p className="muted text-sm">
          No handovers yet.{" "}
          {canManage
            ? "Start one in the last 30 days of the term."
            : "The administrator starts a handover when a term is ending."}
        </p>
      ) : (
        handovers.map((handover) => (
          <HandoverCard
            key={handover.id}
            handover={handover}
            canManage={canManage}
          />
        ))
      )}
    </div>
  );
};

export default HandoversContent;
