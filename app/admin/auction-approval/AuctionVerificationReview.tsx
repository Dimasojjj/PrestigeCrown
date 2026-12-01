"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AuctionApprovalActions from "./AuctionApprovalActions";

type Status = "pending" | "needs_revision" | "approved" | "rejected";
type Submission = {
  id: string;
  customer_id: string;
  legal_name: string | null;
  date_of_birth: string | null;
  address: string | null;
  identity_number_last4: string | null;
  identity_number_reference: string | null;
  identity_document_url: string | null;
  profile_document_url: string | null;
  consent_given: boolean;
  consent_at: string | null;
  status: Status;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  customer: {
    id: string;
    auction_display_name: string | null;
    auction_access_status: string;
    auction_verified: boolean;
  } | null;
};
type History = {
  id: string;
  customer_id: string;
  previous_status: string;
  new_status: string;
  reason: string;
  changed_by_email: string | null;
  created_at: string;
};

const tabs: { key: Status; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "needs_revision", label: "Needs Revision" },
  { key: "rejected", label: "Rejected" },
  { key: "approved", label: "Approved" },
];

export default function AuctionVerificationReview() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [activeTab, setActiveTab] = useState<Status>("pending");
  const [accessTab, setAccessTab] = useState<"active" | "suspended">("active");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    // Initial skeleton state is owned by useState; clear errors after the request resolves.
    
    try {
      const [reviewResponse, accessResponse] = await Promise.all([
        fetch("/api/admin/auction-approval", { cache: "no-store" }),
        fetch("/api/admin/participant-access", { cache: "no-store" }),
      ]);
      const review = await reviewResponse.json();
      const access = await accessResponse.json();

      if (!reviewResponse.ok) {
        throw new Error(review.error || "Unable to retrieve applications.");
      }
      if (!accessResponse.ok) {
        throw new Error(access.error || "Unable to retrieve access history.");
      }

      setSubmissions(review.submissions || []);
      setHistory(access.history || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- review data is applied after both asynchronous requests resolve.
    void load();
  }, [load]);

  const counts = useMemo(
    () => ({
      pending: submissions.filter((item) => item.status === "pending").length,
      needs_revision: submissions.filter(
        (item) => item.status === "needs_revision"
      ).length,
      rejected: submissions.filter((item) => item.status === "rejected").length,
      approved: submissions.filter((item) => item.status === "approved").length,
    }),
    [submissions]
  );

  const approved = useMemo(() => {
    const latest = new Map<string, Submission>();
    submissions.forEach((item) => {
      const old = latest.get(item.customer_id);
      if (!old || Date.parse(item.created_at) > Date.parse(old.created_at)) {
        latest.set(item.customer_id, item);
      }
    });
    return [...latest.values()].filter(
      (item) => item.status === "approved" && item.customer
    );
  }, [submissions]);

  const visible = submissions.filter((item) => item.status === activeTab);
  const participants = approved.filter((item) =>
    accessTab === "suspended"
      ? item.customer?.auction_access_status === "suspended"
      : item.customer?.auction_access_status !== "suspended"
  );

  async function changeAccess(
    item: Submission,
    status: "approved" | "suspended"
  ) {
    const reason =
      window
        .prompt(
          status === "suspended"
            ? "Alasan penangguhan akses:"
            : "Reason for restoring access:"
        )
        ?.trim() || "";

    if (!reason) {
      window.alert("Alasan wajib diisi.");
      return;
    }

    if (
      !window.confirm(
        status === "suspended"
          ? "Suspend this participant's access?"
          : "Restore this participant's access?"
      )
    ) {
      return;
    }

    setBusy(item.customer_id);
    try {
      const response = await fetch("/api/admin/participant-access", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: item.customer_id,
          status,
          reason,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Unable to update access.");
      }
      await load();
    } catch (e) {
      window.alert(
        e instanceof Error ? e.message : "Something went wrong."
      );
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((number) => (
            <div key={number} className="h-20 bg-black/[0.06]" />
          ))}
        </div>
        <div className="h-12 bg-black/[0.06]" />
        {[1, 2, 3].map((number) => (
          <div key={number} className="h-36 bg-black/[0.06]" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7 grid gap-3 sm:grid-cols-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`border p-4 text-left transition ${
              activeTab === tab.key
                ? "border-[#b89a68] bg-[#c5a46d]/10"
                : "border-[#dedbd3] bg-white hover:border-[#c5a46d]"
            }`}
          >
            <span className="block text-[9px] uppercase tracking-[0.16em] text-[#85867f]">
              {tab.label}
            </span>
            <span className="mt-2 block text-2xl font-light tabular-nums">
              {counts[tab.key]}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.15em]">
            {activeTab === "approved"
              ? "APPROVED PARTICIPANTS"
              : `${activeTab.replace("_", " ").toUpperCase()} SUBMISSIONS`}
          </p>
          <p className="mt-1 text-xs text-[#85867f]">
            {activeTab === "approved"
              ? "Manage approved participants."
              : "Review participant registration requests."}
          </p>
        </div>
        <button
          onClick={() => void load()}
          className="border border-[#dedbd3] bg-white px-4 py-2 text-[9px] tracking-wider hover:border-[#c5a46d]"
        >
          REFRESH
        </button>
      </div>

      {error && (
        <div className="mb-5 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeTab === "approved" ? (
        <>
          <div className="mb-5 flex gap-2 border-b border-[#dedbd3]">
            {(["active", "suspended"] as const).map((key) => {
              const count = approved.filter((item) =>
                key === "suspended"
                  ? item.customer?.auction_access_status === "suspended"
                  : item.customer?.auction_access_status !== "suspended"
              ).length;
              return (
                <button
                  key={key}
                  onClick={() => setAccessTab(key)}
                  className={`border-b-2 px-4 py-3 text-[10px] uppercase tracking-wider ${
                    accessTab === key
                      ? "border-[#b89a68] text-[#8b7048]"
                      : "border-transparent text-black/45"
                  }`}
                >
                  {key} ({count})
                </button>
              );
            })}
          </div>

          {participants.length === 0 ? (
            <Empty
              text={
                accessTab === "active"
                  ? "There are no participants with active access."
                  : "There are no suspended participants."
              }
            />
          ) : (
            <div className="space-y-4">
              {participants.map((item) => {
                const customer = item.customer!;
                const rows = history.filter(
                  (entry) => entry.customer_id === item.customer_id
                );

                return (
                  <article
                    key={item.customer_id}
                    className="border border-[#dedbd3] bg-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                      <div>
                        <p className="text-sm font-semibold">
                          {customer.auction_display_name || "Participant"}
                        </p>
                        <p className="mt-2 text-xs text-[#9b8055]">
                          Auction name:{" "}
                          {customer.auction_display_name || "Not configured"}
                        </p>
                        <p className="mt-2 text-[10px] text-black/40">
                          Verification: Approved
                        </p>
                      </div>
                      <span
                        className={`border px-3 py-2 text-[9px] uppercase tracking-wider ${
                          accessTab === "suspended"
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-800"
                        }`}
                      >
                        {accessTab === "suspended"
                          ? "ACCESS SUSPENDED"
                          : "ACCESS ACTIVE"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eeede8] bg-[#faf9f6] p-4">
                      <button
                        onClick={() =>
                          setExpanded(
                            expanded === item.customer_id
                              ? null
                              : item.customer_id
                          )
                        }
                        className="text-[10px] tracking-wider text-[#8b7048] underline underline-offset-4"
                      >
                        {expanded === item.customer_id ? "HIDE" : "VIEW"} ACCESS
                        HISTORY ({rows.length})
                      </button>
                      <button
                        disabled={busy === item.customer_id}
                        onClick={() =>
                          void changeAccess(
                            item,
                            accessTab === "active" ? "suspended" : "approved"
                          )
                        }
                        className={`px-4 py-3 text-[9px] tracking-wider text-white disabled:opacity-40 ${
                          accessTab === "active"
                            ? "bg-red-700 hover:bg-red-800"
                            : "bg-[#17191b] hover:bg-[#9b8055]"
                        }`}
                      >
                        {busy === item.customer_id
                          ? "PROCESSING..."
                          : accessTab === "active"
                            ? "SUSPEND ACCESS"
                            : "REACTIVATE ACCESS"}
                      </button>
                    </div>

                    {expanded === item.customer_id && (
                      <div className="border-t border-[#eeede8] p-5">
                        {rows.length === 0 ? (
                          <p className="text-xs text-[#85867f]">
                            There is no access-change history yet.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {rows.map((entry) => (
                              <div
                                key={entry.id}
                                className="border-l-2 border-[#c5a46d] pl-4"
                              >
                                <p className="text-[10px] font-semibold uppercase">
                                  {entry.previous_status} → {entry.new_status}
                                </p>
                                <p className="mt-1 whitespace-pre-wrap text-xs">
                                  {entry.reason}
                                </p>
                                <p className="mt-1 text-[10px] text-[#85867f]">
                                  {new Date(entry.created_at).toLocaleString(
                                    "id-ID"
                                  )}{" "}
                                  · {entry.changed_by_email || "Admin"}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : visible.length === 0 ? (
        <Empty text="There are no applications in this tab." />
      ) : (
        <div className="space-y-5">
          {visible.map((item) => (
            <article
              key={item.id}
              className="border border-[#dedbd3] bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e7e2] px-5 py-4">
                <div>
                  <p className="text-[9px] tracking-[0.2em] text-[#9b8055]">
                    SUBMISSION
                  </p>
                  <p className="mt-1 break-all font-mono text-[10px] text-black/45">
                    {item.id}
                  </p>
                </div>
                <span className="border border-[#dedbd3] bg-[#f8f7f3] px-3 py-2 text-[9px] uppercase tracking-wider">
                  {item.status.replace("_", " ")}
                </span>
              </div>

              <div className="grid gap-7 p-5 lg:grid-cols-2 lg:p-7">
                <div className="space-y-4">
                  <Info
                    label="PARTICIPANT DISPLAY NAME"
                    value={item.customer?.auction_display_name || "Not configured"}
                  />
                  <div className="grid gap-4 border-t border-[#eeede8] pt-4 sm:grid-cols-2">
                    <Info label="PARTICIPANT FULL NAME" value={item.legal_name || "Not provided"} />
                    <Info
                      label="DATE OF BIRTH"
                      value={item.date_of_birth ? new Date(item.date_of_birth).toLocaleDateString("id-ID") : "Not provided"}
                    />
                    <Info label="PARTICIPANT REFERENCE" value={item.identity_number_reference || (item.identity_number_last4 ? `•••• ${item.identity_number_last4}` : "Not provided")} />
                    <Info label="CONSENT" value={item.consent_given ? "Confirmed" : "Not confirmed"} />
                    <div className="sm:col-span-2">
                      <Info label="PARTICIPANT ADDRESS" value={item.address || "Not provided"} />
                    </div>
                  </div>
                  <div className="grid gap-3 border-t border-[#eeede8] pt-4 sm:grid-cols-2">
                    <DocumentLink label="IDENTITY DOCUMENT" url={item.identity_document_url} />
                    <DocumentLink label="PARTICIPANT PHOTO" url={item.profile_document_url} />
                  </div>
                  {item.admin_note && (
                    <div className="border-l-2 border-[#c5a46d] bg-[#f8f7f3] p-4">
                      <p className="text-[9px] tracking-wider text-[#9b8055]">
                        ADMIN NOTE
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-5">
                        {item.admin_note}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#e8e1d4] bg-[#faf8f4] p-5">
                  <p className="text-[9px] font-semibold tracking-[0.18em] text-[#9b8055]">
                    REGISTRATION REVIEW
                  </p>
                  <p className="mt-3 text-xs leading-6 text-[#6f6a60]">
                    Check participant details, reference numbers, document completeness, and consent before making a review decision.
                  </p>
                  <p className="mt-4 border-t border-[#e8e1d4] pt-4 text-[10px] leading-5 text-[#8a8377]">
                    Consent recorded: {item.consent_at ? new Date(item.consent_at).toLocaleString("id-ID") : "Not recorded"}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t border-[#e8e7e2] bg-[#faf9f6] p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[9px] tracking-wider text-[#85867f]">
                    SUBMITTED AT
                  </p>
                  <p className="mt-1 text-xs">
                    {new Date(item.created_at).toLocaleString("id-ID")}
                  </p>
                </div>
                <AuctionApprovalActions
                  submissionId={item.id}
                  status={item.status}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function DocumentLink({ label, url }: { label: string; url: string | null }) {
  return (
    <div>
      <p className="text-[9px] tracking-[0.18em] text-[#85867f]">{label}</p>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer" className="mt-2 inline-flex text-xs text-[#8b7048] underline underline-offset-4 hover:text-black">
          VIEW DOCUMENT
        </a>
      ) : (
        <p className="mt-2 text-xs text-black/35">Not uploaded</p>
      )}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="border border-[#dedbd3] bg-white px-5 py-16 text-center text-sm text-[#85867f]">
      {text}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[9px] tracking-[0.18em] text-[#85867f]">{label}</p>
      <p className="mt-2 whitespace-pre-wrap text-sm">{value}</p>
    </div>
  );
}
