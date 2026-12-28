/* eslint-disable @next/next/no-html-link-for-pages */
import type {Metadata} from 'next';
import {contaAtual} from '../contas';
import {settings} from '../settings';
import Formulario,{SairDaqui} from './formulario';
import Moldura from './moldura';

export const metadata:Metadata={title:'Entrar na conta | Descobridor',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';

export default async function Entrar({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const busca=await searchParams,volta=['/','/admin'].includes(String(busca.volta))||/^\/pagamento\/CC-[A-Z0-9]{8}$/.test(String(busca.volta))?String(busca.volta):'/cliente';
 const conta=await contaAtual();
 if(busca.modo==='admin')return <Moldura titulo="Acesso da administração"><Formulario inicial="admin" volta="/admin" ajuda=""/><p className="conta-ajuda">Já ativou? <a href="/entrar?volta=/admin">Entre com e-mail e senha</a></p></Moldura>;
 if(conta)return <Moldura titulo="Você já entrou"><p>Conta: {conta.email}</p><p><a href="/cliente">Ver meus pedidos</a></p><SairDaqui volta={volta}/></Moldura>;
 const numero=String((await settings()).whatsapp||'').replace(/\D/g,'');
 const ajuda=/^\d{10,15}$/.test(numero)?`https://wa.me/${numero}?text=${encodeURIComponent('Olá! Esqueci a senha da minha conta no Descobridor. Meu e-mail de cadastro é: ')}`:'';
 return <Moldura titulo="Sua conta"><Formulario inicial={busca.modo==='criar'?'criar':'entrar'} volta={volta} ajuda={ajuda}/></Moldura>;
}
