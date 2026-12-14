import { useState } from 'react'
import { View } from 'react-native'
import { agendamentos } from '@/api/servicos'
import { Ficha } from '@/componentes/Ficha'
import { Pagina } from '@/componentes/Layout'
import { Abas, BotaoLink, Cabecalho, Carregando, ErroCarregar, Vazio } from '@/componentes/ui'
import { LIMITE_CONSULTAS, separarConsultas } from '@/utils/consultas'
import { useCarregar } from '@/utils/useCarregar'

export default function Consultas() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => agendamentos.meus())
  const [aba, setAba] = useState<'proximas' | 'anteriores'>('proximas')
  const { proximas, anteriores } = separarConsultas(dados ?? [])
  const lista = aba === 'proximas' ? proximas : anteriores

  return (
    <Pagina>
      <Cabecalho titulo="Minhas consultas"
        subtitulo={dados ? `Você tem ${proximas.length} de ${LIMITE_CONSULTAS} consultas marcadas.` : undefined}
        acoes={proximas.length < LIMITE_CONSULTAS ? <BotaoLink para="/paciente/agendar" tamanho="medio" icone="calendarioMais">Marcar consulta</BotaoLink> : undefined} />

      <Abas rotulo="Filtrar consultas" valor={aba} aoMudar={setAba} opcoes={[
        { valor: 'proximas', texto: 'Marcadas', total: dados ? proximas.length : undefined },
        { valor: 'anteriores', texto: 'Anteriores', total: dados ? anteriores.length : undefined },
      ]} />

      <View style={{ marginTop: 20, gap: 16 }}>
        {carregando && !dados ? <Carregando texto="Buscando suas consultas…" /> : erro ? (
          <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} />
        ) : lista.length === 0 ? (
          aba === 'proximas' ? (
            <Vazio titulo="Nenhuma consulta marcada" acao={<BotaoLink para="/paciente/agendar" icone="calendarioMais">Marcar consulta</BotaoLink>}>
              Os horários livres aparecem na hora, sem precisar ligar.
            </Vazio>
          ) : (
            <Vazio icone="consultas" titulo="Ainda não há consultas anteriores">Consultas realizadas e canceladas aparecem aqui.</Vazio>
          )
        ) : lista.map((a) => <Ficha key={a.idAgendamento} consulta={a} para={`/paciente/consultas/${a.idAgendamento}`} />)}
      </View>
    </Pagina>
  )
}
