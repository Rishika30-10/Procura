export type Role =
  | 'EMPLOYEE'
  | 'MANAGER'
  | 'DEPT_HEAD'
  | 'FINANCE'
  | 'PROCUREMENT'
  | 'ADMIN'

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export type RequisitionStatus =
  | 'DRAFT'
  | 'IN_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'PO_CREATED'

export type PoStatus =
  | 'CREATED'
  | 'SENT_TO_SUPPLIER'
  | 'ACKNOWLEDGED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'CLOSED'
  | 'CANCELLED'

export type SupplierStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'BLACKLISTED'
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
export type StepStatus = 'WAITING' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'SKIPPED'

/** Spring Data page envelope returned inside `data`. */
export interface Page<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface UserRef {
  userId: number
  fullName: string
  email: string
}

export interface DepartmentRef {
  departmentId: number
  name: string
}

export interface RoleResponse {
  roleId: number
  roleName: Role
  description?: string | null
  createdAt?: string
}

export interface UserResponse {
  userId: number
  email: string
  fullName: string
  status: UserStatus
  department: DepartmentRef | null
  manager: UserRef | null
  roles: Role[]
  createdAt?: string
  updatedAt?: string | null
}

export interface Department {
  departmentId: number
  name: string
  budgetLimit: number | null
  isActive: boolean
  headUser: UserRef | null
  createdAt?: string
  updatedAt?: string | null
}

export interface Category {
  categoryId: number
  name: string
  description?: string | null
  parentCategoryId: number | null
  createdAt?: string
  updatedAt?: string | null
}

export interface Item {
  itemId: number
  name: string
  unit: string
  standardPrice: number
  isActive: boolean
  category: Category | null
  createdAt?: string
  updatedAt?: string | null
}

export interface ApprovalLevel {
  levelId?: number
  levelNo: number
  approverRole: Role
}

export interface ApprovalRule {
  ruleId: number
  name: string
  minAmount: number
  maxAmount: number | null
  department: DepartmentRef | null
  category: Category | null
  isActive: boolean
  levels: ApprovalLevel[]
  createdAt?: string
  updatedAt?: string | null
}

export interface Supplier {
  supplierId: number
  name: string
  contactPerson: string | null
  email: string | null
  phone: string | null
  address: string | null
  taxId: string | null
  status: SupplierStatus
  rating: number | null
  registeredOn?: string | null
  categories: Category[]
  createdAt?: string
  updatedAt?: string | null
}

export interface SupplierDocument {
  docId: number
  supplierId: number
  docType: string
  fileName: string
  filePath?: string
  isVerified: boolean
  expiryDate: string | null
  createdAt?: string
}

/** The backend does not document this payload, so rows are rendered generically. */
export type SupplierPerformance = Record<string, unknown>

export interface RequisitionItem {
  prItemId: number
  masterItemId: number | null
  itemDescription: string
  quantity: number
  unitOfMeasure: string
  estimatedUnitPrice: number
  lineTotal: number
  category: Category | null
  createdAt?: string
}

export interface ApprovalStep {
  stepId: number
  levelNo: number
  approverRole: Role
  approver: UserRef | null
  status: StepStatus
  comments: string | null
  dueDate: string | null
  actedAt: string | null
  overdue: boolean
}

export interface Requisition {
  prId: number
  prNumber: string
  title: string
  justification: string
  status: RequisitionStatus
  priority: Priority
  requester: UserRef
  department: DepartmentRef
  requiredByDate: string
  totalAmount: number
  currentLevel: number
  approvalRuleId: number | null
  createdAt: string
  updatedAt: string | null
  items: RequisitionItem[]
  approvalSteps: ApprovalStep[]
}

export interface RequisitionInput {
  title: string
  justification: string
  priority: Priority
  requiredByDate: string
  items: Array<{
    itemId?: number | null
    itemDescription: string
    quantity: number
    estimatedUnitPrice: number
  }>
}

export interface PoItem {
  poItemId: number
  prItemId: number
  itemDescription: string
  quantityOrdered: number
  unitOfMeasure: string
  unitPrice: number
  lineTotal: number
  quantityReceived: number
  createdAt?: string
}

export interface PoStatusHistory {
  historyId: number
  fromStatus: PoStatus | null
  toStatus: PoStatus
  remarks: string | null
  changedBy: UserRef | null
  createdAt: string
}

export interface PurchaseOrder {
  poId: number
  poNumber: string
  prId: number
  prNumber: string
  supplier: { supplierId: number; name: string; status?: SupplierStatus }
  createdBy: UserRef | null
  status: PoStatus
  orderDate: string
  expectedDeliveryDate: string | null
  totalAmount: number
  paymentTerms: string | null
  deliveryAddress: string | null
  notes: string | null
  sentAt: string | null
  acknowledgedAt: string | null
  closedAt: string | null
  cancelReason: string | null
  createdAt: string
  updatedAt: string | null
  items: PoItem[]
  statusHistory: PoStatusHistory[]
}

export interface GoodsReceiptItem {
  grItemId: number
  poItemId: number
  quantityReceived: number
  createdAt?: string
}

export interface GoodsReceipt {
  receiptId: number
  receiptNumber: string
  poId: number
  poNumber: string
  receivedDate: string
  receivedBy: UserRef | null
  deliveryNoteNo: string | null
  remarks: string | null
  createdAt?: string
  items: GoodsReceiptItem[]
}

export interface Notification {
  notificationId: number
  message: string
  entityName: string | null
  entityId: number | null
  isRead: boolean
  createdAt: string
}

export interface DashboardSummary {
  draftRequisitions: number
  requisitionsInApproval: number
  approvedAwaitingPo: number
  rejectedRequisitions: number
  pendingApprovals: number
  overdueApprovals: number
  openPurchaseOrders: number
  latePurchaseOrders: number
  totalCommittedSpend: number
  committedSpend: number
  activeSuppliers: number
  raw?: Record<string, unknown>
}

export type ReportRow = Record<string, string | number | boolean | null>

export interface LoginResponse {
  userId: number
  email: string
  fullName: string
  roles: Role[]
  message?: string
}
