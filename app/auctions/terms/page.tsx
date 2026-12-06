import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";

const sections = [
  {
    number: "01",
    title: "Participant registration & eligibility",
    body: [
      "Participants must hold a Prestige Crown account and complete the demonstration registration form. Each participant is responsible for the accuracy of their submitted display details.",
      "Showroom administrators review eligibility requests and may approve, request revision, or suspend auction access. Bidding controls are enabled only for approved participant accounts.",
    ],
  },
  {
    number: "02",
    title: "Lot disclosures & vehicle condition",
    body: [
      "Each lot lists recorded marque, model, year, mileage, transmission, specifications, photographs, and condition notes.",
      "Participants should review all photographs and disclosures before placing a bid. Where an illustrative 3D model is provided, it serves as a visual reference only and does not replace physical inspection.",
    ],
  },
  {
    number: "03",
    title: "Starting bid, increments & reserve",
    body: [
      "Every lot displays its starting bid, minimum bid increment, and session schedule. Bids must meet or exceed the displayed minimum next bid.",
      "Subsequent bids must follow the stated increment. The server rejects bids below the minimum or received after the session end timestamp.",
    ],
  },
  {
    number: "04",
    title: "Server-recorded bid order",
    body: [
      "All bids are submitted through the lot's live room and ordered strictly by server receipt timestamp, not local device clocks.",
      "Bid history displays the participant's display name, bid amount, and recorded timestamp.",
    ],
  },
  {
    number: "05",
    title: "Session closing & outcome review",
    body: [
      "Sessions close according to the scheduled end time. Outcomes may be marked as winner confirmed, reserve not met, or no qualifying bids.",
      "Administrative review is performed before finalizing any post-auction status.",
    ],
  },
  {
    number: "06",
    title: "Demonstration-only financial boundary",
    body: [
      "All deposit, settlement, and refund screens on this prototype are demonstration status records only. No real money is collected, held, transferred, or refunded through this website.",
      "Never enter real bank account numbers, payment card credentials, or government identity documents on any form.",
    ],
  },
];

export default function AuctionTermsPage() {
  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pt-32 lg:px-10">
        <div className="mx-auto max-w-[1160px]">
          <span className="inline-block rounded-[2px] bg-[#B92B27] px-2.5 py-1 text-xs font-semibold text-[#F7F7F4]">
            Demonstration Prototype Terms
          </span>
          <h1 className="pc-display mt-4 max-w-3xl text-3xl font-bold text-[#F7F7F4] sm:text-5xl">
            Auction Terms &amp; Procedures
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#B5BEC7]">
            Plain-language guide to participant eligibility, lot disclosures, bid increments,
            server-recorded bid order, and demonstration-only boundaries.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/auctions" className="pc-btn pc-btn-signal">
              Back to Auctions
            </Link>
            <Link href="/contact" className="pc-btn pc-btn-outline-dark">
              Contact Concierge
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-[1160px] gap-10 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="h-fit rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-5 lg:sticky lg:top-24">
            <h2 className="text-xs font-semibold text-[#1C3D6E]">Sections</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {sections.map((section) => (
                <li key={section.number}>
                  <a
                    href={`#term-${section.number}`}
                    className="flex items-baseline gap-2.5 py-1 text-[#4E565E] hover:text-[#1C3D6E]"
                  >
                    <span className="pc-mono text-xs font-semibold text-[#1C3D6E]">
                      {section.number}
                    </span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <div className="space-y-6">
            {sections.map((section) => (
              <article
                key={section.number}
                id={`term-${section.number}`}
                className="rounded-[4px] border border-[#111519]/15 bg-[#FFFFFF] p-6 sm:p-8"
              >
                <p className="pc-mono text-xs font-semibold text-[#1C3D6E]">
                  Section {section.number}
                </p>
                <h2 className="pc-display mt-2 text-2xl font-bold text-[#111519]">
                  {section.title}
                </h2>
                <div className="mt-4 space-y-3 text-base leading-7 text-[#4E565E]">
                  {section.body.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
