import { redirect } from "next/navigation";
import { requireActiveUser } from "@/lib/auth-guard";
import DocumentForm from "./document-form";

type PageProps = {
  searchParams: Promise<{ type?: string }>;
};

export default async function NewDocumentPage({
  searchParams,
}: PageProps) {
  await requireActiveUser();

  const params = await searchParams;

  const initialType =
    params.type === "ACKNOWLEDGMENT_RECEIPT"
      ? "ACKNOWLEDGMENT_RECEIPT"
      : params.type === "CASH_VOUCHER" || !params.type
        ? "CASH_VOUCHER"
        : null;

  if (!initialType) {
    redirect("/documents/new?type=CASH_VOUCHER");
  }

  return <DocumentForm initialType={initialType} />;
}
