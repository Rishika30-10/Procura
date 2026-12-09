package com.example.enterpriseprocurement.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "supplier_performance")
public class SupplierPerformance extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "perf_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "po_id")
    private PurchaseOrder purchaseOrder;

    @Column(name = "on_time", nullable = false)
    private Boolean onTime = false;

    @Column(name = "delivery_delay_days")
    private Integer deliveryDelayDays;

    @Column(name = "quality_score", nullable = false)
    private Integer qualityScore;

    @Column(name = "compliance_score", nullable = false)
    private Integer complianceScore;

    @Column(name = "remarks", length = 300)
    private String remarks;

    @Column(name = "review_date", nullable = false)
    private LocalDate reviewDate = LocalDate.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Supplier getSupplier() { return supplier; }
    public void setSupplier(Supplier supplier) { this.supplier = supplier; }
    public PurchaseOrder getPurchaseOrder() { return purchaseOrder; }
    public void setPurchaseOrder(PurchaseOrder purchaseOrder) { this.purchaseOrder = purchaseOrder; }
    public Boolean getOnTime() { return onTime; }
    public void setOnTime(Boolean onTime) { this.onTime = onTime; }
    public Integer getDeliveryDelayDays() { return deliveryDelayDays; }
    public void setDeliveryDelayDays(Integer deliveryDelayDays) { this.deliveryDelayDays = deliveryDelayDays; }
    public Integer getQualityScore() { return qualityScore; }
    public void setQualityScore(Integer qualityScore) { this.qualityScore = qualityScore; }
    public Integer getComplianceScore() { return complianceScore; }
    public void setComplianceScore(Integer complianceScore) { this.complianceScore = complianceScore; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public LocalDate getReviewDate() { return reviewDate; }
    public void setReviewDate(LocalDate reviewDate) { this.reviewDate = reviewDate; }
}
