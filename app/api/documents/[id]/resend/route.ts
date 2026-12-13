
import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";

import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/auth-guard";
import DocumentPdf from "@/lib/document-pdf";
import { sendSignedDocumentEmail } from "@/lib/email/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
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
        signature: true,
      },
    });

    if (!document) {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (
      !["CASH_VOUCHER", "ACKNOWLEDGMENT_RECEIPT"].includes(
        document.documentType
      ) ||
      document.status !== "SIGNED" ||
      !document.signature
    ) {
      return NextResponse.json(
        { error: "Only signed documents can be resent." },
        { status: 400 }
      );
    }

    const recipientEmail = document.contact.email?.trim();

    if (
      !recipientEmail ||
      recipientEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)
    ) {
      return NextResponse.json(
        {
          error:
            "The recipient does not have a valid email address. Please update the contact details first.",
        },
        { status: 400 }
      );
    }

    const documentTitle =
      document.documentType === "CASH_VOUCHER"
        ? "Cash Voucher"
        : "Acknowledgment Receipt";

    const logoPath = path.join(
      process.cwd(),
      "public",
      "babycuddle-logo.png"
    );

    const logoBuffer = await readFile(logoPath);
    const logo = `data:image/png;base64,${logoBuffer.toString("base64")}`;

    const pdfElement = createElement(DocumentPdf, {
      documentData: document,
      logo,
      preparedByName: user.name,
    }) as Parameters<typeof renderToBuffer>[0];

    const pdfBuffer = await renderToBuffer(pdfElement);

    await sendSignedDocumentEmail({
      recipientEmail,
      recipientName: document.contact.name || "Recipient",
      documentNo: document.documentNo,
      documentTitle,
      pdfBuffer,
    });

    await prisma.activityLog.create({
      data: {
        documentId: document.id,
        action: "SIGNED_PDF_RESENT",
        details: `Signed ${documentTitle} resent to ${recipientEmail}.`,
        userId: user.id,
      },
    });

    return NextResponse.json({
      message: `Signed ${documentTitle} successfully sent to ${recipientEmail}.`,
    });
  } catch (error) {
    console.error("Resend signed document error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to resend the signed document.",
      },
      { status: 500 }
    );
  }
}
