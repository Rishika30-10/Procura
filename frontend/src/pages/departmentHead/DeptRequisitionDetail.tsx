import { useParams } from 'react-router-dom'
import { ApprovalDetail } from '../../components/ApprovalDetail'
import { useDocumentTitle } from '../../lib/hooks'

export default function DeptRequisitionDetail() {
  const { prId } = useParams<{ prId: string }>()
  useDocumentTitle('Department requisition')

  if (!prId) return null
  return <ApprovalDetail prId={prId} backTo="/department-head/requisitions" backLabel="Department requisitions" />
}
