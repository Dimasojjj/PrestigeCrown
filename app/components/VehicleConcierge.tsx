"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";

type VehicleConciergeProps = {
  vehicle: {
    slug: string;
    name: string;
  };
  configuration?: {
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
  { value: "vehicle_inspection", label: "Request a private viewing or inspection" },
  { value: "financing", label: "Ownership & settlement guidance" },
  { value: "other", label: "Other questions" },
];

export default function VehicleConcierge({
  vehicle,
  configuration,
  mode = "both",
}: VehicleConciergeProps) {
  const [formType, setFormType] = useState<FormType>("enquiry");
  const [isOpen, setIsOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [enquiryType, setEnquiryType] = useState("availability");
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
    setIsOpen(true);
  };

  const closeForm = () => {
    if (loading) return;
    setIsOpen(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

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
      formType === "configuration" && configuration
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
          };

    try {
      const response = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message || "Your request could not be submitted. Please try again."
        );
      }

      setSuccess(true);
      setNote("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2.5">
        {(mode === "both" || mode === "configuration") && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              openForm("configuration");
            }}
            className="pc-btn pc-btn-cobalt"
          >
            Send configuration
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
            className="pc-btn pc-btn-signal"
          >
            Enquire with Concierge
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#11161C]/75 px-4 py-8 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeForm();
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.99 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="concierge-title"
              className="relative my-auto w-full max-w-2xl overflow-hidden rounded-[6px] border border-[#111519]/20 bg-[#FFFFFF] text-[#111519] shadow-[0_24px_56px_rgb(17_22_28/28%)]"
            >
              <div className="bg-[#11161C] px-6 py-7 text-[#F7F7F4] sm:px-8">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 id="concierge-title" className="pc-display text-2xl font-bold sm:text-3xl">
                      {success
                        ? "Request received"
                        : formType === "configuration"
                          ? "Send configuration note"
                          : "Contact showroom concierge"}
                    </h2>
                    <p className="mt-2 max-w-md text-sm leading-6 text-[#B5BEC7]">
                      {success
                        ? "Your request is logged with the Prestige Crown concierge desk."
                        : "Ask about vehicle availability, request a private viewing, or get further vehicle information."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={closeForm}
                    disabled={loading}
                    aria-label="Close dialog"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] border border-white/25 text-lg text-[#F7F7F4] transition-colors hover:bg-white/10 disabled:opacity-40"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-5 border-t border-white/15 pt-4">
                  <p className="text-xs font-medium text-[#82AEEB]">Selected vehicle</p>
                  <p className="mt-1 text-sm font-semibold text-[#F7F7F4]">{vehicle.name}</p>
                </div>
              </div>

              <div className="px-6 py-7 sm:px-8">
                {success ? (
                  <div className="py-4">
                    <div className="inline-flex items-center gap-2 rounded-[2px] bg-[#1E6B4B]/12 px-3 py-1.5 text-xs font-semibold text-[#1E6B4B]">
                      Submitted
                    </div>
                    <h3 className="pc-display mt-4 text-xl font-bold text-[#111519]">
                      Thank you for your enquiry
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-[#4E565E]">
                      Our team will follow up using the contact details you submitted.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      className="pc-btn pc-btn-dark mt-6"
                    >
                      Close
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    {mode === "both" && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFormType("configuration");
                          setError("");
                        }}
                        className={`min-h-11 rounded-[2px] border px-3 text-xs font-semibold transition-colors ${
                          formType === "configuration"
                            ? "border-[#1C3D6E] bg-[#1C3D6E] text-[#F7F7F4]"
                            : "border-[#111519]/20 text-[#4E565E] hover:border-[#1C3D6E]"
                        }`}
                      >
                        Configuration note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormType("enquiry");
                          setError("");
                        }}
                        className={`min-h-11 rounded-[2px] border px-3 text-xs font-semibold transition-colors ${
                          formType === "enquiry"
                            ? "border-[#1C3D6E] bg-[#1C3D6E] text-[#F7F7F4]"
                            : "border-[#111519]/20 text-[#4E565E] hover:border-[#1C3D6E]"
                        }`}
                      >
                        Vehicle enquiry
                      </button>
                    </div>

                    )}

                    {formType === "configuration" && configuration && (
                      <div className="rounded-[4px] border border-[#111519]/15 bg-[#F4F3EE] p-4">
                        <p className="text-xs font-semibold text-[#1C3D6E]">
                          Selected specification reference
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div>
                            <p className="text-xs text-[#4E565E]">Exterior</p>
                            <p className="mt-0.5 text-sm font-semibold text-[#111519]">
                              {configuration.paint}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#4E565E]">Wheel</p>
                            <p className="mt-0.5 text-sm font-semibold text-[#111519]">
                              {configuration.wheel}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-[#4E565E]">Interior</p>
                            <p className="mt-0.5 text-sm font-semibold text-[#111519]">
                              {configuration.interior}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-semibold text-[#111519]">Full name *</span>
                        <input
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(event) => setFullName(event.target.value)}
                          placeholder="Enter your full name"
                          className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-white px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs font-semibold text-[#111519]">
                          Email address *
                        </span>
                        <input
                          required
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="name@example.com"
                          className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-white px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                        />
                      </label>

                      <label className="block sm:col-span-2">
                        <span className="text-xs font-semibold text-[#111519]">Phone number *</span>
                        <input
                          required
                          type="tel"
                          autoComplete="tel"
                          value={phone}
                          onChange={(event) => setPhone(event.target.value)}
                          placeholder="Enter your phone number"
                          className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-white px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                        />
                      </label>

                      {formType === "enquiry" && (
                        <>
                          <label className="block sm:col-span-2">
                            <span className="text-xs font-semibold text-[#111519]">
                              Topic *
                            </span>
                            <select
                              required
                              value={enquiryType}
                              onChange={(event) => setEnquiryType(event.target.value)}
                              className="mt-1.5 min-h-11 w-full rounded-[2px] border border-[#111519]/25 bg-white px-3.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                            >
                              {enquiryOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <p className="sm:col-span-2 text-xs leading-5 text-[#4E565E]">
                            Start your enquiry here. Our concierge desk can schedule a private
                            viewing or guide next steps inside your account portal.
                          </p>
                        </>
                      )}

                      <label className="block sm:col-span-2">
                        <span className="text-xs font-semibold text-[#111519]">
                          {formType === "configuration" ? "Additional notes" : "Message"}{" "}
                          <span className="font-normal text-[#4E565E]">(optional)</span>
                        </span>
                        <textarea
                          rows={3}
                          value={note}
                          onChange={(event) => setNote(event.target.value)}
                          placeholder="Share any questions or preferred viewing times..."
                          className="mt-1.5 w-full rounded-[2px] border border-[#111519]/25 bg-white px-3.5 py-2.5 text-sm text-[#111519] focus:border-[#1C3D6E]"
                        />
                      </label>
                    </div>

                    {error && (
                      <p
                        role="alert"
                        className="rounded-[2px] border border-[#B42824]/30 bg-[#B42824]/10 px-4 py-3 text-sm text-[#B42824]"
                      >
                        {error}
                      </p>
                    )}

                    <div className="flex flex-col-reverse gap-3 border-t border-[#111519]/12 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-[#4E565E]">
                        Submitting shares your enquiry with our showroom desk.
                      </p>
                      <button
                        type="submit"
                        disabled={loading}
                        className="pc-btn pc-btn-signal shrink-0 disabled:opacity-60"
                      >
                        {loading ? "Submitting..." : "Submit request"}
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
