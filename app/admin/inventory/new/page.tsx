
"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseAuthBrowser } from "../../../../lib/supabase/auth-browser";

type ImageSlot = {
  file: File | null;
  preview: string;
};

type VehicleStatus =
  | "draft"
  | "published"
  | "unpublished"
  | "reserved"
  | "sold"
  | "coming_soon";

const emptySlot = (): ImageSlot => ({
  file: null,
  preview: "",
});

const initialImages = [
  emptySlot(),
  emptySlot(),
  emptySlot(),
  emptySlot(),
];

const statusOptions: {
  value: VehicleStatus;
  label: string;
  description: string;
}[] = [
  {
    value: "draft",
    label: "Draft",
    description: "Belum siap ditampilkan di Shop.",
  },
  {
    value: "published",
    label: "Published",
    description: "Kendaraan tersedia dan ditampilkan di Shop.",
  },
  {
    value: "unpublished",
    label: "Unpublished",
    description: "Disembunyikan sementara dari Shop.",
  },
  {
    value: "coming_soon",
    label: "Coming Soon",
    description: "Akan segera tersedia.",
  },
  {
    value: "reserved",
    label: "Reserved",
    description: "Sedang dipesan oleh calon pembeli.",
  },
  {
    value: "sold",
    label: "Sold",
    description: "Kendaraan sudah terjual.",
  },
];

const nav = [
  { label: "OVERVIEW", href: "/admin", mark: "◫" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge", mark: "✉" },
  { label: "INVENTORY", href: "/admin/inventory", mark: "◇", active: true },
  { label: "ADD VEHICLE", href: "/admin/inventory/new", mark: "+" },
  { label: "AUCTION", href: "/admin/auctions", mark: "♛" },
  { label: "BID MONITORING", href: "/admin/auctions/bids", mark: "↗" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval", mark: "✓" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits", mark: "◈" },
];

function FormField({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[9px] font-semibold tracking-[.14em] text-[#68716B]">
        {label}
        {required && <span className="ml-1 text-[#A68B57]">*</span>}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-sm border border-[#D1CCBF] bg-[#F8F6F0] px-3 py-3 text-sm text-[#202723] outline-none transition duration-200 placeholder:text-[#92988F] hover:border-[#A9AEA8] focus:border-[#A68B57] focus:bg-white focus:ring-2 focus:ring-[#A68B57]/10 disabled:cursor-not-allowed disabled:opacity-50";

function AdminSidebar() {
  return (
    <aside className="flex flex-col bg-[#171C19] text-white lg:sticky lg:top-0 lg:h-screen">
      <div className="border-b border-white/10 px-6 py-7">
        <p className="text-[9px] font-semibold tracking-[.28em] text-[#A68B57]">
          PRESTIGE CROWN
        </p>
        <p className="mt-2 text-[9px] tracking-[.2em] text-white/45">
          ADMINISTRATION
        </p>
      </div>

      <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-visible lg:p-4">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 px-4 py-3 text-[9px] font-semibold tracking-[.13em] transition duration-300 ${
              item.active
                ? "bg-[#A68B57] text-[#171C19]"
                : "text-white/60 hover:bg-white/5 hover:text-[#A68B57]"
            }`}
          >
            <span className="text-base">{item.mark}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-auto border-t border-white/10 p-5">
        <p className="text-[8px] tracking-[.18em] text-white/35">
          SHOWROOM STATUS
        </p>
        <p className="mt-2 flex items-center gap-2 text-xs text-white/75">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9eae83]" />
          Preview environment
        </p>
        <Link
          href="/"
          className="mt-6 block text-[9px] tracking-[.15em] text-[#A68B57] transition hover:text-white"
        >
          ← BACK TO WEBSITE
        </Link>
        <Link
          href="/admin"
          className="mt-5 block text-[9px] tracking-[.15em] text-white/50 transition hover:text-white"
        >
          ← BACK TO OVERVIEW
        </Link>
      </div>
    </aside>
  );
}

function UploadSlot({
  index,
  slot,
  onChange,
  disabled,
}: {
  index: number;
  slot: ImageSlot;
  onChange: (file: File | null) => void;
  disabled: boolean;
}) {
  const isPrimary = index === 0;

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;

    if (
      file &&
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      alert("Gunakan gambar JPG, PNG, atau WEBP.");
      event.target.value = "";
      return;
    }

    if (file && file.size > 5 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    onChange(file);
    event.target.value = "";
  };

  return (
    <div
      className={`overflow-hidden border bg-white transition duration-300 hover:border-[#A68B57] ${
        isPrimary ? "border-[#A68B57]" : "border-[#C9C5BA]"
      }`}
    >
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 ${
          isPrimary
            ? "bg-[#171C19] text-white"
            : "bg-[#F5F2E9] text-[#202723]"
        }`}
      >
        <div>
          <p className="text-[9px] font-semibold tracking-[.18em]">
            GAMBAR {index + 1}
          </p>
          <p
            className={`mt-1 text-[10px] ${
              isPrimary ? "text-[#A68B57]" : "text-[#68716B]"
            }`}
          >
            {isPrimary
              ? "FOTO UTAMA — SHOP COVER"
              : "FOTO GALERI KENDARAAN"}
          </p>
        </div>

        {isPrimary && (
          <span className="shrink-0 border border-[#A68B57]/60 px-2 py-1 text-[8px] font-semibold tracking-[.12em] text-[#A68B57]">
            COVER
          </span>
        )}
      </div>

      <label
        className={`group relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[#E8E3D7] ${
          disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer"
        }`}
      >
        {slot.preview ? (
          <>
            <img
              src={slot.preview}
              alt={`Preview gambar ${index + 1}`}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-3 right-3 bg-white/95 px-3 py-2 text-[8px] font-semibold tracking-[.14em] text-[#171C19] shadow-sm">
              GANTI GAMBAR
            </span>
          </>
        ) : (
          <div className="flex flex-col items-center px-4 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#A9AEA8] text-xl text-[#68716B] transition group-hover:border-[#A68B57] group-hover:text-[#A68B57]">
              +
            </span>
            <span className="mt-4 text-[9px] font-semibold tracking-[.16em] text-[#424A45]">
              UNGGAH GAMBAR {index + 1}
            </span>
            <span className="mt-2 text-[10px] text-[#68716B]">
              JPG, PNG atau WEBP · Maks. 5 MB
            </span>
          </div>
        )}

        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFile}
          disabled={disabled}
          className="sr-only"
        />
      </label>

      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <p className="min-w-0 truncate text-[10px] text-[#68716B]">
          {slot.file ? slot.file.name : "Belum ada gambar"}
        </p>

        {slot.file && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="shrink-0 text-[8px] font-semibold tracking-[.12em] text-[#A68B57] underline underline-offset-4 transition hover:text-[#171C19] disabled:opacity-40"
          >
            HAPUS
          </button>
        )}
      </div>
    </div>
  );
}

export default function NewVehicleAdminPage() {
  const router = useRouter();

  const [images, setImages] = useState<ImageSlot[]>(initialImages);
  const imagesRef = useRef<ImageSlot[]>(initialImages);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [year, setYear] = useState("");
  const [price, setPrice] = useState("");
  const [power, setPower] = useState("");
  const [condition, setCondition] = useState<"New" | "Pre-Owned">("Pre-Owned");
  const [mileage, setMileage] = useState("");
  const [transmission, setTransmission] = useState("");
  const [exteriorColor, setExteriorColor] = useState("");
  const [wheelDesign, setWheelDesign] = useState("");
  const [interiorTrim, setInteriorTrim] = useState("");
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [modelUrl, setModelUrl] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<VehicleStatus>("draft");
  const [isSelected, setIsSelected] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((image) => {
        if (image.preview) URL.revokeObjectURL(image.preview);
      });
    };
  }, []);

  const updateImage = (index: number, file: File | null) => {
    const currentImages = imagesRef.current;
    const oldImage = currentImages[index];

    if (oldImage?.preview) {
      URL.revokeObjectURL(oldImage.preview);
    }

    const nextImages = currentImages.map((item, i) => {
      if (i !== index) return item;

      return file
        ? {
            file,
            preview: URL.createObjectURL(file),
          }
        : emptySlot();
    });

    imagesRef.current = nextImages;
    setImages(nextImages);
  };

  const handleSave = async () => {
    if (isSaving) return;

    setFeedback(null);

    if (!name.trim() || !brand.trim() || !category || !year || !price) {
      setFeedback({
        type: "error",
        message: "Lengkapi nama, brand, kategori, tahun, dan harga kendaraan.",
      });
      return;
    }

    if (status !== "draft" && !images[0].file) {
      setFeedback({
        type: "error",
        message: "Foto utama wajib diunggah sebelum kendaraan dipublikasikan.",
      });
      return;
    }

    const numericYear = Number(year);
    const numericPrice = Number(price);

    if (
      !Number.isInteger(numericYear) ||
      numericYear < 1900 ||
      numericYear > 2100
    ) {
      setFeedback({
        type: "error",
        message: "Tahun kendaraan tidak valid.",
      });
      return;
    }

    if (!Number.isSafeInteger(numericPrice) || numericPrice < 0) {
      setFeedback({
        type: "error",
        message: "Harga kendaraan tidak valid.",
      });
      return;
    }

    try {
      setIsSaving(true);
      setFeedback({ type: "success", message: "Mengunggah foto dan model 3D..." });

      const supabase = createSupabaseAuthBrowser();

      const uploadFile = async (file: File, kind: "image" | "model") => {
        const signResponse = await fetch("/api/admin/vehicles/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
          }),
        });

        const signed = await signResponse.json();
        if (!signResponse.ok || !signed.success) {
          throw new Error(signed.message || "Gagal menyiapkan unggahan file.");
        }

        const { error: uploadError } = await supabase.storage
          .from(signed.bucket)
          .uploadToSignedUrl(signed.path, signed.token, file, {
            contentType: file.type || (kind === "model" ? "model/gltf-binary" : "application/octet-stream"),
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`Gagal mengunggah ${file.name}: ${uploadError.message}`);
        }

        return signed.path as string;
      };

      const imagePaths: (string | null)[] = [null, null, null, null];
      for (let index = 0; index < images.length; index++) {
        const file = images[index].file;
        if (file) imagePaths[index] = await uploadFile(file, "image");
      }

      const modelPath = modelFile ? await uploadFile(modelFile, "model") : null;

      setFeedback({ type: "success", message: "Menyimpan data kendaraan..." });

      const response = await fetch("/api/admin/vehicles/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          brand: brand.trim(),
          category,
          year,
          price,
          power: power.trim(),
          condition,
          mileage: mileage.trim(),
          transmission,
          exteriorColor: exteriorColor.trim(),
          wheelDesign: wheelDesign.trim(),
          interiorTrim: interiorTrim.trim(),
          modelPath,
          modelFileName: modelFile?.name || null,
          description: description.trim(),
          status,
          isSelected,
          imagePaths,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menyimpan kendaraan.");
      }

      setFeedback({
        type: "success",
        message: "Kendaraan berhasil disimpan. Mengalihkan ke Inventory...",
      });

      router.push("/admin/inventory");
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menyimpan kendaraan.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const formattedPrice = price
    ? `Rp ${new Intl.NumberFormat("id-ID").format(Number(price))}`
    : "Vehicle price";

  const selectedStatus = statusOptions.find(
    (item) => item.value === status
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F4F2EC] text-[#202723] lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <AdminSidebar />

      <section className="min-w-0">
        <header className="border-b border-[#C9C5BA] bg-white/90 px-5 py-5 md:px-10">
          <p className="text-[9px] tracking-[.2em] text-[#A68B57]">
            PRESTIGE CROWN / INVENTORY MANAGEMENT
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-[clamp(1.5rem,3vw,2.2rem)] font-light tracking-[-.045em]">
              Add Vehicle
            </h1>
            <Link
              href="/shop"
              className="border border-[#C9C5BA] px-4 py-3 text-[8px] font-semibold tracking-[.15em] transition hover:border-[#A68B57] hover:text-[#A68B57]"
            >
              VIEW SHOP ↗
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 md:px-10 md:py-10">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#C9C5BA] pb-6 sm:flex-row sm:items-end">
            <div>
              <Link
                href="/admin/inventory"
                className="text-[9px] font-semibold tracking-[.14em] text-[#A68B57] transition hover:text-[#171C19]"
              >
                ← BACK TO INVENTORY
              </Link>

              <h2 className="mt-4 text-3xl font-light tracking-[-.04em] md:text-4xl">
                Add a vehicle
              </h2>

              <p className="mt-2 text-sm text-[#68716B]">
                Tambahkan informasi, spesifikasi, dan galeri foto kendaraan.
              </p>
            </div>

            <span className="w-fit border border-[#C9C5BA] px-3 py-2 text-[8px] font-semibold tracking-[.15em] text-[#68716B]">
              PRODUCT SETUP
            </span>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,.75fr)] xl:gap-8">
            <section className="order-2 space-y-5 lg:order-1">
              <div className="border border-[#D1CCBF] bg-[#FBFAF6] p-5 shadow-[0_8px_28px_rgba(32,39,35,0.035)] md:p-7">
                <div className="mb-6 flex items-center justify-between border-b border-[#C9C5BA] pb-4">
                  <div>
                    <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                      01 / VEHICLE DETAILS
                    </p>
                    <h3 className="mt-2 text-lg font-medium">
                      Basic information
                    </h3>
                  </div>
                  <span className="text-[9px] text-[#68716B]">
                    Required fields *
                  </span>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <FormField label="VEHICLE NAME" required>
                      <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. 911 Carrera GTS"
                        className={inputClass}
                        maxLength={120}
                        disabled={isSaving}
                      />
                    </FormField>
                  </div>

                  <FormField label="BRAND" required>
                    <input
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="e.g. Porsche"
                      className={inputClass}
                      maxLength={80}
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField label="CATEGORY" required>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={inputClass}
                      disabled={isSaving}
                    >
                      <option value="">Select category</option>
                      <option value="Sedan">Sedan</option>
                      <option value="SUV">SUV</option>
                      <option value="Sports Car">Sports Car</option>
                      <option value="Coupe">Coupe</option>
                      <option value="MPV">MPV</option>
                      <option value="Hatchback">Hatchback</option>
                      <option value="Luxury">Luxury</option>
                      <option value="Other">Other</option>
                    </select>
                  </FormField>

                  <FormField label="VEHICLE CONDITION" required>
                    <select
                      value={condition}
                      onChange={(event) => setCondition(event.target.value as "New" | "Pre-Owned")}
                      className={inputClass}
                      disabled={isSaving}
                    >
                      <option value="New">New</option>
                      <option value="Pre-Owned">Pre-Owned</option>
                    </select>
                  </FormField>

                  <FormField label="MODEL YEAR" required>
                    <input
                      type="number"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      placeholder="e.g. 2025"
                      min="1900"
                      max="2100"
                      className={inputClass}
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField label="PRICE (IDR)" required>
                    <input
                      value={price}
                      onChange={(e) =>
                        setPrice(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="e.g. 5900000000"
                      inputMode="numeric"
                      className={inputClass}
                      disabled={isSaving}
                    />
                  </FormField>
                </div>
              </div>

              <div className="border border-[#D1CCBF] bg-[#FBFAF6] p-5 shadow-[0_8px_28px_rgba(32,39,35,0.035)] md:p-7">
                <div className="mb-6 border-b border-[#C9C5BA] pb-4">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                    02 / VEHICLE SPECIFICATIONS
                  </p>
                  <h3 className="mt-2 text-lg font-medium">
                    Technical details
                  </h3>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="POWER / ENGINE">
                    <input
                      value={power}
                      onChange={(e) => setPower(e.target.value)}
                      placeholder="e.g. 3.0L Twin-Turbo / 473 HP"
                      className={inputClass}
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField label="MILEAGE">
                    <input
                      value={mileage}
                      onChange={(e) => setMileage(e.target.value)}
                      placeholder="e.g. 12,500 km"
                      className={inputClass}
                      disabled={isSaving}
                    />
                  </FormField>

                  <FormField label="TRANSMISSION">
                    <select
                      value={transmission}
                      onChange={(e) => setTransmission(e.target.value)}
                      className={inputClass}
                      disabled={isSaving}
                    >
                      <option value="">Select transmission</option>
                      <option value="Automatic">Automatic</option>
                      <option value="Manual">Manual</option>
                      <option value="PDK">PDK</option>
                      <option value="DCT">DCT</option>
                      <option value="CVT">CVT</option>
                      <option value="Other">Other</option>
                    </select>
                  </FormField>
                  <FormField label="ACTUAL EXTERIOR COLOUR">
                    <input value={exteriorColor} onChange={(e) => setExteriorColor(e.target.value)} placeholder="e.g. Jet Black Metallic" className={inputClass} maxLength={80} disabled={isSaving} />
                  </FormField>
                  <FormField label="WHEEL DESIGN">
                    <input value={wheelDesign} onChange={(e) => setWheelDesign(e.target.value)} placeholder="e.g. 20-inch Sport Design" className={inputClass} maxLength={100} disabled={isSaving} />
                  </FormField>
                  <FormField label="INTERIOR TRIM">
                    <input value={interiorTrim} onChange={(e) => setInteriorTrim(e.target.value)} placeholder="e.g. Black Leather" className={inputClass} maxLength={100} disabled={isSaving} />
                  </FormField>
                  <FormField label="EXISTING GLB MODEL URL">
                    <input
                      type="url"
                      value={modelUrl}
                      onChange={(event) => {
                        setModelUrl(event.target.value);
                        setModelFile(null);
                      }}
                      placeholder="Paste a URL from the 3D Model Library"
                      className={inputClass}
                      maxLength={1000}
                      disabled={isSaving}
                    />
</FormField>
                  <a href="/admin/3d-models" className="text-[9px] font-semibold tracking-[.12em] text-[#A68B57] underline underline-offset-4">BROWSE 3D MODEL LIBRARY ↗</a>
                  <FormField label="OPTIONAL 3D VEHICLE MODEL (.GLB)">
                    <div className="border border-dashed border-[#A9AEA8] bg-[#F5F2E9] p-4">
                      <input
                        type="file"
                        accept=".glb,model/gltf-binary,application/octet-stream"
                        disabled={isSaving}
                        onChange={(event) => {
                          const file = event.target.files?.[0] ?? null;
                          if (file && !file.name.toLowerCase().endsWith(".glb")) {
                            setFeedback({ type: "error", message: "Gunakan model kendaraan berformat GLB." });
                            event.target.value = "";
                            return;
                          }
                          if (file && file.size > 25 * 1024 * 1024) {
                            setFeedback({ type: "error", message: "Ukuran model 3D maksimal 25 MB." });
                            event.target.value = "";
                            return;
                          }
                          setModelFile(file);
                          if (file) setModelUrl("");
                          event.target.value = "";
                        }}
                        className="block w-full text-xs"
                      />
                      <p className="mt-3 text-[10px] text-[#68716B]">
                        {modelFile?.name || "Belum ada model 3D dipilih. Kendaraan tetap dapat dipublikasikan dengan galeri foto."}
                      </p>
                      <p className="mt-1 text-[9px] text-[#68716B]">GLB · Maksimal 25 MB · Opsional</p>
                    </div>
                  </FormField>
                </div>
              </div>

              <div className="border border-[#C9C5BA] bg-white p-5 md:p-7">
                <div className="mb-5 border-b border-[#C9C5BA] pb-4">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                    03 / VEHICLE DESCRIPTION
                  </p>
                  <h3 className="mt-2 text-lg font-medium">
                    About this vehicle
                  </h3>
                </div>

                <FormField label="DESCRIPTION">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tuliskan deskripsi kendaraan, fitur unggulan, kondisi, dan informasi penting lainnya..."
                    rows={6}
                    maxLength={5000}
                    disabled={isSaving}
                    className="w-full resize-y border border-[#C9C5BA] bg-[#F5F2E9] p-4 text-sm leading-6 outline-none transition focus:border-[#A68B57] focus:ring-2 focus:ring-[#A68B57]/10 disabled:opacity-60"
                  />
                  <span className="mt-2 block text-right text-[9px] text-[#68716B]">
                    {description.length}/5000 characters
                  </span>
                </FormField>
              </div>

              <div className="border border-[#C9C5BA] bg-white p-5 md:p-7">
                <div className="mb-5 border-b border-[#C9C5BA] pb-4">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                    04 / VEHICLE GALLERY
                  </p>
                  <h3 className="mt-2 text-lg font-medium">
                    Four image slots
                  </h3>
                  <p className="mt-2 max-w-2xl text-xs leading-5 text-[#68716B]">
                    Setiap gambar bisa diunggah atau diganti sendiri. Slot
                    pertama menjadi foto utama kendaraan.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {images.map((slot, index) => (
                    <UploadSlot
                      key={index}
                      index={index}
                      slot={slot}
                      onChange={(file) => updateImage(index, file)}
                      disabled={isSaving}
                    />
                  ))}
                </div>

                <div className="mt-5 border-l-2 border-[#A68B57] bg-[#F5F2E9] px-4 py-3">
                  <p className="text-[9px] font-bold tracking-[.13em] text-[#A68B57]">
                    PENTING — FOTO UTAMA
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#68716B]">
                    Slot GAMBAR 1 adalah foto utama. Foto ini yang akan
                    ditampilkan sebagai cover kendaraan di halaman Shop dan
                    daftar produk.
                  </p>
                </div>
              </div>

              <div className="border border-[#C9C5BA] bg-white p-5 md:p-7">
                <div className="mb-6 border-b border-[#C9C5BA] pb-4">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                    05 / INVENTORY MANAGEMENT
                  </p>
                  <h3 className="mt-2 text-lg font-medium">
                    Vehicle availability
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-[#68716B]">
                    Tentukan status kendaraan dalam sistem Inventory.
                  </p>
                </div>

                <FormField label="VEHICLE STATUS">
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as VehicleStatus)
                    }
                    className={inputClass}
                    disabled={isSaving}
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </FormField>

                <label className="mt-5 flex cursor-pointer items-start gap-3 border border-[#A68B57]/50 bg-[#F5F2E9] p-4">
                  <input type="checkbox" checked={isSelected} onChange={(event) => setIsSelected(event.target.checked)} disabled={isSaving} className="mt-0.5 h-4 w-4 accent-[#A68B57]" />
                  <span>
                    <span className="block text-[10px] font-semibold tracking-[.12em] text-[#A68B57]">FEATURE IN SELECTED COLLECTION</span>
                    <span className="mt-1 block text-xs leading-5 text-[#68716B]">Jika diaktifkan, kendaraan ini akan tampil di Selected Collection halaman utama sekaligus tetap tersedia di Shop.</span>
                  </span>
                </label>

                <div className="mt-4 border border-[#C9C5BA] bg-[#F5F2E9] p-4">
                  <p className="text-[9px] font-bold tracking-[.13em] text-[#A68B57]">
                    STATUS TERPILIH
                  </p>
                  <p className="mt-2 text-sm font-medium">
                    {selectedStatus?.label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#68716B]">
                    {selectedStatus?.description}
                  </p>
                </div>
              </div>
            </section>

            <aside className="order-1 h-fit border border-[#D1CCBF] bg-[#FBFAF6] p-5 shadow-[0_12px_40px_rgba(32,39,35,0.05)] md:p-7 xl:sticky xl:top-8 xl:order-2">
              <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                LIVE PREVIEW
              </p>
              <h3 className="mt-2 text-lg font-medium">
                Shop cover preview
              </h3>

              <div className="mt-5 aspect-[4/3] overflow-hidden bg-[#E8E3D7]">
                {images[0].preview ? (
                  <img
                    src={images[0].preview}
                    alt="Vehicle primary image preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <span className="text-3xl text-[#A9AEA8]">＋</span>
                    <p className="mt-3 text-[9px] font-semibold tracking-[.16em] text-[#68716B]">
                      PRIMARY IMAGE PREVIEW
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-5 text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">
                {brand || "VEHICLE BRAND"}
              </p>

              <h4 className="mt-2 text-2xl font-light tracking-[-.035em]">
                {name || "Vehicle name"}
              </h4>

              <p className="mt-3 text-sm text-[#68716B]">
                {formattedPrice}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#C9C5BA] pt-4">
                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#68716B]">
                    YEAR
                  </p>
                  <p className="mt-1 text-xs">{year || "—"}</p>
                </div>
                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#68716B]">
                    CATEGORY
                  </p>
                  <p className="mt-1 text-xs">{category || "—"}</p>
                </div>
                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#68716B]">
                    CONDITION
                  </p>
                  <p className="mt-1 text-xs">{condition}</p>
                </div>
                <div>
                  <p className="text-[8px] tracking-[.12em] text-[#68716B]">
                    TRANSMISSION
                  </p>
                  <p className="mt-1 text-xs">{transmission || "—"}</p>
                </div>
              </div>

              <div className="mt-5 border-t border-[#C9C5BA] pt-4">
                <p className="text-[8px] tracking-[.14em] text-[#68716B]">
                  INVENTORY STATUS
                </p>
                <p className="mt-2 text-sm font-medium">
                  {selectedStatus?.label}
                </p>
              </div>

              <div className="mt-6 border border-[#C9C5BA] bg-[#E8E3D7] p-4">
                <p className="text-[9px] font-semibold tracking-[.13em] text-[#424A45]">
                  DATABASE CONNECTION
                </p>
                <p className="mt-2 text-xs leading-5 text-[#68716B]">
                  Preview akan disimpan ke database dan foto akan diunggah
                  secara permanen ke Supabase Storage setelah tombol Save
                  Vehicle ditekan.
                </p>
              </div>
            </aside>
          </div>

          <div className="mt-8 border border-[#C9C5BA] bg-white p-5 md:p-7">
            {feedback && (
              <div
                role="status"
                className={`mb-5 border px-4 py-3 text-sm leading-6 ${
                  feedback.type === "success"
                    ? "border-[#a8bba6] bg-[#f1f6ef] text-[#355a36]"
                    : "border-[#d8aaa3] bg-[#fbf1ef] text-[#963f35]"
                }`}
              >
                {feedback.message}
              </div>
            )}

            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-[9px] font-semibold tracking-[.17em] text-[#A68B57]">
                  READY TO SAVE
                </p>
                <p className="mt-2 text-xs leading-5 text-[#68716B]">
                  Pastikan informasi kendaraan dan foto utama sudah benar
                  sebelum menyimpan.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="flex min-w-[220px] items-center justify-center gap-3 bg-[#171C19] px-8 py-4 text-[9px] font-semibold tracking-[.18em] text-white transition duration-300 hover:bg-[#424A45] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    SAVING VEHICLE...
                  </>
                ) : (
                  <>SAVE VEHICLE ↗</>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
