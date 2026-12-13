
"use client";

import { useState } from "react";

export default function DownloadLinkActions({
  token,
}: {
  token: string;
}) {
  const [downloadUrl, setDownloadUrl] = useState("");
  const [copied, setCopied] = useState(false);

  function showDownloadLink() {
    setDownloadUrl(
      `${window.location.origin}/api/sign/${token}/pdf`
    );
  }

  async function copyDownloadLink() {
    try {
      await navigator.clipboard.writeText(downloadUrl);
      setCopied(true);
    } catch {
      setCopied(false);
      window.alert("Unable to copy automatically. Please copy the link manually.");
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={showDownloadLink}
        className="inline-flex items-center justify-center rounded-lg border border-[#71877a] px-6 py-3 text-sm font-semibold text-[#71877a] hover:bg-[#F7F4F0]"
      >
        View / Share Download Link
      </button>

      {downloadUrl && (
        <div className="mt-4 rounded-lg border border-[#C5D1C7] bg-[#F7F4F0] p-4 text-left">
          <p className="mb-2 text-sm font-semibold text-[#2C3E50]">
            Signed PDF Download Link
          </p>

          <input
            type="text"
            readOnly
            value={downloadUrl}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-[#2C3E50]"
          />

          <button
            type="button"
            onClick={copyDownloadLink}
            className="mt-3 rounded-lg bg-[#2C3E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            {copied ? "Link Copied!" : "Copy Download Link"}
          </button>
        </div>
      )}
    </div>
  );
}

