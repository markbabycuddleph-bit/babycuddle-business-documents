import { FileDown, Pencil, Copy, ContactRound } from "lucide-react";
import Link from "next/link";
import DeleteDraftButton from "./delete-draft-button";
import VoidDocumentButton from "./void-document-button";
import SubmitDocumentButton from "./submit-document-button";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import ResendDocumentButton from "./resend-document-button";

function formatCurrency(amount: { toString(): string }) {
  return `₱${Number(amount.toString()).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-PH", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-PH", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default async function DocumentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireActiveUser();
  const { id } = await params;

  const document = await prisma.document.findFirst({
    where: {
      id,
      createdById: user.id,
    },
    include: {
      contact: true,
      lineItems: {
        orderBy: {
          sortOrder: "asc",
        },
      },
      activityLogs: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          user: {
            select: {
              name: true,
            },
          },
        },
      },
      signature: true,
    },
  });

  if (!document) {
    notFound();
  }

  const documentType =
    document.documentType === "CASH_VOUCHER"
      ? "Cash Voucher"
      : "Acknowledgment Receipt";

  return (
    <main className="min-h-screen bg-[#F7F4F0] px-6 py-10">
      <div className="mx-auto max-w-5xl">

        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/documents"
              className="text-sm text-[#71877a] hover:underline"
            >
              ← Back to Documents
            </Link>

            <h1 className="mt-3 text-3xl font-semibold text-[#2C3E50]">
              {document.documentNo}
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              {documentType}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/api/documents/${document.id}/pdf`}
              target="_blank"
              aria-label="View / Download PDF"
              title="View / Download PDF"
              className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2C3E50] text-white hover:bg-[#40566d]"
            >
              <FileDown size={19} />
            </Link>

            {document.status === "DRAFT" && (
              <Link
                href={`/documents/${document.id}/edit`}
                aria-label="Edit Draft"
                title="Edit Draft"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C5D1C7] text-[#2C3E50] hover:bg-[#F7F4F0]"
              >
                <Pencil size={19} />
              </Link>
            )}

            <Link
              href={`/documents/${document.id}/duplicate`}
              aria-label="Duplicate Document"
              title="Duplicate Document"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#C5D1C7] text-[#2C3E50] hover:bg-[#F7F4F0]"
            >
              <Copy size={19} />
            </Link>

            {(document.status === "DRAFT" ||
              document.status === "PENDING_SIGNATURE") && (
              <SubmitDocumentButton
                documentId={document.id}
                documentNo={document.documentNo}
              />
            )}

            {/* 5. Resend Signed Document */}
            {document.status === "SIGNED" && (
              <ResendDocumentButton
                documentId={document.id}
                documentNo={document.documentNo}
                documentTitle={documentType}
                recipientEmail={document.contact.email || ""}
              />
            )}

            {document.status === "DRAFT" && (
              <DeleteDraftButton
                documentId={document.id}
                documentNo={document.documentNo}
              />
            )}
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E8D7D1] bg-white p-5">
            <p className="text-sm text-gray-500">Document Number</p>
            <p className="mt-2 font-semibold text-[#2C3E50]">
              {document.documentNo}
            </p>
          </div>

          <div className="rounded-xl border border-[#E8D7D1] bg-white p-5">
            <p className="text-sm text-gray-500">Issue Date</p>
            <p className="mt-2 font-semibold text-[#2C3E50]">
              {formatDate(document.issueDate)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E8D7D1] bg-white p-5">
            <p className="text-sm text-gray-500">Status</p>
            <p className="mt-2 font-semibold text-[#2C3E50]">
              {document.status.replaceAll("_", " ")}
            </p>
          </div>
        </div>

        {(document.status === "SIGNED" ||
          document.status === "PENDING_SIGNATURE") && (
          <div className="mb-6">
            <VoidDocumentButton
              documentId={document.id}
              documentNo={document.documentNo}
            />
          </div>
        )}

        <section className="mb-6 rounded-xl border border-[#E8D7D1] bg-white p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#2C3E50]">
              Document Information
            </h2>

            <Link
              href={`/documents/${document.id}/contact`}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C5D1C7] px-4 py-2 text-sm font-medium text-[#2C3E50] hover:bg-[#F7F4F0]"
            >
              <ContactRound size={16} />
              Edit Contact Details
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-gray-500">
                {document.documentType === "CASH_VOUCHER"
                  ? "Payee / Paid To"
                  : "Received From"}
              </p>
              <p className="mt-1 font-medium text-[#2C3E50]">
                {document.contact.name}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Phone</p>
              <p className="mt-1 text-sm text-gray-700">
                {document.contact.phone || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Email</p>
              <p className="mt-1 text-sm text-gray-700">
                {document.contact.email || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-500">Address</p>
              <p className="mt-1 text-sm text-gray-700">
                {document.contact.address || "—"}
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-[#eee7e2] pt-5">
            <p className="text-xs text-gray-500">Description / Purpose</p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
              {document.description}
            </p>
          </div>
        </section>

        <section className="mb-6 overflow-hidden rounded-xl border border-[#E8D7D1] bg-white">
          <div className="border-b border-[#E8D7D1] px-6 py-4">
            <h2 className="font-semibold text-[#2C3E50]">
              Itemized Particulars
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F7F4F0] text-gray-600">
                <tr>
                  <th className="px-6 py-4 font-medium">Particular</th>
                  <th className="px-6 py-4 text-right font-medium">Count</th>
                  <th className="px-6 py-4 text-right font-medium">Unit Cost</th>
                  <th className="px-6 py-4 text-right font-medium">Subtotal</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#eee7e2]">
                {document.lineItems.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-4 text-gray-700">
                      {item.particular}
                    </td>
                    <td className="px-6 py-4 text-right text-gray-700">
                      {Number(item.count).toLocaleString("en-PH")}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right text-gray-700">
                      {formatCurrency(item.unitCost)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right font-medium text-[#2C3E50]">
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>

              <tfoot className="border-t-2 border-[#E8D7D1] bg-[#FCFAF8]">
                <tr>
                  <td
                    colSpan={3}
                    className="px-6 py-5 text-right font-semibold text-[#2C3E50]"
                  >
                    TOTAL
                  </td>
                  <td className="whitespace-nowrap px-6 py-5 text-right text-lg font-bold text-[#2C3E50]">
                    {formatCurrency(document.amount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {document.signature && (
          <section className="mb-6 rounded-xl border border-[#E8D7D1] bg-white p-6">
            <h2 className="mb-4 font-semibold text-[#2C3E50]">
              Signature Information
            </h2>

            <p className="text-sm text-gray-700">
              Signer: {document.signature.signerName}
            </p>
            <p className="mt-2 text-sm text-gray-700">
              Signed: {formatDateTime(document.signature.signedAt)}
            </p>
          </section>
        )}

        <section className="rounded-xl border border-[#E8D7D1] bg-white p-6">
          <h2 className="mb-5 font-semibold text-[#2C3E50]">
            Document Activity History
          </h2>

          {document.activityLogs.length === 0 ? (
            <p className="text-sm text-gray-500">
              No activity recorded.
            </p>
          ) : (
            <div className="space-y-5">
              {document.activityLogs.map((activity) => (
                <div
                  key={activity.id}
                  className="border-l-2 border-[#C5D1C7] pl-4"
                >
                  <p className="font-medium text-[#2C3E50]">
                    {activity.action.replaceAll("_", " ")}
                  </p>

                  {activity.details && (
                    <p className="mt-1 text-sm text-gray-600">
                      {activity.details}
                    </p>
                  )}

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDateTime(activity.createdAt)}
                    {activity.user?.name
                      ? ` · ${activity.user.name}`
                      : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
