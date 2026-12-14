import { Redirect, Stack, usePathname, useRouter, type Href } from 'expo-router'
import { useEffect, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, type RefreshControlProps } from 'react-native'
import type { ComponentRef, Ref } from 'react'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { ouvirLentidao } from '@/api/http'
import type { TipoUsuario } from '@/api/tipos'
import { usePreferencias, type TamanhoLetra } from '@/contexto/Preferencias'
import { rotaInicial, useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import { Icone, Marca } from './Icone'
import { Aviso, Carregando, Dialogo, Texto } from './ui'

interface ItemMenu { para: string; texto: string; icone: string }

const MENUS: Record<TipoUsuario, ItemMenu[]> = {
  PACIENTE: [
    { para: '/paciente/inicio', texto: 'Início', icone: 'inicio' },
    { para: '/paciente/agendar', texto: 'Marcar', icone: 'calendarioMais' },
    { para: '/paciente/consultas', texto: 'Consultas', icone: 'consultas' },
    { para: '/paciente/clinicas', texto: 'Clínicas', icone: 'clinica' },
    { para: '/paciente/perfil', texto: 'Perfil', icone: 'usuario' },
  ],
  PROFISSIONAL: [
    { para: '/profissional', texto: 'Agenda', icone: 'calendario' },
    { para: '/profissional/horarios', texto: 'Horários', icone: 'relogio' },
    { para: '/profissional/conta', texto: 'Conta', icone: 'usuario' },
  ],
  ADMINISTRADOR: [
    { para: '/admin', texto: 'Painel', icone: 'painel' },
    { para: '/admin/consultas', texto: 'Consultas', icone: 'consultas' },
    { para: '/admin/clinicas', texto: 'Clínicas', icone: 'clinica' },
    { para: '/admin/profissionais', texto: 'Profissionais', icone: 'estetoscopio' },
    { para: '/admin/especialidades', texto: 'Especialidades', icone: 'coracao' },
    { para: '/admin/pacientes', texto: 'Pacientes', icone: 'pessoas' },
    { para: '/admin/conta', texto: 'Conta', icone: 'usuario' },
  ],
}

// Na barra inferior cabem quatro itens com rótulo legível. O paciente vê as
// clínicas pelo Início; o administrador abre o menu completo em "Mais".
const NA_BARRA: Record<TipoUsuario, string[]> = {
  PACIENTE: ['/paciente/inicio', '/paciente/agendar', '/paciente/consultas', '/paciente/perfil'],
  PROFISSIONAL: ['/profissional', '/profissional/horarios', '/profissional/conta'],
  ADMINISTRADOR: ['/admin', '/admin/consultas', '/admin/clinicas'],
}

/** Item ativo: a rota exata ou uma tela filha (ex.: /admin/clinicas/nova). */
function ativo(caminho: string, item: string, raiz: string) {
  if (item === raiz) return caminho === raiz
  return caminho === item || caminho.startsWith(`${item}/`)
}

/**
 * Estrutura comum de cada perfil: confere a sessão, mostra a pilha de telas
 * e a barra de navegação inferior. Cada pasta (paciente, profissional,
 * admin) usa este componente no seu _layout.tsx.
 */
export function AreaDoPerfil({ perfil }: { perfil: TipoUsuario }) {
  const { usuario, pronto } = useSessao()
  const caminho = usePathname()
  const router = useRouter()
  const [menuAberto, setMenuAberto] = useState(false)

  if (!pronto) return <View style={{ flex: 1, backgroundColor: cor.papel, padding: 24 }}><Carregando /></View>
  if (!usuario) return <Redirect href="/" />
  if (usuario.tipoUsuario !== perfil) return <Redirect href={rotaInicial(usuario.tipoUsuario) as Href} />

  const itens = MENUS[perfil]
  const naBarra = itens.filter((i) => NA_BARRA[perfil].includes(i.para))
  const temMais = naBarra.length < itens.length && perfil !== 'PACIENTE'
  const raiz = itens[0].para

  return (
    <View style={{ flex: 1, backgroundColor: cor.papel }}>
      <TopoApp />
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cor.papel }, animation: 'fade' }} />
      </View>
      <BarraInferior>
        {naBarra.map((i) => {
          const sel = ativo(caminho, i.para, raiz)
          return (
            <ItemBarra key={i.para} texto={i.texto} icone={i.icone} selecionado={sel} aoClicar={() => router.replace(i.para as Href)} />
          )
        })}
        {temMais ? <ItemBarra texto="Mais" icone="menu" selecionado={false} aoClicar={() => setMenuAberto(true)} /> : null}
      </BarraInferior>
      <Dialogo aberto={menuAberto} aoFechar={() => setMenuAberto(false)} titulo="Menu"
        acoes={<Pressable accessibilityRole="button" onPress={() => setMenuAberto(false)} style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}><Texto v="negrito" c={cor.azul}>Fechar</Texto></Pressable>}>
        {itens.map((i) => {
          const sel = ativo(caminho, i.para, raiz)
          return (
            <Pressable key={i.para} accessibilityRole="button" accessibilityState={{ selected: sel }}
              onPress={() => { setMenuAberto(false); router.replace(i.para as Href) }}
              style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, paddingHorizontal: 12, backgroundColor: sel ? cor.azulClaro : 'transparent' }}>
              <Icone nome={i.icone} cor={sel ? cor.azulEscuro : cor.tinta} />
              <Texto v="negrito" c={sel ? cor.azulEscuro : cor.tinta}>{i.texto}</Texto>
            </Pressable>
          )
        })}
      </Dialogo>
    </View>
  )
}

function TopoApp() {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ paddingTop: insets.top + 6, paddingBottom: 8, paddingHorizontal: 16, backgroundColor: cor.branco, borderBottomWidth: 1, borderColor: cor.linha, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
        <Marca tamanho={34} comFundo={false} />
        <Texto v="tituloForte" t={20} c={cor.azulEscuro} numberOfLines={1}>Saúde Fácil</Texto>
      </View>
      <BotaoLetra />
    </View>
  )
}

function BarraInferior({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: cor.branco, borderTopWidth: 1, borderColor: cor.linha, paddingTop: 6, paddingHorizontal: 8, paddingBottom: Math.max(insets.bottom, 6) }}>
      {children}
    </View>
  )
}

function ItemBarra({ texto, icone, selecionado, aoClicar }: { texto: string; icone: string; selecionado: boolean; aoClicar: () => void }) {
  const { fs } = usePreferencias()
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: selecionado }} onPress={aoClicar}
      style={{ flex: 1, minHeight: fs(56), alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 12 }}>
      <View style={{ height: 32, width: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: selecionado ? cor.sol : 'transparent' }}>
        <Icone nome={icone} tamanho={24} cor={selecionado ? cor.azulEscuro : cor.tintaSuave} espessura={selecionado ? 2.4 : 2} />
      </View>
      <Texto v={selecionado ? 'negrito' : 'corpo'} t={14} c={selecionado ? cor.azulEscuro : cor.tintaSuave} numberOfLines={1}>{texto}</Texto>
    </Pressable>
  )
}

// ── Tamanho da letra ──────────────────────────────────────────────────────

const ORDEM: TamanhoLetra[] = ['normal', 'grande', 'maior']
const NOME_TAMANHO: Record<TamanhoLetra, string> = { normal: 'normal', grande: 'grande', maior: 'muito grande' }

function BotaoLetra() {
  const { letra, setLetra } = usePreferencias()
  const proximo = ORDEM[(ORDEM.indexOf(letra) + 1) % ORDEM.length]
  return (
    <Pressable accessibilityRole="button" onPress={() => setLetra(proximo)}
      accessibilityLabel={`Tamanho da letra: ${NOME_TAMANHO[letra]}. Tocar muda para ${NOME_TAMANHO[proximo]}.`}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 2, borderColor: cor.linha, borderRadius: 12, paddingHorizontal: 10 }}>
      <Icone nome="letra" tamanho={22} cor={cor.azulEscuro} />
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {ORDEM.map((t) => <View key={t} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: ORDEM.indexOf(t) <= ORDEM.indexOf(letra) ? cor.azul : cor.linha }} />)}
      </View>
    </Pressable>
  )
}

export function SeletorLetra() {
  const { letra, setLetra } = usePreferencias()
  return (
    <View style={{ gap: 6 }}>
      <Texto v="negrito">Tamanho da letra</Texto>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {ORDEM.map((t, i) => (
          <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: letra === t }} accessibilityLabel={`Letra ${NOME_TAMANHO[t]}`} onPress={() => setLetra(t)}
            style={{ flex: 1, minHeight: 52, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
              borderColor: letra === t ? cor.azul : cor.linhaForte, backgroundColor: letra === t ? cor.azul : cor.branco }}>
            <Texto v="tituloForte" estilo={{ fontSize: [18, 22, 27][i], lineHeight: 32 }} c={letra === t ? cor.branco : cor.azulEscuro}>A</Texto>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

// ── Página rolável ────────────────────────────────────────────────────────

/** Faz o servidor acordando aparecer como aviso (o Render gratuito hiberna). */
export function AvisoLentidao() {
  const [lento, setLento] = useState(false)
  useEffect(() => ouvirLentidao((n) => setLento(n > 0)), [])
  if (!lento) return null
  return (
    <Aviso tipo="info" titulo="O servidor está acordando" estilo={{ marginBottom: 16 }}>
      Na primeira vez do dia pode levar até um minuto. Pode esperar, a tela vai continuar sozinha.
    </Aviso>
  )
}

/** Conteúdo de cada tela: rolagem, margens, teclado e o aviso de lentidão. */
export function Pagina({ children, refreshControl, refRolagem }: {
  children: ReactNode
  refreshControl?: React.ReactElement<RefreshControlProps>
  refRolagem?: Ref<ComponentRef<typeof ScrollView>>
}) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={refRolagem} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}
        contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', maxWidth: 720, alignSelf: 'center' }}>
        <AvisoLentidao />
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

/** Tela sem barra inferior nem login (entrada e cadastro). */
export function PaginaPublica({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cor.papel }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <AvisoLentidao />
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}
