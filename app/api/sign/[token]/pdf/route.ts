
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { readFile } from "fs/promises";
import path from "path";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";

import { prisma } from "@/lib/prisma";
import DocumentPdf from "@/lib/document-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json(
        { error: "Invalid signing link." },
        { status: 400 }
      );
    }

    const tokenHash = createHash("sha256").update(token).digest("hex");

    const signingLink = await prisma.signingToken.findUnique({
      where: { tokenHash },
      include: {
        document: {
          include: {
            contact: true,
            lineItems: {
              orderBy: { sortOrder: "asc" },
            },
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
      return NextResponse.json(
        { error: "Signed document not found." },
        { status: 404 }
      );
    }

    const logoPath = path.join(
      process.cwd(),
      "public",
      "babycuddle-logo.png"
    );

    const logoBuffer = await readFile(logoPath);
    const logo = `data:image/png;base64,${logoBuffer.toString("base64")}`;

    const creator = await prisma.user.findUnique({
      where: {
        id: signingLink.document.createdById,
      },
      select: {
        name: true,
      },
    });

    const pdfElement = createElement(DocumentPdf, {
      documentData: signingLink.document,
      logo,
      preparedByName: creator?.name ?? null,
    }) as Parameters<typeof renderToBuffer>[0];

    const pdfBuffer = await renderToBuffer(pdfElement);

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${signingLink.document.documentNo}-SIGNED.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Signed PDF download error:", error);

    return NextResponse.json(
      { error: "Unable to download signed PDF." },
      { status: 500 }
    );
  }
}

