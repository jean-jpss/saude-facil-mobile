import { useRouter, type Href } from 'expo-router'
import { Pressable, View } from 'react-native'
import { agenda, clinicas, especialidades, profissionais } from '@/api/servicos'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { BotaoLink, Cabecalho, Carregando, Divisor, ErroCarregar, Secao, SeloStatus, Texto } from '@/componentes/ui'
import { cor } from '@/tema'
import { hojeRecife, hora, partes, somarDias } from '@/utils/datas'
import { useCarregar } from '@/utils/useCarregar'

export default function Painel() {
  const hoje = hojeRecife()
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [todas, cl, pr, es] = await Promise.all([
      agenda.listar(),
      clinicas.listar({ incluirInativas: true }),
      profissionais.listar({ incluirInativos: true }),
      especialidades.listar(true),
    ])
    const ativas = todas.filter((a) => a.status === 'AGENDADO' || a.status === 'CONFIRMADO')
    const daqui7 = somarDias(hoje, 7)
    return {
      deHoje: todas.filter((a) => partes(a.dataHora).data === hoje).sort((x, y) => Date.parse(x.dataHora) - Date.parse(y.dataHora)),
      semana: ativas.filter((a) => { const d = partes(a.dataHora).data; return d >= hoje && d <= daqui7 }).length,
      aguardando: ativas.filter((a) => a.status === 'AGENDADO' && Date.parse(a.dataHora) > Date.now()).length,
      clinicas: cl.filter((c) => c.ativo).length,
      profissionais: pr.filter((p) => p.ativo).length,
      especialidades: es.filter((e) => e.ativo).length,
    }
  })

  return (
    <Pagina>
      <Cabecalho titulo="Painel da administração" subtitulo="Resumo do que está acontecendo hoje." />
      {carregando && !dados ? <Carregando /> : erro || !dados ? <ErroCarregar mensagem={erro ?? ''} tentarDeNovo={recarregar} /> : (
        <>
          <View style={{ gap: 12 }}>
            <Numero para="/admin/consultas" valor={dados.deHoje.filter((a) => a.status !== 'CANCELADO').length} texto="consultas hoje" destaque />
            <Numero para="/admin/consultas" valor={dados.semana} texto="marcadas nos próximos 7 dias" />
            <Numero para="/admin/consultas" valor={dados.aguardando} texto="aguardando confirmação" />
          </View>

          <Secao titulo="Consultas de hoje">
            {dados.deHoje.length === 0 ? (
              <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: cor.linha, borderRadius: 16, padding: 18 }}>
                <Texto c={cor.tintaSuave}>Nenhuma consulta marcada para hoje.</Texto>
              </View>
            ) : (
              <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco }}>
                {dados.deHoje.map((a, i) => (
                  <View key={a.idAgendamento}>
                    {i > 0 ? <Divisor /> : null}
                    <View style={{ gap: 4, padding: 16 }}>
                      <Texto v="tituloForte" t={22} c={cor.azulEscuro}>{hora(a.dataHora)}</Texto>
                      <Texto v="negrito">{a.paciente.nome}</Texto>
                      <Texto c={cor.tintaSuave}>{a.especialidade.nome} com {a.profissional.nome}, {a.clinica.nome}</Texto>
                      <SeloStatus status={a.status} curto />
                    </View>
                  </View>
                ))}
              </View>
            )}
            <BotaoLink para="/admin/consultas" variante="discreto" tamanho="medio" largo={false}>Ver agenda completa</BotaoLink>
          </Secao>

          <Secao titulo="Cadastros">
            <View style={{ gap: 12 }}>
              <Atalho para="/admin/clinicas" icone="clinica" titulo="Clínicas" texto={`${dados.clinicas} ativas`} />
              <Atalho para="/admin/profissionais" icone="estetoscopio" titulo="Profissionais" texto={`${dados.profissionais} ativos`} />
              <Atalho para="/admin/especialidades" icone="coracao" titulo="Especialidades" texto={`${dados.especialidades} ativas`} />
              <Atalho para="/admin/pacientes" icone="pessoas" titulo="Pacientes" texto="Consultar cadastro" />
            </View>
          </Secao>
        </>
      )}
    </Pagina>
  )
}

function Numero({ para, valor, texto, destaque = false }: { para: string; valor: number; texto: string; destaque?: boolean }) {
  const router = useRouter()
  return (
    <Pressable accessibilityRole="button" onPress={() => router.replace(para as Href)}
      style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, borderRadius: 16, padding: 18, backgroundColor: destaque ? cor.azul : cor.branco, borderWidth: destaque ? 0 : 1, borderColor: cor.linha }}>
      <Texto v="tituloForte" t={38} c={destaque ? cor.sol : cor.azulEscuro}>{valor}</Texto>
      <Texto c={destaque ? 'rgba(255,255,255,0.9)' : cor.tintaSuave} estilo={{ flex: 1 }}>{texto}</Texto>
    </Pressable>
  )
}

function Atalho({ para, icone, titulo, texto }: { para: string; icone: string; titulo: string; texto: string }) {
  const router = useRouter()
  return (
    <Pressable accessibilityRole="button" onPress={() => router.replace(para as Href)}
      style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 14 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: cor.azulClaro, alignItems: 'center', justifyContent: 'center' }}>
        <Icone nome={icone} cor={cor.azul} />
      </View>
      <View style={{ flex: 1 }}>
        <Texto v="negrito">{titulo}</Texto>
        <Texto c={cor.tintaSuave}>{texto}</Texto>
      </View>
    </Pressable>
  )
}
