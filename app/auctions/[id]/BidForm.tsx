"use client";

type BidFormProps = {
  auctionId: string;
  minimumBid: number;
  isLive: boolean;
};

export default function BidForm({
  isLive,
}: BidFormProps) {
  return (
    <div className="mt-7 border border-[#c5a46d]/30 bg-[#f8f6f0] p-5">
      <p className="text-[9px] font-semibold tracking-[0.2em] text-[#806a3d]">
        SIMULATION MODE
      </p>
      <h3 className="mt-3 text-sm font-medium text-[#20201e]">
        Live bidding is currently unavailable
      </h3>
      <p className="mt-2 text-xs leading-6 text-[#777873]">
        Ruang lelang ini hanya menampilkan informasi dan data demonstrasi.
        Pengiriman penawaran, Quick Bid, deposit, dan pembayaran tidak
        tersedia serta tidak menimbulkan komitmen finansial.
      </p>
      <p className="mt-3 text-[9px] tracking-[0.12em] text-[#9b8252]">
        {isLive ? "AUCTION DISPLAY: LIVE STATUS" : "AUCTION DISPLAY ONLY"}
      </p>
    </div>
  );
}
