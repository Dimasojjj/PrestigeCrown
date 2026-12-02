import Link from "next/link";
import SiteHeader from "../components/SiteHeader";

const services = [
  { number: "01", title: "Discover the Collection", eyebrow: "START WITH CHARACTER", description: "Explore the vehicles, compare their recorded specifications, and save the models that catch your attention.", image: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1600&q=85" },
  { number: "02", title: "Explore the Details", eyebrow: "KNOW WHAT MATTERS", description: "Review available photographs, listed specifications, condition information, and any details you would like the team to clarify.", image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=85" },
  { number: "03", title: "Private Viewing", eyebrow: "A CLOSER LOOK", description: "Arrange a focused viewing of a vehicle in the collection. Our Concierge team can help coordinate the details before you visit.", image: "https://images.unsplash.com/photo-1489824904134-891ab64532f1?auto=format&fit=crop&w=1600&q=85" },
  { number: "04", title: "Personal Concierge", eyebrow: "A CONVERSATION THAT COUNTS", description: "Discuss vehicle questions, sourcing preferences, and the information you need with the Prestige Crown Concierge team.", image: "https://images.unsplash.com/photo-1504215680853-026ed2a45def?auto=format&fit=crop&w=1600&q=85" },
  { number: "05", title: "Ownership Assistance", eyebrow: "BEYOND THE COLLECTION", description: "Get guidance on the information to review before making an ownership decision, including vehicle documentation and possible next steps.", image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=85" },
];

export default function ServicesPage() {
  return (
    <main className="min-h-screen bg-[#F4F2EC] text-[#202723]">
      <SiteHeader />

      <section className="bg-[#171C19] px-5 pb-12 pt-28 text-white sm:px-8 sm:pb-14 sm:pt-32 lg:px-14 lg:pb-16">
        <div className="mx-auto grid max-w-[1400px] gap-8 lg:grid-cols-[1.05fr_.95fr] lg:items-end">
          <div>
            <p className="text-[9px] font-semibold tracking-[.24em] text-[#A68B57]">
              PRESTIGE CROWN / THE EXPERIENCE
            </p>
            <h1 className="mt-5 max-w-3xl text-[clamp(2.15rem,5.2vw,4.5rem)] font-light leading-[.98] tracking-[-.055em]">
              A considered journey.
              <span className="block text-[#A68B57]">Beyond the collection.</span>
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
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-8 flex items-end justify-between gap-4 border-b border-[#D6D1C5] pb-5">
            <div>
              <p className="text-[9px] font-semibold tracking-[.22em] text-[#A68B57]">
                THE COLLECTOR'S JOURNEY
              </p>
              <h2 className="mt-2 text-2xl font-light tracking-[-.04em] sm:text-3xl">
                From first look to next steps.
              </h2>
            </div>
            <span className="hidden text-[9px] tracking-[.16em] text-[#68716B] sm:block">
              01 — 05
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service) => (
              <article key={service.number} className="group min-w-0 border border-[#D6D1C5] bg-[#F5F2E9] p-3 transition-colors duration-300 hover:border-[#A68B57]">
                <div className="relative aspect-[16/10] overflow-hidden bg-[#D6D1C5]">
                  <div className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out group-hover:scale-[1.04]" style={{ backgroundImage: `url("${service.image}")` }} role="img" aria-label={service.title} />
                  <span className="absolute left-3 top-3 bg-[#171C19] px-3 py-2 text-[8px] tracking-[.18em] text-white">{service.number} / 05</span>
                </div>
                <div className="px-2 pb-3 pt-5">
                  <p className="text-[9px] font-semibold tracking-[.2em] text-[#A68B57]">{service.eyebrow}</p>
                  <h3 className="mt-3 text-2xl font-light tracking-[-.04em]">{service.title}</h3>
                  <p className="mt-3 min-h-[5.5rem] text-xs leading-6 text-[#68716B] sm:text-[13px]">{service.description}</p>
                  <Link href="/contact" className="mt-4 inline-flex min-h-11 items-center gap-3 border-b border-[#A68B57] pb-1 text-[9px] font-semibold tracking-[.16em] transition-all hover:gap-5">SPEAK WITH CONCIERGE <span aria-hidden="true">↗</span></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F4F2EC] px-5 py-12 sm:px-8 sm:py-16 lg:px-14">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[9px] font-semibold tracking-[.22em] text-[#A68B57]">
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
            className="inline-flex min-h-11 w-fit items-center justify-center bg-[#171C19] px-5 py-3 text-[9px] font-semibold tracking-[.16em] text-white transition hover:bg-[#A68B57]"
          >
            SPEAK WITH CONCIERGE <span className="ml-4">↗</span>
          </Link>
        </div>
      </section>

      <footer className="bg-[#101315] px-5 py-7 text-white/45 sm:px-8 lg:px-14">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-3 text-[9px] tracking-[.12em] sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 PRESTIGE CROWN</span>
          <span>DRIVE YOUR PRESTIGE.</span>
        </div>
      </footer>
    </main>
  );
}
