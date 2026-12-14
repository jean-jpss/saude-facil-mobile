import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { clinicas, especialidades, profissionais } from '@/api/servicos'
import { cor } from '@/tema'
import { CONSELHOS, UFS } from '@/utils/admin'
import { cpfOculto, cpfValido, emailValido, mascaraCpf, mascaraTelefone, somenteDigitos, telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'
import { Pagina } from './Layout'
import { Aviso, Botao, Cabecalho, Campo, Carregando, Dialogo, Entrada, ErroCarregar, EtiquetaAtivo, Marcadores, Secao, Seletor, Texto, Divisor } from './ui'

const cartao = { gap: 16, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 } as const

/** Cadastro (sem id) e edição (com id) de profissional. */
export function FormProfissional({ id }: { id: number | null }) {
  const router = useRouter()
  const { dados, carregando, erro, recarregar, setDados } = useCarregar(async () => {
    const [esps, cls, prof] = await Promise.all([
      especialidades.listar(true),
      clinicas.listar({ incluirInativas: true }),
      id ? profissionais.obter(id) : Promise.resolve(null),
    ])
    return { esps, cls, prof }
  }, [id])

  const [v, setV] = useState({ nome: '', email: '', telefone: '', cpf: '', conselho: 'CRM', registro: '', uf: 'PE', senha: '' })
  const [esps, setEsps] = useState<number[]>([])
  const [cls, setCls] = useState<number[]>([])
  const [erros, setErros] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    const p = dados?.prof
    if (!p) return
    setV({ nome: p.nome, email: p.email, telefone: telefoneLegivel(p.telefone), cpf: '', conselho: p.conselho, registro: p.registroProfissional, uf: p.ufRegistro, senha: '' })
    setEsps(p.especialidades.map((e) => e.idEspecialidade))
  }, [dados?.prof])

  const mudar = (k: keyof typeof v, mascara?: (s: string) => string) => (texto: string) =>
    setV((a) => ({ ...a, [k]: mascara ? mascara(texto) : texto }))

  async function salvar() {
    const n: Record<string, string> = {}
    if (v.nome.trim().length < 3) n.nome = 'Informe o nome completo.'
    if (!emailValido(v.email)) n.email = 'E-mail inválido.'
    if (!id && !cpfValido(v.cpf)) n.cpf = 'CPF inválido.'
    if (!v.registro.trim()) n.registro = 'Informe o número do registro.'
    if (!id && v.senha.length < 8) n.senha = 'A senha inicial precisa ter pelo menos 8 caracteres.'
    if (!esps.length) n.esps = 'Marque pelo menos uma especialidade. Sem ela o profissional não aparece na busca do paciente.'
    setErros(n)
    if (Object.keys(n).length) return
    setSalvando(true)
    setErroGeral(null)
    setAviso(null)
    try {
      const comum = {
        nome: v.nome.trim(), email: v.email.trim(), telefone: somenteDigitos(v.telefone) || undefined,
        conselho: v.conselho, registroProfissional: v.registro.trim(), ufRegistro: v.uf,
      }
      if (id) {
        await profissionais.atualizar(id, comum)
        const atual = await profissionais.definirEspecialidades(id, esps)
        setDados((d) => (d ? { ...d, prof: atual } : d))
        setAviso('Alterações salvas.')
      } else {
        await profissionais.criar({ ...comum, cpf: somenteDigitos(v.cpf), senha: v.senha, idsEspecialidades: esps, idsClinicas: cls })
        router.replace('/admin/profissionais')
        return
      }
    } catch (err) {
      setErroGeral(mensagemDeErro(err))
    }
    setSalvando(false)
  }

  if (carregando && !dados) return <Pagina><Carregando /></Pagina>
  if (erro || !dados) return <Pagina><ErroCarregar mensagem={erro ?? ''} tentarDeNovo={recarregar} /></Pagina>

  const p = dados.prof
  const opcoesEsp = dados.esps.filter((x) => x.ativo || esps.includes(x.idEspecialidade)).map((x) => ({ id: x.idEspecialidade, nome: x.nome }))

  return (
    <Pagina>
      <Cabecalho titulo={p ? p.nome : 'Novo profissional'} voltar={{ para: '/admin/profissionais', texto: 'Profissionais' }}
        subtitulo={p ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <Texto c={cor.tintaSuave}>{p.registro}</Texto><EtiquetaAtivo ativo={p.ativo} />
          </View>
        ) : 'O profissional entra com o e-mail e a senha inicial. Passe a senha para ele por fora do sistema.'} />

      <View style={{ gap: 20 }}>
        <View style={cartao}>
          <Campo rotulo="Nome completo" erro={erros.nome}><Entrada value={v.nome} onChangeText={mudar('nome')} invalido={!!erros.nome} /></Campo>
          <Campo rotulo="E-mail (usado para entrar)" erro={erros.email}><Entrada value={v.email} onChangeText={mudar('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} invalido={!!erros.email} /></Campo>
          <Campo rotulo="Telefone" opcional><Entrada value={v.telefone} onChangeText={mudar('telefone', mascaraTelefone)} keyboardType="phone-pad" /></Campo>
          {p ? (
            <View><Texto v="negrito">CPF</Texto><Texto>{cpfOculto(p.cpf)}</Texto></View>
          ) : (
            <Campo rotulo="CPF" erro={erros.cpf}><Entrada value={v.cpf} onChangeText={mudar('cpf', mascaraCpf)} keyboardType="number-pad" invalido={!!erros.cpf} /></Campo>
          )}
          <Campo rotulo="Conselho"><Seletor rotulo="Conselho" valor={v.conselho} opcoes={CONSELHOS.map((c) => ({ valor: c, texto: c }))} aoMudar={(c) => setV((a) => ({ ...a, conselho: c }))} /></Campo>
          <Campo rotulo="Número do registro" erro={erros.registro}><Entrada value={v.registro} onChangeText={mudar('registro')} keyboardType="number-pad" invalido={!!erros.registro} /></Campo>
          <Campo rotulo="UF do registro"><Seletor rotulo="UF do registro" valor={v.uf} opcoes={UFS.map((u) => ({ valor: u, texto: u }))} aoMudar={(u) => setV((a) => ({ ...a, uf: u }))} /></Campo>
          {!p ? (
            <Campo rotulo="Senha inicial" ajuda="Pelo menos 8 caracteres." erro={erros.senha}>
              <Entrada value={v.senha} onChangeText={mudar('senha')} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" invalido={!!erros.senha} />
            </Campo>
          ) : null}
        </View>

        <View style={cartao}>
          <Marcadores legenda="Especialidades" opcoes={opcoesEsp} marcados={esps} aoMudar={setEsps} />
          {erros.esps ? <Texto v="negrito" c={cor.perigo}>{erros.esps}</Texto> : null}
        </View>

        {!p ? (
          <View style={cartao}>
            <Marcadores legenda="Clínicas onde atende" ajuda="Cada clínica marcada vira uma agenda separada."
              opcoes={dados.cls.filter((c) => c.ativo).map((c) => ({ id: c.idClinica, nome: c.nome }))} marcados={cls} aoMudar={setCls} />
          </View>
        ) : null}

        {aviso ? <Aviso tipo="sucesso">{aviso}</Aviso> : null}
        {erroGeral ? <Aviso tipo="erro">{erroGeral}</Aviso> : null}
        <Botao variante="confirmar" icone="check" carregando={salvando} onPress={salvar}>{p ? 'Salvar alterações' : 'Cadastrar profissional'}</Botao>
        <Botao variante="secundario" onPress={() => router.replace('/admin/profissionais')} disabled={salvando}>{p ? 'Voltar' : 'Cancelar'}</Botao>
      </View>

      {p ? (
        <ClinicasDoProfissional idProfissional={p.idProfissional} vinculos={p.clinicas} todas={dados.cls}
          aoMudar={(atual) => setDados((d) => (d ? { ...d, prof: atual ?? d.prof } : d))} recarregar={recarregar} />
      ) : null}
    </Pagina>
  )
}

function ClinicasDoProfissional({ idProfissional, vinculos, todas, aoMudar, recarregar }: {
  idProfissional: number
  vinculos: { idProfissionalClinica: number; idClinica: number; nome: string; ativo: boolean }[]
  todas: { idClinica: number; nome: string; ativo: boolean }[]
  aoMudar: (p: Awaited<ReturnType<typeof profissionais.obter>> | null) => void
  recarregar: () => void
}) {
  const disponiveis = todas.filter((c) => c.ativo && !vinculos.some((v) => v.idClinica === c.idClinica))
  const [nova, setNova] = useState(0)
  const [removendo, setRemovendo] = useState<{ idClinica: number; nome: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function adicionar() {
    if (!nova) return
    setOcupado(true)
    setErro(null)
    try {
      aoMudar(await profissionais.vincularClinica(idProfissional, nova))
      setNova(0)
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setOcupado(false)
    }
  }

  async function remover() {
    if (!removendo) return
    setOcupado(true)
    setErro(null)
    try {
      await profissionais.desvincularClinica(idProfissional, removendo.idClinica)
      setRemovendo(null)
      recarregar()
    } catch (e) {
      setErro(mensagemDeErro(e))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Secao titulo="Clínicas onde atende">
      <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco }}>
        {vinculos.length === 0 ? <View style={{ padding: 16 }}><Texto c={cor.tintaSuave}>Ainda não atende em nenhuma clínica.</Texto></View> : null}
        {vinculos.map((v, i) => (
          <View key={v.idProfissionalClinica}>
            {i > 0 ? <Divisor /> : null}
            <View style={{ gap: 8, padding: 16 }}>
              <Texto v="negrito">{v.nome}</Texto>
              <EtiquetaAtivo ativo={v.ativo} />
              {v.ativo ? <Botao variante="secundario" tamanho="medio" onPress={() => { setErro(null); setRemovendo({ idClinica: v.idClinica, nome: v.nome }) }}>Tirar desta clínica</Botao> : null}
            </View>
          </View>
        ))}
      </View>
      {disponiveis.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Campo rotulo="Adicionar clínica">
            <Seletor rotulo="Adicionar clínica" valor={nova} aoMudar={setNova}
              opcoes={[{ valor: 0, texto: 'Escolha a clínica' }, ...disponiveis.map((c) => ({ valor: c.idClinica, texto: c.nome }))]} />
          </Campo>
          <Botao icone="mais" onPress={adicionar} disabled={!nova} carregando={ocupado && !removendo}>Adicionar</Botao>
        </View>
      ) : null}
      {erro && !removendo ? <Aviso tipo="erro">{erro}</Aviso> : null}
      <Dialogo aberto={!!removendo} aoFechar={() => setRemovendo(null)} titulo="Tirar desta clínica?"
        acoes={<>
          <Botao variante="secundario" onPress={() => setRemovendo(null)} disabled={ocupado}>Voltar</Botao>
          <Botao variante="perigo" onPress={remover} carregando={ocupado}>Tirar da clínica</Botao>
        </>}>
        <Texto>A agenda deste profissional em {removendo?.nome} deixa de aparecer para os pacientes. Com consultas futuras marcadas lá, o sistema não deixa.</Texto>
        {erro && removendo ? <Aviso tipo="erro">{erro}</Aviso> : null}
      </Dialogo>
    </Secao>
  )
}
