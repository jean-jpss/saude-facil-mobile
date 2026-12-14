import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { especialidades } from '@/api/servicos'
import type { Especialidade } from '@/api/tipos'
import { Icone } from '@/componentes/Icone'
import { Pagina } from '@/componentes/Layout'
import { Aviso, BotaoLink, Cabecalho, Carregando, ErroCarregar, Texto } from '@/componentes/ui'
import { cor } from '@/tema'
import { abrirLink } from '@/utils/acoes'
import { normalizar } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

// Ajuda para escolher a especialidade (pré-triagem da 1ª entrega).
//
// Na pesquisa, 8 de 18 participantes disseram que nem sempre sabem qual
// médico procurar. Ao mesmo tempo, a persona Seu Antônio desconfia de um app
// que "diz qual médico procurar" e tem dificuldade com palavras técnicas. Por
// isso a ajuda é uma pergunta só, em linguagem do dia a dia, mostra o motivo
// da sugestão, avisa que é só uma sugestão e sempre deixa escolher outra.

interface Opcao {
  icone: string
  titulo: string
  exemplos: string
  especialidade: string // nome como está no banco, comparado sem acento
}

const OPCOES: Opcao[] = [
  { icone: 'coracao', titulo: 'Coração ou pressão alta', exemplos: 'Palpitação, pressão alta, cansaço ao fazer esforço', especialidade: 'Cardiologia' },
  { icone: 'osso', titulo: 'Ossos, juntas ou costas', exemplos: 'Dor no joelho, no ombro, na coluna, depois de uma queda', especialidade: 'Ortopedia' },
  { icone: 'pele', titulo: 'Pele, cabelo ou unhas', exemplos: 'Manchas, coceira, ferida que não sara', especialidade: 'Dermatologia' },
  { icone: 'olhoSaude', titulo: 'Olhos e visão', exemplos: 'Vista embaçada, óculos, catarata', especialidade: 'Oftalmologia' },
  { icone: 'gota', titulo: 'Diabetes, tireoide ou hormônios', exemplos: 'Açúcar no sangue, tireoide, controle de peso', especialidade: 'Endocrinologia' },
  { icone: 'mulher', titulo: 'Saúde da mulher', exemplos: 'Exame preventivo, menopausa', especialidade: 'Ginecologia' },
  { icone: 'bengala', titulo: 'Acompanhamento da pessoa idosa', exemplos: 'Muitos remédios, memória, quedas, cuidado geral', especialidade: 'Geriatria' },
  { icone: 'duvida', titulo: 'Não sei ou é outra coisa', exemplos: 'Uma primeira avaliação, que encaminha se precisar', especialidade: 'Clinica Geral' },
]

export default function Guia() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => especialidades.listar())
  const [escolha, setEscolha] = useState<Opcao | null>(null)

  const achar = (nome: string) => dados?.find((e) => normalizar(e.nome) === normalizar(nome)) ?? null
  const sugerida: Especialidade | null = escolha ? achar(escolha.especialidade) ?? achar('Clinica Geral') : null
  // Mostra só as opções cuja especialidade existe no cadastro atual.
  const opcoes = dados ? OPCOES.filter((o) => achar(o.especialidade)) : []

  return (
    <Pagina>
      <Cabecalho titulo="Ajuda para escolher o médico" voltar={{ para: '/paciente/inicio', texto: 'Início' }}
        subtitulo="Responda uma pergunta e mostramos qual especialidade costuma cuidar disso." />

      <Aviso tipo="erro" titulo="É uma emergência?" estilo={{ marginBottom: 20 }}>
        <Texto c={cor.perigoTexto}>
          Dor forte no peito, falta de ar, fraqueza de um lado do corpo ou desmaio: não espere consulta. Ligue{' '}
          <Texto v="negrito" c={cor.perigoTexto} estilo={{ textDecorationLine: 'underline' }} onPress={() => abrirLink('tel:192')}>192 (SAMU)</Texto>
          {' '}ou vá a uma emergência.
        </Texto>
      </Aviso>

      <BotaoLink para="/paciente/pre-triagem" icone="duvida" variante="secundario">Prefiro conversar e contar o que sinto</BotaoLink>

      <View style={{ marginTop: 24 }}>
        {carregando && !dados ? <Carregando /> : erro ? <ErroCarregar mensagem={erro} tentarDeNovo={recarregar} /> : (
          <View style={{ gap: 12 }}>
            <Texto v="titulo" t={22}>O que você quer cuidar?</Texto>
            {opcoes.map((o) => {
              const sel = escolha?.titulo === o.titulo
              return (
                <Pressable key={o.titulo} accessibilityRole="button" accessibilityState={{ selected: sel }} onPress={() => setEscolha(o)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 2, borderRadius: 16, padding: 14,
                    borderColor: sel ? cor.azul : cor.linha, backgroundColor: sel ? cor.azulClaro : cor.branco }}>
                  <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? cor.azul : cor.aguaFundo }}>
                    <Icone nome={o.icone} tamanho={26} cor={sel ? cor.branco : cor.agua} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Texto v="negrito" t={19}>{o.titulo}</Texto>
                    <Texto c={cor.tintaSuave}>{o.exemplos}</Texto>
                  </View>
                </Pressable>
              )
            })}
          </View>
        )}
      </View>

      {escolha && sugerida ? (
        <View accessibilityLiveRegion="polite" style={{ marginTop: 28, borderWidth: 2, borderColor: cor.azul, borderRadius: 16, backgroundColor: cor.branco, overflow: 'hidden' }}>
          <View style={{ backgroundColor: cor.azul, padding: 18 }}>
            <Texto c="rgba(255,255,255,0.85)">Sugestão</Texto>
            <Texto v="tituloForte" t={28} c={cor.branco}>{sugerida.nome}</Texto>
            {sugerida.descricao ? <Texto c="rgba(255,255,255,0.9)">{sugerida.descricao}</Texto> : null}
          </View>
          <View style={{ padding: 18, gap: 14 }}>
            <Texto><Texto c={cor.tintaSuave}>Por que esta sugestão: </Texto>você escolheu <Texto v="negrito">{escolha.titulo.toLowerCase()}</Texto>.</Texto>
            <View style={{ flexDirection: 'row', gap: 8, borderRadius: 12, backgroundColor: cor.solFundo, padding: 12 }}>
              <View style={{ marginTop: 3 }}><Icone nome="info" tamanho={20} cor={cor.aviso} /></View>
              <Texto c={cor.aviso} estilo={{ flex: 1 }}>É só uma ajuda para escolher. Quem avalia o seu caso é o médico, na consulta.</Texto>
            </View>
            <BotaoLink para={`/paciente/agendar?especialidade=${sugerida.idEspecialidade}`} icone="calendarioMais">Marcar com {sugerida.nome}</BotaoLink>
            <BotaoLink para="/paciente/agendar" variante="secundario">Escolher outra</BotaoLink>
          </View>
        </View>
      ) : null}
    </Pagina>
  )
}
