import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";

const hubItems = [
  {
    title: "Participant Registration",
    description: "Check your demonstration eligibility status or submit participant details.",
    href: "/auctions/register",
    action: "Open registration",
  },
  {
    title: "Bid Activity & History",
    description: "Review your server-recorded bids across live and completed lots.",
    href: "/auctions/history",
    action: "View bid history",
  },
  {
    title: "Demo Deposit Status",
    description: "Inspect demonstration deposit status records (no real funds collected).",
    href: "/auctions/deposits",
    action: "View deposits",
  },
  {
    title: "Demo Deposit Returns",
    description: "Track demonstration refund status records for non-winning lots.",
    href: "/auctions/returns",
    action: "View returns",
  },
  {
    title: "Demo Winner Settlement",
    description: "Review demonstration settlement status records for winning lots.",
    href: "/auctions/settlement",
    action: "View settlements",
  },
  {
    title: "Post-Auction Follow-Up",
    description: "Coordinate handover scheduling and concierge messages after an auction.",
    href: "/auctions/follow-up",
    action: "Open follow-up",
  },
];

export default function AuctionAccountHubPage() {
  return (
    <main className="min-h-screen bg-[#F4F3EE] text-[#111519]">
      <SiteHeader />

      <section className="pc-dark-surface px-4 pb-12 pt-28 sm:px-6 sm:pt-32 lg:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-block rounded-[2px] bg-[#B92B27] px-2.5 py-1 text-xs font-semibold text-[#F7F7F4]">
              Demonstration Prototype
            </span>
            <h1 className="pc-display mt-4 text-3xl font-bold text-[#F7F7F4] sm:text-5xl">
              My Auction Center
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#B5BEC7] sm:text-base">
              Manage your demonstration participant status, bid history, and post-auction records
              from one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/auctions" className="pc-btn pc-btn-signal">
              Browse Auctions
            </Link>
            <Link href="/auctions/terms" className="pc-btn pc-btn-outline-dark">
              Auction Terms
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-10">
        <div className="mx-auto grid max-w-[1440px] gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hubItems.map((item) => (
            <article
              key={item.href}
              className="pc-card flex flex-col justify-between p-6"
            >
              <div>
                <h2 className="pc-display text-xl font-bold text-[#111519]">{item.title}</h2>
                <p className="mt-2.5 text-sm leading-6 text-[#4E565E]">{item.description}</p>
              </div>
              <Link href={item.href} className="pc-text-link mt-5 w-fit">
                {item.action}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
