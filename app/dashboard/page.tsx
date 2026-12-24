import LogoutButton from "@/components/logout-button";
import Image from "next/image";
import Link from "next/link";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const user = await requireActiveUser();

  const [
    cashVouchers,
    acknowledgmentReceipts,
    pendingSignatures,
    completedDocuments,
    recentDocuments,
  ] = await Promise.all([
    prisma.document.count({
      where: { documentType: "CASH_VOUCHER" },
    }),
    prisma.document.count({
      where: { documentType: "ACKNOWLEDGMENT_RECEIPT" },
    }),
    prisma.document.count({
      where: { status: "PENDING_SIGNATURE" },
    }),
    prisma.document.count({
      where: { status: "SIGNED" },
    }),
    prisma.document.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        documentNo: true,
        documentType: true,
        status: true,
        description: true,
        amount: true,
        createdAt: true,
        contact: {
          select: { name: true },
        },
      },
    }),
  ]);

  const stats = [
    {
      label: "Cash Vouchers",
      value: cashVouchers,
      color: "bg-[#F7F4F0]",
    },
    {
      label: "Acknowledgment Receipts",
      value: acknowledgmentReceipts,
      color: "bg-[#E8D7D1]",
    },
    {
      label: "Pending Signatures",
      value: pendingSignatures,
      color: "bg-[#C5D1C7]",
    },
    {
      label: "Completed Documents",
      value: completedDocuments,
      color: "bg-white",
    },
  ];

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
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Business Documents Management
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-full border border-[#E8E2DC] bg-white px-4 py-2 text-sm text-[#2C3E50]">
              {user.name} · {user.role}
            </div>
            <LogoutButton />
          </div>
        </header>

        <section className="mb-8 rounded-xl border border-[#E8E2DC] bg-white p-6 shadow-sm">
          <h2 className="font-display text-2xl font-semibold text-[#2C3E50]">
            Welcome back, {user.name}!
          </h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Here&apos;s an overview of your business documents.
          </p>
        </section>

        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-[#2C3E50]">
            Document Overview
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className={`${stat.color} rounded-xl border border-[#E8E2DC] p-5 shadow-sm`}
              >
                <p className="text-sm text-[#64748B]">{stat.label}</p>
                <p className="mt-3 text-3xl font-semibold text-[#2C3E50]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-[#2C3E50]">
            Quick Actions
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Link
              href="/documents/new?type=CASH_VOUCHER"
              className="rounded-xl border border-[#E8E2DC] bg-white p-5 shadow-sm transition hover:border-[#C5D1C7] hover:shadow-md"
            >
              <span className="text-2xl">＋</span>
              <h3 className="mt-3 font-semibold text-[#2C3E50]">
                Create Cash Voucher
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Record a business payment.
              </p>
            </Link>

            <Link
              href="/documents/new?type=ACKNOWLEDGMENT_RECEIPT"
              className="rounded-xl border border-[#E8E2DC] bg-white p-5 shadow-sm transition hover:border-[#C5D1C7] hover:shadow-md"
            >
              <span className="text-2xl">＋</span>
              <h3 className="mt-3 font-semibold text-[#2C3E50]">
                Create Acknowledgment Receipt
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Record money received.
              </p>
            </Link>

            <Link
              href="/documents"
              className="rounded-xl border border-[#E8E2DC] bg-white p-5 shadow-sm transition hover:border-[#C5D1C7] hover:shadow-md"
            >
              <span className="text-2xl">▤</span>
              <h3 className="mt-3 font-semibold text-[#2C3E50]">
                View All Documents
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Search and manage documents.
              </p>
            </Link>
          </div>
        </section>

        <section className="rounded-xl border border-[#E8E2DC] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#2C3E50]">
              Recent Documents
            </h2>
            <Link
              href="/documents"
              className="text-sm font-medium text-[#64748B] hover:text-[#2C3E50]"
            >
              View all →
            </Link>
          </div>

          {recentDocuments.length === 0 ? (
            <div className="rounded-lg bg-[#FCFBF9] p-8 text-center">
              <p className="font-medium text-[#2C3E50]">
                No documents yet
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                Your recently created documents will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8E2DC] text-[#64748B]">
                    <th className="py-3 pr-4">Document No.</th>
                    <th className="py-3 pr-4">Type</th>
                    <th className="py-3 pr-4">Contact</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentDocuments.map((doc) => (
                    <tr key={doc.id} className="border-b border-[#F0ECE7]">
                      <td className="py-3 pr-4 text-[#64748B]">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="font-medium text-[#2C3E50] underline hover:text-[#71877a]"
                        >
                          {doc.documentNo}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-[#64748B]">
                        {doc.documentType === "CASH_VOUCHER" ? "Cash Voucher" : "Acknowledgment Receipt"}
                      </td>
                      <td className="py-3 pr-4 text-[#64748B]">
                        {doc.contact.name}
                      </td>
                      <td className="py-3 pr-4 text-[#2C3E50]">
                        ₱{Number(doc.amount).toLocaleString("en-PH", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-3 text-[#64748B]">
                        {doc.status.replaceAll("_", " ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="mt-8 text-center text-xs text-[#94A3B8]">
          BabyCuddlePH™ Business Documents · {new Date().getFullYear()}
        </footer>

      </div>
    </main>
  );
}
