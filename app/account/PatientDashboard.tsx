"use client";
import { useEffect,useState,type CSSProperties } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

export type Patient = {id:string;full_name:string;dob:string;age:number;gender:string;country:string;dial_code:string;mobile:string;address:string|null;guardian_name:string|null;relationship:string|null;guardian_email:string|null};
type Meal={id:string;scan_date:string;category:string;description:string;food_group:string;calories:number|null;confidence?:string|null;advice?:string|null};
type Sleep={log_date:string;hours:number};
type Activity={id:string;log_date:string;activity:string;minutes:number};
type Weight={id:string;log_date:string;weight:number;bmi:number|null};
type History={enabled:boolean;details:Record<string,string|number|null>;meals:Meal[];sleep:Sleep[];activity:Activity[];weights:Weight[]};
type Screen="dashboard"|"scanner"|"ehr"|"report"|"consultation";
const card:CSSProperties={background:"#fff",border:"1px solid #e2e8f0",borderRadius:26,padding:18,marginBottom:16,boxShadow:"0 12px 30px rgba(2,6,23,.07)",overflowWrap:"anywhere"};
const button:CSSProperties={width:"100%",padding:"13px 12px",borderRadius:14,border:0,background:"#047857",color:"white",fontWeight:800,fontSize:16,cursor:"pointer",marginTop:8};
const secondary:CSSProperties={...button,background:"#e4eee8",color:"#173e36"};
const input:CSSProperties={width:"100%",boxSizing:"border-box",padding:12,border:"1px solid #c9d8d0",borderRadius:12,margin:"6px 0 12px",fontSize:16,fontFamily:"inherit"};
const dateToday=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const dateText=(d:string)=>d.length===10?d:new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(d));

// Reuse the original dashboard's Home, Scanner, EHR, Reports layout.
// Never access browser-local legacy patient records.
export default function PatientDashboard({client,patient,onBack,onWithdraw,busy:parentBusy=false}:{client:SupabaseClient;patient:Patient;onBack?:()=>void;onWithdraw?:()=>void;busy?:boolean}){
 const adult=patient.age>=18&&!patient.guardian_name;
 const [screen,setScreen]=useState<Screen>("dashboard");
 const [history,setHistory]=useState<History|null>(null);
 const [error,setError]=useState("");
 const [status,setStatus]=useState("");
 const [busy,setBusy]=useState(false);
 const [ack,setAck]=useState(false);
 const [photo,setPhoto]=useState("");
 const [category,setCategory]=useState("Lunch");
 const [description,setDescription]=useState("");
 const [groups,setGroups]=useState<string[]>([]);
 const [calories,setCalories]=useState("");
 const [confidence,setConfidence]=useState("");
 const [aiConsent,setAiConsent]=useState(false);
 const [day,setDay]=useState(dateToday);
 const [hours,setHours]=useState("");
 const [activity,setActivity]=useState("");
 const [minutes,setMinutes]=useState("");
 const [weight,setWeight]=useState("");
 const [consult,setConsult]=useState<{status:string;id?:string}|null>(null);
 async function consultation(action:"status"|"request"|"cancel"){
   const {data,error}=await client.rpc("calgpt_dashboard_consult_v1",{p_id:patient.id,p_action:action});
   if(error||!data?.status)throw Error("Could not update consultation request.");
   setConsult(data);
 }
 const locked=busy||parentBusy;
 const today=dateToday();
 async function load(){
   const {data,error}=await client.rpc("calgpt_dashboard_load_v1",{p_id:patient.id});
   if(error||typeof data?.enabled!=="boolean") throw Error("Could not load patient history.");
   setHistory(data as History);
 }
 useEffect(()=>{
   let canceled=false;
   setHistory(null);setError("");
   client.rpc("calgpt_dashboard_load_v1",{p_id:patient.id}).then(({data,error})=>{
     if(canceled)return;
     if(error||typeof data?.enabled!=="boolean")setError("Unable to load history. Install the dashboard SQL migration and try again.");
     else setHistory(data as History);
   });
   return()=>{canceled=true;};
 },[client,patient.id]);
 async function run(fn:()=>Promise<void>){
   if(locked)return;
   setBusy(true);setError("");setStatus("");
   try{await fn();}catch(e){setError(e instanceof Error?e.message:"Unable to complete the action. Try again.");}
   finally{setBusy(false);}
 }
 function write(kind:string,data:Record<string,string|number>){
   return run(async()=>{
     if(kind==="meal"){
       const {data:sessionData}=await client.auth.getSession();
       if(!sessionData.session)throw Error("Sign in again.");
       const reply=await fetch("/api/save-meal",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+sessionData.session.access_token},body:JSON.stringify({patientId:patient.id,meal_type:data.category,visible_food:data.description,detected_groups:data.food_group,calories:adult?data.calories:undefined,confidence})});
       const result=await reply.json();
       if(!reply.ok||result.success!==true)throw Error(result.error||"Unable to save meal.");
     } else {
       const {data:saved,error}=await client.rpc("calgpt_dashboard_log_v1",{p_id:patient.id,p_kind:kind,p_data:data});
       if(error||saved!==true)throw Error("Unable to save "+kind+". No success has been confirmed.");
     }
     setStatus("Saved successfully.");
     if(kind==="meal"){setPhoto("");setDescription("");setGroups([]);setCalories("");setConfidence("");setAiConsent(false);}
     if(kind==="sleep")setHours("");
     if(kind==="activity"){setActivity("");setMinutes("");}
     if(kind==="weight")setWeight("");
     try{await load();}catch{setError("Entry was saved, but history could not refresh. Reload before trying again.");}
   });
 }
 async function choosePhoto(file?:File){
   if(!file)return;
   await run(async()=>{
     if(!file.type.startsWith("image/")||file.size>20*1024*1024)throw Error("Choose an image under 20 MB.");
     setPhoto("");setGroups([]);setConfidence("");setCalories("");setAiConsent(false);
     const url=URL.createObjectURL(file);
     try{
       const img=new Image();img.src=url;await img.decode();
       const ratio=Math.min(1,1000/Math.max(img.width,img.height));
       const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
       const ctx=canvas.getContext("2d");if(!ctx)throw Error("Unable to prepare image");
       ctx.drawImage(img,0,0,canvas.width,canvas.height);
       setPhoto(canvas.toDataURL("image/jpeg",0.75));
     }finally{URL.revokeObjectURL(url);}
   });
 }
 function analyse(){return run(async()=>{
   if(!photo||!aiConsent)throw Error("Choose a meal photo and confirm analysis.");
   const {data}=await client.auth.getSession();if(!data.session)throw Error("Sign in again.");
   const res=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+data.session.access_token},body:JSON.stringify({patientId:patient.id,image:photo})});
   const result=await res.json();
   if(!res.ok||result.success!==true||!Array.isArray(result.groups))throw Error(result.error||"Food analysis unavailable.");
   setGroups(result.groups);setConfidence(result.confidence||"");if(adult){setCalories(typeof result.calories==="number"?String(result.calories):"");if(!description.trim()&&typeof result.description==="string")setDescription(result.description);}setStatus("Food groups identified. Add or correct the meal description before saving.");
 });}
 const meals=history?.meals||[], sleep=history?.sleep||[], activities=history?.activity||[];
 const todayMeals=meals.filter(m=>dateText(m.scan_date)===today);
 const avg=sleep.length?(sleep.reduce((sum,r)=>sum+Number(r.hours),0)/sleep.length).toFixed(1):"—";
 function mealList(rows:Meal[]){return rows.length?rows.map(m=><div key={m.id} style={{padding:"10px 0",borderBottom:"1px solid #e2e8f0"}}><strong>{m.category}</strong> · {dateText(m.scan_date)}<p style={{margin:"5px 0"}}>{m.description}</p><small>{m.food_group}{adult&&m.calories!=null?" · "+m.calories+" kcal (estimated)":""}{m.confidence?" · AI confidence: "+m.confidence:""}</small></div>):<p>No meals recorded.</p>;}
 function sleepHistory(){return <div style={card}><h2>Weekly sleep tracker</h2><p>Average recorded sleep: <b>{avg} hours</b></p>{sleep.slice(0,7).reverse().map(r=><div key={r.log_date} style={{margin:"12px 0"}}><small>{r.log_date} · {r.hours} h</small><div style={{background:"#e2e8f0",height:12,borderRadius:8}}><div style={{background:"#047857",height:12,borderRadius:8,width:Math.min(100,Number(r.hours)/24*100)+"%"}}/></div></div>)}{!sleep.length&&<p>No sleep updates yet.</p>}</div>}
 function activityHistory(){return <div style={card}><h2>Activity history</h2>{activities.length?activities.map(a=><p key={a.id}>{a.log_date} · {a.activity} · {a.minutes} min</p>):<p>No activities recorded.</p>}</div>}
 return <section style={{color:"#0f172a"}}>
   <div style={{...card,background:"linear-gradient(135deg,#061115,#064e3b)",color:"white"}}>
     <small style={{color:"#bbf7d0",fontWeight:800}}>CalGPT · {screen==="dashboard"?"Home":screen==="scanner"?"Food AI":screen==="ehr"?"EHR":screen==="report"?"Reports":"Consultation"}</small>
     <h1 style={{fontSize:30,margin:"8px 0"}}>{patient.full_name}</h1><p>{patient.age} years · {patient.gender}</p>
     <button type="button" style={{...button,background:"#DCF9A3",color:"#153E37"}} disabled={locked} onClick={()=>{setScreen("consultation");void run(()=>consultation("status"));}}>Doctor consultation · R250</button>
   </div>
   <nav style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:5,marginBottom:14}} aria-label="Patient navigation">{([["dashboard","Home"],["scanner","📸 Food"],["ehr","EHR"],["report","Reports"]] as const).map(([id,name])=><button key={id} type="button" disabled={locked} onClick={()=>setScreen(id)} aria-current={screen===id?"page":undefined} style={{...secondary,padding:"12px 4px",fontSize:13,background:screen===id?"#dcfce7":"#f1f5f9"}}>{name}</button>)}</nav>
   {error&&<p role="alert" style={{color:"#a12622"}}>{error}</p>}{status&&<p role="status">{status}</p>}
   {screen==="consultation"?<div style={card}><h2>Virtual GP consultation</h2><p><b>R250</b> · Online consultation</p><p>Patient: {patient.full_name}</p><p>This sends an administrative request to CalGPT's consultation queue. It is not consent to treatment, a confirmed appointment, or a payment. Clinical consent and Stripe checkout remain in the existing clinical workflow.</p>{consult?.status==="awaiting_clinical_workflow"?<><p role="status"><b>Request received in CalGPT queue.</b> Awaiting connection to the clinical service. No payment has been taken.</p><small>Reference: {consult.id}</small><button type="button" style={secondary} disabled={locked} onClick={()=>void run(()=>consultation("cancel"))}>Cancel request</button></>:<button type="button" style={button} disabled={locked||!consult} onClick={()=>void run(()=>consultation("request"))}>Request doctor consultation</button>}<button style={secondary} type="button" onClick={()=>setScreen("dashboard")}>Return to dashboard</button></div>:
   !history?<div style={card}><p>{error?"History not available":"Loading patient history…"}</p>{error&&<button type="button" style={secondary} disabled={locked} onClick={()=>void run(load)}>Retry</button>}</div>:
   !history.enabled?<div style={card}><h2>Enable health diary</h2><p>Save meal descriptions, sleep and activity records for this selected patient. Meal photos are optional; AI analysis sends the photo to the food analysis service only after you confirm. No clinical consent or treatment is granted. {adult?"":"Only log shared wellbeing information; private clinical records are not opened to caregivers."}</p><label><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)}/> I agree to use the health diary and have authority to share these records.</label><button type="button" style={button} disabled={!ack||locked} onClick={()=>void run(async()=>{const {data,error}=await client.rpc("calgpt_dashboard_enable_v1",{p_id:patient.id,p_accept:true});if(error||data!==true)throw Error("Unable to enable diary");await load();})}>Open health diary</button></div>:
   <>
   {screen==="dashboard"&&<><div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}><div style={card}>Meals today<h2>{todayMeals.length}</h2>{adult&&todayMeals.some(m=>m.calories!=null)&&<small>{todayMeals.reduce((sum,m)=>sum+Number(m.calories||0),0)} kcal estimated from recorded meals</small>}</div><div style={card}>Recorded sleep<h2>{avg} h</h2></div></div><div style={card}><h2>Meal Photo Scanner</h2><button type="button" style={button} onClick={()=>setScreen("scanner")}>📸 Take a picture of food</button><button type="button" style={secondary} onClick={()=>setScreen("ehr")}>Log sleep / activity</button></div><div style={card}><h2>Today's food diary</h2>{mealList(todayMeals)}</div></>}
   {screen==="scanner"&&<><div style={card}><h2>Meal Photo Scanner</h2><label>Meal category<select style={input} value={category} onChange={e=>setCategory(e.target.value)}>{["Breakfast","Lunch","Dinner","Snack"].map(x=><option key={x}>{x}</option>)}</select></label><label>Take a photo<input type="file" accept="image/*" capture="environment" style={input} disabled={locked} onChange={e=>void choosePhoto(e.target.files?.[0])}/></label><label>Upload photo<input type="file" accept="image/*" style={input} disabled={locked} onChange={e=>void choosePhoto(e.target.files?.[0])}/></label>{photo&&<><img src={photo} alt="Selected meal" style={{width:"100%",maxHeight:300,objectFit:"contain",borderRadius:16}}/><label><input type="checkbox" checked={aiConsent} onChange={e=>setAiConsent(e.target.checked)}/> Send this food-only photo for AI food-group identification. No people or personal documents.</label><button type="button" style={button} disabled={locked||!aiConsent} onClick={()=>void analyse()}>Analyse photo</button><button type="button" style={secondary} disabled={locked} onClick={()=>{setPhoto("");setGroups([]);setConfidence("");setCalories("");setAiConsent(false);}}>Remove photo</button></>}<p><b>Detected food groups:</b> {groups.join(", ")||"Not analysed"}</p>{confidence&&<p>AI confidence: {confidence}</p>}<label>Describe the food<textarea style={input} maxLength={500} value={description} onChange={e=>setDescription(e.target.value)}/></label>{adult&&<label>Optional calorie estimate (AI approximation; edit if needed)<input style={input} type="number" min="0" max="20000" value={calories} onChange={e=>setCalories(e.target.value)}/></label>}<button type="button" style={button} disabled={locked||!description.trim()} onClick={()=>void write("meal",{category,description,food_group:groups.join(", "),calories:adult?calories:""})}>Save to meal history</button></div><div style={card}><h2>Daily food diary and meal history</h2>{mealList(meals)}</div></>}
   {screen==="ehr"&&<><div style={card}><h2>Patient EHR</h2><p><b>Name:</b> {patient.full_name}</p><p><b>DOB:</b> {patient.dob}</p><p><b>{adult?"Mobile":"Caregiver mobile"}:</b> {patient.dial_code} {patient.mobile}</p><p><b>Address:</b> {patient.address||"Not recorded"}, {patient.country}</p>{patient.guardian_name&&<p><b>Caregiver:</b> {patient.guardian_name} · {patient.relationship}</p>}</div>{adult&&<div style={card}><h2>Medical and lifestyle history</h2>{Object.entries(history.details||{}).map(([k,v])=><p key={k}><b>{k.replace(/_/g," ")}:</b> {v??"Not recorded"}</p>)}</div>}{sleepHistory()}<form style={card} onSubmit={e=>{e.preventDefault();void write("sleep",{date:day,hours:Number(hours)});}}><h2>Add sleep update</h2><label>Date<input style={input} type="date" max={today} required value={day} onChange={e=>setDay(e.target.value)}/></label><label>Hours slept<input style={input} type="number" min="0" max="24" step=".25" required value={hours} onChange={e=>setHours(e.target.value)}/></label><button type="submit" style={button} disabled={locked||hours===""}>Save sleep</button></form>{activityHistory()}<form style={card} onSubmit={e=>{e.preventDefault();void write("activity",{date:day,activity,minutes:Number(minutes)});}}><h2>Add activity update</h2><label>Date<input style={input} type="date" max={today} required value={day} onChange={e=>setDay(e.target.value)}/></label><label>Activity<input style={input} required maxLength={120} value={activity} onChange={e=>setActivity(e.target.value)}/></label><label>Minutes<input style={input} type="number" min="1" max="1440" required value={minutes} onChange={e=>setMinutes(e.target.value)}/></label><button type="submit" style={button} disabled={locked}>Save activity</button></form>{adult&&<form style={card} onSubmit={e=>{e.preventDefault();void write("weight",{weight:Number(weight)});}}><h2>Weight history</h2>{history.weights.map(w=><p key={w.id}>{dateText(w.log_date)} · {w.weight} kg{w.bmi!=null?" · BMI "+Number(w.bmi).toFixed(1):""}</p>)}<label>New measurement (kg)<input style={input} type="number" required min=".1" max="500" step=".1" value={weight} onChange={e=>setWeight(e.target.value)}/></label><button type="submit" style={button} disabled={locked}>Save measurement</button></form>}</>}
   {screen==="report"&&<><div style={card}><h2>Patient progress report</h2><p>Meals recorded: {meals.length}</p><p>Sleep entries: {sleep.length}</p><p>Activity entries: {activities.length}</p><p>Average recorded sleep: {avg} hours</p><button type="button" style={secondary} onClick={()=>window.print()}>Print report</button></div>{sleepHistory()}{activityHistory()}<div style={card}><h2>Meal history</h2>{mealList(meals)}</div></>}
   </>}
   {onBack&&<button type="button" style={secondary} disabled={locked} onClick={onBack}>Switch patient</button>}{onWithdraw&&<button type="button" style={secondary} disabled={locked} onClick={onWithdraw}>Withdraw caregiver access</button>}
 </section>;
}
