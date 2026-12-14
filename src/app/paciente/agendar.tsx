import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { ErroApi, mensagemDeErro } from '@/api/erros'
import { agendamentos, clinicas, disponibilidades, especialidades, vinculos } from '@/api/servicos'
import type { Agendamento, Especialidade, Vinculo } from '@/api/tipos'
import { Ficha } from '@/componentes/Ficha'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, BotaoLink, Carregando, Divisor, Entrada, ErroCarregar, LinkTexto, Opcao, Pilula, Texto } from '@/componentes/ui'
import { useSessao } from '@/contexto/Sessao'
import { usePreferencias } from '@/contexto/Preferencias'
import { cor } from '@/tema'
import { compartilharConsulta, urlLembrete, urlMapa } from '@/utils/acoes'
import { dataPorExtenso, hojeRecife, hora, partes, partesDia, periodo, prazoCancelamento, somarDias, cap } from '@/utils/datas'
import { normalizar } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

// Agendamento em quatro etapas, uma decisão por tela. "Muitas etapas até
// concluir" foi citada por 10 de 18 participantes; por isso cada etapa tem
// uma única pergunta, a barra mostra onde a pessoa está e nada é gravado
// antes da revisão final.

const ETAPAS = ['Especialidade', 'Profissional', 'Dia e horário', 'Revisão']
const DIAS_A_FRENTE = 60 // regras v3, seção 1

interface Escolhas {
  etapa: 1 | 2 | 3 | 4
  especialidade: Especialidade | null
  vinculo: Vinculo | null
  dia: string | null
  horario: string | null
}

const VAZIO: Escolhas = { etapa: 1, especialidade: null, vinculo: null, dia: null, horario: null }

// Rascunho em memória: se a pessoa sair da tela e voltar, não perde o que escolheu.
let rascunho: Escolhas = VAZIO

export default function Agendar() {
  const parametros = useLocalSearchParams<{ especialidade?: string; clinica?: string }>()
  const idEspecialidadeSugerida = Number(parametros.especialidade) || null
  const idClinica = Number(parametros.clinica) || null
  const [e, setE] = useState<Escolhas>(() => (idEspecialidadeSugerida || idClinica ? VAZIO : rascunho))
  const [marcada, setMarcada] = useState<Agendamento | null>(null)
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null)

  useEffect(() => {
    rascunho = e
  }, [e])

  const irPara = (etapa: Escolhas['etapa'], mudancas: Partial<Escolhas> = {}) => {
    setE((atual) => ({ ...atual, ...mudancas, etapa }))
    requestAnimationFrame(() => rolagem.current?.scrollTo({ y: 0, animated: true }))
  }

  if (marcada) return <Pagina refRolagem={rolagem}><ConsultaMarcada consulta={marcada} /></Pagina>

  const invalido = (e.etapa === 2 && !e.especialidade) || (e.etapa === 3 && !e.vinculo) || (e.etapa === 4 && (!e.vinculo || !e.horario))

  return (
    <Pagina refRolagem={rolagem}>
      <Progresso etapa={e.etapa} />

      {e.etapa === 1 ? (
        <EtapaEspecialidade idSugerida={idEspecialidadeSugerida} idClinica={idClinica} escolhida={e.especialidade}
          aoEscolher={(esp) => irPara(2, { especialidade: esp, vinculo: e.especialidade?.idEspecialidade === esp.idEspecialidade ? e.vinculo : null, dia: null, horario: null })} />
      ) : null}
      {e.etapa === 2 && e.especialidade ? (
        <EtapaProfissional especialidade={e.especialidade} idClinica={idClinica} escolhido={e.vinculo}
          aoVoltar={() => irPara(1)}
          aoEscolher={(v) => {
            const mesmo = v.idProfissionalClinica === e.vinculo?.idProfissionalClinica
            irPara(3, { vinculo: v, dia: mesmo ? e.dia : null, horario: mesmo ? e.horario : null })
          }} />
      ) : null}
      {e.etapa === 3 && e.vinculo ? (
        <EtapaHorario vinculo={e.vinculo} dia={e.dia} horario={e.horario}
          aoMudar={(dia, horario) => setE((atual) => ({ ...atual, dia, horario }))}
          aoVoltar={() => irPara(2)} aoContinuar={() => irPara(4)} />
      ) : null}
      {e.etapa === 4 && e.especialidade && e.vinculo && e.horario ? (
        <EtapaRevisao escolhas={e} aoAlterar={(etapa) => irPara(etapa)}
          aoHorarioOcupado={() => irPara(3, { horario: null })}
          aoMarcar={(a) => {
            rascunho = VAZIO
            setMarcada(a)
            rolagem.current?.scrollTo({ y: 0 })
          }} />
      ) : null}
      {/* Estado inválido (rascunho antigo incompleto): recomeça. */}
      {invalido ? (
        <Aviso tipo="info" acao={<Botao tamanho="medio" onPress={() => setE(VAZIO)}>Começar de novo</Botao>}>
          Faltou alguma escolha. Vamos recomeçar o agendamento.
        </Aviso>
      ) : null}
    </Pagina>
  )
}

// ── Barra de progresso ────────────────────────────────────────────────────

function Progresso({ etapa }: { etapa: number }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Texto c={cor.tintaSuave}>Marcar consulta</Texto>
      <Texto v="tituloForte" t={24} c={cor.azulEscuro} accessibilityLiveRegion="polite">
        Etapa {etapa} de {ETAPAS.length}: {ETAPAS[etapa - 1]}
      </Texto>
      <View accessibilityLabel="Etapas do agendamento" style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
        {ETAPAS.map((nome, i) => {
          const n = i + 1
          return <View key={nome} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: n < etapa ? cor.azul : n === etapa ? cor.sol : cor.linha }} />
        })}
      </View>
    </View>
  )
}

function Pergunta({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <View style={{ marginBottom: 20, gap: 4 }}>
      <Texto v="titulo" t={25} accessibilityRole="header">{titulo}</Texto>
      {children ? (typeof children === 'string' ? <Texto c={cor.tintaSuave}>{children}</Texto> : children) : null}
    </View>
  )
}

// ── Etapa 1 ───────────────────────────────────────────────────────────────

function EtapaEspecialidade({ idSugerida, idClinica, escolhida, aoEscolher }: {
  idSugerida: number | null
  idClinica: number | null
  escolhida: Especialidade | null
  aoEscolher: (e: Especialidade) => void
}) {
  const router = useRouter()
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [lista, clinica] = await Promise.all([
      especialidades.listar(),
      idClinica ? clinicas.obter(idClinica) : Promise.resolve(null),
    ])
    return { lista, clinica }
  }, [idClinica])
  const [filtro, setFiltro] = useState('')

  const sugerida = dados?.lista.find((x) => x.idEspecialidade === idSugerida) ?? null
  const lista = useMemo(() => {
    let l = dados?.lista ?? []
    if (dados?.clinica) {
      const daClinica = new Set(dados.clinica.especialidades.map(normalizar))
      l = l.filter((x) => daClinica.has(normalizar(x.nome)))
    }
    if (filtro) l = l.filter((x) => normalizar(x.nome).includes(normalizar(filtro)) || normalizar(x.descricao ?? '').includes(normalizar(filtro)))
    return l
  }, [dados, filtro])

  const Conteudo = ({ esp }: { esp: Especialidade }) => (
    <>
      <Texto v="negrito" t={19}>{esp.nome}</Texto>
      {esp.descricao ? <Texto c={cor.tintaSuave}>{esp.descricao}</Texto> : null}
    </>
  )

  return (
    <>
      <Pergunta titulo="Com que tipo de médico você quer se consultar?">
        Toque em uma opção. Embaixo de cada nome explicamos o que esse médico cuida.
      </Pergunta>

      {sugerida ? (
        <View style={{ marginBottom: 20, gap: 8, borderWidth: 2, borderColor: cor.agua, borderRadius: 16, backgroundColor: cor.aguaFundo, padding: 14 }}>
          <Texto v="negrito" c={cor.aguaTexto}>Sugestão da ajuda para escolher</Texto>
          <Opcao selecionada={escolhida?.idEspecialidade === sugerida.idEspecialidade} aoClicar={() => aoEscolher(sugerida)}>
            <Conteudo esp={sugerida} />
          </Opcao>
          <Texto t={16} c={cor.aguaTexto}>Você pode escolher outra especialidade na lista abaixo.</Texto>
        </View>
      ) : null}

      {dados?.clinica ? (
        <Aviso tipo="info" estilo={{ marginBottom: 20 }}>
          <Texto c={cor.azulEscuro}>Mostrando só as especialidades atendidas em <Texto v="negrito" c={cor.azulEscuro}>{dados.clinica.nome}</Texto>.</Texto>
        </Aviso>
      ) : null}

      {!sugerida ? (
        <View style={{ marginBottom: 12 }}>
          <Botao variante="discreto" icone="duvida" largo={false} onPress={() => router.push('/paciente/guia')}>Não sei qual escolher</Botao>
        </View>
      ) : null}

      {(dados?.lista.length ?? 0) > 8 ? (
        <View style={{ marginBottom: 16, gap: 6 }}>
          <Texto v="negrito">Procurar pelo nome</Texto>
          <Entrada value={filtro} onChangeText={setFiltro} placeholder="Exemplo: coração, pele, olhos" />
        </View>
      ) : null}

      {carregando && !dados ? <Carregando texto="Buscando especialidades…" /> : erro ? (
        <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} />
      ) : lista.length === 0 ? (
        <Aviso tipo="info">Nenhuma especialidade encontrada{filtro ? ` para "${filtro}"` : ''}.</Aviso>
      ) : (
        <View style={{ gap: 12 }}>
          {lista.filter((x) => x.idEspecialidade !== sugerida?.idEspecialidade).map((esp) => (
            <Opcao key={esp.idEspecialidade} selecionada={escolhida?.idEspecialidade === esp.idEspecialidade} aoClicar={() => aoEscolher(esp)}>
              <Conteudo esp={esp} />
            </Opcao>
          ))}
        </View>
      )}
    </>
  )
}

// ── Etapa 2 ───────────────────────────────────────────────────────────────

function EtapaProfissional({ especialidade, idClinica, escolhido, aoEscolher, aoVoltar }: {
  especialidade: Especialidade
  idClinica: number | null
  escolhido: Vinculo | null
  aoEscolher: (v: Vinculo) => void
  aoVoltar: () => void
}) {
  const { dados, carregando, erro, recarregar } = useCarregar(
    () => vinculos.buscar({ idEspecialidade: especialidade.idEspecialidade, idClinica: idClinica ?? undefined }),
    [especialidade.idEspecialidade, idClinica],
  )
  const [clinicaFiltro, setClinicaFiltro] = useState<number | 'todas'>('todas')
  const clinicasDisponiveis = useMemo(() => {
    const mapa = new Map<number, string>()
    dados?.forEach((v) => mapa.set(v.clinica.idClinica, v.clinica.nome))
    return [...mapa.entries()]
  }, [dados])
  const lista = (dados ?? []).filter((v) => clinicaFiltro === 'todas' || v.clinica.idClinica === clinicaFiltro)

  return (
    <>
      <Pergunta titulo="Com qual profissional e em qual lugar?">
        <Texto c={cor.tintaSuave}>Médicos de <Texto v="negrito">{especialidade.nome}</Texto>. O mesmo médico pode aparecer em mais de uma clínica.</Texto>
      </Pergunta>

      {clinicasDisponiveis.length > 1 ? (
        <View style={{ marginBottom: 20, gap: 8 }}>
          <Texto v="negrito">Mostrar clínicas</Texto>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Pilula texto="Todas" selecionada={clinicaFiltro === 'todas'} aoClicar={() => setClinicaFiltro('todas')} />
            {clinicasDisponiveis.map(([id, nome]) => <Pilula key={id} texto={nome} selecionada={clinicaFiltro === id} aoClicar={() => setClinicaFiltro(id)} />)}
          </View>
        </View>
      ) : null}

      {carregando && !dados ? <Carregando texto="Buscando profissionais…" /> : erro ? (
        <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} />
      ) : lista.length === 0 ? (
        <Aviso tipo="info" titulo="Nenhum profissional disponível" acao={<Botao variante="secundario" tamanho="medio" onPress={aoVoltar}>Escolher outra especialidade</Botao>}>
          No momento não há profissional de {especialidade.nome} atendendo{idClinica ? ' nesta clínica' : ''} pelo app.
        </Aviso>
      ) : (
        <View style={{ gap: 12 }}>
          {lista.map((v) => (
            <Opcao key={v.idProfissionalClinica} selecionada={escolhido?.idProfissionalClinica === v.idProfissionalClinica} aoClicar={() => aoEscolher(v)}>
              <Texto v="negrito" t={19}>{v.nome}</Texto>
              <Texto t={16} c={cor.tintaSuave}>{v.registro}</Texto>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, alignItems: 'flex-start' }}>
                <View style={{ marginTop: 4 }}><Icone nome="clinica" tamanho={20} cor={cor.agua} /></View>
                <View style={{ flex: 1 }}>
                  <Texto v="negrito">{v.clinica.nome}</Texto>
                  <Texto c={cor.tintaSuave}>{v.clinica.endereco}</Texto>
                </View>
              </View>
            </Opcao>
          ))}
        </View>
      )}

      <View style={{ marginTop: 24 }}><Botao variante="secundario" icone="voltar" onPress={aoVoltar}>Voltar</Botao></View>
    </>
  )
}

// ── Etapa 3 ───────────────────────────────────────────────────────────────

type Horarios = Record<string, string[] | 'erro'>

function EtapaHorario({ vinculo, dia, horario, aoMudar, aoVoltar, aoContinuar }: {
  vinculo: Vinculo
  dia: string | null
  horario: string | null
  aoMudar: (dia: string | null, horario: string | null) => void
  aoVoltar: () => void
  aoContinuar: () => void
}) {
  const { fs } = usePreferencias()
  const primeiroDia = somarDias(hojeRecife(), 1)
  const ultimoDia = somarDias(hojeRecife(), DIAS_A_FRENTE)
  const [inicioSemana, setInicioSemana] = useState(() => (dia && dia >= primeiroDia ? semanaDe(dia, primeiroDia) : primeiroDia))
  const [horarios, setHorarios] = useState<Horarios>({})
  const [procurando, setProcurando] = useState(!dia)
  const [semVaga, setSemVaga] = useState(false)
  const id = vinculo.idProfissionalClinica

  async function carregarDias(dias: string[]) {
    const pares = await Promise.all(dias.map(async (d) => {
      try {
        const r = await disponibilidades.horariosLivres(id, d)
        return [d, r.horarios.map((h) => h.dataHora)] as const
      } catch {
        return [d, 'erro'] as const
      }
    }))
    const novos = Object.fromEntries(pares) as Horarios
    setHorarios((atual) => ({ ...atual, ...novos }))
    return novos
  }

  // Ao entrar na etapa sem dia escolhido, procura sozinho o primeiro dia com
  // vaga, semana a semana, até o limite de 60 dias.
  useEffect(() => {
    let cancelado = false
    async function procurar() {
      if (dia) {
        await carregarDias(diasDaSemana(inicioSemana, ultimoDia))
        setProcurando(false)
        return
      }
      setProcurando(true)
      let semana = primeiroDia
      while (!cancelado && semana <= ultimoDia) {
        const novos = await carregarDias(diasDaSemana(semana, ultimoDia))
        const achado = Object.entries(novos).find(([, h]) => Array.isArray(h) && h.length > 0)
        if (achado) {
          if (!cancelado) {
            setInicioSemana(semana)
            aoMudar(achado[0], null)
          }
          break
        }
        semana = somarDias(semana, 7)
      }
      if (!cancelado) {
        setProcurando(false)
        if (semana > ultimoDia) setSemVaga(true)
      }
    }
    procurar()
    return () => {
      cancelado = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const dias = diasDaSemana(inicioSemana, ultimoDia)
  const faltando = dias.filter((d) => !(d in horarios))
  useEffect(() => {
    if (!procurando && faltando.length) carregarDias(faltando)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicioSemana, procurando])

  const doDia = dia ? horarios[dia] : undefined
  const grupos = Array.isArray(doDia)
    ? (['Manhã', 'Tarde', 'Noite'] as const).map((p) => ({ periodo: p, lista: doDia.filter((h) => periodo(h) === p) })).filter((g) => g.lista.length)
    : []

  const botaoSemana = (rotulo: string, icone: string, desativado: boolean, aoClicar: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo} disabled={desativado} onPress={aoClicar}
      style={{ width: fs(48), height: fs(48), borderRadius: 12, borderWidth: 2, borderColor: cor.linha, backgroundColor: cor.branco, alignItems: 'center', justifyContent: 'center', opacity: desativado ? 0.4 : 1 }}>
      <Icone nome={icone} cor={cor.azul} />
    </Pressable>
  )

  return (
    <>
      <Pergunta titulo="Escolha o dia e o horário">Só aparecem horários livres, com pelo menos 24 horas de antecedência.</Pergunta>

      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16, alignItems: 'flex-start', borderRadius: 12, backgroundColor: cor.branco, borderWidth: 1, borderColor: cor.linha, padding: 12 }}>
        <View style={{ marginTop: 4 }}><Icone nome="estetoscopio" tamanho={20} cor={cor.agua} /></View>
        <Texto estilo={{ flex: 1 }}><Texto v="negrito">{vinculo.nome}</Texto> em {vinculo.clinica.nome}</Texto>
      </View>

      {procurando ? (
        <Carregando texto="Procurando o primeiro dia com horário livre…" />
      ) : semVaga && !dia ? (
        <Aviso tipo="alerta" titulo="Sem horário livre nos próximos 60 dias"
          acao={<Botao variante="secundario" tamanho="medio" onPress={aoVoltar}>Escolher outro profissional</Botao>}>
          A agenda de {vinculo.nome} nesta clínica está cheia ou ainda não foi aberta.
        </Aviso>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Texto v="negrito" estilo={{ flex: 1 }}>{tituloSemana(dias)}</Texto>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {botaoSemana('Semana anterior', 'voltar', inicioSemana <= primeiroDia, () => setInicioSemana(somarDias(inicioSemana, -7)))}
              {botaoSemana('Próxima semana', 'avancar', somarDias(inicioSemana, 7) > ultimoDia, () => setInicioSemana(somarDias(inicioSemana, 7)))}
            </View>
          </View>

          <View accessibilityLabel="Dias" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {dias.map((d) => {
              const h = horarios[d]
              const total = Array.isArray(h) ? h.length : 0
              const p = partesDia(d)
              const escolhido = d === dia
              return (
                <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: escolhido, disabled: !Array.isArray(h) || total === 0 }}
                  disabled={!Array.isArray(h) || total === 0} onPress={() => aoMudar(d, null)}
                  accessibilityLabel={`${dataPorExtenso(d)}: ${h === undefined ? 'carregando' : h === 'erro' ? 'não foi possível carregar' : total === 0 ? 'sem horário livre' : `${total} horários livres`}`}
                  style={{ width: '22.5%', flexGrow: 1, minHeight: fs(84), alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 2, paddingVertical: 8, paddingHorizontal: 2,
                    borderColor: escolhido ? cor.azul : total ? cor.linha : 'transparent',
                    backgroundColor: escolhido ? cor.azul : total ? cor.branco : cor.cinzaFundo }}>
                  <Texto t={14} c={escolhido ? cor.branco : cor.tintaSuave} estilo={{ textTransform: 'capitalize' }}>{p.diaSemanaCurto}</Texto>
                  <Texto v="tituloForte" t={24} c={escolhido ? cor.branco : total ? cor.tinta : cor.tintaSuave}>{p.dia}</Texto>
                  <Texto t={13} c={escolhido ? 'rgba(255,255,255,0.9)' : cor.tintaSuave}>
                    {h === undefined ? '…' : h === 'erro' ? 'erro' : total ? `${total} livres` : 'sem vaga'}
                  </Texto>
                </Pressable>
              )
            })}
          </View>

          <View accessibilityLiveRegion="polite" style={{ marginTop: 24 }}>
            {!dia ? (
              <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: cor.linha, borderRadius: 12, padding: 14 }}>
                <Texto c={cor.tintaSuave}>Toque em um dia para ver os horários.</Texto>
              </View>
            ) : doDia === 'erro' ? (
              <ErroCarregar mensagem="Não conseguimos carregar os horários deste dia." tentarDeNovo={() => carregarDias([dia])} />
            ) : !doDia ? <Carregando texto="Buscando horários…" /> : (
              <View style={{ gap: 12 }}>
                <Texto v="negrito">{cap(dataPorExtenso(dia))}</Texto>
                {grupos.map((g) => (
                  <View key={g.periodo} style={{ gap: 8 }}>
                    <Texto c={cor.tintaSuave}>{g.periodo}</Texto>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {g.lista.map((h) => {
                        const sel = h === horario
                        return (
                          <Pressable key={h} accessibilityRole="button" accessibilityState={{ selected: sel }} onPress={() => aoMudar(dia, h)}
                            style={{ width: '31%', flexGrow: 1, minHeight: fs(52), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, borderWidth: 2,
                              borderColor: sel ? cor.azulEscuro : cor.linha, backgroundColor: sel ? cor.sol : cor.branco }}>
                            {sel ? <Icone nome="check" tamanho={18} cor={cor.azulEscuro} espessura={3} /> : null}
                            <Texto v="tituloForte" t={20} c={cor.azulEscuro}>{hora(h)}</Texto>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </>
      )}

      {horario ? (
        <View style={{ marginTop: 24 }}>
          <Botao onPress={aoContinuar} icone="avancar">Continuar com {hora(horario)}</Botao>
        </View>
      ) : null}
      <View style={{ marginTop: 16 }}><Botao variante="secundario" icone="voltar" onPress={aoVoltar}>Voltar</Botao></View>
    </>
  )
}

function semanaDe(dia: string, primeiro: string) {
  const diferenca = Math.floor((Date.parse(dia) - Date.parse(primeiro)) / 86_400_000)
  return somarDias(primeiro, Math.floor(diferenca / 7) * 7)
}

function diasDaSemana(inicio: string, ultimo: string) {
  return Array.from({ length: 7 }, (_, i) => somarDias(inicio, i)).filter((d) => d <= ultimo)
}

function tituloSemana(dias: string[]) {
  const a = partesDia(dias[0])
  const b = partesDia(dias[dias.length - 1])
  return a.mes === b.mes ? `${a.dia} a ${b.dia} de ${a.mesNome}` : `${a.dia} de ${a.mesNome} a ${b.dia} de ${b.mesNome}`
}

// ── Etapa 4 ───────────────────────────────────────────────────────────────

function EtapaRevisao({ escolhas, aoAlterar, aoMarcar, aoHorarioOcupado }: {
  escolhas: Escolhas
  aoAlterar: (etapa: 1 | 2 | 3) => void
  aoMarcar: (a: Agendamento) => void
  aoHorarioOcupado: () => void
}) {
  const { usuario } = useSessao()
  const router = useRouter()
  const { especialidade, vinculo, horario } = escolhas as Required<{ [K in keyof Escolhas]: NonNullable<Escolhas[K]> }>
  const [observacao, setObservacao] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<ErroApi | null>(null)

  // Prévia da ficha com o que será gravado.
  const previa: Agendamento = {
    idAgendamento: 0, dataHora: horario, status: 'AGENDADO', observacao: null, canceladoEm: null,
    motivoCancelamento: null, criadoEm: '',
    paciente: { idPaciente: usuario?.idPaciente ?? 0, nome: usuario?.nome ?? '' },
    especialidade: { idEspecialidade: especialidade.idEspecialidade, nome: especialidade.nome },
    profissional: { idProfissionalClinica: vinculo.idProfissionalClinica, nome: vinculo.nome, registro: vinculo.registro },
    clinica: { idClinica: vinculo.clinica.idClinica, nome: vinculo.clinica.nome, endereco: vinculo.clinica.endereco },
  }
  const prazo = partes(prazoCancelamento(horario))

  async function confirmar() {
    setEnviando(true)
    setErro(null)
    try {
      const criada = await agendamentos.criar({
        idProfissionalClinica: vinculo.idProfissionalClinica,
        idEspecialidade: especialidade.idEspecialidade,
        dataHora: horario,
        observacao: observacao.trim() || undefined,
      })
      aoMarcar(criada)
    } catch (e) {
      setErro(e instanceof ErroApi ? e : new ErroApi('ERRO_DESCONHECIDO'))
      setEnviando(false)
    }
  }

  const trocaHorario = erro && ['HORARIO_INDISPONIVEL', 'PACIENTE_JA_AGENDADO', 'ANTECEDENCIA_INSUFICIENTE', 'HORARIO_INVALIDO'].includes(erro.codigo)

  return (
    <>
      <Pergunta titulo="Confira antes de confirmar">Nada foi marcado ainda. Se algo estiver errado, toque em Alterar.</Pergunta>

      <Ficha consulta={previa} />

      <View style={{ marginTop: 16, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco }}>
        <LinhaRevisao rotulo="Especialidade" valor={especialidade.nome} aoAlterar={() => aoAlterar(1)} />
        <Divisor />
        <LinhaRevisao rotulo="Profissional e clínica" valor={`${vinculo.nome}, ${vinculo.clinica.nome}`} aoAlterar={() => aoAlterar(2)} />
        <Divisor />
        <LinhaRevisao rotulo="Dia e horário" valor={`${dataPorExtenso(horario, true)}, às ${hora(horario)}`} aoAlterar={() => aoAlterar(3)} />
        <Divisor />
        <View style={{ flexDirection: 'row', gap: 12, padding: 16 }}>
          <View style={{ marginTop: 2 }}><Icone nome="mapa" cor={cor.agua} /></View>
          <View style={{ flex: 1 }}>
            <Texto t={15} c={cor.tintaSuave}>Endereço</Texto>
            <Texto v="negrito">{vinculo.clinica.endereco}</Texto>
          </View>
        </View>
      </View>

      <View style={{ marginTop: 20, gap: 6 }}>
        <Texto v="negrito">Quer contar algo para o médico? <Texto c={cor.tintaSuave}>(opcional)</Texto></Texto>
        <Entrada multiline value={observacao} onChangeText={setObservacao} maxLength={500} placeholder="Exemplo: dor no joelho há duas semanas" />
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, alignItems: 'flex-start' }}>
        <View style={{ marginTop: 3 }}><Icone nome="info" tamanho={20} cor={cor.azul} /></View>
        <Texto c={cor.tintaSuave} estilo={{ flex: 1 }}>
          Se precisar, você pode cancelar pelo app até {prazo.diaSemana}, {prazo.dia} de {prazo.mesNome}, às {prazo.hora}. Depois disso, só ligando para a clínica.
        </Texto>
      </View>

      {erro ? (
        <Aviso tipo="erro" estilo={{ marginTop: 20 }} acao={
          trocaHorario ? <Botao tamanho="medio" onPress={aoHorarioOcupado}>Escolher outro horário</Botao>
            : erro.codigo === 'LIMITE_AGENDAMENTOS_EXCEDIDO' ? <Botao tamanho="medio" onPress={() => router.push('/paciente/consultas')}>Ver minhas consultas</Botao>
              : undefined
        }>
          {mensagemDeErro(erro)}
        </Aviso>
      ) : null}

      <View style={{ marginTop: 24, gap: 10 }}>
        <Botao variante="confirmar" onPress={confirmar} carregando={enviando} icone="check">{enviando ? 'Marcando…' : 'Confirmar consulta'}</Botao>
        <Botao variante="secundario" icone="voltar" onPress={() => aoAlterar(3)} disabled={enviando}>Voltar</Botao>
      </View>
    </>
  )
}

function LinhaRevisao({ rotulo, valor, aoAlterar }: { rotulo: string; valor: string; aoAlterar: () => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: 16 }}>
      <View style={{ flex: 1, minWidth: 160 }}>
        <Texto t={15} c={cor.tintaSuave}>{rotulo}</Texto>
        <Texto v="negrito">{valor}</Texto>
      </View>
      <LinkTexto onPress={aoAlterar} rotuloAcessivel={`Alterar ${rotulo.toLowerCase()}`}>Alterar</LinkTexto>
    </View>
  )
}

// ── Concluído ─────────────────────────────────────────────────────────────

function ConsultaMarcada({ consulta }: { consulta: Agendamento }) {
  const [enviado, setEnviado] = useState<string | null>(null)
  return (
    <>
      <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 12, marginBottom: 20, alignItems: 'flex-start' }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: cor.agua, alignItems: 'center', justifyContent: 'center' }}>
          <Icone nome="check" tamanho={28} cor={cor.branco} espessura={3} />
        </View>
        <View style={{ flex: 1 }}>
          <Texto v="tituloForte" t={28} c={cor.azulEscuro}>Consulta marcada</Texto>
          <Texto c={cor.tintaSuave}>Ela já está em Minhas consultas. Guarde um lembrete para não esquecer.</Texto>
        </View>
      </View>

      <Ficha consulta={consulta} />

      {/* Lembrete: pedido por 10 de 18. "Esqueci a consulta" apareceu em 8 de 18. */}
      <View style={{ marginTop: 20, gap: 10 }}>
        <BotaoLink para={urlLembrete(consulta)} icone="sino">Pôr lembrete no calendário</BotaoLink>
        <Botao variante="secundario" icone="compartilhar" onPress={async () => {
          const r = await compartilharConsulta(consulta)
          if (r !== 'cancelado') setEnviado('Pronto. Escolha a pessoa para quem quer mandar.')
        }}>Avisar um familiar</Botao>
        <BotaoLink para={urlMapa(`${consulta.clinica.nome}, ${consulta.clinica.endereco}`)} variante="secundario" icone="mapa">Ver como chegar</BotaoLink>
        <BotaoLink para="/paciente/consultas" variante="secundario" icone="consultas">Ver minhas consultas</BotaoLink>
      </View>
      {enviado ? <Texto c={cor.tintaSuave} estilo={{ marginTop: 12 }} accessibilityLiveRegion="polite">{enviado}</Texto> : null}

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 24, borderRadius: 12, backgroundColor: cor.solFundo, padding: 14 }}>
        <View style={{ marginTop: 3 }}><Icone nome="info" tamanho={20} cor={cor.aviso} /></View>
        <Texto c={cor.aviso} estilo={{ flex: 1 }}>Chegue 15 minutos antes e leve um documento com foto.</Texto>
      </View>
      <View style={{ marginTop: 16 }}><BotaoLink para="/paciente/inicio" variante="discreto" icone="inicio">Voltar ao início</BotaoLink></View>
    </>
  )
}
