import { useRouter } from 'expo-router'
import { PaginaPublica } from '@/componentes/Layout'
import { Botao, Cabecalho } from '@/componentes/ui'

export default function NaoEncontrada() {
  const router = useRouter()
  return (
    <PaginaPublica>
      <Cabecalho titulo="Esta tela não existe" subtitulo="Volte para o começo e tente de novo." />
      <Botao onPress={() => router.replace('/')}>Ir para o início</Botao>
    </PaginaPublica>
  )
}
