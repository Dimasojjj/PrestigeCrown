
"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ChangeEvent, ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

type VehicleStatus =
  | "draft"
  | "published"
  | "unpublished"
  | "reserved"
  | "sold"
  | "coming_soon";

type ImageSlot = {
  file: File | null;
  preview: string;
  original: string;
};

type Vehicle = {
  id: string;
  name: string;
  brand: string;
  category: string;
  year: number;
  price: number;
  power: string | null;
  condition: "New" | "Pre-Owned";
  mileage: string | null;
  transmission: string | null;
  description: string | null;
  status: VehicleStatus;
  is_selected?: boolean;
  image: string | null;
  image_2: string | null;
  image_3: string | null;
  image_4: string | null;
  exterior_color?: string | null;
  wheel_design?: string | null;
  interior_trim?: string | null;
  model_3d_url?: string | null;
  model_3d_file_name?: string | null;
};

const adminNav = [
  { label: "OVERVIEW", href: "/admin" },
  { label: "CONCIERGE INBOX", href: "/admin/concierge" },
  { label: "INVENTORY", href: "/admin/inventory" },
  { label: "ADD VEHICLE", href: "/admin/inventory/new" },
  { label: "AUCTION", href: "/admin/auctions" },
  { label: "BID MONITORING", href: "/admin/auctions/bids" },
  { label: "PARTICIPANT APPROVAL", href: "/admin/auction-approval" },
  { label: "PARTICIPANT HISTORY", href: "/admin/auction-deposits" },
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
      className={`overflow-hidden border bg-white ${
        index === 0 ? "border-[#A68B57]" : "border-[#C9C5BA]"
      }`}
    >
      <div
        className={`flex items-center justify-between gap-3 px-4 py-3 ${
          index === 0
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
              index === 0 ? "text-[#A68B57]" : "text-[#68716B]"
            }`}
          >
            {index === 0
              ? "FOTO UTAMA — SHOP COVER"
              : "FOTO GALERI KENDARAAN"}
          </p>
        </div>

        {index === 0 && (
          <span className="border border-[#A68B57]/60 px-2 py-1 text-[8px] font-semibold tracking-[.12em] text-[#A68B57]">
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
            <span className="absolute bottom-3 right-3 bg-white/95 px-3 py-2 text-[8px] font-semibold tracking-[.14em] text-[#171C19] shadow-sm transition group-hover:bg-[#171C19] group-hover:text-white">
              GANTI GAMBAR
            </span>
          </>
        ) : (
          <div className="flex flex-col items-center px-4 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#A9AEA8] text-xl text-[#68716B]">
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
          {slot.file
            ? slot.file.name
            : slot.original
              ? "Foto tersimpan"
              : "Belum ada gambar"}
        </p>

        {slot.file && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="shrink-0 text-[8px] font-semibold tracking-[.12em] text-[#A68B57] underline underline-offset-4 transition hover:text-[#171C19] disabled:opacity-40"
          >
            BATAL GANTI
          </button>
        )}
      </div>
    </div>
  );
}

const emptyImage = (): ImageSlot => ({
  file: null,
  preview: "",
  original: "",
});

function EditVehicleAdminContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [images, setImages] = useState<ImageSlot[]>([
    emptyImage(),
    emptyImage(),
    emptyImage(),
    emptyImage(),
  ]);

  const imagesRef = useRef<ImageSlot[]>([]);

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

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const replaceImages = useCallback((nextImages: ImageSlot[]) => {
    imagesRef.current.forEach((oldImage) => {
      if (oldImage.file && oldImage.preview) {
        URL.revokeObjectURL(oldImage.preview);
      }
    });

    imagesRef.current = nextImages;
    setImages(nextImages);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadVehicle() {
      try {
        setIsLoading(true);

        const response = await fetch(
          `/api/admin/vehicles/${encodeURIComponent(id)}`,
          { cache: "no-store" }
        );

        const responseText = await response.text();

        let result: {
          success?: boolean;
          message?: string;
          error?: string;
          data?: Vehicle;
        };

        try {
          result = JSON.parse(responseText);
        } catch {
          throw new Error(
            `API mengembalikan respons tidak valid. HTTP ${response.status}. Periksa terminal Next.js.`
          );
        }

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ||
              result.error ||
              "Gagal mengambil data kendaraan."
          );
        }

        if (!active) return;

        const data = result.data;

        setVehicle(data);
        setName(data.name || "");
        setBrand(data.brand || "");
        setCategory(data.category || "");
        setYear(String(data.year ?? ""));
        setPrice(String(data.price ?? ""));
        setPower(data.power || "");
        setCondition(data.condition === "New" ? "New" : "Pre-Owned");
        setMileage(data.mileage || "");
        setTransmission(data.transmission || "");
        setExteriorColor(data.exterior_color || "");
        setWheelDesign(data.wheel_design || "");
        setInteriorTrim(data.interior_trim || "");
        setModelUrl(data.model_3d_url || "");
        setDescription(data.description || "");
        setStatus(data.status || "draft");
        setIsSelected(Boolean(data.is_selected));

        const nextImages: ImageSlot[] = [
          data.image,
          data.image_2,
          data.image_3,
          data.image_4,
        ].map((url) => ({
          file: null,
          preview: url || "",
          original: url || "",
        }));

        replaceImages(nextImages);
      } catch (error) {
        if (active) {
          setFeedback({
            type: "error",
            message:
              error instanceof Error
                ? error.message
                : "Gagal mengambil kendaraan.",
          });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    if (id) {
      loadVehicle();
    }

    return () => {
      active = false;
    };
  }, [id, replaceImages]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((image) => {
        if (image.file && image.preview) {
          URL.revokeObjectURL(image.preview);
        }
      });
    };
  }, []);

  const updateImage = (index: number, file: File | null) => {
    const current = imagesRef.current;
    const oldImage = current[index];

    if (oldImage.file && oldImage.preview) {
      URL.revokeObjectURL(oldImage.preview);
    }

    const next = current.map((item, i) => {
      if (i !== index) return item;

      if (!file) {
        return {
          file: null,
          preview: item.original,
          original: item.original,
        };
      }

      return {
        file,
        preview: URL.createObjectURL(file),
        original: item.original,
      };
    });

    imagesRef.current = next;
    setImages(next);
  };

  const handleSave = async () => {
    if (isSaving) return;

    setFeedback(null);

    if (!vehicle) return;

    if (!name.trim() || !brand.trim() || !category || !year || !price) {
      setFeedback({
        type: "error",
        message:
          "Lengkapi nama, brand, kategori, tahun, dan harga kendaraan.",
      });
      return;
    }

    if (status !== "draft" && !images[0].preview) {
      setFeedback({
        type: "error",
        message:
          "Foto utama wajib tersedia untuk status selain Draft.",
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

    const formData = new FormData();

    formData.append("id", vehicle.id);
    formData.append("name", name.trim());
    formData.append("brand", brand.trim());
    formData.append("category", category);
    formData.append("year", year);
    formData.append("price", price);
    formData.append("power", power.trim());
    formData.append("condition", condition);
    formData.append("mileage", mileage.trim());
    formData.append("transmission", transmission);
    formData.append("exterior_color", exteriorColor.trim());
    formData.append("wheel_design", wheelDesign.trim());
    formData.append("interior_trim", interiorTrim.trim());
    formData.append("model_3d_url", modelUrl.trim());
    if (modelFile) formData.append("model_3d", modelFile);
    formData.append("description", description.trim());
    formData.append("status", status);
    formData.append("is_selected", String(isSelected));

    images.forEach((image, index) => {
      if (image.file) {
        formData.append(`image_${index + 1}`, image.file);
      }
    });

    try {
      setIsSaving(true);

      const response = await fetch("/api/admin/vehicles", {
        method: "PATCH",
        body: formData,
      });

      const responseText = await response.text();

      let result: {
        success?: boolean;
        message?: string;
        error?: string;
      };

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Respons server tidak valid saat menyimpan. HTTP ${response.status}.`
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            result.error ||
            "Gagal memperbarui kendaraan."
        );
      }

      setFeedback({
        type: "success",
        message: "Kendaraan berhasil diperbarui. Mengalihkan...",
      });

      router.push(`/admin/inventory/${vehicle.id}`);
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat memperbarui kendaraan.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const selectedStatus = statusOptions.find(
    (item) => item.value === status
  );

  const formattedPrice = price
    ? `Rp ${new Intl.NumberFormat("id-ID").format(Number(price))}`
    : "Vehicle price";

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F4F2EC]">
        <div className="mx-auto max-w-[1400px] animate-pulse px-5 py-10 md:px-10">
          <div className="h-5 w-48 bg-[#C9C5BA]" />
          <div className="mt-8 h-10 w-72 bg-[#C9C5BA]" />
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="h-72 bg-[#C9C5BA]" />
            <div className="h-72 bg-[#C9C5BA]" />
          </div>
        </div>
      </main>
    );
  }

  if (!vehicle) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#F5F2E9] px-5 text-center">
        <p className="text-lg font-medium">Vehicle not found</p>
        <p className="mt-2 text-sm text-[#68716B]">
          {feedback?.message || "Data kendaraan tidak tersedia."}
        </p>
        <Link
          href="/admin/inventory"
          className="mt-6 bg-[#171C19] px-5 py-4 text-[9px] font-semibold tracking-[.15em] text-white transition hover:bg-[#A68B57]"
        >
          BACK TO INVENTORY
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F4F2EC] text-[#202723]">
      <header className="border-b border-[#C9C5BA] bg-[#171C19] px-5 py-5 text-white md:px-10">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
          <div>
            <p className="text-[9px] font-semibold tracking-[.25em] text-[#A68B57]">
              PRESTIGE CROWN / ADMINISTRATION
            </p>
            <h1 className="mt-2 text-xl font-light tracking-wide">
              Vehicle Management
            </h1>
          </div>

          <Link
            href={`/admin/inventory/${vehicle.id}`}
            className="border border-white/25 px-4 py-3 text-[8px] font-semibold tracking-[.15em] transition hover:border-[#A68B57] hover:text-[#A68B57]"
          >
            VIEW VEHICLE
          </Link>
        </div>
      </header>

      {/* GLOBAL ADMIN NAVIGATION */}
      <nav className="sticky top-0 z-30 border-b border-[#C9C5BA] bg-white/95 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex max-w-[1400px] gap-1 overflow-x-auto px-5 md:px-10">
          {adminNav.map((item) => {
            const active =
              item.href === "/admin/inventory" ||
              item.href === "/admin/inventory/new";

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 border-b-2 px-4 py-4 text-[8px] font-semibold tracking-[.13em] transition duration-300 ${
                  active
                    ? "border-[#A68B57] text-[#A68B57]"
                    : "border-transparent text-[#68716B] hover:border-[#A68B57] hover:text-[#A68B57]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 md:px-10 md:py-10">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#C9C5BA] pb-6 sm:flex-row sm:items-end">
          <div>
            <Link
              href="/admin/inventory"
              className="text-[9px] font-semibold tracking-[.14em] text-[#A68B57] transition hover:text-[#171C19]"
            >
              ← BACK TO INVENTORY
            </Link>

            <p className="mt-4 text-[9px] font-semibold tracking-[.22em] text-[#A68B57]">
              VEHICLE MANAGEMENT / EDIT
            </p>

            <h2 className="mt-2 text-3xl font-light tracking-[-.04em] md:text-4xl">
              Edit vehicle
            </h2>

            <p className="mt-2 text-sm text-[#68716B]">
              Perbarui informasi dan galeri {vehicle.name}.
            </p>
          </div>

          <span className="w-fit border border-[#C9C5BA] px-3 py-2 text-[8px] font-semibold tracking-[.15em] text-[#68716B]">
            EDIT PRODUCT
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
                    inputMode="numeric"
                    className={inputClass}
                    disabled={isSaving}
                  />
                </FormField>
              </div>
            </div>

            <div className="border border-[#C9C5BA] bg-white p-5 md:p-7">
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
                    className={inputClass}
                    disabled={isSaving}
                  />
                </FormField>

                <FormField label="MILEAGE">
                  <input
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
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
                    <p className="mb-3 text-[10px] text-[#68716B]">
                      {modelFile?.name || vehicle?.model_3d_file_name || (vehicle?.model_3d_url ? "3D model already assigned" : "Belum ada model 3D.")}
                    </p>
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
                    <p className="mt-2 text-[9px] text-[#68716B]">Pilih file baru untuk mengganti model yang terpasang · GLB · Maks. 25 MB</p>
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
                  rows={6}
                  maxLength={5000}
                  disabled={isSaving}
                  className="w-full resize-y rounded-sm border border-[#D1CCBF] bg-[#F8F6F0] p-4 text-sm leading-6 outline-none transition focus:border-[#A68B57] focus:bg-white focus:ring-2 focus:ring-[#A68B57]/10"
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
                  Manage four image slots
                </h3>
                <p className="mt-2 text-xs leading-5 text-[#68716B]">
                  Foto lama tetap tersimpan jika tidak diganti. Pilih foto
                  baru hanya pada slot yang ingin diperbarui.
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
                  PRIMARY COVER
                </p>
                <p className="mt-1 text-xs leading-5 text-[#68716B]">
                  Gambar 1 digunakan sebagai foto utama di Shop dan daftar
                  kendaraan.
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
                  <span className="mt-1 block text-xs leading-5 text-[#68716B]">Jika diaktifkan, kendaraan tampil di Selected Collection halaman utama dan tetap ada di Shop.</span>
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
                <div className="flex h-full items-center justify-center text-xs text-[#68716B]">
                  NO PRIMARY IMAGE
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
                EDIT MODE
              </p>
              <p className="mt-2 text-xs leading-5 text-[#68716B]">
                Perubahan hanya diterapkan setelah tombol Save Changes
                ditekan dan server berhasil menyimpannya.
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
                SAVE CHANGES
              </p>
              <p className="mt-2 text-xs leading-5 text-[#68716B]">
                Periksa kembali data sebelum menyimpan perubahan kendaraan.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex min-w-[220px] items-center justify-center gap-3 bg-[#171C19] px-8 py-4 text-[9px] font-semibold tracking-[.18em] text-white transition duration-300 hover:bg-[#A68B57] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "SAVING CHANGES..." : "SAVE CHANGES ↗"}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function EditVehicleAdminPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen animate-pulse bg-[#F5F2E9] px-5 py-10 md:px-10">
          <div className="mx-auto max-w-[1400px]">
            <div className="h-5 w-48 bg-[#C9C5BA]" />
            <div className="mt-8 h-10 w-72 bg-[#C9C5BA]" />
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="h-72 bg-[#C9C5BA]" />
              <div className="h-72 bg-[#C9C5BA]" />
            </div>
          </div>
        </main>
      }
    >
      <EditVehicleAdminContent />
    </Suspense>
  );
}
