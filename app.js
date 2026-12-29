import {auth,db} from './firebase.js';
import {onAuthStateChanged,signInWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js';
import {doc,onSnapshot,getDoc,writeBatch} from 'https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js';

import {CONCURSO,SORTEIO,inicia,sorteioAtual,liveNums,rateio,salvaAoVivo,setRecado,textoFase,renderArquivos,confete,ensaio} from './virada.js?v=2';

const ADMIN_UID='xxsoLqLpulPinFHjSUgJi11RB702';
const PUB=doc(db,'publico','bolao'),PRIV=doc(db,'administracao','bolao');
const $=id=>document.getElementById(id),money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const id=()=>crypto.randomUUID();
const initial=()=>({name:'Bolão Stricker Comercial 2026',price:6,people:['Marcos','Milena','Gabriel','Nathalia','Josiane','Tamyres','Thais','Viviane','Helder','Raissa'].map(name=>({id:id(),name,value:10,paid:false})),games:[],draw:[],contest:'',drawDate:'2027-01-01',prize:0});
let admin=false,privateData=null,publicData=null,unsubscribePrivate=null,chosen=new Set(),editChosen=new Set(),drawChosen=new Set(),writing=false,loadedPublic=false;
const validNums=a=>Array.isArray(a)&&a.length===6&&new Set(a).size===6&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=60);
function valid(d){return d&&typeof d.name==='string'&&d.name.length<=100&&Number.isFinite(d.price)&&d.price>0&&d.price<=100000&&Array.isArray(d.people)&&d.people.length<=1000&&d.people.every(p=>typeof p.id==='string'&&typeof p.name==='string'&&p.name.length<=80&&Number.isFinite(p.value)&&p.value>=0&&p.value<=1000000&&typeof p.paid==='boolean')&&Array.isArray(d.games)&&d.games.length<=1000&&d.games.every(g=>typeof g.id==='string'&&typeof g.receipt==='string'&&g.receipt.length<=80&&typeof g.owner==='string'&&(!g.status||['rascunho','registrado'].includes(g.status))&&validNums(g.nums))&&Array.isArray(d.draw)&&(!d.draw.length||validNums(d.draw))&&typeof d.contest==='string'&&typeof d.drawDate==='string'&&Number.isFinite(d.prize)&&d.prize>=0}
function publicView(d){const paid=d.people.filter(p=>p.paid).reduce((s,p)=>s+Math.round(p.value*100),0)/100;return {name:d.name,price:d.price,participantCount:d.people.length,paidCount:d.people.filter(p=>p.paid).length,paidTotal:paid,games:d.games.map(g=>({id:g.id,nums:g.nums,receipt:g.receipt,status:g.status||'rascunho',ownerName:d.people.find(p=>p.id===g.owner)?.name||'Não informado'})),draw:d.draw,contest:d.contest,drawDate:d.drawDate,prize:d.prize,updatedAt:new Date().toISOString()}}
function notify(msg){$('notice').textContent=msg;setTimeout(()=>{if($('notice').textContent===msg)$('notice').textContent=''},6000)}
function errMsg(e){console.error(e);notify('Erro: '+(e.code||e.message||'falha desconhecida')+'. Verifique as regras e a conexão.')}
async function update(mutator){if(!admin||!privateData||writing)return notify('Aguarde a sincronização ou entre como administrador.');const next=structuredClone(privateData);mutator(next);if(!valid(next))return notify('Dados inválidos. Alteração não salva.');writing=true;try{const batch=writeBatch(db);batch.set(PRIV,next);batch.set(PUB,publicView(next));await batch.commit();privateData=next;publicData=publicView(next);render();notify('Alteração salva no Firebase.')}catch(e){errMsg(e)}finally{writing=false}}
function setAdmin(value){admin=value;document.querySelectorAll('.adminOnly').forEach(x=>x.hidden=!admin);$('role').textContent=admin?'🔐 Administrador':'👀 Consulta pública';$('logout').hidden=!admin;$('toggleLogin').hidden=admin;$('loginPanel').classList.remove('open');renderArquivos();if(!admin){privateData=null;const active=document.querySelector('nav button.active');if(active?.dataset.tab==='participantes'||active?.dataset.tab==='config')selectTab('jogos')}render()}
function selectTab(name){document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x.id===name));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.tab===name))}
function render(){const d=admin&&privateData?publicView(privateData):publicData;const ready=!!d;$('connection').textContent=!loadedPublic?'Conectando ao banco...':ready?'● Dados sincronizados com Firebase':'Banco vazio. Entre como administrador para iniciar o bolão.';if(!ready){$('stats').innerHTML='';$('gamesList').innerHTML='<p class="hint">Aguardando cadastro do bolão.</p>';$('gameCount').textContent='0 jogos';$('results').innerHTML='';return}
const budget=Math.floor(Math.round(d.paidTotal*100)/Math.round(d.price*100));const registered=d.games.filter(g=>g.status==='registrado').length;const balance=d.paidTotal-registered*d.price;
$('stats').innerHTML=[['Participantes',d.participantCount,`${d.paidCount} pagamentos confirmados`],['Arrecadado',money(d.paidTotal),'Somente pagamentos confirmados'],['Jogos possíveis',budget,`Aposta: ${money(d.price)}`],['Jogos registrados',registered,`Rascunhos: ${d.games.length-registered} · Saldo: ${money(balance)}`]].map(([a,b,c])=>`<div class="stat"><small>${a}</small><strong>${b}</strong><em>${c}</em></div>`).join('');
$('gameCount').textContent=`${d.games.length} jogos`;
$('gamesList').innerHTML=d.games.length?d.games.map((g,i)=>`<article class="game"><strong>Jogo ${i+1}</strong> <span class="tag">${g.status==='registrado'?'✅ Registrado na CAIXA':'📝 Rascunho'}</span><div class="balls">${balls(g.nums)}</div><small>Escolhido por: ${esc(g.ownerName||'Não informado')}<br>Comprovante: ${esc(g.receipt||'Ainda não informado')}</small>${admin?`<div class="actions"><button type="button" class="editGame" data-id="${esc(g.id)}">✏️ Editar jogo</button><button type="button" class="deleteGame danger" data-id="${esc(g.id)}">Excluir</button></div>`:''}</article>`).join(''):'<p class="hint">Nenhum jogo cadastrado ainda.</p>' ;
renderSorteio(d);
$('prizeSummary').textContent=`Prêmio informado pelo organizador: ${money(d.prize)}. Valores sujeitos à confirmação oficial.`;
if(admin&&privateData){$('peopleBody').innerHTML=privateData.people.map(p=>`<tr data-id="${esc(p.id)}"><td><strong>${esc(p.name)}</strong></td><td>${money(p.value)}</td><td><span class="tag">${p.paid?'Pago':'Pendente'}</span></td><td><div class="actions"><button class="editPerson" type="button">✏️ Editar</button><button class="deletePerson danger" type="button">Excluir</button></div></td></tr>`).join('');$('gameOwner').innerHTML='<option value="">Não informado</option>'+privateData.people.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');$('editGameOwner').innerHTML=$('gameOwner').innerHTML;$('ticketPrice').value=privateData.price;$('poolName').value=privateData.name;$('contest').value=privateData.contest||CONCURSO;$('drawDate').value=privateData.drawDate==='2026-12-31'?'2027-01-01':privateData.drawDate;$('prize').value=privateData.prize;renderPicker('picker','selection',chosen);renderPicker('drawPicker','drawSelection',drawChosen);renderShares(privateData)}}
let festejou=false;
function renderSorteio(d){
  const s=sorteioAtual(d),n=s.nums.length;
  $('heroTitle').textContent=textoFase(s.completo);
  $('hero').classList.toggle('aoVivo',n>0||ensaio||Date.now()>=SORTEIO-1800000);
  const bolas=balls(s.nums)+Array.from({length:6-n},()=>'<span class="ball empty">?</span>').join('');
  $('heroBalls').innerHTML=n||Date.now()>=SORTEIO?bolas:'';$('drawBalls').innerHTML=bolas;
  $('drawInfo').textContent=n?`Concurso ${CONCURSO} · ${n} de 6 dezenas · ${s.fonte}`:'As dezenas aparecem aqui assim que saírem.';
  if(!n){setRecado('');$('results').innerHTML='<p class="hint">Assim que a primeira bola sair, os jogos com mais acertos sobem para o topo.</p>';return}
  const jogos=d.games.map((g,i)=>({g,i,vale:g.status==='registrado',hits:g.nums.filter(x=>s.nums.includes(x)).length})).sort((a,b)=>b.hits-a.hits||a.i-b.i);
  const validos=jogos.filter(j=>j.vale),melhor=validos[0],conta=h=>validos.filter(j=>j.hits===h).length,nome={4:'QUADRA',5:'QUINA',6:'SENA'};
  const premio=s.completo&&!ensaio?rateio().reduce((t,p)=>t+(p.faixa>=1&&p.faixa<=3?conta(7-p.faixa)*Number(p.valor||0):0),0):0;
  $('results').innerHTML=`<p>Quadras: <b>${conta(4)}</b> · Quinas: <b>${conta(5)}</b> · Senas: <b>${conta(6)}</b>${premio>0?` · Prêmio bruto pela tabela oficial: <b>${money(premio)}</b>`:''}</p><div class="games">${jogos.map(j=>`<article class="game ${j.vale&&j.hits>=4?'winner':''}"><strong>Jogo ${j.i+1}</strong> <span class="tag">${j.hits} ${j.hits===1?'acerto':'acertos'}${nome[j.hits]?' · '+nome[j.hits]:''}</span>${j.vale?'':' <span class="tag draft">Rascunho, não conta</span>'}<div class="balls">${balls(j.g.nums,s.nums,true)}</div><small>Escolhido por: ${esc(j.g.ownerName||'Não informado')}</small></article>`).join('')}</div>`;
  if(!melhor)return setRecado('');
  if(!s.completo)return setRecado(melhor.hits>=1?`Jogo ${melhor.i+1} já tem ${melhor.hits} ${melhor.hits===1?'acerto':'acertos'}! Vem mais! 💚`:'Aquecendo... a nossa vem na próxima! ⚡');
  if(melhor.hits>=4){setRecado(`🎉 ${nome[melhor.hits]} no jogo ${melhor.i+1}! ${ensaio?'(ensaio)':'Confira o bilhete e comemore!'}`);if(!festejou){festejou=true;confete()}}
  else setRecado(`O jogo ${melhor.i+1} chegou mais perto, com ${melhor.hits} ${melhor.hits===1?'acerto':'acertos'}. Valeu, time! A sorte continua com a gente em 2027. 💚`);
}
function balls(nums,hits=[],dim=false){return (nums||[]).map(n=>`<span class="ball ${hits.includes(n)?'hit':dim?'miss':''}">${String(n).padStart(2,'0')}</span>`).join('')}
function renderPicker(target,label,set){$(target).innerHTML=Array.from({length:60},(_,i)=>`<button type="button" data-num="${i+1}" class="${set.has(i+1)?'selected':''}" aria-pressed="${set.has(i+1)}">${String(i+1).padStart(2,'0')}</button>`).join('');$(label).textContent=`${set.size} de 6 dezenas selecionadas`}
function renderShares(d){const people=d.people.filter(p=>p.paid&&p.value>0),total=people.reduce((s,p)=>s+Math.round(p.value*100),0);if(!total){$('shares').textContent='Nenhuma contribuição paga.';return}const prize=Math.round(d.prize*100);const shares=people.map(p=>{const exact=prize*Math.round(p.value*100)/total;return {p,cents:Math.floor(exact),fraction:exact-Math.floor(exact)}});let remaining=prize-shares.reduce((s,x)=>s+x.cents,0);shares.sort((a,b)=>b.fraction-a.fraction);for(let i=0;i<remaining;i++)shares[i%shares.length].cents++;shares.sort((a,b)=>a.p.name.localeCompare(b.p.name));$('shares').innerHTML='<div class="tablewrap"><table><thead><tr><th>Nome</th><th>Contribuição</th><th>Percentual</th><th>Rateio</th></tr></thead><tbody>'+shares.map(x=>`<tr><td>${esc(x.p.name)}</td><td>${money(x.p.value)}</td><td>${(x.p.value*10000/total).toFixed(2)}%</td><td>${money(x.cents/100)}</td></tr>`).join('')+'</tbody></table></div>'}
function pickerClick(e,set){const b=e.target.closest('[data-num]');if(!b)return;const n=Number(b.dataset.num);if(set.has(n))set.delete(n);else if(set.size<6)set.add(n);else return notify('Selecione no máximo seis dezenas.');renderPicker(e.currentTarget.id,e.currentTarget.id==='picker'?'selection':e.currentTarget.id==='editGamePicker'?'editGameSelection':'drawSelection',set)}
$('picker').addEventListener('click',e=>pickerClick(e,chosen));let confirmouAntes=false;
$('drawPicker').addEventListener('click',async e=>{
  if(!e.target.closest('[data-num]')||!admin)return;
  if(ensaio)return notify('No ensaio nada é gravado.');
  if(Date.now()<SORTEIO&&!confirmouAntes){if(!confirm('O sorteio ainda não começou. Marcar uma bola agora mostra o número para TODOS no site. Continuar?'))return;confirmouAntes=true}
  const antes=[...drawChosen];pickerClick({target:e.target,currentTarget:$('drawPicker')},drawChosen);
  if(antes.join()===[...drawChosen].join())return;
  try{await salvaAoVivo({nums:[...drawChosen]})}catch(err){errMsg(err)}
});
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{if(b.hidden)return;selectTab(b.dataset.tab)}));
$('toggleLogin').addEventListener('click',()=>$('loginPanel').classList.toggle('open'));
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();try{await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);$('password').value='';notify('Login realizado.')}catch(err){errMsg(err)}});
$('logout').addEventListener('click',async()=>{try{await signOut(auth)}catch(e){errMsg(e)}});
$('personForm').addEventListener('submit',async e=>{e.preventDefault();const name=$('personName').value.trim(),value=Number($('personValue').value);if(!name||!Number.isFinite(value)||value<0||value>1000000)return notify('Nome ou valor inválido.');await update(d=>d.people.push({id:id(),name,value:Math.round(value*100)/100,paid:false}));$('personName').value=''});
$('peopleBody').addEventListener('click',async e=>{
  const button=e.target.closest('button');if(!button||!admin||!privateData)return;
  const row=button.closest('tr'),personId=row?.dataset.id;
  const person=privateData.people.find(p=>p.id===personId);if(!person)return;
  if(button.classList.contains('deletePerson')){
    if(confirm(`Tem certeza que deseja excluir ${person.name}? Essa ação altera a quantidade de participantes e os totais.`)){
      await update(d=>{d.people=d.people.filter(p=>p.id!==personId)});
    }
  }else if(button.classList.contains('editPerson')){
    $('editId').value=personId;
    $('editName').value=person.name;
    $('editValue').value=person.value;
    $('editPaid').checked=person.paid;
    $('editDialog').showModal();
  }
});
$('editForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const personId=$('editId').value;
  const name=$('editName').value.trim();
  const raw=$('editValue').value;
  const value=Number(raw);
  if(!name||raw===''||!Number.isFinite(value)||value<0||value>1000000){notify('Informe nome e contribuição válidos.');return}
  await update(d=>{const p=d.people.find(x=>x.id===personId);if(!p)return;p.name=name;p.value=Math.round(value*100)/100;p.paid=$('editPaid').checked});
  $('editDialog').close();
});
$('cancelEdit').addEventListener('click',()=>$('editDialog').close());
$('gameForm').addEventListener('submit',async e=>{e.preventDefault();if(chosen.size!==6)return notify('Selecione seis dezenas.');const nums=[...chosen].sort((a,b)=>a-b);if(privateData.games.some(g=>[...g.nums].sort((a,b)=>a-b).join(',')===nums.join(',')))return notify('Jogo duplicado.');await update(d=>d.games.push({id:id(),nums,owner:$('gameOwner').value,receipt:$('gameReceipt').value.trim(),status:$('gameStatus').value}));chosen.clear();$('gameReceipt').value='';renderPicker('picker','selection',chosen)});
$('gamesList').addEventListener('click',async e=>{
 const b=e.target.closest('button[data-id]');if(!b||!admin||!privateData)return;
 const game=privateData.games.find(g=>g.id===b.dataset.id);if(!game)return;
 if(b.classList.contains('deleteGame')){if(confirm('Excluir este jogo?'))await update(d=>{d.games=d.games.filter(g=>g.id!==game.id)});return}
 if(b.classList.contains('editGame')){
  $('editGameId').value=game.id;$('editGameOwner').value=game.owner;$('editGameReceipt').value=game.receipt;
  $('editGameStatus').value=game.status||'rascunho';editChosen=new Set(game.nums);
  renderPicker('editGamePicker','editGameSelection',editChosen);$('editGameDialog').showModal();
 }
});
$('editGamePicker').addEventListener('click',e=>pickerClick(e,editChosen));
$('editGameForm').addEventListener('submit',async e=>{
 e.preventDefault();if(editChosen.size!==6)return notify('Escolha exatamente seis dezenas.');
 const gameId=$('editGameId').value,nums=[...editChosen].sort((a,b)=>a-b);
 if(privateData.games.some(g=>g.id!==gameId&&[...g.nums].sort((a,b)=>a-b).join(',')===nums.join(',')))return notify('Este jogo já existe no bolão.');
 await update(d=>{const g=d.games.find(x=>x.id===gameId);if(!g)return;g.nums=nums;g.owner=$('editGameOwner').value;g.receipt=$('editGameReceipt').value.trim();g.status=$('editGameStatus').value});
 $('editGameDialog').close();
});
$('cancelGameEdit').addEventListener('click',()=>$('editGameDialog').close());
$('saveDraw').addEventListener('click',async()=>{if(drawChosen.size!==6)return notify('Selecione seis dezenas sorteadas.');await update(d=>{d.draw=[...drawChosen].sort((a,b)=>a-b);d.contest=$('contest').value.trim();d.drawDate=$('drawDate').value})});
$('clearDraw').addEventListener('click',async()=>{if(confirm('Limpar resultado?')){await update(d=>{d.draw=[]});drawChosen.clear();try{await salvaAoVivo({nums:[]})}catch(e){errMsg(e)}renderPicker('drawPicker','drawSelection',drawChosen)}});
$('savePrize').addEventListener('click',async()=>{const v=Number($('prize').value);if($('prize').value===''||!Number.isFinite(v)||v<0||v>999999999999)return notify('Prêmio inválido.');await update(d=>{d.prize=Math.round(v*100)/100})});
$('saveConfig').addEventListener('click',async()=>{const price=Number($('ticketPrice').value),name=$('poolName').value.trim();if(!name||!Number.isFinite(price)||price<=0||price>100000)return notify('Configuração inválida.');await update(d=>{d.name=name;d.price=Math.round(price*100)/100})});
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('exportJson').addEventListener('click',()=>{if(privateData)download('bolao-stricker-backup.json',JSON.stringify(privateData,null,2),'application/json')});
$('exportCsv').addEventListener('click',()=>{if(!privateData)return;const quote=s=>'"'+String(s).replace(/"/g,'""')+'"';const rows=[['Jogo','Comprovante','Dezenas'],...privateData.games.map((g,i)=>[i+1,g.receipt,g.nums.map(n=>String(n).padStart(2,'0')).join(' - ')])];download('bolao-stricker-jogos.csv','\ufeff'+rows.map(r=>r.map(quote).join(';')).join('\r\n'),'text/csv;charset=utf-8')});
$('importJson').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>2000000)throw Error('Arquivo grande demais');const imported=JSON.parse(await file.text());if(!valid(imported))throw Error('Backup inválido');if(confirm('ATENÇÃO: substituir todos os dados do Firebase pelo backup?'))await update(d=>{Object.keys(d).forEach(k=>delete d[k]);Object.assign(d,imported)})}catch(err){errMsg(err)}e.target.value=''});
// Leitura publica em tempo real. Nenhuma informacao individual de pagamentos e enviada para publico/bolao.
onSnapshot(PUB,snap=>{loadedPublic=true;publicData=snap.exists()?snap.data():null;if(!admin)render();else if(!privateData)render()},e=>{$('connection').textContent='Falha na leitura pública: '+(e.code||e.message);errMsg(e)});
onAuthStateChanged(auth,async user=>{if(unsubscribePrivate){unsubscribePrivate();unsubscribePrivate=null}if(!user||user.uid!==ADMIN_UID){setAdmin(false);if(user)notify('Esta conta não tem permissão administrativa.');return}setAdmin(true);unsubscribePrivate=onSnapshot(PRIV,async snap=>{if(snap.exists()){privateData=snap.data();drawChosen=new Set(liveNums().length?liveNums():privateData.draw||[]);render()}else{try{const existingPublic=await getDoc(PUB);if(existingPublic.exists())return notify('Documento público existe sem documento administrativo. Verifique antes de inicializar.');const fresh=initial(),batch=writeBatch(db);batch.set(PRIV,fresh);batch.set(PUB,publicView(fresh));await batch.commit();notify('Bolão inicializado com dez participantes pendentes.')}catch(e){errMsg(e)}}},errMsg)},errMsg);
render();
inicia({isAdmin:()=>admin,notify,changed:()=>{if(admin)drawChosen=new Set(liveNums().length?liveNums():privateData?.draw||[]);const d=admin&&privateData?publicView(privateData):publicData;if(d)renderSorteio(d);if(admin&&privateData)renderPicker('drawPicker','drawSelection',drawChosen)}});
if(ensaio||Date.now()>=SORTEIO-1800000)selectTab('sorteio');
