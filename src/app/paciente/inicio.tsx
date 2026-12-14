import { useRouter, type Href } from 'expo-router'
import { Pressable, View } from 'react-native'
import { agendamentos } from '@/api/servicos'
import { Ficha } from '@/componentes/Ficha'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { Aviso, BotaoLink, Carregando, ErroCarregar, Secao, Texto, Vazio } from '@/componentes/ui'
import { useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import { urlLembrete, urlMapa } from '@/utils/acoes'
import { LIMITE_CONSULTAS, separarConsultas } from '@/utils/consultas'
import { dataPorExtenso, hojeRecife } from '@/utils/datas'
import { plural, primeiroNome } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export default function Inicio() {
  const { usuario } = useSessao()
  const router = useRouter()
  const { dados, carregando, erro, recarregar } = useCarregar(() => agendamentos.meus())
  const { proximas } = separarConsultas(dados ?? [])
  const proxima = proximas[0]
  const noLimite = proximas.length >= LIMITE_CONSULTAS

  return (
    <Pagina>
      <View style={{ marginBottom: 20 }}>
        <Texto c={cor.tintaSuave}>{capitalizar(dataPorExtenso(hojeRecife()))}</Texto>
        <Texto v="tituloForte" t={32} c={cor.azulEscuro}>Olá, {primeiroNome(usuario?.nome)}</Texto>
      </View>

      {/* Ação principal: 14 de 18 participantes queriam ver horários livres na hora. */}
      <View style={{ gap: 12 }}>
        <Pressable accessibilityRole="button" onPress={() => router.push((noLimite ? '/paciente/consultas' : '/paciente/agendar') as Href)}
          style={{ minHeight: 120, justifyContent: 'space-between', gap: 12, borderRadius: 16, backgroundColor: cor.azul, padding: 20 }}>
          <Icone nome="calendarioMais" tamanho={32} cor={cor.sol} />
          <View>
            <Texto v="tituloForte" t={23} c={cor.branco}>Marcar consulta</Texto>
            <Texto c="rgba(255,255,255,0.85)">Veja os horários livres agora</Texto>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/paciente/guia')}
          style={{ minHeight: 120, justifyContent: 'space-between', gap: 12, borderRadius: 16, borderWidth: 2, borderColor: 'rgba(23,55,94,0.2)', backgroundColor: cor.branco, padding: 20 }}>
          <Icone nome="duvida" tamanho={32} cor={cor.agua} />
          <View>
            <Texto v="tituloForte" t={20} c={cor.azulEscuro}>Não sei qual médico procurar</Texto>
            <Texto c={cor.tintaSuave}>Responda uma pergunta ou converse com o assistente</Texto>
          </View>
        </Pressable>
      </View>

      {noLimite ? (
        <Aviso tipo="alerta" titulo={`Você já tem ${LIMITE_CONSULTAS} consultas marcadas`} estilo={{ marginTop: 16 }}>
          Esse é o limite por pessoa. Para marcar outra, cancele uma das consultas que você não vai usar.
        </Aviso>
      ) : null}

      <Secao titulo="Sua próxima consulta">
        {carregando && !dados ? <Carregando texto="Buscando suas consultas…" /> : erro ? (
          <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} />
        ) : proxima ? (
          <View style={{ gap: 12 }}>
            <Ficha consulta={proxima} para={`/paciente/consultas/${proxima.idAgendamento}`} />
            <BotaoLink para={urlMapa(`${proxima.clinica.nome}, ${proxima.clinica.endereco}`)} variante="secundario" tamanho="medio" icone="mapa">Como chegar</BotaoLink>
            <BotaoLink para={urlLembrete(proxima)} variante="secundario" tamanho="medio" icone="sino">Lembrete no calendário</BotaoLink>
            {proximas.length > 1 ? <BotaoLink para="/paciente/consultas" variante="discreto" tamanho="medio">{`Ver todas (${proximas.length})`}</BotaoLink> : null}
          </View>
        ) : (
          <Vazio titulo="Você não tem consulta marcada.">Quando marcar, ela aparece aqui com dia, hora e endereço.</Vazio>
        )}
      </Secao>

      <Secao titulo="Atalhos">
        <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, overflow: 'hidden' }}>
          <Atalho para="/paciente/consultas" icone="consultas" titulo="Minhas consultas"
            texto={dados ? `${plural(proximas.length, 'marcada', 'marcadas')} de ${LIMITE_CONSULTAS} possíveis` : 'Marcadas e anteriores'} />
          <Atalho para="/paciente/clinicas" icone="clinica" titulo="Clínicas e endereços" texto="Horário de funcionamento, telefone e como chegar" />
          <Atalho para="/paciente/perfil" icone="letra" titulo="Meus dados e tamanho da letra" texto="Alterar telefone, e-mail e aparência" ultimo />
        </View>
      </Secao>
    </Pagina>
  )
}

function Atalho({ para, icone, titulo, texto, ultimo = false }: { para: string; icone: string; titulo: string; texto: string; ultimo?: boolean }) {
  const router = useRouter()
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(para as Href)}
      style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: ultimo ? 0 : 1, borderColor: cor.linha }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: cor.azulClaro, alignItems: 'center', justifyContent: 'center' }}>
        <Icone nome={icone} cor={cor.azul} />
      </View>
      <View style={{ flex: 1 }}>
        <Texto v="negrito">{titulo}</Texto>
        <Texto t={15} c={cor.tintaSuave}>{texto}</Texto>
      </View>
      <Icone nome="avancar" cor={cor.tintaSuave} />
    </Pressable>
  )
}
