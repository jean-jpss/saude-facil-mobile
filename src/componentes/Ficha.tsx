import { useRouter, type Href } from 'expo-router'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import type { Agendamento } from '@/api/tipos'
import { cor } from '@/tema'
import { partes, quandoRelativo } from '@/utils/datas'
import { Icone } from './Icone'
import { SeloStatus, Texto } from './ui'

/**
 * A consulta marcada, desenhada como a ficha de papel que a pessoa recebe
 * na recepção. Data e hora ficam no tamanho maior da tela, porque são a
 * informação que a pessoa precisa lembrar.
 */
export function Ficha({ consulta, para, fundo = cor.azul, children, mostrarPaciente = false }: {
  consulta: Agendamento
  para?: string
  fundo?: string
  children?: ReactNode
  mostrarPaciente?: boolean
}) {
  const router = useRouter()
  const p = partes(consulta.dataHora)
  const relativo = quandoRelativo(consulta.dataHora)
  const ativa = consulta.status === 'AGENDADO' || consulta.status === 'CONFIRMADO'

  const corpo = (
    <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, overflow: 'hidden', opacity: consulta.status === 'CANCELADO' ? 0.85 : 1 }}>
      <View style={{ width: 78, backgroundColor: ativa ? fundo : cor.linhaForte, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}>
        <Texto v="negrito" t={15} c={cor.branco} estilo={{ textTransform: 'capitalize' }}>{p.diaSemanaCurto}</Texto>
        <Texto v="tituloForte" t={34} c={cor.branco}>{p.dia}</Texto>
        <Texto v="negrito" t={15} c={cor.branco} estilo={{ textTransform: 'capitalize' }}>{p.mesCurto}</Texto>
      </View>
      <View style={{ flex: 1, padding: 14, gap: 4 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Texto v="tituloForte" t={30} c={ativa ? cor.azulEscuro : cor.tintaSuave} estilo={ativa ? undefined : { textDecorationLine: 'line-through' }}>{p.hora}</Texto>
          {ativa && relativo ? (
            <View style={{ borderRadius: 999, backgroundColor: cor.solFundo, paddingHorizontal: 10, paddingVertical: 2 }}>
              <Texto v="negrito" t={14} c={cor.aviso}>{relativo}</Texto>
            </View>
          ) : null}
        </View>
        {!ativa || consulta.status === 'CONFIRMADO' ? <SeloStatus status={consulta.status} curto /> : null}
        <Texto v="negrito" t={18}>{consulta.especialidade.nome}</Texto>
        {mostrarPaciente ? (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <Icone nome="usuario" tamanho={18} cor={cor.azul} />
            <Texto v="negrito" c={cor.azul} estilo={{ flex: 1 }}>{consulta.paciente.nome}</Texto>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
          <View style={{ marginTop: 4 }}><Icone nome="estetoscopio" tamanho={18} cor={cor.tintaSuave} /></View>
          <Texto c={cor.tintaSuave} estilo={{ flex: 1 }}>{consulta.profissional.nome}</Texto>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
          <View style={{ marginTop: 4 }}><Icone nome="clinica" tamanho={18} cor={cor.tintaSuave} /></View>
          <Texto c={cor.tintaSuave} estilo={{ flex: 1 }}>{consulta.clinica.nome}</Texto>
        </View>
        {children}
      </View>
    </View>
  )

  if (para) {
    return (
      <Pressable accessibilityRole="button" onPress={() => router.push(para as Href)}
        accessibilityLabel={`Consulta de ${consulta.especialidade.nome}, ${p.diaSemana}, ${p.dia} de ${p.mesNome}, às ${p.hora}. Ver detalhes.`}>
        {corpo}
      </Pressable>
    )
  }
  return corpo
}
