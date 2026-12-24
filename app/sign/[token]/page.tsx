import Image from "next/image";
import { notFound } from "next/navigation";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import SigningForm from "./signing-form";

export const dynamic = "force-dynamic";

export default async function SigningPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    notFound();
  }

  const tokenHash = createHash("sha256")
    .update(token)
    .digest("hex");

  const signingLink = await prisma.signingToken.findUnique({
    where: { tokenHash },
    include: {
      document: {
        include: {
          contact: true,
          lineItems: { orderBy: { sortOrder: "asc" } },
          signature: true,
        },
      },
    },
  });

  if (
    !signingLink ||
    signingLink.usedAt ||
    signingLink.expiresAt <= new Date() ||
    signingLink.document.status !== "PENDING_SIGNATURE" ||
    signingLink.document.signature
  ) {
    notFound();
  }

  const document = signingLink.document;

  return (
    <main className="min-h-screen bg-[#F7F4F0] px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="text-center">
          <Image
            src="/babycuddle-logo.png"
            alt="BabyCuddlePH"
            width={200}
            height={75}
            priority
            className="mx-auto h-[22.4px] w-auto object-contain"
          />
          <p className="mt-1 text-sm text-gray-600">
            Electronic Document Signing
          </p>
        </header>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-[#2C3E50]">
            {document.documentType === "CASH_VOUCHER"
              ? "Cash Voucher"
              : "Acknowledgment Receipt"}
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Document No: {document.documentNo}
          </p>

          <div className="mt-6 space-y-3 text-sm">
            <div>
              <p className="text-gray-500">
                {document.documentType === "CASH_VOUCHER"
                  ? "Payee / Paid To"
                  : "Received From"}
              </p>
              <p className="font-semibold text-[#2C3E50]">
                {document.contact.name}
              </p>
            </div>

            <div>
              <p className="text-gray-500">Date</p>
              <p className="font-semibold">
                {document.issueDate.toLocaleDateString("en-PH")}
              </p>
            </div>

            <div>
              <p className="text-gray-500">Description / Purpose</p>
              <p className="whitespace-pre-wrap">
                {document.description}
              </p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="py-2">Particular</th>
                  <th className="py-2 text-right">Count</th>
                  <th className="py-2 text-right">Unit Cost</th>
                  <th className="py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {document.lineItems.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="py-2">{item.particular}</td>
                    <td className="py-2 text-right">
                      {Number(item.count).toLocaleString("en-PH")}
                    </td>
                    <td className="py-2 text-right">
                      ₱{Number(item.unitCost).toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-2 text-right">
                      ₱{Number(item.subtotal).toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 border-t pt-4 text-right">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-2xl font-bold text-[#2C3E50]">
              ₱{Number(document.amount).toLocaleString("en-PH", {
                minimumFractionDigits: 2,
              })}
            </p>
          </div>
        </section>

        <SigningForm
          token={token}
          documentNo={document.documentNo}
          recipientName={document.contact.name}
          documentType={document.documentType}
        />

        <p className="text-center text-xs text-gray-500">
          This is a private signing link. Do not share it with anyone else.
        </p>
      </div>
    </main>
  );
}
