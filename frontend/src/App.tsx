import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/session'
import { ToastProvider } from './components/Toast'
import Layout from './components/Layout'
import { RequireAuth, RoleGate } from './components/guards'
import { ROLE_HOME } from './nav'
import SignIn from './pages/SignIn'
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
import NotFound from './pages/shared/NotFound'

import AdminDashboard from './pages/admin/AdminDashboard'
import UsersPage from './pages/admin/UsersPage'
import RolesPage from './pages/admin/RolesPage'
import DepartmentsPage from './pages/admin/DepartmentsPage'
import CategoriesPage from './pages/admin/CategoriesPage'
import ItemsPage from './pages/admin/ItemsPage'
import ApprovalRulesPage from './pages/admin/ApprovalRulesPage'
import AdminReportsPage from './pages/admin/AdminReportsPage'

import EmployeeDashboard from './pages/employee/EmployeeDashboard'
import BrowseItemsPage from './pages/employee/BrowseItemsPage'
import CreateRequisitionPage from './pages/employee/CreateRequisitionPage'
import MyRequisitionsPage from './pages/employee/MyRequisitionsPage'
import EmployeeRequisitionDetail from './pages/employee/EmployeeRequisitionDetail'

import ManagerDashboard from './pages/manager/ManagerDashboard'
import PendingApprovalsPage from './pages/manager/PendingApprovalsPage'
import ApprovalHistoryPage from './pages/manager/ApprovalHistoryPage'
import TeamRequisitionsPage from './pages/manager/TeamRequisitionsPage'
import ManagerApprovalDetail from './pages/manager/ManagerApprovalDetail'

import DeptDashboard from './pages/departmentHead/DeptDashboard'
import DeptApprovalsPage from './pages/departmentHead/DeptApprovalsPage'
import DeptHistoryPage from './pages/departmentHead/DeptHistoryPage'
import DeptRequisitionsPage from './pages/departmentHead/DeptRequisitionsPage'
import DeptReportsPage from './pages/departmentHead/DeptReportsPage'
import DeptRequisitionDetail from './pages/departmentHead/DeptRequisitionDetail'

import FinanceDashboard from './pages/finance/FinanceDashboard'
import FinanceApprovalsPage from './pages/finance/FinanceApprovalsPage'
import FinanceHistoryPage from './pages/finance/FinanceHistoryPage'
import SpendAnalysisPage from './pages/finance/SpendAnalysisPage'
import BudgetVariancePage from './pages/finance/BudgetVariancePage'
import FinanceReportsPage from './pages/finance/FinanceReportsPage'
import FinanceApprovalDetail from './pages/finance/FinanceApprovalDetail'

import ProcurementDashboard from './pages/procurement/ProcurementDashboard'
import SuppliersPage from './pages/procurement/SuppliersPage'
import SupplierCreatePage from './pages/procurement/SupplierCreatePage'
import SupplierDetailPage from './pages/procurement/SupplierDetailPage'
import ApprovedRequisitionsPage from './pages/procurement/ApprovedRequisitionsPage'
import PurchaseOrdersPage from './pages/procurement/PurchaseOrdersPage'
import PoCreatePage from './pages/procurement/PoCreatePage'
import PoDetailPage from './pages/procurement/PoDetailPage'
import PoReceiptsPage from './pages/procurement/PoReceiptsPage'
import GoodsReceiptsPage from './pages/procurement/GoodsReceiptsPage'
import ProcurementReportsPage from './pages/procurement/ProcurementReportsPage'

function HomeRedirect() {
  const { activeRole } = useAuth()
  return <Navigate to={activeRole ? ROLE_HOME[activeRole] : '/signin'} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/signin" element={<SignIn />} />

            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route index element={<HomeRedirect />} />
                <Route path="profile" element={<Profile />} />
                <Route path="notifications" element={<Notifications />} />

                <Route element={<RoleGate role="ADMIN" />}>
                  <Route path="admin/dashboard" element={<AdminDashboard />} />
                  <Route path="admin/users" element={<UsersPage />} />
                  <Route path="admin/roles" element={<RolesPage />} />
                  <Route path="admin/departments" element={<DepartmentsPage />} />
                  <Route path="admin/categories" element={<CategoriesPage />} />
                  <Route path="admin/items" element={<ItemsPage />} />
                  <Route path="admin/suppliers" element={<SuppliersPage basePath="/admin/suppliers" />} />
                  <Route
                    path="admin/suppliers/create"
                    element={<SupplierCreatePage basePath="/admin/suppliers" />}
                  />
                  <Route
                    path="admin/suppliers/:supplierId"
                    element={<SupplierDetailPage basePath="/admin/suppliers" />}
                  />
                  <Route path="admin/approval-rules" element={<ApprovalRulesPage />} />
                  <Route path="admin/reports" element={<AdminReportsPage />} />
                </Route>

                <Route element={<RoleGate role="EMPLOYEE" />}>
                  <Route path="employee/dashboard" element={<EmployeeDashboard />} />
                  <Route path="employee/items" element={<BrowseItemsPage />} />
                  <Route path="employee/requisitions" element={<MyRequisitionsPage />} />
                  <Route path="employee/requisitions/create" element={<CreateRequisitionPage />} />
                  <Route path="employee/requisitions/:prId" element={<EmployeeRequisitionDetail />} />
                </Route>

                <Route element={<RoleGate role="MANAGER" />}>
                  <Route path="manager/dashboard" element={<ManagerDashboard />} />
                  <Route path="manager/approvals" element={<PendingApprovalsPage />} />
                  <Route path="manager/approvals/:prId" element={<ManagerApprovalDetail />} />
                  <Route path="manager/history" element={<ApprovalHistoryPage />} />
                  <Route path="manager/team" element={<TeamRequisitionsPage />} />
                </Route>

                <Route element={<RoleGate role="DEPT_HEAD" />}>
                  <Route path="department-head/dashboard" element={<DeptDashboard />} />
                  <Route path="department-head/approvals" element={<DeptApprovalsPage />} />
                  <Route path="department-head/approvals/:prId" element={<DeptRequisitionDetail />} />
                  <Route path="department-head/history" element={<DeptHistoryPage />} />
                  <Route path="department-head/requisitions" element={<DeptRequisitionsPage />} />
                  <Route path="department-head/requisitions/:prId" element={<DeptRequisitionDetail />} />
                  <Route path="department-head/reports" element={<DeptReportsPage />} />
                </Route>

                <Route element={<RoleGate role="FINANCE" />}>
                  <Route path="finance/dashboard" element={<FinanceDashboard />} />
                  <Route path="finance/approvals" element={<FinanceApprovalsPage />} />
                  <Route path="finance/approvals/:prId" element={<FinanceApprovalDetail />} />
                  <Route path="finance/history" element={<FinanceHistoryPage />} />
                  <Route path="finance/spend-analysis" element={<SpendAnalysisPage />} />
                  <Route path="finance/budget-variance" element={<BudgetVariancePage />} />
                  <Route path="finance/reports" element={<FinanceReportsPage />} />
                </Route>

                <Route element={<RoleGate role="PROCUREMENT" />}>
                  <Route path="procurement/dashboard" element={<ProcurementDashboard />} />
                  <Route path="procurement/suppliers" element={<SuppliersPage basePath="/procurement/suppliers" />} />
                  <Route path="procurement/suppliers/create" element={<SupplierCreatePage />} />
                  <Route
                    path="procurement/suppliers/:supplierId"
                    element={<SupplierDetailPage basePath="/procurement/suppliers" />}
                  />
                  <Route path="procurement/requisitions/approved" element={<ApprovedRequisitionsPage />} />
                  <Route path="procurement/purchase-orders" element={<PurchaseOrdersPage />} />
                  <Route path="procurement/purchase-orders/create" element={<PoCreatePage />} />
                  <Route path="procurement/purchase-orders/:poId" element={<PoDetailPage />} />
                  <Route path="procurement/purchase-orders/:poId/receipts" element={<PoReceiptsPage />} />
                  <Route path="procurement/goods-receipts" element={<GoodsReceiptsPage />} />
                  <Route path="procurement/reports" element={<ProcurementReportsPage />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Route>
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
