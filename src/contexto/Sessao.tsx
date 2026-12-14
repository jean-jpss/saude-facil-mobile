import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { definirAoExpirarSessao, definirToken } from '@/api/http'
import { autenticacao } from '@/api/servicos'
import type { NovoPaciente, UsuarioSessao } from '@/api/tipos'
import { gravarSeguro, lerSeguro } from '@/armazenamento'

// A sessão fica guardada no aparelho para a pessoa não precisar digitar a
// senha a cada visita: "lembrar senha" apareceu em 6 de 18 respostas da
// pesquisa. O token expira no prazo definido pela API (JWT_EXPIRACAO).
const CHAVE = 'saude-facil.sessao'

interface SessaoGuardada {
  token: string
  usuario: UsuarioSessao
}

interface ValorSessao {
  /** false enquanto o app lê do aparelho a sessão guardada. */
  pronto: boolean
  usuario: UsuarioSessao | null
  entrar: (identificador: string, senha: string) => Promise<UsuarioSessao>
  cadastrar: (dados: NovoPaciente) => Promise<UsuarioSessao>
  sair: (aviso?: string) => void
  atualizarNome: (nome: string) => void
  aviso: string | null
  limparAviso: () => void
}

const Contexto = createContext<ValorSessao | null>(null)

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/** Decodifica base64 sem depender de atob, que varia entre as plataformas. */
function base64ParaTexto(b64: string) {
  const limpo = b64.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '')
  let bits = 0
  let valor = 0
  const bytes: number[] = []
  for (const c of limpo) {
    const i = ALFABETO.indexOf(c)
    if (i < 0) continue
    valor = (valor << 6) | i
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((valor >> bits) & 0xff)
    }
  }
  try {
    return decodeURIComponent(bytes.map((b) => `%${b.toString(16).padStart(2, '0')}`).join(''))
  } catch {
    return String.fromCharCode(...bytes)
  }
}

function expirado(token: string) {
  try {
    const carga = JSON.parse(base64ParaTexto(token.split('.')[1]))
    return typeof carga.exp === 'number' && carga.exp * 1000 < Date.now()
  } catch {
    return true
  }
}

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<SessaoGuardada | null>(null)
  const [pronto, setPronto] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  const aplicar = useCallback((s: SessaoGuardada | null) => {
    definirToken(s?.token ?? null)
    void gravarSeguro(CHAVE, s ? JSON.stringify(s) : null)
    setSessao(s)
  }, [])

  // Ao abrir o app, recupera a sessão guardada se o token ainda vale.
  useEffect(() => {
    let ativo = true
    lerSeguro(CHAVE).then((bruto) => {
      if (!ativo) return
      let s: SessaoGuardada | null = null
      try {
        s = bruto ? (JSON.parse(bruto) as SessaoGuardada) : null
      } catch {
        s = null
      }
      if (s && (!s.token || expirado(s.token))) {
        void gravarSeguro(CHAVE, null)
        s = null
      }
      definirToken(s?.token ?? null)
      setSessao(s)
      setPronto(true)
    })
    return () => {
      ativo = false
    }
  }, [])

  const sair = useCallback((mensagem?: string) => {
    aplicar(null)
    setAviso(mensagem ?? null)
  }, [aplicar])

  useEffect(() => {
    definirAoExpirarSessao(() => sair('Por segurança, sua sessão terminou. Entre de novo para continuar.'))
  }, [sair])

  const entrar = useCallback(async (identificador: string, senha: string) => {
    const r = await autenticacao.entrar(identificador, senha)
    aplicar({ token: r.token, usuario: r.usuario })
    setAviso(null)
    return r.usuario
  }, [aplicar])

  const cadastrar = useCallback(async (dados: NovoPaciente) => {
    const r = await autenticacao.cadastrar(dados)
    aplicar({ token: r.token, usuario: r.usuario })
    return r.usuario
  }, [aplicar])

  const atualizarNome = useCallback((nome: string) => {
    setSessao((s) => {
      if (!s) return s
      const nova = { ...s, usuario: { ...s.usuario, nome } }
      void gravarSeguro(CHAVE, JSON.stringify(nova))
      return nova
    })
  }, [])

  const valor = useMemo<ValorSessao>(() => ({
    pronto,
    usuario: sessao?.usuario ?? null,
    entrar, cadastrar, sair, atualizarNome,
    aviso, limparAviso: () => setAviso(null),
  }), [pronto, sessao, entrar, cadastrar, sair, atualizarNome, aviso])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSessao() {
  const v = useContext(Contexto)
  if (!v) throw new Error('useSessao precisa estar dentro de ProvedorSessao')
  return v
}

export function rotaInicial(tipo: UsuarioSessao['tipoUsuario'] | undefined) {
  if (tipo === 'PROFISSIONAL') return '/profissional'
  if (tipo === 'ADMINISTRADOR') return '/admin'
  if (tipo === 'PACIENTE') return '/paciente/inicio'
  return '/'
}
