import { createElement } from "react";
import { readFile } from "fs/promises";
import path from "path";
import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";

import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import DocumentPdf from "@/lib/document-pdf";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireActiveUser();
  try {
    const { id } = await params;

    const documentData = await prisma.document.findFirst({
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

    if (!documentData) {
      return NextResponse.json(
        { error: "Document not found." },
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

    const pdfElement = createElement(DocumentPdf, {
      documentData,
      logo,
      preparedByName: user.name,
    }) as Parameters<typeof renderToBuffer>[0];

    const pdfBuffer = await renderToBuffer(pdfElement);	

    const filename = `${documentData.documentNo}.pdf`;

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${
          new URL(request.url).searchParams.get("download") === "1"
            ? "attachment"
            : "inline"
        }; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("PDF generation error:", error);

    return NextResponse.json(
      { error: "Unable to generate PDF." },
      { status: 500 }
    );
  }
}
