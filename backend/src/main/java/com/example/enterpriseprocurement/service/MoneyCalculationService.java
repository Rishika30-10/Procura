package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.entity.PoItem;
import com.example.enterpriseprocurement.entity.RequisitionItem;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/**
 * Centralized monetary calculation service.
 * All money calculations must go through this service to ensure consistent
 * precision, scale, and rounding (HALF_UP, 2 decimal places).
 *
 * Never trust frontend-submitted totals. Always recalculate on the backend.
 */
@Service
public class MoneyCalculationService {

    private static final int MONEY_SCALE = 2;
    private static final RoundingMode ROUNDING = RoundingMode.HALF_UP;

    /**
     * Calculates line total = quantity * unitPrice, rounded to 2dp HALF_UP.
     */
    public BigDecimal calculateLineTotal(BigDecimal quantity, BigDecimal unitPrice) {
        if (quantity == null || unitPrice == null) {
            return BigDecimal.ZERO.setScale(MONEY_SCALE, ROUNDING);
        }
        return quantity.multiply(unitPrice).setScale(MONEY_SCALE, ROUNDING);
    }

    /**
     * Calculates total for a purchase requisition from its items.
     */
    public BigDecimal calculateRequisitionTotal(List<RequisitionItem> items) {
        if (items == null || items.isEmpty()) {
            return BigDecimal.ZERO.setScale(MONEY_SCALE, ROUNDING);
        }
        return items.stream()
            .map(RequisitionItem::getLineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(MONEY_SCALE, ROUNDING);
    }

    /**
     * Calculates total for a purchase order from its items.
     */
    public BigDecimal calculatePoTotal(List<PoItem> items) {
        if (items == null || items.isEmpty()) {
            return BigDecimal.ZERO.setScale(MONEY_SCALE, ROUNDING);
        }
        return items.stream()
            .map(PoItem::getLineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(MONEY_SCALE, ROUNDING);
    }

    /**
     * Rounds any BigDecimal to monetary scale.
     */
    public BigDecimal roundMoney(BigDecimal amount) {
        if (amount == null) return BigDecimal.ZERO.setScale(MONEY_SCALE, ROUNDING);
        return amount.setScale(MONEY_SCALE, ROUNDING);
    }

    /**
     * Sums a list of BigDecimal line totals, rounded to 2dp HALF_UP.
     * Convenience method used by services that hold pre-calculated line totals.
     */
    public BigDecimal sumLineTotals(List<BigDecimal> lineTotals) {
        if (lineTotals == null || lineTotals.isEmpty()) {
            return BigDecimal.ZERO.setScale(MONEY_SCALE, ROUNDING);
        }
        return lineTotals.stream()
            .filter(v -> v != null)
            .reduce(BigDecimal.ZERO, BigDecimal::add)
            .setScale(MONEY_SCALE, ROUNDING);
    }
}
