
import { Resend } from "resend";

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("Resend API key is missing.");
  }

  return new Resend(apiKey);
}

function getSender() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Resend API key is missing.");
  }

  return "BabyCuddlePH™ <notifications@docs.babycuddle.ph>";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]!);
}

export async function sendSigningInvitation({
  recipientEmail,
  recipientName,
  documentNo,
  documentType,
  signingUrl,
}: {
  recipientEmail: string;
  recipientName: string;
  documentNo: string;
  documentType: string;
  signingUrl: string;
}) {
  const documentTitle =
    documentType === "CASH_VOUCHER"
      ? "Cash Voucher"
      : "Acknowledgment Receipt";

  const safeRecipientName = escapeHtml(recipientName);

  const { error } = await getResend().emails.send({
    from: getSender(),
    to: recipientEmail,
    subject: `Action Required: Please Sign ${documentTitle} ${documentNo}`,
    text: `
Dear ${recipientName},

The document ${documentTitle} (${documentNo}) from BabyCuddlePH™ is ready for your electronic signature.

Please review the document and sign using the secure link below:

${signingUrl}

This is a private signing link. Please do not share it with anyone else.

Thank you,
BabyCuddlePH™ Team
    `,
    html: `
      <div style="font-family: Arial, sans-serif; color: #2C3E50; line-height: 1.6; max-width: 600px; margin: auto;">
        <p>Dear ${safeRecipientName},</p>
        <p>The document <strong>${documentTitle}</strong> (${documentNo}) from BabyCuddlePH is ready for your electronic signature.</p>
        <p>Please review the document and click the button below to sign:</p>
        <p style="margin: 28px 0;">
          <a href="${escapeHtml(signingUrl)}"
             style="background-color: #71877a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Review and Sign Document
          </a>
        </p>
        <p style="font-size: 12px; color: #777;">This is a private signing link. Please do not share it with anyone else.</p>
        <p>Thank you,<br/>BabyCuddlePH™ Team</p>
      </div>
    `,
  });

  if (error) {
    console.error("Resend signing invitation failed:", error);
    throw new Error(`Failed to send signing invitation: ${error.message}`);
  }
}

export async function sendSignedDocumentEmail({
  recipientEmail,
  recipientName,
  documentNo,
  documentTitle,
  pdfBuffer,
}: {
  recipientEmail: string;
  recipientName: string;
  documentNo: string;
  documentTitle: string;
  pdfBuffer: Buffer;
}) {
  const { error } = await getResend().emails.send({
    from: getSender(),
    to: recipientEmail,
    subject: `Signed Document: ${documentTitle} ${documentNo}`,
    text: `Dear ${recipientName},

The document ${documentNo} has been successfully signed electronically.

A copy of the signed document is attached to this email.

Thank you,
BabyCuddlePH™ Team`,
    html: `
      <p>Dear ${escapeHtml(recipientName)},</p>
      <p>The document <strong>${escapeHtml(documentNo)}</strong> has been successfully signed electronically.</p>
      <p>A copy of the signed document is attached to this email.</p>
      <p>Thank you,<br/>BabyCuddlePH™ Team</p>
    `,
    attachments: [
      {
        filename: `${documentNo}-SIGNED.pdf`,
        content: pdfBuffer.toString("base64"),
        contentType: "application/pdf",
      },
    ],
  });

  if (error) {
    console.error("Resend signed document email failed:", error);
    throw new Error(`Failed to send signed document email: ${error.message}`);
  }
}

export async function sendPasswordResetEmail({
  recipientEmail,
  resetUrl,
}: {
  recipientEmail: string;
  resetUrl: string;
}) {
  const { error } = await getResend().emails.send({
    from: getSender(),
    to: recipientEmail,
    subject: "Reset Your Business Documents Password",
    text: `We received a request to reset your Business Documents password.

Click the link below to create a new password:

${resetUrl}

This link expires in 30 minutes and can only be used once.

If you did not request this, you can safely ignore this email.

BabyCuddlePH™ Team`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #2C3E50; line-height: 1.6; max-width: 600px; margin: auto;">
        <h2>Password Reset Request</h2>
        <p>We received a request to reset your Business Documents password.</p>
        <p style="margin: 28px 0;">
          <a href="${escapeHtml(resetUrl)}"
             style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Reset My Password
          </a>
        </p>
        <p>This link expires in 30 minutes and can only be used once.</p>
        <p>If you did not request this, you can safely ignore this email.</p>
        <p>Thank you,<br/>BabyCuddlePH™ Team</p>
      </div>
    `,
  });

  if (error) {
    console.error("Resend password reset email failed:", error);
    throw new Error(`Failed to send password reset email: ${error.message}`);
  }
}
