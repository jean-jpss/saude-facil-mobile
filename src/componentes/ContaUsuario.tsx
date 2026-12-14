import { View } from 'react-native'
import { autenticacao } from '@/api/servicos'
import { cor } from '@/tema'
import { telefoneLegivel } from '@/utils/formatos'
import { useCarregar } from '@/utils/useCarregar'
import { BotaoSair } from './BotaoSair'
import { Pagina, SeletorLetra } from './Layout'
import { Cabecalho, Carregando, Dados, ErroCarregar, Secao, Texto } from './ui'

const PERFIS = { PACIENTE: 'Paciente', PROFISSIONAL: 'Profissional de saúde', ADMINISTRADOR: 'Administração' }

/** Tela "Minha conta" de profissionais e administradores. */
export function ContaUsuario() {
  const { dados, carregando, erro, recarregar } = useCarregar(() => autenticacao.eu())
  return (
    <Pagina>
      <Cabecalho titulo="Minha conta" />
      {carregando && !dados ? <Carregando /> : erro || !dados ? <ErroCarregar mensagem={erro ?? ''} tentarDeNovo={recarregar} /> : (
        <View style={{ gap: 14, borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}>
          <Dados itens={[
            { rotulo: 'Nome', valor: dados.nome },
            { rotulo: 'Perfil', valor: PERFIS[dados.tipoUsuario] },
            { rotulo: 'E-mail', valor: dados.email },
            { rotulo: 'Telefone', valor: telefoneLegivel(dados.telefone) || 'Não informado' },
          ]} />
          <Texto t={15} c={cor.tintaSuave}>Para alterar esses dados, fale com a administração do sistema.</Texto>
        </View>
      )}
      <Secao titulo="Leitura">
        <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 16, backgroundColor: cor.branco, padding: 18 }}><SeletorLetra /></View>
      </Secao>
      <BotaoSair />
    </Pagina>
  )
}
