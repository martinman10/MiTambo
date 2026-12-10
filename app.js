const KEY = "mi-tambo-mobile-v2";
const STATUS = {milking:"En ordeñe",pregnant:"Preñada",dry:"Seca",heifer:"Ternera / vaquillona"};
const RESULT = {female:"Hembra",male:"Macho",twins:"Mellizos",stillborn:"Mortinato",other:"Otro"};
const NAV_OF = {dryListScreen:"calvingListScreen",cowDetailScreen:"herdScreen"};
// Única vaca cargada. No hay datos de ejemplo.
const initial = [
 {id:"1",tag:"30",name:"",status:"pregnant",due:"2027-02-15",dry:"",birth:"",lastCalving:"2026-03-25",notes:"",mother:"",bull:"Battisti (432)",calvingCount:5,liters:21,ecoDate:"2026-11-15",calves:[]}
];
// Si la vaca 30 quedó guardada con la versión anterior (sin litros), se le cargan los datos nuevos.
function upgradeData(list){
 const c=list.find(x=>x.id==="1"&&x.tag==="30");
 if(c&&c.liters===undefined&&c.ecoDate===undefined){Object.assign(c,{due:"2027-02-15",lastCalving:"2026-03-25",bull:"Battisti (432)",liters:21,ecoDate:"2026-11-15"})}
 if(c&&c.bull==="Battisti")c.bull="Battisti (432)";
 return list;
}
let cows = readData();
let currentFilter = "all";
let selectedCowId = null;
let deferredInstall = null;

const SIZES=[["small","Chico"],["medium","Mediano"],["large","Grande"]];
function getSize(){try{return localStorage.getItem("mi-tambo-size")||"medium"}catch{return"medium"}}
function applySize(v){document.documentElement.dataset.size=v}
applySize(getSize());
const $ = id => document.getElementById(id);
function readData(){try{const d=JSON.parse(localStorage.getItem(KEY));return Array.isArray(d)?upgradeData(d):structuredClone(initial)}catch{return structuredClone(initial)}}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(cows))}catch{showToast("No se pudo guardar. Revisá el espacio del teléfono.")}}
function esc(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function localDate(v){if(!v)return null;const d=new Date(v+"T12:00:00");return isNaN(d)?null:d}
function fmt(v){const d=localDate(v);return d?d.toLocaleDateString("es-UY",{day:"2-digit",month:"2-digit",year:"numeric"}):"Sin fecha"}
function daysTo(v){const d=localDate(v);if(!d)return null;const now=new Date();now.setHours(12,0,0,0);return Math.round((d-now)/86400000)}
function showToast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>t.classList.remove("show"),2800)}
function go(screenId){
 const navId=NAV_OF[screenId]||screenId;
 document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===screenId));
 document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.screen===navId));
 window.scrollTo({top:0,behavior:"instant"});
 render();
}
function card(c,sub=""){
 return `<button class="animal-card" data-cow="${esc(c.id)}"><span class="animal-icon"><img src="icon.svg" alt=""></span><span class="animal-main"><strong>Caravana ${esc(c.tag)}${c.name?` · ${esc(c.name)}`:""}</strong><small>${esc(sub|| (c.due?`Parto: ${fmt(c.due)}`:"Abrir ficha del animal"))}</small></span><span class="status ${c.status}">${STATUS[c.status]||"Animal"}</span></button>`;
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
  const bull=type==="due"&&c.bull?`\nToro ${c.bull}`:"";
  return card(c,`${fmt(date)} · ${detail}${bull}`);
 }).join(""):empty("No hay animales en esta lista.");
}
function renderHerd(){
 const q=$("searchInput").value.trim().toLowerCase();
 const list=cows.filter(c=>(`${c.tag} ${c.name||""}`).toLowerCase().includes(q)&&(currentFilter==="all"||c.status===currentFilter))
 .sort((a,b)=>a.tag.localeCompare(b.tag,"es",{numeric:true}));
 $("herdList").innerHTML=list.length?list.map(c=>card(c,c.due?`Parto previsto: ${fmt(c.due)}`:STATUS[c.status])).join(""):empty(cows.length?"No encontré vacas con esa caravana.":"Todavía no hay vacas cargadas.");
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
function field(label,value){return `<div class="detail-field"><small>${label}</small><b>${value}</b></div>`}
function monthsText(days){const m=Math.round(days/30.4*2)/2;return String(m).replace(".",",")+(m===1?" mes":" meses")}
function lactationText(c){if(!c.lastCalving||c.status==="dry"||c.status==="heifer")return"Sin dato";const d=-daysTo(c.lastCalving);return d>=0?monthsText(d):"Sin dato"}
function gestationText(c){if(!c.due||c.status==="heifer")return"Sin dato";const d=283-daysTo(c.due);return d>=0&&d<=300?monthsText(d):"Sin dato"}

// ---------- Fotos (se guardan en el teléfono, en IndexedDB) ----------
let photoCache={};
function dbOpen(){return new Promise((res,rej)=>{const r=indexedDB.open("mi-tambo-fotos",1);r.onupgradeneeded=()=>{r.result.createObjectStore("photos",{keyPath:"id"}).createIndex("cowId","cowId")};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function photoList(cowId){const db=await dbOpen();return new Promise((res,rej)=>{const q=db.transaction("photos").objectStore("photos").index("cowId").getAll(cowId);q.onsuccess=()=>res(q.result.sort((a,b)=>b.date.localeCompare(a.date)));q.onerror=()=>rej(q.error)})}
async function photoPut(p){const db=await dbOpen();return new Promise((res,rej)=>{const t=db.transaction("photos","readwrite");t.objectStore("photos").put(p);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
async function photoDelete(id){const db=await dbOpen();return new Promise((res,rej)=>{const t=db.transaction("photos","readwrite");t.objectStore("photos").delete(id);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}
async function photosDeleteForCow(cowId){const list=await photoList(cowId);for(const p of list)await photoDelete(p.id)}
function resizeImage(file){return new Promise((res,rej)=>{
 const url=URL.createObjectURL(file);const img=new Image();
 img.onload=()=>{const k=Math.min(1,1000/Math.max(img.width,img.height));const cv=document.createElement("canvas");cv.width=Math.round(img.width*k);cv.height=Math.round(img.height*k);cv.getContext("2d").drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(url);cv.toBlob(b=>b?res(b):rej(new Error("blob")),"image/jpeg",.78)};
 img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error("img"))};img.src=url;
})}
async function loadPhotos(){
 const grid=$("photoGrid");if(!grid||!selectedCowId)return;
 const cowId=selectedCowId;
 try{
  const list=await photoList(cowId);
  if(cowId!==selectedCowId||!$("photoGrid"))return;
  Object.values(photoCache).forEach(p=>URL.revokeObjectURL(p.url));photoCache={};
  list.forEach(p=>{photoCache[p.id]={url:URL.createObjectURL(p.blob),date:p.date}});
  $("photoGrid").innerHTML=list.length?list.map(p=>`<button class="photo-thumb" data-photo="${esc(p.id)}"><img src="${photoCache[p.id].url}" alt="Foto"></button>`).join(""):'<div class="empty photo-empty">Todavía no hay fotos.</div>';
 }catch{$("photoGrid").innerHTML='<div class="empty photo-empty">No se pueden mostrar las fotos en este teléfono.</div>'}
}
function renderDetail(){
 const c=cows.find(x=>x.id===selectedCowId);if(!c)return;
 const canCalve=c.status!=="heifer";
 $("cowDetail").innerHTML=`<div class="detail-card"><p class="detail-tag">Caravana ${esc(c.tag)}</p><p class="detail-name">${esc(c.name||"Ficha individual")}</p><span class="status ${c.status}">${STATUS[c.status]}</span><div class="detail-grid">
 ${field("Estado",STATUS[c.status])}
 ${field("Cantidad de partos",c.calvingCount??0)}
 ${field("Último parto",fmt(c.lastCalving))}
 ${field("Lactancia (aprox.)",lactationText(c))}
 ${field("Litros por día",c.liters?esc(c.liters):"Sin dato")}
 ${field("Próximo parto",fmt(c.due))}
 ${field("Gestación (aprox.)",gestationText(c))}
 ${field("Ecografía",fmt(c.ecoDate))}
 ${field("Toro",esc(c.bull||"Sin dato"))}
 ${field("Próximo secado",fmt(c.dry))}
 ${c.birth?field("Nacimiento",fmt(c.birth)):""}
 ${c.mother?field("Madre",esc(c.mother)):""}
 </div>${c.notes?`<p class="detail-notes"><b>Observaciones</b><br>${esc(c.notes)}</p>`:""}</div>
 ${canCalve?`<button class="submit-button detail-calve" data-calve="${esc(c.id)}">＋ Registrar parto</button>`:""}
 <section class="section"><div class="section-title"><h2>Fotos</h2><button class="text-button" data-addphoto="1">＋ Agregar foto</button></div><div id="photoGrid" class="photo-grid"></div></section>
 <section class="section"><div class="section-title"><h2>Historial de partos</h2></div>${c.calves?.length?c.calves.slice().reverse().map(x=>`<div class="animal-card"><span class="animal-main"><strong>${fmt(x.date)} · ${esc(x.result)}</strong><small>${esc([x.calfTag?`Cría: ${x.calfTag}`:"",x.note].filter(Boolean).join(" · ")||"Sin más datos")}</small></span></div>`).join(""):empty("Todavía no hay partos guardados en esta ficha.")}</section>`;
 loadPhotos();
}
function render(){
 renderSummary();renderAgenda("homeDueList",dueCows().slice(0,4),"due");renderAgenda("allDueList",dueCows(),"due");
 renderAgenda("homeDryList",dryCows().slice(0,4),"dry");renderAgenda("allDryList",dryCows(),"dry");
 renderHerd();renderMilking();fillMotherSelect();if(selectedCowId)renderDetail();
}
function openEdit(id){
 const c=cows.find(x=>x.id===id);if(!c)return;selectedCowId=id;
 $("editId").value=c.id;$("editTag").value=c.tag;$("editName").value=c.name||"";$("editStatus").value=c.status;
 $("editCount").value=c.calvingCount??0;$("editBull").value=c.bull||"";$("editLiters").value=c.liters||"";$("editEco").value=c.ecoDate||"";
 $("editDue").value=c.due||"";$("editDry").value=c.dry||"";$("editLastCalving").value=c.lastCalving||"";$("editNotes").value=c.notes||"";
 $("editDialog").showModal();
}
function addDays(date,days){const d=localDate(date);if(!d)return"";d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function syncHeiferRow(){
 const r=document.querySelector('input[name="birthResult"]:checked')?.value;
 $("heiferRow").classList.toggle("hidden",r!=="female");
 if(r!=="female")$("autoHeifer").checked=false;
}
let openPhotoId=null;
document.addEventListener("click",e=>{
 if(e.target.closest("[data-addphoto]")){$("photoInput").click();return}
 const ph=e.target.closest("[data-photo]");if(ph){const p=photoCache[ph.dataset.photo];if(p){openPhotoId=ph.dataset.photo;$("photoView").src=p.url;$("photoDate").textContent=new Date(p.date).toLocaleDateString("es-UY",{day:"2-digit",month:"2-digit",year:"numeric"});$("photoDialog").showModal()}return}
 const calve=e.target.closest("[data-calve]");if(calve){$("motherSelect").value=calve.dataset.calve;go("calvingScreen");return}
 const nav=e.target.closest("[data-screen]");if(nav){go(nav.dataset.screen);return}
 const cowBtn=e.target.closest("[data-cow]");if(cowBtn){selectedCowId=cowBtn.dataset.cow;go("cowDetailScreen");return}
 const stat=e.target.closest(".stat");if(stat){const f=stat.dataset.filter;if(f==="due"){go("calvingListScreen");return}currentFilter=f;document.querySelectorAll(".chip[data-filter]").forEach(c=>c.classList.toggle("selected",c.dataset.filter===currentFilter));go("herdScreen");return}
 const chip=e.target.closest(".chip[data-filter]");if(chip){currentFilter=chip.dataset.filter;document.querySelectorAll(".chip[data-filter]").forEach(c=>c.classList.toggle("selected",c===chip));renderHerd()}
});
$("searchInput").addEventListener("input",renderHerd);
$("photoInput").addEventListener("change",async e=>{
 const file=e.target.files[0];e.target.value="";
 if(!file||!selectedCowId)return;
 try{
  const blob=await resizeImage(file);
  await photoPut({id:crypto.randomUUID(),cowId:selectedCowId,date:new Date().toISOString(),blob});
  showToast("Foto guardada.");loadPhotos();
 }catch{showToast("No se pudo guardar la foto.")}
});
$("closePhoto").addEventListener("click",()=>$("photoDialog").close());
$("deletePhoto").addEventListener("click",async()=>{
 if(!openPhotoId||!confirm("¿Eliminar esta foto? No se puede deshacer."))return;
 try{await photoDelete(openPhotoId);$("photoDialog").close();showToast("Foto eliminada.");loadPhotos()}catch{showToast("No se pudo eliminar la foto.")}
});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
$("calvingForm").addEventListener("change",syncHeiferRow);
$("calvingForm").addEventListener("submit",e=>{
 e.preventDefault();const mother=cows.find(c=>c.id===$("motherSelect").value);
 const date=$("birthDate").value;const result=document.querySelector('input[name="birthResult"]:checked')?.value;
 if(!mother||!date||!result)return;
 const calfTag=$("calfTag").value.trim();const note=$("birthNote").value.trim();
 const addCalf=result==="female"&&$("autoHeifer").checked;
 if(addCalf){
  if(!calfTag){showToast("Para agregarla como vaca, escribí la caravana de la cría.");return}
  if(cows.some(c=>c.tag.toLowerCase()===calfTag.toLowerCase())){showToast("Ya existe un animal con esa caravana.");return}
 }
 mother.lastCalving=date;mother.status="milking";mother.due="";mother.dry="";mother.bull="";
 mother.calvingCount=(Number(mother.calvingCount)||0)+1;
 mother.calves=mother.calves||[];mother.calves.push({date,result:RESULT[result],calfTag,note});
 if(addCalf){
  cows.push({id:crypto.randomUUID(),tag:calfTag,name:"",status:"heifer",due:"",dry:"",birth:date,lastCalving:"",notes:"",mother:mother.tag,bull:"",calvingCount:0,calves:[]});
 }
 persist();$("calvingForm").reset();$("birthDate").value=today();syncHeiferRow();
 selectedCowId=mother.id;go("cowDetailScreen");showToast(addCalf?"Parto guardado. Cría agregada a las vacas.":"Parto guardado.");
});
$("cowForm").addEventListener("submit",e=>{
 e.preventDefault();const tag=$("newTag").value.trim();
 if(cows.some(c=>c.tag.toLowerCase()===tag.toLowerCase())){showToast("Ya existe esa caravana.");return}
 const due=$("newDue").value;
 cows.push({id:crypto.randomUUID(),tag,name:$("newName").value.trim(),status:$("newStatus").value,due,dry:$("newDry").value||(due?addDays(due,-60):""),birth:"",lastCalving:"",notes:$("newNotes").value.trim(),mother:"",bull:$("newBull").value.trim(),calvingCount:Number($("newCount").value)||0,liters:Number($("newLiters").value)||0,ecoDate:$("newEco").value,calves:[]});
 persist();$("cowForm").reset();go("herdScreen");showToast("Ficha creada.");
});
$("editCowButton").addEventListener("click",()=>openEdit(selectedCowId));
$("closeEdit").addEventListener("click",()=>$("editDialog").close());
$("editForm").addEventListener("submit",e=>{
 e.preventDefault();const c=cows.find(x=>x.id===$("editId").value);if(!c)return;
 const tag=$("editTag").value.trim();if(cows.some(x=>x.tag.toLowerCase()===tag.toLowerCase()&&x.id!==c.id)){showToast("Ya existe esa caravana.");return}
 Object.assign(c,{tag,name:$("editName").value.trim(),status:$("editStatus").value,calvingCount:Number($("editCount").value)||0,bull:$("editBull").value.trim(),liters:Number($("editLiters").value)||0,ecoDate:$("editEco").value,due:$("editDue").value,dry:$("editDry").value,lastCalving:$("editLastCalving").value,notes:$("editNotes").value.trim()});
 persist();$("editDialog").close();render();showToast("Ficha actualizada.");
});
$("deleteAnimal").addEventListener("click",()=>{
 const c=cows.find(x=>x.id===$("editId").value);if(!c)return;
 if(!confirm(`¿Eliminar la ficha de la caravana ${c.tag}? No se puede deshacer.`))return;
 photosDeleteForCow(c.id).catch(()=>{});
 cows=cows.filter(x=>x.id!==c.id);selectedCowId=null;persist();$("editDialog").close();go("herdScreen");showToast("Ficha eliminada.");
});
$("birthDate").value=today();
$("sizeBtn").addEventListener("click",()=>{const i=SIZES.findIndex(s=>s[0]===getSize());const n=SIZES[(i+1)%SIZES.length];try{localStorage.setItem("mi-tambo-size",n[0])}catch{}applySize(n[0]);showToast("Tamaño: "+n[1])});
render();

if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./sw.js?v=5").then(r=>r.update()).catch(()=>{});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").classList.remove("hidden")});
$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").classList.add("hidden")});
