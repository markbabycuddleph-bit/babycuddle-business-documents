
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

function getSender() {
  const from = process.env.SMTP_FROM;

  if (!from || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error("Gmail email settings are missing.");
  }

  // Preserve the configured sender email address,
  // while standardizing the display name.
  const emailMatch = from.match(/<([^<>]+)>/);
  const senderAddress = (emailMatch?.[1] || from).trim();

  return {
    name: "BabyCuddlePH™",
    address: senderAddress,
  };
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
  const from = getSender();

  const documentTitle =
    documentType === "CASH_VOUCHER"
      ? "Cash Voucher"
      : "Acknowledgment Receipt";

  await transporter.sendMail({
    from,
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
        <p>Dear ${recipientName.replace(/[&<>"']/g, (char) => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[char]!)},</p>
        <p>The document <strong>${documentTitle}</strong> (${documentNo}) from BabyCuddlePH is ready for your electronic signature.</p>
        <p>Please review the document and click the button below to sign:</p>
        <p style="margin: 28px 0;">
          <a href="${signingUrl}"
             style="background-color: #71877a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
            Review and Sign Document
          </a>
        </p>
        <p style="font-size: 12px; color: #777;">This is a private signing link. Please do not share it with anyone else.</p>
        <p>Thank you,<br/>BabyCuddlePH™ Team</p>
      </div>
    `,
  });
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
  const from = getSender();

  await transporter.sendMail({
    from,
    to: recipientEmail,
    subject: `Signed Document: ${documentTitle} ${documentNo}`,
    text: `Dear ${recipientName},

The document ${documentNo} has been successfully signed electronically.

A copy of the signed document is attached to this email.

Thank you,
BabyCuddlePH™ Team`,
    html: `
      <p>Dear ${recipientName},</p>
      <p>The document <strong>${documentNo}</strong> has been successfully signed electronically.</p>
      <p>A copy of the signed document is attached to this email.</p>
      <p>Thank you,<br/>BabyCuddlePH™ Team</p>
    `,
    attachments: [
      {
        filename: `${documentNo}-SIGNED.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
}
