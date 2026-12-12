(function(){
"use strict";
const FEE=5000;            /* sayt xizmati: har 1 soat uchun, mijoz narxiga qo'shiladi */
const SHOW_DEMO=true;      /* namunaviy maydonlarni o'chirish uchun false qiling */
const ADMIN_PASSWORD="maydon2026";   /* ADMIN PANEL PAROLI: shu qiymatni o'zgartiring */
const DAYS=["Dushanba","Seshanba","Chorshanba","Payshanba","Juma","Shanba","Yakshanba"];
const DS=["Du","Se","Chor","Pay","Ju","Sha","Yak"];
const MONTHS=["yanvar","fevral","mart","aprel","may","iyun","iyul","avgust","sentabr","oktabr","noyabr","dekabr"];
const EXTRAS=["Yoritish","Avtoturargoh","Tribuna","Yopiq zal","Sun'iy o'tloq","Kafe"];
const FORMATS=["5x5","6x6","7x7","8x8","11x11"];
const COLS=["users","stadiums","bookings","media"];

/* ---------- helpers ---------- */
const $=(s,r)=>(r||document).querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const numFmt=n=>Math.round(n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g," ");
const money=n=>numFmt(n)+" so'm";
const ymd=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const parseYmd=s=>{const p=s.split("-").map(Number);return new Date(p[0],p[1]-1,p[2])};
const dow=d=>(d.getDay()+6)%7;
const norm=s=>String(s||"").toLowerCase().replace(/[ʻʼ’‘`´']/g,"").replace(/\s+/g," ").trim();
const digits=s=>String(s||"").replace(/\D/g,"");
const last9=s=>digits(s).slice(-9);
const hh=h=>pad(h)+":00";
const longDate=s=>{const d=parseYmd(s);return DAYS[dow(d)]+", "+d.getDate()+"-"+MONTHS[d.getMonth()]};
const safeSrc=s=>typeof s==="string"&&(s.indexOf("/_blob/")===0||/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s))?s:"";
const safeUrl=s=>typeof s==="string"&&/^https:\/\//i.test(s)?s:"";
const stars=n=>{n=Math.max(0,Math.min(5,n|0));return `<span class="stars" aria-label="${n} yulduzli">${"★".repeat(n)}<span class="off">${"★".repeat(5-n)}</span></span>`};
const cp=s=>(s.price||0)+FEE;                       /* mijoz ko'radigan soatlik narx */
const bTotal=b=>(b.price||0)+(b.fee||0);            /* mijoz to'lagan summa */
function fmtPhone(v){
  const raw=String(v||"").trim();let d=digits(v);
  if(raw.charAt(0)==="+"){
    if(d.length<=3&&"998".indexOf(d)===0)return d.length===3?"+998":"";
    if(d.indexOf("998")===0)d=d.slice(3);
  }else if(d.length>9&&d.indexOf("998")===0)d=d.slice(3);
  d=d.slice(0,9);
  return "+998"+(d?" "+d.slice(0,2):"")+(d.length>2?" "+d.slice(2,5):"")+(d.length>5?" "+d.slice(5,7):"")+(d.length>7?" "+d.slice(7,9):"");
}
let toastT;
function toast(m){const t=$("#toast");t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},4200)}
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* ---------- icons ---------- */
const IC={
 user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
 field:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="3"/></svg>',
 check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
 clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
 pin:'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M32 58C20 44 14 35 14 26a18 18 0 0 1 36 0c0 9-6 18-18 32z"/><circle cx="32" cy="26" r="6"/></svg>'
};
const LOGO='<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect class="l-bg" width="32" height="32" rx="9"/><g fill="none" stroke="#fff" stroke-width="1.8"><rect x="6" y="9" width="20" height="14" rx="1.5"/><path d="M16 9v14"/><circle cx="16" cy="16" r="3.2"/></g></svg>';

/* ---------- store: shared db when available, otherwise this browser only ---------- */
const S={db:null,mode:"local",ready:{stadiums:false},pend:null,data:{users:{},stadiums:{},bookings:{},media:{}}};
function lsLoad(){COLS.forEach(c=>{try{S.data[c]=JSON.parse(lsGet("mf_"+c)||"{}")||{}}catch(e){S.data[c]={}}})}
function lsSave(c){try{localStorage.setItem("mf_"+c,JSON.stringify(S.data[c]))}catch(e){toast("Brauzer xotirasi to'ldi. Kichikroq rasm tanlang.")}}
function dbMsg(e){return e&&e.code==="invalid_argument"?"Yozishga ruxsat yo'q. Sahifa egasidan Contributor ruxsatini so'rang.":"Saqlab bo'lmadi. Qayta urinib ko'ring."}
async function put(c,id,obj){
  if(S.db){try{await S.db.collection(c).doc(id).set(obj);S.data[c][id]=obj;return true}catch(e){toast(dbMsg(e));return false}}
  S.data[c][id]=obj;lsSave(c);return true;
}
async function del(c,id){
  if(S.db){try{await S.db.collection(c).doc(id).delete();delete S.data[c][id];return true}catch(e){toast(dbMsg(e));return false}}
  delete S.data[c][id];lsSave(c);return true;
}
const pendingList=()=>Object.keys(S.data.stadiums).map(k=>S.data.stadiums[k]).filter(s=>s.status==="pending");
function notifyPending(){const n=pendingList().length;if(st.admin&&S.pend!=null&&n>S.pend)toast("Yangi ariza keldi. Maydon egasi tasdiqlashingizni kutmoqda.");S.pend=n}
async function connectDb(){
  let db=null;
  try{db=await (window.claude&&window.claude.use?window.claude.use("db"):null)}catch(e){db=null}
  if(!db){S.ready.stadiums=true;render();return}
  S.db=db;S.mode="shared";S.data={users:{},stadiums:{},bookings:{},media:{}};
  setTimeout(()=>{if(!S.ready.stadiums){S.ready.stadiums=true;softRender()}},8000);
  COLS.forEach(c=>{
    db.collection(c).onSnapshot(snap=>{
      const o={};snap.docs.forEach(d=>{o[d.id]=d.data()});S.data[c]=o;
      if(c==="stadiums"){S.ready.stadiums=true;notifyPending()}
      softRender();
    },()=>{toast("Umumiy ma'lumotga ulanib bo'lmadi.");if(c==="stadiums"){S.ready.stadiums=true;softRender()}});
  });
  render();
}
/* admin: parol bilan kiriladi, brauzer yopilguncha eslab qolinadi */
function ssGet(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
function ssSet(k,v){try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}}
function openPw(){
  const m=$("#modal");
  m.innerHTML=`<div class="modal-bg" data-act="pwClose"><form class="panel modal-card" id="pwForm" novalidate role="dialog" aria-modal="true" aria-labelledby="pwT"><h2 id="pwT">Admin paroli</h2><p class="sub">Admin panelga kirish uchun parolni kiriting.</p><div class="field"><label for="pwIn">Parol</label><input type="password" id="pwIn" autocomplete="current-password"><p class="hint" id="pwErr" style="color:var(--coral)" hidden>Parol noto'g'ri. Qayta urinib ko'ring.</p></div><div class="btnrow" style="justify-content:flex-start;margin-top:16px"><button class="btn" type="submit">Kirish</button><button class="btn ghost" type="button" data-act="pwClose">Bekor qilish</button></div></form></div>`;
  m.hidden=false;const i=$("#pwIn");if(i)i.focus();
}
function closeModal(){const m=$("#modal");m.hidden=true;m.innerHTML="";st.after=null}
function tryPw(){
  const v=$("#pwIn").value;
  if(v!==ADMIN_PASSWORD){const e=$("#pwErr");e.hidden=false;$("#pwIn").select();return}
  st.admin=true;ssSet("mf_admin","1");S.pend=pendingList().length;closeModal();st.view="admin";window.scrollTo(0,0);render();
}

/* ---------- sample stadiums (marked as examples) ---------- */
const allOpen=(a,b)=>{const h={};for(let i=0;i<7;i++)h[i]={open:true,from:a,to:b};return h};
const DEMO=!SHOW_DEMO?[]:[
 {id:"demo-gozal",demo:true,status:"approved",name:"Gozal Arena",area:"G'ozal",address:"G'ozal ko'chasi, Toshkent",format:"7x7",len:50,wid:30,price:180000,stars:4,hasDress:true,hasShower:true,extras:["Yoritish","Avtoturargoh"],about:"Sun'iy o'tloqli ochiq maydon. Kechqurun yoritish yoqiladi.",hours:allOpen(8,24)},
 {id:"demo-gozalmini",demo:true,status:"approved",name:"Gozal Mini",area:"G'ozal",address:"G'ozal massivi, 3-kvartal",format:"5x5",len:40,wid:20,price:100000,stars:3,hasDress:true,hasShower:false,extras:["Yoritish"],about:"Kichik maydon, do'stlar bilan o'ynash uchun.",hours:allOpen(9,23)},
 {id:"demo-chil",demo:true,status:"approved",name:"Yashil Maydon",area:"Chilonzor",address:"Chilonzor tumani, Bunyodkor ko'chasi",format:"6x6",len:45,wid:25,price:140000,stars:3,hasDress:true,hasShower:false,extras:["Yoritish","Kafe"],about:"Metroga yaqin, qulay joylashgan.",hours:(()=>{const h=allOpen(9,23);h[6]={open:true,from:10,to:22};return h})()},
 {id:"demo-yunus",demo:true,status:"approved",name:"Yunusobod Stadioni",area:"Yunusobod",address:"Yunusobod tumani, Amir Temur shoh ko'chasi",format:"11x11",len:100,wid:60,price:450000,stars:5,hasDress:true,hasShower:true,extras:["Tribuna","Yoritish","Avtoturargoh","Kafe"],about:"Katta maydon, tribuna va ikkita kiyinish xonasi bor.",hours:allOpen(7,23)},
 {id:"demo-ulug",demo:true,status:"approved",name:"Ulug'bek Mini-Arena",area:"Mirzo Ulug'bek",address:"Mirzo Ulug'bek tumani",format:"6x6",len:45,wid:25,price:150000,stars:4,hasDress:true,hasShower:true,extras:["Yopiq zal","Yoritish"],about:"Yopiq zal, qishda ham o'ynash mumkin.",hours:allOpen(8,24)}
];
const DPLAN={"demo-gozal":[[0,[20,21]],[1,[18,19,20]],[2,[15,16,17]],[4,[19,20,21]]],"demo-gozalmini":[[1,[19,20]],[3,[17,18]]],"demo-chil":[[0,[18,19]],[2,[20]]],"demo-ulug":[[1,[16,17]],[2,[21,22]]],"demo-yunus":[[1,[10,11,12]],[3,[18,19]]]};
function demoBookings(sid){const out=[];(DPLAN[sid]||[]).forEach(p=>{const d=new Date();d.setDate(d.getDate()+p[0]);p[1].forEach(h=>out.push({sid,date:ymd(d),hour:h,demo:true}))});return out}
const realStadiums=()=>Object.keys(S.data.stadiums).map(k=>S.data.stadiums[k]);
const allStadiums=()=>realStadiums().filter(s=>s.status==="approved").concat(DEMO);
const getStadium=id=>S.data.stadiums[id]||DEMO.filter(d=>d.id===id)[0];
const media=(sid,key)=>safeSrc((S.data.media[sid+"__"+key]||{}).src);
const gallery=sid=>{const o=[];for(let i=0;i<4;i++){const m=media(sid,"g"+i);if(m)o.push(m)}return o};

const bookingsOf=sid=>{
  const out=[];Object.keys(S.data.bookings).forEach(k=>{const b=S.data.bookings[k];if(b.sid===sid)out.push(b)});
  return sid.indexOf("demo-")===0?out.concat(demoBookings(sid)):out;
};
function slotMap(sid,date){const m={};bookingsOf(sid).forEach(b=>{if(b.date===date)m[b.hour]=b});return m}
const bid=(sid,date,h)=>sid+"_"+date+"_"+pad(h);
function groupOrders(list){
  const g={};
  list.forEach(b=>{const k=b.orderId||(b.sid+b.date+b.hour);const o=g[k]||(g[k]={orderId:k,sid:b.sid,date:b.date,name:b.name,phone:b.phone,hours:[],total:0,fee:0,ids:[]});o.hours.push(b.hour);o.total+=bTotal(b);o.fee+=b.fee||0;o.ids.push(b.id)});
  return Object.keys(g).map(k=>{const o=g[k];o.hours.sort((a,b)=>a-b);o.start=o.hours[0];o.end=o.hours[o.hours.length-1]+1;return o})
    .sort((a,b)=>(a.date+pad(a.start)).localeCompare(b.date+pad(b.start)));
}
const ordersOfStadium=sid=>groupOrders(Object.keys(S.data.bookings).map(k=>S.data.bookings[k]).filter(b=>b.sid===sid));
const endsAt=o=>{const d=parseYmd(o.date);d.setHours(o.end,0,0,0);return d};

/* ---------- state ---------- */
const st={user:null,view:"search",auth:{step:"role",role:null},tab:"orders",q:"",fmt:"",sort:"rec",fDress:false,fShower:false,sid:null,week:null,day:null,sel:[],month:null,ord:"upcoming",form:null,editing:false,resubmit:false,admin:false,aTab:"apps",aSeg:"pending",aMonth:null,done:null};
try{st.user=JSON.parse(lsGet("mf_user")||"null")}catch(e){st.user=null}
const saveUser=()=>lsSet("mf_user",JSON.stringify(st.user));
const sidOf=()=>"s_"+last9(st.user&&st.user.phone);
const mondayOf=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-dow(x));return x};
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const monthKey=d=>d.getFullYear()+"-"+pad(d.getMonth()+1);
function enter(){
  const u=st.user;st.editing=false;st.resubmit=false;st.form=null;st.tab="orders";
  st.view=u&&u.role==="owner"?"owner":"search";
}
function setSession(u,after){
  st.user={id:u.id||last9(u.phone),role:u.role,name:u.name,phone:u.phone};saveUser();enter();
  const cust=u.role==="customer";
  if(after==="book"&&cust&&st.sid)st.view="detail";
  else if(after==="mine"&&cust)st.view="mine";
  if(!(after==="book"&&cust))window.scrollTo(0,0);
  render();
  if(after==="book"&&cust&&st.sid)book();
}

/* ---------- shell ---------- */
function header(){
  const u=st.user;let r="";
  if(!u)r=`<button class="btn sm ghost" data-act="loginOpen">Kirish</button><button class="btn sm hide-sm" data-act="ownerStart">Maydon qo'shish</button>`;
  else{
    if(u.role==="customer")r+=`<button class="btn sm ghost" data-act="mine">Buyurtmalarim</button>`;
    r+=`<div class="chip-user ${u.role==="owner"?"own":""}"><span class="av">${esc((u.name||"?").trim().charAt(0).toUpperCase())}</span><span class="un"><b>${esc(u.name)}</b><small>${u.role==="owner"?"Maydon egasi":"Mijoz"}</small></span><button class="btn ghost sm" data-act="logout">Chiqish</button></div>`;
  }
  const pc=st.admin?pendingList().length:0;
  return `<header class="top"><div class="in bar"><div class="brand"><button class="logo-btn" data-act="adminLogin" aria-label="Admin">${LOGO}${pc?`<span class="badge">${pc}</span>`:""}</button><button class="brandtext" data-act="home">Maydonim</button></div><div class="right">${r}</div></div></header>`;
}
function footer(){
  return `<p class="foot">${S.mode==="shared"?"Buyurtmalar barcha foydalanuvchilar uchun umumiy.":"Hozir ma'lumotlar faqat shu brauzerda saqlanadi. Boshqa qurilmalar buyurtmalarni ko'rmaydi."}${SHOW_DEMO?" Namuna deb belgilangan maydonlar ko'rsatish uchun.":""}</p>`;
}
function render(){
  let v=st.view;
  if(v==="admin"&&!st.admin)v=st.view="search";
  if(!st.user&&(v==="owner"||v==="reg"||v==="mine"||v==="done"))v=st.view="search";
  if(st.user&&st.user.role==="owner"&&(v==="owner")&&S.ready.stadiums&&!getStadium(sidOf())){v=st.view="reg";st.editing=false;st.resubmit=false;st.form={media:{},video:"",stars:3}}
  let h="";
  if(v==="reg")h=regView();
  else if(v==="owner")h=ownerView();
  else if(v==="search")h=searchView();
  else if(v==="detail")h=detailView();
  else if(v==="mine")h=mineView();
  else if(v==="done")h=doneView();
  else if(v==="admin")h=adminView();
  $("#hdr").innerHTML=header();
  $("#root").innerHTML=h+footer();
  if(v==="search")renderResults();
  if(v==="owner"&&st.tab==="money")calcMoney();
  if(v==="reg")renderThumbs();
}
function softRender(){
  const hd=$("#hdr");if(hd)hd.innerHTML=header();
  const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
  const v=st.view;
  if(v==="search")renderResults();
  else if(v==="reg"||v==="done")return;
  else if(v==="owner"){const s=getStadium(sidOf());if(s&&s.status==="approved"){if(st.tab==="settings")return;if(st.tab==="money"){calcMoney();return}}render()}
  else render();
}

/* ---------- auth (modal) ---------- */
function openAuth(mode,after){
  st.auth={step:"form",role:mode};st.after=after||null;
  const T={customer:["Band qilish uchun akkaunt oching","Ism va telefon raqam yetarli. Akkauntingiz bo'lsa, shu ma'lumot bilan kirasiz.","Davom etish"],
    login:["Kirish","Ro'yxatdan o'tganda kiritgan ism va raqamingizni yozing.","Kirish"],
    owner:["Maydon egasi akkaunti","Ism va raqamdan keyin maydon ma'lumotlarini to'ldirasiz. Admin tasdiqlagach maydon saytda chiqadi.","Davom etish"]}[mode];
  const btn=after==="book"?"Davom etish va band qilish":T[2];
  const m=$("#modal");
  m.innerHTML=`<div class="modal-bg" data-act="pwClose"><form class="panel modal-card" id="authForm" novalidate role="dialog" aria-modal="true" aria-labelledby="auT"><h2 id="auT">${T[0]}</h2><p class="sub">${T[1]}</p>
  <div class="stack"><div class="field"><label for="aName">Ismingiz</label><input type="text" id="aName" autocomplete="name" placeholder="Ismingiz"></div>
  <div class="field"><label for="aPhone">Telefon raqamingiz</label><input type="tel" inputmode="tel" id="aPhone" data-phone autocomplete="tel" placeholder="+998 90 123 45 67"></div>
  <button class="btn accent lg" type="submit">${btn}</button><button class="btn ghost" type="button" data-act="pwClose">Bekor qilish</button></div></form></div>`;
  m.hidden=false;const n=$("#aName");if(n)n.focus();
}
async function doAuth(){
  const n=$("#aName").value.trim(),p=$("#aPhone").value.trim(),l9=last9(p),mode=st.auth.role,after=st.after;
  if(!n||l9.length<9){toast("Ism va to'liq telefon raqamini kiriting.");return}
  const ex=S.data.users[l9];
  if(mode==="login"){
    if(!ex){toast("Bu raqam bilan akkaunt topilmadi. Maydonni band qilganingizda akkaunt avtomatik ochiladi.");return}
    closeModal();toast("Xush kelibsiz, "+ex.name+"!");setSession(ex,after);return;
  }
  if(ex){
    if(ex.role!==(mode==="owner"?"owner":"customer")){toast(ex.role==="owner"?"Bu raqam maydon egasi akkauntiga tegishli. Band qilish uchun boshqa raqam kiriting.":"Bu raqam mijoz akkauntiga tegishli. Maydon egasi uchun boshqa raqam kiriting.");return}
    closeModal();toast("Xush kelibsiz, "+ex.name+"!");setSession(ex,after);return;
  }
  const u={id:l9,role:mode==="owner"?"owner":"customer",name:n,phone:p,createdAt:Date.now()};
  if(!(await put("users",l9,u)))return;
  closeModal();toast("Akkaunt ochildi.");setSession(u,after);
}

/* ---------- owner: application form ---------- */
const hourOpts=sel=>{let o="";for(let i=0;i<=24;i++)o+=`<option value="${i}"${i===sel?" selected":""}>${hh(i)}</option>`;return o};
function pricePrev(v){v=+v||0;return v>0?`Mijozga <b>${money(v+FEE)}</b> bo'lib ko'rinadi: ${money(v)} sizniki, ${money(FEE)} sayt xizmati.`:"Narxni yozsangiz, mijoz ko'radigan summa shu yerda chiqadi."}
function regView(){
  const e=(st.editing||st.resubmit)?(getStadium(sidOf())||{}):{};
  const hrs=e.hours||allOpen(8,23);let h="";
  for(let i=0;i<7;i++){const c=hrs[i]||{open:true,from:8,to:23};
    h+=`<div class="hrow"><span>${DAYS[i]}</span><label class="check"><input type="checkbox" id="ho${i}"${c.open?" checked":""}> Ochiq</label><select id="hf${i}" aria-label="${DAYS[i]} boshlanishi">${hourOpts(c.from)}</select><select id="ht${i}" aria-label="${DAYS[i]} tugashi">${hourOpts(c.to)}</select></div>`}
  const ex=EXTRAS.map(x=>`<label class="check"><input type="checkbox" name="extra" value="${esc(x)}"${(e.extras||[]).indexOf(x)>-1?" checked":""}> ${esc(x)}</label>`).join("");
  const fm=FORMATS.map(x=>`<option${x===(e.format||"7x7")?" selected":""}>${x}</option>`).join("");
  const starsN=st.form&&st.form.stars!=null?st.form.stars:(e.stars||3);
  let sp="";for(let s=1;s<=5;s++)sp+=`<button type="button" data-act="setStars" data-n="${s}" class="${s<=starsN?"on":""}" aria-label="${s} yulduz">★</button>`;
  const title=st.editing?"Maydon ma'lumotlari":st.resubmit?"Arizani qayta yuborish":"Maydonni ro'yxatdan o'tkazing";
  const sub=st.editing?"O'zgarishlar darhol mijozlarga ko'rinadi.":"Ma'lumotlarni to'ldirib yuboring. Admin ko'rib chiqib, tasdiqlagach maydon saytda chiqadi.";
  return `<form id="regForm" class="panel" novalidate><h2>${title}</h2><p class="sub">${sub}</p>
  ${st.editing?"":`<div class="applicant"><span class="av" style="background:var(--pitch-soft);color:var(--pitch)">${esc(st.user.name.charAt(0).toUpperCase())}</span><span><b>${esc(st.user.name)}</b> <span class="meta">${esc(st.user.phone)}</span></span></div>`}
  <div class="sect"><h3>Maydon</h3><div class="grid2"><div class="field"><label for="fName">Maydon nomi</label><input type="text" id="fName" value="${esc(e.name||"")}"></div>
   <div class="field"><label for="fPrice">1 soatlik narxi (so'm)</label><input type="number" inputmode="numeric" id="fPrice" min="0" step="1000" value="${esc(e.price||"")}" placeholder="150000"><p class="pricebox" id="pricePrev">${pricePrev(e.price)}</p></div>
   <div class="field"><label for="fFormat">Format</label><select id="fFormat">${fm}</select></div>
   <div class="field"><label>Maydon darajasi</label><div class="starpick" id="starpick">${sp}</div></div>
   <div class="field"><label for="fLen">Uzunligi (m)</label><input type="number" id="fLen" min="1" value="${esc(e.len||"")}"></div>
   <div class="field"><label for="fWid">Kengligi (m)</label><input type="number" id="fWid" min="1" value="${esc(e.wid||"")}"></div></div></div>
  <div class="sect"><h3>Joylashuv</h3><div class="grid2"><div class="field"><label for="fArea">Hudud yoki mo'ljal</label><input type="text" id="fArea" placeholder="Masalan: G'ozal" value="${esc(e.area||"")}"><p class="hint">Mijozlar shu so'z bilan qidiradi.</p></div>
   <div class="field"><label for="fAddress">Manzil</label><input type="text" id="fAddress" value="${esc(e.address||"")}"></div>
   <div class="field" style="grid-column:1/-1"><label for="fMap">Xarita joylashuvi</label><input type="text" id="fMap" placeholder="41.3111, 69.2797 yoki Google Maps havolasi" value="${esc(e.mapRaw||"")}"><p class="hint">Google Maps'da maydonni oching, joyni bosib turing va koordinatani nusxalang. Mijozga "Xaritada ochish" tugmasi chiqadi.</p></div></div></div>
  <div class="sect"><h3>Rasm va video</h3><div class="field"><label for="fGallery">Maydon rasmlari (4 tagacha)</label><input type="file" id="fGallery" accept="image/*" multiple><div class="thumbs" id="galThumbs"></div></div>
   <div class="field" style="margin-top:14px"><label for="fVideoUrl">Video havolasi (ixtiyoriy)</label><input type="url" id="fVideoUrl" placeholder="https://..." value="${esc(e.video&&e.video.indexOf("/_blob/")!==0?e.video:"")}"></div></div>
  <div class="sect"><h3>Qulayliklar</h3><div class="grid2"><div class="field"><label class="check"><input type="checkbox" id="fDress"${e.hasDress?" checked":""}> Kiyinish xonasi (razdevalka) bor</label><input type="file" id="fDressImg" accept="image/*" style="margin-top:8px"><div class="thumbs" id="dressThumb"></div></div>
   <div class="field"><label class="check"><input type="checkbox" id="fShower"${e.hasShower?" checked":""}> Dush xonasi bor</label><input type="file" id="fShowerImg" accept="image/*" style="margin-top:8px"><div class="thumbs" id="showerThumb"></div></div></div>
   <div class="chips" style="gap:14px;margin-top:14px">${ex}</div>
   <div class="field" style="margin-top:14px"><label for="fAbout">Maydon haqida</label><textarea id="fAbout" placeholder="Qoplama turi, yoritish, to'lov usuli, qoidalar...">${esc(e.about||"")}</textarea></div></div>
  <div class="sect"><h3>Ish vaqti</h3><p class="hint" style="margin:-4px 0 10px">Mijoz faqat shu soatlarda band qila oladi.</p>${h}</div>
  <div class="btnrow" style="justify-content:flex-start"><button class="btn" type="submit">${st.editing?"Saqlash":"Arizani yuborish"}</button>${st.resubmit?'<button type="button" class="btn ghost" data-act="cancelResubmit">Bekor qilish</button>':""}</div></form>`;
}
function renderThumbs(){
  const f=st.form;if(!f)return;
  const th=(src,act,i)=>`<div class="thumb"><img src="${safeSrc(src)}" alt=""><button type="button" data-act="${act}" data-i="${i==null?"":i}" aria-label="Rasmni o'chirish">×</button></div>`;
  let g="";for(let i=0;i<4;i++)if(f.media["g"+i])g+=th(f.media["g"+i],"delImg",i);
  const a=$("#galThumbs");if(a)a.innerHTML=g;
  const d=$("#dressThumb");if(d)d.innerHTML=f.media.dress?th(f.media.dress,"delImgK","dress"):"";
  const s=$("#showerThumb");if(s)s.innerHTML=f.media.shower?th(f.media.shower,"delImgK","shower"):"";
}
function initForm(){
  const sid=(st.editing||st.resubmit)&&st.user?sidOf():null,m={};
  if(sid)["g0","g1","g2","g3","dress","shower"].forEach(k=>{const v=media(sid,k);if(v)m[k]=v});
  const e=sid?getStadium(sid):null;
  st.form={media:m,video:e&&e.video||"",stars:e?e.stars:3};
}
function parseMap(v){
  v=(v||"").trim();const m=v.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,; ]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if(m)return {lat:+m[1],lng:+m[2],mapUrl:""};
  if(/^https:\/\//i.test(v))return {lat:null,lng:null,mapUrl:v};
  return {lat:null,lng:null,mapUrl:""};
}
async function saveStadium(){
  const g=id=>$("#"+id).value.trim();
  const name=g("fName"),area=g("fArea"),price=+g("fPrice");
  if(!name||!area||!(price>0)){toast("Maydon nomi, hudud va narxni to'ldiring.");return}
  const hours={};
  for(let i=0;i<7;i++){const c={open:$("#ho"+i).checked,from:+$("#hf"+i).value,to:+$("#ht"+i).value};if(c.open&&c.to<=c.from){toast(DAYS[i]+": tugash vaqti boshlanishdan keyin bo'lsin.");return}hours[i]=c}
  const id=sidOf(),old=S.data.stadiums[id]||null;
  const mp=parseMap(g("fMap")),video=safeUrl(g("fVideoUrl"))||(st.form.video&&st.form.video.indexOf("/_blob/")!==0?st.form.video:"");
  const extras=Array.prototype.map.call(document.querySelectorAll("input[name=extra]:checked"),x=>x.value);
  const keepStatus=st.editing&&old&&old.status==="approved";
  const s={id,ownerName:st.user.name,phone:st.user.phone,name,area,address:g("fAddress"),mapRaw:g("fMap"),lat:mp.lat,lng:mp.lng,mapUrl:mp.mapUrl,
    format:$("#fFormat").value,len:+g("fLen")||0,wid:+g("fWid")||0,price,stars:st.form.stars||3,
    hasDress:$("#fDress").checked,hasShower:$("#fShower").checked,extras,about:g("fAbout"),hours,video,
    status:keepStatus?"approved":"pending",submittedAt:keepStatus?(old.submittedAt||Date.now()):Date.now(),
    expenses:(old&&old.expenses)||{},createdAt:(old&&old.createdAt)||Date.now()};
  if(!(await put("stadiums",id,s)))return;
  const keys=["g0","g1","g2","g3","dress","shower"];
  for(const key of keys){
    const src=st.form.media[key],had=!!S.data.media[id+"__"+key];
    if(src&&safeSrc(src)&&(!had||S.data.media[id+"__"+key].src!==src))await put("media",id+"__"+key,{src});
    else if(!src&&had)await del("media",id+"__"+key);
  }
  st.view="owner";st.tab="orders";st.editing=false;st.resubmit=false;st.form=null;
  toast(keepStatus?"Saqlandi.":"Ariza yuborildi. Admin ko'rib chiqadi.");window.scrollTo(0,0);render();
}
function compress(file){
  return new Promise((res,rej)=>{
    const url=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(url);const k=Math.min(1,800/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k);
      const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);
      let q=.75,o=c.toDataURL("image/jpeg",q);while(o.length>90000&&q>.35){q-=.1;o=c.toDataURL("image/jpeg",q)}res(o)};
    im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error("img"))};im.src=url;
  });
}

/* ---------- owner dashboard ---------- */
function hoursText(hs){
  const t=[];for(let i=0;i<7;i++){const c=(hs||{})[i];t.push(c&&c.open?hh(c.from).slice(0,2)+"–"+hh(c.to).slice(0,2):"yopiq")}
  const out=[];let i=0;while(i<7){let j=i;while(j+1<7&&t[j+1]===t[i])j++;out.push((i===j?DS[i]:DS[i]+"–"+DS[j])+" "+t[i]);i=j+1}
  return out.join(", ");
}
function ownerView(){
  if(!S.ready.stadiums)return `<div class="empty">Yuklanmoqda...</div>`;
  const s=getStadium(sidOf());
  if(!s)return `<div class="empty">Yuklanmoqda...</div>`;
  if(s.status==="pending")return pendingView(s);
  if(s.status==="rejected")return rejectedView(s);
  const tabs=[["orders","Buyurtmalar"],["money","Hisob-kitob"],["settings","Maydon ma'lumotlari"]];
  const t=`<div class="tabs" role="tablist">${tabs.map(x=>`<button class="tab" role="tab" aria-selected="${st.tab===x[0]}" data-act="tab" data-t="${x[0]}">${x[1]}</button>`).join("")}</div>`;
  const head=`<section class="band"><div class="bandrow"><div><h2>${esc(s.name)}</h2><p class="meta">${stars(s.stars)} · ${esc(s.area)}</p></div><div class="pricepair"><span>Sizning narx<b>${money(s.price)}</b></span><span>Mijozga ko'rinadi<b>${money(cp(s))}</b></span></div></div></section>`;
  let body="";
  if(st.tab==="orders")body=ordersTab(s);else if(st.tab==="money")body=moneyTab(s);
  else{if(!st.form)initForm();st.editing=true;body=regView()}
  return head+t+body;
}
function summaryLines(s){
  return `<div class="kv"><div><dt>Maydon</dt><dd>${esc(s.name)}, ${esc(s.area)}</dd></div><div><dt>Format</dt><dd>${esc(s.format)}</dd></div><div><dt>Sizning narx</dt><dd>${money(s.price)} / soat</dd></div><div><dt>Mijozga ko'rinadi</dt><dd>${money(cp(s))} / soat</dd></div></div>`;
}
function pendingView(s){
  return `<div class="panel" style="max-width:640px;margin-inline:auto"><h2>Arizangiz yuborildi</h2><p class="sub">Admin ko'rib chiqadi. Natija shu sahifada chiqadi, keyinroq ism va raqam bilan kirib ham ko'rishingiz mumkin.</p>
  <ol class="steps"><li class="ok"><i>${IC.check}</i><div><b>Ariza yuborildi</b><span>${s.submittedAt?esc(longDate(ymd(new Date(s.submittedAt)))):""}</span></div></li>
  <li class="now"><i>${IC.clock}</i><div><b>Admin ko'rib chiqmoqda</b><span>Odatda bir necha soat ichida.</span></div></li>
  <li><i>3</i><div><b>Maydon saytda chiqadi</b><span>Tasdiqlangach mijozlar band qila boshlaydi.</span></div></li></ol>${summaryLines(s)}</div>`;
}
function rejectedView(s){
  return `<div class="panel" style="max-width:640px;margin-inline:auto"><div class="status bad"><h3>Ariza rad etildi</h3><p>Maydon saytga qo'shilmadi. Ma'lumotlarni tuzatib, arizani qayta yuborishingiz mumkin.</p></div>${summaryLines(s)}<button class="btn" data-act="resubmit">Arizani tahrirlash va qayta yuborish</button></div>`;
}
function ordersTab(s){
  const all=ordersOfStadium(s.id),now=new Date(),mk=monthKey(now),td=ymd(now);
  const up=all.filter(o=>endsAt(o)>now),past=all.filter(o=>endsAt(o)<=now);
  const mine=all.filter(o=>o.date.indexOf(mk)===0),monthSum=mine.reduce((a,o)=>a+o.total,0),monthFee=mine.reduce((a,o)=>a+o.fee,0);
  const list=st.ord==="upcoming"?up:st.ord==="past"?past.slice().reverse():all;
  const stats=`<div class="stats"><div class="stat s1"><small>Bugun</small><strong>${all.filter(o=>o.date===td).length} ta</strong></div><div class="stat s2"><small>Kelgusi buyurtma</small><strong>${up.length} ta</strong></div><div class="stat s3"><small>Shu oy kirimi</small><strong>${money(monthSum)}</strong><em>shundan sayt xizmati ${money(monthFee)}</em></div></div>`;
  const seg=`<div class="seg" role="group" aria-label="Filtr" style="margin-bottom:14px">${[["upcoming","Kelgusi"],["past","O'tgan"],["all","Hammasi"]].map(x=>`<button data-act="ord" data-v="${x[0]}" aria-pressed="${st.ord===x[0]}">${x[1]}</button>`).join("")}</div>`;
  let body="";
  if(!list.length)body=`<div class="empty">${all.length?"Bu bo'limda buyurtma yo'q.":"Hozircha buyurtma yo'q. Mijoz maydoningizni band qilsa, kim, qaysi kuni va necha soatga ekani shu yerda chiqadi."}</div>`;
  else{const by={},ord=[];list.forEach(o=>{if(!by[o.date]){by[o.date]=[];ord.push(o.date)}by[o.date].push(o)});
    body=ord.map(d=>`<div class="daygroup"><h3>${esc(longDate(d))}</h3>${by[d].map(o=>`<div class="order"><div class="time">${hh(o.start)}–${hh(o.end)}</div><div class="who"><b>${esc(o.name)}</b><small>${esc(o.phone)} · ${o.hours.length} soat</small></div><div class="sum">${money(o.total)}</div><button class="btn danger sm" data-act="cancelOrder" data-id="${esc(o.orderId)}">Bekor qilish</button></div>`).join("")}</div>`).join("")}
  return stats+seg+body;
}
function moneyTab(s){
  const d=st.month||(st.month=new Date(today().getFullYear(),today().getMonth(),1));
  const mk=monthKey(d),e=(s.expenses||{})[mk]||{};
  const inp=(id,label,val,hint)=>`<div class="field"><label for="${id}">${label}</label><input type="number" inputmode="numeric" id="${id}" min="0" step="1000" value="${val||""}" placeholder="0">${hint?`<p class="hint">${hint}</p>`:""}</div>`;
  return `<div class="monthnav"><button class="btn ghost sm" data-act="monthNav" data-d="-1" aria-label="Oldingi oy">←</button><strong>${MONTHS[d.getMonth()]} ${d.getFullYear()}</strong><button class="btn ghost sm" data-act="monthNav" data-d="1" aria-label="Keyingi oy">→</button></div>
  <div id="calcOut"></div>
  <div class="panel" style="margin-top:16px"><h3 style="margin-bottom:12px">Xarajatlar (shu oy)</h3><div class="grid2">
   ${inp("xWaterHour","Suv: 1 soat o'yinga sarf (so'm)",e.waterHour,"O'yin soatlariga ko'paytirilib hisoblanadi.")}
   ${inp("xWaterActual","Suv: haqiqiy to'langan summa",e.waterActual,"Sverka uchun. Kiritilsa, hisobda shu summa olinadi.")}
   ${inp("xPower","Elektr (svet)",e.power)}${inp("xRent","Yer / ijara",e.rent)}${inp("xSalary","Ish haqi",e.salary)}${inp("xOther","Boshqa xarajat",e.other)}
  </div><p class="hint" style="margin-top:10px">Kiritilgan summalar avtomatik saqlanadi va faqat sizga ko'rinadi. Sayt xizmati o'zi hisoblanadi.</p></div>`;
}
const readExp=()=>{const g=id=>{const el=$("#"+id);return el?(+el.value||0):0};return {waterHour:g("xWaterHour"),waterActual:g("xWaterActual"),power:g("xPower"),rent:g("xRent"),salary:g("xSalary"),other:g("xOther")}};
function calcMoney(){
  const s=getStadium(sidOf());if(!s||!$("#calcOut"))return;
  const mk=monthKey(st.month),x=readExp();
  const os=ordersOfStadium(s.id).filter(o=>o.date.indexOf(mk)===0);
  const hours=os.reduce((a,o)=>a+o.hours.length,0),income=os.reduce((a,o)=>a+o.total,0),fee=os.reduce((a,o)=>a+o.fee,0);
  const wCalc=hours*x.waterHour,water=x.waterActual>0?x.waterActual:wCalc;
  const own=water+x.power+x.rent+x.salary+x.other,totalExp=own+fee,profit=income-totalExp;
  let diff="";
  if(x.waterActual>0&&x.waterHour>0){const df=x.waterActual-wCalc;diff=`<p class="note" style="margin-top:12px">Suv sverkasi: hisob bo'yicha ${money(wCalc)}, haqiqatda ${money(x.waterActual)}. Farq: <b>${df>0?"+":""}${money(df)}</b>${df>0?" (ortiqcha sarf).":df<0?" (tejaldi).":"."}</p>`}
  const line=(l,v,c)=>`<div class="rl ${c||""}"><span>${l}</span><b>${c&&c.indexOf("minus")>-1?"−":""}${money(v)}</b></div>`;
  $("#calcOut").innerHTML=`<div class="stats"><div class="stat s1"><small>Kirim (${os.length} buyurtma, ${hours} soat)</small><strong>${money(income)}</strong></div><div class="stat s2"><small>Jami xarajat</small><strong>${money(totalExp)}</strong></div><div class="stat ${profit>=0?"s3":"neg"}"><small>Sof foyda${income>0?" · "+Math.round(profit/income*100)+"%":""}</small><strong class="${profit>=0?"pos":"neg-t"}">${money(profit)}</strong></div></div>
  <div class="panel"><h3 style="margin-bottom:8px">Oylik hisob</h3><div class="receipt">
   ${line("Mijozlar to'lagan summa",income,"big")}
   ${line("Suv",water,"minus")}${line("Elektr",x.power,"minus")}${line("Yer / ijara",x.rent,"minus")}${line("Ish haqi",x.salary,"minus")}${line("Boshqa xarajat",x.other,"minus")}
   ${line(`Sayt xizmati (${hours} soat × ${numFmt(FEE)})`,fee,"minus fee")}
   <div class="rl total"><span>Sof foyda</span><b class="${profit>=0?"pos":"neg-t"}">${money(profit)}</b></div></div>
   <p class="hint" style="margin-top:6px">Sayt xizmatini oyiga bir marta naxt yoki kartaga o'zingiz to'laysiz. U xarajatga avtomatik qo'shilgan.</p>${diff}</div>`;
}
let saveT;
function saveExp(){
  const s=S.data.stadiums[sidOf()];if(!s)return;
  clearTimeout(saveT);saveT=setTimeout(async()=>{
    const cur=S.data.stadiums[sidOf()]||s,ex=Object.assign({},cur.expenses||{});ex[monthKey(st.month)]=readExp();
    await put("stadiums",cur.id,Object.assign({},cur,{expenses:ex}));
  },500);
}

/* ---------- customer ---------- */
function searchView(){
  return `<section class="band"><svg class="lines" viewBox="0 0 300 200" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><rect x="4" y="4" width="292" height="192"/><path d="M150 4v192"/><circle cx="150" cy="100" r="30"/><rect x="4" y="50" width="50" height="100"/><rect x="246" y="50" width="50" height="100"/></svg>
  <div><h1>Futbol maydonini soatbay band qiling</h1><p style="margin-top:8px">Maydonni tanlang, bo'sh soatni belgilang va buyurtma bering.</p></div>
  <form class="searchbar" id="searchForm"><input type="text" id="qIn" placeholder="Hudud, masalan: G'ozal" value="${esc(st.q)}" aria-label="Joylashuv"><button class="btn accent" type="submit">Qidirish</button></form>
  <div class="fmtrow" role="group" aria-label="Format">${[""].concat(FORMATS).map(f=>`<button class="pill" data-act="fmt" data-f="${f}" aria-pressed="${st.fmt===f}">${f||"Hammasi"}</button>`).join("")}</div>
  ${st.user?"":`<p class="bandnote">Maydon egasimisiz? <button class="link" data-act="ownerStart">Maydoningizni saytga qo'shing</button></p>`}</section>
  <div class="filters"><label class="check"><input type="checkbox" id="fD"${st.fDress?" checked":""}> Razdevalka bor</label><label class="check"><input type="checkbox" id="fS"${st.fShower?" checked":""}> Dush bor</label>
  <span class="sortgrp"><label for="sortSel">Saralash</label><select id="sortSel"><option value="rec"${st.sort==="rec"?" selected":""}>Tavsiya</option><option value="price"${st.sort==="price"?" selected":""}>Arzonroq</option><option value="stars"${st.sort==="stars"?" selected":""}>Yulduz</option><option value="size"${st.sort==="size"?" selected":""}>Kattaroq</option></select></span></div><div id="results"></div>`;
}
const pitchPh=()=>`<svg class="cover" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5" aria-hidden="true"><rect x="8" y="8" width="144" height="74"/><path d="M80 8v74"/><circle cx="80" cy="45" r="12"/><rect x="8" y="27" width="20" height="36"/><rect x="132" y="27" width="20" height="36"/></svg>`;
function renderResults(){
  const el=$("#results");if(!el)return;
  const toks=norm(st.q).split(" ").filter(Boolean);
  const list=allStadiums().filter(s=>{
    const hay=norm([s.name,s.area,s.address].join(" "));
    if(toks.some(t=>hay.indexOf(t)<0))return false;
    if(st.fmt&&s.format!==st.fmt)return false;
    if(st.fDress&&!s.hasDress)return false;if(st.fShower&&!s.hasShower)return false;return true;
  });
  list.sort((a,b)=>{
    if(st.sort==="price")return a.price-b.price;if(st.sort==="stars")return b.stars-a.stars||a.price-b.price;
    if(st.sort==="size")return (b.len*b.wid)-(a.len*a.wid);return b.stars-a.stars||a.price-b.price;
  });
  if(!list.length){el.innerHTML=`<div class="empty">${allStadiums().length?`Shu shartlar bo'yicha maydon topilmadi. Boshqa hudud yoki formatni tanlang.`:`Hozircha maydonlar yo'q.`}</div>`;return}
  el.innerHTML=`<p class="meta" style="margin-bottom:10px">${list.length} ta maydon topildi</p><div class="cards">${list.map(s=>{
    const cv=media(s.id,"g0"),chips=[];
    if(s.hasDress)chips.push("Razdevalka");if(s.hasShower)chips.push("Dush");(s.extras||[]).slice(0,2).forEach(x=>chips.push(x));
    return `<article class="card"><div class="cover-wrap">${cv?`<img class="cover" src="${cv}" alt="">`:pitchPh()}<span class="fbadge">${esc(s.format)}</span><span class="pbadge">${numFmt(cp(s))} <small>so'm / soat</small></span></div><div class="body"><div><h3>${esc(s.name)}</h3><p class="meta">${esc(s.area)}${s.len&&s.wid?" · "+s.len+"×"+s.wid+" m":""}</p></div>
     <div>${stars(s.stars)}</div><div class="chips">${s.demo?'<span class="chip demo">Namuna</span>':""}${chips.map(c=>`<span class="chip">${esc(c)}</span>`).join("")}</div>
     <div class="row"><button class="btn sm" data-act="open" data-id="${esc(s.id)}">Band qilish</button></div></div></article>`}).join("")}</div>`;
}
function openStadium(id){st.sid=id;st.view="detail";st.sel=[];st.week=mondayOf(today());st.day=ymd(today());window.scrollTo(0,0);render()}
function mapLink(s){
  if(s.lat!=null&&s.lng!=null)return "https://www.google.com/maps/search/?api=1&query="+s.lat+","+s.lng;
  if(safeUrl(s.mapUrl))return s.mapUrl;
  return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent((s.address||s.area||s.name)+" Toshkent");
}
function detailView(){
  const s=getStadium(st.sid);if(!s)return `<button class="back" data-act="back">← Orqaga</button><div class="empty">Maydon topilmadi.</div>`;
  const imgs=gallery(s.id);let gal="";
  if(imgs.length)gal=`<div class="gal" id="gal">${imgs.map(i=>`<img src="${i}" alt="${esc(s.name)}">`).join("")}</div>${imgs.length>1?'<div class="galnav"><button class="btn ghost sm" data-act="gal" data-d="-1" aria-label="Oldingi rasm">←</button><button class="btn ghost sm" data-act="gal" data-d="1" aria-label="Keyingi rasm">→</button></div>':""}`;
  else gal=`<div class="gal">${pitchPh().replace('class="cover"','class="ph"')}</div>`;
  const vid=safeUrl(s.video)?`<p style="margin-top:12px"><a class="btn ghost sm" href="${esc(s.video)}" target="_blank" rel="noopener">Maydon videosini ko'rish</a></p>`:"";
  const dress=media(s.id,"dress"),show=media(s.id,"shower");let rooms="";
  if(s.hasDress||s.hasShower)rooms=`<div class="rooms">${s.hasDress?`<figure>${dress?`<img src="${dress}" alt="Kiyinish xonasi">`:""}<figcaption>Kiyinish xonasi bor</figcaption></figure>`:""}${s.hasShower?`<figure>${show?`<img src="${show}" alt="Dush xonasi">`:""}<figcaption>Dush xonasi bor</figcaption></figure>`:""}</div>`;
  const wk=st.week;let days="";
  for(let i=0;i<7;i++){const d=new Date(wk);d.setDate(wk.getDate()+i);const key=ymd(d),pastD=d<today(),c=(s.hours||{})[i],closed=!c||!c.open;
    days+=`<button class="day" data-act="day" data-d="${key}" aria-pressed="${st.day===key}"${pastD?" disabled":""}><small>${DS[i]}</small><b>${d.getDate()}</b><small>${closed?"yopiq":MONTHS[d.getMonth()].slice(0,3)}</small></button>`}
  const canPrev=wk>mondayOf(today()),wkEnd=new Date(wk);wkEnd.setDate(wk.getDate()+6);
  return `<button class="back" data-act="back">← Maydonlarga qaytish</button>
  <section class="band"><div class="bandrow"><div><h2>${esc(s.name)}</h2><p class="meta">${stars(s.stars)} · ${esc(s.area)}${s.demo?' · <span class="chip demo">Namuna</span>':""}</p></div><span class="pricetag">${numFmt(cp(s))}<small> so'm / soat</small></span></div></section>
  <div class="cols"><div>${gal}${vid}
   <div class="facts"><div class="fact b"><small>Format</small><b>${esc(s.format)}</b></div><div class="fact"><small>O'lcham</small><b>${s.len&&s.wid?s.len+"×"+s.wid+" m":"–"}</b></div><div class="fact a"><small>Daraja</small><b>${s.stars} yulduz</b></div></div>
   ${s.extras&&s.extras.length?`<div class="chips">${s.extras.map(x=>`<span class="chip green">${esc(x)}</span>`).join("")}</div>`:""}${rooms}
   ${s.about?`<p style="margin-block:12px">${esc(s.about)}</p>`:""}
   <div class="mapcard">${IC.pin}<div><b>${esc(s.address||s.area)}</b>${s.lat!=null?`<p class="meta">${s.lat}, ${s.lng}</p>`:""}</div><a class="btn sm" href="${esc(mapLink(s))}" target="_blank" rel="noopener">Xaritada ochish</a></div></div>
  <div class="panel sticky"><h3 style="margin-bottom:12px">Vaqtni tanlang</h3><div class="weeknav"><button class="btn ghost sm" data-act="week" data-d="-1"${canPrev?"":" disabled"}>← Oldingi</button><span class="meta">${wk.getDate()} ${MONTHS[wk.getMonth()]} – ${wkEnd.getDate()} ${MONTHS[wkEnd.getMonth()]}</span><button class="btn ghost sm" data-act="week" data-d="1">Keyingi →</button></div><div class="days">${days}</div>${slotsHtml(s)}</div></div>`;
}
function slotsHtml(s){
  const d=parseYmd(st.day),c=(s.hours||{})[dow(d)];
  if(!c||!c.open)return `<div class="empty" style="margin-top:14px">${DAYS[dow(d)]} kuni maydon yopiq.</div>`;
  const busy=slotMap(s.id,st.day),now=new Date(),isToday=st.day===ymd(now);let g="";
  for(let h=c.from;h<c.to;h++){
    const b=!!busy[h],pst=(isToday&&h<=now.getHours())||d<today(),sel=st.sel.indexOf(h)>-1;
    g+=`<button class="slot${b?" busy":pst?" past":sel?" sel":""}" data-act="slot" data-h="${h}"${b||pst?" disabled":""} aria-pressed="${sel}">${hh(h)}–${hh(h+1)}<small>${b?"Band":pst?"O'tgan":sel?"Tanlandi":"Bo'sh"}</small></button>`}
  const sel=st.sel.slice().sort((a,b)=>a-b),n=sel.length;
  const sum=n?`${hh(sel[0])}–${hh(sel[n-1]+1)} · ${n} soat`:"Vaqt tanlanmagan";
  const detail=n?`<div class="meta">${n} × ${numFmt(s.price)} + ${n} × ${numFmt(FEE)} sayt xizmati</div>`:"";
  return `<p class="hint" style="margin-top:12px">${esc(longDate(st.day))}: ish vaqti ${hh(c.from)}–${hh(c.to)}. Ketma-ket soatlarni tanlashingiz mumkin.</p><div class="slots">${g}</div><div class="legend"><span><i></i>Bo'sh</span><span><i class="b"></i>Band</span><span><i class="s"></i>Tanlangan</span></div>
  <div class="summary"><div><div class="meta">${sum}</div><b>${money(n*cp(s))}</b>${detail}</div><button class="btn accent" data-act="book"${n?"":" disabled"}>Buyurtma berish</button></div>${st.user?"":'<p class="hint">Band qilishda ism va telefon raqamingiz so\'raladi.</p>'}`;
}
function toggleSlot(h){
  const s=st.sel;if(!s.length){st.sel=[h];return}
  const mn=Math.min.apply(null,s),mx=Math.max.apply(null,s);
  if(s.indexOf(h)>-1){if(mn===mx)st.sel=[];else if(h===mn)st.sel=s.filter(x=>x!==mn);else if(h===mx)st.sel=s.filter(x=>x!==mx);else st.sel=[h]}
  else if(h===mx+1||h===mn-1)st.sel=s.concat([h]).sort((a,b)=>a-b);
  else st.sel=[h];
}
async function book(){
  const s=getStadium(st.sid),date=st.day,hours=st.sel.slice().sort((a,b)=>a-b);
  if(!hours.length){toast("Avval vaqtni tanlang.");return}
  const taken=slotMap(s.id,date);
  if(hours.some(h=>taken[h])){toast("Bu vaqt band bo'lib qoldi.");st.sel=[];render();return}
  if(S.db){for(const h of hours){try{const sn=await S.db.doc("bookings/"+bid(s.id,date,h)).get();if(sn.exists){toast("Bu vaqt hozirgina band qilindi.");st.sel=[];render();return}}catch(e){}}}
  const oid="o"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);let ok=true;
  for(const h of hours){const id=bid(s.id,date,h);
    ok=await put("bookings",id,{id,sid:s.id,date,hour:h,orderId:oid,name:st.user.name,phone:st.user.phone,price:s.price,fee:FEE,createdAt:Date.now()});if(!ok)break}
  if(ok){st.done={sid:s.id,date,hours,total:hours.length*cp(s)};st.sel=[];st.view="done";window.scrollTo(0,0);render()}
}
function doneView(){
  const d=st.done,s=getStadium(d.sid)||{name:"Maydon"};
  return `<div class="panel done"><div class="bigcheck">${IC.check}</div><h2>Buyurtma qabul qilindi</h2><p class="sub">Belgilangan vaqtda maydonga keling.</p>
  <dl class="kv"><div><dt>Maydon</dt><dd>${esc(s.name)}</dd></div><div><dt>Sana</dt><dd>${esc(longDate(d.date))}</dd></div><div><dt>Vaqt</dt><dd>${hh(d.hours[0])}–${hh(d.hours[d.hours.length-1]+1)} (${d.hours.length} soat)</dd></div><div><dt>Jami</dt><dd>${money(d.total)}</dd></div>${s.phone?`<div><dt>Maydon egasi</dt><dd class="sel-all">${esc(s.phone)}</dd></div>`:""}</dl>
  <div class="btnrow"><button class="btn" data-act="mine">Buyurtmalarim</button><button class="btn ghost" data-act="toSearch">Yana band qilish</button></div></div>`;
}
function mineView(){
  const me=last9(st.user.phone),now=new Date();
  const os=groupOrders(Object.keys(S.data.bookings).map(k=>S.data.bookings[k]).filter(b=>last9(b.phone)===me)).reverse();
  return `<button class="back" data-act="toSearch">← Maydonlarga qaytish</button><section class="band"><div><h2>Buyurtmalarim</h2><p>Siz band qilgan maydonlar.</p></div></section>`+(os.length?os.map(o=>{const s=getStadium(o.sid)||{name:"Maydon"},up=endsAt(o)>now;
    return `<div class="order" style="grid-template-columns:150px 1fr auto"><div class="time">${hh(o.start)}–${hh(o.end)}</div><div class="who"><b>${esc(s.name)}</b><small>${esc(longDate(o.date))} · ${o.hours.length} soat${up&&s.phone?" · "+esc(s.phone):""}</small></div><div class="sum">${money(o.total)}<br><span class="chip ${up?"green":""}">${up?"Kelgusi":"O'tgan"}</span></div></div>`}).join(""):`<div class="empty">Hali buyurtma bermagansiz. <p style="margin-top:12px"><button class="btn" data-act="toSearch">Maydon topish</button></p></div>`);
}

/* ---------- admin ---------- */
function adminView(){
  const pc=pendingList().length;
  const tabs=[["apps","Arizalar"+(pc?` (${pc})`:"")],["rev","Sayt daromadi"]];
  const t=`<div class="tabs" role="tablist">${tabs.map(x=>`<button class="tab" role="tab" aria-selected="${st.aTab===x[0]}" data-act="aTab" data-t="${x[0]}">${x[1]}</button>`).join("")}</div>`;
  return `<section class="band"><div class="bandrow"><div><h2>Admin panel</h2><p>Maydon arizalari va sayt daromadi.</p></div><button class="btn ghost sm" data-act="adminExit">Admin rejimidan chiqish</button></div></section>${t}${st.aTab==="apps"?adminApps():adminRev()}`;
}
function appCard(s){
  const imgs=gallery(s.id);
  const pics=imgs.length?imgs.map(i=>`<img src="${i}" alt="">`).join(""):`<div class="ph">Rasm yuklanmagan</div>`;
  const chips=[s.hasDress?"Razdevalka":null,s.hasShower?"Dush":null].concat(s.extras||[]).filter(Boolean).map(x=>`<span class="chip">${esc(x)}</span>`).join("");
  let acts="";
  if(s.status==="pending")acts=`<button class="btn" data-act="approve" data-id="${esc(s.id)}">Tasdiqlash</button><button class="btn danger" data-act="reject" data-id="${esc(s.id)}">Rad etish</button>`;
  else if(s.status==="approved")acts=`<button class="btn danger sm" data-act="reject" data-id="${esc(s.id)}">Saytdan olib tashlash</button>`;
  else acts=`<button class="btn sm" data-act="approve" data-id="${esc(s.id)}">Tasdiqlash</button>`;
  return `<article class="panel app"><div class="pics">${pics}</div><div><h3>${esc(s.name)}</h3><p class="meta">${stars(s.stars)} · ${esc(s.area)} · ${esc(s.format)}${s.len&&s.wid?" · "+s.len+"×"+s.wid+" m":""}</p>
   <div class="lines"><div><span>Egasi:</span> <b>${esc(s.ownerName)}</b>, <span class="sel-all">${esc(s.phone)}</span></div><div><span>Manzil:</span> ${esc(s.address||"–")}</div><div><span>Ish vaqti:</span> ${esc(hoursText(s.hours))}</div>
   <div><span>Egasi belgilagan narx:</span> <b>${money(s.price)}</b> · <span>mijozga:</span> <b>${money(cp(s))}</b></div></div>
   <div class="chips">${chips}</div>${s.about?`<p class="meta" style="margin-top:8px">${esc(s.about)}</p>`:""}<div class="acts">${acts}</div></div></article>`;
}
function adminApps(){
  const all=realStadiums(),by=k=>all.filter(s=>s.status===k).sort((a,b)=>(b.submittedAt||0)-(a.submittedAt||0));
  const segs=[["pending","Kutilmoqda"],["approved","Tasdiqlangan"],["rejected","Rad etilgan"]];
  const seg=`<div class="seg" role="group" aria-label="Holat" style="margin-bottom:14px">${segs.map(x=>`<button data-act="aSeg" data-v="${x[0]}" aria-pressed="${st.aSeg===x[0]}">${x[1]} (${by(x[0]).length})</button>`).join("")}</div>`;
  const list=by(st.aSeg);
  const msg={pending:"Yangi ariza yo'q. Maydon egasi ariza yuborsa, shu yerda chiqadi.",approved:"Hali tasdiqlangan maydon yo'q.",rejected:"Rad etilgan ariza yo'q."}[st.aSeg];
  return seg+(list.length?`<div class="apps">${list.map(appCard).join("")}</div>`:`<div class="empty">${msg}</div>`);
}
function adminRev(){
  const d=st.aMonth||(st.aMonth=new Date(today().getFullYear(),today().getMonth(),1)),mk=monthKey(d);
  const rows=realStadiums().filter(s=>s.status==="approved").map(s=>{
    const os=ordersOfStadium(s.id).filter(o=>o.date.indexOf(mk)===0);
    return {s,orders:os.length,hours:os.reduce((a,o)=>a+o.hours.length,0),gross:os.reduce((a,o)=>a+o.total,0),fee:os.reduce((a,o)=>a+o.fee,0)};
  }).sort((a,b)=>b.fee-a.fee);
  const T=rows.reduce((a,r)=>({orders:a.orders+r.orders,hours:a.hours+r.hours,gross:a.gross+r.gross,fee:a.fee+r.fee}),{orders:0,hours:0,gross:0,fee:0});
  return `<div class="monthnav"><button class="btn ghost sm" data-act="aMonth" data-d="-1" aria-label="Oldingi oy">←</button><strong>${MONTHS[d.getMonth()]} ${d.getFullYear()}</strong><button class="btn ghost sm" data-act="aMonth" data-d="1" aria-label="Keyingi oy">→</button></div>
  <div class="stats"><div class="stat s2"><small>Sayt xizmati (olinadi)</small><strong>${money(T.fee)}</strong><em>${T.hours} soat × ${numFmt(FEE)}</em></div><div class="stat s1"><small>Mijozlar to'lagan</small><strong>${money(T.gross)}</strong></div><div class="stat"><small>Buyurtmalar</small><strong>${T.orders} ta</strong></div></div>
  ${rows.length?`<div class="tablewrap"><table><thead><tr><th>Maydon</th><th>Buyurtma</th><th>Soat</th><th>Mijozlar to'lagan</th><th>Egasi to'laydi</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.s.name)}</b><small>${esc(r.s.ownerName)} · ${esc(r.s.phone)}</small></td><td>${r.orders}</td><td>${r.hours}</td><td>${money(r.gross)}</td><td><b>${money(r.fee)}</b></td></tr>`).join("")}</tbody><tfoot><tr><td>Jami</td><td>${T.orders}</td><td>${T.hours}</td><td>${money(T.gross)}</td><td>${money(T.fee)}</td></tr></tfoot></table></div>`:`<div class="empty">Tasdiqlangan maydon yo'q.</div>`}
  <p class="hint" style="margin-top:10px">Har bir egasi oyiga bir marta o'z sayt xizmatini naxt yoki kartaga to'laydi. Namuna maydonlar hisobga kirmaydi.</p>`;
}

/* ---------- events ---------- */
document.addEventListener("click",async ev=>{
  const t=ev.target.closest("[data-act]");if(!t)return;const a=t.dataset.act;
  if(a==="home"){enter();render()}
  else if(a==="logout"){st.user=null;saveUser();st.view="search";st.form=null;st.editing=false;window.scrollTo(0,0);render()}
  else if(a==="loginOpen")openAuth("login");
  else if(a==="ownerStart")openAuth("owner");
  else if(a==="admin"){if(st.admin){st.view="admin";window.scrollTo(0,0);render()}}
  else if(a==="adminLogin"){if(st.admin){st.view="admin";window.scrollTo(0,0);render()}else openPw()}
  else if(a==="pwClose"){if(ev.target===t||t.tagName==="BUTTON")closeModal()}
  else if(a==="adminExit"){st.admin=false;ssSet("mf_admin",null);enter();render()}
  else if(a==="aTab"){st.aTab=t.dataset.t;render()}
  else if(a==="aSeg"){st.aSeg=t.dataset.v;render()}
  else if(a==="aMonth"){const m=st.aMonth;st.aMonth=new Date(m.getFullYear(),m.getMonth()+(+t.dataset.d),1);render()}
  else if(a==="approve"||a==="reject"){
    if(!st.admin)return;const sd=S.data.stadiums[t.dataset.id];if(!sd)return;
    if(a==="reject"&&t.dataset.confirm!=="1"){t.dataset.confirm="1";t.textContent=sd.status==="approved"?"Aniq olib tashlansinmi?":"Aniq rad etilsinmi?";return}
    const ok=await put("stadiums",sd.id,Object.assign({},sd,{status:a==="approve"?"approved":"rejected",reviewedAt:Date.now()}));
    if(ok){toast(a==="approve"?"Tasdiqlandi. Maydon saytda ko'rinadi.":"Rad etildi.");S.pend=pendingList().length;render()}
  }
  else if(a==="resubmit"){st.resubmit=true;st.editing=false;initForm();st.view="reg";render()}
  else if(a==="cancelResubmit"){st.resubmit=false;st.form=null;st.view="owner";render()}
  else if(a==="setStars"){st.form.stars=+t.dataset.n;document.querySelectorAll("#starpick button").forEach(b=>{b.className=(+b.dataset.n<=st.form.stars)?"on":""})}
  else if(a==="delImg"){const m=st.form.media,arr=[];for(let i=0;i<4;i++)if(m["g"+i]&&i!==+t.dataset.i)arr.push(m["g"+i]);for(let i=0;i<4;i++)m["g"+i]=arr[i]||null;renderThumbs()}
  else if(a==="delImgK"){st.form.media[t.dataset.i]=null;renderThumbs()}
  else if(a==="tab"){st.tab=t.dataset.t;st.form=null;st.editing=false;render()}
  else if(a==="ord"){st.ord=t.dataset.v;render()}
  else if(a==="monthNav"){st.month=new Date(st.month.getFullYear(),st.month.getMonth()+(+t.dataset.d),1);render()}
  else if(a==="cancelOrder"){const o=ordersOfStadium(sidOf()).filter(x=>x.orderId===t.dataset.id)[0];if(!o)return;
    if(t.dataset.confirm!=="1"){t.dataset.confirm="1";t.textContent="Aniq bekor qilinsinmi?";return}
    for(const id of o.ids)await del("bookings",id);toast("Buyurtma bekor qilindi.");render()}
  else if(a==="open")openStadium(t.dataset.id);
  else if(a==="back"||a==="toSearch"){st.view="search";render()}
  else if(a==="mine"){if(!st.user){openAuth("login","mine");return}st.view="mine";window.scrollTo(0,0);render()}
  else if(a==="fmt"){st.fmt=t.dataset.f;render()}
  else if(a==="day"){st.day=t.dataset.d;st.sel=[];render()}
  else if(a==="week"){const w=new Date(st.week);w.setDate(w.getDate()+7*(+t.dataset.d));st.week=w;st.day=ymd(w<=today()?today():new Date(w));st.sel=[];render()}
  else if(a==="slot"){toggleSlot(+t.dataset.h);render()}
  else if(a==="book"){
    if(!st.user){openAuth("customer","book");return}
    if(st.user.role!=="customer"){toast("Maydon egasi akkaunti bilan band qilib bo'lmaydi.");return}
    book();
  }
  else if(a==="gal"){const g=$("#gal");if(g)g.scrollBy({left:g.clientWidth*(+t.dataset.d),behavior:"smooth"})}
});
document.addEventListener("submit",ev=>{
  ev.preventDefault();const id=ev.target.id;
  if(id==="pwForm")tryPw();
  else if(id==="authForm")doAuth();
  else if(id==="regForm")saveStadium();
  else if(id==="searchForm"){st.q=$("#qIn").value;renderResults()}
});
document.addEventListener("input",ev=>{
  const el=ev.target,id=el.id;
  if(el.hasAttribute&&el.hasAttribute("data-phone"))el.value=fmtPhone(el.value);
  if(id==="qIn"){st.q=el.value;renderResults()}
  else if(id==="fPrice"){const p=$("#pricePrev");if(p)p.innerHTML=pricePrev(el.value)}
  else if(/^x(Water|Power|Rent|Salary|Other)/.test(id||"")){calcMoney();saveExp()}
});
document.addEventListener("change",async ev=>{
  const el=ev.target,id=el.id;
  if(id==="fD"){st.fDress=el.checked;renderResults()}
  else if(id==="fS"){st.fShower=el.checked;renderResults()}
  else if(id==="sortSel"){st.sort=el.value;renderResults()}
  else if(id==="fGallery"||id==="fDressImg"||id==="fShowerImg"){
    const files=Array.prototype.slice.call(el.files||[]);
    try{
      if(id==="fGallery"){for(const f of files){let slot=null;for(let k=0;k<4;k++)if(!st.form.media["g"+k]){slot="g"+k;break}
        if(!slot){toast("4 tadan ortiq rasm qo'shib bo'lmaydi.");break}st.form.media[slot]=await compress(f)}}
      else if(files[0]){st.form.media[id==="fDressImg"?"dress":"shower"]=await compress(files[0]);if(id==="fDressImg")$("#fDress").checked=true;else $("#fShower").checked=true}
    }catch(e){toast("Rasmni o'qib bo'lmadi.")}
    el.value="";renderThumbs();
  }
});

document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&!$("#modal").hidden)closeModal()});
lsLoad();
st.admin=ssGet("mf_admin")==="1";
if(st.user)st.view=st.user.role==="owner"?"owner":"search";
else if(st.admin)st.view="admin";
render();
connectDb();
})();
