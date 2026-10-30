import { z } from 'astro/zod';
import rawSettings from '../data/settings.json';
import rawHome from '../data/home.json';
import rawAbout from '../data/about.json';
const asset = z.string().default('').refine(v => !v || (v.startsWith('/uploads/') && !v.includes('..')), 'Use um arquivo enviado para uploads.');
const external = z.union([z.literal(''), z.url().refine(v => v.startsWith('https://'))]);
export const settings = z.object({name:z.string().min(1),logo:asset,description:z.string().min(1),phone:z.string().min(1),whatsapp:z.string().min(1),whatsappUrl:z.url().refine(v=>/^https:\/\/wa\.me\/\d+$/.test(v)),email:z.email(),address:z.string().min(1),cnpj:z.string(),instagram:external,facebook:external,socialImage:asset,donations:z.object({enabled:z.boolean(),pix:z.string(),beneficiary:z.string(),qrCode:asset,bank:z.string()})}).parse(rawSettings);
const optionalImage = {image:asset,imageAlt:z.string()};
const hasAlt = (v:{image:string;imageAlt:string}) => !v.image || !!v.imageAlt.trim();
export const home = z.object({title:z.string(),intro:z.string(),...optionalImage,aboutTitle:z.string(),about:z.string(),helpTitle:z.string(),helpText:z.string()}).refine(hasAlt,'Preencha o texto alternativo do destaque.').parse(rawHome);
export const about = z.object({title:z.string(),intro:z.string(),history:z.string(),presentation:z.string(),...optionalImage}).refine(hasAlt,'Preencha o texto alternativo da página sobre.').parse(rawAbout);
export const whatsapp = (message = 'Olá! Gostaria de conhecer melhor a ONG Sal da Terra Luz do Mundo.') => `${settings.whatsappUrl}?text=${encodeURIComponent(message)}`;
export const phoneUrl = `tel:+55${settings.phone.replace(/\D/g,'')}`;
export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`;
export const fronts = [
 {number:'01',icon:'heart',title:'Auxílio psicossocial',text:'Acolhimento e apoio psicossocial estão entre as frentes divulgadas pela ONG.'},
 {number:'02',icon:'hands',title:'Doações e apoio comunitário',text:'Solidariedade que aproxima quem deseja contribuir das necessidades da comunidade.'},
 {number:'03',icon:'sun',title:'Educação e cultura',text:'Iniciativas que abrem espaço para aprender, conviver e se expressar.'},
 {number:'04',icon:'sprout',title:'Geração de renda',text:'Uma frente de atuação voltada à construção de novas oportunidades.'}
];
export const navigation = [{href:'/sobre/',label:'Quem somos'},{href:'/projetos/',label:'Projetos'},{href:'/noticias/',label:'Notícias'},{href:'/contato/',label:'Contato'}];
export const statusLabel = (status:string) => status === 'consulte disponibilidade' ? 'Consulte a ONG sobre disponibilidade' : status === 'ativo' ? 'Ativo' : 'Concluído';
