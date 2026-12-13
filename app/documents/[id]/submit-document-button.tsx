
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SubmitDocumentButton({
  documentId,
  documentNo,
}: {
  documentId: string;
  documentNo: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [signingUrl, setSigningUrl] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailSent, setEmailSent] = useState(false);

  async function handleSubmit() {
    const confirmed = window.confirm(
      `Submit ${documentNo} for signature?\n\nThe document will no longer be editable. A signing invitation will also be sent to the recipient's email address.`
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setSigningUrl("");
    setEmailMessage("");
    setEmailSent(false);

    try {
      const response = await fetch(
        `/api/documents/${documentId}/submit`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit document.");
      }

      if (!data.signingUrl) {
        throw new Error("Document submitted, but no signing link was returned.");
      }

      setSigningUrl(data.signingUrl);
      setEmailSent(data.emailSent === true);
      setEmailMessage(
        data.emailSent
          ? data.message
          : data.emailError || "Document submitted, but email delivery failed."
      );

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

  async function copySigningLink() {
    try {
      await navigator.clipboard.writeText(signingUrl);
      window.alert("Signing link copied!");
    } catch {
      setError("Unable to copy the link. Please copy it manually.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleSubmit}
        disabled={loading || !!signingUrl}
        className="rounded-lg bg-[#71877a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5d7164] disabled:opacity-50"
      >
        {loading
          ? "Submitting..."
          : signingUrl
            ? "Submitted for Signature"
            : "Submit for Signature"}
      </button>

      {signingUrl && (
        <div className="basis-full rounded-lg border border-[#C5D1C7] bg-[#F7F4F0] p-4">
          <div className="mb-4">
            <p
              className={`text-sm font-semibold ${
                emailSent ? "text-green-700" : "text-amber-700"
              }`}
            >
              {emailSent
                ? "✓ Signing Invitation Email Sent"
                : "⚠ Email Not Sent"}
            </p>

            <p className="mt-1 text-sm text-[#2C3E50]">
              {emailMessage}
            </p>
          </div>

          <p className="mb-2 text-sm font-semibold text-[#2C3E50]">
            Signing link
          </p>

          <p className="mb-3 break-all text-sm text-[#2C3E50]">
            {signingUrl}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copySigningLink}
              className="rounded-lg bg-[#2C3E50] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              Copy Signing Link
            </button>

            <button
              type="button"
              onClick={() =>
                window.open(signingUrl, "_blank", "noopener,noreferrer")
              }
              className="rounded-lg bg-[#71877a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5d7164]"
            >
              Open Signing Link
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="basis-full text-sm text-red-600">{error}</p>
      )}
    </>
  );
}
