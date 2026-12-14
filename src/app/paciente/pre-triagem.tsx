import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { ScrollView, View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { TAMANHO_MAXIMO_MENSAGEM, triagens, type RespostaTriagem } from '@/api/triagem'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { Aviso, Botao, BotaoLink, Cabecalho, Entrada, Texto } from '@/componentes/ui'
import { cor } from '@/tema'
import { abrirLink } from '@/utils/acoes'

// Pré-triagem por conversa. A pessoa descreve o que sente, a IA da API faz
// poucas perguntas e, no fim, indica a especialidade. É só uma orientação
// inicial: quem avalia o caso é o médico. Em sinal de alerta, a API encerra a
// conversa na hora e manda ligar para o 192 (SAMU). A chave da IA fica só no
// servidor, o app apenas chama POST /triagens.

interface Mensagem {
  autor: 'paciente' | 'assistente'
  texto: string
}

const ABERTURA: Mensagem = {
  autor: 'assistente',
  texto: 'Olá! Eu ajudo a escolher qual médico procurar. Conte com suas palavras o que você está sentindo.',
}

function Ligar192({ cor: c }: { cor: string }) {
  return (
    <Texto v="negrito" c={c} estilo={{ textDecorationLine: 'underline' }} onPress={() => abrirLink('tel:192')}>192 (SAMU)</Texto>
  )
}

export default function PreTriagem() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([ABERTURA])
  const [texto, setTexto] = useState('')
  const [idTriagem, setIdTriagem] = useState<number | undefined>()
  const [resultado, setResultado] = useState<RespostaTriagem | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null)

  const encerrada = resultado?.finalizada === true
  const urgente = resultado?.alerta === 'URGENTE'

  // Mantém a última mensagem à vista.
  useEffect(() => {
    const t = setTimeout(() => rolagem.current?.scrollToEnd({ animated: true }), 100)
    return () => clearTimeout(t)
  }, [mensagens, enviando, resultado])

  async function enviar() {
    const mensagem = texto.trim()
    if (!mensagem || enviando || encerrada) return
    setErro(null)
    setEnviando(true)
    setMensagens((m) => [...m, { autor: 'paciente', texto: mensagem }])
    setTexto('')
    try {
      const r = await triagens.enviar(mensagem, idTriagem)
      setIdTriagem(r.idTriagem)
      setResultado(r)
      setMensagens((m) => [...m, { autor: 'assistente', texto: r.resposta }])
    } catch (e) {
      // Devolve o texto ao campo para a pessoa não ter que digitar de novo.
      setMensagens((m) => m.slice(0, -1))
      setTexto(mensagem)
      setErro(mensagemDeErro(e))
    } finally {
      setEnviando(false)
    }
  }

  function recomecar() {
    setMensagens([ABERTURA])
    setTexto('')
    setIdTriagem(undefined)
    setResultado(null)
    setErro(null)
  }

  return (
    <Pagina refRolagem={rolagem}>
      <Cabecalho titulo="Conversar sobre o que sinto" voltar={{ para: '/paciente/guia', texto: 'Ajuda para escolher' }}
        subtitulo="Conte o que está sentindo e indicamos qual especialidade procurar." />

      <Aviso tipo="erro" titulo="É uma emergência?" estilo={{ marginBottom: 16 }}>
        <Texto c={cor.perigoTexto}>
          Dor forte no peito, falta de ar, fraqueza de um lado do corpo ou desmaio: não espere consulta. Ligue <Ligar192 cor={cor.perigoTexto} /> ou vá a uma emergência.
        </Texto>
      </Aviso>

      <View accessibilityLabel="Conversa" style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 12, gap: 12 }}>
        <View accessibilityLiveRegion="polite" style={{ gap: 12, minHeight: 160 }}>
          {mensagens.map((m, i) => (
            <View key={i} style={{ alignItems: m.autor === 'paciente' ? 'flex-end' : 'flex-start' }}>
              <View style={{ maxWidth: '88%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: m.autor === 'paciente' ? cor.azul : cor.azulClaro }}>
                <Texto c={m.autor === 'paciente' ? cor.branco : cor.azulEscuro}
                  accessibilityLabel={`${m.autor === 'paciente' ? 'Você' : 'Assistente'}: ${m.texto}`}>{m.texto}</Texto>
              </View>
            </View>
          ))}
          {enviando ? (
            <View style={{ alignItems: 'flex-start' }} accessibilityRole="progressbar">
              <View style={{ borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: cor.azulClaro }}>
                <Texto c={cor.tintaSuave}>Pensando…</Texto>
              </View>
            </View>
          ) : null}
        </View>

        {!encerrada ? (
          <View style={{ gap: 8, borderTopWidth: 1, borderColor: cor.linha, paddingTop: 12 }}>
            <Texto v="negrito">Sua mensagem</Texto>
            <Entrada multiline value={texto} onChangeText={setTexto} maxLength={TAMANHO_MAXIMO_MENSAGEM} editable={!enviando}
              placeholder="Exemplo: estou com dor no joelho há três dias" accessibilityLabel="Sua mensagem" />
            {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
            <Botao icone="avancar" carregando={enviando} disabled={!texto.trim()} onPress={enviar}>Enviar</Botao>
          </View>
        ) : null}
      </View>

      {encerrada && resultado ? (
        <View accessibilityLiveRegion="polite" style={{ marginTop: 20, gap: 14 }}>
          {urgente ? (
            <Aviso tipo="erro" titulo="Procure atendimento agora">
              <Texto c={cor.perigoTexto}>Ligue <Ligar192 cor={cor.perigoTexto} /> ou vá à emergência mais próxima. Não espere uma consulta marcada.</Texto>
            </Aviso>
          ) : (
            <>
              {resultado.alerta === 'ATENCAO' ? (
                <Aviso tipo="alerta" titulo="Fique atento">Se piorar, procure atendimento sem esperar a consulta.</Aviso>
              ) : null}

              {resultado.recomendacoes.length > 0 ? (
                <View style={{ borderWidth: 2, borderColor: cor.azul, borderRadius: 16, backgroundColor: cor.branco, overflow: 'hidden' }}>
                  <View style={{ backgroundColor: cor.azul, padding: 18 }}>
                    <Texto c="rgba(255,255,255,0.85)">Sugestão de especialidade</Texto>
                    <Texto v="tituloForte" t={26} c={cor.branco}>Quem pode ajudar</Texto>
                  </View>
                  {resultado.recomendacoes.map((r, i) => (
                    <View key={r.idEspecialidade} style={{ gap: 12, padding: 18, borderTopWidth: i === 0 ? 0 : 1, borderColor: cor.linha }}>
                      <View>
                        <Texto v="titulo" t={21}>{r.nome}</Texto>
                        {r.motivo ? <Texto c={cor.tintaSuave}>{r.motivo}</Texto> : null}
                      </View>
                      <BotaoLink para={`/paciente/agendar?especialidade=${r.idEspecialidade}`} icone="calendarioMais">Marcar com {r.nome}</BotaoLink>
                    </View>
                  ))}
                </View>
              ) : null}

              {resultado.foraDoApp ? (
                <Aviso tipo="info" titulo={`${resultado.foraDoApp.nome} não está no aplicativo no momento`}>
                  {resultado.foraDoApp.orientacao || resultado.foraDoApp.motivo}
                </Aviso>
              ) : null}
            </>
          )}

          <View style={{ flexDirection: 'row', gap: 8, borderRadius: 12, backgroundColor: cor.solFundo, padding: 12 }}>
            <View style={{ marginTop: 3 }}><Icone nome="info" tamanho={20} cor={cor.aviso} /></View>
            <Texto c={cor.aviso} estilo={{ flex: 1 }}>
              {resultado.aviso || 'É só uma orientação inicial, não é diagnóstico. Quem avalia o seu caso é o médico, na consulta.'}
            </Texto>
          </View>

          <Botao variante="secundario" icone="recarregar" onPress={recomecar}>Começar outra conversa</Botao>
          <BotaoLink para="/paciente/agendar" variante="secundario">Escolher a especialidade sozinho</BotaoLink>
        </View>
      ) : null}
    </Pagina>
  )
}
