
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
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

    const body = await request.json();

    const {
      documentType,
      contactName,
      contactEmail,
      contactPhone,
      description,
      issueDate,
      lineItems,
    } = body;

    if (
      !["CASH_VOUCHER", "ACKNOWLEDGMENT_RECEIPT"].includes(documentType) ||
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
        { error: "Please complete all required fields and check the contact details." },
        { status: 400 }
      );
    }

    let totalCents = 0;

    const validatedItems: {
      particular: string;
      count: string;
      unitCost: string;
      subtotal: string;
    }[] = [];

    for (const item of lineItems) {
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

    const documentYear = Number(issueDate.slice(0, 4));
    const prefix =
      documentType === "CASH_VOUCHER" ? "CV" : "AR";

    const result = await prisma.$transaction(async (tx) => {
      const sequence = await tx.$queryRaw<
        Array<{ lastNumber: number }>
      >`
        INSERT INTO "DocumentSequence"
          ("documentType", "documentYear", "lastNumber")
        VALUES
          (${documentType}::"DocumentType", ${documentYear}, 1)
        ON CONFLICT ("documentType", "documentYear")
        DO UPDATE SET
          "lastNumber" = "DocumentSequence"."lastNumber" + 1
        RETURNING "lastNumber"
      `;

      const nextNumber = Number(sequence[0].lastNumber);

      const documentNo =
        `${prefix}-${documentYear}-${String(nextNumber).padStart(4, "0")}`;

      const contact = await tx.contact.create({
        data: {
          name: contactName.trim(),
          email:
            typeof contactEmail === "string" && contactEmail.trim()
              ? contactEmail.trim()
              : null,
          phone:
            typeof contactPhone === "string" && contactPhone.trim()
              ? contactPhone.trim()
              : null,
        },
      });

      const document = await tx.document.create({
        data: {
          documentType,
          documentNo,
          documentYear,
          status: "DRAFT",
          contactId: contact.id,
          createdById: user.id,
          description: description.trim(),
          amount: (totalCents / 100).toFixed(2),
          issueDate: date,
          lineItems: {
            create: validatedItems.map((item, index) => ({
              ...item,
              sortOrder: index,
            })),
          },
        },
      });

      await tx.activityLog.create({
        data: {
          userId: user.id,
          documentId: document.id,
          action: "DOCUMENT_CREATED",
          details: `Created draft ${documentNo}`,
        },
      });

      return {
        id: document.id,
        documentNo: document.documentNo,
        status: document.status,
        amount: (totalCents / 100).toFixed(2),
      };
    });

    return NextResponse.json(
      { document: result },
      { status: 201 }
    );
  } catch (error) {
    console.error("Document creation failed:", error);

    return NextResponse.json(
      { error: "Unable to save the document. Please try again." },
      { status: 500 }
    );
  }
}