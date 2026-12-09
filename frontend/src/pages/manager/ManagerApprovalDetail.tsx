import { useParams } from 'react-router-dom'
import { ApprovalDetail } from '../../components/ApprovalDetail'
import { useDocumentTitle } from '../../lib/hooks'

export default function ManagerApprovalDetail() {
  const { prId } = useParams<{ prId: string }>()
  useDocumentTitle('Approval detail')

  if (!prId) return null
  return <ApprovalDetail prId={prId} backTo="/manager/approvals" backLabel="Pending approvals" />
}
