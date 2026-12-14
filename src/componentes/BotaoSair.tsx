import { useState } from 'react'
import { View } from 'react-native'
import { useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import { Botao, Dialogo, Texto } from './ui'

export function BotaoSair() {
  const { sair } = useSessao()
  const [confirmando, setConfirmando] = useState(false)
  return (
    <>
      <View style={{ marginTop: 32, borderTopWidth: 1, borderColor: cor.linha, paddingTop: 24 }}>
        <Botao variante="secundario" icone="sair" onPress={() => setConfirmando(true)}>Sair da conta</Botao>
      </View>
      <Dialogo aberto={confirmando} aoFechar={() => setConfirmando(false)} titulo="Sair da conta?"
        acoes={<>
          <Botao variante="secundario" onPress={() => setConfirmando(false)}>Continuar no app</Botao>
          <Botao onPress={() => { setConfirmando(false); sair() }}>Sair</Botao>
        </>}>
        <Texto>Para entrar de novo você vai precisar do e-mail ou CPF e da senha.</Texto>
      </Dialogo>
    </>
  )
}
