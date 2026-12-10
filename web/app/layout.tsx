import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'NetRunner OT | Diagnósticos de rede',description:'Configurações, evidências e decisões técnicas em um só lugar.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body>{children}</body></html>}
