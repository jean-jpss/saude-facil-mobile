import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { agenda, agendamentos } from '@/api/servicos'
import type { Agendamento, StatusAgendamento } from '@/api/tipos'
import { cor } from '@/tema'
import { urlTelefone } from '@/utils/acoes'
import { dataPorExtenso, ehFuturo, hojeRecife, hora, idade, partes, somarDias, cap } from '@/utils/datas'
import { dataBrParaIsoLivre, isoParaDataBr, mascaraData, telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'
import { Icone } from './Icone'
import { Aviso, Botao, BotaoLink, Campo, Carregando, Dialogo, Entrada, ErroCarregar, Pilula, Seletor, SeloStatus, Texto, Vazio } from './ui'

type FiltroDia = 'hoje' | 'amanha' | 'proximas' | 'dia'
type FiltroStatus = 'ativas' | StatusAgendamento | 'todas'

const DIAS: { valor: FiltroDia; texto: string }[] = [
  { valor: 'proximas', texto: 'Próximas' },
  { valor: 'hoje', texto: 'Hoje' },
  { valor: 'amanha', texto: 'Amanhã' },
  { valor: 'dia', texto: 'Escolher dia' },
]

const SITUACOES: { valor: FiltroStatus; texto: string }[] = [
  { valor: 'ativas', texto: 'Marcadas e confirmadas' },
  { valor: 'AGENDADO', texto: 'Só aguardando confirmação' },
  { valor: 'CONFIRMADO', texto: 'Só confirmadas' },
  { valor: 'REALIZADO', texto: 'Realizadas' },
  { valor: 'CANCELADO', texto: 'Canceladas' },
  { valor: 'todas', texto: 'Todas' },
]

/**
 * Agenda usada pelo profissional (GET /agenda devolve só a dele) e, com
 * filtro por profissional, pela administração.
 */
export function ListaAgenda({ modoAdmin = false, idProfissionalClinica }: { modoAdmin?: boolean; idProfissionalClinica?: number }) {
  const [filtroDia, setFiltroDia] = useState<FiltroDia>('proximas')
  const [textoDia, setTextoDia] = useState(isoParaDataBr(hojeRecife()))
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('ativas')
  const [acao, setAcao] = useState<{ tipo: 'confirmar' | 'realizar' | 'cancelar'; consulta: Agendamento } | null>(null)
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erroAcao, setErroAcao] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const diaEscolhido = dataBrParaIsoLivre(textoDia)
  const dataConsulta = filtroDia === 'hoje' ? hojeRecife() : filtroDia === 'amanha' ? somarDias(hojeRecife(), 1) : filtroDia === 'dia' ? diaEscolhido ?? undefined : undefined
  const statusApi = filtroStatus === 'ativas' || filtroStatus === 'todas' ? undefined : filtroStatus
  const { dados, carregando, erro, recarregar, setDados } = useCarregar(
    () => agenda.listar({ data: dataConsulta, status: statusApi, idProfissionalClinica }),
    [dataConsulta, statusApi, idProfissionalClinica],
  )

  const lista = useMemo(() => {
    let l = dados ?? []
    if (filtroStatus === 'ativas') l = l.filter((a) => a.status === 'AGENDADO' || a.status === 'CONFIRMADO')
    // "Próximas" esconde o que já passou há mais de um dia.
    if (filtroDia === 'proximas') l = l.filter((a) => Date.parse(a.dataHora) > Date.now() - 86_400_000)
    return [...l].sort((x, y) => Date.parse(x.dataHora) - Date.parse(y.dataHora))
  }, [dados, filtroStatus, filtroDia])

  const porDia = useMemo(() => {
    const grupos = new Map<string, Agendamento[]>()
    lista.forEach((a) => {
      const d = partes(a.dataHora).data
      grupos.set(d, [...(grupos.get(d) ?? []), a])
    })
    return [...grupos.entries()]
  }, [lista])

  async function executar() {
    if (!acao) return
    setSalvando(true)
    setErroAcao(null)
    try {
      const id = acao.consulta.idAgendamento
      const r = acao.tipo === 'confirmar' ? await agendamentos.confirmar(id)
        : acao.tipo === 'realizar' ? await agendamentos.marcarRealizado(id)
          : await agendamentos.cancelar(id, motivo.trim())
      setDados((atual) => atual?.map((a) => (a.idAgendamento === id ? { ...a, ...r, paciente: { ...a.paciente, ...r.paciente, telefone: a.paciente.telefone, dataNascimento: a.paciente.dataNascimento } } : a)) ?? null)
      setAviso(acao.tipo === 'confirmar' ? 'Consulta confirmada.' : acao.tipo === 'realizar' ? 'Consulta marcada como realizada.' : 'Consulta cancelada. O paciente verá o cancelamento no app.')
      setAcao(null)
      setMotivo('')
    } catch (e) {
      setErroAcao(mensagemDeErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <View style={{ gap: 16, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }}>
        <View style={{ gap: 8 }}>
          <Texto v="negrito">Quando</Texto>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DIAS.map((d) => <Pilula key={d.valor} texto={d.texto} selecionada={filtroDia === d.valor} aoClicar={() => setFiltroDia(d.valor)} />)}
          </View>
        </View>
        {filtroDia === 'dia' ? (
          <Campo rotulo="Dia" ajuda="Dia, mês e ano. Exemplo: 15/03/2027." erro={textoDia.length === 10 && !diaEscolhido ? 'Data inválida.' : null}>
            <Entrada value={textoDia} onChangeText={(t) => setTextoDia(mascaraData(t))} keyboardType="number-pad" placeholder="dd/mm/aaaa" />
          </Campo>
        ) : null}
        <Campo rotulo="Situação">
          <Seletor rotulo="Situação" valor={filtroStatus} opcoes={SITUACOES} aoMudar={setFiltroStatus} />
        </Campo>
      </View>

      {aviso ? <Aviso tipo="sucesso" estilo={{ marginTop: 20 }}>{aviso}</Aviso> : null}

      <View style={{ marginTop: 24 }}>
        {carregando && !dados ? <Carregando texto="Buscando a agenda…" /> : erro ? (
          <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} />
        ) : porDia.length === 0 ? (
          <Vazio titulo="Nenhuma consulta neste filtro">Quando um paciente marcar, a consulta aparece aqui.</Vazio>
        ) : porDia.map(([d, consultas]) => (
          <View key={d} style={{ marginBottom: 28, gap: 12 }}>
            <Texto v="titulo" t={20} c={cor.azulEscuro}>
              {cap(dataPorExtenso(d))} <Texto c={cor.tintaSuave}>({consultas.length})</Texto>
            </Texto>
            {consultas.map((a) => {
              const anos = idade(a.paciente.dataNascimento)
              const ativa = a.status === 'AGENDADO' || a.status === 'CONFIRMADO'
              return (
                <View key={a.idAgendamento} style={{ gap: 8, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }}>
                  <Texto v="tituloForte" t={28} c={cor.azulEscuro}>{hora(a.dataHora)}</Texto>
                  <Texto v="negrito" t={19}>{a.paciente.nome}{anos !== null ? <Texto c={cor.tintaSuave}>, {anos} anos</Texto> : null}</Texto>
                  <Texto c={cor.tintaSuave}>{a.especialidade.nome}, {a.clinica.nome}</Texto>
                  {modoAdmin ? <Texto c={cor.tintaSuave}>Com {a.profissional.nome}</Texto> : null}
                  {a.paciente.telefone ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Icone nome="telefone" tamanho={20} cor={cor.azul} />
                      <BotaoLink para={urlTelefone(a.paciente.telefone)} variante="discreto" tamanho="medio" largo={false}>{telefoneLegivel(a.paciente.telefone)}</BotaoLink>
                    </View>
                  ) : null}
                  {a.observacao ? (
                    <View style={{ borderRadius: 8, backgroundColor: cor.papel, padding: 10 }}>
                      <Texto><Texto c={cor.tintaSuave}>Paciente contou: </Texto>{a.observacao}</Texto>
                    </View>
                  ) : null}
                  <SeloStatus status={a.status} />
                  {ativa ? (
                    <View style={{ gap: 8, marginTop: 4 }}>
                      {a.status === 'AGENDADO' && ehFuturo(a.dataHora) ? (
                        <Botao tamanho="medio" variante="confirmar" icone="check" onPress={() => setAcao({ tipo: 'confirmar', consulta: a })}>Confirmar</Botao>
                      ) : null}
                      {/* Só faz sentido depois que o atendimento começou (com 30 minutos de folga). */}
                      {Date.parse(a.dataHora) <= Date.now() + 30 * 60_000 ? (
                        <Botao tamanho="medio" variante="secundario" icone="check" onPress={() => setAcao({ tipo: 'realizar', consulta: a })}>Foi realizada</Botao>
                      ) : null}
                      {modoAdmin && ehFuturo(a.dataHora) ? (
                        <Botao tamanho="medio" variante="secundario" icone="fechar" onPress={() => setAcao({ tipo: 'cancelar', consulta: a })}>Cancelar</Botao>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              )
            })}
          </View>
        ))}
      </View>

      {!modoAdmin ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <View style={{ marginTop: 3 }}><Icone nome="info" tamanho={20} cor={cor.tintaSuave} /></View>
          <Texto c={cor.tintaSuave} estilo={{ flex: 1 }}>Para cancelar uma consulta, peça à administração. O sistema não deixa o profissional cancelar sozinho.</Texto>
        </View>
      ) : null}

      <Dialogo aberto={!!acao} aoFechar={() => { setAcao(null); setErroAcao(null) }}
        titulo={acao?.tipo === 'confirmar' ? 'Confirmar esta consulta?' : acao?.tipo === 'realizar' ? 'Marcar como realizada?' : 'Cancelar esta consulta?'}
        acoes={<>
          <Botao variante="secundario" onPress={() => { setAcao(null); setErroAcao(null) }} disabled={salvando}>Voltar</Botao>
          <Botao variante={acao?.tipo === 'cancelar' ? 'perigo' : 'confirmar'} onPress={executar} carregando={salvando}>
            {acao?.tipo === 'confirmar' ? 'Confirmar' : acao?.tipo === 'realizar' ? 'Marcar como realizada' : 'Cancelar consulta'}
          </Botao>
        </>}>
        {acao ? <Texto>{acao.consulta.paciente.nome}, {dataPorExtenso(acao.consulta.dataHora)}, às {hora(acao.consulta.dataHora)}.</Texto> : null}
        {acao?.tipo === 'realizar' ? <Texto c={cor.tintaSuave}>Use depois que o atendimento aconteceu. Essa ação não pode ser desfeita.</Texto> : null}
        {acao?.tipo === 'cancelar' ? (
          <View style={{ gap: 6 }}>
            <Texto v="negrito">Motivo <Texto c={cor.tintaSuave}>(o paciente verá)</Texto></Texto>
            <Entrada multiline value={motivo} onChangeText={setMotivo} maxLength={255} />
          </View>
        ) : null}
        {erroAcao ? <Aviso tipo="erro">{erroAcao}</Aviso> : null}
      </Dialogo>
    </>
  )
}
