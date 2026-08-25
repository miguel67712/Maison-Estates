import { useParams } from 'react-router-dom'
import { PropertyForm } from '@/components/PropertyForm'

export default function EditPropertyPage() {
  const { id } = useParams<{ id: string }>()
  return <PropertyForm propertyId={id} />
}
