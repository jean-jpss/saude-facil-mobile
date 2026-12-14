import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { agendamentos, clinicas } from '@/api/servicos'
import { Ficha } from '@/componentes/Ficha'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, BotaoLink, Cabecalho, Carregando, Dialogo, ErroCarregar, Divisor, Entrada, LinhaInfo, Secao, Texto } from '@/componentes/ui'
import { cor } from '@/tema'
import { compartilharConsulta, urlLembrete, urlMapa, urlTelefone } from '@/utils/acoes'
import { ehAtiva } from '@/utils/consultas'
import { dataPorExtenso, ehFuturo, hora, partes, prazoCancelamento } from '@/utils/datas'
import { telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

export default function DetalheConsulta() {
  const id = Number(useLocalSearchParams<{ id: string }>().id)
  const { dados, carregando, erro, recarregar, setDados } = useCarregar(async () => {
    const consulta = await agendamentos.obter(id)
    // A clínica traz telefone e horário de funcionamento, que o agendamento não traz.
    const clinica = await clinicas.obter(consulta.clinica.idClinica).catch(() => null)
    return { consulta, clinica }
  }, [id])
  const [confirmando, setConfirmando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [cancelando, setCancelando] = useState(false)
  const [erroCancelar, setErroCancelar] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  if (carregando && !dados) return <Pagina><Carregando texto="Abrindo a consulta…" /></Pagina>
  if (erro || !dados) return (
    <Pagina>
      <Cabecalho titulo="Consulta" voltar={{ para: '/paciente/consultas', texto: 'Minhas consultas' }} />
      <ErroCarregar mensagem={erro ?? 'Consulta não encontrada.'} tentarDeNovo={recarregar} />
    </Pagina>
  )

  const { consulta, clinica } = dados
  const ativa = ehAtiva(consulta) && ehFuturo(consulta.dataHora)
  const prazo = prazoCancelamento(consulta.dataHora)
  const dentroDoPrazo = Date.now() < prazo.getTime()
  const p = partes(prazo)
  const telefone = urlTelefone(clinica?.telefone)

  async function cancelar() {
    setCancelando(true)
    setErroCancelar(null)
    try {
      const atualizada = await agendamentos.cancelar(consulta.idAgendamento, motivo.trim())
      setDados({ consulta: atualizada, clinica })
      setConfirmando(false)
      setAviso('Consulta cancelada. O horário ficou livre para outra pessoa.')
    } catch (e) {
      setErroCancelar(mensagemDeErro(e))
    } finally {
      setCancelando(false)
    }
  }

  return (
    <Pagina>
      <Cabecalho titulo={`Consulta de ${consulta.especialidade.nome}`} voltar={{ para: '/paciente/consultas', texto: 'Minhas consultas' }} />
      {aviso ? <Aviso tipo="sucesso" estilo={{ marginBottom: 16 }}>{aviso}</Aviso> : null}

      <Ficha consulta={consulta} />

      <View style={{ marginTop: 16, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco }}>
        <LinhaInfo icone="calendario" rotulo="Quando" valor={`${dataPorExtenso(consulta.dataHora, true)}, às ${hora(consulta.dataHora)}`} />
        <Divisor />
        <LinhaInfo icone="estetoscopio" rotulo="Profissional" valor={`${consulta.profissional.nome} (${consulta.profissional.registro})`} />
        <Divisor />
        <LinhaInfo icone="mapa" rotulo={consulta.clinica.nome} valor={consulta.clinica.endereco}>
          <BotaoLink para={urlMapa(`${consulta.clinica.nome}, ${consulta.clinica.endereco}`)} variante="discreto" tamanho="medio" largo={false}>Abrir no mapa</BotaoLink>
        </LinhaInfo>
        {clinica?.telefone ? <><Divisor /><LinhaInfo icone="telefone" rotulo="Telefone da clínica" valor={telefoneLegivel(clinica.telefone)}>
          <BotaoLink para={telefone} variante="discreto" tamanho="medio" largo={false}>Ligar</BotaoLink>
        </LinhaInfo></> : null}
        {clinica?.horarioFuncionamento ? <><Divisor /><LinhaInfo icone="relogio" rotulo="Funcionamento" valor={clinica.horarioFuncionamento} /></> : null}
        {consulta.observacao ? <><Divisor /><LinhaInfo icone="info" rotulo="O que você contou ao médico" valor={consulta.observacao} /></> : null}
        {consulta.status === 'CANCELADO' ? <><Divisor /><LinhaInfo icone="fechar" rotulo="Cancelada"
          valor={consulta.canceladoEm ? `Em ${dataPorExtenso(consulta.canceladoEm)}${consulta.motivoCancelamento ? `. Motivo: ${consulta.motivoCancelamento}` : ''}` : 'Sim'} /></> : null}
      </View>

      {ativa ? (
        <View style={{ marginTop: 16, gap: 10 }}>
          <BotaoLink para={urlLembrete(consulta)} icone="sino">Pôr lembrete no calendário</BotaoLink>
          <Botao variante="secundario" icone="compartilhar" onPress={() => compartilharConsulta(consulta)}>Avisar um familiar</Botao>
          <BotaoLink para={urlMapa(`${consulta.clinica.nome}, ${consulta.clinica.endereco}`)} variante="secundario" icone="mapa">Como chegar</BotaoLink>
        </View>
      ) : null}

      {ativa ? (
        <Secao titulo="Não vai poder ir?">
          {dentroDoPrazo ? (
            <View style={{ gap: 6, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
              <Texto>
                Você pode cancelar pelo app até <Texto v="negrito">{p.diaSemana}, {p.dia} de {p.mesNome}, às {p.hora}</Texto>. Assim o horário fica livre para outra pessoa.
              </Texto>
              <Texto c={cor.tintaSuave}>Não existe remarcação: depois de cancelar, é só marcar de novo no dia que preferir.</Texto>
              <View style={{ marginTop: 8 }}>
                <Botao variante="perigo" icone="fechar" onPress={() => setConfirmando(true)}>Cancelar esta consulta</Botao>
              </View>
            </View>
          ) : (
            <Aviso tipo="alerta" titulo="O prazo para cancelar pelo app terminou"
              acao={telefone ? <BotaoLink para={telefone} tamanho="medio" icone="telefone">Ligar para a clínica</BotaoLink> : undefined}>
              Faltam menos de 8 horas para a consulta. Para desmarcar agora, ligue para a clínica.
            </Aviso>
          )}
        </Secao>
      ) : null}

      <Dialogo aberto={confirmando} aoFechar={() => setConfirmando(false)} titulo="Cancelar a consulta?"
        acoes={<>
          <Botao variante="secundario" onPress={() => setConfirmando(false)} disabled={cancelando}>Não, manter consulta</Botao>
          <Botao variante="perigo" onPress={cancelar} carregando={cancelando}>Sim, cancelar</Botao>
        </>}>
        <Texto>{consulta.especialidade.nome} com {consulta.profissional.nome}, {dataPorExtenso(consulta.dataHora)}, às {hora(consulta.dataHora)}.</Texto>
        <View style={{ gap: 6 }}>
          <Texto v="negrito">Quer dizer o motivo? <Texto c={cor.tintaSuave}>(opcional)</Texto></Texto>
          <Entrada multiline value={motivo} onChangeText={setMotivo} maxLength={255} />
        </View>
        {erroCancelar ? <Aviso tipo="erro">{erroCancelar}</Aviso> : null}
      </Dialogo>
    </Pagina>
  )
}
