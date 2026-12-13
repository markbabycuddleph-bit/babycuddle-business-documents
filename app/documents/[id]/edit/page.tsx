import { notFound, redirect } from "next/navigation";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import DocumentForm from "../../new/document-form";

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
    },
  });

  if (!document) {
    notFound();
  }

  if (document.status !== "DRAFT") {
    redirect(`/documents/${id}`);
  }

  return (
    <DocumentForm
      initialType={document.documentType}
      initialDocument={{
        id: document.id,
        documentNo: document.documentNo,
        documentType: document.documentType,
        contact: {
          name: document.contact.name,
          email: document.contact.email,
          phone: document.contact.phone,
        },
        description: document.description,
        issueDate: document.issueDate.toISOString().slice(0, 10),
        lineItems: document.lineItems.map((item) => ({
          particular: item.particular,
          count: item.count.toString(),
          unitCost: item.unitCost.toString(),
        })),
      }}
      mode="duplicate"
    />
  );
}
