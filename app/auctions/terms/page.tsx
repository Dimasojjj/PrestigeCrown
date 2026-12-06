import Link from "next/link";
import SiteHeader from "../../components/SiteHeader";
import SiteFooter from "../../components/SiteFooter";

const sections = [
  {
    number: "01",
    title: "Participant Registration and Eligibility",
    body: [
      "Participants must have a PRESTIGE CROWN account and complete the required registration information. Each participant is responsible for ensuring that the information submitted is accurate.",
      "The organizer reserves the right to verify eligibility, request clarification, and approve or decline registrations in accordance with the applicable requirements. Bidding access is granted only to approved participants.",
    ],
  },
  {
    number: "02",
    title: "Lot Information and Vehicle Condition",
    body: [
      "Information for each lot may include the make, model, year, mileage, transmission, specifications, photographs, history, and vehicle condition details.",
      "Participants should carefully review the description, photographs, inspection notes, available documentation, and disclosed condition before placing a bid. Each vehicle is offered according to the condition and information stated in its lot listing. Any available 3D visualisation is provided as a visual reference and does not replace a physical vehicle inspection.",
      "Participants are encouraged to arrange an in-person inspection or request clarification through Concierge before the bidding session begins.",
    ],
  },
  {
    number: "03",
    title: "Starting Price, Bid Increments, and Reserve Price",
    body: [
      "Each lot displays its starting price, minimum bid increment, session schedule, and reserve price where applicable. Bids must meet the minimum amount displayed in the auction room.",
      "Subsequent bids must follow the applicable increment. The system may reject bids that fall below the minimum, do not follow the required increment, or are received after the session has ended.",
      "If the reserve price is not met, the highest bid does not automatically result in a vehicle sale.",
    ],
  },
  {
    number: "04",
    title: "Bid Submission and Recording",
    body: [
      "Bids are submitted through the auction room for the relevant lot. Participants may enter a bid amount or use the Quick Bid feature according to the available minimum increment.",
      "The server-recorded receipt time determines the order of bids. The clock on a participant's device is not used to establish bid order.",
      "Participants are responsible for checking their bid amount before submitting it. Bid history displays each participant's chosen display name, bid amount, and recorded time.",
    ],
  },
  {
    number: "05",
    title: "Session Closing and Result Determination",
    body: [
      "The auction session closes according to the schedule stated in the lot listing and the time status recorded by the system. Bids received after the closing time are not included in the bid order.",
      "The highest bid is used as the basis for evaluating the result, provided that it meets the reserve price and auction requirements. The proposed winner may be subject to administrative review before the result is declared final.",
      "A session may result in a confirmed winner, an unmet reserve price, or no bids that satisfy the applicable requirements.",
    ],
  },
  {
    number: "06",
    title: "Winner Administration and Follow-up",
    body: [
      "A participant recorded as the winner will receive follow-up information through PRESTIGE CROWN's official communication channels. This information may include administrative requirements, follow-up schedules, and handover arrangements.",
      "Any arrangements concerning payment, deadlines, applicable fees, or settlement must be confirmed separately through the organizer's official written communications for the relevant lot. Participants should verify the authenticity of all instructions and never rely on unverified payment requests.",
      "Bidding activity recorded on this website serves as an activity record only. Any sale, purchase, or settlement arrangement requires separate official confirmation and valid transaction documentation from the organizer.",
    ],
  },
  {
    number: "07",
    title: "Participation Deposits and Returns",
    body: [
      "If a lot has a participation deposit requirement, the organizer must communicate the amount, deadline, applicable conditions, and return policy in writing before the participant joins the session.",
      "Return arrangements for participants who are not declared winners, cancelled sessions, or special circumstances are governed by the written policy for the relevant lot. An administrative status displayed in an account is not proof that funds have been received or returned.",
    ],
  },
  {
    number: "08",
    title: "System Disruptions, Cancellations, and Complaints",
    body: [
      "If a technical issue, information discrepancy, or suspected recording error occurs, participants may contact Concierge and provide the lot number and a description of the issue.",
      "The organizer may postpone, cancel, or correct a session if a system disruption, material data error, breach of the terms, or other circumstance affects the validity of the process. Decisions and subsequent updates will be communicated through official channels.",
    ],
  },
];

export default function AuctionTermsPage() {
  return (
    <main className="min-h-screen bg-[#F3F0E8] text-[#202527]">
      <SiteHeader />

      <section className="bg-[#101416] px-5 pb-12 pt-32 text-white sm:px-8 sm:pb-16 sm:pt-36 lg:px-14">
        <div className="mx-auto max-w-[1120px]">
          <p className="text-[9px] font-semibold tracking-[.24em] text-[#C5A66A]">
            PRESTIGE CROWN / AUCTION INFORMATION
          </p>
          <h1 className="mt-5 max-w-3xl text-[clamp(2.1rem,5.5vw,4.6rem)] font-light leading-[1.02] tracking-[-.05em]">
            Terms and Conditions
            <span className="block text-[#C5A66A]">and Auction Procedures.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-xs leading-6 text-white/60 sm:text-sm sm:leading-7">
            Guidance on participant registration, lot inspections, bidding procedures, result determination, and post-auction administration.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/auctions"
              className="inline-flex min-h-11 items-center justify-center border border-[#C5A66A]/70 px-5 py-3 text-[9px] font-semibold tracking-[.15em] text-[#D8C49A] transition hover:bg-[#C5A66A] hover:text-[#202527]"
            >
              BACK TO AUCTIONS
            </Link>
            <Link
              href="/account/concierge"
              className="inline-flex min-h-11 items-center justify-center border border-white/20 px-5 py-3 text-[9px] font-semibold tracking-[.15em] text-white/75 transition hover:border-white/50 hover:text-white"
            >
              CONTACT CONCIERGE
            </Link>
          </div>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16">
        <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-14">
          <aside className="h-fit border-y border-[#d8d5cc] py-5 lg:sticky lg:top-28 lg:border-y-0 lg:border-r lg:pr-7">
            <p className="text-[9px] font-semibold tracking-[.2em] text-[#8B7652]">
              TERMS OVERVIEW
            </p>
            <ol className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 lg:grid-cols-1">
              {sections.map((section) => (
                <li key={section.number}>
                  <a
                    href={`#auction-term-${section.number}`}
                    className="flex min-h-9 items-center gap-2 text-[10px] leading-4 text-[#777873] transition hover:text-[#8B7652]"
                  >
                    <span className="text-[9px] text-[#C5A66A]">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <div className="min-w-0">
            <div className="mb-7 border-l-2 border-[#C5A66A] bg-[#ebe7dc] px-4 py-4 sm:px-5">
              <p className="text-[9px] font-semibold tracking-[.18em] text-[#8B7652]">
                AUCTION INFORMATION
              </p>
              <p className="mt-2 text-xs leading-6 text-[#686861]">
                Lot-specific conditions, including administrative requirements, participation deposit arrangements, schedules, and follow-up procedures, are subject to the organizer's official written notices. Activity recorded on this website does not, by itself, constitute proof of payment, a fund return, or a sale and purchase agreement.
              </p>
            </div>

            <div className="divide-y divide-[#d8d5cc] border-y border-[#d8d5cc]">
              {sections.map((section) => (
                <article
                  id={`auction-term-${section.number}`}
                  key={section.number}
                  className="scroll-mt-28 py-6 sm:py-8"
                >
                  <div className="grid gap-3 sm:grid-cols-[52px_minmax(0,1fr)] sm:gap-5">
                    <p className="text-[10px] font-semibold tracking-[.16em] text-[#C5A66A]">
                      {section.number}
                    </p>
                    <div>
                      <h2 className="text-xl font-light tracking-[-.035em] sm:text-2xl">
                        {section.title}
                      </h2>
                      <div className="mt-3 space-y-3">
                        {section.body.map((paragraph) => (
                          <p
                            key={paragraph}
                            className="max-w-3xl text-xs leading-6 text-[#6f706b] sm:text-[13px] sm:leading-7"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-6 text-[10px] leading-5 text-[#92918a]">
              PRESTIGE CROWN · General Vehicle Auction Terms
            </p>
          </div>
        </div>
      </section>
           <SiteFooter />
    </main>
  );
}
