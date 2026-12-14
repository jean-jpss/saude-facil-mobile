import { useLocalSearchParams } from 'expo-router'
import { FormClinica } from '@/componentes/FormClinica'

export default function EditarClinica() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <FormClinica id={Number(id)} />
}
