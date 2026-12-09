import { useParams } from 'react-router-dom'
import { PoDetail } from '../../components/PoDetail'
import { useDocumentTitle } from '../../lib/hooks'

export default function PoDetailPage() {
  const { poId } = useParams<{ poId: string }>()
  useDocumentTitle('Purchase order')

  if (!poId) return null
  return <PoDetail poId={poId} />
}
