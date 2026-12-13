"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function VoidDocumentButton({
  documentId,
  documentNo,
}: {
  documentId: string;
  documentNo: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleVoid() {
    setError("");
    setSuccess("");

    if (!reason.trim()) {
      setError("Please enter a reason for voiding this document.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to void ${documentNo}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to void the document.");
      }

      setSuccess(`${documentNo} was voided successfully.`);
      setReason("");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to void the document."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-5">
      <h3 className="font-semibold text-[#2C3E50]">
        Void Document
      </h3>

      <p className="mt-1 text-sm text-gray-600">
        Enter the reason for voiding {documentNo}. This action cannot be undone.
      </p>

      <textarea
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Reason for voiding..."
        rows={3}
        maxLength={1000}
        disabled={loading}
        className="mt-3 w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-[#71877a] focus:outline-none"
      />

      {error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}

      {success && (
        <p className="mt-2 text-sm text-green-700">{success}</p>
      )}

      <button
        type="button"
        onClick={handleVoid}
        disabled={loading || !reason.trim()}
        className="mt-3 rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Voiding..." : "Confirm Void"}
      </button>
    </div>
  );
}
