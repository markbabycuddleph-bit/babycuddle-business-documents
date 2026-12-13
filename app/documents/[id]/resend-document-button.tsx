
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";

export default function ResendDocumentButton({
  documentId,
  documentNo,
  documentTitle,
  recipientEmail,
}: {
  documentId: string;
  documentNo: string;
  documentTitle: string;
  recipientEmail: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleResend() {
    const confirmed = window.confirm(
      `Resend signed ${documentTitle} ${documentNo}?\n\nThe signed PDF will be emailed only to:\n${recipientEmail || "(No email address saved)"}`
    );

    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `/api/documents/${documentId}/resend`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to resend document.");
      }

      setMessage(data.message || "Document successfully resent.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleResend}
        disabled={loading}
        className="flex items-center gap-2 rounded-lg bg-[#71877a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5d7164] disabled:opacity-50"
      >
        <Mail size={17} />
        {loading ? "Resending..." : "Resend Document"}
      </button>

      {message && (
        <p className="mt-2 text-sm text-green-700">{message}</p>
      )}

      {error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
