package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.common.constants.AppConstants;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;

/**
 * Generates sequential document numbers using SQL Server sequences.
 * Format: {PREFIX}-{YEAR}-{SEQ:05d}  e.g. PR-2026-00001
 *
 * Uses NEXT VALUE FOR on dbo.pr_number_seq / po_number_seq / gr_number_seq.
 * Never uses random numbers or timestamps.
 */
@Service
public class DocumentNumberService {

    private static final Logger log = LoggerFactory.getLogger(DocumentNumberService.class);

    private final JdbcTemplate jdbcTemplate;

    public DocumentNumberService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Generates the next purchase requisition number.
     * Example: PR-2026-00001
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public String nextPrNumber() {
        return generateNumber(AppConstants.PR_NUMBER_PREFIX, AppConstants.PR_SEQUENCE);
    }

    /**
     * Generates the next purchase order number.
     * Example: PO-2026-00001
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public String nextPoNumber() {
        return generateNumber(AppConstants.PO_NUMBER_PREFIX, AppConstants.PO_SEQUENCE);
    }

    /**
     * Generates the next goods receipt number.
     * Example: GR-2026-00001
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public String nextGrNumber() {
        return generateNumber(AppConstants.GR_NUMBER_PREFIX, AppConstants.GR_SEQUENCE);
    }

    private String generateNumber(String prefix, String sequenceName) {
        Long seqValue = jdbcTemplate.queryForObject(
            "SELECT NEXT VALUE FOR " + sequenceName,
            Long.class
        );
        int year = Year.now().getValue();
        String number = String.format("%s-%d-%05d", prefix, year, seqValue);
        log.debug("Generated document number: {}", number);
        return number;
    }
}
