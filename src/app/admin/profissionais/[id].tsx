import { useLocalSearchParams } from 'expo-router'
import { FormProfissional } from '@/componentes/FormProfissional'

export default function EditarProfissional() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <FormProfissional id={Number(id)} />
}
