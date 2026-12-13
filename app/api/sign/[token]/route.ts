
import { createElement } from "react";
import { readFile } from "fs/promises";
import path from "path";
import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { prisma } from "@/lib/prisma";
import DocumentPdf from "@/lib/document-pdf";
import { sendSignedDocumentEmail } from "@/lib/email/mailer";

export const runtime = "nodejs";

const CONSENT_TEXT =
  "I have reviewed this document and agree to use my electronic signature to sign and acknowledge this document. I understand that submitting my signature indicates my agreement to its contents.";

const LOCAL_OWNER_EMAIL = "mark.babycuddleph@gmail.com";

export async function POST(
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

    const MAX_REQUEST_SIZE = 750_000;

    const contentLength = Number(request.headers.get("content-length"));

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_REQUEST_SIZE
    ) {
      return NextResponse.json(
        { error: "The signature request is too large. Please sign again." },
        { status: 413 }
      );
    }

    const requestBody = await request.text();

    if (Buffer.byteLength(requestBody, "utf8") > MAX_REQUEST_SIZE) {
      return NextResponse.json(
        { error: "The signature request is too large. Please sign again." },
        { status: 413 }
      );
    }

    let body: {
      signerName?: unknown;
      signatureData?: unknown;
      consent?: unknown;
    };

    try {
      body = JSON.parse(requestBody);
    } catch {
      return NextResponse.json(
        { error: "Invalid signing request." },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid signing request." },
        { status: 400 }
      );
    }

    const signerName =
      typeof body.signerName === "string"
        ? body.signerName.trim()
        : "";

    const signatureData =
      typeof body.signatureData === "string"
        ? body.signatureData
        : "";

    if (!signerName || signerName.length > 150) {
      return NextResponse.json(
        { error: "Please provide a valid full name." },
        { status: 400 }
      );
    }

    if (body.consent !== true) {
      return NextResponse.json(
        { error: "Electronic-signature consent is required." },
        { status: 400 }
      );
    }

    const pngPattern =
      /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/;

    const imageMatch = signatureData.match(pngPattern);

    if (!imageMatch || signatureData.length > 700_000) {
      return NextResponse.json(
        { error: "Invalid signature image. Please sign again." },
        { status: 400 }
      );
    }

    const imageBuffer = Buffer.from(imageMatch[1], "base64");

    if (
      imageBuffer.length === 0 ||
      imageBuffer.length > 500_000 ||
      imageBuffer.toString("hex", 0, 8) !== "89504e470d0a1a0a"
    ) {
      return NextResponse.json(
        { error: "Invalid signature image. Please sign again." },
        { status: 400 }
      );
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const requestHeaders = await headers();

    const forwardedFor = requestHeaders.get("x-forwarded-for");
    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ||
      requestHeaders.get("x-real-ip") ||
      null;

    const userAgent = requestHeaders.get("user-agent") || null;

    // Save the signature and update the document first.
    const documentId = await prisma.$transaction(async (tx) => {
      const signingLink = await tx.signingToken.findUnique({
        where: { tokenHash },
        include: {
          document: {
            include: {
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
        throw new Error("SIGNING_LINK_INVALID");
      }

      const consumed = await tx.signingToken.updateMany({
        where: {
          id: signingLink.id,
          tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (consumed.count !== 1) {
        throw new Error("SIGNING_LINK_INVALID");
      }

      await tx.signature.create({
        data: {
          documentId: signingLink.documentId,
          signerName,
          signatureData,
          consentText: CONSENT_TEXT,
          ipAddress,
          userAgent,
        },
      });

      const updated = await tx.document.updateMany({
        where: {
          id: signingLink.documentId,
          status: "PENDING_SIGNATURE",
        },
        data: {
          status: "SIGNED",
          signedAt: new Date(),
        },
      });

      if (updated.count !== 1) {
        throw new Error("SIGNING_LINK_INVALID");
      }

      await tx.activityLog.create({
        data: {
          documentId: signingLink.documentId,
          action: "DOCUMENT_SIGNED",
          details: `Document signed electronically by ${signerName}.`,
        },
      });

      return signingLink.documentId;
    });

    // The signature is safely saved. Email problems must not undo it.
    try {
      const documentData = await prisma.document.findUnique({
        where: { id: documentId },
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

      if (!documentData || !documentData.signature) {
        throw new Error("Signed document could not be loaded.");
      }

      const owner = await prisma.user.findUnique({
        where: {
          id: documentData.createdById,
        },
        select: {
          name: true,
          email: true,
        },
      });

      const logoPath = path.join(
        process.cwd(),
        "public",
        "babycuddle-logo.png"
      );

      const logoBuffer = await readFile(logoPath);
      const logo = `data:image/png;base64,${logoBuffer.toString("base64")}`;

      const pdfElement = createElement(DocumentPdf, {
        documentData,
        logo,
        preparedByName: owner?.name ?? null,
      }) as Parameters<typeof renderToBuffer>[0];

      const pdfBuffer = await renderToBuffer(pdfElement);

      const documentTitle = documentData.documentNo.startsWith("CV-")
        ? "Cash Voucher"
        : "Acknowledgment Receipt";

      // Local testing uses the local owner email.
      // Production must have OWNER_EMAIL configured.
      const ownerEmail =
        process.env.OWNER_EMAIL?.trim() ||
        (process.env.NODE_ENV === "production"
          ? ""
          : LOCAL_OWNER_EMAIL);

      if (!ownerEmail) {
        throw new Error(
          "OWNER_EMAIL is not configured for production."
        );
      }

      // The saved Contact email is the Payee's email for CV
      // and the Payor's email for AR.
      // The owner receives a separate email.
      const emailRecipients = [
        {
          email: documentData.contact?.email?.trim() || "",
          name: documentData.contact?.name || "Recipient",
        },
        {
          email: ownerEmail,
          name: owner?.name || "BabyCuddlePH Owner",
        },
      ];

      const isValidEmail = (email: string) =>
        email.length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      const invalidRecipients = emailRecipients.filter(
        (recipient) => !isValidEmail(recipient.email)
      );

      const validRecipients = emailRecipients.filter(
        (recipient) => isValidEmail(recipient.email)
      );

      for (let index = 0; index < invalidRecipients.length; index++) {
        await prisma.activityLog.create({
          data: {
            documentId,
            action: "SIGNED_PDF_EMAIL_FAILED",
            details:
              "Signed PDF email skipped because the recipient email is missing or invalid.",
          },
        });
      }

      // Avoid sending duplicate emails if both addresses are the same.
      const uniqueRecipients = Array.from(
        new Map(
          validRecipients.map((recipient) => [
            recipient.email.toLowerCase(),
            recipient,
          ])
        ).values()
      );

      const emailResults = await Promise.allSettled(
        uniqueRecipients.map(async (recipient) => {
          await sendSignedDocumentEmail({
            recipientEmail: recipient.email,
            recipientName: recipient.name,
            documentNo: documentData.documentNo,
            documentTitle,
            pdfBuffer,
          });
        })
      );

      for (let index = 0; index < emailResults.length; index++) {
        const result = emailResults[index];
        const recipient = uniqueRecipients[index];

        await prisma.activityLog.create({
          data: {
            documentId,
            action:
              result.status === "fulfilled"
                ? "SIGNED_PDF_EMAIL_SENT"
                : "SIGNED_PDF_EMAIL_FAILED",
            details:
              result.status === "fulfilled"
                ? `Signed PDF emailed to ${recipient.email}.`
                : `Signed PDF email failed for ${recipient.email}: ${
                    result.reason instanceof Error
                      ? result.reason.message
                      : "Unknown email error."
                  }`,
          },
        });
      }
    } catch (emailError) {
      console.error(
        "Signed document email processing failed:",
        emailError
      );
    }

    return NextResponse.json({
      message: "Document signed successfully.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "SIGNING_LINK_INVALID"
    ) {
      return NextResponse.json(
        {
          error:
            "This signing link is invalid, expired, already used, or the document is no longer awaiting signature.",
        },
        { status: 410 }
      );
    }

    console.error("Signature submission failed:", error);

    return NextResponse.json(
      { error: "Unable to save your signature. Please try again." },
      { status: 500 }
    );
  }
}
