import { useRouter, type Href } from 'expo-router'
import { Children, useState, type ReactNode } from 'react'
import {
  ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native'
import type { StatusAgendamento } from '@/api/tipos'
import { usePreferencias } from '@/contexto/Preferencias'
import { cor, fonte } from '@/tema'
import { abrirLink } from '@/utils/acoes'
import { Icone } from './Icone'

// ── Texto ─────────────────────────────────────────────────────────────────
// Todo texto passa por aqui para respeitar o tamanho de letra escolhido.

type VarianteTexto = 'corpo' | 'negrito' | 'titulo' | 'tituloForte'
const FONTE: Record<VarianteTexto, string> = {
  corpo: fonte.texto, negrito: fonte.negrito, titulo: fonte.titulo, tituloForte: fonte.tituloForte,
}

export function Texto({ v = 'corpo', t = 18, c = cor.tinta, estilo, children, ...resto }: {
  v?: VarianteTexto
  t?: number
  c?: string
  estilo?: StyleProp<TextStyle>
  children?: ReactNode
} & Omit<TextProps, 'style'>) {
  const { fs } = usePreferencias()
  const tamanho = fs(t)
  return (
    <Text {...resto} style={[{ fontFamily: FONTE[v], fontSize: tamanho, lineHeight: tamanho * (v === 'corpo' || v === 'negrito' ? 1.4 : 1.2), color: c }, estilo]}>
      {children}
    </Text>
  )
}

// ── Botões ────────────────────────────────────────────────────────────────
// Altura mínima de 58 px no tamanho normal. "Botões pequenos" apareceu em
// 7 de 18 respostas da pesquisa.

type Variante = 'primario' | 'secundario' | 'perigo' | 'confirmar' | 'discreto'

const FUNDO: Record<Variante, { fundo: string; texto: string; borda: string }> = {
  primario: { fundo: cor.azul, texto: cor.branco, borda: cor.azul },
  confirmar: { fundo: cor.agua, texto: cor.branco, borda: cor.agua },
  perigo: { fundo: cor.perigo, texto: cor.branco, borda: cor.perigo },
  secundario: { fundo: cor.branco, texto: cor.azul, borda: cor.azul },
  discreto: { fundo: 'transparent', texto: cor.azul, borda: 'transparent' },
}

export function Botao({ children, onPress, variante = 'primario', tamanho = 'grande', largo = true, carregando = false, disabled = false, icone, estilo }: {
  children: ReactNode
  onPress?: () => void
  variante?: Variante
  tamanho?: 'grande' | 'medio'
  largo?: boolean
  carregando?: boolean
  disabled?: boolean
  icone?: string
  estilo?: StyleProp<ViewStyle>
}) {
  const { fs } = usePreferencias()
  const f = FUNDO[variante]
  const inativo = disabled || carregando
  const corTexto = inativo && variante !== 'discreto' ? (variante === 'secundario' ? cor.linhaForte : cor.branco) : f.texto
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: inativo, busy: carregando }}
      disabled={inativo} onPress={onPress}
      style={({ pressed }) => [{
        minHeight: fs(tamanho === 'grande' ? 58 : 48), paddingHorizontal: 18, paddingVertical: 8,
        borderRadius: 12, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: inativo && variante !== 'secundario' && variante !== 'discreto' ? cor.linhaForte : f.fundo,
        borderColor: inativo && variante !== 'discreto' ? (variante === 'secundario' ? cor.linha : cor.linhaForte) : f.borda,
        opacity: pressed ? 0.85 : 1, alignSelf: largo ? 'stretch' : 'flex-start',
      }, estilo]}>
      {carregando ? <ActivityIndicator color={corTexto} /> : icone ? <Icone nome={icone} tamanho={fs(22)} cor={corTexto} /> : null}
      <Texto v="negrito" t={tamanho === 'grande' ? 17 : 16} c={corTexto} estilo={{ textAlign: 'center', flexShrink: 1, textDecorationLine: variante === 'discreto' ? 'underline' : 'none' }}>
        {children}
      </Texto>
    </Pressable>
  )
}

/** Botão que leva a outra tela do app ou abre um link externo (mapa, telefone). */
export function BotaoLink({ para, ...resto }: { para: string } & Omit<Parameters<typeof Botao>[0], 'onPress'>) {
  const router = useRouter()
  const externo = /^(https?:|tel:|mailto:)/.test(para)
  return <Botao {...resto} onPress={() => (externo ? abrirLink(para) : router.push(para as Href))} />
}

// ── Formulário ────────────────────────────────────────────────────────────

export function Campo({ rotulo, ajuda, erro, opcional = false, children }: {
  rotulo: string
  ajuda?: ReactNode
  erro?: string | null
  opcional?: boolean
  children: ReactNode
}) {
  return (
    <View style={{ gap: 6 }}>
      <Texto v="negrito">
        {rotulo}{opcional ? <Texto c={cor.tintaSuave}> (opcional)</Texto> : null}
      </Texto>
      {ajuda ? <Texto t={15} c={cor.tintaSuave}>{ajuda}</Texto> : null}
      {children}
      {erro ? (
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }} accessibilityRole="alert">
          <View style={{ marginTop: 3 }}><Icone nome="alerta" tamanho={18} cor={cor.perigo} /></View>
          <Texto v="negrito" t={16} c={cor.perigo} estilo={{ flex: 1 }}>{erro}</Texto>
        </View>
      ) : null}
    </View>
  )
}

/** Campo de texto com altura mínima de toque (54 px no tamanho normal). */
export function Entrada({ invalido, estilo, ...resto }: { invalido?: boolean; estilo?: StyleProp<TextStyle> } & Omit<TextInputProps, 'style'>) {
  const { fs } = usePreferencias()
  const [foco, setFoco] = useState(false)
  return (
    <TextInput {...resto} onFocus={(e) => { setFoco(true); resto.onFocus?.(e) }} onBlur={(e) => { setFoco(false); resto.onBlur?.(e) }}
      placeholderTextColor="#6b7a8c"
      style={[{
        minHeight: fs(54), borderWidth: 2, borderRadius: 12, backgroundColor: cor.branco, paddingHorizontal: 14, paddingVertical: 8,
        fontFamily: fonte.texto, fontSize: fs(18), color: cor.tinta,
        borderColor: invalido ? cor.perigo : foco ? cor.azul : cor.linhaForte,
      }, resto.multiline ? { textAlignVertical: 'top', minHeight: fs(100) } : null, estilo]} />
  )
}

/** Campo de senha com botão "Mostrar" (6 de 18 pediram ajuda com a senha). */
export function EntradaSenha({ valor, aoMudar, invalido, autoComplete = 'current-password' }: {
  valor: string
  aoMudar: (v: string) => void
  invalido?: boolean
  autoComplete?: 'current-password' | 'new-password'
}) {
  const { fs } = usePreferencias()
  const [ver, setVer] = useState(false)
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <Entrada value={valor} onChangeText={aoMudar} secureTextEntry={!ver} autoCapitalize="none" autoCorrect={false}
          autoComplete={autoComplete} invalido={invalido} accessibilityLabel="Senha" />
      </View>
      <Pressable onPress={() => setVer((v) => !v)} accessibilityRole="button" accessibilityState={{ selected: ver }}
        style={{ minHeight: fs(54), borderWidth: 2, borderColor: cor.linha, borderRadius: 12, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icone nome={ver ? 'olhoFechado' : 'olho'} tamanho={fs(22)} cor={cor.azul} />
        <Texto v="negrito" t={16} c={cor.azul}>{ver ? 'Esconder' : 'Mostrar'}</Texto>
      </Pressable>
    </View>
  )
}

// ── Mensagens ─────────────────────────────────────────────────────────────

const TIPOS_AVISO = {
  info: { fundo: cor.azulClaro, borda: '#a9bcd3', texto: cor.azulEscuro, icone: 'info' },
  sucesso: { fundo: cor.aguaFundo, borda: '#8ccbc4', texto: cor.aguaTexto, icone: 'check' },
  alerta: { fundo: cor.solFundo, borda: cor.sol, texto: cor.aviso, icone: 'alerta' },
  erro: { fundo: cor.perigoFundo, borda: '#e2a29c', texto: cor.perigoTexto, icone: 'alerta' },
} as const

/** Verdadeiro quando o conteúdo é só texto e números (inclusive com interpolação). */
function soTexto(children: ReactNode): boolean {
  return Children.toArray(children).every((c) => typeof c === 'string' || typeof c === 'number')
}

export function Aviso({ tipo = 'info', titulo, children, acao, estilo }: {
  tipo?: keyof typeof TIPOS_AVISO
  titulo?: string
  children?: ReactNode
  acao?: ReactNode
  estilo?: StyleProp<ViewStyle>
}) {
  const t = TIPOS_AVISO[tipo]
  return (
    <View accessibilityRole={tipo === 'erro' ? 'alert' : undefined} accessibilityLiveRegion="polite"
      style={[{ flexDirection: 'row', gap: 12, borderWidth: 2, borderRadius: 12, padding: 14, backgroundColor: t.fundo, borderColor: t.borda }, estilo]}>
      <View style={{ marginTop: 3 }}><Icone nome={t.icone} tamanho={22} cor={t.texto} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        {titulo ? <Texto v="negrito" c={t.texto}>{titulo}</Texto> : null}
        {children ? (soTexto(children) ? <Texto c={t.texto}>{children}</Texto> : children) : null}
        {acao ? <View style={{ marginTop: 8, gap: 8 }}>{acao}</View> : null}
      </View>
    </View>
  )
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={texto} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 32 }}>
      <ActivityIndicator color={cor.azul} />
      <Texto c={cor.tintaSuave}>{texto}</Texto>
    </View>
  )
}

export function ErroCarregar({ mensagem, tentarDeNovo }: { mensagem: string; tentarDeNovo: () => void }) {
  return (
    <Aviso tipo="erro" titulo="Não conseguimos carregar"
      acao={<Botao variante="secundario" tamanho="medio" icone="recarregar" onPress={tentarDeNovo}>Tentar de novo</Botao>}>
      {mensagem}
    </Aviso>
  )
}

export function Vazio({ icone = 'calendario', titulo, children, acao }: { icone?: string; titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <View style={{ gap: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: cor.linha, borderRadius: 16, padding: 24, backgroundColor: 'rgba(255,255,255,0.6)' }}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: cor.azulClaro, alignItems: 'center', justifyContent: 'center' }}>
        <Icone nome={icone} tamanho={26} cor={cor.azul} />
      </View>
      <View style={{ gap: 4 }}>
        <Texto v="titulo" t={20}>{titulo}</Texto>
        {children ? <Texto c={cor.tintaSuave}>{children}</Texto> : null}
      </View>
      {acao}
    </View>
  )
}

// ── Status da consulta ────────────────────────────────────────────────────
// Texto e ícone, não só cor.

const STATUS: Record<StatusAgendamento, { texto: string; fundo: string; cor: string; icone: string }> = {
  AGENDADO: { texto: 'Marcada', fundo: cor.azulClaro, cor: cor.azul, icone: 'calendario' },
  CONFIRMADO: { texto: 'Confirmada pela clínica', fundo: cor.aguaFundo, cor: cor.agua, icone: 'check' },
  REALIZADO: { texto: 'Realizada', fundo: '#eef1f4', cor: cor.tintaSuave, icone: 'check' },
  CANCELADO: { texto: 'Cancelada', fundo: cor.perigoFundo, cor: cor.perigo, icone: 'fechar' },
}

export function SeloStatus({ status, curto = false }: { status: StatusAgendamento; curto?: boolean }) {
  const s = STATUS[status]
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: s.fundo }}>
      <Icone nome={s.icone} tamanho={16} cor={s.cor} espessura={2.5} />
      <Texto v="negrito" t={15} c={s.cor}>{curto && status === 'CONFIRMADO' ? 'Confirmada' : s.texto}</Texto>
    </View>
  )
}

// ── Estrutura de página ───────────────────────────────────────────────────

export function Cabecalho({ titulo, subtitulo, voltar, acoes }: {
  titulo: string
  subtitulo?: ReactNode
  voltar?: { para?: string; texto?: string }
  acoes?: ReactNode
}) {
  const router = useRouter()
  const { fs } = usePreferencias()
  return (
    <View style={{ gap: 12, marginBottom: 20 }}>
      {voltar ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Voltar para ${voltar.texto ?? 'a tela anterior'}`}
          onPress={() => (voltar.para ? router.replace(voltar.para as Href) : router.canGoBack() ? router.back() : router.replace('/'))}
          style={{ minHeight: fs(44), flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4 }}>
          <Icone nome="voltar" tamanho={fs(24)} cor={cor.azul} />
          <Texto v="negrito" c={cor.azul}>{voltar.texto ?? 'Voltar'}</Texto>
        </Pressable>
      ) : null}
      <View style={{ gap: 4 }}>
        <Texto v="titulo" t={28} c={cor.azulEscuro} accessibilityRole="header">{titulo}</Texto>
        {subtitulo ? (soTexto(subtitulo) ? <Texto c={cor.tintaSuave}>{subtitulo}</Texto> : subtitulo) : null}
      </View>
      {acoes}
    </View>
  )
}

export function Secao({ titulo, children, acao }: { titulo: string; children: ReactNode; acao?: ReactNode }) {
  return (
    <View style={{ marginTop: 28, gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Texto v="titulo" t={21} c={cor.azulEscuro} accessibilityRole="header">{titulo}</Texto>
        {acao}
      </View>
      {children}
    </View>
  )
}

export function Cartao({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) {
  return <View style={[{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 16 }, estilo]}>{children}</View>
}

/** Pares rótulo e valor, um embaixo do outro. */
export function Dados({ itens }: { itens: { rotulo: string; valor: ReactNode }[] }) {
  return (
    <View style={{ gap: 14 }}>
      {itens.map((i) => (
        <View key={i.rotulo}>
          <Texto t={15} c={cor.tintaSuave}>{i.rotulo}</Texto>
          {typeof i.valor === 'string' || i.valor === undefined || i.valor === null
            ? <Texto v="negrito">{i.valor || 'Não informado'}</Texto>
            : i.valor}
        </View>
      ))}
    </View>
  )
}

// ── Diálogo de confirmação ────────────────────────────────────────────────

export function Dialogo({ aberto, aoFechar, titulo, children, acoes }: {
  aberto: boolean
  aoFechar: () => void
  titulo: string
  children: ReactNode
  acoes: ReactNode
}) {
  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={aoFechar} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,39,66,0.55)', justifyContent: 'center', padding: 16 }}>
        <ScrollView style={{ flexGrow: 0, maxHeight: '90%' }} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ backgroundColor: cor.branco, borderRadius: 16, padding: 20, gap: 14, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <Texto v="titulo" t={22} c={cor.azulEscuro} accessibilityRole="header">{titulo}</Texto>
          <View style={{ gap: 12 }}>{children}</View>
          <View style={{ gap: 8, marginTop: 4 }}>{acoes}</View>
        </ScrollView>
      </View>
    </Modal>
  )
}

/** Abas simples com estado na tela (Marcadas / Anteriores). */
export function Abas<T extends string>({ valor, opcoes, aoMudar, rotulo }: {
  valor: T
  opcoes: { valor: T; texto: string; total?: number }[]
  aoMudar: (v: T) => void
  rotulo: string
}) {
  const { fs } = usePreferencias()
  return (
    <View accessibilityRole="tablist" accessibilityLabel={rotulo} style={{ flexDirection: 'row', gap: 4, backgroundColor: '#e3e9f0', borderRadius: 12, padding: 4 }}>
      {opcoes.map((o) => {
        const sel = valor === o.valor
        return (
          <Pressable key={o.valor} accessibilityRole="tab" accessibilityState={{ selected: sel }} onPress={() => aoMudar(o.valor)}
            style={{ flex: 1, minHeight: fs(44), borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: sel ? cor.branco : 'transparent' }}>
            <Texto v="negrito" t={16} c={sel ? cor.azulEscuro : cor.tintaSuave} estilo={{ textAlign: 'center' }}>
              {o.texto}{o.total !== undefined ? ` (${o.total})` : ''}
            </Texto>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Opção grande de uma lista de escolha única (especialidade, profissional). */
export function Opcao({ selecionada, aoClicar, children, desativada = false }: {
  selecionada: boolean
  aoClicar: () => void
  children: ReactNode
  desativada?: boolean
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: selecionada, disabled: desativada }} disabled={desativada} onPress={aoClicar}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderRadius: 16, padding: 16,
        backgroundColor: selecionada ? cor.azulClaro : cor.branco, borderColor: selecionada ? cor.azul : cor.linha, opacity: desativada ? 0.6 : 1 }}>
      <View style={{ flex: 1 }}>{children}</View>
      <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
        borderColor: selecionada ? cor.azul : cor.linhaForte, backgroundColor: selecionada ? cor.azul : 'transparent' }}>
        {selecionada ? <Icone nome="check" tamanho={18} cor={cor.branco} espessura={3} /> : null}
      </View>
    </Pressable>
  )
}

/** Botão de escolha em forma de pílula (filtros). */
export function Pilula({ texto, selecionada, aoClicar }: { texto: string; selecionada: boolean; aoClicar: () => void }) {
  const { fs } = usePreferencias()
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: selecionada }} onPress={aoClicar}
      style={{ minHeight: fs(44), borderRadius: 999, borderWidth: 2, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center',
        borderColor: selecionada ? cor.azul : cor.linha, backgroundColor: selecionada ? cor.azul : cor.branco }}>
      <Texto v="negrito" t={16} c={selecionada ? cor.branco : cor.tinta}>{texto}</Texto>
    </Pressable>
  )
}

/**
 * Lista de escolha no lugar do <select> da web: o campo mostra a opção
 * atual e, ao tocar, abre uma lista com todas.
 */
export function Seletor<T extends string | number>({ rotulo, valor, opcoes, aoMudar }: {
  rotulo: string
  valor: T
  opcoes: { valor: T; texto: string }[]
  aoMudar: (v: T) => void
}) {
  const { fs } = usePreferencias()
  const [aberto, setAberto] = useState(false)
  const atual = opcoes.find((o) => o.valor === valor)
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${rotulo}: ${atual?.texto ?? 'escolher'}. Toque para mudar.`} onPress={() => setAberto(true)}
        style={{ minHeight: fs(54), borderWidth: 2, borderColor: cor.linhaForte, borderRadius: 12, backgroundColor: cor.branco, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Texto estilo={{ flex: 1 }}>{atual?.texto ?? 'Escolher'}</Texto>
        <Icone nome="avancar" tamanho={fs(20)} cor={cor.tinta} />
      </Pressable>
      <Modal visible={aberto} transparent animationType="fade" onRequestClose={() => setAberto(false)} statusBarTranslucent>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,39,66,0.55)', justifyContent: 'center', padding: 16 }}>
          <View style={{ backgroundColor: cor.branco, borderRadius: 16, maxHeight: '80%', width: '100%', maxWidth: 520, alignSelf: 'center', overflow: 'hidden' }}>
            <View style={{ padding: 16, borderBottomWidth: 1, borderColor: cor.linha }}>
              <Texto v="titulo" t={20} c={cor.azulEscuro}>{rotulo}</Texto>
            </View>
            <ScrollView>
              {opcoes.map((o) => {
                const sel = o.valor === valor
                return (
                  <Pressable key={String(o.valor)} accessibilityRole="button" accessibilityState={{ selected: sel }}
                    onPress={() => { aoMudar(o.valor); setAberto(false) }}
                    style={{ minHeight: fs(54), paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: sel ? cor.azulClaro : cor.branco }}>
                    <Texto v={sel ? 'negrito' : 'corpo'} estilo={{ flex: 1 }}>{o.texto}</Texto>
                    {sel ? <Icone nome="check" tamanho={22} cor={cor.azul} espessura={3} /> : null}
                  </Pressable>
                )
              })}
            </ScrollView>
            <View style={{ padding: 12, borderTopWidth: 1, borderColor: cor.linha }}>
              <Botao variante="secundario" tamanho="medio" onPress={() => setAberto(false)}>Fechar</Botao>
            </View>
          </View>
        </View>
      </Modal>
    </>
  )
}

/** Lista de caixas de seleção, usada para especialidades e clínicas. */
export function Marcadores<T extends number>({ legenda, opcoes, marcados, aoMudar, ajuda }: {
  legenda: string
  opcoes: { id: T; nome: string }[]
  marcados: T[]
  aoMudar: (ids: T[]) => void
  ajuda?: string
}) {
  const { fs } = usePreferencias()
  return (
    <View style={{ gap: 8 }}>
      <Texto v="negrito">{legenda}</Texto>
      {ajuda ? <Texto t={15} c={cor.tintaSuave}>{ajuda}</Texto> : null}
      {opcoes.map((o) => {
        const sel = marcados.includes(o.id)
        return (
          <Pressable key={o.id} accessibilityRole="checkbox" accessibilityState={{ checked: sel }}
            onPress={() => aoMudar(sel ? marcados.filter((x) => x !== o.id) : [...marcados, o.id])}
            style={{ minHeight: fs(48), flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 2, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8,
              borderColor: sel ? cor.azul : cor.linha, backgroundColor: sel ? cor.azulClaro : cor.branco }}>
            <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
              borderColor: sel ? cor.azul : cor.linhaForte, backgroundColor: sel ? cor.azul : cor.branco }}>
              {sel ? <Icone nome="check" tamanho={16} cor={cor.branco} espessura={3} /> : null}
            </View>
            <Texto estilo={{ flex: 1 }}>{o.nome}</Texto>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Linha de uma lista de informações com ícone (detalhe da consulta). */
export function LinhaInfo({ icone, rotulo, valor, children }: { icone: string; rotulo: string; valor: string; children?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 16, alignItems: 'flex-start' }}>
      <View style={{ marginTop: 2 }}><Icone nome={icone} tamanho={22} cor={cor.agua} /></View>
      <View style={{ flex: 1 }}>
        <Texto t={15} c={cor.tintaSuave}>{rotulo}</Texto>
        <Texto v="negrito">{valor}</Texto>
        {children}
      </View>
    </View>
  )
}

export function Divisor() {
  return <View style={{ height: 1, backgroundColor: cor.linha }} />
}

/** Texto de link sublinhado (por exemplo, "Mostrar" ao lado do CPF). */
export function LinkTexto({ children, onPress, rotuloAcessivel }: { children: string; onPress: () => void; rotuloAcessivel?: string }) {
  const { fs } = usePreferencias()
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={rotuloAcessivel} onPress={onPress} style={{ minHeight: fs(40), justifyContent: 'center', alignSelf: 'flex-start' }}>
      <Texto v="negrito" t={16} c={cor.azul} estilo={{ textDecorationLine: 'underline' }}>{children}</Texto>
    </Pressable>
  )
}

/** Caixa de marcar simples (por exemplo, "Mostrar fechados"). */
export function Caixa({ marcada, aoMudar, texto }: { marcada: boolean; aoMudar: (v: boolean) => void; texto: string }) {
  const { fs } = usePreferencias()
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: marcada }} onPress={() => aoMudar(!marcada)}
      style={{ minHeight: fs(44), flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 26, height: 26, borderRadius: 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
        borderColor: marcada ? cor.azul : cor.linhaForte, backgroundColor: marcada ? cor.azul : cor.branco }}>
        {marcada ? <Icone nome="check" tamanho={18} cor={cor.branco} espessura={3} /> : null}
      </View>
      <Texto v="negrito">{texto}</Texto>
    </Pressable>
  )
}

export function EtiquetaAtivo({ ativo }: { ativo: boolean }) {
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2, backgroundColor: ativo ? cor.aguaFundo : cor.cinzaFundo }}>
      <Texto v="negrito" t={14} c={ativo ? cor.agua : cor.tintaSuave}>{ativo ? 'Ativo' : 'Desativado'}</Texto>
    </View>
  )
}
