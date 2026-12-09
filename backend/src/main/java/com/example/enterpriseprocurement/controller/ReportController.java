package com.example.enterpriseprocurement.controller;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import com.example.enterpriseprocurement.common.response.ApiResponse;
import com.example.enterpriseprocurement.entity.User;
import com.example.enterpriseprocurement.exception.BusinessException;
import com.example.enterpriseprocurement.report.ExcelReportGenerator;
import com.example.enterpriseprocurement.report.PdfReportGenerator;
import com.example.enterpriseprocurement.service.CurrentUserService;
import com.example.enterpriseprocurement.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/reports")
@Tag(name = "Reports", description = "Tabular and exportable procurement analytics reports")
public class ReportController {

    private final ReportService reportService;
    private final PdfReportGenerator pdfGenerator;
    private final ExcelReportGenerator excelGenerator;
    private final CurrentUserService currentUserService;

    public ReportController(
        ReportService reportService,
        PdfReportGenerator pdfGenerator,
        ExcelReportGenerator excelGenerator,
        CurrentUserService currentUserService
    ) {
        this.reportService = reportService;
        this.pdfGenerator = pdfGenerator;
        this.excelGenerator = excelGenerator;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/available")
    @Operation(summary = "List available report types")
    public ResponseEntity<ApiResponse<Set<String>>> availableReports() {
        currentUserService.currentUser();
        return ResponseEntity.ok(ApiResponse.ok(AppConstants.VALID_REPORT_TYPES));
    }

    @GetMapping("/{reportType}")
    @Operation(summary = "Get report data as JSON (FINANCE, ADMIN, PROCUREMENT; DEPT_HEAD: own department spend)")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getReport(
        @PathVariable String reportType,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        User actor = currentUserService.currentUser();
        LocalDate resolvedFrom = from != null ? from : LocalDate.now().minusMonths(3);
        LocalDate resolvedTo   = to   != null ? to   : LocalDate.now();
        return ResponseEntity.ok(ApiResponse.ok(
            reportService.getReport(reportType, resolvedFrom, resolvedTo, actor)));
    }

    @GetMapping("/{reportType}/export")
    @Operation(summary = "Export a report with ?format=pdf or ?format=excel")
    public ResponseEntity<byte[]> export(
        @PathVariable String reportType,
        @RequestParam(defaultValue = "pdf") String format,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        User actor = currentUserService.currentUser();
        if (!AppConstants.VALID_EXPORT_FORMATS.contains(format.toLowerCase())) {
            throw new BusinessException("INVALID_FORMAT",
                "Unsupported export format '" + format + "'. Allowed: " + AppConstants.VALID_EXPORT_FORMATS);
        }
        LocalDate resolvedFrom = from != null ? from : LocalDate.now().minusMonths(3);
        LocalDate resolvedTo   = to   != null ? to   : LocalDate.now();
        List<Map<String, Object>> data =
            reportService.getReport(reportType, resolvedFrom, resolvedTo, actor);

        if ("excel".equalsIgnoreCase(format)) {
            byte[] excel = excelGenerator.generate(reportType, data);
            return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment().filename(reportType + ".xlsx").build().toString())
                .contentType(MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(excel);
        }

        byte[] pdf = pdfGenerator.generate(reportType, data);
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.attachment().filename(reportType + ".pdf").build().toString())
            .contentType(MediaType.APPLICATION_PDF)
            .body(pdf);
    }

    @GetMapping("/{reportType}/export/pdf")
    @Operation(summary = "Export report as PDF (legacy path)")
    public ResponseEntity<byte[]> exportPdf(
        @PathVariable String reportType,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return export(reportType, "pdf", from, to);
    }

    @GetMapping("/{reportType}/export/excel")
    @Operation(summary = "Export report as Excel (legacy path)")
    public ResponseEntity<byte[]> exportExcel(
        @PathVariable String reportType,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return export(reportType, "excel", from, to);
    }

    @GetMapping("/po-tracking/{poId}")
    @Operation(summary = "PO tracking timeline data")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getPoTracking(@PathVariable Long poId) {
        currentUserService.requireAnyRole(AppConstants.ROLE_ADMIN, AppConstants.ROLE_PROCUREMENT,
            AppConstants.ROLE_FINANCE);
        return ResponseEntity.ok(ApiResponse.ok(reportService.getPoTracking(poId)));
    }
}
