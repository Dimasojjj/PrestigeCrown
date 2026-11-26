
import { Suspense } from "react";
import { connection } from "next/server";
import GuestConciergeClient from "./GuestConciergeClient";

type PageProps = {
  params: Promise<{ token: string }>;
};

async function GuestConciergeContent({ params }: PageProps) {
  await connection();

  const { token } = await params;

  return <GuestConciergeClient token={token} />;
}

export default function GuestConciergePage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#080808] flex items-center justify-center text-[#c8a96b]">
          Loading PRESTIGE CROWN Concierge...
        </main>
      }
    >
      <GuestConciergeContent params={params} />
    </Suspense>
  );
}
