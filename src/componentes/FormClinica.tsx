import { useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { mensagemDeErro } from '@/api/erros'
import { clinicas, especialidades } from '@/api/servicos'
import type { DadosClinica } from '@/api/tipos'
import { cor } from '@/tema'
import { cnpjValido, UFS } from '@/utils/admin'
import { emailValido, mascaraCep, mascaraCnpj, mascaraTelefone, normalizar, somenteDigitos, telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'
import { Pagina } from './Layout'
import { Aviso, Botao, Cabecalho, Campo, Carregando, Entrada, ErroCarregar, Marcadores, Seletor, Texto } from './ui'

type Valores = {
  nome: string; cnpj: string; telefone: string; email: string; cep: string; logradouro: string
  numero: string; bairro: string; cidade: string; uf: string; horario: string; especialidades: number[]
}

const INICIAL: Valores = { nome: '', cnpj: '', telefone: '', email: '', cep: '', logradouro: '', numero: '', bairro: '', cidade: 'Recife', uf: 'PE', horario: '', especialidades: [] }

const cartao = { gap: 16, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 } as const

/** Cadastro (sem id) e edição (com id) de clínica. */
export function FormClinica({ id }: { id: number | null }) {
  const router = useRouter()
  const { dados, carregando, erro, recarregar } = useCarregar(async () => {
    const [lista, clinica] = await Promise.all([especialidades.listar(true), id ? clinicas.obter(id) : Promise.resolve(null)])
    return { lista, clinica }
  }, [id])
  const [v, setV] = useState<Valores>(INICIAL)
  const [erros, setErros] = useState<Partial<Record<keyof Valores, string>>>({})
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!dados?.clinica) return
    const c = dados.clinica
    const nomes = new Set(c.especialidades.map(normalizar))
    setV({
      nome: c.nome, cnpj: '', telefone: telefoneLegivel(c.telefone), email: c.email ?? '', cep: mascaraCep(c.endereco.cep ?? ''),
      logradouro: c.endereco.logradouro ?? '', numero: c.endereco.numero ?? '', bairro: c.endereco.bairro ?? '',
      cidade: c.endereco.cidade ?? 'Recife', uf: c.endereco.uf ?? 'PE', horario: c.horarioFuncionamento ?? '',
      especialidades: dados.lista.filter((e) => nomes.has(normalizar(e.nome))).map((e) => e.idEspecialidade),
    })
  }, [dados])

  const mudar = (k: keyof Valores, mascara?: (s: string) => string) => (texto: string) =>
    setV((a) => ({ ...a, [k]: mascara ? mascara(texto) : texto }))

  async function salvar() {
    const n: typeof erros = {}
    if (v.nome.trim().length < 3) n.nome = 'Informe o nome da clínica.'
    if (!id && !cnpjValido(v.cnpj)) n.cnpj = 'CNPJ inválido. Confira os 14 números.'
    if (v.email && !emailValido(v.email)) n.email = 'E-mail inválido.'
    if (v.cep && somenteDigitos(v.cep).length !== 8) n.cep = 'O CEP tem 8 números.'
    if (v.logradouro.trim().length < 3) n.logradouro = 'Informe a rua ou avenida.'
    setErros(n)
    if (Object.keys(n).length) return

    const corpo: DadosClinica = {
      nome: v.nome.trim(), telefone: somenteDigitos(v.telefone) || undefined, email: v.email.trim() || undefined,
      cep: somenteDigitos(v.cep) || undefined, logradouro: v.logradouro.trim(), numero: v.numero.trim() || undefined,
      bairro: v.bairro.trim() || undefined, cidade: v.cidade.trim() || undefined, uf: v.uf || undefined,
      horarioFuncionamento: v.horario.trim() || undefined,
    }
    setSalvando(true)
    setErroGeral(null)
    try {
      if (id) {
        await clinicas.atualizar(id, corpo)
        await clinicas.definirEspecialidades(id, v.especialidades)
      } else {
        await clinicas.criar({ ...corpo, cnpj: somenteDigitos(v.cnpj), idsEspecialidades: v.especialidades })
      }
      router.replace('/admin/clinicas')
    } catch (err) {
      setErroGeral(mensagemDeErro(err))
      setSalvando(false)
    }
  }

  if (carregando && !dados) return <Pagina><Carregando /></Pagina>
  if (erro || !dados) return <Pagina><ErroCarregar mensagem={erro ?? ''} tentarDeNovo={recarregar} /></Pagina>

  return (
    <Pagina>
      <Cabecalho titulo={id ? `Editar ${dados.clinica?.nome ?? 'clínica'}` : 'Nova clínica'} voltar={{ para: '/admin/clinicas', texto: 'Clínicas' }} />
      <View style={{ gap: 20 }}>
        <View style={cartao}>
          <Campo rotulo="Nome da clínica" erro={erros.nome}><Entrada value={v.nome} onChangeText={mudar('nome')} invalido={!!erros.nome} /></Campo>
          {!id ? (
            <Campo rotulo="CNPJ" erro={erros.cnpj}><Entrada value={v.cnpj} onChangeText={mudar('cnpj', mascaraCnpj)} keyboardType="number-pad" placeholder="00.000.000/0000-00" invalido={!!erros.cnpj} /></Campo>
          ) : null}
          <Campo rotulo="Telefone" opcional><Entrada value={v.telefone} onChangeText={mudar('telefone', mascaraTelefone)} keyboardType="phone-pad" /></Campo>
          <Campo rotulo="E-mail" opcional erro={erros.email}><Entrada value={v.email} onChangeText={mudar('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} invalido={!!erros.email} /></Campo>
          <Campo rotulo="Horário de funcionamento" opcional ajuda="Como o paciente vai ler. Exemplo: Segunda a sexta, 7h às 19h.">
            <Entrada value={v.horario} onChangeText={mudar('horario')} />
          </Campo>
        </View>

        <View style={cartao}>
          <Texto v="titulo" t={20} c={cor.azulEscuro}>Endereço</Texto>
          <Campo rotulo="CEP" opcional erro={erros.cep}><Entrada value={v.cep} onChangeText={mudar('cep', mascaraCep)} keyboardType="number-pad" invalido={!!erros.cep} /></Campo>
          <Campo rotulo="Rua ou avenida" erro={erros.logradouro}><Entrada value={v.logradouro} onChangeText={mudar('logradouro')} invalido={!!erros.logradouro} /></Campo>
          <Campo rotulo="Número" opcional><Entrada value={v.numero} onChangeText={mudar('numero')} /></Campo>
          <Campo rotulo="Bairro" opcional><Entrada value={v.bairro} onChangeText={mudar('bairro')} /></Campo>
          <Campo rotulo="Cidade"><Entrada value={v.cidade} onChangeText={mudar('cidade')} /></Campo>
          <Campo rotulo="UF"><Seletor rotulo="UF" valor={v.uf} opcoes={UFS.map((u) => ({ valor: u, texto: u }))} aoMudar={(u) => setV((a) => ({ ...a, uf: u }))} /></Campo>
        </View>

        <View style={cartao}>
          <Marcadores legenda="Especialidades atendidas" ajuda="O paciente que escolhe esta clínica vê só estas especialidades."
            opcoes={dados.lista.filter((e) => e.ativo || v.especialidades.includes(e.idEspecialidade)).map((e) => ({ id: e.idEspecialidade, nome: e.nome }))}
            marcados={v.especialidades} aoMudar={(ids) => setV((a) => ({ ...a, especialidades: ids }))} />
        </View>

        {erroGeral ? <Aviso tipo="erro">{erroGeral}</Aviso> : null}
        <Botao variante="confirmar" icone="check" carregando={salvando} onPress={salvar}>{id ? 'Salvar alterações' : 'Cadastrar clínica'}</Botao>
        <Botao variante="secundario" onPress={() => router.replace('/admin/clinicas')} disabled={salvando}>Cancelar</Botao>
      </View>
    </Pagina>
  )
}
