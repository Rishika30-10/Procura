import { useParams } from 'react-router-dom'
import { ApprovalDetail } from '../../components/ApprovalDetail'
import { useDocumentTitle } from '../../lib/hooks'

export default function FinanceApprovalDetail() {
  const { prId } = useParams<{ prId: string }>()
  useDocumentTitle('Budget approval')

  if (!prId) return null
  return <ApprovalDetail prId={prId} backTo="/finance/approvals" backLabel="Budget approvals" />
}
