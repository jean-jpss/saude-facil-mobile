import { useState } from 'react'
import { vinculos } from '@/api/servicos'
import { Pagina } from '@/componentes/Layout'
import { ListaAgenda } from '@/componentes/ListaAgenda'
import { Cabecalho, Campo, Seletor } from '@/componentes/ui'
import { useCarregar } from '@/utils/useCarregar'
import { View } from 'react-native'

export default function ConsultasAdmin() {
  const { dados } = useCarregar(() => vinculos.buscar())
  const [idPc, setIdPc] = useState<number>(0)

  return (
    <Pagina>
      <Cabecalho titulo="Consultas" subtitulo="Todas as consultas marcadas. A administração pode cancelar a qualquer momento, por exemplo quando o profissional falta." />
      <View style={{ marginBottom: 16 }}>
        <Campo rotulo="Profissional">
          <Seletor rotulo="Profissional" valor={idPc} aoMudar={setIdPc}
            opcoes={[{ valor: 0, texto: 'Todos os profissionais' }, ...(dados ?? []).map((v) => ({ valor: v.idProfissionalClinica, texto: `${v.nome}, ${v.clinica.nome}` }))]} />
        </Campo>
      </View>
      <ListaAgenda modoAdmin idProfissionalClinica={idPc || undefined} />
    </Pagina>
  )
}
