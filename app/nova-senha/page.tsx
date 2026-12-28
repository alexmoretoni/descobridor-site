import type {Metadata} from 'next';
import Moldura from '../entrar/moldura';
import NovaSenha from './formulario';
export const metadata:Metadata={title:'Nova senha | Descobridor',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function Pagina(){return <Moldura titulo="Crie uma nova senha"><NovaSenha/></Moldura>}
