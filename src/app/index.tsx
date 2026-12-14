import { Redirect, useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { Icone, Marca } from '@/componentes/Icone'
import { PaginaPublica } from '@/componentes/Layout'
import { Aviso, Botao, BotaoLink, Campo, Carregando, Entrada, EntradaSenha, Texto } from '@/componentes/ui'
import { rotaInicial, useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import { mascaraCpf, somenteDigitos } from '@/utils/formatos'

export default function Entrar() {
  const { entrar, aviso, limparAviso, usuario, pronto } = useSessao()
  const router = useRouter()
  const [identificador, setIdentificador] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Quem já tem sessão válida vai direto para a sua área.
  if (pronto && usuario) return <Redirect href={rotaInicial(usuario.tipoUsuario) as Href} />

  // Se a pessoa digita só números, formata como CPF enquanto digita.
  function aoDigitar(v: string) {
    const pareceCpf = /^[\d.\-\s]*$/.test(v) && v.length > 0
    setIdentificador(pareceCpf ? mascaraCpf(v) : v)
  }

  async function aoEnviar() {
    setErro(null)
    limparAviso()
    if (!identificador.trim() || !senha) {
      setErro('Preencha o e-mail ou CPF e a senha.')
      return
    }
    const valor = identificador.includes('@') ? identificador.trim() : somenteDigitos(identificador)
    setEnviando(true)
    try {
      const u = await entrar(valor, senha)
      router.replace(rotaInicial(u.tipoUsuario) as Href)
    } catch (e) {
      setErro(mensagemDeErro(e))
      setEnviando(false)
    }
  }

  return (
    <PaginaPublica>
      <View style={{ gap: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 }}>
          <Marca tamanho={52} comFundo={false} />
          <Texto v="tituloForte" t={30} c={cor.azulEscuro}>Saúde Fácil</Texto>
        </View>
        <View style={{ gap: 6 }}>
          <Texto v="titulo" t={26} c={cor.azulEscuro}>O caminho mais curto até o cuidado.</Texto>
          <Texto c={cor.tintaSuave}>Veja os horários livres, marque e acompanhe suas consultas no polo médico do Recife.</Texto>
        </View>

        <View style={{ gap: 18, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
          <View>
            <Texto v="titulo" t={22} c={cor.azulEscuro}>Entre na sua conta</Texto>
            <Texto c={cor.tintaSuave}>Pacientes, profissionais e administração entram por aqui.</Texto>
          </View>
          {!pronto ? <Carregando texto="Abrindo…" /> : null}
          {aviso ? <Aviso tipo="alerta">{aviso}</Aviso> : null}

          <Campo rotulo="E-mail ou CPF" ajuda="Use o mesmo que você informou no cadastro.">
            <Entrada value={identificador} onChangeText={aoDigitar} autoComplete="username" autoCapitalize="none" autoCorrect={false}
              keyboardType="email-address" placeholder="Seu e-mail ou CPF" />
          </Campo>
          <Campo rotulo="Senha">
            <EntradaSenha valor={senha} aoMudar={setSenha} />
          </Campo>

          {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}
          <Botao carregando={enviando} onPress={aoEnviar}>{enviando ? 'Entrando…' : 'Entrar'}</Botao>
        </View>

        <View style={{ gap: 10 }}>
          <Texto v="negrito">Ainda não tem conta?</Texto>
          <BotaoLink para="/cadastro" variante="secundario" icone="usuario">Criar minha conta</BotaoLink>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <View style={{ marginTop: 3 }}><Icone nome="escudo" tamanho={20} cor={cor.agua} /></View>
          <Texto t={15} c={cor.tintaSuave} estilo={{ flex: 1 }}>
            Seus dados são usados só para marcar e acompanhar suas consultas, conforme a Lei Geral de Proteção de Dados.
          </Texto>
        </View>
      </View>
    </PaginaPublica>
  )
}
