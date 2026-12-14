import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { ErroApi, mensagemDeErro } from '@/api/erros'
import { disponibilidades, vinculos } from '@/api/servicos'
import type { Janela } from '@/api/tipos'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, Cabecalho, Caixa, Campo, Carregando, Dialogo, Entrada, ErroCarregar, Secao, Seletor, Texto, Vazio } from '@/componentes/ui'
import { useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import { dataPorExtenso, hojeRecife, somarDias, cap } from '@/utils/datas'
import { dataBrParaIsoLivre, horaValida, isoParaDataBr, mascaraData, mascaraHora, plural } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const paraHora = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Mesmo cálculo da API: horários contíguos, sobra descartada (regras v3, seção 1). */
function horariosGerados(inicio: string, fim: string, duracao: number) {
  if (!horaValida(inicio) || !horaValida(fim) || minutos(fim) <= minutos(inicio)) return []
  const lista: string[] = []
  for (let m = minutos(inicio); m + duracao <= minutos(fim); m += duracao) lista.push(paraHora(m))
  return lista
}

export default function Horarios() {
  const { usuario } = useSessao()
  const hoje = hojeRecife()
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [todos, janelas] = await Promise.all([
      vinculos.buscar(),
      disponibilidades.janelas({ de: hoje, ate: somarDias(hoje, 90) }),
    ])
    // A busca devolve todos os vínculos; aqui ficam só os do profissional logado.
    const meus = todos.filter((v) => v.idProfissional === usuario?.idProfissional)
    return { meus, janelas }
  }, [usuario?.idProfissional])

  const [mostrarFechados, setMostrarFechados] = useState(false)
  const [diasVisiveis, setDiasVisiveis] = useState(7)
  const [fechando, setFechando] = useState<Janela | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erroFechar, setErroFechar] = useState<string | null>(null)

  const janelas = (dados?.janelas ?? []).filter((j) => mostrarFechados || j.ativo)
  const porDia = useMemo(() => {
    const m = new Map<string, Janela[]>()
    janelas.forEach((j) => m.set(j.dataAtendimento, [...(m.get(j.dataAtendimento) ?? []), j]))
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [janelas])

  async function fechar() {
    if (!fechando) return
    setSalvando(true)
    setErroFechar(null)
    try {
      await disponibilidades.desativar(fechando.idDisponibilidade)
      setFechando(null)
      recarregar()
    } catch (e) {
      setErroFechar(mensagemDeErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Pagina>
      <Cabecalho titulo="Meus horários de atendimento" subtitulo="Os pacientes só conseguem marcar nos horários que você abrir aqui." />

      {carregando && !dados ? <Carregando /> : erro || !dados ? <ErroCarregar mensagem={erro ?? ''} tentarDeNovo={recarregar} /> : (
        <>
          {dados.meus.length === 0 ? (
            <Aviso tipo="alerta" titulo="Você ainda não está ligado a nenhuma clínica">
              Peça à administração para cadastrar a clínica e a especialidade em que você atende.
            </Aviso>
          ) : (
            <NovoPeriodo locais={dados.meus.map((v) => ({ id: v.idProfissionalClinica, nome: v.clinica.nome }))} aoCriar={recarregar} />
          )}

          <Secao titulo="Períodos abertos">
            <Caixa marcada={mostrarFechados} aoMudar={setMostrarFechados} texto="Mostrar fechados" />
            {porDia.length === 0 ? (
              <Vazio icone="relogio" titulo="Nenhum período aberto">Abra um período acima para os pacientes verem seus horários.</Vazio>
            ) : (
              <View style={{ gap: 20 }}>
                {porDia.slice(0, diasVisiveis).map(([dia, lista]) => (
                  <View key={dia} style={{ gap: 8 }}>
                    <Texto v="negrito">{cap(dataPorExtenso(dia))}</Texto>
                    {lista.map((j) => (
                      <View key={j.idDisponibilidade} style={{ gap: 8, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16, opacity: j.ativo ? 1 : 0.7 }}>
                        <Texto v="tituloForte" t={21} c={cor.azulEscuro}>{j.horaInicio} às {j.horaFim}</Texto>
                        <Texto c={cor.tintaSuave}>{j.clinica}, consultas de {j.duracaoMinutos} minutos</Texto>
                        <Texto v={j.agendamentosAtivos ? 'negrito' : 'corpo'} c={j.agendamentosAtivos ? cor.agua : cor.tintaSuave}>
                          {j.ativo ? (j.agendamentosAtivos ? plural(j.agendamentosAtivos, 'consulta marcada', 'consultas marcadas') : 'Nenhuma consulta marcada ainda') : 'Fechado'}
                        </Texto>
                        {j.ativo ? <Botao tamanho="medio" variante="secundario" icone="fechar" onPress={() => setFechando(j)}>Fechar período</Botao> : null}
                      </View>
                    ))}
                  </View>
                ))}
                {porDia.length > diasVisiveis ? (
                  <Botao variante="secundario" icone="avancar" onPress={() => setDiasVisiveis((n) => n + 7)}>
                    Mostrar mais dias ({porDia.length - diasVisiveis} restantes)
                  </Botao>
                ) : null}
              </View>
            )}
          </Secao>
        </>
      )}

      <Dialogo aberto={!!fechando} aoFechar={() => { setFechando(null); setErroFechar(null) }} titulo="Fechar este período?"
        acoes={<>
          <Botao variante="secundario" onPress={() => { setFechando(null); setErroFechar(null) }} disabled={salvando}>Voltar</Botao>
          <Botao variante="perigo" onPress={fechar} carregando={salvando} disabled={!!fechando?.agendamentosAtivos}>Fechar período</Botao>
        </>}>
        {fechando ? (
          <>
            <Texto>{dataPorExtenso(fechando.dataAtendimento)}, das {fechando.horaInicio} às {fechando.horaFim}, em {fechando.clinica}.</Texto>
            {fechando.agendamentosAtivos > 0 ? (
              <Aviso tipo="alerta">
                Há {plural(fechando.agendamentosAtivos, 'consulta marcada', 'consultas marcadas')} neste período. Peça à administração para cancelá-las antes de fechar.
              </Aviso>
            ) : <Texto c={cor.tintaSuave}>Os horários livres deixam de aparecer para os pacientes na hora.</Texto>}
          </>
        ) : null}
        {erroFechar ? <Aviso tipo="erro">{erroFechar}</Aviso> : null}
      </Dialogo>
    </Pagina>
  )
}

function NovoPeriodo({ locais, aoCriar }: { locais: { id: number; nome: string }[]; aoCriar: () => void }) {
  const hoje = hojeRecife()
  const [local, setLocal] = useState(locais[0]?.id ?? 0)
  const [textoDia, setTextoDia] = useState(isoParaDataBr(somarDias(hoje, 1)))
  const [inicio, setInicio] = useState('08:00')
  const [fim, setFim] = useState('12:00')
  const [duracao, setDuracao] = useState(30)
  const [semanas, setSemanas] = useState(1)
  const [salvando, setSalvando] = useState(false)
  const [resultado, setResultado] = useState<{ ok: string[]; falhas: { dia: string; motivo: string }[] } | null>(null)

  const dia = dataBrParaIsoLivre(textoDia)
  const previa = horariosGerados(inicio, fim, duracao)
  const dias = dia ? Array.from({ length: semanas }, (_, i) => somarDias(dia, i * 7)) : []

  async function criar() {
    if (!previa.length || !dia) return
    setSalvando(true)
    setResultado(null)
    const ok: string[] = []
    const falhas: { dia: string; motivo: string }[] = []
    // Uma requisição por dia: a API cadastra uma janela por vez.
    for (const d of dias) {
      try {
        await disponibilidades.criar({ idProfissionalClinica: local, dataAtendimento: d, horaInicio: inicio, horaFim: fim, duracaoMinutos: duracao })
        ok.push(d)
      } catch (err) {
        falhas.push({ dia: d, motivo: err instanceof ErroApi ? err.message : mensagemDeErro(err) })
      }
    }
    setResultado({ ok, falhas })
    setSalvando(false)
    if (ok.length) aoCriar()
  }

  return (
    <View style={{ gap: 16, borderWidth: 2, borderColor: 'rgba(23,55,94,0.2)', borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
      <Texto v="titulo" t={21} c={cor.azulEscuro}>Abrir horários</Texto>
      {locais.length > 1 ? (
        <Campo rotulo="Clínica"><Seletor rotulo="Clínica" valor={local} opcoes={locais.map((l) => ({ valor: l.id, texto: l.nome }))} aoMudar={setLocal} /></Campo>
      ) : null}
      <Campo rotulo="Dia" ajuda="Dia, mês e ano. Exemplo: 15/03/2027." erro={textoDia.length === 10 && !dia ? 'Data inválida.' : null}>
        <Entrada value={textoDia} onChangeText={(t) => setTextoDia(mascaraData(t))} keyboardType="number-pad" placeholder="dd/mm/aaaa" invalido={textoDia.length === 10 && !dia} />
      </Campo>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><Campo rotulo="Das" ajuda="Ex.: 08:00"><Entrada value={inicio} onChangeText={(t) => setInicio(mascaraHora(t))} keyboardType="number-pad" placeholder="08:00" /></Campo></View>
        <View style={{ flex: 1 }}><Campo rotulo="Até" ajuda="Ex.: 12:00"><Entrada value={fim} onChangeText={(t) => setFim(mascaraHora(t))} keyboardType="number-pad" placeholder="12:00" /></Campo></View>
      </View>
      <Campo rotulo="Duração de cada consulta">
        <Seletor rotulo="Duração de cada consulta" valor={duracao} opcoes={[15, 20, 30, 40, 45, 60].map((m) => ({ valor: m, texto: `${m} minutos` }))} aoMudar={setDuracao} />
      </Campo>
      <Campo rotulo="Repetir">
        <Seletor rotulo="Repetir" valor={semanas} aoMudar={setSemanas}
          opcoes={[{ valor: 1, texto: 'Só neste dia' }, ...[2, 3, 4, 6, 8].map((n) => ({ valor: n, texto: `No mesmo dia da semana, por ${n} semanas` }))]} />
      </Campo>

      <View accessibilityLiveRegion="polite" style={{ borderRadius: 12, backgroundColor: cor.papel, padding: 14 }}>
        {previa.length ? (
          <>
            <Texto v="negrito">{plural(previa.length, 'horário', 'horários')} por dia{semanas > 1 ? `, em ${semanas} dias` : ''}:</Texto>
            <Texto c={cor.tintaSuave}>{previa.join(', ')}</Texto>
          </>
        ) : <Texto v="negrito" c={cor.perigo}>O horário final precisa ser depois do inicial e caber pelo menos uma consulta.</Texto>}
      </View>

      {resultado ? (
        <View style={{ gap: 8 }}>
          {resultado.ok.length > 0 ? <Aviso tipo="sucesso">Horários abertos em {resultado.ok.map((d) => dataPorExtenso(d)).join('; ')}.</Aviso> : null}
          {resultado.falhas.map((f) => (
            <Aviso key={f.dia} tipo="erro"><Texto c={cor.perigoTexto}><Texto v="negrito" c={cor.perigoTexto}>{dataPorExtenso(f.dia)}: </Texto>{f.motivo}</Texto></Aviso>
          ))}
        </View>
      ) : null}

      <Botao icone="mais" carregando={salvando} disabled={!previa.length || !local || !dia} onPress={criar}>
        {salvando ? 'Abrindo horários…' : 'Abrir horários'}
      </Botao>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        <View style={{ marginTop: 3 }}><Icone nome="info" tamanho={20} cor={cor.tintaSuave} /></View>
        <Texto t={16} c={cor.tintaSuave} estilo={{ flex: 1 }}>Os pacientes podem marcar com pelo menos 24 horas de antecedência e até 60 dias à frente.</Texto>
      </View>
    </View>
  )
}
