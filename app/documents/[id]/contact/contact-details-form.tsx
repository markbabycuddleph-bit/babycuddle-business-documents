
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ContactDetailsForm({
  documentId,
  contactName,
  initialEmail,
  initialPhone,
  initialAddress,
}: {
  documentId: string;
  contactName: string;
  initialEmail: string;
  initialPhone: string;
  initialAddress: string;
}) {
  const router = useRouter();

  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [address, setAddress] = useState(initialAddress);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/documents/${documentId}/contact`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            phone,
            address,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update contact details.");
      }

      router.push(`/documents/${documentId}`);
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
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium text-gray-600">
          Payee / Received From
        </label>
        <input
          type="text"
          value={contactName}
          readOnly
          className="w-full rounded-lg border border-gray-200 bg-gray-100 px-4 py-3 text-gray-500"
        />
        <p className="mt-1 text-xs text-gray-500">
          This name cannot be changed.
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Email Address
        </label>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter email address"
          className="w-full rounded-lg border border-[#D9D5D0] px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#71877a]"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Phone Number
        </label>
        <input
          type="text"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Enter phone number"
          className="w-full rounded-lg border border-[#D9D5D0] px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#71877a]"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-gray-700">
          Address
        </label>
        <textarea
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="Enter address"
          rows={3}
          className="w-full rounded-lg border border-[#D9D5D0] px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#71877a]"
        />
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#71877a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5d7164] disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save Contact Details"}
        </button>

        <button
          type="button"
          onClick={() => router.push(`/documents/${documentId}`)}
          disabled={loading}
          className="rounded-lg border border-[#C5D1C7] px-5 py-3 text-sm font-medium text-[#2C3E50] hover:bg-[#F7F4F0]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
