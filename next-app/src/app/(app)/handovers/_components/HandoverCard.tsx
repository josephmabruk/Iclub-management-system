"use client";

import { useState } from "react";
import StatusChip from "@/components/shared/StatusChip";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import InviteHolder from "@/app/(app)/leadership/_components/InviteHolder";
import { RECORD_KINDS } from "@/constants";
import { formatDateTime } from "@/lib/format";
import { getErrorMessage } from "@/lib/utils";
import {
  useConfirmHandoverMutation,
  useMarkHandoverItemMutation,
} from "@/store/api/handoversApi";
import type { Disposition, HandoverItem, HandoverView } from "@/types";

type ItemRowProps = {
  handover: HandoverView;
  item: HandoverItem;
  canMark: boolean;
};

const ItemRow = ({ handover, item, canMark }: ItemRowProps) => {
  /**VARIABLES */
  const [mark, { isLoading, error }] = useMarkHandoverItemMutation();
  const [asking, setAsking] = useState(false);

  /**FUNCTIONS */
  const save = async (disposition: Disposition, note: string) => {
    const result = await mark({
      handoverId: handover.id,
      recordId: item.recordId,
      disposition,
      note,
    });
    if (!result.error) setAsking(false);
  };

  const handleOutstanding = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save("outstanding", String(form.get("note") ?? ""));
  };

  /**COMPONENT */
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="muted text-xs">
            {RECORD_KINDS[item.kind]} · {item.location}
          </p>
        </div>
        {item.disposition === "transferred" && (
          <StatusChip label="Transferred" tone="good" />
        )}
        {item.disposition === "outstanding" && (
          <StatusChip label="Outstanding" tone="warn" />
        )}
        {!item.disposition && <StatusChip label="Not marked" tone="neutral" />}
      </div>
      {item.note && <p className="text-xs text-amber-800">Note: {item.note}</p>}

      {canMark && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={item.disposition === "transferred" ? "primary" : "ghost"}
            loading={isLoading}
            onClick={() => save("transferred", "")}
          >
            Transferred
          </Button>
          <Button
            size="sm"
            variant={item.disposition === "outstanding" ? "primary" : "ghost"}
            onClick={() => setAsking(true)}
          >
            Outstanding
          </Button>
        </div>
      )}

      {asking && (
        <form
          onSubmit={handleOutstanding}
          className="flex flex-col gap-2 rounded-lg bg-warn-50 p-3"
        >
          <Input
            id={`note-${item.recordId}`}
            name="note"
            label="Note (required)"
            hint="Where is it, and who will bring it?"
            defaultValue={item.note}
            required
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" loading={isLoading}>
              Save
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setAsking(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {getErrorMessage(error)}
        </p>
      )}
    </li>
  );
};

type PartyProps = {
  label: string;
  name: string;
  isYou: boolean;
  confirmedAt?: string;
  memberId: string;
  hasAccount: boolean;
  canInvite: boolean;
};

const Party = ({
  label,
  name,
  isYou,
  confirmedAt,
  memberId,
  hasAccount,
  canInvite,
}: PartyProps) => (
  <div className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-4">
    <p className="muted text-xs">{label}</p>
    <p className="text-lg font-semibold">
      {name}{" "}
      {isYou && (
        <span className="text-sm font-medium text-brand-700">(you)</span>
      )}
    </p>
    <div>
      {confirmedAt ? (
        <StatusChip label="Confirmed" tone="good" />
      ) : (
        <StatusChip label="Awaiting confirmation" tone="neutral" />
      )}
    </div>
    {confirmedAt && (
      <p className="muted text-xs">{formatDateTime(confirmedAt)}</p>
    )}
    {!hasAccount && canInvite && (
      <InviteHolder memberId={memberId} memberName={name} />
    )}
    {!hasAccount && !canInvite && (
      <p className="muted text-xs">Has no login yet, so cannot confirm.</p>
    )}
  </div>
);

const HandoverCard = ({
  handover,
  canManage,
}: {
  handover: HandoverView;
  canManage: boolean;
}) => {
  /**VARIABLES */
  const [confirm, { isLoading, error }] = useConfirmHandoverMutation();
  const open = handover.status === "open";
  const unmarked = handover.items.filter((i) => !i.disposition).length;
  const mine =
    handover.viewerRole === "outgoing"
      ? handover.outgoingConfirmedAt
      : handover.viewerRole === "incoming"
        ? handover.incomingConfirmedAt
        : undefined;
  const canMark = open && (handover.viewerRole === "outgoing" || canManage);

  /**COMPONENT */
  return (
    <Card
      header={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {handover.positionName} handover
          </h2>
          <div className="flex gap-2">
            <StatusChip
              label={open ? "Open" : "Closed"}
              tone={open ? "warn" : "good"}
            />
            {handover.escalated && (
              <StatusChip label="Escalated to patron" tone="bad" />
            )}
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Party
            label="Outgoing officeholder"
            name={handover.outgoingName}
            isYou={handover.viewerRole === "outgoing"}
            confirmedAt={handover.outgoingConfirmedAt}
            memberId={handover.outgoingMemberId}
            hasAccount={handover.outgoingHasAccount}
            canInvite={canManage && open}
          />
          <Party
            label="Incoming officeholder"
            name={handover.incomingName}
            isYou={handover.viewerRole === "incoming"}
            confirmedAt={handover.incomingConfirmedAt}
            memberId={handover.incomingMemberId}
            hasAccount={handover.incomingHasAccount}
            canInvite={canManage && open}
          />
        </div>

        <section>
          <h3 className="mb-1 font-semibold">Custody checklist</h3>
          <p className="muted text-xs">
            Records where things are held. It does not store files or passwords.
          </p>
          {handover.items.length === 0 ? (
            <p className="muted py-3 text-sm">
              This office holds no registered items.
            </p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {handover.items.map((item) => (
                <ItemRow
                  key={item.recordId}
                  handover={handover}
                  item={item}
                  canMark={canMark}
                />
              ))}
            </ul>
          )}
        </section>

        {open && (
          <div className="flex flex-col gap-2 rounded-lg bg-page p-4">
            <p className="text-sm font-medium">
              Closes when both parties have confirmed.
            </p>
            {handover.viewerRole ? (
              <>
                <Button
                  loading={isLoading}
                  disabled={unmarked > 0 || Boolean(mine)}
                  onClick={() => confirm({ handoverId: handover.id })}
                >
                  {mine ? "You have confirmed" : "Confirm my part"}
                </Button>
                {unmarked > 0 && (
                  <p className="muted text-xs">
                    Mark every item before confirming ({unmarked} left).
                  </p>
                )}
                {mine && (
                  <p className="muted text-xs">Waiting for the other person.</p>
                )}
              </>
            ) : (
              <p className="muted text-sm">
                Only {handover.outgoingName} and {handover.incomingName} can
                confirm. Nobody else, including the administrator, can confirm
                for them.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {getErrorMessage(error)}
              </p>
            )}
          </div>
        )}

        {handover.receipt && (
          <section className="rounded-lg border border-brand-200 bg-brand-50 p-4 text-sm">
            <h3 className="font-semibold">Handover receipt</h3>
            <p className="mt-1">
              {handover.receipt.office}: {handover.receipt.outgoing} to{" "}
              {handover.receipt.incoming}. Closed{" "}
              {formatDateTime(handover.receipt.closedAt)}.
            </p>
            <p className="mt-3 font-medium">
              Transferred ({handover.receipt.transferred.length})
            </p>
            <ul className="list-disc pl-5">
              {handover.receipt.transferred.map((t) => (
                <li key={t.name}>
                  {t.name} · {t.location}
                </li>
              ))}
            </ul>
            <p className="mt-3 font-medium">
              Outstanding ({handover.receipt.outstanding.length})
            </p>
            <ul className="list-disc pl-5">
              {handover.receipt.outstanding.map((o) => (
                <li key={o.name}>
                  {o.name} · {o.location}. {o.note}
                </li>
              ))}
            </ul>
            <p className="muted mt-3 text-xs">
              This receipt is immutable. Both parties and every officer can find
              it here.
            </p>
          </section>
        )}

        <details>
          <summary className="cursor-pointer text-sm text-brand-700">
            History ({handover.history.length})
          </summary>
          <ol className="mt-2 flex flex-col gap-2 border-l-2 border-gray-200 pl-3 text-xs">
            {handover.history.map((event) => (
              <li key={event.id}>
                <p>{event.text}</p>
                <p className="muted">
                  {event.by} · {formatDateTime(event.at)}
                </p>
              </li>
            ))}
          </ol>
        </details>
      </div>
    </Card>
  );
};

export default HandoverCard;
