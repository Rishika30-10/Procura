package com.example.enterpriseprocurement.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "goods_receipt_items",
    uniqueConstraints = @UniqueConstraint(name = "uq_gri_receipt_item", columnNames = {"receipt_id", "po_item_id"}))
public class GoodsReceiptItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receipt_id", nullable = false)
    private GoodsReceipt goodsReceipt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "po_item_id", nullable = false)
    private PoItem poItem;

    @Column(name = "quantity_received", nullable = false)
    private Integer quantityReceived;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public GoodsReceipt getGoodsReceipt() { return goodsReceipt; }
    public void setGoodsReceipt(GoodsReceipt goodsReceipt) { this.goodsReceipt = goodsReceipt; }
    public PoItem getPoItem() { return poItem; }
    public void setPoItem(PoItem poItem) { this.poItem = poItem; }
    public Integer getQuantityReceived() { return quantityReceived; }
    public void setQuantityReceived(Integer quantityReceived) { this.quantityReceived = quantityReceived; }
}
