package com.example.enterpriseprocurement.report;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/**
 * Generates PDF reports from tabular data using OpenPDF (com.lowagie).
 * Data always comes from allowlisted repository methods — no user SQL.
 */
@Component
public class PdfReportGenerator {

    private static final Font TITLE_FONT  = new Font(Font.HELVETICA, 16, Font.BOLD, Color.DARK_GRAY);
    private static final Font SUB_FONT    = new Font(Font.HELVETICA, 9,  Font.ITALIC, Color.GRAY);
    private static final Font HEADER_FONT = new Font(Font.HELVETICA, 9,  Font.BOLD,  Color.WHITE);
    private static final Font CELL_FONT   = new Font(Font.HELVETICA, 9,  Font.NORMAL, Color.BLACK);
    private static final Color HEADER_BG  = new Color(44, 62, 80);
    private static final Color ROW_ALT_BG = new Color(236, 240, 241);

    public byte[] generate(String reportTitle, List<Map<String, Object>> data) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A4.rotate(), 36, 36, 54, 36);
        try {
            PdfWriter.getInstance(doc, out);
            doc.open();

            // Title
            Paragraph title = new Paragraph(formatTitle(reportTitle), TITLE_FONT);
            title.setSpacingAfter(4);
            doc.add(title);

            Paragraph sub = new Paragraph(
                "Generated: " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")),
                SUB_FONT);
            sub.setSpacingAfter(12);
            doc.add(sub);

            if (data == null || data.isEmpty()) {
                doc.add(new Paragraph("No data available for this report.", CELL_FONT));
                return out.toByteArray();
            }

            String[] columns = data.get(0).keySet().toArray(new String[0]);
            PdfPTable table = new PdfPTable(columns.length);
            table.setWidthPercentage(100);

            // Header row
            for (String col : columns) {
                PdfPCell cell = new PdfPCell(
                    new Phrase(col.replace('_', ' ').toUpperCase(), HEADER_FONT));
                cell.setBackgroundColor(HEADER_BG);
                cell.setPadding(6);
                cell.setHorizontalAlignment(Element.ALIGN_CENTER);
                table.addCell(cell);
            }

            // Data rows
            int rowNum = 0;
            for (Map<String, Object> row : data) {
                Color bg = (rowNum % 2 == 1) ? ROW_ALT_BG : Color.WHITE;
                for (String col : columns) {
                    Object val = row.get(col);
                    PdfPCell cell = new PdfPCell(new Phrase(val != null ? val.toString() : "", CELL_FONT));
                    cell.setBackgroundColor(bg);
                    cell.setPadding(5);
                    table.addCell(cell);
                }
                rowNum++;
            }

            doc.add(table);
        } catch (DocumentException e) {
            throw new RuntimeException("Failed to generate PDF: " + e.getMessage(), e);
        } finally {
            if (doc.isOpen()) doc.close();
        }
        return out.toByteArray();
    }

    private String formatTitle(String key) {
        return key.replace('-', ' ')
            .substring(0, 1).toUpperCase() + key.replace('-', ' ').substring(1);
    }
}

