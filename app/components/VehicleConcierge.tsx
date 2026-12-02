
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

type VehicleConciergeProps = {
  vehicle: {
    slug: string;
    name: string;
  };
  configuration: {
    paint: string;
    wheel: string;
    interior: string;
  };
  mode?: "both" | "configuration" | "enquiry";
};

type FormType = "configuration" | "enquiry";

const enquiryOptions = [
  { value: "availability", label: "Vehicle availability" },
  { value: "pricing", label: "Pricing information" },
  { value: "specifications", label: "Vehicle specifications" },
  { value: "test_drive", label: "Request a test-drive appointment" },
  { value: "vehicle_inspection", label: "Request a vehicle inspection" },
  { value: "purchase_intention", label: "Vehicle purchase & down payment" },
  { value: "financing", label: "Financing information" },
  { value: "other", label: "Other questions" },
];

export default function VehicleConcierge({
  vehicle,
  configuration,
  mode = "both",
}: VehicleConciergeProps) {
  const router = useRouter();
  const [formType, setFormType] = useState<FormType>("enquiry");
  const [isOpen, setIsOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [enquiryType, setEnquiryType] = useState("availability");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [driverEligibilityConfirmed, setDriverEligibilityConfirmed] = useState(false);
  const [driverLicenseConfirmed, setDriverLicenseConfirmed] = useState(false);
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, loading]);

  const openForm = (type: FormType) => {
    setFormType(type);
    setSuccess(false);
    setError("");
    setNote("");
    setPreferredDate("");
    setPreferredTime("");
    setIsOpen(true);
  };

  const closeForm = () => {
    if (loading) return;
    setIsOpen(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    if (formType === "enquiry" && enquiryType === "test_drive" && (!preferredDate || !preferredTime)) {
      setError("Please select your preferred test-drive date and time.");
      return;
    }

    setLoading(true);
    setError("");

    const commonPayload = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      vehicle_name: vehicle.name,
      vehicle_slug: vehicle.slug,
      note: note.trim(),
    };

    const payload =
      formType === "configuration"
        ? {
            ...commonPayload,
            type: "configuration",
            paint: configuration.paint,
            wheel: configuration.wheel,
            interior: configuration.interior,
          }
        : {
            ...commonPayload,
            type: "enquiry",
            enquiry_type: enquiryType,
            ...(enquiryType === "test_drive"
              ? {
                  preferred_date: preferredDate,
                  preferred_time: preferredTime,
                  driver_eligibility_confirmed: driverEligibilityConfirmed,
                  driver_license_confirmed: driverLicenseConfirmed,
                }
              : {}),
          };

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message ||
            "Your request could not be submitted. Please try again."
        );
      }

      setSuccess(true);
      setNote("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const buttonClass =
    "flex min-h-12 items-center justify-center gap-3 px-5 text-[9px] font-semibold tracking-[.15em] transition";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {(mode === "both" || mode === "configuration") && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              openForm("configuration");
            }}
            className={`${buttonClass} bg-[#17191b] text-white hover:bg-[#C8A96E]`}
          >
            SEND CONFIGURATION
            <span aria-hidden="true">↗</span>
          </button>
        )}

        {(mode === "both" || mode === "enquiry") && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              openForm("enquiry");
            }}
            className={`${buttonClass} border border-[#d7d6d0] text-[#17191b] hover:border-[#C8A96E] hover:text-[#C8A96E]`}
          >
            SEND ENQUIRY
            <span aria-hidden="true">↗</span>
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/65 px-4 py-8 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeForm();
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 25, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 15, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="concierge-title"
              className="relative my-auto w-full max-w-2xl overflow-hidden bg-white text-[#17191b] shadow-2xl"
            >
              <div className="relative overflow-hidden bg-[#17191b] px-6 py-8 text-white md:px-10 md:py-10">
                <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-8 -top-12 h-44 w-44 rounded-full border border-white/10" />

                <div className="relative flex items-start justify-between gap-5">
                  <div>
                    <p className="text-[9px] font-semibold tracking-[.25em] text-[#C8A96E]">
                      PRESTIGE CROWN / CROWN CONCIERGE
                    </p>

                    <h2
                      id="concierge-title"
                      className="mt-5 text-3xl font-light tracking-tight md:text-4xl"
                    >
                      {success
                        ? "Request received."
                        : formType === "configuration"
                          ? "Your selected configuration."
                          : "How can we assist you?"}
                    </h2>

                    <p className="mt-3 max-w-md text-xs leading-6 text-white/55">
                      {success
                        ? "Thank you for contacting PRESTIGE CROWN. Our team will review your request."
                        : "Our team is ready to help with the vehicle information you need."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={loading}
                    aria-label="Close form"
                    className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/20 text-xl text-white/80 transition hover:border-[#C8A96E] hover:text-white disabled:opacity-40"
                  >
                    ×
                  </button>
                </div>

                <div className="relative mt-7 border-t border-white/15 pt-5">
                  <p className="text-[8px] tracking-[.2em] text-white/40">
                    SELECTED VEHICLE
                  </p>
                  <p className="mt-2 text-sm font-medium">{vehicle.name}</p>
                </div>
              </div>

              <div className="px-6 py-7 md:px-10 md:py-9">
                {success ? (
                  <div className="py-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#C8A96E] text-2xl text-[#C8A96E]">
                      ✓
                    </div>

                    <h3 className="mt-6 text-xl font-light">
                      Thank you for your interest.
                    </h3>

                    <p className="mt-3 max-w-md text-xs leading-7 text-[#777873]">
                      Your request has been recorded. Our Concierge team will contact you using the details provided.
                    </p>

                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="mt-8 flex min-h-12 items-center justify-center bg-[#17191b] px-8 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#C8A96E]"
                    >
                      CLOSE
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="mb-7 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFormType("configuration");
                          setError("");
                        }}
                        className={`min-h-12 border px-3 text-[8px] font-semibold tracking-[.12em] transition ${
                          formType === "configuration"
                            ? "border-[#17191b] bg-[#17191b] text-white"
                            : "border-[#e2e1dc] text-[#777873] hover:border-[#C8A96E]"
                        }`}
                      >
                        CONFIGURATION REQUEST
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setFormType("enquiry");
                          setError("");
                        }}
                        className={`min-h-12 border px-3 text-[8px] font-semibold tracking-[.12em] transition ${
                          formType === "enquiry"
                            ? "border-[#17191b] bg-[#17191b] text-white"
                            : "border-[#e2e1dc] text-[#777873] hover:border-[#C8A96E]"
                        }`}
                      >
                        VEHICLE ENQUIRY
                      </button>
                    </div>

                    {formType === "configuration" && (
                      <div className="mb-7 border border-[#e6e5df] bg-[#f8f8f6] p-5">
                        <p className="text-[8px] font-semibold tracking-[.18em] text-[#C8A96E]">
                          CURRENT CONFIGURATION
                        </p>

                        <div className="mt-4 grid gap-4 sm:grid-cols-3">
                          <div>
                            <p className="text-[8px] text-[#92928c]">EKSTERIOR</p>
                            <p className="mt-1 text-[10px] font-medium">
                              {configuration.paint}
                            </p>
                          </div>

                          <div>
                            <p className="text-[8px] text-[#92928c]">RODA</p>
                            <p className="mt-1 text-[10px] font-medium">
                              {configuration.wheel}
                            </p>
                          </div>

                          <div>
                            <p className="text-[8px] text-[#92928c]">INTERIOR</p>
                            <p className="mt-1 text-[10px] font-medium">
                              {configuration.interior}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">
                          FULL NAME *
                        </span>
                        <input
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          placeholder="Enter your full name"
                          className="mt-2 min-h-12 w-full border border-[#e2e1dc] bg-white px-4 text-xs outline-none transition placeholder:text-[#b2b1aa] focus:border-[#C8A96E]"
                        />
                      </label>

                      <label className="block">
                        <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">
                          EMAIL ADDRESS *
                        </span>
                        <input
                          required
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="name@example.com"
                          className="mt-2 min-h-12 w-full border border-[#e2e1dc] bg-white px-4 text-xs outline-none transition placeholder:text-[#b2b1aa] focus:border-[#C8A96E]"
                        />
                      </label>

                      <label className="block sm:col-span-2">
                        <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">
                          PHONE NUMBER *
                        </span>
                        <input
                          required
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder="Enter your phone number"
                          className="mt-2 min-h-12 w-full border border-[#e2e1dc] bg-white px-4 text-xs outline-none transition placeholder:text-[#b2b1aa] focus:border-[#C8A96E]"
                        />
                      </label>

                      {formType === "enquiry" && enquiryType === "test_drive" && (
                        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
                          <label className="block">
                            <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">PREFERRED DATE *</span>
                            <input
                              type="date"
                              required
                              value={preferredDate}
                              onChange={(event) => setPreferredDate(event.target.value)}
                              className="mt-2 min-h-12 w-full border border-[#e2e1dc] bg-white px-4 text-xs outline-none focus:border-[#C8A96E]"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">PREFERRED TIME *</span>
                            <input
                              type="time"
                              required
                              value={preferredTime}
                              onChange={(event) => setPreferredTime(event.target.value)}
                              className="mt-2 min-h-12 w-full border border-[#e2e1dc] bg-white px-4 text-xs outline-none focus:border-[#C8A96E]"
                            />
                          </label>
                        </div>
                      )}

                      {formType === "enquiry" && enquiryType === "test_drive" && (
                        <div className="space-y-3 sm:col-span-2">
                          <p className="text-xs leading-5 text-[#777873]">A test drive can only be conducted by a legally eligible adult with a valid driving licence. The appointment remains subject to Concierge approval.</p>
                          <label className="flex items-start gap-3 text-xs leading-5 text-[#555]">
                            <input type="checkbox" required checked={driverEligibilityConfirmed} onChange={(event) => setDriverEligibilityConfirmed(event.target.checked)} className="mt-1 accent-[#C8A96E]" />
                            <span>I confirm the intended driver meets the applicable legal age requirement.</span>
                          </label>
                          <label className="flex items-start gap-3 text-xs leading-5 text-[#555]">
                            <input type="checkbox" required checked={driverLicenseConfirmed} onChange={(event) => setDriverLicenseConfirmed(event.target.checked)} className="mt-1 accent-[#C8A96E]" />
                            <span>I confirm the intended driver holds a valid driving licence for this vehicle.</span>
                          </label>
                        </div>
                      )}
                      {formType === "enquiry" && (
                        <label className="block sm:col-span-2">
                          <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">
                            ENQUIRY TYPE *
                          </span>
                          <select
                            required
                            value={enquiryType}
                            onChange={async (event) => {
                              const nextType = event.target.value;
                              if (nextType === "test_drive") {
                                try {
                                  const response = await fetch("/api/auth/redirect", { cache: "no-store" });
                                  if (!response.ok) {
                                    router.push("/login");
                                    return;
                                  }
                                  const session = await response.json();
                                  if (session.destination !== "/account") {
                                    setError("Test-drive appointments can be requested through your customer account.");
                                    return;
                                  }
                                } catch {
                                  setError("Your account session could not be verified. Please sign in first.");
                                  router.push("/login");
                                  return;
                                }
                              }
                              setEnquiryType(nextType);
                            }}
                            className="mt-2 min-h-12 w-full border border-[#e2e1dc] bg-white px-4 text-xs outline-none transition focus:border-[#C8A96E]"
                          >
                            {enquiryOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <label className="block sm:col-span-2">
                        <span className="text-[9px] font-semibold tracking-[.13em] text-[#777873]">
                          {formType === "configuration"
                            ? "ADDITIONAL NOTES"
                            : "YOUR MESSAGE"}{" "}
                          <span className="font-normal text-[#aaa99f]">
                            (OPTIONAL)
                          </span>
                        </span>
                        <textarea
                          rows={4}
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          placeholder={
                            formType === "configuration"
                              ? "Describe the configuration you would like to discuss..."
                              : "Write your question or message..."
                          }
                          className="mt-2 w-full resize-y border border-[#e2e1dc] bg-white px-4 py-3 text-xs leading-6 outline-none transition placeholder:text-[#b2b1aa] focus:border-[#C8A96E]"
                        />
                      </label>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-700"
                      >
                        {error}
                      </p>
                    )}

                    <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="max-w-xs text-[9px] leading-5 text-[#92928c]">
                        By submitting, you agree that our team may contact
                        you regarding this request.
                      </p>

                      <button
                        type="submit"
                        disabled={loading}
                        className="flex min-h-14 shrink-0 items-center justify-center gap-4 bg-[#17191b] px-7 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#C8A96E] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {loading ? "SENDING..." : "SUBMIT REQUEST"}
                        {!loading && <span aria-hidden="true">↗</span>}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
