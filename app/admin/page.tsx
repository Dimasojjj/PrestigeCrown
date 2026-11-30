
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServer } from "../../lib/supabase/server";
import { createSupabaseAuthServer } from "../../lib/supabase/auth-server";
import AdminLogoutButton from "./components/AdminLogoutButton";

const nav = [
  { label: "RINGKASAN", href: "/admin", mark: "◫", active: true },
  { label: "PESAN PELANGGAN", href: "/admin/concierge", mark: "✉" },
  { label: "INVENTARIS", href: "/admin/inventory", mark: "◇" },
  { label: "PUSAT LELANG", href: "/admin/auctions", mark: "♛" },
];

type DashboardVehicle = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  year: number;
  condition: string;
  price: number | string;
  image: string | null;
  status: string;
};

function formatPrice(price: number | string) {
  const value = Number(price);

  if (!Number.isFinite(value) || value <= 0) {
    return "Hubungi kami";
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

async function getConciergeStats() {
  try {
    const supabase = createSupabaseServer();

    const [
      configurationResult,
      enquiryResult,
      pendingConfigurationResult,
      pendingEnquiryResult,
    ] = await Promise.all([
      supabase
        .from("configuration_requests")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("vehicle_enquiries")
        .select("*", { count: "exact", head: true }),

      supabase
        .from("configuration_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),

      supabase
        .from("vehicle_enquiries")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);

    const hasError =
      configurationResult.error ||
      enquiryResult.error ||
      pendingConfigurationResult.error ||
      pendingEnquiryResult.error;

    if (hasError) {
      return {
        connected: false,
        configurations: 0,
        enquiries: 0,
        pending: 0,
      };
    }

    return {
      connected: true,
      configurations: configurationResult.count ?? 0,
      enquiries: enquiryResult.count ?? 0,
      pending:
        (pendingConfigurationResult.count ?? 0) +
        (pendingEnquiryResult.count ?? 0),
    };
  } catch {
    return {
      connected: false,
      configurations: 0,
      enquiries: 0,
      pending: 0,
    };
  }
}

async function getInventoryStats() {
  try {
    const supabase = createSupabaseServer();

    const [
      totalResult,
      preOwnedResult,
      publishedResult,
      recentResult,
    ] = await Promise.all([
      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "Pre-Owned"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "Pre-Owned"),

      supabase
        .from("vehicles")
        .select("*", { count: "exact", head: true })
        .eq("condition", "Pre-Owned")
        .eq("status", "published"),

      supabase
        .from("vehicles")
        .select(
          "id, slug, name, brand, year, condition, price, image, status"
        )
        .eq("condition", "Pre-Owned")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    const hasError =
      totalResult.error ||
      preOwnedResult.error ||
      publishedResult.error ||
      recentResult.error;

    if (hasError) {
      console.error("Admin inventory dashboard error:", {
        total: totalResult.error,
        preOwned: preOwnedResult.error,
        published: publishedResult.error,
        recent: recentResult.error,
      });

      return {
        connected: false,
        total: 0,
        preOwned: 0,
        published: 0,
        recentVehicles: [] as DashboardVehicle[],
      };
    }

    return {
      connected: true,
      total: totalResult.count ?? 0,
      preOwned: preOwnedResult.count ?? 0,
      published: publishedResult.count ?? 0,
      recentVehicles: (recentResult.data ?? []) as DashboardVehicle[],
    };
  } catch (error) {
    console.error("Admin inventory dashboard error:", error);

    return {
      connected: false,
      total: 0,
      preOwned: 0,
      published: 0,
      recentVehicles: [] as DashboardVehicle[],
    };
  }
}

async function getOperationsStats() {
  try {
    const supabase = createSupabaseServer();
    const [inventoryValueResult, liveAuctionsResult, bidsResult, testDriveResult, soldVehiclesResult] =
      await Promise.all([
        supabase
          .from("vehicles")
          .select("price")
          .eq("condition", "Pre-Owned"),
        supabase
          .from("auctions")
          .select("*", { count: "exact", head: true })
          .eq("status", "live"),
        supabase
          .from("auction_bids")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("vehicle_enquiries")
          .select("*", { count: "exact", head: true })
          .eq("enquiry_type", "test_drive")
          .eq("status", "pending"),
        supabase
          .from("vehicles")
          .select("*", { count: "exact", head: true })
          .eq("condition", "Pre-Owned")
          .eq("status", "sold"),
      ]);

    const hasError =
      inventoryValueResult.error ||
      liveAuctionsResult.error ||
      bidsResult.error ||
      testDriveResult.error ||
      soldVehiclesResult.error;

    if (hasError) {
      console.error("Admin operations dashboard error:", hasError);
      return {
        connected: false,
        inventoryValue: 0,
        liveAuctions: 0,
        totalBids: 0,
        testDrives: 0,
        soldVehicles: 0,
      };
    }

    const inventoryValue = (inventoryValueResult.data ?? []).reduce(
      (total, vehicle) => total + Math.max(0, Number(vehicle.price) || 0),
      0
    );

    return {
      connected: true,
      inventoryValue,
      liveAuctions: liveAuctionsResult.count ?? 0,
      totalBids: bidsResult.count ?? 0,
      testDrives: testDriveResult.count ?? 0,
      soldVehicles: soldVehiclesResult.count ?? 0,
    };
  } catch (error) {
    console.error("Admin operations dashboard error:", error);
    return {
      connected: false,
      inventoryValue: 0,
      liveAuctions: 0,
      totalBids: 0,
      testDrives: 0,
      soldVehicles: 0,
    };
  }
}

async function AdminDashboardContent() {
  await connection();

  const authSupabase = await createSupabaseAuthServer();

  const {
    data: { user },
    error: authError,
  } = await authSupabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  const adminEmails = (process.env.ADMIN_EMAIL || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  const isAdmin =
    !!user.email && adminEmails.includes(user.email.toLowerCase());

  if (!isAdmin) {
    redirect("/admin/login?error=unauthorized");
  }

  const [inventory, concierge, operations] = await Promise.all([
    getInventoryStats(),
    getConciergeStats(),
    getOperationsStats(),
  ]);

  const stats = [
    {
      label: "TOTAL KENDARAAN",
      value: inventory.connected
        ? String(inventory.total).padStart(2, "0")
        : "—",
      note: "Unit mobil bekas dalam inventaris",
    },
    {
      label: "DITAYANGKAN",
      value: inventory.connected
        ? String(inventory.published).padStart(2, "0")
        : "—",
      note: "Terlihat pada halaman Shop",
    },
    {
      label: "PERMINTAAN KONFIGURASI",
      value: concierge.connected
        ? String(concierge.configurations).padStart(2, "0")
        : "—",
      note: "Permintaan konfigurasi pelanggan",
    },
    {
      label: "PERTANYAAN KENDARAAN",
      value: concierge.connected
        ? String(concierge.enquiries).padStart(2, "0")
        : "—",
      note: "Pertanyaan pelanggan tentang kendaraan",
    },
    {
      label: "PERMINTAAN TERTUNDA",
      value: concierge.connected
        ? String(concierge.pending).padStart(2, "0")
        : "—",
      note: "Menunggu tindak lanjut Admin",
    },
    {
      label: "NILAI INVENTARIS",
      value: operations.connected ? formatPrice(operations.inventoryValue) : "—",
      note: "Akumulasi harga seluruh unit terdata",
    },
    {
      label: "LELANG BERLANGSUNG",
      value: operations.connected ? String(operations.liveAuctions).padStart(2, "0") : "—",
      note: "Sesi dengan status aktif",
    },
    {
      label: "TOTAL CATATAN BID",
      value: operations.connected ? String(operations.totalBids).padStart(2, "0") : "—",
      note: "Riwayat penawaran demonstrasi",
    },
    {
      label: "JADWAL TEST DRIVE",
      value: operations.connected ? String(operations.testDrives).padStart(2, "0") : "—",
      note: "Permintaan baru yang menunggu tindak lanjut",
    },
    {
      label: "UNIT TERJUAL",
      value: operations.connected ? String(operations.soldVehicles).padStart(2, "0") : "—",
      note: "Status unit yang telah terjual",
    },
  ];

  const activityBars = [
    { label: "Unit terjual", value: operations.soldVehicles },
    { label: "Lelang aktif", value: operations.liveAuctions },
    { label: "Catatan bid", value: operations.totalBids },
    { label: "Test drive", value: operations.testDrives },
  ];
  const activityMaximum = Math.max(1, ...activityBars.map((item) => item.value));

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f2f0e9] text-[#1b1d1d] lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      {/* SIDEBAR */}
      <aside className="flex flex-col bg-[#0D0E11] text-white lg:sticky lg:top-0 lg:h-screen">
        <div className="border-b border-white/10 px-5 py-6 lg:px-6 lg:py-8">
          <p className="text-[9px] font-semibold tracking-[.28em] text-[#C8A96E]">
            PRESTIGE CROWN
          </p>
          <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">
            ADMINISTRASI
          </p>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-y-auto lg:p-4">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 ${
                item.active
                  ? "bg-[#C8A96E] text-[#0D0E11]"
                  : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span className="text-base">{item.mark}</span>
              {item.label}

              {item.label === "PESAN PELANGGAN" &&
                concierge.connected &&
                concierge.pending > 0 && (
                  <span className="ml-auto rounded-full bg-[#C8A96E] px-2 py-1 text-[8px] text-[#0D0E11]">
                    {concierge.pending}
                  </span>
                )}
            </Link>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/10 p-5">
          <p className="text-[8px] tracking-[.18em] text-white/35">
            STATUS SISTEM
          </p>

          <p className="mt-2 flex items-center gap-2 text-xs text-white/75">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9eae83]" />
            Lingkungan pratinjau
          </p>

          <Link
            href="/"
            className="mt-6 block text-[9px] tracking-[.15em] text-[#C8A96E] transition hover:text-white"
          >
            ← KEMBALI KE WEBSITE
          </Link>

          <AdminLogoutButton />
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#deddd7] bg-white/90 px-5 py-5 sm:px-8 lg:px-10">
          <div>
            <p className="text-[9px] tracking-[.2em] text-[#9b8252]">
              PRESTIGE CROWN / PUSAT KENDALI
            </p>
            <h1 className="mt-2 text-2xl font-light tracking-[-.04em]">
              Ringkasan
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[9px] tracking-[.12em] text-[#777873] sm:inline">
              RUANG KERJA ADMIN
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#deddd7] text-xs">
              PC
            </span>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
          {/* INTRO */}
          <div className="flex flex-col justify-between gap-5 border-b border-[#d9d8d1] pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#9b8252]">
                SELAMAT DATANG, ADMIN
              </p>

              <h2 className="mt-3 text-3xl font-light tracking-[-.045em] md:text-4xl">
                Showroom Anda, <span className="italic">dalam satu ringkasan.</span>
              </h2>

              <p className="mt-3 max-w-xl text-xs leading-6 text-[#777873]">
                Kelola inventaris kendaraan, pantau permintaan pelanggan, dan tinjau aktivitas lelang serta jadwal test drive.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/admin/inventory/new"
                className="pc-button-motion inline-flex w-fit items-center gap-3 bg-[#0D0E11] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition duration-300 hover:bg-[#806a3d] hover:shadow-lg"
              >
                ＋ TAMBAH KENDARAAN
              </Link>
              <Link
                href="/admin/3d-models"
                className="pc-button-motion inline-flex w-fit items-center gap-3 border border-[#c9c8c1] bg-white px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-[#0D0E11] transition duration-300 hover:border-[#b3975c] hover:bg-[#f7f5ef]"
              >
                ◈ PUSTAKA MODEL 3D
              </Link>
            </div>
          </div>

          {/* STATISTICS */}
          <div className="pc-bento-grid mt-7">
            {stats.map((item) => (
              <div
                key={item.label}
                className="pc-card-interactive col-span-12 border border-[#deddd7] bg-white p-5 sm:col-span-6 xl:col-span-3 md:p-6"
              >
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#85867f]">
                  {item.label}
                </p>

                <p
                  className={`mt-5 font-light tabular-nums tracking-[-.05em] ${
                    item.label === "NILAI INVENTARIS"
                      ? "break-words text-2xl sm:text-3xl"
                      : "text-4xl"
                  }`}
                >
                  {item.value}
                </p>

                <p className="mt-2 text-[10px] text-[#999a94]">
                  {item.note}
                </p>
              </div>
            ))}
          </div>

          {/* OPERATION SNAPSHOT */}
          <section className="mt-8 border border-[#deddd7] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#e8e7e2] pb-5">
              <div>
                <p className="text-[8px] font-semibold tracking-[.2em] text-[#9b8252]">RINGKASAN OPERASIONAL</p>
                <h3 className="mt-2 text-xl font-light">Aktivitas showroom</h3>
              </div>
              <p className="text-[9px] text-[#85867f]">Berdasarkan catatan inventaris dan lelang</p>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              {activityBars.map((item) => (
                <div key={item.label}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-[10px]">
                    <span className="text-[#626875]">{item.label}</span>
                    <span className="font-semibold tabular-nums text-[#202527]">{operations.connected ? item.value.toLocaleString("id-ID") : "—"}</span>
                  </div>
                  <div className="h-2 overflow-hidden bg-[#eeece6]">
                    <div
                      className="h-full bg-[#C8A96E] transition-[width] duration-500"
                      style={{ width: operations.connected ? (item.value / activityMaximum) * 100 + "%" : "0%" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* DASHBOARD CONTENT */}
          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,.8fr)]">
            {/* RECENT VEHICLES */}
            <div className="border border-[#deddd7] bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-[#e8e7e2] px-5 py-5 md:px-7">
                <div>
                  <p className="text-[8px] font-semibold tracking-[.2em] text-[#9b8252]">
                    INVENTARIS SHOWROOM
                  </p>
                  <h3 className="mt-2 text-lg font-light">
                    Kendaraan terbaru ditambahkan
                  </h3>
                </div>

                <Link
                  href="/admin/inventory"
                  className="text-[8px] font-semibold tracking-[.14em] text-[#806a3d] transition hover:underline"
                >
                  LIHAT INVENTARIS ↗
                </Link>
              </div>

              <div className="divide-y divide-[#eeede8]">
                {inventory.recentVehicles.length > 0 ? (
                  inventory.recentVehicles.map((car) => (
                    <Link
                      key={car.id}
                      href={`/admin/inventory/${car.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[#faf9f6] md:px-7"
                    >
                      <div className="h-14 w-20 shrink-0 overflow-hidden bg-[#efefeb]">
                        {car.image ? (
                          <img
                            src={car.image}
                            alt={car.name}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[8px] tracking-widest text-[#999]">
                            TANPA FOTO
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[8px] tracking-[.16em] text-[#9b8252]">
                          {car.brand}
                        </p>
                        <p className="mt-1 truncate text-xs font-medium tracking-[.04em]">
                          {car.name}
                        </p>
                        <p className="mt-1 text-[9px] text-[#8a8b85]">
                          {car.year} · {car.condition}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="hidden text-[10px] text-[#555750] sm:block">
                          {formatPrice(car.price)}
                        </p>
                        <p className="mt-1 text-[8px] tracking-wider text-[#9b8252]">
                          {car.status.replace("_", " ").toUpperCase()}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="px-5 py-12 text-center md:px-7">
                    <p className="text-xs text-[#777873]">
                      {inventory.connected
                        ? "Belum ada kendaraan di inventory."
                        : "Data inventory belum berhasil dimuat."}
                    </p>
                    <Link
                      href="/admin/inventory/new"
                      className="mt-4 inline-block text-[9px] font-semibold tracking-wider text-[#806a3d] hover:underline"
                    >
                      TAMBAHKAN KENDARAAN PERTAMA →
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* AKSES CEPAT */}
            <div className="space-y-4">
              <div className="border border-[#deddd7] bg-[#16181D] p-6 text-white md:p-7">
                <p className="text-[8px] font-semibold tracking-[.2em] text-[#C8A96E]">
                  AKSES CEPAT
                </p>

                <h3 className="mt-3 text-2xl font-light">
                  Kelola inventaris kendaraan.
                </h3>

                <p className="mt-3 text-xs leading-5 text-white/55">
                  Akses inventaris, tambahkan kendaraan, atau kelola komunikasi dengan calon pelanggan.
                </p>

                <div className="mt-7 grid gap-2">
                  <Link
                    href="/admin/concierge"
                    className="flex items-center justify-between border border-[#C8A96E]/50 px-4 py-3 text-[9px] tracking-[.14em] text-[#C8A96E] transition hover:bg-[#C8A96E] hover:text-[#0D0E11]"
                  >
                    <span>BUKA PESAN PELANGGAN</span>
                    <span>↗</span>
                  </Link>

                  <Link
                    href="/admin/inventory"
                    className="flex items-center justify-between border border-white/20 px-4 py-3 text-[9px] tracking-[.14em] transition hover:border-[#C8A96E] hover:text-[#C8A96E]"
                  >
                    <span>KELOLA INVENTARIS</span>
                    <span>↗</span>
                  </Link>

                  <Link
                    href="/admin/inventory/new"
                    className="flex items-center justify-between bg-[#C8A96E] px-4 py-3 text-[9px] font-semibold tracking-[.14em] text-[#0D0E11] transition hover:bg-white"
                  >
                    <span>TAMBAH KENDARAAN</span>
                    <span>＋</span>
                  </Link>
                </div>
              </div>

              {/* AUCTION SHORTCUTS */}
              <div className="border border-[#deddd7] bg-white p-6">
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">
                  PENGELOLAAN LELANG
                </p>

                <h3 className="mt-3 text-lg font-light">
                  Operasional lelang.
                </h3>

                <div className="mt-5 divide-y divide-[#eeede8]">
                  {[
                    { label: "Daftar Lelang", description: "Jadwal, kendaraan, status, dan hasil lelang aktif.", href: "/admin/auctions", mark: "♛" },
                    { label: "Pemantauan Penawaran", description: "Riwayat dan pemantauan penawaran per lelang.", href: "/admin/auctions/bids", mark: "↗" },
                    { label: "Status Peserta", description: "Pemeriksaan status akses peserta.", href: "/admin/auction-approval", mark: "✓" },
                    { label: "Catatan Status Deposit", description: "Pemeriksaan catatan pengajuan deposit.", href: "/admin/auction-deposits", mark: "◈" },
                    { label: "Hasil Lelang", description: "Ringkasan hasil dan status pemenang.", href: "/admin/auction-results", mark: "◎" },
                    { label: "Catatan Penyelesaian", description: "Catatan tindak lanjut pemenang.", href: "/admin/auction-settlements", mark: "▤" },
                    { label: "Tindak Lanjut Pascapenjualan", description: "Kelola tahapan peserta, catatan, dan percakapan.", href: "/admin/post-sale", mark: "⇢" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-center gap-3 py-4 transition hover:pl-2"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-[#deddd7] text-base text-[#9b8252] transition group-hover:border-[#b3975c] group-hover:bg-[#f8f6f0]">
                        {item.mark}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-[10px] font-medium">
                          {item.label}
                        </span>
                        <span className="mt-1 block text-[9px] text-[#999a94]">
                          {item.description}
                        </span>
                      </span>

                      <span className="text-xs text-[#9b8252] transition group-hover:translate-x-1">
                        →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* CONCIERGE STATUS */}
              <div className="border border-[#deddd7] bg-white p-6">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">
                    CROWN CONCIERGE STATUS
                  </p>

                  <span
                    className={`h-2 w-2 rounded-full ${
                      concierge.connected ? "bg-[#849b70]" : "bg-[#bd9561]"
                    }`}
                  />
                </div>

                <p className="mt-3 text-xs leading-6 text-[#777873]">
                  {concierge.connected
                    ? "Supabase terhubung. Data Configuration Requests dan Vehicle Enquiries berhasil dibaca dari database."
                    : "Data Concierge belum berhasil dimuat. Periksa koneksi Supabase, environment variables, dan struktur tabel."}
                </p>

                <Link
                  href="/admin/concierge"
                  className="mt-4 inline-block text-[9px] font-semibold tracking-[.14em] text-[#806a3d] hover:underline"
                >
                  MANAGE CUSTOMER REQUESTS →
                </Link>
              </div>

              {/* SYSTEM NOTE */}
              <div className="border border-[#deddd7] bg-white p-6">
                <p className="text-[8px] font-semibold tracking-[.18em] text-[#9b8252]">
                  SYSTEM NOTE
                </p>
                <p className="mt-3 text-xs leading-6 text-[#777873]">
                  Dashboard mengambil statistik dan daftar kendaraan langsung
                  dari Supabase Inventory. Status kendaraan mengikuti data
                  publikasi yang tersimpan di database.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function DashboardLoading() {
  return (
    <main className="min-h-screen bg-[#f4f3ef] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="hidden bg-[#0D0E11] p-6 lg:block">
        <div className="h-8 w-36 animate-pulse bg-white/10" />
        <div className="mt-12 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-10 animate-pulse bg-white/10"
            />
          ))}
        </div>
      </aside>

      <section className="p-5 md:p-10">
        <div className="h-16 animate-pulse bg-white" />
        <div className="mt-10 h-28 animate-pulse bg-white" />

        <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 animate-pulse border border-[#deddd7] bg-white"
            />
          ))}
        </div>

        <div className="mt-8 h-80 animate-pulse border border-[#deddd7] bg-white" />
      </section>
    </main>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
