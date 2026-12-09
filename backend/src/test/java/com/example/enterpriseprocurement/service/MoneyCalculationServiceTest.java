package com.example.enterpriseprocurement.service;

import com.example.enterpriseprocurement.entity.PoItem;
import com.example.enterpriseprocurement.entity.RequisitionItem;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Unit tests for MoneyCalculationService.
 * Verifies precision, rounding (HALF_UP), null-safety, and aggregation.
 */
@DisplayName("MoneyCalculationService")
class MoneyCalculationServiceTest {

    private MoneyCalculationService service;

    @BeforeEach
    void setUp() {
        service = new MoneyCalculationService();
    }

    // ─── calculateLineTotal ───────────────────────────────────────────────────

    @Nested
    @DisplayName("calculateLineTotal")
    class CalculateLineTotal {

        @Test
        @DisplayName("multiplies quantity by unit price and rounds to 2dp")
        void normalCalculation() {
            BigDecimal qty = new BigDecimal("3");
            BigDecimal price = new BigDecimal("12.50");
            BigDecimal result = service.calculateLineTotal(qty, price);
            assertThat(result).isEqualByComparingTo("37.50");
            assertThat(result.scale()).isEqualTo(2);
        }

        @Test
        @DisplayName("rounds HALF_UP at third decimal place")
        void roundsHalfUp() {
            // 3 * 1.335 = 4.005 → rounds to 4.01
            BigDecimal qty = new BigDecimal("3");
            BigDecimal price = new BigDecimal("1.335");
            BigDecimal result = service.calculateLineTotal(qty, price);
            assertThat(result).isEqualByComparingTo("4.01");
        }

        @Test
        @DisplayName("rounds down when third decimal is 4")
        void roundsDown() {
            // 3 * 1.334 = 4.002 → rounds to 4.00
            BigDecimal qty = new BigDecimal("3");
            BigDecimal price = new BigDecimal("1.334");
            BigDecimal result = service.calculateLineTotal(qty, price);
            assertThat(result).isEqualByComparingTo("4.00");
        }

        @Test
        @DisplayName("returns zero when quantity is null")
        void nullQuantityReturnsZero() {
            BigDecimal result = service.calculateLineTotal(null, new BigDecimal("10.00"));
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
            assertThat(result.scale()).isEqualTo(2);
        }

        @Test
        @DisplayName("returns zero when unit price is null")
        void nullPriceReturnsZero() {
            BigDecimal result = service.calculateLineTotal(new BigDecimal("5"), null);
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
            assertThat(result.scale()).isEqualTo(2);
        }

        @Test
        @DisplayName("returns zero when both arguments are null")
        void bothNullReturnsZero() {
            BigDecimal result = service.calculateLineTotal(null, null);
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }

        @Test
        @DisplayName("handles fractional quantities correctly")
        void fractionalQuantity() {
            BigDecimal qty = new BigDecimal("1.5");
            BigDecimal price = new BigDecimal("100.00");
            BigDecimal result = service.calculateLineTotal(qty, price);
            assertThat(result).isEqualByComparingTo("150.00");
        }

        @Test
        @DisplayName("handles large amounts correctly")
        void largeAmount() {
            BigDecimal qty = new BigDecimal("1000");
            BigDecimal price = new BigDecimal("9999.99");
            BigDecimal result = service.calculateLineTotal(qty, price);
            assertThat(result).isEqualByComparingTo("9999990.00");
        }

        @Test
        @DisplayName("handles zero quantity returning zero")
        void zeroQuantity() {
            BigDecimal result = service.calculateLineTotal(BigDecimal.ZERO, new BigDecimal("50.00"));
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }
    }

    // ─── calculateRequisitionTotal ────────────────────────────────────────────

    @Nested
    @DisplayName("calculateRequisitionTotal")
    class CalculateRequisitionTotal {

        @Test
        @DisplayName("sums line totals of all requisition items")
        void sumsLineTotals() {
            RequisitionItem item1 = makeRequisitionItem("100.00");
            RequisitionItem item2 = makeRequisitionItem("250.50");
            RequisitionItem item3 = makeRequisitionItem("49.50");

            BigDecimal result = service.calculateRequisitionTotal(List.of(item1, item2, item3));
            assertThat(result).isEqualByComparingTo("400.00");
        }

        @Test
        @DisplayName("returns zero for empty list")
        void emptyListReturnsZero() {
            BigDecimal result = service.calculateRequisitionTotal(Collections.emptyList());
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
            assertThat(result.scale()).isEqualTo(2);
        }

        @Test
        @DisplayName("returns zero for null list")
        void nullListReturnsZero() {
            BigDecimal result = service.calculateRequisitionTotal(null);
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }

        @Test
        @DisplayName("handles single item correctly")
        void singleItem() {
            RequisitionItem item = makeRequisitionItem("1234.56");
            BigDecimal result = service.calculateRequisitionTotal(List.of(item));
            assertThat(result).isEqualByComparingTo("1234.56");
        }

        @Test
        @DisplayName("result has scale of 2")
        void resultScaleIsTwo() {
            RequisitionItem item = makeRequisitionItem("10.00");
            BigDecimal result = service.calculateRequisitionTotal(List.of(item));
            assertThat(result.scale()).isEqualTo(2);
        }
    }

    // ─── calculatePoTotal ─────────────────────────────────────────────────────

    @Nested
    @DisplayName("calculatePoTotal")
    class CalculatePoTotal {

        @Test
        @DisplayName("sums line totals of all PO items")
        void sumsLineTotals() {
            PoItem item1 = makePoItem("500.00");
            PoItem item2 = makePoItem("1250.75");

            BigDecimal result = service.calculatePoTotal(List.of(item1, item2));
            assertThat(result).isEqualByComparingTo("1750.75");
        }

        @Test
        @DisplayName("returns zero for empty list")
        void emptyListReturnsZero() {
            BigDecimal result = service.calculatePoTotal(Collections.emptyList());
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }

        @Test
        @DisplayName("returns zero for null list")
        void nullListReturnsZero() {
            BigDecimal result = service.calculatePoTotal(null);
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }
    }

    // ─── roundMoney ───────────────────────────────────────────────────────────

    @Nested
    @DisplayName("roundMoney")
    class RoundMoney {

        @Test
        @DisplayName("rounds to 2dp HALF_UP")
        void roundsCorrectly() {
            BigDecimal result = service.roundMoney(new BigDecimal("3.145"));
            assertThat(result).isEqualByComparingTo("3.15");
        }

        @Test
        @DisplayName("does not change already-rounded value")
        void noChangeForRounded() {
            BigDecimal result = service.roundMoney(new BigDecimal("100.00"));
            assertThat(result).isEqualByComparingTo("100.00");
        }

        @Test
        @DisplayName("returns zero for null input")
        void nullReturnsZero() {
            BigDecimal result = service.roundMoney(null);
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }

        @Test
        @DisplayName("result always has scale of 2")
        void scaleIsAlwaysTwo() {
            assertThat(service.roundMoney(new BigDecimal("5")).scale()).isEqualTo(2);
            assertThat(service.roundMoney(new BigDecimal("5.1")).scale()).isEqualTo(2);
            assertThat(service.roundMoney(new BigDecimal("5.10")).scale()).isEqualTo(2);
            assertThat(service.roundMoney(new BigDecimal("5.123")).scale()).isEqualTo(2);
        }
    }

    // ─── sumLineTotals ────────────────────────────────────────────────────────

    @Nested
    @DisplayName("sumLineTotals")
    class SumLineTotals {

        @Test
        @DisplayName("sums a list of BigDecimal line totals")
        void sumsCorrectly() {
            List<BigDecimal> totals = List.of(
                new BigDecimal("100.00"),
                new BigDecimal("250.50"),
                new BigDecimal("49.50")
            );
            BigDecimal result = service.sumLineTotals(totals);
            assertThat(result).isEqualByComparingTo("400.00");
            assertThat(result.scale()).isEqualTo(2);
        }

        @Test
        @DisplayName("returns zero for empty list")
        void emptyListReturnsZero() {
            BigDecimal result = service.sumLineTotals(Collections.emptyList());
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }

        @Test
        @DisplayName("returns zero for null list")
        void nullListReturnsZero() {
            BigDecimal result = service.sumLineTotals(null);
            assertThat(result).isEqualByComparingTo(BigDecimal.ZERO);
        }

        @Test
        @DisplayName("skips null entries in list")
        void skipsNullEntries() {
            List<BigDecimal> totals = new java.util.ArrayList<>();
            totals.add(new BigDecimal("100.00"));
            totals.add(null);
            totals.add(new BigDecimal("50.00"));
            BigDecimal result = service.sumLineTotals(totals);
            assertThat(result).isEqualByComparingTo("150.00");
        }
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    private RequisitionItem makeRequisitionItem(String lineTotal) {
        RequisitionItem item = new RequisitionItem();
        item.setLineTotal(new BigDecimal(lineTotal));
        return item;
    }

    private PoItem makePoItem(String lineTotal) {
        PoItem item = new PoItem();
        item.setLineTotal(new BigDecimal(lineTotal));
        return item;
    }
}

