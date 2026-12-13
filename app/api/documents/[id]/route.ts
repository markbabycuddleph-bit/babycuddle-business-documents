
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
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

    const { id } = await params;
    const body = await request.json();

    const {
      contactName,
      contactEmail,
      contactPhone,
      description,
      issueDate,
      lineItems,
    } = body;

    if (
      typeof contactName !== "string" ||
      !contactName.trim() ||
      contactName.trim().length > 255 ||
      (contactEmail !== undefined &&
        contactEmail !== null &&
        (typeof contactEmail !== "string" ||
          contactEmail.length > 254 ||
          (contactEmail.trim() !== "" &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())))) ||
      (contactPhone !== undefined &&
        contactPhone !== null &&
        (typeof contactPhone !== "string" ||
          contactPhone.length > 50)) ||
      typeof description !== "string" ||
      !description.trim() ||
      description.trim().length > 2000 ||
      typeof issueDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(issueDate) ||
      !Array.isArray(lineItems) ||
      lineItems.length === 0 ||
      lineItems.length > 200
    ) {
      return NextResponse.json(
        {
          error:
            "Please complete all required fields and check the contact details.",
        },
        { status: 400 }
      );
    }

    let totalCents = 0;

    const validatedItems: {
      particular: string;
      count: string;
      unitCost: string;
      subtotal: string;
      sortOrder: number;
    }[] = [];

    for (const [index, item] of lineItems.entries()) {
      if (
        typeof item.particular !== "string" ||
        !item.particular.trim() ||
        item.particular.length > 500
      ) {
        return NextResponse.json(
          { error: "Every item must have a valid particular." },
          { status: 400 }
        );
      }

      const count = Number(item.count);
      const unitCost = Number(item.unitCost);

      if (
        !Number.isFinite(count) ||
        count <= 0 ||
        count > 100000000 ||
        Math.abs(count * 1000 - Math.round(count * 1000)) > 0.000001 ||
        !Number.isFinite(unitCost) ||
        Math.abs(unitCost) > 100000000 ||
        Math.abs(unitCost * 100 - Math.round(unitCost * 100)) > 0.000001
      ) {
        return NextResponse.json(
          { error: "Please check the quantity and unit cost of each item." },
          { status: 400 }
        );
      }

      const countMilli = Math.round(count * 1000);
      const unitCostCents = Math.round(unitCost * 100);
      const subtotalCents = Math.round(
        (countMilli * unitCostCents) / 1000
      );

      if (!Number.isSafeInteger(subtotalCents)) {
        return NextResponse.json(
          { error: "An item amount is too large." },
          { status: 400 }
        );
      }

      totalCents += subtotalCents;

      if (!Number.isSafeInteger(totalCents)) {
        return NextResponse.json(
          { error: "The document total is too large." },
          { status: 400 }
        );
      }

      validatedItems.push({
        particular: item.particular.trim(),
        count: count.toFixed(3),
        unitCost: unitCost.toFixed(2),
        subtotal: (subtotalCents / 100).toFixed(2),
        sortOrder: index,
      });
    }

    if (totalCents <= 0) {
      return NextResponse.json(
        { error: "The document total must be greater than zero." },
        { status: 400 }
      );
    }

    const date = new Date(`${issueDate}T12:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== issueDate
    ) {
      return NextResponse.json(
        { error: "Please enter a valid document date." },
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

      if (document.status !== "DRAFT") {
        throw new Error("DOCUMENT_NOT_EDITABLE");
      }

      await tx.contact.update({
        where: { id: document.contactId },
        data: {
          name: contactName.trim(),
          email: contactEmail?.trim() || null,
          phone: contactPhone?.trim() || null,
        },
      });

      await tx.document.update({
        where: { id: document.id },
        data: {
          description: description.trim(),
          amount: (totalCents / 100).toFixed(2),
          issueDate: date,
        },
      });

      await tx.documentLineItem.deleteMany({
        where: { documentId: document.id },
      });

      await tx.documentLineItem.createMany({
        data: validatedItems.map((item) => ({
          ...item,
          documentId: document.id,
        })),
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          documentId: document.id,
          action: "DOCUMENT_UPDATED",
          details: `Updated draft ${document.documentNo}`,
        },
      });

      return {
        id: document.id,
        documentNo: document.documentNo,
        status: document.status,
        amount: (totalCents / 100).toFixed(2),
      };
    });

    return NextResponse.json({ document: result });
  } catch (error) {
    if (error instanceof Error && error.message === "DOCUMENT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (error instanceof Error && error.message === "DOCUMENT_NOT_EDITABLE") {
      return NextResponse.json(
        { error: "Only draft documents can be edited." },
        { status: 409 }
      );
    }

    console.error("Document update failed:", error);

    return NextResponse.json(
      { error: "Unable to update the document. Please try again." },
      { status: 500 }
    );
  }
}
export async function DELETE(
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

    const { id } = await params;

    const result = await prisma.$transaction(async (tx) => {
      const document = await tx.document.findFirst({
        where: {
          id,
          createdById: user.id,
        },
        include: {
          signature: true,
        },
      });

      if (!document) {
        throw new Error("DOCUMENT_NOT_FOUND");
      }

      if (document.status !== "DRAFT" || document.signature) {
        throw new Error("DOCUMENT_NOT_DELETABLE");
      }

      // Preserve the audit history without linking it to a deleted document.
      await tx.activityLog.updateMany({
        where: { documentId: document.id },
        data: { documentId: null },
      });

      // Delete the draft and its associated line items.
      await tx.documentLineItem.deleteMany({
        where: { documentId: document.id },
      });

      await tx.document.delete({
        where: { id: document.id },
      });

      // Delete the contact only if no other document uses it.
      const otherDocuments = await tx.document.count({
        where: { contactId: document.contactId },
      });

      if (otherDocuments === 0) {
        await tx.contact.delete({
          where: { id: document.contactId },
        });
      }

      // Record the deletion while preserving the document number.
      await tx.activityLog.create({
        data: {
          userId: user.id,
          documentId: null,
          action: "DOCUMENT_DELETED",
          details: `Deleted draft ${document.documentNo}`,
        },
      });

      return { documentNo: document.documentNo };
    });

    return NextResponse.json({
      message: `${result.documentNo} was deleted successfully.`,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DOCUMENT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (error instanceof Error && error.message === "DOCUMENT_NOT_DELETABLE") {
      return NextResponse.json(
        { error: "Only unsigned draft documents can be deleted." },
        { status: 409 }
      );
    }

    console.error("Document deletion failed:", error);

    return NextResponse.json(
      { error: "Unable to delete the document. Please try again." },
      { status: 500 }
    );
  }
}
export async function PATCH(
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

    const { id } = await params;
    const body = await request.json();
    const reason = body.reason;

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 1000
    ) {
      return NextResponse.json(
        { error: "Please provide a reason for voiding the document." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const document = await tx.document.findFirst({
        where: {
          id,
          createdById: user.id,
        },
      });

      if (!document) {
        throw new Error("DOCUMENT_NOT_FOUND");
      }

      if (
        document.status !== "SIGNED" &&
        document.status !== "PENDING_SIGNATURE"
      ) {
        throw new Error("DOCUMENT_NOT_VOIDABLE");
      }

      // Invalidate any outstanding signing link.
      await tx.signingToken.updateMany({
        where: {
          documentId: document.id,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      // Mark the document as voided.
      await tx.document.update({
        where: { id: document.id },
        data: {
          status: "VOIDED",
          voidedAt: new Date(),
          voidReason: reason.trim(),
        },
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          documentId: document.id,
          action: "DOCUMENT_VOIDED",
          details: `Voided ${document.documentNo}. Reason: ${reason.trim()}`,
        },
      });

      return {
        documentNo: document.documentNo,
        status: "VOIDED",
      };
    });

    return NextResponse.json({
      message: `${result.documentNo} was voided successfully.`,
      document: result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DOCUMENT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Document not found." },
        { status: 404 }
      );
    }

    if (error instanceof Error && error.message === "DOCUMENT_NOT_VOIDABLE") {
      return NextResponse.json(
        {
          error:
            "Only signed or pending-signature documents can be voided.",
        },
        { status: 409 }
      );
    }

    console.error("Document void failed:", error);

    return NextResponse.json(
      { error: "Unable to void the document. Please try again." },
      { status: 500 }
    );
  }
}
