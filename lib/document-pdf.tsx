
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from "@react-pdf/renderer";

type MoneyValue = number | string | { toString(): string };

type DocumentPdfData = {
  documentNo: string;
  documentType: "CASH_VOUCHER" | "ACKNOWLEDGMENT_RECEIPT";
  status: string;
  issueDate: Date;
  description: string;
  amount: MoneyValue;
  contact: {
    name: string;
    email: string | null;
    phone: string | null;
    address: string | null;
  };
  lineItems: Array<{
    particular: string;
    count: MoneyValue;
    unitCost: MoneyValue;
    subtotal: MoneyValue;
  }>;
  signature: {
    signerName: string;
    signatureData: string;
    signedAt: Date;
  } | null;
};

type Props = {
  documentData: DocumentPdfData;
  logo: string;
  preparedByName: string | null;
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 35,
    paddingBottom: 45,
    paddingHorizontal: 42,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#2C3E50",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: "#C5D1C7",
    paddingBottom: 15,
    marginBottom: 22,
  },
  logo: {
    width: 125,
    height: 65,
    objectFit: "contain",
  },
  brand: {
    fontSize: 10,
    color: "#68777F",
    textAlign: "right",
  },
  title: {
    fontSize: 19,
    fontFamily: "Helvetica-Bold",
    color: "#2C3E50",
    textAlign: "center",
    marginBottom: 5,
  },
  documentNo: {
    fontSize: 10,
    textAlign: "center",
    color: "#68777F",
    marginBottom: 20,
  },
  voided: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#B91C1C",
    textAlign: "center",
    borderWidth: 2,
    borderColor: "#B91C1C",
    padding: 8,
    marginBottom: 15,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#68777F",
    marginBottom: 7,
    textTransform: "uppercase",
  },
  detailsRow: {
    flexDirection: "row",
    marginBottom: 6,
  },
  label: {
    width: 105,
    color: "#68777F",
  },
  value: {
    flex: 1,
    fontFamily: "Helvetica-Bold",
  },
  description: {
    padding: 11,
    backgroundColor: "#F7F4F0",
    borderRadius: 4,
    lineHeight: 1.5,
  },
  table: {
    marginTop: 8,
    marginBottom: 15,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#2C3E50",
    color: "#FFFFFF",
    padding: 9,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D7D1",
  },
  particular: { flex: 4 },
  count: { flex: 1, textAlign: "right" },
  unitCost: { flex: 1.5, textAlign: "right" },
  subtotal: { flex: 1.7, textAlign: "right" },
  totalBox: {
    alignSelf: "flex-end",
    width: 220,
    padding: 12,
    backgroundColor: "#F7F4F0",
    borderTopWidth: 2,
    borderTopColor: "#C5D1C7",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
  },
  totalAmount: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
  },
  signatures: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 65,
  },
  signatureBox: {
    width: "42%",
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: "#68777F",
    marginBottom: 7,
  },
  signatureImage: {
    width: 140,
    height: 45,
    objectFit: "contain",
    marginBottom: 4,
  },
  signatureLabel: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
  },
  signatureHint: {
    fontSize: 8,
    color: "#68777F",
    marginTop: 4,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 42,
    right: 42,
    textAlign: "center",
    fontSize: 8,
    color: "#9A9A9A",
  },
});

function peso(value: MoneyValue) {
  return `PHP ${Number(value).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dateText(value: Date) {
  return new Date(value).toLocaleDateString("en-PH", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function DocumentPdf({
  documentData,
  logo,
  preparedByName,
}: Props) {
  const isVoucher = documentData.documentType === "CASH_VOUCHER";

  return (
    <Document>
      <Page size="LETTER" style={styles.page} wrap>
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image
            src={logo}
            style={styles.logo}
          />
          <View>
            <Text style={styles.brand}>BabyCuddlePH™</Text>
            <Text style={styles.brand}>Official Business Document</Text>
          </View>
        </View>

        <Text style={styles.title}>
          {isVoucher ? "CASH VOUCHER" : "ACKNOWLEDGMENT RECEIPT"}
        </Text>

        <Text style={styles.documentNo}>
          Document No. {documentData.documentNo}
        </Text>

        {documentData.status === "VOIDED" && (
          <Text style={styles.voided}>VOIDED</Text>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Document Details</Text>

          <View style={styles.detailsRow}>
            <Text style={styles.label}>Date:</Text>
            <Text style={styles.value}>
              {dateText(documentData.issueDate)}
            </Text>
          </View>

          <View style={styles.detailsRow}>
            <Text style={styles.label}>
              {isVoucher ? "Payee / Paid To:" : "Received From:"}
            </Text>
            <Text style={styles.value}>
              {documentData.contact.name}
            </Text>
          </View>

          {documentData.contact.address && (
            <View style={styles.detailsRow}>
              <Text style={styles.label}>Address:</Text>
              <Text style={styles.value}>
                {documentData.contact.address}
              </Text>
            </View>
          )}

          {documentData.contact.email && (
            <View style={styles.detailsRow}>
              <Text style={styles.label}>Email:</Text>
              <Text style={styles.value}>
                {documentData.contact.email}
              </Text>
            </View>
          )}

          {documentData.contact.phone && (
            <View style={styles.detailsRow}>
              <Text style={styles.label}>Phone:</Text>
              <Text style={styles.value}>
                {documentData.contact.phone}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description / Purpose</Text>
          <Text style={styles.description}>
            {documentData.description}
          </Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.particular}>Particular</Text>
            <Text style={styles.count}>Count</Text>
            <Text style={styles.unitCost}>Unit Cost</Text>
            <Text style={styles.subtotal}>Subtotal</Text>
          </View>

          {documentData.lineItems.map((item, index) => (
            <View style={styles.tableRow} key={index} wrap={false}>
              <Text style={styles.particular}>{item.particular}</Text>
              <Text style={styles.count}>
                {Number(item.count).toLocaleString("en-PH")}
              </Text>
              <Text style={styles.unitCost}>{peso(item.unitCost)}</Text>
              <Text style={styles.subtotal}>{peso(item.subtotal)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalBox} wrap={false}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL</Text>
            <Text style={styles.totalAmount}>
              {peso(documentData.amount)}
            </Text>
          </View>
        </View>

        {isVoucher ? (
          <View style={styles.signatures} wrap={false}>
            <View style={styles.signatureBox}>
              <Text style={styles.signatureLabel}>
                {preparedByName || "Document Owner"}
              </Text>
              <Text style={styles.signatureHint}>Prepared and Approved By</Text>
              <Text style={styles.signatureHint}>
                Date: {dateText(documentData.issueDate)}
              </Text>
              <Text style={styles.signatureHint}>
                This document is automatically generated.
              </Text>
              <Text style={styles.signatureHint}>
                No signature is required.
              </Text>
            </View>

            <View style={styles.signatureBox}>
              {documentData.signature ? (
                <>
                  {/* eslint-disable-next-line jsx-a11y/alt-text */}
                  <Image
                    src={documentData.signature.signatureData}
                    style={styles.signatureImage}
                  />
                  <View style={styles.signatureLine} />
                  <Text style={styles.signatureLabel}>
                    {documentData.signature.signerName}
                  </Text>
                  <Text style={styles.signatureHint}>Received By</Text>
                  <Text style={styles.signatureHint}>
                    Electronically signed on{" "}
                    {dateText(documentData.signature.signedAt)}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.signatureLine} />
                  <Text style={styles.signatureLabel}>Received By</Text>
                  <Text style={styles.signatureHint}>
                    Signature over printed name
                  </Text>
                  <Text style={styles.signatureHint}>
                    Date: __________________
                  </Text>
                </>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.signatures} wrap={false}>
            <View style={[styles.signatureBox, { width: "55%" }]}>
              {documentData.signature ? (
                <>
                  {/* eslint-disable-next-line jsx-a11y/alt-text */}
                  <Image
                    src={documentData.signature.signatureData}
                    style={styles.signatureImage}
                  />
                  <View style={styles.signatureLine} />
                  <Text style={styles.signatureLabel}>
                    {documentData.signature.signerName}
                  </Text>
                  <Text style={styles.signatureHint}>Acknowledged By</Text>
                  <Text style={styles.signatureHint}>
                    Electronically signed on{" "}
                    {dateText(documentData.signature.signedAt)}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.signatureLine} />
                  <Text style={styles.signatureLabel}>
                    Mark Anthony Basco
                  </Text>
                  <Text style={styles.signatureHint}>Acknowledged By</Text>
                  <Text style={styles.signatureHint}>
                    Signature over printed name
                  </Text>
                  <Text style={styles.signatureHint}>
                    Date: __________________
                  </Text>
                </>
              )}
            </View>
          </View>
        )}

        <Text style={styles.footer} fixed>
          BabyCuddlePH | {documentData.documentNo} | {documentData.status}
        </Text>
      </Page>
    </Document>
  );
}
