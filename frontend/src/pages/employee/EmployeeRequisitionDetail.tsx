import { useParams } from 'react-router-dom'
import { RequisitionDetail } from '../../components/RequisitionDetail'
import { useDocumentTitle } from '../../lib/hooks'

export default function EmployeeRequisitionDetail() {
  const { prId } = useParams<{ prId: string }>()
  useDocumentTitle('Requisition detail')

  if (!prId) return null
  return <RequisitionDetail prId={prId} backTo="/employee/requisitions" backLabel="My requisitions" />
}
