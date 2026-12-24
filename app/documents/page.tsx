import Image from "next/image";
import Link from "next/link";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import DocumentsTable from "./documents-table";

export default async function DocumentsPage() {
  const user = await requireActiveUser();

  const documents = await prisma.document.findMany({
    where: {
      createdById: user.id,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      documentNo: true,
      documentType: true,
      documentYear: true,
      status: true,
      issueDate: true,
      amount: true,
      contact: {
        select: {
          name: true,
        },
      },
    },
  });

  const tableDocuments = documents.map((doc) => ({
    id: doc.id,
    documentNo: doc.documentNo,
    documentType: doc.documentType,
    contactName: doc.contact.name,
    issueDate: doc.issueDate.toLocaleDateString("en-PH", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    year: doc.documentYear,
    amount: `₱${Number(doc.amount).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`,
    status: doc.status,
  }));

  return (
    <main className="min-h-screen bg-[#F7F4F0] p-5 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Image
              src="/babycuddle-logo.png"
              alt="BabyCuddlePH"
              width={180}
              height={65}
              priority
              className="h-[19.2px] w-auto object-contain object-left"
            />
            <h1 className="mt-2 font-display text-3xl font-semibold text-[#2C3E50]">
              Documents
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Search and manage your business documents.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-lg border border-[#E8E2DC] bg-white px-4 py-2 text-sm font-medium text-[#2C3E50] hover:bg-[#FCFBF9]"
          >
            ← Back to Dashboard
          </Link>
        </header>

        <DocumentsTable documents={tableDocuments} />
      </div>
    </main>
  );
}
