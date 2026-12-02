import Link from "next/link";
import SiteHeader from "../components/SiteHeader";

const services = [
  {
    number: "01",
    title: "Private Viewing",
    eyebrow: "A CLOSER LOOK",
    description:
      "Arrange a focused viewing of a vehicle in the collection. Our Concierge team can help coordinate the details and answer questions before you visit.",
    image:
      "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=85",
  },
  {
    number: "02",
    title: "Vehicle Sourcing",
    eyebrow: "FIND THE RIGHT CAR",
    description:
      "Tell us what matters to you: model, specification, history, and intended use. The team can discuss a sourcing brief and suitable options.",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=85",
  },
  {
    number: "03",
    title: "Condition Consultation",
    eyebrow: "DETAIL BEFORE DECISION",
    description:
      "Review the available photographs, listed specifications, inspection notes, and disclosed condition details with the Concierge team.",
    image:
      "https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=1600&q=85",
  },
  {
    number: "04",
    title: "Ownership Assistance",
    eyebrow: "BEYOND THE COLLECTION",
    description:
      "Get guidance on the information to review before making an ownership decision, including vehicle documentation and the next steps to discuss with the team.",
    image:
      "https://images.unsplash.com/photo-1504215680853-026ed2a45def?auto=format&fit=crop&w=1600&q=85",
  },
];

export default function ServicesPage() {
  return (
    <main className="min-h-screen bg-[#F4F2EC] text-[#101315]">
      <SiteHeader />

      <section className="bg-[#101315] px-5 pb-12 pt-28 text-white sm:px-8 sm:pb-14 sm:pt-32 lg:px-14 lg:pb-16">
        <div className="mx-auto grid max-w-[1320px] gap-8 lg:grid-cols-[1.05fr_.95fr] lg:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#D7B76A]">
              PRESTIGE CROWN / THE EXPERIENCE
            </p>
            <h1 className="mt-5 max-w-3xl text-[clamp(2.15rem,5.2vw,4.5rem)] font-light leading-[.98] tracking-[-.055em]">
              A considered journey.
              <span className="block text-[#D7B76A]">Beyond the collection.</span>
            </h1>
          </div>
          <p className="max-w-lg text-[13px] leading-6 text-white/60 sm:text-sm sm:leading-7 lg:justify-self-end">
            A considered experience is built around more than the car itself.
            From the first conversation to a closer look at a vehicle, our
            Concierge team helps you find the information you need.
          </p>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-8 sm:py-12 lg:px-14 lg:py-16">
        <div className="mx-auto max-w-[1320px]">
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-[#D8D3C7] pb-5">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#D7B76A]">
                THE COLLECTOR'S JOURNEY
              </p>
              <h2 className="mt-2 text-2xl font-light tracking-[-.04em] sm:text-3xl">
                A journey, thoughtfully considered.
              </h2>
            </div>
            <span className="hidden text-[9px] tracking-[.16em] text-[#68716B] sm:block">
              01 — 04
            </span>
          </div>

          <div className="divide-y divide-[#D8D3C7]">
            {services.map((service, index) => (
              <article
                key={service.number}
                className="grid gap-5 py-6 sm:grid-cols-[52px_minmax(0,.9fr)_minmax(220px,1fr)] sm:items-center sm:gap-7 sm:py-8 lg:grid-cols-[70px_minmax(0,1fr)_minmax(280px,.9fr)]"
              >
                <p className="text-[10px] tracking-[.18em] text-[#D7B76A]">
                  {service.number}
                </p>
                <div className="min-w-0">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#D7B76A]">
                    {service.eyebrow}
                  </p>
                  <h3 className="mt-2 text-2xl font-light tracking-[-.04em] sm:text-3xl">
                    {service.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-xs leading-6 text-[#68716B] sm:text-[13px] sm:leading-7">
                    {service.description}
                  </p>
                  <Link
                    href="/contact"
                    className="mt-4 inline-flex min-h-11 items-center gap-3 border-b border-[#D7B76A] pb-1 text-[9px] font-semibold tracking-[.16em] transition hover:gap-5"
                  >
                    DISCUSS THIS EXPERIENCE <span aria-hidden="true">↗</span>
                  </Link>
                </div>
                <div className="relative aspect-[16/9] overflow-hidden bg-[#D8D3C7] sm:aspect-[5/3]">
                  <div
                    className="absolute inset-0 bg-cover bg-center"
                    style={{ backgroundImage: `url("${service.image}")` }}
                    role="img"
                    aria-label={service.title}
                  />
                  <span className="absolute bottom-3 left-3 bg-[#101315]/80 px-3 py-2 text-[8px] tracking-[.18em] text-white">
                    PRESTIGE CROWN / {service.number}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F4F2EC] px-5 py-12 sm:px-8 sm:py-16 lg:px-14">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#D7B76A]">
              A PERSONAL CONVERSATION
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl font-light leading-tight tracking-[-.045em] sm:text-4xl">
              Tell us what you are looking for.
            </h2>
            <p className="mt-3 max-w-xl text-xs leading-6 text-[#68716B]">
              Share your enquiry with the Concierge team. Service requests are
              coordinated through the available contact workflow.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex min-h-11 w-fit items-center justify-center bg-[#101315] px-5 py-3 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#D7B76A]"
          >
            SPEAK WITH CONCIERGE <span className="ml-4">↗</span>
          </Link>
        </div>
      </section>

      <footer className="bg-[#101315] px-5 py-7 text-white/45 sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 text-[9px] tracking-[.12em] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PRESTIGE CROWN</span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>
    </main>
  );
}
