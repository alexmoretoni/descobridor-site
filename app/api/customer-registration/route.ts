import {json} from '../../access';
import {registeredCustomer} from '../../customer-registration';
/** Diz ao formulário da consulta se o visitante já tem conta. A conta é criada em /api/conta. */
export async function GET(request:Request){try{const c=await registeredCustomer(request);return json(c?{registered:true,name:c.name,email:c.email,phone:c.phone}:{registered:false})}catch{return json({registered:false})}}
