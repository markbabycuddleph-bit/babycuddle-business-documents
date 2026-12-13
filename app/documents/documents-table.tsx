
"use client";

import { useState } from "react";
import Link from "next/link";

type DocumentRow = {
  id: string;
  documentNo: string;
  documentType: string;
  contactName: string;
  issueDate: string;
  year: number;
  amount: string;
  status: string;
};

export default function DocumentsTable({
  documents,
}: {
  documents: DocumentRow[];
}) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [year, setYear] = useState("ALL");

  const years = [...new Set(documents.map((doc) => doc.year))]
    .sort((a, b) => b - a);

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.documentNo.toLowerCase().includes(search.toLowerCase()) ||
      doc.contactName.toLowerCase().includes(search.toLowerCase());

    const matchesType =
      type === "ALL" || doc.documentType === type;

    const matchesStatus =
      status === "ALL" || doc.status === status;

    const matchesYear =
      year === "ALL" || doc.year.toString() === year;

    return (
      matchesSearch &&
      matchesType &&
      matchesStatus &&
      matchesYear
    );
  });

  function resetFilters() {
    setSearch("");
    setType("ALL");
    setStatus("ALL");
    setYear("ALL");
  }

  function formatStatus(value: string) {
    return value.replaceAll("_", " ");
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E8D7D1] bg-white">
      <div className="border-b border-[#E8D7D1] px-6 py-4">
        <h2 className="font-semibold text-[#2C3E50]">
          All Documents
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 border-b border-[#E8D7D1] bg-[#FCFAF8] p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-4">
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Search document number or payee
          </label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. CV-2026-0001 or Test Supplier"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#71877a]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Document Type
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Types</option>
            <option value="CASH_VOUCHER">Cash Voucher</option>
            <option value="ACKNOWLEDGMENT_RECEIPT">
              Acknowledgment Receipt
            </option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="PENDING_SIGNATURE">Pending Signature</option>
            <option value="SIGNED">Signed</option>
            <option value="VOIDED">Voided</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Year
          </label>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Years</option>
            {years.map((item) => (
              <option key={item} value={item.toString()}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={resetFilters}
            className="w-full rounded-lg border border-[#C5D1C7] px-3 py-2 text-sm font-medium text-[#2C3E50] hover:bg-[#F7F4F0]"
          >
            Reset Filters
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between px-6 py-3 text-xs text-gray-500">
        <span>
          Showing {filteredDocuments.length} of {documents.length} document(s)
        </span>
      </div>

      {filteredDocuments.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="font-medium text-[#2C3E50]">
            No matching documents found
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7F4F0] text-gray-600">
              <tr>
                <th className="px-6 py-4 font-medium">Document No.</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Payee / Received From</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 text-right font-medium">Amount</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 text-center font-medium">PDF</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#eee7e2]">
              {filteredDocuments.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#FCFAF8]">
                  <td className="whitespace-nowrap px-6 py-4 font-medium text-[#2C3E50]">
                    <Link
                      href={`/documents/${doc.id}`}
                      className="font-medium text-[#2C3E50] underline hover:text-[#71877a]"
                    >
                      {doc.documentNo}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        doc.documentType === "CASH_VOUCHER"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {doc.documentType === "CASH_VOUCHER"
                        ? "Cash Voucher"
                        : "Acknowledgment Receipt"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-700">
                    {doc.contactName}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-gray-600">
                    {doc.issueDate}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right font-medium text-[#2C3E50]">
                    {doc.amount}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4">
                    <span
  className={`rounded-full px-3 py-1 text-xs font-medium ${
    doc.status === "VOIDED"
      ? "bg-red-100 text-red-700"
      : doc.status === "SIGNED"
      ? "bg-green-100 text-green-700"
      : doc.status === "PENDING_SIGNATURE"
      ? "bg-yellow-100 text-yellow-800"
      : "bg-[#F7F4F0] text-[#2C3E50]"
  }`}
>
  {formatStatus(doc.status)}
</span>
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-center">
                    <Link
                      href={`/api/documents/${doc.id}/pdf`}
                      target="_blank"
                      className="font-medium text-[#2C3E50] underline hover:text-[#71877a]"
                    >
                      View PDF
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
