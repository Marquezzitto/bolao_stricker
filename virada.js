// Contagem regressiva, mensagens, sorteio ao vivo, resultado automático e comprovantes.
import {db} from './firebase.js';
import {doc,onSnapshot,getDoc,setDoc,deleteDoc} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js';

export const CONCURSO=3100;
export const SORTEIO=new Date('2027-01-01T11:00:00-03:00').getTime();
const CANAL_CAIXA='UCPbhr02AfVb2nd5pm12BxTw';
const MINUTO=60000,ABRE_VIDEO=SORTEIO-30*MINUTO;
const LIVE=doc(db,'publico','aovivo'),FILES=doc(db,'publico','arquivos');
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const two=n=>String(n).padStart(2,'0');
export const ensaio=new URLSearchParams(location.search).has('ensaio');

let live={nums:[],video:''},official=null,files=[],hooks={isAdmin:()=>false,notify(){},changed(){}};
export const liveNums=()=>live.nums;
export const rateio=()=>official?.premios||[];
const okNums=(a,exact)=>Array.isArray(a)&&(exact?a.length===6:a.length<=6)&&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=60);

// Resultado que vale agora: CAIXA > confirmado pelo organizador > bolas marcadas ao vivo.
export function sorteioAtual(d){
  if(ensaio)return {nums:live.nums,completo:live.nums.length===6,fonte:'Ensaio, números de mentira'};
  if(official)return {nums:official.nums,completo:true,fonte:official.fonte};
  if(d?.draw?.length===6)return {nums:d.draw,completo:true,fonte:'Confirmado pelo organizador'};
  return {nums:live.nums,completo:false,fonte:'Marcado ao vivo pelo organizador'};
}

// ---------- Mensagens ----------
const ANTES=[
  'O universo já recebeu o nosso pedido. Agora é só esperar a entrega. ✨','Esse prêmio já tem dono: é nosso! 🍀','Quem sonha junto, ganha junto. 💚',
  'Vai treinando a cara de surpresa. 😱','Já imaginou o grupo do WhatsApp quando a sena sair? 📲','2027 vai começar do jeito que a gente merece. 🥂',
  'Pensamento positivo ligado no máximo. ⚡','As seis dezenas já estão a caminho. 🎱','Nós acreditamos. Nós merecemos. Nós vamos ganhar. 🙌',
  'Um time bom de venda também é bom de sorte. 💼🍀','Visualize: o nosso jogo na tela e todo mundo gritando. 📣','A sorte gosta de quem sorri para ela. Sorria! 😄',
  'Universo, pode mandar. Estamos prontos! 🌌','Hoje é um ótimo dia para se sentir milionário. 💰','Energia boa atrai coisa boa. Passe adiante! 💫',
  'Alguém vai ganhar. Por que não a gente? 😉','Cada jogo aqui foi escolhido com carinho e muita fé. 🎟️','Já escolheu o destino da viagem da vitória? ✈️',
  'O melhor capítulo da nossa história está para começar. 📖','Respira fundo, agradece e acredita: já deu certo. 🙏'];
const DURANTE=['É agora! Todo mundo mandando energia boa! ⚡','Dedos cruzados, coração aberto. É a nossa hora! 🤞','Vem, dezena! Vem para a Stricker! 🎱','O universo está girando o globo a nosso favor. 🌌','Respira... a próxima é nossa! 💚'];
let turno=Math.floor(Math.random()*ANTES.length),recado='';
export function setRecado(t){if(t!==recado){recado=t;mostraMensagem()}}
function mostraMensagem(){const lista=Date.now()>=SORTEIO||ensaio?DURANTE:ANTES;const el=$('mantra');el.textContent=recado||lista[turno%lista.length];el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}

// ---------- Contagem ----------
let fase='';
function tick(){
  const falta=SORTEIO-Date.now(),s=Math.max(0,Math.floor(falta/1000));
  [['cdD',Math.floor(s/86400)],['cdH',Math.floor(s/3600)%24],['cdM',Math.floor(s/60)%60],['cdS',s%60]].forEach(([i,v])=>{const t=two(v);if($(i).textContent!==t)$(i).textContent=t});
  const nova=falta>30*MINUTO?'antes':falta>0?'quase':'ao vivo';
  if(nova!==fase){fase=nova;$('countdown').hidden=falta<=0;hooks.changed()}
  montaVideo();
}
export function textoFase(completo){
  if(ensaio)return completo?'🧪 Ensaio encerrado':'🧪 Ensaio em andamento';
  if(completo)return '🏁 Resultado da Mega da Virada';
  return fase==='antes'?'Falta pouco para a nossa vitória':fase==='quase'?'🔴 É hoje! O sorteio já vai começar':'🔴 AO VIVO: o sorteio é agora!';
}

// ---------- Vídeo ----------
export function idYoutube(url){const m=String(url).trim().match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/embed\/)([\w-]{11})(?![\w-])/);return m?m[1]:''}
let videoSrc=null,videoPedido=false;
function montaVideo(forcar=false){
  const vid=idYoutube(live.video||'');
  const mostrar=videoPedido||vid||(Date.now()>=ABRE_VIDEO&&Date.now()<SORTEIO+6*60*MINUTO);
  const src=!mostrar?'':vid?`https://www.youtube.com/embed/${vid}?autoplay=1&mute=1&playsinline=1`:`https://www.youtube.com/embed/live_stream?channel=${CANAL_CAIXA}&autoplay=1&mute=1&playsinline=1`;
  if(src===videoSrc&&!forcar)return;videoSrc=src;
  $('videoBox').innerHTML=src?`<iframe src="${esc(src)}" title="Transmissão ao vivo da CAIXA" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:'<p>📺 A transmissão oficial da CAIXA abre aqui sozinha em 01/01/2027, a partir das 10h30.</p>';
  $('videoReload').textContent=src?'🔄 Recarregar vídeo':'▶️ Abrir o canal agora';
}

// ---------- Resultado automático ----------
async function json(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);try{const r=await fetch(url,{signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
const FONTES=[
  {nome:'CAIXA',url:c=>`https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena${c?'/'+c:''}`,le:j=>({n:j.numero,d:j.listaDezenas,p:(j.listaRateioPremio||[]).map(x=>({faixa:x.faixa,ganhadores:x.numeroDeGanhadores,valor:x.valorPremio}))})},
  {nome:'espelho dos resultados da CAIXA',url:c=>`https://loteriascaixa-api.herokuapp.com/api/megasena/${c||'latest'}`,le:j=>({n:j.concurso,d:j.dezenas,p:(j.premiacoes||[]).map(x=>({faixa:x.faixa,ganhadores:x.ganhadores,valor:x.valorPremio}))})}];
async function consulta(){
  const depois=Date.now()>=SORTEIO;let leu='';
  for(const f of FONTES){
    try{
      const r=f.le(await json(f.url(depois?CONCURSO:0)));
      const nums=(r.d||[]).map(Number).sort((a,b)=>a-b);
      if(Number(r.n)===CONCURSO&&okNums(nums,true)){official={nums,premios:r.p,fonte:'Resultado oficial, via '+f.nome};$('autoStatus').textContent='✅ '+official.fonte;hooks.changed();return}
      if(!leu&&r.n)leu=`🟢 Resultado automático conectado (${f.nome}, último concurso lido: ${r.n})`;
      if(!depois&&leu)break;
    }catch(e){console.warn('Fonte indisponível:',f.nome,e.message)}
  }
  $('autoStatus').textContent=leu||(depois?'⏳ Procurando o resultado oficial, nova tentativa em instantes...':'🟡 Consulta automática indisponível agora. O organizador marca as bolas por aqui.');
}
const rateioPronto=()=>official?.premios.some(p=>p.valor>0);
async function vigia(){
  if(ensaio)return;
  await consulta();
  if(rateioPronto())return;
  const falta=SORTEIO-Date.now();
  setTimeout(vigia,falta>0?Math.min(falta+1000,30*MINUTO):official?2*MINUTO:20000);
}

// ---------- Bolas ao vivo (organizador) ----------
export async function salvaAoVivo(mudanca){if(ensaio)throw Error('No ensaio nada é gravado');await setDoc(LIVE,{...live,...mudanca,updatedAt:new Date().toISOString()})}

// ---------- Comprovantes e PDF ----------
const TIPOS={'application/pdf':'PDF','image/jpeg':'Imagem','image/png':'Imagem','image/webp':'Imagem'};
const PEDACO=900000,MAXIMO=8*1024*1024,abertos=new Map();
const leDataUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b)});
async function preparaImagem(file){ // reduz fotos grandes de celular e remove localização da foto
  const bmp=await createImageBitmap(file),k=Math.min(1,2200/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);
  return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('Imagem inválida')),'image/jpeg',.88));
}
async function envia(file,tipo,titulo){
  if(!TIPOS[file.type])throw Error('Envie um PDF ou uma imagem JPG, PNG ou WEBP');
  const blob=file.type==='application/pdf'?file:await preparaImagem(file);
  if(blob.size>MAXIMO)throw Error('Arquivo maior que 8 MB. Reduza o PDF e tente de novo');
  const base=(await leDataUrl(blob)).split(',')[1],id=crypto.randomUUID(),partes=Math.ceil(base.length/PEDACO);
  for(let i=0;i<partes;i++){$('fileProgress').textContent=`Enviando parte ${i+1} de ${partes}...`;await setDoc(doc(db,'publico',`arq_${id}_${i}`),{dados:base.slice(i*PEDACO,(i+1)*PEDACO)})}
  await setDoc(FILES,{items:[...files,{id,tipo,titulo:titulo.slice(0,80),mime:blob.type,partes,tamanho:blob.size,em:new Date().toISOString()}]});
}
async function abre(f){
  if(abertos.has(f.id))return abertos.get(f.id);
  const docs=await Promise.all(Array.from({length:f.partes},(_,i)=>getDoc(doc(db,'publico',`arq_${f.id}_${i}`))));
  if(docs.some(s=>!s.exists()))throw Error('Arquivo incompleto. Peça ao organizador para enviar de novo');
  const bin=atob(docs.map(s=>s.data().dados).join('')),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:TIPOS[f.mime]?f.mime:'application/octet-stream'}));abertos.set(f.id,url);return url;
}
async function apaga(f){await setDoc(FILES,{items:files.filter(x=>x.id!==f.id)});for(let i=0;i<f.partes;i++)await deleteDoc(doc(db,'publico',`arq_${f.id}_${i}`))}
export function renderArquivos(){
  const lista=(tipo,vazio)=>files.filter(f=>f.tipo===tipo).map(f=>`<article class="file" data-id="${esc(f.id)}"><div class="fileHead"><div><strong>${f.mime==='application/pdf'?'📄':'🖼️'} ${esc(f.titulo)}</strong><small>${TIPOS[f.mime]||'Arquivo'} · ${(f.tamanho/1024/1024).toFixed(1).replace('.',',')} MB · ${new Date(f.em).toLocaleDateString('pt-BR')}</small></div><div class="actions"><button type="button" class="openFile primary">Ver</button>${hooks.isAdmin()?'<button type="button" class="deleteFile danger">Excluir</button>':''}</div></div><div class="fileView"></div></article>`).join('')||`<p class="hint">${vazio}</p>`;
  $('receiptFiles').innerHTML=lista('comprovante','O comprovante aparece aqui assim que o organizador enviar.');
  $('gamesFiles').innerHTML=lista('jogos','O PDF com todos os jogos aparece aqui assim que o organizador enviar.');
}
async function cliqueArquivo(e){
  const b=e.target.closest('button'),card=e.target.closest('.file');if(!b||!card)return;
  const f=files.find(x=>x.id===card.dataset.id);if(!f)return;
  if(b.classList.contains('deleteFile')){if(confirm(`Excluir "${f.titulo}" do site?`))try{await apaga(f);hooks.notify('Arquivo excluído.')}catch(err){hooks.notify('Erro ao excluir: '+(err.code||err.message))}return}
  const view=card.querySelector('.fileView');if(view.innerHTML){view.innerHTML='';b.textContent='Ver';return}
  b.disabled=true;b.textContent='Abrindo...';
  try{const url=await abre(f),nome=f.titulo.replace(/[^\p{L}\d ._-]/gu,'')+(f.mime==='application/pdf'?'.pdf':'.jpg');
    view.innerHTML=(f.mime==='application/pdf'?`<iframe src="${url}" title="${esc(f.titulo)}"></iframe>`:`<img src="${url}" alt="${esc(f.titulo)}">`)+`<p class="actions"><a class="linkButton" href="${url}" target="_blank" rel="noopener">Abrir em tela cheia ↗</a><a class="linkButton" href="${url}" download="${esc(nome)}">⬇️ Baixar</a></p>`;b.textContent='Fechar'}
  catch(err){b.textContent='Ver';hooks.notify('Não consegui abrir: '+(err.code||err.message))}finally{b.disabled=false}
}

export function confete(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const c=document.createElement('div');c.className='confetti';c.setAttribute('aria-hidden','true');
  c.innerHTML=Array.from({length:70},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${Math.random()*2}s;background:${['#edb93c','#128153','#fff','#6dbb91','#e4572e'][i%5]}"></i>`).join('');
  document.body.append(c);setTimeout(()=>c.remove(),7000);
}

export function inicia(h){
  hooks=h;
  $('videoReload').addEventListener('click',()=>{videoPedido=true;montaVideo(true)});
  $('saveVideo').addEventListener('click',async()=>{const v=$('videoUrl').value.trim();if(v&&!idYoutube(v))return hooks.notify('Link do YouTube não reconhecido.');try{await salvaAoVivo({video:v});hooks.notify(v?'Vídeo trocado para todos.':'Voltou para o canal da CAIXA.')}catch(e){hooks.notify('Erro: '+(e.code||e.message))}});
  $('receiptFiles').addEventListener('click',cliqueArquivo);$('gamesFiles').addEventListener('click',cliqueArquivo);
  $('fileForm').addEventListener('submit',async e=>{
    e.preventDefault();const file=$('fileInput').files[0],tipo=$('fileKind').value,btn=$('fileSend');if(!file||!hooks.isAdmin())return;
    btn.disabled=true;try{await envia(file,tipo,$('fileTitle').value.trim()||(tipo==='jogos'?'Todos os jogos do bolão':'Comprovante de pagamento'));e.target.reset();hooks.notify('Arquivo publicado para todos.')}
    catch(err){console.error(err);hooks.notify('Erro: '+(err.code||err.message))}finally{btn.disabled=false;$('fileProgress').textContent=''}
  });
  onSnapshot(FILES,s=>{files=s.exists()&&Array.isArray(s.data().items)?s.data().items:[];renderArquivos()},e=>console.error(e));
  if(ensaio){
    $('ensaioAviso').hidden=false;const saco=Array.from({length:60},(_,i)=>i+1).sort(()=>Math.random()-.5).slice(0,6);
    const t=setInterval(()=>{live={...live,nums:[...live.nums,saco.pop()]};hooks.changed();if(!saco.length)clearInterval(t)},3000);
  }else onSnapshot(LIVE,s=>{const v=s.exists()?s.data():{};live={nums:okNums(v.nums)?v.nums:[],video:typeof v.video==='string'?v.video:''};if(document.activeElement!==$('videoUrl'))$('videoUrl').value=live.video;montaVideo();hooks.changed()},e=>console.error(e));
  tick();setInterval(tick,1000);mostraMensagem();setInterval(()=>{turno++;if(!recado)mostraMensagem()},8000);vigia();
}
