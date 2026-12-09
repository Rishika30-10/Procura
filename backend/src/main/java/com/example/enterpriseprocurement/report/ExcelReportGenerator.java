package com.example.enterpriseprocurement.report;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.*;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/**
 * Generates Excel (.xlsx) reports from tabular data using Apache POI.
 */
@Component
public class ExcelReportGenerator {

    public byte[] generate(String reportTitle, List<Map<String, Object>> data) {
        try (XSSFWorkbook workbook = new XSSFWorkbook()) {
            String sheetName = reportTitle.length() > 31 ? reportTitle.substring(0, 31) : reportTitle;
            XSSFSheet sheet = workbook.createSheet(sheetName);

            // Styles
            XSSFCellStyle headerStyle = createHeaderStyle(workbook);
            XSSFCellStyle altRowStyle = createAltRowStyle(workbook);
            XSSFCellStyle titleStyle  = createTitleStyle(workbook);

            int rowIdx = 0;

            // Title row
            Row titleRow = sheet.createRow(rowIdx++);
            Cell titleCell = titleRow.createCell(0);
            titleCell.setCellValue(reportTitle + " — Generated: " +
                LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm")));
            titleCell.setCellStyle(titleStyle);
            rowIdx++; // blank row

            if (data == null || data.isEmpty()) {
                sheet.createRow(rowIdx).createCell(0).setCellValue("No data available.");
            } else {
                String[] columns = data.get(0).keySet().toArray(new String[0]);

                // Header row
                Row headerRow = sheet.createRow(rowIdx++);
                for (int i = 0; i < columns.length; i++) {
                    Cell cell = headerRow.createCell(i);
                    cell.setCellValue(columns[i].replace('_', ' ').toUpperCase());
                    cell.setCellStyle(headerStyle);
                }

                // Data rows
                int dataRowNum = 0;
                for (Map<String, Object> row : data) {
                    Row dataRow = sheet.createRow(rowIdx++);
                    for (int i = 0; i < columns.length; i++) {
                        Cell cell = dataRow.createCell(i);
                        Object val = row.get(columns[i]);
                        if (val instanceof Number) {
                            cell.setCellValue(((Number) val).doubleValue());
                        } else {
                            cell.setCellValue(val != null ? val.toString() : "");
                        }
                        if (dataRowNum % 2 == 1) {
                            cell.setCellStyle(altRowStyle);
                        }
                    }
                    dataRowNum++;
                }

                // Auto-size all columns
                for (int i = 0; i < columns.length; i++) {
                    sheet.autoSizeColumn(i);
                }
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Failed to generate Excel report: " + e.getMessage(), e);
        }
    }

    private XSSFCellStyle createHeaderStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        style.setFont(font);
        style.setFillForegroundColor(new XSSFColor(new byte[]{(byte)44,(byte)62,(byte)80}, null));
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setBorderBottom(BorderStyle.THIN);
        return style;
    }

    private XSSFCellStyle createAltRowStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        style.setFillForegroundColor(new XSSFColor(new byte[]{(byte)236,(byte)240,(byte)241}, null));
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }

    private XSSFCellStyle createTitleStyle(XSSFWorkbook wb) {
        XSSFCellStyle style = wb.createCellStyle();
        XSSFFont font = wb.createFont();
        font.setBold(true);
        font.setFontHeightInPoints((short) 13);
        style.setFont(font);
        return style;
    }
}

