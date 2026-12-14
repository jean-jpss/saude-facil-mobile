import { Pagina } from '@/componentes/Layout'
import { ListaAgenda } from '@/componentes/ListaAgenda'
import { Cabecalho } from '@/componentes/ui'

export default function Agenda() {
  return (
    <Pagina>
      <Cabecalho titulo="Minha agenda" subtitulo="Consultas que os pacientes marcaram com você." />
      <ListaAgenda />
    </Pagina>
  )
}
