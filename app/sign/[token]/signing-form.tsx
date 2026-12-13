
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import SignaturePad from "signature_pad";

export default function SigningForm({
  token,
  documentNo,
  recipientName,
  documentType,
}: {
  token: string;
  documentNo: string;
  recipientName: string;
  documentType: "CASH_VOUCHER" | "ACKNOWLEDGMENT_RECEIPT";
}) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signaturePadRef = useRef<SignaturePad | null>(null);

  const defaultSignerName =
    documentType === "ACKNOWLEDGMENT_RECEIPT"
      ? "Mark Anthony Basco"
      : recipientName;

  const [signerName, setSignerName] = useState(defaultSignerName);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const pad = new SignaturePad(canvas, {
      minWidth: 1,
      maxWidth: 2.5,
      penColor: "#2C3E50",
      backgroundColor: "rgb(255, 255, 255)",
    });

    signaturePadRef.current = pad;

    function resizeCanvas() {
      const currentCanvas = canvasRef.current;
      if (!currentCanvas) return;

      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const width = currentCanvas.clientWidth;
      const height = 180;

      currentCanvas.width = width * ratio;
      currentCanvas.height = height * ratio;

      const context = currentCanvas.getContext("2d");
      context?.setTransform(ratio, 0, 0, ratio, 0, 0);

      pad.clear();
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      pad.off();
      signaturePadRef.current = null;
    };
  }, []);

  function clearSignature() {
    signaturePadRef.current?.clear();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!signerName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!signaturePadRef.current || signaturePadRef.current.isEmpty()) {
      setError("Please draw your signature.");
      return;
    }

    if (!consent) {
      setError("Please agree to the electronic-signature consent.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to sign ${documentNo}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setLoading(true);

    try {
      const signatureData = signaturePadRef.current.toDataURL("image/png");

      const response = await fetch(`/api/sign/${token}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          signerName: signerName.trim(),
          signatureData,
          consent,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit your signature.");
      }

      router.push(`/sign/${token}/success`);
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
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-white p-6 shadow-sm"
    >
      <h2 className="text-xl font-bold text-[#2C3E50]">
        Sign Document
      </h2>

      <p className="mt-1 text-sm text-gray-600">
        Please review the document above before signing.
      </p>

      <div className="mt-6">
        <label
          htmlFor="signerName"
          className="mb-2 block text-sm font-semibold text-[#2C3E50]"
        >
          {documentType === "ACKNOWLEDGMENT_RECEIPT"
            ? "Acknowledged By"
            : "Your Full Name"}
        </label>

        <input
          id="signerName"
          type="text"
          value={signerName}
          onChange={(event) => setSignerName(event.target.value)}
          maxLength={150}
          required
          className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-[#71877a]"
          placeholder="Enter your full name"
        />
      </div>

      <div className="mt-6">
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-semibold text-[#2C3E50]">
            Draw Your Signature
          </label>

          <button
            type="button"
            onClick={clearSignature}
            className="text-sm font-semibold text-[#71877a] hover:underline"
          >
            Clear
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-gray-300">
          <canvas
            ref={canvasRef}
            className="block h-[180px] w-full touch-none"
          />
        </div>

        <p className="mt-2 text-xs text-gray-500">
          Use your finger, stylus, mouse, or trackpad to sign above.
        </p>
      </div>

      <label className="mt-6 flex items-start gap-3 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 h-4 w-4 accent-[#71877a]"
        />

        <span>
          I have reviewed this document and agree to use my electronic
          signature to sign and acknowledge this document. I understand
          that submitting my signature indicates my agreement to its
          contents.
        </span>
      </label>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full rounded-lg bg-[#71877a] px-5 py-3 text-sm font-semibold text-white hover:bg-[#5d7164] disabled:opacity-50"
      >
        {loading ? "Submitting Signature..." : "Sign Document"}
      </button>
    </form>
  );
}
