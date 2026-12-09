package com.example.enterpriseprocurement.report;

import com.example.enterpriseprocurement.dto.response.PoItemResponse;
import com.example.enterpriseprocurement.dto.response.PurchaseOrderResponse;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Renders a printable purchase order document using OpenPDF.
 * Amounts are formatted with Indian digit grouping (lakh/crore).
 */
@Component
public class PurchaseOrderPdfGenerator {

    private static final Font TITLE_FONT   = new Font(Font.HELVETICA, 20, Font.BOLD, new Color(44, 62, 80));
    private static final Font SECTION_FONT = new Font(Font.HELVETICA, 10, Font.BOLD, new Color(44, 62, 80));
    private static final Font BODY_FONT    = new Font(Font.HELVETICA, 9,  Font.NORMAL, Color.BLACK);
    private static final Font HEADER_FONT  = new Font(Font.HELVETICA, 9,  Font.BOLD, Color.WHITE);
    private static final Font TOTAL_FONT   = new Font(Font.HELVETICA, 11, Font.BOLD, Color.BLACK);
    private static final Color HEADER_BG   = new Color(44, 62, 80);
    private static final Color LABEL_BG    = new Color(236, 240, 241);
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    public byte[] generate(PurchaseOrderResponse po) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4, 40, 40, 40, 40);
        try {
            PdfWriter.getInstance(doc, out);
            doc.open();

            doc.add(new Paragraph("PURCHASE ORDER", TITLE_FONT));
            Paragraph number = new Paragraph(
                "PO Number: " + po.poNumber() + "     Status: " + po.status(), SECTION_FONT);
            number.setSpacingAfter(2);
            doc.add(number);

            if (po.prNumber() != null) {
                doc.add(new Paragraph("Against Requisition: " + po.prNumber(), BODY_FONT));
            }
            doc.add(new Paragraph("Order Date: " + fmt(po.orderDate())
                + "     Expected Delivery: " + fmt(po.expectedDeliveryDate()), BODY_FONT));
            doc.add(spacer());

            PdfPTable parties = new PdfPTable(2);
            parties.setWidthPercentage(100);
            parties.setWidths(new float[]{1f, 1f});
            parties.addCell(infoBlock("SUPPLIER", supplierLines(po)));
            parties.addCell(infoBlock("DELIVERY & TERMS", deliveryLines(po)));
            doc.add(parties);
            doc.add(spacer());

            List<PoItemResponse> items = po.items() == null ? Collections.emptyList() : po.items();
            PdfPTable table = new PdfPTable(new float[]{0.5f, 4f, 0.9f, 0.9f, 1.8f, 2f});
            table.setWidthPercentage(100);

            for (String heading : new String[]{"#", "Description", "Qty", "Rcvd", "Unit Price", "Line Total"}) {
                PdfPCell cell = new PdfPCell(new Phrase(heading, HEADER_FONT));
                cell.setBackgroundColor(HEADER_BG);
                cell.setPadding(5);
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                table.addCell(cell);
            }

            int lineNo = 1;
            for (PoItemResponse item : items) {
                table.addCell(cell(String.valueOf(lineNo++), Element.ALIGN_CENTER));
                table.addCell(cell(item.itemDescription(), Element.ALIGN_LEFT));
                table.addCell(cell(String.valueOf(item.quantityOrdered()), Element.ALIGN_RIGHT));
                int received = item.quantityReceived() == null ? 0 : item.quantityReceived();
                table.addCell(cell(String.valueOf(received), Element.ALIGN_RIGHT));
                table.addCell(cell(money(item.unitPrice()), Element.ALIGN_RIGHT));
                table.addCell(cell(money(item.lineTotal()), Element.ALIGN_RIGHT));
            }
            if (items.isEmpty()) {
                PdfPCell empty = new PdfPCell(new Phrase("No lines on this purchase order.", BODY_FONT));
                empty.setColspan(6);
                empty.setPadding(6);
                table.addCell(empty);
            }
            doc.add(table);
            doc.add(spacer());

            PdfPTable totals = new PdfPTable(new float[]{1.4f, 1f});
            totals.setWidthPercentage(45);
            totals.setHorizontalAlignment(Element.ALIGN_RIGHT);
            totals.addCell(totalCell("TOTAL AMOUNT", Element.ALIGN_LEFT, true));
            totals.addCell(totalCell(money(po.totalAmount()), Element.ALIGN_RIGHT, false));
            doc.add(totals);

            if (po.notes() != null && !po.notes().isBlank()) {
                doc.add(spacer());
                doc.add(new Paragraph("Notes: " + po.notes(), BODY_FONT));
            }

            doc.add(spacer());
            String preparedBy = po.createdBy() == null ? "-" : po.createdBy().fullName();
            doc.add(new Paragraph("Prepared by: " + preparedBy, BODY_FONT));
        } catch (DocumentException e) {
            throw new IllegalStateException("Failed to generate purchase order PDF", e);
        } finally {
            if (doc.isOpen()) doc.close();
        }
        return out.toByteArray();
    }

    // ── Layout helpers ────────────────────────────────────────────────────────

    private List<String> supplierLines(PurchaseOrderResponse po) {
        List<String> lines = new ArrayList<>();
        if (po.supplier() != null) {
            lines.add(po.supplier().name());
            lines.add("Supplier status: " + po.supplier().status());
            lines.add("Supplier ID: " + po.supplier().supplierId());
        } else {
            lines.add("-");
        }
        return lines;
    }

    private List<String> deliveryLines(PurchaseOrderResponse po) {
        List<String> lines = new ArrayList<>();
        lines.add("Address: " + orDash(po.deliveryAddress()));
        lines.add("Payment terms: " + orDash(po.paymentTerms()));
        return lines;
    }

    private PdfPTable infoBlock(String label, List<String> lines) {
        PdfPTable block = new PdfPTable(1);
        block.setWidthPercentage(100);

        PdfPCell head = new PdfPCell(new Phrase(label, SECTION_FONT));
        head.setBackgroundColor(LABEL_BG);
        head.setPadding(5);
        block.addCell(head);

        for (String line : lines) {
            PdfPCell cell = new PdfPCell(new Phrase(line, BODY_FONT));
            cell.setPadding(4);
            block.addCell(cell);
        }
        return block;
    }

    private PdfPCell cell(String text, int alignment) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, BODY_FONT));
        cell.setPadding(5);
        cell.setHorizontalAlignment(alignment);
        return cell;
    }

    private PdfPCell totalCell(String text, int alignment, boolean label) {
        PdfPCell cell = new PdfPCell(new Phrase(text, label ? SECTION_FONT : TOTAL_FONT));
        cell.setPadding(6);
        cell.setHorizontalAlignment(alignment);
        if (label) cell.setBackgroundColor(LABEL_BG);
        return cell;
    }

    private Paragraph spacer() {
        Paragraph p = new Paragraph(" ", BODY_FONT);
        p.setSpacingAfter(6);
        return p;
    }

    /** Indian grouping: 1234567.5 -> ₹12,34,567.50 */
    private String money(BigDecimal value) {
        if (value == null) return "-";
        String plain = value.abs().setScale(2, RoundingMode.HALF_UP).toPlainString();
        int dot = plain.indexOf('.');
        String whole = plain.substring(0, dot);
        String decimals = plain.substring(dot + 1);

        String grouped;
        if (whole.length() <= 3) {
            grouped = whole;
        } else {
            String lastThree = whole.substring(whole.length() - 3);
            String rest = whole.substring(0, whole.length() - 3);
            StringBuilder sb = new StringBuilder();
            while (rest.length() > 2) {
                sb.insert(0, "," + rest.substring(rest.length() - 2));
                rest = rest.substring(0, rest.length() - 2);
            }
            grouped = rest + sb + "," + lastThree;
        }
        return (value.signum() < 0 ? "-₹" : "₹") + grouped + "." + decimals;
    }

    private String fmt(LocalDate date) {
        return date == null ? "-" : date.format(DATE_FMT);
    }

    private String orDash(String value) {
        return value == null || value.isBlank() ? "-" : value;
    }
}
