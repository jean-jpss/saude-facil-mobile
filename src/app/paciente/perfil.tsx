import { useState } from 'react'
import { View } from 'react-native'
import { ErroApi, mensagemDeErro } from '@/api/erros'
import { pacientes } from '@/api/servicos'
import type { Paciente } from '@/api/tipos'
import { BotaoSair } from '@/componentes/BotaoSair'
import { Icone } from '@/componentes/Icone'
import { Pagina, SeletorLetra } from '@/componentes/Layout'
import { Aviso, Botao, Cabecalho, Campo, Carregando, Dados, Entrada, ErroCarregar, LinkTexto, Secao, Texto } from '@/componentes/ui'
import { useSessao } from '@/contexto/Sessao'
import { cor } from '@/tema'
import { cpfOculto, emailValido, isoParaDataBr, mascaraCpf, mascaraTelefone, somenteDigitos, telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'

export default function Perfil() {
  const { dados, carregando, erro, recarregar, setDados } = useCarregar(() => pacientes.meusDados())
  const [editando, setEditando] = useState(false)
  const [verCpf, setVerCpf] = useState(false)
  const [salvo, setSalvo] = useState(false)

  return (
    <Pagina>
      <Cabecalho titulo="Meu perfil" />

      {carregando && !dados ? <Carregando /> : erro || !dados ? <ErroCarregar mensagem={erro ?? ''} tentarDeNovo={recarregar} /> : (
        <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18, gap: 14 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Texto v="titulo" t={21} c={cor.azulEscuro}>Meus dados</Texto>
            {!editando ? <Botao variante="secundario" tamanho="medio" largo={false} icone="editar" onPress={() => { setEditando(true); setSalvo(false) }}>Alterar</Botao> : null}
          </View>
          {salvo ? <Aviso tipo="sucesso">Dados atualizados.</Aviso> : null}
          {editando ? (
            <FormDados paciente={dados} aoCancelar={() => setEditando(false)}
              aoSalvar={(p) => { setDados(p); setEditando(false); setSalvo(true) }} />
          ) : (
            <Dados itens={[
              { rotulo: 'Nome', valor: dados.nome },
              {
                rotulo: 'CPF', valor: (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                    <Texto v="negrito">{verCpf ? mascaraCpf(dados.cpf) : cpfOculto(dados.cpf)}</Texto>
                    <LinkTexto onPress={() => setVerCpf((v) => !v)}>{verCpf ? 'Esconder' : 'Mostrar'}</LinkTexto>
                  </View>
                ),
              },
              { rotulo: 'Data de nascimento', valor: isoParaDataBr(dados.dataNascimento) },
              { rotulo: 'Telefone', valor: telefoneLegivel(dados.telefone) || 'Não informado' },
              { rotulo: 'E-mail', valor: dados.email },
            ]} />
          )}
        </View>
      )}

      <Secao titulo="Leitura">
        <View style={{ gap: 12, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
          <Texto c={cor.tintaSuave}>Escolha o tamanho que fica mais confortável. Vale para todas as telas.</Texto>
          <SeletorLetra />
        </View>
      </Secao>

      <Secao titulo="Seus dados e a LGPD">
        <View style={{ flexDirection: 'row', gap: 12, borderRadius: 16, backgroundColor: cor.aguaFundo, padding: 18 }}>
          <View style={{ marginTop: 3 }}><Icone nome="escudo" cor={cor.aguaTexto} /></View>
          <Texto c={cor.aguaTexto} estilo={{ flex: 1 }}>Usamos seus dados só para marcar e acompanhar consultas. O médico vê seu nome, telefone e data de nascimento, mas não vê seu CPF.</Texto>
        </View>
      </Secao>

      <BotaoSair />
    </Pagina>
  )
}

function FormDados({ paciente, aoCancelar, aoSalvar }: { paciente: Paciente; aoCancelar: () => void; aoSalvar: (p: Paciente) => void }) {
  const { atualizarNome } = useSessao()
  const [nome, setNome] = useState(paciente.nome)
  const [telefone, setTelefone] = useState(telefoneLegivel(paciente.telefone))
  const [email, setEmail] = useState(paciente.email)
  const [erros, setErros] = useState<{ nome?: string; telefone?: string; email?: string }>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function salvar() {
    const novos: typeof erros = {}
    if (nome.trim().length < 3) novos.nome = 'Escreva seu nome completo.'
    const tel = somenteDigitos(telefone)
    if (tel && (tel.length < 10 || tel.length > 11)) novos.telefone = 'Escreva o telefone com DDD.'
    if (!emailValido(email)) novos.email = 'Confira o e-mail.'
    setErros(novos)
    if (Object.keys(novos).length) return
    setSalvando(true)
    setErroGeral(null)
    try {
      const p = await pacientes.atualizarMeusDados({ nome: nome.trim(), telefone: tel || null, email: email.trim() })
      atualizarNome(p.nome)
      aoSalvar(p)
    } catch (err) {
      if (err instanceof ErroApi && err.codigo === 'EMAIL_JA_CADASTRADO') setErros({ email: 'Este e-mail já é usado por outra conta.' })
      else setErroGeral(mensagemDeErro(err))
      setSalvando(false)
    }
  }

  return (
    <View style={{ gap: 16 }}>
      <Campo rotulo="Nome completo" erro={erros.nome}><Entrada value={nome} onChangeText={setNome} autoComplete="name" invalido={!!erros.nome} /></Campo>
      <Campo rotulo="Telefone com DDD" opcional erro={erros.telefone}><Entrada value={telefone} onChangeText={(t) => setTelefone(mascaraTelefone(t))} keyboardType="phone-pad" invalido={!!erros.telefone} /></Campo>
      <Campo rotulo="E-mail" erro={erros.email}><Entrada value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} invalido={!!erros.email} /></Campo>
      <Texto t={15} c={cor.tintaSuave}>O CPF e a data de nascimento não podem ser alterados por aqui. Se houver erro, procure a administração.</Texto>
      {erroGeral ? <Aviso tipo="erro">{erroGeral}</Aviso> : null}
      <Botao variante="confirmar" icone="check" carregando={salvando} onPress={salvar}>Salvar</Botao>
      <Botao variante="secundario" onPress={aoCancelar} disabled={salvando}>Cancelar</Botao>
    </View>
  )
}
