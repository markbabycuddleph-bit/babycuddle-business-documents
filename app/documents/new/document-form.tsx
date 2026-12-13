
"use client";

import { useState } from "react";
import Link from "next/link";

type DocumentType = "CASH_VOUCHER" | "ACKNOWLEDGMENT_RECEIPT";

type LineItem = {
  particular: string;
  count: string;
  unitCost: string;
};

type SavedDocument = {
  id: string;
  documentNo: string;
  amount?: string | number;
};

type InitialDocument = {
  id: string;
  documentNo: string;
  documentType: DocumentType;
  contact: {
    name: string;
    email: string | null;
    phone: string | null;
  };
  description: string;
  issueDate: string;
  lineItems: {
    particular: string;
    count: string;
    unitCost: string;
  }[];
};

function parseNumber(value: string): number {
  const cleaned = value.replace(/[₱,\s]/g, "").trim();
  if (!cleaned) return NaN;

  if (cleaned.startsWith("(") && cleaned.endsWith(")")) {
    return -Number(cleaned.slice(1, -1));
  }

  return Number(cleaned);
}

function getSubtotalCents(item: LineItem): number {
  const count = parseNumber(item.count);
  const unitCost = parseNumber(item.unitCost);

  if (!Number.isFinite(count) || !Number.isFinite(unitCost)) return 0;

  return Math.round(count * 1000) * Math.round(unitCost * 100) / 1000;
}

function formatMoney(cents: number): string {
  return `₱${(cents / 100).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function parsePastedRows(raw: string): LineItem[] {
  const lines = raw.split(/\r?\n/);
  const items: LineItem[] = [];

  for (const originalLine of lines) {
    const line = originalLine.trim();
    if (!line) continue;

    let cells: string[];

    if (line.includes("\t")) {
      cells = line.split("\t").map((cell) => cell.trim());
    } else if (line.startsWith("|")) {
      cells = line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());
    } else {
      continue;
    }

    if (cells.length < 3) continue;

    const firstCell = (cells[0] || "").toLowerCase();

    if (
      firstCell.includes("particular") ||
      firstCell.includes("description") ||
      firstCell === "item" ||
      firstCell === "total" ||
      firstCell.startsWith("---")
    ) {
      continue;
    }

    if (cells.every((cell) => /^[-:]+$/.test(cell))) continue;

    const particular = cells[0] || "";
    const count = cells[1] || "";
    const unitCost = cells[2] || "";

    if (!particular || !count || !unitCost) continue;

    const numericCount = parseNumber(count);
    const numericUnitCost = parseNumber(unitCost);

    if (
      !Number.isFinite(numericCount) ||
      numericCount <= 0 ||
      !Number.isFinite(numericUnitCost)
    ) {
      continue;
    }

    items.push({
      particular,
      count: String(numericCount),
      unitCost: String(numericUnitCost),
    });
  }

  return items;
}

export default function DocumentForm({
  initialType,
  initialDocument,
  mode = "create",
}: {
  initialType: DocumentType;
  initialDocument?: InitialDocument;
  mode?: "create" | "edit" | "duplicate";
}) {
  const isEditing = mode === "edit";
  const [documentType, setDocumentType] = useState<DocumentType>(
    initialDocument?.documentType ?? initialType
  );

  const [contactName, setContactName] = useState(
    initialDocument?.contact.name ?? ""
  );
  const [contactEmail, setContactEmail] = useState(
    initialDocument?.contact.email ?? ""
  );
  const [contactPhone, setContactPhone] = useState(
    initialDocument?.contact.phone ?? ""
  );
  const [description, setDescription] = useState(
    initialDocument?.description ?? ""
  );

  const [issueDate, setIssueDate] = useState(
    initialDocument?.issueDate ??
      new Date().toLocaleDateString("en-CA")
  );

  const [lineItems, setLineItems] = useState<LineItem[]>(
    initialDocument?.lineItems.length
      ? initialDocument.lineItems.map((item) => ({
          particular: item.particular,
          count: item.count,
          unitCost: item.unitCost,
        }))
      : [{ particular: "", count: "1", unitCost: "" }]
  );

  const [pasteArea, setPasteArea] = useState("");
  const [pasteMessage, setPasteMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [savedDocument, setSavedDocument] =
    useState<SavedDocument | null>(null);

  const totalCents = lineItems.reduce(
    (sum, item) => sum + getSubtotalCents(item),
    0
  );

  const isVoucher = documentType === "CASH_VOUCHER";

  function updateItem(
    index: number,
    field: keyof LineItem,
    value: string
  ) {
    setLineItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addRow() {
    setLineItems((current) => [
      ...current,
      { particular: "", count: "1", unitCost: "" },
    ]);
  }

  function removeRow(index: number) {
    setLineItems((current) => {
      const updated = current.filter(
        (_, itemIndex) => itemIndex !== index
      );

      return updated.length
        ? updated
        : [{ particular: "", count: "1", unitCost: "" }];
    });
  }

  function importPastedRows() {
    const imported = parsePastedRows(pasteArea);

    if (imported.length === 0) {
      setPasteMessage(
        "No valid rows found. Copy the table from Excel or Google Sheets, including Particular, Count and Unit Cost."
      );
      return;
    }

    setLineItems((current) => {
      const hasExistingEntries = current.some(
        (item) =>
          item.particular.trim() !== "" ||
          item.unitCost.trim() !== ""
      );

      return hasExistingEntries
        ? [...current, ...imported]
        : imported;
    });

    setPasteArea("");
    setPasteMessage(`${imported.length} row(s) imported successfully.`);
    setError("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!contactName.trim()) {
      setError("Please enter the name of the person.");
      return;
    }

    if (!description.trim()) {
      setError("Please enter the Description / Purpose.");
      return;
    }

    if (lineItems.length === 0) {
      setError("Please add at least one item.");
      return;
    }

    for (let index = 0; index < lineItems.length; index++) {
      const item = lineItems[index];
      const count = parseNumber(item.count);
      const unitCost = parseNumber(item.unitCost);

      if (!item.particular.trim()) {
        setError(`Please enter the Particular for row ${index + 1}.`);
        return;
      }

      if (!Number.isFinite(count) || count <= 0) {
        setError(`Please enter a valid positive Count for row ${index + 1}.`);
        return;
      }

      if (Math.round(count * 1000) !== count * 1000) {
        setError(`Count can have a maximum of 3 decimal places (row ${index + 1}).`);
        return;
      }

      if (!Number.isFinite(unitCost)) {
        setError(`Please enter a valid Unit Cost for row ${index + 1}.`);
        return;
      }

      if (Math.round(unitCost * 100) !== unitCost * 100) {
        setError(`Unit Cost can have a maximum of 2 decimal places (row ${index + 1}).`);
        return;
      }
    }

    if (totalCents <= 0) {
      setError("The Grand Total must be greater than zero.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        isEditing
          ? `/api/documents/${initialDocument!.id}`
          : "/api/documents",
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            documentType,
            contactName,
            contactEmail,
            contactPhone,
            description,
            issueDate,
            lineItems,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Unable to save the document.");
        return;
      }

      setSavedDocument(result.document);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (savedDocument) {
    return (
      <main className="min-h-screen bg-[#F7F4F0] px-6 py-12">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">✓</div>

          <h1 className="mb-2 text-2xl font-semibold text-[#2C3E50]">
            {isEditing ? "Document Updated!" : "Document Saved!"}
          </h1>

          <p className="mb-2 text-gray-600">
            {isEditing
              ? "Your draft has been updated successfully."
              : "Your document has been saved as a draft."}
          </p>

          <p className="mb-2 text-lg font-semibold text-[#2C3E50]">
            {savedDocument.documentNo}
          </p>

          <p className="mb-6 text-xl font-semibold text-[#2C3E50]">
            {formatMoney(totalCents)}
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="rounded-lg bg-[#2C3E50] px-5 py-3 text-white"
            >
              Dashboard
            </Link>

            {!isEditing && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-lg border border-[#C5D1C7] px-5 py-3 text-[#2C3E50]"
              >
                Create Another
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F4F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <Link
            href={isEditing ? `/documents/${initialDocument!.id}` : "/dashboard"}
          >
            {isEditing ? "← Back to Document" : "← Back to Dashboard"}
          </Link>

          <h1 className="mt-4 text-3xl font-semibold text-[#2C3E50]">
            {isEditing ? "Edit Draft Document" : "Create Document"}
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            {isEditing
              ? "Update the details of your draft document."
              : "Prepare a new business document."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl bg-white p-6 shadow-sm sm:p-8"
        >
          <div>
            <label className="mb-2 block text-sm font-medium text-[#2C3E50]">
              Document Type
            </label>

            <select
              value={documentType}
              disabled={!!initialDocument}
              onChange={(event) =>
                setDocumentType(event.target.value as DocumentType)
              }
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 disabled:bg-gray-100 disabled:text-gray-500"
            >
              <option value="CASH_VOUCHER">Cash Voucher</option>
              <option value="ACKNOWLEDGMENT_RECEIPT">
                Acknowledgment Receipt
              </option>
            </select>
          </div>

          <div className="border-t border-gray-100 pt-6">
            <h2 className="mb-4 text-lg font-semibold text-[#2C3E50]">
              {isVoucher ? "Payee Details" : "Received From"}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-medium">
                  {isVoucher ? "Payee / Paid To" : "Received From"} *
                </label>

                <input
                  required
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  placeholder="Full name"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Email Address
                </label>

                <input
                  type="email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  placeholder="Email address"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Contact Number
                </label>

                <input
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3"
                  placeholder="Phone number"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Document Date *
                </label>

                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(event) => setIssueDate(event.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-4 py-3"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-6">
            <h2 className="mb-3 text-lg font-semibold text-[#2C3E50]">
              Description / Purpose *
            </h2>

            <textarea
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-4 py-3"
              placeholder="Enter the reason for this payment or receipt..."
            />
          </div>

          <div className="border-t border-gray-100 pt-6">
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-[#2C3E50]">
                Itemized Particulars
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Add each item, quantity and unit cost. Subtotals and the
                grand total are calculated automatically.
              </p>
            </div>

            <div className="mb-5 rounded-xl border border-[#C5D1C7] bg-[#F7F4F0] p-4">
              <label className="mb-2 block text-sm font-semibold text-[#2C3E50]">
                Paste rows from Excel or Google Sheets
              </label>

              <p className="mb-3 text-xs text-gray-500">
                Copy your table including Particular, Count and Unit Cost,
                then paste it here. The Subtotal column is calculated
                automatically. Negative Unit Costs are supported.
              </p>

              <textarea
                value={pasteArea}
                onChange={(event) => setPasteArea(event.target.value)}
                rows={4}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm"
                placeholder={"Particular\tCount\tUnit Cost\nContent Ideation\t4\t50\nCash Advance\t1\t-2500"}
              />

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={importPastedRows}
                  disabled={!pasteArea.trim()}
                  className="rounded-lg bg-[#2C3E50] px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  Import Rows
                </button>

                {pasteMessage && (
                  <span className="text-sm text-gray-600">
                    {pasteMessage}
                  </span>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F7F4F0] text-left text-[#2C3E50]">
                    <th className="p-3 font-semibold">Particular</th>
                    <th className="w-24 p-3 font-semibold">Count</th>
                    <th className="w-36 p-3 font-semibold">Unit Cost</th>
                    <th className="w-36 p-3 text-right font-semibold">
                      Subtotal
                    </th>
                    <th className="w-16 p-3"></th>
                  </tr>
                </thead>

                <tbody>
                  {lineItems.map((item, index) => (
                    <tr key={index} className="border-b border-gray-100">
                      <td className="p-2">
                        <input
                          value={item.particular}
                          onChange={(event) =>
                            updateItem(index, "particular", event.target.value)
                          }
                          placeholder="Item description"
                          className="w-full rounded-md border border-gray-300 px-3 py-2"
                        />
                      </td>

                      <td className="p-2">
                        <input
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={item.count}
                          onChange={(event) =>
                            updateItem(index, "count", event.target.value)
                          }
                          className="w-full rounded-md border border-gray-300 px-2 py-2"
                        />
                      </td>

                      <td className="p-2">
                        <input
                          type="number"
                          step="0.01"
                          value={item.unitCost}
                          onChange={(event) =>
                            updateItem(index, "unitCost", event.target.value)
                          }
                          placeholder="0.00"
                          className="w-full rounded-md border border-gray-300 px-2 py-2"
                        />
                      </td>

                      <td className="p-3 text-right font-medium text-[#2C3E50]">
                        {formatMoney(getSubtotalCents(item))}
                      </td>

                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeRow(index)}
                          aria-label={`Remove row ${index + 1}`}
                          className="rounded-md px-2 py-1 text-red-600 hover:bg-red-50"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

                <tfoot>
                  <tr>
                    <td colSpan={3} className="p-3 text-right font-semibold">
                      GRAND TOTAL
                    </td>

                    <td className="p-3 text-right text-lg font-bold text-[#2C3E50]">
                      {formatMoney(totalCents)}
                    </td>

                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <button
              type="button"
              onClick={addRow}
              className="mt-4 rounded-lg border border-[#C5D1C7] px-4 py-2 text-sm font-medium text-[#2C3E50] hover:bg-[#F7F4F0]"
            >
              + Add Row
            </button>
          </div>

          <div className="rounded-xl bg-[#F7F4F0] p-5">
            <p className="text-sm text-gray-500">Document Amount</p>

            <p className="mt-1 text-2xl font-bold text-[#2C3E50]">
              {formatMoney(totalCents)}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Automatically calculated from the itemized particulars.
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-6">
            <Link
              href={isEditing ? `/documents/${initialDocument!.id}` : "/dashboard"}
              className="inline-flex items-center justify-center rounded-lg border border-[#C5D1C7] px-5 py-3 text-sm font-medium text-[#2C3E50] hover:bg-[#F7F4F0]"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#2C3E50] px-6 py-3 font-medium text-white disabled:opacity-50"
            >
              {loading
                ? isEditing
                  ? "Updating..."
                  : "Saving..."
                : isEditing
                  ? "Update Draft"
                  : "Save as Draft"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
