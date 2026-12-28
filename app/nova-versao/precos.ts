import {chooseRule,commerceData} from '../commerce';
import type {defaults} from '../settings';
import {consultas} from './conteudo';
import type {Precos} from './render';
/** Mesma ordem de prioridade do checkout da página inicial, para onde os botões levam. */
export async function precosPorTipo(config:Pick<typeof defaults,'reportPriceCents'>):Promise<Precos>{
 const {products,rules}=await commerceData(),precos:Precos={};
 for(const {tipo} of consultas){
  const regra=chooseRule(rules,tipo,'home');
  if(regra?.mode==='product'){const p=products.find(p=>p.id===regra.productId);if(p?.active&&p.queryTypes.includes(tipo))precos[tipo]=p.priceCents}
  else precos[tipo]=regra?.priceCents??config.reportPriceCents;
 }
 return precos;
}
