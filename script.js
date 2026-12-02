const KEY = "dompetku_v1";
const defaults = {
  salary: 5000000, weddingTarget: 30000000,
  bills: [
    {id:"ukt",name:"UKT Kuliah",amount:583333,note:"Sisihkan tiap bulan · total Rp3.500.000 / 6 bulan",paid:false},
    {id:"hp",name:"Kredit HP",amount:1000000,note:"Cicilan bulanan",paid:false},
    {id:"motor",name:"Kredit Motor",amount:1500000,note:"Cicilan bulanan",paid:false}
  ],
  transactions: []
};
let data = load();
function load(){try{return {...structuredClone(defaults),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch(e){return structuredClone(defaults)}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function rupiah(n){return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0)}
function monthKey(d){return String(d).slice(0,7)}
function currentKey(){return new Date().toISOString().slice(0,7)}
function currentTx(){return data.transactions.filter(t=>monthKey(t.date)===currentKey())}
function sum(arr,fn){return arr.reduce((a,x)=>a+fn(x),0)}
function toast(msg){const el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function render(){
  const tx=currentTx(), income=sum(tx.filter(t=>t.type==="income"),t=>t.amount);
  const expense=sum(tx.filter(t=>t.type==="expense"),t=>t.amount);
  const saving=sum(data.transactions.filter(t=>t.type==="saving"&&t.category==="Tabungan Nikah"),t=>t.amount);
  const weddingOut=sum(data.transactions.filter(t=>t.type==="expense"&&t.category==="Tabungan Nikah"),t=>t.amount);
  const weddingNet=saving-weddingOut;
  const unpaid=data.bills.filter(b=>!b.paid);
  const billSum=sum(unpaid,b=>b.amount);
  const balance=income-expense-sum(tx.filter(t=>t.type==="saving"),t=>t.amount);
  document.getElementById("balance").textContent=rupiah(balance);
  document.getElementById("income").textContent=rupiah(income);
  document.getElementById("expense").textContent=rupiah(expense+sum(tx.filter(t=>t.type==="saving"),t=>t.amount));
  document.getElementById("weddingTotal").textContent=rupiah(weddingNet);
  document.getElementById("unpaidTotal").textContent=rupiah(billSum);
  document.getElementById("unpaidCount").textContent=unpaid.length+" tagihan belum dibayar";
  document.getElementById("salaryText").textContent=rupiah(data.salary);
  document.getElementById("needsBudget").textContent=rupiah(data.salary*.5);
  document.getElementById("wantsBudget").textContent=rupiah(data.salary*.3);
  document.getElementById("savingsBudget").textContent=rupiah(data.salary*.2);
  document.getElementById("goalSaved").textContent=rupiah(weddingNet);
  document.getElementById("goalTarget").textContent="dari "+rupiah(data.weddingTarget);
  const pct=data.weddingTarget?Math.min(100,Math.max(0,weddingNet/data.weddingTarget*100)):0;
  document.getElementById("goalProgress").style.width=pct+"%";
  document.getElementById("goalPercent").textContent=pct.toFixed(1)+"% tercapai";
  document.getElementById("currentMonth").textContent=new Intl.DateTimeFormat("id-ID",{month:"long",year:"numeric"}).format(new Date());
  renderBills();renderTransactions();renderChart();
}
function renderBills(){
  const el=document.getElementById("billList");el.innerHTML="";
  data.bills.forEach(b=>{
    const div=document.createElement("div");div.className="bill";
    div.innerHTML=`<div class="bill-top"><span class="bill-name"></span><span class="status ${b.paid?"done":""}">${b.paid?"Lunas":"Belum lunas"}</span></div><div class="bill-amount">${rupiah(b.amount)}</div><div class="bill-meta"></div><button class="${b.paid?"paid":""}">${b.paid?"Batalkan status lunas":"Tandai sudah dibayar"}</button>`;
    div.querySelector(".bill-name").textContent=b.name;div.querySelector(".bill-meta").textContent=b.note||"Tagihan rutin";
    div.querySelector("button").onclick=()=>toggleBill(b.id);el.appendChild(div);
  });
}
function toggleBill(id){
  const b=data.bills.find(x=>x.id===id);if(!b)return;
  if(!b.paid){
    b.paid=true;
    data.transactions.push({id:crypto.randomUUID(),type:"expense",description:"Pembayaran "+b.name,category:b.name,date:new Date().toISOString().slice(0,10),amount:Number(b.amount)});
  }else{
    b.paid=false;
    const idx=data.transactions.findLastIndex(t=>t.description==="Pembayaran "+b.name&&t.category===b.name);
    if(idx>=0)data.transactions.splice(idx,1);
  }
  save();toast(b.paid?"Tagihan ditandai lunas":"Status tagihan dibatalkan");
}
function renderTransactions(){
  const el=document.getElementById("transactionList");el.innerHTML="";
  const items=[...data.transactions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,8);
  if(!items.length){el.innerHTML='<div class="empty-state">Belum ada transaksi. Tambahkan transaksi pertamamu.</div>';return}
  items.forEach(t=>{
    const row=document.createElement("div");row.className="transaction";
    const isIn=t.type==="income",isSave=t.type==="saving";
    row.innerHTML=`<div class="tx-icon ${isIn||isSave?"":"expense"}">${isIn?"↙":isSave?"♡":"↗"}</div><div class="tx-info"><b></b><small></small></div><div class="tx-value ${isIn||isSave?"":"negative"}"></div>`;
    row.querySelector(".tx-info b").textContent=t.description;
    row.querySelector(".tx-info small").textContent=t.category+" · "+new Date(t.date+"T00:00:00").toLocaleDateString("id-ID");
    row.querySelector(".tx-value").textContent=(isIn?"+": "−")+rupiah(t.amount);
    el.appendChild(row);
  });
}
function renderChart(){
  const el=document.getElementById("cashflowChart"),tx=currentTx();el.innerHTML="";
  if(!tx.length){el.innerHTML='<div class="empty-state">Belum ada transaksi bulan ini.</div>';return}
  const days=[1,5,10,15,20,25,30],max=Math.max(1,...tx.map(t=>t.amount));
  days.forEach(day=>{
    const group=tx.filter(t=>new Date(t.date+"T00:00:00").getDate()<=day && new Date(t.date+"T00:00:00").getDate()>day-5);
    const inc=sum(group.filter(t=>t.type==="income"),t=>t.amount),out=sum(group.filter(t=>t.type!=="income"),t=>t.amount);
    const col=document.createElement("div");col.className="chart-col";
    col.innerHTML=`<div class="bar-pair"><div class="bar in" style="height:${Math.max(2,inc/max*105)}px"></div><div class="bar out" style="height:${Math.max(2,out/max*105)}px"></div></div><span class="chart-label">${day}</span>`;
    el.appendChild(col);
  });
}
function openTx(type="income",category="Gaji",description=""){
  document.getElementById("txType").value=type;document.getElementById("txCategory").value=category;
  document.getElementById("txDescription").value=description;document.getElementById("txAmount").value="";
  document.getElementById("txDate").value=new Date().toISOString().slice(0,10);
  document.getElementById("transactionDialog").showModal();
}
document.getElementById("openTransaction").onclick=()=>openTx();
document.getElementById("transactionForm").addEventListener("submit",e=>{
  e.preventDefault();
  const amount=Number(document.getElementById("txAmount").value);
  if(!amount||amount<=0)return;
  data.transactions.push({id:crypto.randomUUID(),type:document.getElementById("txType").value,description:document.getElementById("txDescription").value.trim(),category:document.getElementById("txCategory").value,amount,date:document.getElementById("txDate").value});
  document.getElementById("transactionDialog").close();save();toast("Transaksi berhasil disimpan");
});
document.getElementById("txType").onchange=e=>{
  const cat=document.getElementById("txCategory");
  if(e.target.value==="saving")cat.value="Tabungan Nikah";
  else if(e.target.value==="income")cat.value="Gaji";
};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>document.getElementById(b.dataset.close).close());
function simple(title,fields,onSave){
  document.getElementById("simpleTitle").textContent=title;
  const wrap=document.getElementById("simpleFields");wrap.innerHTML="";
  fields.forEach(f=>{
    const label=document.createElement("label");label.textContent=f.label;
    const input=document.createElement("input");input.type="number";input.min="1";input.required=true;input.value=f.value;input.id=f.id;
    label.appendChild(input);wrap.appendChild(label);
  });
  const form=document.getElementById("simpleForm");
  form.onsubmit=e=>{e.preventDefault();const vals=fields.map(f=>Number(document.getElementById(f.id).value));if(vals.some(v=>!v||v<=0))return;onSave(vals);document.getElementById("simpleDialog").close();save();toast("Pengaturan disimpan")};
  document.getElementById("simpleDialog").showModal();
}
document.getElementById("editBudget").onclick=()=>simple("Atur gaji bulanan",[{id:"salaryInput",label:"Gaji bulanan (Rp)",value:data.salary}],v=>data.salary=v[0]);
document.getElementById("editGoal").onclick=()=>simple("Ubah target tabungan nikah",[{id:"goalInput",label:"Target tabungan (Rp)",value:data.weddingTarget}],v=>data.weddingTarget=v[0]);
document.getElementById("addWedding").onclick=()=>openTx("saving","Tabungan Nikah","Setoran tabungan nikah");
document.getElementById("addBill").onclick=()=>{
  const name=prompt("Nama tagihan:");if(!name||!name.trim())return;
  const amount=Number(prompt("Nominal tagihan (Rp):"));if(!amount||amount<=0)return;
  data.bills.push({id:crypto.randomUUID(),name:name.trim(),amount,note:"Tagihan tambahan",paid:false});save();toast("Tagihan ditambahkan");
};
document.getElementById("exportCsv").onclick=()=>{
  if(!data.transactions.length){toast("Belum ada transaksi untuk diunduh");return}
  const rows=[["Tanggal","Jenis","Deskripsi","Kategori","Jumlah"],...data.transactions.map(t=>[t.date,t.type,t.description,t.category,t.amount])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download="transaksi-dompetku.csv";a.click();URL.revokeObjectURL(url);
};
render();