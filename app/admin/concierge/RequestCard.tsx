
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
  import PaymentProofReview from "./PaymentProofReview";

  type Message = {
    id: string;
    conversation_id: string;
    sender_type: "customer" | "admin";
    message: string;
    created_at: string;
    read_at?: string | null;
  };

  type RequestCardProps = {
    id: string;
    category: "configuration" | "enquiry";
    vehicleName: string;
    status: string;
    createdAt: string;
    conversationId?: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    paint?: string;
    wheel?: string;
    interior?: string;
    enquiryType?: string;
    driverEligibilityConfirmed?: boolean | null;
    driverLicenseConfirmed?: boolean | null;
    note?: string;
    scheduledAt?: string | null;
    approvalStatus?: string;
    inspectionFeeAmount?: number | null;
    inspectionPaymentStatus?: string;
    dpAmount?: number | null;
    dpPaymentStatus?: string;
    finalPaymentAmount?: number | null;
    finalPaymentStatus?: string;
    finalPaymentDueAt?: string | null;
    handoverScheduledAt?: string | null;
    handoverLocation?: string | null;
    handoverStatus?: string;
    handoverNote?: string | null;
    adminNote?: string | null;
  };

  const statuses = [
    "pending",
    "processing",
    "replied",
    "completed",
    "cancelled",
  ];

  const statusLabels: Record<string, string> = {
    pending: "Pending",
    processing: "In progress",
    replied: "Replied",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  const statusStyles: Record<string, string> = {
    pending: "border-amber-200 bg-amber-50 text-amber-700",
    processing: "border-[#E8DFC9] bg-[#F8F4EA] text-[#8B6828]",
    replied: "border-emerald-200 bg-emerald-50 text-emerald-700",
    completed: "border-[#D8E5DA] bg-[#F1F6F1] text-[#54745C]",
    cancelled: "border-red-200 bg-red-50 text-red-700",
  };

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  export default function RequestCard({
    id,
    category,
    vehicleName,
    status: initialStatus,
    createdAt,
    conversationId,
    customerName,
    customerEmail,
    customerPhone,
    paint,
    wheel,
    interior,
    enquiryType,
    driverEligibilityConfirmed,
    driverLicenseConfirmed,
    note,
    scheduledAt,
    approvalStatus: initialApprovalStatus,
    inspectionFeeAmount,
    inspectionPaymentStatus: initialInspectionPaymentStatus,
    dpAmount,
    dpPaymentStatus: initialDpPaymentStatus,
    finalPaymentAmount,
    finalPaymentStatus: initialFinalPaymentStatus,
    finalPaymentDueAt,
    handoverScheduledAt,
    handoverLocation,
    handoverStatus: initialHandoverStatus,
    handoverNote: initialHandoverNote,
    adminNote: initialAdminNote,
  }: RequestCardProps) {
    const [status, setStatus] = useState(initialStatus || "pending");
    const router = useRouter();
    const [workflowType, setWorkflowType] = useState(enquiryType || "other");
    const [driverAgeConfirmed, setDriverAgeConfirmed] = useState(driverEligibilityConfirmed === true);
    const [driverLicenceConfirmed, setDriverLicenceConfirmed] = useState(driverLicenseConfirmed === true);
    const [approvalStatus, setApprovalStatus] = useState(initialApprovalStatus || "pending");
    const [appointment, setAppointment] = useState(scheduledAt?.slice(0, 16) || "");
    const [inspectionFee, setInspectionFee] = useState(inspectionFeeAmount == null ? "" : String(inspectionFeeAmount));
    const [inspectionPayment, setInspectionPayment] = useState(initialInspectionPaymentStatus || "not_required");
    const [dpValue, setDpValue] = useState(dpAmount == null ? "" : String(dpAmount));
    const [dpPayment, setDpPayment] = useState(initialDpPaymentStatus || "not_required");
    const [finalPaymentValue, setFinalPaymentValue] = useState(finalPaymentAmount == null ? "" : String(finalPaymentAmount));
    const [finalPayment, setFinalPayment] = useState(initialFinalPaymentStatus || "not_required");
    const [finalPaymentDue, setFinalPaymentDue] = useState(finalPaymentDueAt?.slice(0, 16) || "");
    const [handoverAppointment, setHandoverAppointment] = useState(handoverScheduledAt?.slice(0, 16) || "");
    const [handoverPlace, setHandoverPlace] = useState(handoverLocation || "");
    const [handover, setHandover] = useState(initialHandoverStatus || "not_scheduled");
    const [handoverNote, setHandoverNote] = useState(initialHandoverNote || "");
    const [adminNote, setAdminNote] = useState(initialAdminNote || "");
    const [savingWorkflow, setSavingWorkflow] = useState(false);
    const displayStatusLabels: Record<string, string> =
      workflowType === "test_drive"
        ? {
            pending: "Awaiting confirmation",
            processing: "Approved",
            replied: "Schedule updated",
            completed: "Completed",
            cancelled: "Cancelled",
          }
        : statusLabels;
    const [expanded, setExpanded] = useState(false);
    const [chatOpen, setChatOpen] = useState(false);

    const [saving, setSaving] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [refreshingMessages, setRefreshingMessages] = useState(false);
    const [sending, setSending] = useState(false);

    const [error, setError] = useState("");
    const [chatError, setChatError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [messages, setMessages] = useState<Message[]>([]);
    const [reply, setReply] = useState("");

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
useEffect(() => {
      if (chatOpen && !loadingMessages) {
        messagesEndRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
      }
    }, [messages, chatOpen, loadingMessages]);

    async function updateStatus(nextStatus: string) {
      if (saving || nextStatus === status) return;

      const previousStatus = status;

      setSaving(true);
      setError("");
      setSuccessMessage("");
      setStatus(nextStatus);

      try {
        const response = await fetch("/api/admin/concierge/status", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id,
            category,
            status: nextStatus,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to update status.");
        }

        setSuccessMessage("Request status updated successfully.");
      } catch (err) {
        setStatus(previousStatus);
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setSaving(false);
      }
    }

    const loadMessages = useCallback(
      async (showRefresh = false) => {
        if (!conversationId) {
          setChatError("This conversation is not linked to the request.");
          return;
        }

        if (showRefresh) {
          setRefreshingMessages(true);
        } else {
          setLoadingMessages(true);
        }

        setChatError("");

        try {
          const response = await fetch(
            `/api/admin/concierge/messages?conversation_id=${encodeURIComponent(conversationId)}`,
            { cache: "no-store" }
          );

          const result = await response.json();

          if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to load messages.");
          }

          setMessages(result.messages || []);
        } catch (err) {
          setChatError(
            err instanceof Error ? err.message : "Unable to load conversation."
          );
        } finally {
          setLoadingMessages(false);
          setRefreshingMessages(false);
        }
      },
      [conversationId]
    );

    async function openConversation() {
      setChatOpen(true);
      setSuccessMessage("");
      await loadMessages();
    }

    async function refreshConversation() {
      if (loadingMessages || refreshingMessages) return;
      await loadMessages(true);
    }

    async function sendReply() {
      const messageText = reply.trim();

      if (!conversationId || !messageText || sending || loadingMessages) {
        return;
      }

      setSending(true);
      setChatError("");
      setSuccessMessage("");

      try {
        const response = await fetch("/api/admin/concierge/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            conversation_id: conversationId,
            message: messageText,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to send reply.");
        }

        setMessages((current) => {
          if (current.some((item) => item.id === result.data.id)) {
            return current;
          }

          return [...current, result.data];
        });

        setReply("");
        setSuccessMessage("Reply sent successfully.");

        if (result.request_status_updated) {
          setStatus("replied");
        }

        textareaRef.current?.focus();
      } catch (err) {
        setChatError(
          err instanceof Error ? err.message : "Unable to send reply."
        );
      } finally {
        setSending(false);
      }
    }

    async function saveWorkflow() {
      if (category !== "enquiry" || savingWorkflow) return;
      const isWorkflowTransfer = workflowType !== (enquiryType || "other");
      if (isWorkflowTransfer && workflowType === "test_drive") {
        if (!driverAgeConfirmed || !driverLicenceConfirmed) {
          setError("Confirm the customer's legal driving eligibility and valid licence from the Concierge conversation first.");
          return;
        }
        if (!appointment) {
          setError("Set the proposed Test Drive date and time before moving this conversation.");
          return;
        }
      }
      if (isWorkflowTransfer && workflowType === "purchase_intention") {
        if (approvalStatus !== "approved" || !Number.isSafeInteger(Number(dpValue)) || Number(dpValue) <= 0) {
          setError("Approve the agreed purchase and enter the down payment amount before moving this conversation.");
          return;
        }
      }
      if (workflowType === "test_drive" && approvalStatus === "approved") {
        if (!driverAgeConfirmed || !driverLicenceConfirmed) {
          setError("The customer must confirm legal driving eligibility and a valid driving licence.");
          return;
        }
        if (!appointment) {
          setError("Set the Test Drive date and time before approving this request.");
          return;
        }
      }
      const nextRequestStatus = workflowType === "test_drive"
        ? status === "completed" || status === "cancelled"
          ? status
          : approvalStatus === "rejected"
            ? "cancelled"
            : approvalStatus === "approved"
              ? "replied"
              : "pending"
        : isWorkflowTransfer && workflowType === "purchase_intention" && approvalStatus === "approved"
          ? "processing"
          : status;
      const nextDpPaymentStatus =
        workflowType === "purchase_intention" &&
        Number(dpValue) > 0 &&
        ["not_required", "rejected"].includes(dpPayment)
          ? "pending"
          : dpPayment;
      setSavingWorkflow(true);
      setError("");
      setSuccessMessage("");
      try {
        const response = await fetch("/api/admin/concierge/status", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id,
            category,
            status: nextRequestStatus,
            workflow: {
              ...(isWorkflowTransfer ? { enquiry_type: workflowType } : {}),
              ...(workflowType === "test_drive" ? {
                driver_eligibility_confirmed: driverAgeConfirmed,
                driver_license_confirmed: driverLicenceConfirmed,
              } : {}),
              approval_status: approvalStatus,
              scheduled_at: appointment ? new Date(appointment).toISOString() : null,
              inspection_fee_amount: inspectionFee === "" ? null : Number(inspectionFee),
              inspection_payment_status: inspectionPayment,
              dp_amount: dpValue === "" ? null : Number(dpValue),
              dp_payment_status: nextDpPaymentStatus,
              final_payment_amount: finalPaymentValue === "" ? null : Number(finalPaymentValue),
              final_payment_due_at: finalPaymentDue ? new Date(finalPaymentDue).toISOString() : null,
              handover_scheduled_at: handoverAppointment ? new Date(handoverAppointment).toISOString() : null,
              handover_location: handoverPlace,
              handover_status: handover,
              handover_note: handoverNote,
              admin_note: adminNote,
            },
          }),
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "Unable to save workflow.");
        if (Number(finalPaymentValue) > 0 && dpPayment === "verified" && ["not_required", "rejected"].includes(finalPayment)) {
          setFinalPayment("pending");
        } else if (!Number(finalPaymentValue)) {
          setFinalPayment("not_required");
        }
        if (nextRequestStatus !== status) setStatus(nextRequestStatus);
        setDpPayment(nextDpPaymentStatus);
        setSuccessMessage(isWorkflowTransfer ? "Conversation moved to the selected workflow." : "Concierge workflow saved.");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to save workflow.");
      } finally {
        setSavingWorkflow(false);
      }
    }

    const isConfiguration = category === "configuration";
    const isTerminalStatus =
      status === "completed" || status === "cancelled";

    return (
      <article className="overflow-hidden rounded-xl border border-[#E3E0D8] bg-white p-5">
        {/* HEADER */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold tracking-[0.18em] text-[#8B6828]">
                {isConfiguration ? "CONFIGURATION REQUEST" : "VEHICLE ENQUIRY"}
              </span>
              <span className="text-[#202527]/20">/</span>
              <span className="text-[10px] text-[#687074]">
                {id.slice(0, 8).toUpperCase()}
              </span>
            </div>

            <h3 className="text-lg font-semibold text-[#202527]">
              {vehicleName}
            </h3>

            <p className="mt-2 text-xs text-[#687074]">
              Submitted {formatDate(createdAt)}
            </p>
          </div>

          <span
            className={`rounded-full border px-3 py-1.5 text-[11px] font-medium ${
              statusStyles[status] || "border-[#E3E0D8] bg-[#F3F0E8] text-[#626B70]"
            }`}
          >
            {displayStatusLabels[status] || status}
          </span>
        </div>

        {/* ACTIONS */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[#E3E0D8] pt-4 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            className="rounded-lg border border-[#DDD8CC] px-4 py-2.5 text-sm text-[#202527]/75 transition hover:border-[#C5A66A]/60 hover:text-[#8B6828]"
          >
            {expanded ? "Hide Details" : "View Details"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (chatOpen) {
                setChatOpen(false);
              } else {
                openConversation();
              }
            }}
            className="rounded-lg border border-[#C5A66A]/40 px-4 py-2.5 text-sm text-[#8B6828] transition hover:bg-[#8B6828] hover:text-white"
          >
            {chatOpen ? "Close Conversation" : "Open Conversation"}
          </button>

          <div className="flex items-center gap-2 sm:ml-auto">
            <span className="text-xs text-[#687074]">Update status</span>

            <select
              value={status}
              disabled={saving}
              onChange={(event) => updateStatus(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527] outline-none focus:border-[#8B6828] disabled:opacity-50 sm:flex-none"
            >
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {displayStatusLabels[item]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {saving && (
          <p className="mt-3 text-xs text-[#687074]">Updating status...</p>
        )}

        {error && (
          <p className="mt-3 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-700">
            {error}
          </p>
        )}

        {successMessage && !chatOpen && (
          <p className="mt-3 text-xs text-emerald-700">{successMessage}</p>
        )}

        {!isConfiguration && !["vehicle_inspection", "test_drive", "purchase_intention"].includes(enquiryType || "") && (
          <section className="mt-5 grid gap-4 border border-[#E3E0D8] bg-[#F3F0E8] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(220px,280px)] sm:items-end">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#8B6828]">CONCIERGE HANDOFF</p>
              <h4 className="mt-1 text-sm font-semibold text-[#202527]">Move this conversation into a workflow</h4>
              <p className="mt-1 max-w-xl text-xs leading-5 text-[#626B70]">
                After the customer agrees in Concierge, move the same conversation to Test Drive or Vehicle Purchase & DP. The conversation history stays attached.
              </p>
            </div>
            <label className="block text-xs text-[#202527]/75">
              Workflow destination
              <select
                value={workflowType}
                onChange={(event) => setWorkflowType(event.target.value)}
                className="mt-2 min-h-11 w-full border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]"
              >
                <option value={enquiryType || "other"}>{(enquiryType || "other").replaceAll("_", " ")}</option>
                <option value="test_drive">Test Drive</option>
                <option value="purchase_intention">Vehicle Purchase & DP</option>
              </select>
            </label>
          </section>
        )}

        {!isConfiguration && ["vehicle_inspection", "test_drive", "purchase_intention"].includes(workflowType || "") && (
          <section className={`mt-5 rounded-xl border p-4 sm:p-5 ${workflowType === "test_drive" ? "border-[#DDD8CC] bg-[#F8F4EA]" : "border-[#E3D5B7] bg-[#FBF8F0]"}`}>

            <div className="mb-4">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#8B6828]">{workflowType === "test_drive" ? "TEST DRIVE WORKFLOW" : workflowType === "purchase_intention" ? "PURCHASE & DP WORKFLOW" : "INSPECTION WORKFLOW"}</p>
              <h4 className="mt-1 text-sm font-semibold text-[#202527]">
                {workflowType === "vehicle_inspection" ? "Vehicle Inspection" : workflowType === "test_drive" ? "Test Drive Appointment" : "Vehicle Purchase & DP"}
              </h4>
              <p className="mt-2 max-w-2xl text-xs leading-5 text-[#626B70]">
                {workflowType === "test_drive"
                  ? "Set the proposed date and time. Confirm the customer's eligibility from the conversation before approving the appointment."
                  : workflowType === "purchase_intention"
                    ? "Enter the agreed DP amount and approve the purchase. The customer can then upload DP proof from the Vehicle Purchase & DP menu."
                    : "Set the inspection appointment and fee, then review the submitted proof here."}
              </p>
              {workflowType === "test_drive" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="flex items-start gap-2 border border-[#E3E0D8] bg-white p-3 text-xs leading-5 text-[#202527]">
                    <input type="checkbox" checked={driverAgeConfirmed} onChange={(event) => setDriverAgeConfirmed(event.target.checked)} className="mt-1 accent-[#C5A66A]" />
                    <span>Customer confirmed they meet the legal age requirement for driving.</span>
                  </label>
                  <label className="flex items-start gap-2 border border-[#E3E0D8] bg-white p-3 text-xs leading-5 text-[#202527]">
                    <input type="checkbox" checked={driverLicenceConfirmed} onChange={(event) => setDriverLicenceConfirmed(event.target.checked)} className="mt-1 accent-[#C5A66A]" />
                    <span>Customer confirmed they hold a valid driving licence.</span>
                  </label>
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-[#626B70]">{workflowType === "purchase_intention" ? "Purchase agreement" : "Request approval"}
                <select value={approvalStatus} onChange={(event) => setApprovalStatus(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-3 text-sm text-[#202527]">
                  <option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="schedule_requested">Schedule requested</option>
                </select>
              </label>
              {workflowType !== "purchase_intention" && <label className="text-xs text-[#626B70]">Appointment date & time
                <input type="datetime-local" value={appointment} onChange={(event) => setAppointment(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-3 text-sm text-[#202527]" />
              </label>}
              {workflowType === "vehicle_inspection" && <label className="text-xs text-[#626B70]">Inspection fee (IDR)
                <input type="number" min="0" step="1" value={inspectionFee} onChange={(event) => setInspectionFee(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" placeholder="Set inspection fee" />
              </label>}
              {workflowType === "vehicle_inspection" && <div className="rounded-lg border border-[#E3E0D8] bg-white p-3">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#687074]">INSPECTION PAYMENT STATUS</p>
                <p className="mt-2 text-sm text-[#202527]">{inspectionPayment.replaceAll("_", " ")}</p>
              </div>}
              {workflowType === "purchase_intention" && <label className="text-xs text-[#626B70]">Down payment (IDR)
                <input type="number" min="0" step="1" value={dpValue} onChange={(event) => setDpValue(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" placeholder="Set DP amount" />
              </label>}
              {workflowType === "purchase_intention" && <div className="rounded-lg border border-[#E3E0D8] bg-white p-3">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#687074]">DOWN PAYMENT STATUS</p>
                <p className="mt-2 text-sm text-[#202527]">{dpPayment.replaceAll("_", " ")}</p>
              </div>}
              {workflowType === "purchase_intention" && dpPayment === "verified" && <>
                <label className="text-xs text-[#626B70]">Remaining balance (IDR)
                  <input type="number" min="0" step="1" value={finalPaymentValue} onChange={(event) => setFinalPaymentValue(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" placeholder="Set final payment amount" />
                </label>
                <div className="rounded-lg border border-[#E3E0D8] bg-white p-3">
                  <p className="text-xs text-[#626B70]">Remaining balance status</p>
                  <p className="mt-2 text-sm text-[#202527]">{finalPayment.replaceAll("_", " ")}</p>
                  {dpPayment !== "verified" && <p className="mt-1 text-[10px] text-amber-700">Available after down payment verification.</p>}
                </div>
                <label className="text-xs text-[#626B70]">Final payment due date
                  <input type="datetime-local" value={finalPaymentDue} onChange={(event) => setFinalPaymentDue(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" />
                </label>
              </>}
              <label className="text-xs text-[#626B70] sm:col-span-2">Internal note / requirements
                <textarea rows={3} maxLength={2000} value={adminNote} onChange={(event) => setAdminNote(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" placeholder="Add requirements or customer follow-up notes..." />
              </label>
            </div>
            {(workflowType === "vehicle_inspection" || workflowType === "purchase_intention") && (
              <div className="mt-4 grid gap-3 lg:grid-cols-2">
                {workflowType === "vehicle_inspection" && <PaymentProofReview enquiryId={id} paymentType="inspection_fee" onReviewed={setInspectionPayment} />}
                {workflowType === "purchase_intention" && <PaymentProofReview enquiryId={id} paymentType="down_payment" onReviewed={(next) => { setDpPayment(next); if (next === "verified" && Number(finalPaymentValue) > 0) setFinalPayment("pending"); }} />}
                {workflowType === "purchase_intention" && dpPayment === "verified" && Number(finalPaymentValue) > 0 && <PaymentProofReview enquiryId={id} paymentType="final_payment" onReviewed={setFinalPayment} />}
                
              </div>
            )}
            {workflowType === "purchase_intention" && finalPayment === "verified" && <div className="mt-4 rounded-lg border border-[#E3E0D8] bg-white p-4">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#8B6828]">VEHICLE HANDOVER</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-[#626B70]">Handover status
                  <select value={handover} onChange={(event) => setHandover(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]">
                    <option value="not_scheduled">Not scheduled</option><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
                  </select>
                </label>
                <label className="text-xs text-[#626B70]">Handover date & time
                  <input type="datetime-local" value={handoverAppointment} onChange={(event) => setHandoverAppointment(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" />
                </label>
                <label className="text-xs text-[#626B70] sm:col-span-2">Handover location
                  <input type="text" maxLength={250} value={handoverPlace} onChange={(event) => setHandoverPlace(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" placeholder="Set handover location" />
                </label>
                <label className="text-xs text-[#626B70] sm:col-span-2">Customer instructions
                  <textarea rows={2} maxLength={1000} value={handoverNote} onChange={(event) => setHandoverNote(event.target.value)} className="mt-2 w-full rounded-lg border border-[#DDD8CC] bg-white px-3 py-2.5 text-sm text-[#202527]" placeholder="Add handover instructions..." />
                </label>
              </div>
            </div>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[10px] leading-5 text-[#687074]">{workflowType === "test_drive" ? "Save the approved appointment to make the schedule available in the customer account." : workflowType === "purchase_intention" ? "Payment steps progress from DP verification to remaining balance and vehicle handover." : "Review the inspection payment proof before completing the request."}</p>
              <button type="button" onClick={saveWorkflow} disabled={savingWorkflow} className="rounded-lg bg-[#8B6828] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#73551F] disabled:opacity-50">{savingWorkflow ? "Saving..." : workflowType !== (enquiryType || "other") ? workflowType === "test_drive" ? "Move to Test Drive" : "Move to Vehicle Purchase & DP" : workflowType === "test_drive" ? "Save Test Drive" : workflowType === "purchase_intention" ? "Save Purchase Workflow" : "Save Workflow"}</button>
            </div>
          </section>
        )}

        {/* DETAILS */}
        {expanded && (
          <section className="mt-5 space-y-6 border-t border-[#E3E0D8] pt-5">
            <div>
              <p className="text-[10px] tracking-[0.2em] text-[#8B6828]">
                CUSTOMER PROFILE
              </p>
              <h4 className="mb-4 mt-1 text-sm font-semibold text-[#202527]">
                Customer Information
              </h4>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: "FULL NAME", value: customerName },
                  { label: "EMAIL ADDRESS", value: customerEmail },
                  { label: "PHONE NUMBER", value: customerPhone },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-lg border border-[#E3E0D8] bg-white p-4"
                  >
                    <p className="text-[10px] text-[#687074]">{item.label}</p>
                    <p className="mt-2 break-words text-sm text-[#202527]">
                      {item.value || "Not available"}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[10px] tracking-[0.2em] text-[#8B6828]">
                VEHICLE INTEREST
              </p>
              <h4 className="mb-4 mt-1 text-sm font-semibold text-[#202527]">
                {isConfiguration ? "Vehicle Configuration" : "Enquiry Information"}
              </h4>

              {isConfiguration ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { label: "EXTERIOR PAINT", value: paint },
                    { label: "WHEEL DESIGN", value: wheel },
                    { label: "INTERIOR", value: interior },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-[#E3E0D8] bg-white p-4"
                    >
                      <p className="text-[10px] text-[#687074]">{item.label}</p>
                      <p className="mt-2 text-sm text-[#202527]">
                        {item.value || "Not specified"}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-[#E3E0D8] bg-white p-4">
                  <p className="text-[10px] text-[#687074]">ENQUIRY TYPE</p>
                  <p className="mt-2 text-sm capitalize text-[#202527]">
                    {workflowType === "test_drive" ? "Test drive schedule" : workflowType?.replaceAll("_", " ") || "Not specified"}
                  </p>
                </div>
              )}
            </div>

            <div>
              <p className="mb-3 text-[10px] tracking-[0.2em] text-[#8B6828]">
                CUSTOMER MESSAGE
              </p>
              <div className="rounded-lg border border-[#E3E0D8] bg-white p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#626B70]">
                  {note || "No additional message."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E0D8] pt-4">
              <span className="text-[10px] tracking-wider text-[#87908D]">
                REQUEST REFERENCE
              </span>
              <span className="break-all font-mono text-xs text-[#687074]">
                {id}
              </span>
            </div>
          </section>
        )}

        {/* CONVERSATION */}
        {chatOpen && (
          <section className="mt-5 border-t border-[#E3E0D8] pt-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[0.2em] text-[#8B6828]">
                  CROWN CONCIERGE
                </p>
                <h4 className="mt-1 text-lg font-semibold text-[#202527]">
                  Conversation
                </h4>
                <p className="mt-1 text-xs text-[#687074]">
                  {customerName || "Customer"} · {vehicleName}
                </p>
              </div>

              <button
                type="button"
                onClick={refreshConversation}
                disabled={!conversationId || loadingMessages || refreshingMessages}
                className="rounded-lg border border-[#E3E0D8] px-3 py-2 text-xs text-[#626B70] transition hover:border-[#8B6828]/40 hover:text-[#8B6828] disabled:opacity-40"
              >
                {refreshingMessages ? "Refreshing..." : "↻ Refresh Messages"}
              </button>
            </div>

            {!conversationId ? (
              <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-5">
                <p className="text-sm text-amber-200">
                  Conversation not connected
                </p>
                <p className="mt-2 text-xs text-[#687074]">
                  This request does not have a linked conversation. Older
                  requests may need to be linked separately.
                </p>
              </div>
            ) : (
              <>
                <div className="max-h-[420px] min-h-[220px] space-y-4 overflow-y-auto rounded-xl border border-[#E3E0D8] bg-white p-4">
                  {loadingMessages ? (
                    <div className="flex min-h-[180px] items-center justify-center">
                      <p className="text-sm text-[#687074]">
                        Loading conversation...
                      </p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex min-h-[180px] items-center justify-center">
                      <p className="text-sm text-[#687074]">
                        No messages in this conversation yet.
                      </p>
                    </div>
                  ) : (
                    messages.map((item) => {
                      const isAdmin = item.sender_type === "admin";

                      return (
                        <div
                          key={item.id}
                          className={`flex ${
                            isAdmin ? "justify-end" : "justify-start"
                          }`}
                        >
                          <div
                            className={`max-w-[90%] rounded-xl px-4 py-3 sm:max-w-[80%] ${
                              isAdmin
                                ? "bg-[#8B6828] text-white"
                                : "border border-[#E3E0D8] bg-[#F3F0E8] text-[#202527]"
                            }`}
                          >
                            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider opacity-60">
                              {isAdmin ? "PRESTIGE CROWN" : "CUSTOMER"}
                            </p>
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                              {item.message}
                            </p>
                            <p className="mt-3 text-right text-[10px] opacity-55">
                              {formatDate(item.created_at)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {chatError && (
                  <p className="mt-3 rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-700">
                    {chatError}
                  </p>
                )}

                {successMessage && (
                  <p className="mt-3 text-xs text-emerald-700">
                    {successMessage}
                  </p>
                )}

                {!isTerminalStatus ? (
                  <form
                    className="mt-4"
                    onSubmit={(event) => {
                      event.preventDefault();
                      sendReply();
                    }}
                  >
                    <label
                      htmlFor={`reply-${id}`}
                      className="mb-2 block text-[10px] tracking-[0.15em] text-[#687074]"
                    >
                      REPLY TO CUSTOMER
                    </label>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <textarea
                        ref={textareaRef}
                        id={`reply-${id}`}
                        value={reply}
                        onChange={(event) => setReply(event.target.value)}
                        onKeyDown={(event) => {
                          if (
                            event.key === "Enter" &&
                            !event.shiftKey &&
                            !event.nativeEvent.isComposing
                          ) {
                            event.preventDefault();
                            sendReply();
                          }
                        }}
                        placeholder="Write your reply..."
                        rows={3}
                        maxLength={5000}
                        disabled={sending || loadingMessages}
                        className="min-h-[90px] flex-1 resize-y rounded-xl border border-[#E3E0D8] bg-white px-4 py-3 text-sm text-[#202527] outline-none transition placeholder:text-[#87908D] focus:border-[#8B6828]/60 disabled:opacity-50"
                      />

                      <button
                        type="submit"
                        disabled={!reply.trim() || sending || loadingMessages}
                        className="rounded-xl bg-[#8B6828] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#73551F] disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-[140px]"
                      >
                        {sending ? "Sending..." : "Send Reply"}
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap justify-between gap-2">
                      <p className="text-[10px] text-[#87908D]">
                        Enter to send · Shift + Enter for a new line
                      </p>
                      <p className="text-[10px] text-[#87908D]">
                        {reply.length}/5000
                      </p>
                    </div>
                  </form>
                ) : (
                  <div className="mt-4 rounded-lg border border-[#E3E0D8] bg-[#F8F4EA] p-4">
                    <p className="text-sm text-[#626B70]">
                      This request is {status}. Replying is disabled.
                    </p>
                    <p className="mt-1 text-xs text-[#687074]">
                      Change the request status if further communication is needed.
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </article>
    );
  }
