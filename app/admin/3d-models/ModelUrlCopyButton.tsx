"use client";

import { useState } from "react";

export default function ModelUrlCopyButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setFailed(true);
      setCopied(false);
    }
  };

  return (
    <div className="mt-3 flex gap-2">
      <input
        readOnly
        aria-label="GLB model URL"
        value={url}
        onFocus={(event) => event.currentTarget.select()}
        className="min-w-0 flex-1 border border-[#D9D5CA] bg-[#F3F0E8] px-3 py-2 text-[8px] text-[#626B70]"
      />
      <button
        type="button"
        onClick={copyUrl}
        className="shrink-0 border border-[#C5A66A] bg-[#F8F4EA] px-3 py-2 text-[8px] font-semibold tracking-[.12em] text-[#8B6828] transition hover:bg-[#202527] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A66A]"
      >
        {copied ? "COPIED" : failed ? "SELECT URL" : "COPY URL"}
      </button>
      {failed && (
        <span role="status" className="sr-only">
          Copy failed. Select the URL field and copy it manually.
        </span>
      )}
    </div>
  );
}
