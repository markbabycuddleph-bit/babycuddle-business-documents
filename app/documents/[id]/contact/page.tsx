
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import ContactDetailsForm from "./contact-details-form";

export default async function EditContactPage({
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
    },
  });

  if (!document) {
    notFound();
  }

  if (document.status === "VOIDED") {
    redirect(`/documents/${id}`);
  }

  return (
    <main className="min-h-screen bg-[#F7F4F0] px-6 py-10">
      <div className="mx-auto max-w-2xl">
        <Link
          href={`/documents/${id}`}
          className="text-sm text-[#71877a] hover:underline"
        >
          ← Back to Document
        </Link>

        <div className="mt-5 rounded-xl border border-[#E8D7D1] bg-white p-6">
          <h1 className="text-2xl font-semibold text-[#2C3E50]">
            Edit Contact Details
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {document.documentNo} ·{" "}
            {document.documentType === "CASH_VOUCHER"
              ? "Cash Voucher"
              : "Acknowledgment Receipt"}
          </p>

          <div className="mt-6">
            <ContactDetailsForm
              documentId={document.id}
              contactName={document.contact.name}
              initialEmail={document.contact.email || ""}
              initialPhone={document.contact.phone || ""}
              initialAddress={document.contact.address || ""}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
