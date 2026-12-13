
import { NextResponse } from "next/server";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireActiveUser();
    const { id } = await params;

    const body = await request.json();

    const email =
      typeof body.email === "string" ? body.email.trim() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";
    const address =
      typeof body.address === "string" ? body.address.trim() : "";

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const document = await tx.document.findFirst({
        where: {
          id,
          createdById: user.id,
        },
        include: {
          contact: true,
        },
      });

      if (!document) {
        throw new Error("DOCUMENT_NOT_FOUND");
      }

      if (document.status === "VOIDED") {
        throw new Error("DOCUMENT_VOIDED");
      }

      const updatedContact = await tx.contact.create({
        data: {
          name: document.contact.name,
          email: email || null,
          phone: phone || null,
          address: address || null,
        },
      });

      await tx.document.update({
        where: {
          id: document.id,
        },
        data: {
          contactId: updatedContact.id,
        },
      });

      await tx.activityLog.create({
        data: {
          documentId: document.id,
          action: "CONTACT_DETAILS_UPDATED",
          details: "Recipient email, phone, and/or address updated.",
          userId: user.id,
        },
      });

      return updatedContact;
    });

    return NextResponse.json({
      message: "Contact details successfully updated.",
      contact: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DOCUMENT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (error instanceof Error && error.message === "DOCUMENT_VOIDED") {
      return NextResponse.json(
        { error: "Contact details cannot be changed for a voided document." },
        { status: 400 }
      );
    }

    console.error("Update contact details error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to update contact details.",
      },
      { status: 500 }
    );
  }
}
