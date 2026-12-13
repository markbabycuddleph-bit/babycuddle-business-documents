import DownloadLinkActions from "./download-link-actions";
import { createHash } from "node:crypto";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SigningSuccessPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    notFound();
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const signingLink = await prisma.signingToken.findUnique({
    where: { tokenHash },
    include: {
      document: {
        select: {
          status: true,
          signature: true,
        },
      },
    },
  });

  if (
    !signingLink ||
    !signingLink.usedAt ||
    signingLink.document.status !== "SIGNED" ||
    !signingLink.document.signature
  ) {
    notFound();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F4F0] px-4 py-10">
      <div className="w-full max-w-lg rounded-xl bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#C5D1C7] text-3xl text-[#2C3E50]">
          ✓
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#2C3E50]">
          Document Signed Successfully!
        </h1>

        <p className="mt-3 text-sm leading-6 text-gray-600">
          Thank you. Your electronic signature has been recorded.
          The document owner can now access the signed document.
        </p>

        <a
          href={`/api/sign/${token}/pdf`}
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#71877a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5d7164]"
        >
          Download Signed PDF
        </a>
        <DownloadLinkActions token={token} />

        <p className="mt-6 text-sm font-semibold text-[#71877a]">
          BabyCuddlePH
        </p>

        <p className="mt-1 text-xs text-gray-500">
          Thank you for your cooperation.
        </p>
      </div>
    </main>
  );
}
