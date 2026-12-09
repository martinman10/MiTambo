const KEY = "mi-tambo-mobile-v1";
const STATUS = {milking:"En ordeñe",pregnant:"Preñada",dry:"Seca",heifer:"Ternera / vaquillona"};
const demo = [
 {id:"1",tag:"0284",name:"",status:"pregnant",due:"2027-06-18",dry:"2027-04-19",birth:"2021-06-12",lastCalving:"2026-06-12",notes:"",mother:"",calves:[]},
 {id:"2",tag:"0162",name:"",status:"milking",due:"",dry:"",birth:"2020-04-20",lastCalving:"2026-02-15",notes:"",mother:"",calves:[]},
 {id:"3",tag:"0310",name:"Luna",status:"pregnant",due:"2027-01-15",dry:"2026-11-16",birth:"2022-09-04",lastCalving:"2026-04-10",notes:"",mother:"",calves:[]},
 {id:"4",tag:"0195",name:"",status:"dry",due:"2027-02-02",dry:"2026-12-04",birth:"2021-01-17",lastCalving:"2026-05-02",notes:"",mother:"",calves:[]},
 {id:"5",tag:"0521",name:"",status:"heifer",due:"",dry:"",birth:"2024-02-01",lastCalving:"",notes:"Vaquillona",mother:"0284",calves:[]}
];
let cows = readData();
let currentFilter = "all";
let selectedCowId = null;
let deferredInstall = null;

const $ = id => document.getElementById(id);
function readData(){try{return JSON.parse(localStorage.getItem(KEY))||structuredClone(demo)}catch{return structuredClone(demo)}}
function persist(){localStorage.setItem(KEY,JSON.stringify(cows))}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function localDate(v){if(!v)return null;const d=new Date(v+"T12:00:00");return isNaN(d)?null:d}
function fmt(v){const d=localDate(v);return d?d.toLocaleDateString("es-UY",{day:"2-digit",month:"2-digit",year:"numeric"}):"Sin fecha"}
function daysTo(v){const d=localDate(v);if(!d)return null;const now=new Date();now.setHours(12,0,0,0);return Math.round((d-now)/86400000)}
function label(c){return c.name?`${c.tag} · ${c.name}`:c.tag}
function showToast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove("show"),2600)}
function go(screenId){
 document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===screenId));
 document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.screen===screenId));
 window.scrollTo({top:0,behavior:"instant"});
 render();
}
function card(c,sub=""){
 return `<button class="animal-card" data-cow="${esc(c.id)}"><span class="animal-icon">🐄</span><span class="animal-main"><strong>Caravana ${esc(c.tag)}${c.name?` · ${esc(c.name)}`:""}</strong><small>${esc(sub|| (c.due?`Parto: ${fmt(c.due)}`:"Abrir ficha del animal"))}</small></span><span class="status ${c.status}">${STATUS[c.status]||"Animal"}</span></button>`;
}
function empty(msg){return `<div class="empty">${msg}</div>`}
function renderSummary(){
 $("statMilking").textContent=cows.filter(c=>c.status==="milking").length;
 $("statPregnant").textContent=cows.filter(c=>c.due&&c.status!=="heifer").length;
 $("statDue").textContent=cows.filter(c=>c.due&&daysTo(c.due)>=0&&daysTo(c.due)<=30).length;
}
function dueCows(){return cows.filter(c=>c.due&&c.status!=="heifer").sort((a,b)=>a.due.localeCompare(b.due))}
function dryCows(){return cows.filter(c=>c.dry&&c.status!=="dry"&&c.status!=="heifer").sort((a,b)=>a.dry.localeCompare(b.dry))}
function renderAgenda(target,list,type){
 $(target).innerHTML=list.length?list.map(c=>{
  const date=type==="due"?c.due:c.dry;
  const n=daysTo(date);const detail=n<0?`Fecha pasada · ${Math.abs(n)} días`:n===0?"Hoy":`En ${n} días`;
  return card(c,`${fmt(date)} · ${detail}`);
 }).join(""):empty("No hay animales en esta lista.");
}
function renderHerd(){
 const q=$("searchInput").value.trim().toLowerCase();
 const list=cows.filter(c=>(`${c.tag} ${c.name||""}`).toLowerCase().includes(q)&&(currentFilter==="all"||c.status===currentFilter))
 .sort((a,b)=>a.tag.localeCompare(b.tag,"es",{numeric:true}));
 $("herdList").innerHTML=list.length?list.map(c=>card(c,c.due?`Parto previsto: ${fmt(c.due)}`:STATUS[c.status])).join(""):empty("No encontré animales con esa caravana.");
}
function renderMilking(){
 const list=cows.filter(c=>c.status==="milking").sort((a,b)=>a.tag.localeCompare(b.tag,"es",{numeric:true}));
 $("allMilkingList").innerHTML=list.length?list.map(c=>card(c,c.lastCalving?`Último parto: ${fmt(c.lastCalving)}`:"En ordeñe")).join(""):empty("No hay vacas en ordeñe.");
}
function fillMotherSelect(){
 const old=$("motherSelect").value;
 const list=cows.filter(c=>c.status!=="heifer").sort((a,b)=>a.tag.localeCompare(b.tag,"es",{numeric:true}));
 $("motherSelect").innerHTML='<option value="">Elegir caravana</option>'+list.map(c=>`<option value="${esc(c.id)}">Caravana ${esc(c.tag)}${c.name?` · ${esc(c.name)}`:""}</option>`).join("");
 if(list.some(c=>c.id===old)) $("motherSelect").value=old;
}
function renderDetail(){
 const c=cows.find(x=>x.id===selectedCowId);if(!c)return;
 $("cowDetail").innerHTML=`<div class="detail-card"><p class="detail-tag">Caravana ${esc(c.tag)}</p><p class="detail-name">${esc(c.name||"Ficha individual")}</p><span class="status ${c.status}">${STATUS[c.status]}</span><div class="detail-grid">
 <div class="detail-field"><small>Fecha de nacimiento</small><b>${fmt(c.birth)}</b></div>
 <div class="detail-field"><small>Estado</small><b>${STATUS[c.status]}</b></div>
 <div class="detail-field"><small>Próximo parto</small><b>${fmt(c.due)}</b></div>
 <div class="detail-field"><small>Próximo secado</small><b>${fmt(c.dry)}</b></div>
 <div class="detail-field"><small>Último parto</small><b>${fmt(c.lastCalving)}</b></div>
 <div class="detail-field"><small>Madre</small><b>${esc(c.mother||"No indicada")}</b></div>
 </div>${c.notes?`<p style="margin:18px 0 0;color:#718078;font-size:13px">${esc(c.notes)}</p>`:""}</div>
 <section class="section"><div class="section-title"><h2>Partos registrados</h2></div>${c.calves?.length?c.calves.map(x=>`<div class="animal-card"><span class="animal-main"><strong>${fmt(x.date)} · ${esc(x.result)}</strong><small>${esc(x.calfTag||"Cría sin caravana registrada")}</small></span></div>`).join(""):empty("Todavía no hay partos guardados en esta ficha.")}</section>`;
}
function render(){
 renderSummary();renderAgenda("homeDueList",dueCows().slice(0,4),"due");renderAgenda("allDueList",dueCows(),"due");
 renderAgenda("homeDryList",dryCows().slice(0,4),"dry");renderAgenda("allDryList",dryCows(),"dry");
 renderHerd();renderMilking();fillMotherSelect();if(selectedCowId)renderDetail();
}
function openEdit(id){
 const c=cows.find(x=>x.id===id);if(!c)return;selectedCowId=id;
 $("editId").value=c.id;$("editTag").value=c.tag;$("editName").value=c.name||"";$("editStatus").value=c.status;
 $("editDue").value=c.due||"";$("editDry").value=c.dry||"";$("editLastCalving").value=c.lastCalving||"";$("editNotes").value=c.notes||"";
 $("editDialog").showModal();
}
function addDays(date,days){const d=localDate(date);if(!d)return"";d.setDate(d.getDate()+days);return d.toISOString().slice(0,10)}
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-screen]");if(nav){go(nav.dataset.screen);return}
 const cowBtn=e.target.closest("[data-cow]");if(cowBtn){selectedCowId=cowBtn.dataset.cow;go("cowDetailScreen");return}
 const stat=e.target.closest(".stat");if(stat){const f=stat.dataset.filter;currentFilter=f==="due"?"all":f;document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("selected",c.dataset.filter===currentFilter));go("herdScreen");return}
 const chip=e.target.closest(".chip");if(chip){currentFilter=chip.dataset.filter;document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("selected",c===chip));renderHerd()}
});
$("searchInput").addEventListener("input",renderHerd);
$("calvingForm").addEventListener("submit",e=>{
 e.preventDefault();const mother=cows.find(c=>c.id===$("motherSelect").value);
 const date=$("birthDate").value;const result=document.querySelector('input[name="birthResult"]:checked')?.value;
 if(!mother||!date||!result)return;
 const calfTag=$("calfTag").value.trim();const note=$("birthNote").value.trim();
 if(result==="female"&&$("autoHeifer").checked&&calfTag&&cows.some(c=>c.tag.toLowerCase()===calfTag.toLowerCase())){showToast("Ya existe un animal con esa caravana.");return}
 mother.lastCalving=date;mother.status="milking";mother.due="";mother.dry="";mother.calves=mother.calves||[];mother.calves.push({date,result:result==="female"?"Hembra":result==="male"?"Macho":result==="twins"?"Mellizos":"Mortinato",calfTag,note});
 if(result==="female"&&$("autoHeifer").checked){
  cows.push({id:crypto.randomUUID(),tag:calfTag||`TERN-${Date.now().toString().slice(-5)}`,name:"",status:"heifer",due:"",dry:"",birth:date,lastCalving:"",notes:"Ternera nacida en el establecimiento",mother:mother.tag,calves:[]});
 }
 persist();$("calvingForm").reset();$("birthDate").value=new Date().toISOString().slice(0,10);go("homeScreen");showToast(result==="female"&&$("autoHeifer").checked?"Parto guardado. Ternera agregada.":"Parto guardado.");
});
$("cowForm").addEventListener("submit",e=>{
 e.preventDefault();const tag=$("newTag").value.trim();
 if(cows.some(c=>c.tag.toLowerCase()===tag.toLowerCase())){showToast("Ya existe esa caravana.");return}
 const due=$("newDue").value;
 cows.push({id:crypto.randomUUID(),tag,name:$("newName").value.trim(),status:$("newStatus").value,due,dry:$("newDry").value||(due?addDays(due,-60):""),birth:$("newBirth").value,lastCalving:"",notes:$("newNotes").value.trim(),mother:"",calves:[]});
 persist();$("cowForm").reset();go("herdScreen");showToast("Ficha creada.");
});
$("editCowButton").addEventListener("click",()=>openEdit(selectedCowId));
$("closeEdit").addEventListener("click",()=>$("editDialog").close());
$("editForm").addEventListener("submit",e=>{
 e.preventDefault();const c=cows.find(x=>x.id===$("editId").value);if(!c)return;
 const tag=$("editTag").value.trim();if(cows.some(x=>x.tag.toLowerCase()===tag.toLowerCase()&&x.id!==c.id)){showToast("Ya existe esa caravana.");return}
 Object.assign(c,{tag,name:$("editName").value.trim(),status:$("editStatus").value,due:$("editDue").value,dry:$("editDry").value,lastCalving:$("editLastCalving").value,notes:$("editNotes").value.trim()});
 persist();$("editDialog").close();render();showToast("Ficha actualizada.");
});
$("deleteAnimal").addEventListener("click",()=>{
 const c=cows.find(x=>x.id===$("editId").value);if(!c)return;
 if(!confirm(`¿Eliminar la ficha ${c.tag}?`))return;
 cows=cows.filter(x=>x.id!==c.id);selectedCowId=null;persist();$("editDialog").close();go("herdScreen");showToast("Ficha eliminada.");
});
$("birthDate").value=new Date().toISOString().slice(0,10);
render();

if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js").catch(()=>{});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").classList.remove("hidden")});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").classList.add("hidden")});
