
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { randomBytes, createHash } from "node:crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendSigningInvitation } from "@/lib/email/mailer";

const ACKNOWLEDGMENT_RECEIPT_SIGNER_EMAIL =
  process.env.OWNER_EMAIL?.trim() ||
  (process.env.NODE_ENV !== "production"
    ? "mark.babycuddleph@gmail.com"
    : "");

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { error: "Please sign in to continue." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, active: true },
    });

    if (!user || !user.active) {
      return NextResponse.json(
        { error: "Your account is inactive." },
        { status: 403 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL;

    if (!appUrl) {
      return NextResponse.json(
        { error: "Application URL is not configured." },
        { status: 500 }
      );
    }

    const baseUrl = new URL(appUrl);

    if (!["http:", "https:"].includes(baseUrl.protocol)) {
      return NextResponse.json(
        { error: "Invalid application URL configuration." },
        { status: 500 }
      );
    }

    const { id } = await params;

    const token = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    const result = await prisma.$transaction(async (tx) => {
      const document = await tx.document.findFirst({
        where: {
          id,
          createdById: user.id,
        },
        include: {
          signature: true,
          contact: true,
        },
      });

      if (!document) {
        throw new Error("DOCUMENT_NOT_FOUND");
      }

      if (
        !["DRAFT", "PENDING_SIGNATURE"].includes(document.status) ||
        document.signature
      ) {
        throw new Error("DOCUMENT_NOT_SUBMITTABLE");
      }

      const isCashVoucher =
        document.documentType === "CASH_VOUCHER";

      // Cash Voucher: Payee signs.
      // Acknowledgment Receipt: BabyCuddlePH owner signs.
      const signingRecipientEmail = isCashVoucher
        ? document.contact.email?.trim() || ""
        : ACKNOWLEDGMENT_RECEIPT_SIGNER_EMAIL;

      // Email is optional. If provided, it must be valid.
      if (
        signingRecipientEmail &&
        (
          signingRecipientEmail.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signingRecipientEmail)
        )
      ) {
        throw new Error("INVALID_SIGNING_EMAIL");
      }

      const signingRecipientName = isCashVoucher
        ? document.contact.name
        : "M.A. Basco";

      if (document.status === "DRAFT") {
        const updated = await tx.document.updateMany({
          where: {
            id: document.id,
            createdById: user.id,
            status: "DRAFT",
          },
          data: {
            status: "PENDING_SIGNATURE",
          },
        });

        if (updated.count !== 1) {
          throw new Error("DOCUMENT_NOT_SUBMITTABLE");
        }
      }

      await tx.signingToken.upsert({
        where: {
          documentId: document.id,
        },
        create: {
          documentId: document.id,
          tokenHash,
          expiresAt,
        },
        update: {
          tokenHash,
          expiresAt,
          usedAt: null,
        },
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          documentId: document.id,
          action:
            document.status === "DRAFT"
              ? "DOCUMENT_SUBMITTED_FOR_SIGNATURE"
              : "SIGNING_LINK_REGENERATED",
          details:
            document.status === "DRAFT"
              ? `Submitted ${document.documentNo} for signature.`
              : `Generated a replacement signing link for ${document.documentNo}.`,
        },
      });

      return {
        documentNo: document.documentNo,
        documentType: document.documentType,
        recipientName: signingRecipientName,
        recipientEmail: signingRecipientEmail,
        status: "PENDING_SIGNATURE",
      };
    });

    const signingUrl = new URL(
      `/sign/${token}`,
      baseUrl.origin
    ).toString();

    let emailSent = false;
    let emailError = "";

    if (result.recipientEmail) {
      try {
        await sendSigningInvitation({
          recipientEmail: result.recipientEmail,
          recipientName: result.recipientName,
          documentNo: result.documentNo,
          documentType: result.documentType,
          signingUrl,
        });

        emailSent = true;

        await prisma.activityLog.create({
          data: {
            userId: user.id,
            documentId: id,
            action: "SIGNING_INVITATION_EMAIL_SENT",
            details: `Signing invitation sent to ${result.recipientEmail}.`,
          },
        });
      } catch (error) {
        console.error("Signing invitation email failed:", error);

        emailError =
          "The document was submitted, but the email could not be sent. You can still copy and share the signing link.";

        await prisma.activityLog.create({
          data: {
            userId: user.id,
            documentId: id,
            action: "SIGNING_INVITATION_EMAIL_FAILED",
            details: `Email delivery failed for ${result.recipientEmail}.`,
          },
        });
      }
    }

    return NextResponse.json({
      message: emailSent
        ? `Signing invitation sent to ${result.recipientEmail}.`
        : result.recipientEmail
          ? "Document submitted, but email delivery failed."
          : "Document submitted successfully. Copy and share the signing link manually.",
      document: {
        documentNo: result.documentNo,
        status: result.status,
      },
      signingUrl,
      expiresAt: expiresAt.toISOString(),
      emailSent,
      emailError,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DOCUMENT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (
      error instanceof Error &&
      error.message === "DOCUMENT_NOT_SUBMITTABLE"
    ) {
      return NextResponse.json(
        { error: "Only unsigned draft documents can be submitted." },
        { status: 409 }
      );
    }

    if (
      error instanceof Error &&
      error.message === "OWNER_EMAIL_MISSING"
    ) {
      return NextResponse.json(
        {
          error:
            "Owner email is not configured. Please configure OWNER_EMAIL before submitting this document.",
        },
        { status: 500 }
      );
    }

    if (
      error instanceof Error &&
      error.message === "INVALID_SIGNING_EMAIL"
    ) {
      return NextResponse.json(
        {
          error: "The signing recipient email address is invalid.",
        },
        { status: 400 }
      );
    }

    console.error("Document submission failed:", error);

    return NextResponse.json(
      { error: "Unable to submit the document. Please try again." },
      { status: 500 }
    );
  }
}
