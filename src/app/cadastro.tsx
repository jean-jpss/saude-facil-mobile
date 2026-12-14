import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { ErroApi, mensagemDeErro } from '@/api/erros'
import { Icone } from '@/componentes/Icone'
import { PaginaPublica } from '@/componentes/Layout'
import { Aviso, Botao, Cabecalho, Campo, Entrada, EntradaSenha, LinkTexto, Texto } from '@/componentes/ui'
import { useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import {
  cpfValido, dataBrParaIso, emailValido, mascaraCpf, mascaraData, mascaraTelefone, somenteDigitos,
} from '@/utils/formatos'

type Campos = 'nome' | 'cpf' | 'nascimento' | 'telefone' | 'email' | 'senha'

export default function Cadastro() {
  const { cadastrar } = useSessao()
  const router = useRouter()
  const [v, setV] = useState<Record<Campos, string>>({ nome: '', cpf: '', nascimento: '', telefone: '', email: '', senha: '' })
  const [erros, setErros] = useState<Partial<Record<Campos, string>>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const mudar = (campo: Campos, mascara?: (s: string) => string) => (texto: string) => {
    const valor = mascara ? mascara(texto) : texto
    setV((atual) => ({ ...atual, [campo]: valor }))
    if (erros[campo]) setErros((atual) => ({ ...atual, [campo]: undefined }))
  }

  function validar() {
    const e: Partial<Record<Campos, string>> = {}
    if (v.nome.trim().length < 3 || !v.nome.trim().includes(' ')) e.nome = 'Escreva seu nome e sobrenome.'
    if (!cpfValido(v.cpf)) e.cpf = 'Este CPF não é válido. Confira os 11 números.'
    if (!dataBrParaIso(v.nascimento)) e.nascimento = 'Escreva a data como dia, mês e ano. Exemplo: 12/03/1958.'
    const tel = somenteDigitos(v.telefone)
    if (tel && (tel.length < 10 || tel.length > 11)) e.telefone = 'Escreva o telefone com DDD. Exemplo: (81) 99999-0000.'
    if (!emailValido(v.email)) e.email = 'Confira o e-mail. Ele precisa ter @ e um ponto, como maria@email.com.'
    if (v.senha.length < 8) e.senha = 'A senha precisa ter pelo menos 8 letras ou números.'
    return e
  }

  async function aoEnviar() {
    setErroGeral(null)
    const encontrados = validar()
    setErros(encontrados)
    if (Object.keys(encontrados).length) return
    setEnviando(true)
    try {
      await cadastrar({
        nome: v.nome.trim(),
        cpf: somenteDigitos(v.cpf),
        dataNascimento: dataBrParaIso(v.nascimento)!,
        telefone: somenteDigitos(v.telefone) || undefined,
        email: v.email.trim().toLowerCase(),
        senha: v.senha,
      })
      router.replace('/paciente/inicio')
    } catch (e) {
      if (e instanceof ErroApi && e.codigo === 'CPF_JA_CADASTRADO') setErros({ cpf: e.message })
      else if (e instanceof ErroApi && e.codigo === 'EMAIL_JA_CADASTRADO') setErros({ email: e.message })
      else setErroGeral(mensagemDeErro(e))
      setEnviando(false)
    }
  }

  return (
    <PaginaPublica>
      <Cabecalho titulo="Criar minha conta" subtitulo="Leva uns 2 minutos. Depois disso você já pode marcar sua consulta."
        voltar={{ para: '/', texto: 'entrar' }} />
      <View style={{ gap: 18 }}>
        <View style={{ gap: 18, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
          <Texto v="titulo" t={20} c={cor.azulEscuro}>Seus dados</Texto>
          <Campo rotulo="Nome completo" erro={erros.nome}>
            <Entrada value={v.nome} onChangeText={mudar('nome')} autoComplete="name" autoCapitalize="words" invalido={!!erros.nome} />
          </Campo>
          <Campo rotulo="CPF" erro={erros.cpf}>
            <Entrada value={v.cpf} onChangeText={mudar('cpf', mascaraCpf)} keyboardType="number-pad" placeholder="000.000.000-00" invalido={!!erros.cpf} />
          </Campo>
          <View style={{ flexDirection: 'row', gap: 10, borderRadius: 12, backgroundColor: cor.aguaFundo, padding: 14 }}>
            <View style={{ marginTop: 3 }}><Icone nome="escudo" tamanho={22} cor={cor.aguaTexto} /></View>
            <Texto t={16} c={cor.aguaTexto} estilo={{ flex: 1 }}>
              <Texto v="negrito" t={16} c={cor.aguaTexto}>Por que pedimos o CPF? </Texto>
              Ele identifica você no sistema e evita contas repetidas. Nas telas o CPF aparece escondido, e o médico não vê o número. Só a administração do sistema tem acesso a ele.
            </Texto>
          </View>
          <Campo rotulo="Data de nascimento" ajuda="Dia, mês e ano. Exemplo: 12/03/1958." erro={erros.nascimento}>
            <Entrada value={v.nascimento} onChangeText={mudar('nascimento', mascaraData)} keyboardType="number-pad" placeholder="dd/mm/aaaa" invalido={!!erros.nascimento} />
          </Campo>
          <Campo rotulo="Telefone com DDD" opcional ajuda="A clínica pode ligar se precisar mudar algo na consulta." erro={erros.telefone}>
            <Entrada value={v.telefone} onChangeText={mudar('telefone', mascaraTelefone)} keyboardType="phone-pad" placeholder="(81) 99999-0000" invalido={!!erros.telefone} />
          </Campo>
        </View>

        <View style={{ gap: 18, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
          <Texto v="titulo" t={20} c={cor.azulEscuro}>Para entrar no app</Texto>
          <Campo rotulo="E-mail" erro={erros.email}>
            <Entrada value={v.email} onChangeText={mudar('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
              autoComplete="email" placeholder="maria@email.com" invalido={!!erros.email} />
          </Campo>
          <Campo rotulo="Crie uma senha" ajuda="Pelo menos 8 letras ou números. Não precisa de símbolo." erro={erros.senha}>
            <EntradaSenha valor={v.senha} aoMudar={mudar('senha')} invalido={!!erros.senha} autoComplete="new-password" />
          </Campo>
          <Texto t={16} c={cor.tintaSuave}>Você também poderá entrar usando o CPF no lugar do e-mail.</Texto>
        </View>

        {Object.values(erros).some(Boolean) ? <Aviso tipo="erro">Confira os campos marcados em vermelho.</Aviso> : null}
        {erroGeral ? <Aviso tipo="erro">{erroGeral}</Aviso> : null}

        <Botao carregando={enviando} icone="check" onPress={aoEnviar}>{enviando ? 'Criando sua conta…' : 'Criar minha conta'}</Botao>
        <View style={{ alignItems: 'center' }}>
          <Texto>Já tem conta?</Texto>
          <LinkTexto onPress={() => router.replace('/')}>Entrar</LinkTexto>
        </View>
      </View>
    </PaginaPublica>
  )
}
