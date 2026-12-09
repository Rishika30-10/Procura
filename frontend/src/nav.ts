import type { Role } from './api/types'

export interface NavItem {
  to: string
  label: string
}

export interface NavGroup {
  title?: string
  items: NavItem[]
}

export const ROLE_LABEL: Record<Role, string> = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  DEPT_HEAD: 'Department Head',
  FINANCE: 'Finance',
  PROCUREMENT: 'Procurement',
  ADMIN: 'Administrator',
}

export const ROLE_HOME: Record<Role, string> = {
  EMPLOYEE: '/employee/dashboard',
  MANAGER: '/manager/dashboard',
  DEPT_HEAD: '/department-head/dashboard',
  FINANCE: '/finance/dashboard',
  PROCUREMENT: '/procurement/dashboard',
  ADMIN: '/admin/dashboard',
}

const shared: NavItem[] = [
  { to: '/notifications', label: 'Notifications' },
  { to: '/profile', label: 'Profile' },
]

/** One sidebar per role; a multi-role user switches workspace instead of merging. */
export const NAV: Record<Role, NavGroup[]> = {
  ADMIN: [
    {
      items: [
        { to: '/admin/dashboard', label: 'Dashboard' },
        { to: '/admin/users', label: 'Users' },
        { to: '/admin/roles', label: 'Roles' },
        { to: '/admin/departments', label: 'Departments' },
        { to: '/admin/categories', label: 'Categories' },
        { to: '/admin/items', label: 'Items' },
        { to: '/admin/suppliers', label: 'Suppliers' },
        { to: '/admin/approval-rules', label: 'Approval Rules' },
        { to: '/admin/reports', label: 'Reports' },
      ],
    },
    { title: 'Account', items: shared },
  ],
  EMPLOYEE: [
    {
      items: [
        { to: '/employee/dashboard', label: 'Dashboard' },
        { to: '/employee/items', label: 'Browse Items' },
        { to: '/employee/requisitions/create', label: 'Create Requisition' },
        { to: '/employee/requisitions', label: 'My Requisitions' },
      ],
    },
    { title: 'Account', items: shared },
  ],
  MANAGER: [
    {
      items: [
        { to: '/manager/dashboard', label: 'Dashboard' },
        { to: '/manager/approvals', label: 'Pending Approvals' },
        { to: '/manager/history', label: 'Approval History' },
        { to: '/manager/team', label: 'Team Requisitions' },
      ],
    },
    { title: 'Account', items: shared },
  ],
  DEPT_HEAD: [
    {
      items: [
        { to: '/department-head/dashboard', label: 'Dashboard' },
        { to: '/department-head/approvals', label: 'Department Approvals' },
        { to: '/department-head/history', label: 'Approval History' },
        { to: '/department-head/requisitions', label: 'Department Requisitions' },
        { to: '/department-head/reports', label: 'Department Spend' },
      ],
    },
    { title: 'Account', items: shared },
  ],
  FINANCE: [
    {
      items: [
        { to: '/finance/dashboard', label: 'Dashboard' },
        { to: '/finance/approvals', label: 'Budget Approvals' },
        { to: '/finance/history', label: 'Approval History' },
        { to: '/finance/spend-analysis', label: 'Spend Overview' },
        { to: '/finance/budget-variance', label: 'Budget Variance' },
        { to: '/finance/reports', label: 'Reports' },
      ],
    },
    { title: 'Account', items: shared },
  ],
  PROCUREMENT: [
    {
      items: [
        { to: '/procurement/dashboard', label: 'Dashboard' },
        { to: '/procurement/suppliers', label: 'Supplier Directory' },
        { to: '/procurement/requisitions/approved', label: 'Approved Requisitions' },
        { to: '/procurement/purchase-orders', label: 'Purchase Orders' },
        { to: '/procurement/goods-receipts', label: 'Goods Receipts' },
        { to: '/procurement/reports', label: 'Reports' },
      ],
    },
    { title: 'Account', items: shared },
  ],
}

const PREFIX_ROLE: Array<[string, Role]> = [
  ['/admin/', 'ADMIN'],
  ['/employee/', 'EMPLOYEE'],
  ['/manager/', 'MANAGER'],
  ['/department-head/', 'DEPT_HEAD'],
  ['/finance/', 'FINANCE'],
  ['/procurement/', 'PROCUREMENT'],
]

export function roleFromPath(pathname: string): Role | null {
  const match = PREFIX_ROLE.find(([prefix]) => pathname.startsWith(prefix))
  return match ? match[1] : null
}
