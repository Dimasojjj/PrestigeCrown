import { NextResponse } from "next/server";
import { createSupabaseServer } from "../../../lib/supabase/server";
import { createSupabaseAuthServer } from "@/lib/supabase/auth-server";
import { randomBytes, createHash } from "crypto";
import nodemailer from "nodemailer";


export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      type,
      full_name,
      email,
      phone,
      vehicle_slug,
      enquiry_type,
      preferred_date,
      preferred_time,
      driver_eligibility_confirmed,
      driver_license_confirmed,
      note,
    } = body;

    if (
      !["configuration", "enquiry"].includes(type) ||
      typeof full_name !== "string" ||
      !full_name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof vehicle_slug !== "string" ||
      !vehicle_slug.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete the required fields." },
        { status: 400 }
      );
    }

    if (
      type === "enquiry" &&
      ![
        "availability",
        "pricing",
        "specifications",
        "test_drive",
        "financing",
        "vehicle_inspection",
        "purchase_intention",
        "other",
      ].includes(enquiry_type)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid enquiry type." },
        { status: 400 }
      );
    }

    if (type === "enquiry" && enquiry_type === "test_drive") {
      if (driver_eligibility_confirmed !== true || driver_license_confirmed !== true) return NextResponse.json({ success: false, message: "Test drives require a legally eligible adult driver with a valid driving licence." }, { status: 400 });
      const dateValue = typeof preferred_date === "string" ? preferred_date : "";
      const timeValue = typeof preferred_time === "string" ? preferred_time : "";
      const parsedDate = new Date(dateValue + "T00:00:00");
      const [hours, minutes] = timeValue.split(":").map(Number);
      const validDate =
        /^\d{4}-\d{2}-\d{2}$/.test(dateValue) &&
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === dateValue;
      const validTime =
        /^\d{2}:\d{2}$/.test(timeValue) &&
        hours >= 0 && hours <= 23 &&
        minutes >= 0 && minutes <= 59;

      if (!validDate || !validTime) {
        return NextResponse.json(
          { success: false, message: "Pilih tanggal dan waktu test drive yang valid." },
          { status: 400 }
        );
      }
    }

    const supabase = createSupabaseServer();

    const { data: canonicalVehicle, error: vehicleLookupError } = await supabase
      .from("vehicles")
      .select("name, brand, status, exterior_color, wheel_design, interior_trim")
      .eq("slug", vehicle_slug.trim())
      .maybeSingle();

    if (vehicleLookupError) throw vehicleLookupError;
    if (!canonicalVehicle) {
      return NextResponse.json(
        { success: false, message: "Vehicle is no longer available in the collection." },
        { status: 404 }
      );
    }

    if (!["published", "coming_soon", "reserved", "sold"].includes(canonicalVehicle.status)) {
      return NextResponse.json(
        { success: false, message: "Vehicle is no longer available in the collection." },
        { status: 404 }
      );
    }

    if (type === "configuration" && canonicalVehicle.status !== "published") {
      return NextResponse.json(
        { success: false, message: "Vehicle specifications can only be requested for an available vehicle." },
        { status: 409 }
      );
    }

    const canonicalVehicleName = [canonicalVehicle.brand, canonicalVehicle.name].filter(Boolean).join(" ");
    const actualPaint = canonicalVehicle.exterior_color || "Not recorded";
    const actualWheel = canonicalVehicle.wheel_design || "Not recorded";
    const actualInterior = canonicalVehicle.interior_trim || "Not recorded";

    // 1. Identify customer account
    const authSupabase = await createSupabaseAuthServer();

    const {
  data: { user },
  error: authError,
} = await authSupabase.auth.getUser();

// Jika tidak ada sesi login, proses sebagai guest.
// Namun, jika ada error autentikasi selain sesi yang tidak tersedia,
// hentikan proses agar masalah autentikasi tidak diabaikan.
if (
  authError &&
  authError.message !== "Auth session missing!"
) {
  throw authError;
}

    if (type === "enquiry" && enquiry_type === "test_drive") {
      if (!user) {
        return NextResponse.json(
          { success: false, message: "Silakan masuk ke akun customer untuk mengatur jadwal test drive." },
          { status: 401 }
        );
      }

      const adminEmails = (process.env.ADMIN_EMAIL || "")
        .split(",")
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);

      if (user.email && adminEmails.includes(user.email.toLowerCase())) {
        return NextResponse.json(
          { success: false, message: "Penjadwalan test drive hanya tersedia untuk akun customer." },
          { status: 403 }
        );
      }
    }

    let customerId: string;

    if (user) {
      const { data: existingCustomer, error: lookupError } =
        await supabase
          .from("customers")
          .select("id")
          .eq("auth_user_id", user.id)
          .maybeSingle();

      if (lookupError) throw lookupError;

      if (existingCustomer) {
        customerId = existingCustomer.id;

        const { error: updateError } = await supabase
          .from("customers")
          .update({
            full_name: full_name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
          })
          .eq("id", customerId);

        if (updateError) throw updateError;
      } else {
        const { data: newCustomer, error: createError } =
          await supabase
            .from("customers")
            .insert({
              auth_user_id: user.id,
              full_name: full_name.trim(),
              email: email.trim().toLowerCase(),
              phone: phone.trim(),
            })
            .select("id")
            .single();

        if (createError) throw createError;

        customerId = newCustomer.id;
      }
    } else {
      const { data: guestCustomer, error: guestError } =
        await supabase
          .from("customers")
          .insert({
            full_name: full_name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
          })
          .select("id")
          .single();

      if (guestError) throw guestError;

      customerId = guestCustomer.id;
    }

    const enquiryMessage =
      type === "enquiry" && enquiry_type === "test_drive"
        ? [
            "Permintaan jadwal test drive:",
            "Tanggal: " + preferred_date,
            "Waktu: " + preferred_time,
            note?.trim() || "",
          ].filter(Boolean).join("\n")
        : note?.trim() || "";

    // 2. Create request
    let requestId: string;

    if (type === "configuration") {
      const { data, error } = await supabase
        .from("configuration_requests")
        .insert({
          customer_id: customerId,
          vehicle_slug: vehicle_slug.trim(),
          vehicle_name: canonicalVehicleName,
          paint: actualPaint,
          wheel: actualWheel,
          interior: actualInterior,
          note: note?.trim() || "",
          status: "pending",
        })
        .select("id")
        .single();

      if (error) throw error;

      requestId = data.id;
    } else {
      const { data, error } = await supabase
        .from("vehicle_enquiries")
        .insert({
          customer_id: customerId,
          vehicle_slug: vehicle_slug.trim(),
          vehicle_name: canonicalVehicleName,
          enquiry_type,
          message: enquiryMessage,
          status: "pending",
          ...(enquiry_type === "test_drive" ? { driver_eligibility_confirmed: true, driver_license_confirmed: true } : {}),
        })
        .select("id")
        .single();

      if (error) throw error;

      requestId = data.id;
    }

    // 3. Create conversation
    const conversationType =
      type === "configuration" ? "configuration" : "enquiry";

    const { data: conversation, error: conversationError } =
      await supabase
        .from("conversations")
        .insert({
          customer_id: customerId,
          conversation_type: conversationType,
          subject: `${canonicalVehicleName} - ${
            type === "configuration"
              ? "Permintaan Konfigurasi"
              : "Pertanyaan Kendaraan"
          }`,
          status: "open",
          request_id: requestId,
          request_category: type,
        })
        .select("id")
        .single();

    if (conversationError) throw conversationError;

    // 4. Save initial customer message
    const initialMessage =
      type === "configuration"
        ? note?.trim() ||
          `Permintaan konfigurasi untuk ${canonicalVehicleName}. Eksterior: ${actualPaint}, roda: ${actualWheel}, interior: ${actualInterior}.`
        : enquiryMessage ||
          `Pertanyaan tentang ${canonicalVehicleName}: ${enquiry_type}.`;

    const { error: messageError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversation.id,
        sender_type: "customer",
        message: initialMessage,
      });

    if (messageError) throw messageError;

    // 5. Guest Concierge access
    // Only create guest access for visitors who are not logged in.
    let guestEmailSent = false;

    if (!user) {
      const smtpUser = process.env.SMTP_USER;
      const smtpPassword = process.env.SMTP_PASSWORD;
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");

      if (smtpUser && smtpPassword && siteUrl) {
        const rawToken = randomBytes(32).toString("base64url");

        const tokenHash = createHash("sha256")
          .update(rawToken)
          .digest("hex");

        const { error: accessError } = await supabase
          .from("guest_conversation_access")
          .insert({
            conversation_id: conversation.id,
            token_hash: tokenHash,
            // expires_at uses the database default: 30 days
          });

        if (accessError) {
          console.error("GUEST ACCESS INSERT ERROR:", accessError);
        } else {
          const guestUrl = `${siteUrl}/guest-concierge/${rawToken}`;

          try {
            const transporter = nodemailer.createTransport({
              host: process.env.SMTP_HOST || "smtp.gmail.com",
              port: Number(process.env.SMTP_PORT || 587),
              secure: Number(process.env.SMTP_PORT || 587) === 465,
              auth: {
                user: smtpUser,
                pass: smtpPassword,
              },
            });

            await transporter.sendMail({
              from:
                process.env.EMAIL_FROM ||
                `"PRESTIGE CROWN" <${smtpUser}>`,
              to: email.trim().toLowerCase(),
              subject: "Your PRESTIGE CROWN Concierge Access",
              text: `
Hello ${full_name.trim()},

Thank you for contacting PRESTIGE CROWN.

Your vehicle request for ${canonicalVehicleName} has been received.

You can access your private Concierge conversation using this link:

${guestUrl}

This private link is valid for 30 days. Please do not share it with anyone.

PRESTIGE CROWN
              `.trim(),
            });

            guestEmailSent = true;
          } catch (emailError) {
            console.error(
              "GUEST CONCIERGE EMAIL ERROR:",
              emailError
            );

            // Revoke access if the email could not be delivered.
            await supabase
              .from("guest_conversation_access")
              .update({
                revoked_at: new Date().toISOString(),
              })
              .eq("token_hash", tokenHash);
          }
        }
      } else {
        console.error(
          "GUEST CONCIERGE SMTP ERROR: SMTP environment variables are missing."
        );
      }
    }

    // 6. Return success
    return NextResponse.json({
      success: true,
      message: !user && !guestEmailSent
        ? "Your request has been submitted, but the Concierge access email could not be sent. Please contact PRESTIGE CROWN."
        : "Your request has been submitted successfully.",
      category: type,
      request_id: requestId,
      conversation_id: conversation.id,
      guest_email_sent: user ? null : guestEmailSent,
    });
  } catch (error) {
    console.error("CONCIERGE API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Something went wrong.",
      },
      { status: 500 }
    );
  }
}