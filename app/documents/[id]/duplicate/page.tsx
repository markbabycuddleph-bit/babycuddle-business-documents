import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import DocumentForm from "../../new/document-form";

export default async function DuplicateDocumentPage({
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

  return (
    <DocumentForm
      initialType={document.documentType}
      initialDocument={{
        id: "",
        documentNo: "",
        documentType: document.documentType,
        contact: {
          name: document.contact.name,
          email: document.contact.email,
          phone: document.contact.phone,
        },
        description: document.description,
        issueDate: new Date().toLocaleDateString("en-CA"),
        lineItems: document.lineItems.map((item) => ({
          particular: item.particular,
          count: item.count.toString(),
          unitCost: item.unitCost.toString(),
        })),
      }}
    />
  );
}
