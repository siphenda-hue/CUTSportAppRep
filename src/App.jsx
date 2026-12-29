import React, { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bell, CalendarDays, ChevronRight, ClipboardList, ZoomIn, X, FileText, Handshake, LogOut, MapPin, Newspaper, Package, ShieldCheck, ShoppingBag, Ticket, Trophy, Users, CalendarClock, Settings2, MessageSquare, Send, Reply, Activity, CircleDot, Gamepad2, Flag, Shield, Sparkles, Volleyball, Goal } from 'lucide-react';
import BottomNav from './components/BottomNav';
import { api, money, dateLabel } from './lib/api';
import { supabase } from './lib/supabase';

const fallback = ['Athletics & Cross Country','Basketball','Cheerleading','Cricket','E-Sport','Football','Golf','Hockey','Netball','Rugby','Volleyball'].map((name,i)=>({id:String(i),name,slug:name.toLowerCase().replaceAll(' ','-')}));
function Empty({title,body}) { return <div className="empty"><Trophy/><b>{title}</b><p>{body}</p></div>; }

function loadCutQrScript(key,src){
 if(window[key])return Promise.resolve(window[key]);
 return new Promise((resolve,reject)=>{
  const selector='script[data-cut-qr="'+key+'"]';
  let script=document.querySelector(selector);
  if(script){
   if(window[key]){resolve(window[key]);return;}
   script.addEventListener("load",()=>resolve(window[key]),{once:true});
   script.addEventListener("error",()=>reject(new Error("QR library could not be loaded.")),{once:true});
   return;
  }
  script=document.createElement("script");script.src=src;script.async=true;script.dataset.cutQr=key;
  script.onload=()=>window[key]?resolve(window[key]):reject(new Error("QR library did not initialise."));
  script.onerror=()=>reject(new Error("QR library could not be loaded."));
  document.head.appendChild(script);
 });
}

function PlayerProfileQr({profileId}){
 const target=useRef(null),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  loadCutQrScript("generator","https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js").then(()=>{
   if(!active||!target.current)return;
   target.current.innerHTML="";
   new window.QRCode(target.current,{text:"CUTPLAYER:"+profileId,width:216,height:216,colorDark:"#1F5FBF",colorLight:"#FBFAF5",correctLevel:window.QRCode.CorrectLevel.M});
  }).catch(e=>{if(active)setError(e.message);});
  return()=>{active=false;if(target.current)target.current.innerHTML="";};
 },[profileId]);
 return <section className="player-privacy-panel" style={{display:"grid",justifyItems:"center",gap:12,textAlign:"center"}}>
  <div><b>Your CUT Sport player QR</b><p>Show this code to an authorised coach or team manager to find your existing player profile and register it to a team. Staff may ask to check your CUT student ID before confirming the assignment.</p></div>
  <div ref={target} aria-label="Your player QR code" style={{background:"#FBFAF5",padding:12,borderRadius:12,minHeight:240,minWidth:240,display:"grid",placeItems:"center"}}/>
  {error&&<p className="form-error">{error}</p>}
  <small className="muted">CUTPLAYER identity code · Keep your account signed in and show this code in person.</small>
 </section>;
}

function PlayerQrScanner({onScan}){
 const [error,setError]=useState("");
 const onScanRef=useRef(onScan),readerRef=useRef(null);
 useEffect(()=>{onScanRef.current=onScan;},[onScan]);
 useEffect(()=>{
  let scanner=null,cancelled=false,completed=false;
  loadCutQrScript("scanner","https://unpkg.com/html5-qrcode@2.3.8/minified/html5-qrcode.min.js").then(async()=>{
   if(cancelled)return;
   scanner=new window.Html5Qrcode("cut-player-qr-camera");readerRef.current=scanner;
   await scanner.start({facingMode:"environment"},{fps:10,qrbox:{width:230,height:230},aspectRatio:1},
    decoded=>{if(cancelled||completed)return;completed=true;onScanRef.current(decoded);scanner.stop().catch(()=>{});},()=>{});
   if(cancelled&&scanner?.isScanning)await scanner.stop();
  }).catch(e=>{if(!cancelled)setError(e?.message||"Unable to start the camera. Check camera permission and try again.");});
  return()=>{cancelled=true;const current=readerRef.current;readerRef.current=null;if(current?.isScanning)current.stop().then(()=>current.clear()).catch(()=>{});};
 },[]);
 return <div><div id="cut-player-qr-camera" style={{width:"100%",maxWidth:420,margin:"0 auto",overflow:"hidden",borderRadius:14}}/>{error&&<p className="form-error">{error}</p>}<p className="muted">Allow camera access and hold the player's QR code inside the frame. Camera scanning requires HTTPS.</p></div>;
}
function dateTimeLabel(value) { return value ? new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(value)) : "Date to be confirmed"; }
function Header({title='CUT Sport',back=false}) {
 const nav=useNavigate();
 const [unreadCount,setUnreadCount]=useState(0);
 useEffect(()=>{
  if(!supabase){setUnreadCount(0);return}
  let active=true,channel=null;
  const refresh=async(userId)=>{
   if(!active)return;
   if(!userId){setUnreadCount(0);return}
   const {count,error}=await supabase.from("notifications").select("id",{count:"exact",head:true}).eq("user_id",userId).is("read_at",null);
   if(active)setUnreadCount(error?0:(count||0));
  };
  const connect=async(user)=>{
   if(channel){await supabase.removeChannel(channel);channel=null}
   if(!user){setUnreadCount(0);return}
   await refresh(user.id);
   if(!active)return;
   channel=supabase.channel("notification-badge:"+user.id)
    .on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:"user_id=eq."+user.id},()=>refresh(user.id))
   .subscribe();
  };
  supabase.auth.getUser().then(({data})=>connect(data.user||null));
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>connect(session?.user||null));
  return()=>{active=false;subscription.unsubscribe();if(channel)supabase.removeChannel(channel)};
 },[]);
 return <header className="topbar">{back?<button className="icon-btn" onClick={()=>nav(-1)}><ArrowLeft/></button>:<Link className="brand-mark" to="/" aria-label="CUT Sport home"><img src="https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/cut-header-logo.PNG" alt="CUT Sport" style={{display:"block",width:42,height:42,objectFit:"contain",borderRadius:"50%"}}/></Link>}<div className="topbar-title"><b>{title}</b><small>HERITAGE · CULTURE · COMMUNITY</small></div><Link className="icon-btn notification-bell" to="/notifications" aria-label={unreadCount?("Notifications, "+unreadCount+" unread"):"Notifications"}><Bell/>{unreadCount>0&&<span className="notification-count">{unreadCount>99?"99+":unreadCount}</span>}</Link></header>;
}
function Section({title,children,link}) { return <section className="section"><div className="section-head"><h2>{title}</h2>{link&&<Link to={link}>View all <ChevronRight size={15}/></Link>}</div>{children}</section>; }
function RunningIndicator({label="Loading"}) {
 return <svg className="cut-running-indicator" viewBox="0 0 72 52" role="img" aria-label={label} focusable="false">
  <g className="runner-motion-lines" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 34h10M1 40h9M8 27h7"/></g>
  <g className="runner-figure" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
   <circle cx="43" cy="8" r="4.2" fill="currentColor" stroke="none"/>
   <path className="runner-torso" d="M40 16l-8 11 10 5 7-10"/>
   <path className="runner-arm runner-arm-back" d="M37 19l-11 1-7 8"/>
   <path className="runner-arm runner-arm-front" d="M42 18l9-5 8 4"/>
   <path className="runner-leg runner-leg-back" d="M42 32l-12 7-10 1"/>
   <path className="runner-leg runner-leg-front" d="M42 32l9 7 10 2"/>
  </g>
 </svg>;
}

function App() {
 const [sports,setSports]=useState(fallback),[teams,setTeams]=useState([]),[competitions,setCompetitions]=useState([]),[products,setProducts]=useState([]),[fixtures,setFixtures]=useState([]),[articles,setArticles]=useState([]),[events,setEvents]=useState([]),[ticketTypes,setTicketTypes]=useState([]),[sponsors,setSponsors]=useState([]),[athletes,setAthletes]=useState([]);
 const [dataLoading,setDataLoading]=useState(true),[dataError,setDataError]=useState(""),[dataRefresh,setDataRefresh]=useState(0),[teamLogos,setTeamLogos]=useState([]);
 const retryPublicData=()=>setDataRefresh(v=>v+1);
 useEffect(()=>{let active=true;if(!supabase)return()=>{active=false};const loadTeamLogos=()=>supabase.from("team_logo_registry").select("id,team_key,team_name,aliases,logo_url,storage_path").order("team_name").then(({data,error})=>{if(active&&!error)setTeamLogos(data||[])});loadTeamLogos();const channel=supabase.channel("team-logo-registry-live").on("postgres_changes",{event:"*",schema:"public",table:"team_logo_registry"},loadTeamLogos).subscribe();return()=>{active=false;supabase.removeChannel(channel)}},[dataRefresh]);
 const [user,setUser]=useState(null),[profile,setProfile]=useState(null),[roles,setRoles]=useState([]),[cart,setCart]=useState(()=>{try{return JSON.parse(localStorage.getItem('cut-cart')||'[]')}catch{return []}}),[toast,setToast]=useState('');
 const [authReady,setAuthReady]=useState(!supabase),[showLaunch,setShowLaunch]=useState(true);
 useEffect(()=>{
  let active=true;
  async function loadPublicData(){
   setDataLoading(true);
   try{
    const [s,t,c,p,f,a,e,tt,sp,ath]=await Promise.all([api.sports(),api.teams(),api.competitions(),api.products(),api.fixtures(),api.articles(),api.events(),api.ticketTypes(),api.sponsors(),api.athletes()]);
    if(!active)return;
    if(s.data?.length)setSports(s.data);
    if(!t.error)setTeams(t.data||[]);if(!c.error)setCompetitions(c.data||[]);if(!p.error)setProducts(p.data||[]);if(!f.error)setFixtures(f.data||[]);if(!a.error)setArticles(a.data||[]);if(!e.error)setEvents(e.data||[]);if(!tt.error)setTicketTypes(tt.data||[]);if(!sp.error)setSponsors(sp.data||[]);if(!ath.error)setAthletes(ath.data||[]);
    const failed=[["sport codes",s],["teams",t],["competitions",c],["products",p],["fixtures",f],["news",a],["events",e],["tickets",tt],["sponsors",sp],["athletes",ath]].filter(([,r])=>r.error).map(([label])=>label);
    setDataError(failed.length?"Some CUT Sport information could not load: "+failed.join(", ")+".":"");
   }catch(err){if(active)setDataError("CUT Sport information could not be refreshed. Please try again.");}
   finally{if(active)setDataLoading(false);}
  }
  loadPublicData();
  return()=>{active=false;};
 },[dataRefresh]);
 useEffect(()=>{localStorage.setItem('cut-cart',JSON.stringify(cart))},[cart]);
 useEffect(()=>{if(!supabase){setAuthReady(true);return}let active=true;supabase.auth.getSession().then(({data,error})=>{if(!active)return;if(!error)setUser(data.session?.user||null);setAuthReady(true)});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,session)=>{setUser(session?.user||null);setAuthReady(true)});return()=>{active=false;subscription.unsubscribe()}},[]);
 useEffect(()=>{if(!authReady)return;const timer=setTimeout(()=>setShowLaunch(false),3200);return()=>clearTimeout(timer)},[authReady]);
 useEffect(()=>{let active=true;if(!user){setProfile(null);setRoles([]);return()=>{active=false}}setProfile(null);setRoles([]);Promise.all([api.profile(user.id),api.roles(user.id),supabase.from("sport_admin_assignments").select("assignment_role,starts_on,ends_on,is_active").eq("admin_profile_id",user.id).eq("is_active",true)]).then(([p,r,a])=>{if(!active)return;setProfile(p.data||null);const resolvedRoles=(r.data||[]).map(x=>x.role);const today=localDateKey();const hasActiveTeamManagerAssignment=!a.error&&(a.data||[]).some(x=>x.assignment_role==="team_manager"&&x.is_active&&(!x.starts_on||x.starts_on<=today)&&(!x.ends_on||x.ends_on>=today));if(hasActiveTeamManagerAssignment&&!resolvedRoles.includes("team_manager"))resolvedRoles.push("team_manager");setRoles(resolvedRoles)}).catch(()=>{if(active){setProfile(null);setRoles([])}});return()=>{active=false}},[user?.id]);
 const add=p=>{setCart(old=>{const found=old.find(x=>x.id===p.id);return found?old.map(x=>x.id===p.id?{...x,qty:x.qty+1}:x):[...old,{id:p.id,name:p.name,price_cents:p.price_cents,image_url:p.image_url,qty:1}]});setToast('Added to your bag');setTimeout(()=>setToast(''),2200)};
 const common={sports,teams,competitions,products,fixtures,articles,events,ticketTypes,sponsors,athletes,teamLogos,user,profile,roles,cart,setCart,add,dataLoading,dataError,retryPublicData};
 const welcomeName=profile?.full_name||profile?.display_name||user?.user_metadata?.full_name||user?.user_metadata?.name||user?.email?.split("@")[0]||"";
 return <div className="app-shell"><div className="app-frame">{showLaunch&&<div className="cut-launch-screen" role="status" aria-live="polite"><img src="https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/cut-seal.PNG" alt="CUT Sport crest" fetchPriority="high" decoding="sync" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="/icons/cut-sport-crest.png"}}/><p>WELCOME TO CUT SPORT</p><h1 className={welcomeName?"":"welcome-tagline"}>{welcomeName?welcomeName:"Thinking Beyond"}</h1><span>{welcomeName?"Your sporting home.":"The Blues"}</span><RunningIndicator label="CUT Sport loading"/></div>}{dataLoading&&<div className="data-sync-note" role="status"><RunningIndicator label="Refreshing CUT Sport information"/><span>Refreshing the latest CUT Sport information…</span></div>}{dataError&&<div className="data-sync-error" role="alert"><div><b>Some information is unavailable</b><p>{dataError}</p></div><button type="button" onClick={retryPublicData} className="btn secondary">Try again</button></div>}<Routes>
 <Route path="/" element={<Home {...common}/>}/><Route path="/shop" element={<Shop {...common}/>}/><Route path="/shop/:slug" element={<Product {...common}/>}/><Route path="/cart" element={<Cart {...common}/>}/><Route path="/checkout" element={<Checkout cart={cart} setCart={setCart} user={user}/>}/><Route path="/payment/:result" element={<PaymentReturn user={user} result="success" cart={cart} setCart={setCart}/>}/><Route path="/events/:id" element={<EventTickets events={events} ticketTypes={ticketTypes} user={user}/>}/><Route path="/calendar" element={<CalendarPage {...common}/>}/><Route path="/my-team" element={<MyTeam user={user} roles={roles}/>}/><Route path="/sport" element={<Sport {...common}/>}/><Route path="/sport/:slug" element={<Hub {...common}/>}/><Route path="/competitions" element={<PublicCompetitionsDirectory/>}/><Route path="/competitions/:id" element={<PublicCompetitionProfile/>}/><Route path="/news" element={<News {...common}/>}/><Route path="/news/:slug" element={<Story {...common}/>}/><Route path="/sponsors" element={<Sponsors {...common}/>}/><Route path="/profile" element={<Profile {...common}/>}/><Route path="/teams" element={<PublicTeamDirectory teams={teams} teamLogos={teamLogos}/>}/><Route path="/teams/:id" element={<PublicTeamProfile teamLogos={teamLogos}/>}/><Route path="/staff/:id" element={<PublicStaffProfile/>}/><Route path="/players" element={<PlayerDirectory user={user}/>}/><Route path="/players/:id" element={<PlayerProfilePage user={user} roles={roles}/>}/><Route path="/team-hub/:seasonId" element={<TeamHub user={user} roles={roles}/>}/><Route path="/admin/team-seasons" element={<AdminTeamSeasons roles={roles} user={user}/>}/><Route path="/performance" element={<AthletePerformance user={user}/>}/><Route path="/trials" element={<Trials user={user} profile={profile}/>}/><Route path="/admin/recruitment" element={<AdminRecruitment roles={roles} user={user}/>}/><Route path="/admin" element={<AdminDashboard {...common}/>}/><Route path="/admin/meta-social" element={<AdminMetaSocial roles={roles} user={user}/>}/><Route path="/admin/overview" element={<AdminOverview {...common}/>}/><Route path="/admin/content-performance" element={<AdminContentPerformance roles={roles}/>}/><Route path="/admin/media-library" element={<AdminMediaLibrary roles={roles} user={user}/>}/><Route path="/admin/sports" element={<AdminSports roles={roles} user={user} setSports={setSports}/>}/><Route path="/admin/sponsors" element={<AdminSponsors user={user} roles={roles}/>}/><Route path="/admin/products" element={<AdminProducts roles={roles} products={products} setProducts={setProducts}/>}/><Route path="/admin/shop-orders" element={<AdminShopOrders roles={roles}/>}/><Route path="/admin/athletes" element={<AdminAthletes roles={roles} user={user}/>}/><Route path="/admin/player-profiles" element={<AdminPlayerProfiles roles={roles} user={user}/>}/><Route path="/admin/verification" element={<AdminVerificationCentre roles={roles}/>}/><Route path="/admin/rosters" element={<AdminRosters roles={roles} user={user}/>}/><Route path="/admin/teams" element={<AdminTeams roles={roles} user={user}/>}/><Route path="/admin/performance" element={<AdminPerformance roles={roles}/>}/><Route path="/admin/reports" element={<AdminReports roles={roles}/>}/><Route path="/admin/planning" element={<AdminPlanningCentre roles={roles} user={user}/>}/><Route path="/admin/match-statistics" element={<AdminMatchStatistics roles={roles} user={user}/>}/><Route path="/admin/international-appearances" element={<AdminInternationalAppearances roles={roles} user={user}/>}/><Route path="/admin/player-awards" element={<AdminPlayerAwards roles={roles} user={user}/>}/><Route path="/admin/competition-honours" element={<AdminCompetitionHonours roles={roles} user={user}/>}/><Route path="/admin/calendar" element={<AdminCalendar roles={roles} sports={sports}/>}/><Route path="/admin/operations" element={<AdminOperations roles={roles} user={user}/>}/><Route path="/admin/approvals" element={<AdminApprovals roles={roles} user={user}/>}/><Route path="/admin/messages" element={<AdminMessages roles={roles} user={user}/>}/><Route path="/messages" element={<AthleteMessages user={user}/>}/><Route path="/admin/ticket-gate" element={<AdminTicketGate roles={roles}/>}/><Route path="/admin/event-reports" element={<AdminEventReports roles={roles}/>}/><Route path="/admin/editorial" element={<AdminEditorial roles={roles} user={user} sports={sports}/>}/><Route path="/notifications" element={<Personal title="Notifications" user={user} kind="notifications"/>}/><Route path="/tickets" element={<Personal title="My tickets" user={user} kind="tickets"/>}/><Route path="/orders" element={<Personal title="My orders" user={user} kind="orders"/>}/><Route path="*" element={<NotFound/>}/>
 </Routes><BottomNav/>{cart.reduce((n,x)=>n+x.qty,0)>0&&<Link className="cart-fab" to="/cart" aria-label="Open shopping bag"><ShoppingBag size={18}/><span>{cart.reduce((n,x)=>n+x.qty,0)}</span></Link>}{toast&&<div className="toast">{toast}</div>}</div></div>;
}
function localDateKey(value=new Date()) { const d=new Date(value); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); }
function MyTeam({user,roles=[]}) {
 const [seasons,setSeasons]=useState([]),[memberships,setMemberships]=useState([]),[hasPlayerProfile,setHasPlayerProfile]=useState(false),[refreshKey,setRefreshKey]=useState(0),[busy,setBusy]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   if(!user?.id||!supabase){setSeasons([]);setMemberships([]);setHasPlayerProfile(false);setBusy(false);return;}
   setBusy(true);setError("");
   const [profiles,athletes,assignments]=await Promise.all([
    supabase.from("player_profiles").select("id").eq("claimed_by",user.id),
    supabase.from("athletes").select("id").eq("profile_id",user.id),
    supabase.from("sport_admin_assignments").select("sport_id,team_id,assignment_role,starts_on,ends_on,is_active").eq("admin_profile_id",user.id).eq("is_active",true)
   ]);
   if(!active)return;
   const failed=[profiles,athletes,assignments].find(x=>x.error);
   if(failed){setError(failed.error.message);setBusy(false);return;}
   const playerIds=(profiles.data||[]).map(x=>x.id);
   let linkedAthletes=athletes.data||[];
   if(playerIds.length){
    const {data:linked,error:linkError}=await supabase.from("athletes").select("id").in("player_profile_id",playerIds);
    if(!active)return;
    if(linkError){setError(linkError.message);setBusy(false);return;}
    linkedAthletes=[...linkedAthletes,...(linked||[])];
   }
   const athleteIds=[...new Set(linkedAthletes.map(x=>x.id))];
   setHasPlayerProfile(Boolean(playerIds.length||athleteIds.length));
   const memberQueries=[];
   if(playerIds.length)memberQueries.push(supabase.from("team_hub_season_members").select("season_id").in("player_profile_id",playerIds).in("membership_status",["selected","retained"]));
   if(athleteIds.length)memberQueries.push(supabase.from("team_hub_season_members").select("season_id").in("athlete_id",athleteIds).in("membership_status",["selected","retained"]));
   const [memberResults,teamMemberships]=await Promise.all([
    Promise.all(memberQueries),
    athleteIds.length
     ?supabase.from("athlete_team_memberships").select("id,team_id,sport_id,position,squad_number,joined_at,teams!athlete_team_memberships_team_sport_fk(id,name,sport_id,sports(name,slug))").in("athlete_id",athleteIds).eq("is_active",true).order("joined_at",{ascending:false})
     :Promise.resolve({data:[],error:null})
   ]);
   if(!active)return;
   const memberFailure=memberResults.find(x=>x.error);
   if(memberFailure||teamMemberships.error){setError(memberFailure?.error?.message||teamMemberships.error?.message||"Your squad information could not be loaded.");setBusy(false);return;}
   const memberSeasonIds=memberResults.flatMap(x=>(x.data||[]).map(row=>row.season_id));
   const today=localDateKey(),staff=(assignments.data||[]).filter(a=>(!a.starts_on||a.starts_on<=today)&&(!a.ends_on||a.ends_on>=today));
   const query=supabase.from("team_hub_seasons").select("id,team_id,sport_id,season_label,status,starts_on,ends_on,team_name_snapshot,team_category_snapshot,sports(name,slug),teams(name)").eq("status","in_progress").order("starts_on",{ascending:false});
   let visibleSeasonIds=[...new Set(memberSeasonIds)];
   const teamIds=[...new Set([...(staff.map(x=>x.team_id)),...(teamMemberships.data||[]).map(x=>x.team_id)].filter(Boolean))];
   const sportIds=[...new Set(staff.filter(x=>!x.team_id).map(x=>x.sport_id).filter(Boolean))];
   const lookups=[];
   if(teamIds.length)lookups.push(supabase.from("team_hub_seasons").select("id").eq("status","in_progress").in("team_id",teamIds));
   for(const sportId of sportIds)lookups.push(supabase.from("team_hub_seasons").select("id").eq("status","in_progress").eq("sport_id",sportId));
   const lookupResults=await Promise.all(lookups);
   if(!active)return;
   const lookupFailure=lookupResults.find(x=>x.error);
   if(lookupFailure){setError(lookupFailure.error.message);setBusy(false);return;}
   visibleSeasonIds.push(...lookupResults.flatMap(x=>(x.data||[]).map(row=>row.id)));
   visibleSeasonIds=[...new Set(visibleSeasonIds)];
   if(!visibleSeasonIds.length){setSeasons([]);setMemberships(teamMemberships.data||[]);setBusy(false);return;}
   const seasonQuery=query.in("id",visibleSeasonIds);
   const {data,error:seasonError}=await seasonQuery;
   if(!active)return;
   if(seasonError){setError(seasonError.message);setBusy(false);return;}
   setSeasons(data||[]);
   setMemberships(teamMemberships.data||[]);
   setBusy(false);
  }
  load();
  return()=>{active=false;};
 },[user?.id,roles.join("|"),refreshKey]);
 return <><Header title="My team"/><main className="page"><div className="page-intro"><span className="eyebrow">CUT SPORT · YOUR SQUAD</span><h1>Your team, in one place.</h1><p>Team announcements, training updates, attendance and squad information from your active team hub.</p></div>
 {!user?<><Empty title="Sign in to see your team" body="Sign in with your CUT Sport account to view a team you have been selected for or assigned to manage."/><Link className="btn primary" to="/profile">Sign in</Link></>:busy?<p className="muted">Checking your active team access…</p>:error?<><p className="form-error">{error}</p><button type="button" className="btn secondary" onClick={()=>setRefreshKey(v=>v+1)}>Try again</button></>:seasons.length||memberships.length?<>
  {seasons.map(s=><article className="event-card my-team-card" key={s.id}><span className="eyebrow">{s.sports?.name||"CUT SPORT"} · ACTIVE SEASON</span><h2>{s.team_name_snapshot||s.teams?.name||"CUT Team"}</h2><p>{s.season_label}{s.team_category_snapshot?" · "+s.team_category_snapshot:""}</p><Link className="btn primary" to={"/team-hub/"+s.id}>Open team hub <ChevronRight size={16}/></Link></article>)}
  {memberships.filter(m=>!seasons.some(s=>s.team_id===m.team_id)).map(m=><article className="event-card my-team-card" key={m.id}><span className="eyebrow">{m.teams?.sports?.name||"CUT SPORT"} · SQUAD MEMBERSHIP</span><h2>{m.teams?.name||"Your team"}</h2><p>{[m.position,m.squad_number?"#"+m.squad_number:null].filter(Boolean).join(" · ")||"Current team membership"}</p><Link className="btn secondary" to={m.teams?.sports?.slug?"/sport/"+m.teams.sports.slug:"/sport"}>Explore this sport <ChevronRight size={16}/></Link></article>)}
 </>:<><Empty title={hasPlayerProfile?"Your squad is not connected yet":"Your team space is not linked yet"} body={hasPlayerProfile?"Your athlete profile is linked, but no current squad membership or active Team Hub is connected yet. Ask your coach or team manager to add you to the current squad.":"Find your existing CUT player profile and request a verified link. Once your coach selects you for a squad, your team hub and updates will appear here."}/><div className="review-actions">{hasPlayerProfile?<><Link className="btn primary" to="/performance">View my performance</Link><Link className="btn secondary" to="/trials">Explore trials</Link></>:<><Link className="btn primary" to="/players">Find my athlete profile</Link><Link className="btn secondary" to="/trials">Explore trials</Link></>}</div></>}
 </main></>;
}
function NotFound() { return <><Header title="Page not found" back/><main className="page"><div className="page-intro"><span className="eyebrow">CUT SPORT · THE BLUES</span><h1>We couldn't find that page.</h1><p>The link may have moved, or the address may be incorrect. Your CUT Sport journey is still here.</p></div><div className="review-actions"><Link className="btn primary" to="/">Back to home</Link><Link className="btn secondary" to="/sport">Explore sport</Link><Link className="btn secondary" to="/calendar">Open calendar</Link></div></main></>; }
function Home({sports,products,fixtures,articles,events,sponsors,user,dataLoading,teamLogos=[]}) {
 const [heroPhoto,setHeroPhoto]=useState("");
 useEffect(()=>{
  let active=true;
  if(!supabase)return;
  supabase.functions.invoke("cut-sport-home-hero").then(({data,error})=>{
   if(active&&!error&&data?.url)setHeroPhoto(data.url);
  });
  return()=>{active=false;};
 },[]);
 const now=Date.now();
 const cutFixtures=fixtures.filter(x=>isCutSportTeamName(x.teams?.name));
 const upcoming=cutFixtures.filter(x=>x.status==='live'||(x.status==='scheduled'&&x.starts_at&&new Date(x.starts_at).getTime()>=now)).sort((a,b)=>new Date(a.starts_at||'9999-12-31')-new Date(b.starts_at||'9999-12-31'));
 const recentResults=cutFixtures.filter(x=>x.status==='completed').sort((a,b)=>new Date(b.starts_at||0)-new Date(a.starts_at||0)).slice(0,2);
 const next=upcoming[0]||null;
 const daysToGo=next?.starts_at?Math.max(0,Math.ceil((new Date(next.starts_at).getTime()-now)/86400000)):null;
 const todayKey=localDateKey();
 const upcomingEvents=events.filter(e=>e.starts_at&&String(e.starts_at).slice(0,10)>=todayKey).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)).slice(0,3);
 
 return <><Header/><main className="page home-matchday">
  <section className="home-match-hero" aria-labelledby="home-match-title">
   <div className="home-hero-photo-slot" style={heroPhoto?{backgroundImage:`url("${heroPhoto}")`,backgroundSize:"cover",backgroundPosition:"center 35%"}:undefined}><span className="home-photo-tag">CUT SPORT · MATCH DAY</span>{!heroPhoto&&<span className="home-photo-request">CUT Sport · Match Day</span>}</div>
   <div className="home-hero-copy"><span className="eyebrow">THE BLUES <i/> MATCH DAY</span><h1 id="home-match-title">ONE UNIVERSITY<br/><em>ONE TEAM</em><br/>ONE BLUE.</h1><p>Every athlete. Every story. Every moment.</p><Link className="btn home-hero-btn" to="/sport">Follow the action <ChevronRight size={18}/></Link></div>
   <div className="home-speed-stripes" aria-hidden="true"><i/><i/><i/></div>
  </section>
  <section className="home-match-panels" aria-label="Matchday information">
   <article className="home-match-panel home-next-fixture"><div className="home-panel-kicker"><CalendarDays size={18}/> NEXT FIXTURE</div>{dataLoading?<div className="home-skeleton home-fixture-skeleton"/>:next?<><div className="home-match-opponent"><span>{next.sports?.name||"CUT SPORT"}</span><div className="home-match-logo-pair"><div><TeamLogo name={next.teams?.name||"CUT"} logos={teamLogos} fallbackUrl={next.teams?.image_url} size={42}/><b>{next.teams?.name||"CUT"}</b></div><small>VS</small><div><TeamLogo name={next.opponent} logos={teamLogos} size={42}/><b>Opponent</b></div></div></div><div className="home-match-meta"><span>{dateLabel(next.starts_at)}</span><span>{next.venue||"Venue TBC"}</span></div><div className="home-countdown"><b>{daysToGo===0?"TODAY":daysToGo===1?"1 DAY":daysToGo+" DAYS"}</b><small>UNTIL MATCH DAY</small></div><Link to="/calendar" className="home-panel-link">Fixture details <ChevronRight size={15}/></Link></>:<div className="home-empty-state"><b>Next match loading.</b><span>No confirmed upcoming fixture is published yet.</span><Link to="/calendar">View fixture calendar <ChevronRight size={14}/></Link></div>}</article>
   <article className="home-match-panel home-latest-result"><div className="home-panel-kicker"><Trophy size={18}/> LATEST RESULT</div>{dataLoading?<div className="home-skeleton home-result-skeleton"/>:recentResults[0]?<><div className="home-result-sport">{recentResults[0].sports?.name||"CUT SPORT"} · FINAL</div><div className="home-scoreboard"><div><TeamLogo name={recentResults[0].teams?.name||"CUT"} logos={teamLogos} fallbackUrl={recentResults[0].teams?.image_url} size={42}/><b>{recentResults[0].teams?.name||"CUT"}</b><strong>{recentResults[0].home_score??"—"}</strong></div><span>–</span><div><TeamLogo name={recentResults[0].opponent} logos={teamLogos} size={42}/><b>Opponent</b><strong>{recentResults[0].away_score??"—"}</strong></div></div><div className="home-match-meta"><span>{dateLabel(recentResults[0].starts_at)}</span><span>Verified result</span></div><Link to="/sport" className="home-panel-link">All results <ChevronRight size={15}/></Link></>:<div className="home-empty-state"><b>No result published yet.</b><span>Confirmed scores will appear here after publication.</span><Link to="/sport">Explore sport <ChevronRight size={14}/></Link></div>}</article>
  </section>
  <Section title="Player profiles" link="/players"><div className="home-sport-grid"><Link className="home-sport-card" to="/players"><span className="home-sport-number">01</span><Users size={22}/><b>Meet our athletes</b><ChevronRight size={16}/></Link></div></Section>
  {user&&<Section title="Your CUT Sport"><div className="personal-quick-grid"><Link to="/my-team"><Users/><b>My team</b><small>Squad & team updates</small></Link><Link to="/notifications"><Bell/><b>Notifications</b><small>Important updates</small></Link><Link to="/performance"><Trophy/><b>My performance</b><small>Stats & achievements</small></Link><Link to="/tickets"><Ticket/><b>My tickets</b><small>Your event passes</small></Link></div></Section>}
  <Section title="Follow the Blues" link="/sport"><div className="home-sport-grid">{sports.map((s,i)=><Link className="home-sport-card" to={'/sport/'+s.slug} key={s.id}><span className="home-sport-number">{String(i+1).padStart(2,'0')}</span><SportCodeIcon sport={s} size={72} className="home-sport-art"/><b>{s.name}</b><ChevronRight className="home-sport-arrow" size={16}/></Link>)}</div></Section>
  <Section title="Latest stories" link="/news">{dataLoading?<div className="home-story-skeletons"><i/><i/></div>:articles.length?articles.slice(0,3).map(a=><StoryCard key={a.id} a={a}/>):<Empty title="No stories published yet" body="News, results and athlete stories will appear here when approved for publication."/>}</Section>
  <SocialFeed limit={4}/>
  <SocialChannels/>
  <Section title="The Heritage Collection" link="/shop">{dataLoading?<div className="home-story-skeletons"><i/><i/></div>:products.length?<div className="catalogue">{products.slice(0,4).map(p=><ProductCard key={p.id} p={p}/>)}</div>:<Empty title="The shop is being stocked" body="Official products will appear when the catalogue is published."/>}</Section>
  <Section title="Upcoming events" link="/calendar">{dataLoading?<div className="home-story-skeletons"><i/><i/></div>:upcomingEvents.length?upcomingEvents.map(e=><Link to={"/events/"+e.id} className="home-event-row" key={e.id}><span className="home-event-date">{new Date(e.starts_at).toLocaleDateString("en-ZA",{day:"2-digit",month:"short",timeZone:"Africa/Johannesburg"})}</span><span><b>{e.title}</b><small>{dateLabel(e.starts_at)} · {e.venue||"Venue TBC"}</small></span><ChevronRight size={17}/></Link>):<Empty title="No published events yet" body="There are currently no published events in the CUT Sport calendar. New events will appear here once an authorised administrator publishes them."/>}</Section>
  <Section title="Our partners" link="/sponsors">{sponsors.length?sponsors.map(s=><div className="sponsor-card" key={s.id}>{s.name}</div>):<p className="muted">Official partner profiles will appear here when published.</p>}</Section>
  <footer className="home-footer"><b>CUT SPORT</b><span>CENTRAL UNIVERSITY OF TECHNOLOGY · FREE STATE</span><small>THE BLUES · ONE CAMPUS. ONE BLUE.</small></footer>
 </main></>;
}
function logoKey(value){return String(value||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
function teamLogoFor(name,logos=[],fallbackUrl=null){const key=logoKey(name);const tokens=String(name||"").toLowerCase().match(/[a-z0-9]+/g)||[];const found=(logos||[]).find(x=>[x.team_name,...(x.aliases||[])].some(label=>{const labelKey=logoKey(label);const labelTokens=String(label||"").toLowerCase().match(/[a-z0-9]+/g)||[];return labelKey===key||(labelTokens.length===1&&tokens.includes(labelTokens[0]));}));return found?.logo_url||fallbackUrl||null;}
function TeamLogo({name,logos=[],fallbackUrl=null,size=48}){const src=teamLogoFor(name,logos,fallbackUrl);return <span className="team-logo-frame" style={{width:size,height:size}}>{src?<img src={src} alt={name?name+" logo":"Team logo"} loading="lazy" onError={e=>{e.currentTarget.style.visibility="hidden"}}/>:<span className="team-logo-placeholder" aria-hidden="true">{String(name||"T").trim().replace(/ +/g," ").split(" ").filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase()}</span>}</span>;}
function Fixture({f,teamLogos=[]}) {const competitionMatch=Boolean(f.home_team||f.away_team);const home=competitionMatch?(f.home_team||"Home"):(f.teams?.name||"CUT");const away=competitionMatch?(f.away_team||"Away"):(f.opponent||"Opponent");const status=f.match_status||f.status;const completed=["completed","official"].includes(String(status||"").toLowerCase());return <div className="fixture-card"><div className="fixture-meta"><span>{f.sports?.name||"CUT Sport"}</span><span>{completed?"Final":status||"Scheduled"}</span></div><div className="fixture-teams"><div className="fixture-team-side"><TeamLogo name={home} logos={teamLogos} fallbackUrl={competitionMatch?null:f.teams?.image_url}/><b>{home}</b></div><strong>{completed&&f.home_score!=null&&f.away_score!=null?String(f.home_score)+" – "+String(f.away_score):"VS"}</strong><div className="fixture-team-side"><TeamLogo name={away} logos={teamLogos}/><b>{away}</b></div></div><div className="fixture-foot"><span><CalendarDays size={14}/>{dateLabel(f.starts_at)}</span><span><MapPin size={14}/>{f.venue||"Venue TBC"}</span></div></div>}
function ProductCard({p}) {return <Link to={'/shop/'+p.slug} className="product-card"><div className="product-image">{p.image_url?<img src={p.image_url} alt={p.name}/>:<ShoppingBag/>}</div><b>{p.name}</b><span>{money(p.price_cents)}</span></Link>}
function StoryCard({a}) {return <Link to={'/news/'+a.slug} className="story-card">{a.cover_image_url&&<img src={a.cover_image_url} alt=""/>}<div><small>{a.sports?.name||'CUT SPORT'} · {dateLabel(a.published_at)}</small><b>{a.title}</b><p>{a.excerpt}</p></div></Link>}

function SocialFeed({limit=6}){
 const [posts,setPosts]=useState([]),[busy,setBusy]=useState(true);
 useEffect(()=>{let active=true;if(!supabase){setBusy(false);return()=>{active=false};}
  supabase.from("social_feed_posts").select("id,platform,account_name,caption,media_type,media_url,thumbnail_url,permalink,published_at").eq("is_published",true).order("published_at",{ascending:false}).limit(limit).then(({data,error})=>{if(!active)return;setPosts(error?[]:data||[]);setBusy(false);});
  return()=>{active=false};
 },[limit]);
 if(busy||!posts.length)return null;
 return <Section title="From our social channels"><div className="home-story-grid">{posts.map(post=><a className="story-card" key={post.platform+post.id} href={post.permalink} target="_blank" rel="noopener noreferrer" style={{display:"block",color:"inherit",textDecoration:"none"}}>{(post.media_url||post.thumbnail_url)&&<img src={post.media_url||post.thumbnail_url} alt="" loading="lazy" style={{width:"100%",aspectRatio:"16/9",objectFit:"cover"}}/>}<div><small>{post.platform.toUpperCase()} · {post.account_name} · {post.published_at?dateLabel(post.published_at):"Official update"}</small><b>{post.caption?.slice(0,180)||"View the original CUT Sport post"}</b><p>View original post ↗</p></div></a>)}</div></Section>;
}

function SocialChannels(){return <section className="section"><div className="section-head"><h2>Follow the Blues</h2></div><div className="social-channel-grid" style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10}}><a className="social-channel-card" href="https://www.instagram.com/sport_at_cut/" target="_blank" rel="noopener noreferrer" style={{display:"grid",gap:6,padding:15,border:"1px solid #e7edf5",borderRadius:14,background:"#f8faff"}}><small style={{fontWeight:800,letterSpacing:1.2,color:"#1F5FBF"}}>INSTAGRAM</small><b>@sport_at_cut</b><span style={{fontSize:12,color:"#64748b"}}>Photos, reels and stories from CUT Sport</span></a><a className="social-channel-card" href="https://www.facebook.com/people/CUT-Sport/61550285513409/" target="_blank" rel="noopener noreferrer" style={{display:"grid",gap:6,padding:15,border:"1px solid #e7edf5",borderRadius:14,background:"#f8faff"}}><small style={{fontWeight:800,letterSpacing:1.2,color:"#1F5FBF"}}>FACEBOOK</small><b>CUT Sport</b><span style={{fontSize:12,color:"#64748b"}}>News, announcements and community updates</span></a></div></section>}
function Shop({products}) {return <><Header title="Heritage Collection"/><main className="page"><h1>Shop CUT Sport.</h1>{products.length?<div className="catalogue">{products.map(p=><ProductCard key={p.id} p={p}/>)}</div>:<Empty title="The shop is being stocked" body="Products will appear when the official catalogue is published."/>}</main></>}
function Product({products,add}) {const {slug}=useParams();const p=products.find(x=>x.slug===slug);return <><Header title="Product" back/><main className="page">{p?<div className="product-detail">{p.image_url&&<img src={p.image_url} alt={p.name}/>}<h1>{p.name}</h1><h2>{money(p.price_cents)}</h2><p>{p.description}</p><button className="btn primary" onClick={()=>add(p)}>Add to bag</button></div>:<Empty title="Product not found" body="This product is not currently available."/>}</main></>}
function Cart({cart,setCart}) {const total=cart.reduce((n,x)=>n+x.price_cents*x.qty,0);return <><Header title="Your bag" back/><main className="page"><h1>Shopping bag</h1>{cart.length?cart.map(x=><div className="cart-row" key={x.id}><b>{x.name}</b><span>{money(x.price_cents)} × {x.qty}</span><button onClick={()=>setCart(c=>c.map(y=>y.id===x.id?{...y,qty:y.qty-1}:y).filter(y=>y.qty>0))}>−</button><button onClick={()=>setCart(c=>c.map(y=>y.id===x.id?{...y,qty:y.qty+1}:y))}>+</button></div>):<Empty title="Your bag is empty" body="Explore the Heritage Collection to add an item."/>}{cart.length>0&&<><h2>Total {money(total)}</h2><Link className="btn primary" to="/checkout">Continue to checkout</Link></>}</main></>}
function getCheckoutRequestId(key) {
 try {
  const storageKey="cut-checkout-request";
  const saved=JSON.parse(sessionStorage.getItem(storageKey)||"null");
  if(saved?.key===key&&typeof saved.id==="string"&&saved.id)return saved.id;
  const id=crypto.randomUUID();
  sessionStorage.setItem(storageKey,JSON.stringify({key,id}));
  return id;
 } catch {
  return crypto.randomUUID();
 }
}
function Checkout({cart,setCart,user}) {
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const total=cart.reduce((n,x)=>n+x.price_cents*x.qty,0);
 async function pay(){if(!user){setError("Sign in before checkout.");return}if(!cart.length)return;if(!supabase){setError("Payment service is unavailable.");return}setBusy(true);setError("");const {data,error:invokeError}=await supabase.functions.invoke("yoco-checkout",{body:{orderKind:"shop",requestId:getCheckoutRequestId("shop:"+JSON.stringify(cart.map(x=>[x.id,x.qty]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))),lines:cart.map(x=>({product_id:x.id,quantity:x.qty}))}});if(invokeError||data?.error){setError(data?.error||invokeError?.message||"Unable to start checkout.");setBusy(false);return}if(!data?.redirectUrl){setError("Yoco did not return a checkout link.");setBusy(false);return}window.location.assign(data.redirectUrl);}
 return <><Header title="Secure checkout" back/><main className="page"><div className="page-intro"><span className="eyebrow">YOCO SECURE CHECKOUT</span><h1>Review your order.</h1><p>Your payment is handled on Yoco’s secure hosted checkout. CUT Sport never receives or stores your card details.</p></div>{!user?<><Empty title="Sign in to continue" body="Your order will be linked to your CUT Sport account."/><Link className="btn primary" to="/profile">Sign in</Link></>:cart.length? <><Section title="Order summary">{cart.map(x=><div className="cart-row" key={x.id}><b>{x.name}</b><span>{x.qty} × {money(x.price_cents)}</span></div>)}</Section><h2>Total {money(total)}</h2><button className="btn primary" disabled={busy||total<200} onClick={pay}>{busy?"Preparing secure checkout…":"Continue to Yoco"}</button>{total<200&&<p className="muted">Yoco card checkout has a minimum payment of R2.00.</p>}</>:<Empty title="Your bag is empty" body="Add items from the Heritage Collection before checking out."/>}{error&&<p className="form-error">{error}</p>}</main></>;
}
function PaymentReturn({user,result,cart,setCart}) {
 const [params]=useSearchParams(),route=useParams(),[order,setOrder]=useState(null),[error,setError]=useState("");
 const orderNumber=params.get("order");
 useEffect(()=>{
  let active=true,attempts=0,timer=null;
  if(!user||!orderNumber||!supabase){setOrder(null);return}
  const load=async()=>{
   const {data,error}=await supabase.from("orders").select("order_number,status,payment_status,total_cents,currency").eq("user_id",user.id).eq("order_number",orderNumber).maybeSingle();
   if(!active)return;
   if(error)setError(error.message);
   else{
    setOrder(data);
    if(data?.payment_status==="succeeded"){setError("");setCart([]);try{sessionStorage.removeItem("cut-checkout-request")}catch{}return}
   }
   attempts+=1;
   if(active&&attempts<24)timer=setTimeout(load,2500);
  };
  load();
  return()=>{active=false;if(timer)clearTimeout(timer)};
 },[user,orderNumber,setCart]);
 const paid=order?.payment_status==="succeeded";
 return <><Header title="Payment status" back/><main className="page"><div className="page-intro"><span className="eyebrow">YOCO PAYMENT</span><h1>{paid?"Payment confirmed":(route.result||result)==="cancelled"?"Checkout cancelled":(route.result||result)==="failed"?"Payment not completed":"Confirming your payment"}</h1><p>{paid?"Your payment has been verified. Your order is now recorded in CUT Sport.":(route.result||result)==="cancelled"?"You left the Yoco checkout. If you completed payment before returning, allow the secure notification to update your order.":(route.result||result)==="failed"?"The checkout did not complete. If your bank shows a debit, do not pay again until the order status has been checked.":"Yoco sends a signed notification to confirm payment. This return page is not itself proof of payment."}</p></div>{order&&<div className="personal-card"><b>Order {order.order_number}</b><p>{money(order.total_cents)} · {order.payment_status||order.status}</p></div>}{!orderNumber&&<p className="muted">No order reference was supplied.</p>}{error&&<p className="form-error">{error}</p>}<Link className="btn primary" to="/orders">View my orders</Link></main></>;
}
function EventTickets({events,ticketTypes,user}) {
 const {id}=useParams(),nav=useNavigate(),[quantity,setQuantity]=useState(1),[typeId,setTypeId]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const event=events.find(x=>x.id===id),options=ticketTypes.filter(x=>x.event_id===id&&x.quantity_available>0),selected=options.find(x=>x.id===(typeId||options[0]?.id));
 useEffect(()=>{if(options.length&&!options.some(x=>x.id===typeId))setTypeId(options[0].id)},[id,options.map(x=>x.id).join("|")]);
 async function buy(){if(!user){nav("/profile");return}if(!selected||!supabase)return;setBusy(true);setError("");const {data,error:invokeError}=await supabase.functions.invoke("yoco-checkout",{body:{orderKind:"event",requestId:getCheckoutRequestId("event:"+id+":"+selected.id+":"+Number(quantity)),lines:[{ticket_type_id:selected.id,quantity:Number(quantity)}]}});if(invokeError||data?.error){setError(data?.error||invokeError?.message||"Unable to start ticket checkout.");setBusy(false);return}if(data?.redirectUrl)window.location.assign(data.redirectUrl);else{setError("Yoco did not return a checkout link.");setBusy(false)}}
 if(!event)return <><Header title="Event tickets" back/><main className="page"><Empty title="Event not found" body="This event may no longer be available."/></main></>;
 return <><Header title="Event tickets" back/><main className="page"><div className="page-intro"><span className="eyebrow">CUT SPORT · EVENT ACCESS</span><h1>{event.title}</h1><p>{dateLabel(event.starts_at)} · {event.venue||"Venue TBC"}</p></div>{options.length? <div className="form-card"><label>Ticket type<select value={selected?.id||""} onChange={e=>setTypeId(e.target.value)}>{options.map(x=><option key={x.id} value={x.id}>{x.name} · {money(x.price_cents)} · {x.quantity_available} available</option>)}</select></label><label>Quantity<input type="number" min="1" max={Math.min(selected?.max_per_order||1,selected?.quantity_available||1)} value={quantity} onChange={e=>setQuantity(Math.max(1,Math.min(Number(e.target.value)||1,selected?.max_per_order||1,selected?.quantity_available||1)))}/></label><h2>Total {money((selected?.price_cents||0)*quantity)}</h2><button className="btn primary" disabled={busy||!selected} onClick={buy}>{busy?"Preparing Yoco checkout…":"Buy tickets with Yoco"}</button>{error&&<p className="form-error">{error}</p>}</div>:<Empty title="Tickets are not on sale" body="Ticket types will appear here once CUT Sport publishes them."/>}</main></>;
}

function CalendarPage({sports,fixtures,competitions,events}) {
 const [trials,setTrials]=useState([]);
 const [trialError,setTrialError]=useState("");
 const [sportFilter,setSportFilter]=useState("all");
 const [typeFilter,setTypeFilter]=useState("all");
 const [search,setSearch]=useState("");
 const [fromDate,setFromDate]=useState("");
 const [toDate,setToDate]=useState("");
 const [showPast,setShowPast]=useState(false);
 const [busy,setBusy]=useState(true);
 useEffect(()=>{
  let active=true;
  async function loadTrials(){
   if(!supabase){if(active)setBusy(false);return}
   const {data,error}=await supabase.from("recruitment_opportunities")
    .select("id,title,description,venue,starts_at,closes_at,sport_id,team_id,status,sports(name),teams(name)")
    .eq("status","open").order("starts_at",{ascending:true}).limit(100);
   if(!active)return;
   if(error)setTrialError("Open trial dates could not be loaded. Other calendar records remain available.");
   setTrials(data||[]);setBusy(false);
  }
  loadTrials();
  return()=>{active=false};
 },[]);
 const items=[
  ...fixtures.map(f=>({id:"fixture-"+f.id,type:"Fixture",title:(f.teams?.name||"CUT")+" vs Opponent",sportId:f.sport_id,sport:f.sports?.name||"CUT Sport",date:f.starts_at,venue:f.venue,status:f.status,detail:f.status==="completed"?(String(f.home_score??0)+" – "+String(f.away_score??0)):""})),
  ...competitions.map(x=>({id:"competition-"+x.id,type:"Competition",title:x.name,sportId:x.sport_id,sport:sports.find(s=>s.id===x.sport_id)?.name||"CUT Sport",date:x.start_date,endDate:x.end_date,venue:x.venue,status:x.status,detail:x.season||""})),
  ...events.map(x=>({id:"event-"+x.id,type:"Event",title:x.title,sportId:x.sport_id,sport:sports.find(s=>s.id===x.sport_id)?.name||"All sports",date:x.starts_at,endDate:x.ends_at,venue:x.venue,status:"Published",detail:x.ticketed?"Ticketed event":"CUT Sport event"})),
  ...trials.map(x=>({id:"trial-"+x.id,type:"Trial",title:x.title,sportId:x.sport_id,sport:x.sports?.name||"CUT Sport",date:x.starts_at,venue:x.venue,status:"Open",detail:x.teams?.name||"Open recruitment"}))
 ];
 const todayKey=localDateKey();
 const filtered=items.filter(x=>{
  if(!showPast&&x.date&&String(x.date).slice(0,10)<todayKey)return false;
  if(sportFilter!=="all"&&x.sportId!==sportFilter)return false;
  if(typeFilter!=="all"&&x.type!==typeFilter)return false;
  if(fromDate&&(!x.date||String(x.date).slice(0,10)<fromDate))return false;
  if(toDate&&(!x.date||String(x.date).slice(0,10)>toDate))return false;
  const q=search.trim().toLowerCase();
  if(q&&!([x.title,x.sport,x.venue,x.detail].filter(Boolean).join(" ").toLowerCase().includes(q)))return false;
  return true;
 }).sort((a,b)=>{
  if(!a.date&&!b.date)return a.title.localeCompare(b.title);
  if(!a.date)return 1;if(!b.date)return -1;
  return new Date(a.date)-new Date(b.date);
 });
 const counts={Fixture:items.filter(x=>x.type==="Fixture").length,Competition:items.filter(x=>x.type==="Competition").length,Trial:items.filter(x=>x.type==="Trial").length,Event:items.filter(x=>x.type==="Event").length};
 return <><Header title="Central calendar"/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · ALL CODES</span><h1>Every date. Every team.</h1><p>Fixtures, competitions, published events and open trials in one place. Information appears here as it is officially entered and made visible by CUT Sport.</p></div>
  <div className="quick-links calendar-counts"><div><b>{counts.Fixture}</b><small>Fixtures</small></div><div><b>{counts.Competition}</b><small>Competitions</small></div><div><b>{counts.Trial}</b><small>Open trials</small></div><div><b>{counts.Event}</b><small>Events</small></div></div>
  <button type="button" className="btn secondary calendar-history-toggle" onClick={()=>setShowPast(v=>!v)}>{showPast?"Show upcoming only":"Include past and completed activities"}</button>
  <div className="form-card calendar-filters"><h3>Find an activity</h3>
   <label>Search<input type="search" placeholder="Search teams, opponents, venues…" value={search} onChange={e=>setSearch(e.target.value)}/></label>
   <label>Sport code<select value={sportFilter} onChange={e=>setSportFilter(e.target.value)}><option value="all">All sport codes</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>Activity type<select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">All activities</option><option value="Fixture">Fixtures</option><option value="Competition">Competitions</option><option value="Trial">Open trials</option><option value="Event">Events</option></select></label>
   <div className="calendar-date-filters"><label>From<input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)}/></label><label>To<input type="date" min={fromDate||undefined} value={toDate} onChange={e=>setToDate(e.target.value)}/></label></div>
   <button type="button" className="btn secondary" onClick={()=>{setSearch("");setSportFilter("all");setTypeFilter("all");setFromDate("");setToDate("")}}>Clear filters</button>
  </div>
  {trialError&&<p className="muted">{trialError}</p>}
  <Section title={filtered.length+" calendar entries"}>{filtered.length?filtered.map(x=><article className="fixture-card calendar-entry" key={x.id}>
   <div className="fixture-meta"><span>{x.sport}</span><span>{x.type} · {x.status}</span></div>
   <div className="calendar-entry-title"><b>{x.title}</b><small>{x.date?dateLabel(x.date):"Date to be confirmed"}{x.endDate?" – "+dateLabel(x.endDate):""}</small></div>
   {x.detail&&<p className="muted">{x.detail}</p>}
   <div className="fixture-foot"><span><MapPin size={14}/>{x.venue||"Venue to be confirmed"}</span></div>
  </article>):<Empty title="No matching calendar entries" body={busy?"Loading open trials and calendar records…":"Try widening your date range or clearing one of the filters."}/>}</Section>
  <p className="muted">Trial listings show public opportunity details only. Applicant names, applications and coach evaluation notes are not included in this calendar.</p>
 </main></>;
}

function Sport({sports,fixtures,teamLogos=[]}) {
 const now=Date.now();
 const upcoming=fixtures.filter(f=>f.status==='live'||(f.status==='scheduled'&&(!f.starts_at||new Date(f.starts_at).getTime()>=now))).sort((a,b)=>new Date(a.starts_at||'9999-12-31')-new Date(b.starts_at||'9999-12-31')).slice(0,12);
 const results=fixtures.filter(f=>f.status==='completed').sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).slice(0,12);
 return <><Header title="Sport"/><main className="page"><div className="page-intro"><span className="eyebrow">THE BLUES · ALL SPORT CODES</span><h1>Follow the action.</h1><p>Find your sport, check confirmed fixtures and catch up on recent results.</p></div><div className="review-actions"><Link className="btn secondary" to="/competitions">All competitions</Link><Link className="btn secondary" to="/players">Athlete directory</Link><Link className="btn secondary" to="/my-team">My team</Link></div><Section title="Explore sport codes"><div className="sport-grid">{sports.map(s=><Link className="sport-tile" to={'/sport/'+s.slug} key={s.id}><SportCodeIcon sport={s} size={21}/><b>{s.name}</b><ChevronRight/></Link>)}</div></Section><Section title="Upcoming fixtures">{upcoming.length?upcoming.map(f=><Fixture f={f} teamLogos={teamLogos} key={f.id}/>):<Empty title="No upcoming fixtures published" body="Confirmed match schedules will appear here when CUT Sport publishes them."/ >}</Section><Section title="Latest results">{results.length?results.map(f=><Fixture f={f} teamLogos={teamLogos} key={f.id}/>):<Empty title="No verified results yet" body="Completed match scores will appear here after they are confirmed."/ >}</Section></main></>;
}

function PublicCompetitionsDirectory() {
 const [competitions,setCompetitions]=useState([]),[internationalRecords,setInternationalRecords]=useState([]),[playerAwards,setPlayerAwards]=useState([]),[teamWinTotals,setTeamWinTotals]=useState([]),[competitionHonours,setCompetitionHonours]=useState([]);
 const [busy,setBusy]=useState(true),[error,setError]=useState("");
 const [search,setSearch]=useState(""),[sportFilter,setSportFilter]=useState("all"),[seasonFilter,setSeasonFilter]=useState("all");
 const currentYear=new Date().getFullYear(),previousYear=currentYear-1;
 useEffect(()=>{
  let active=true;
  async function load(){
   setBusy(true);setError("");
   if(!supabase){setError("Competition information is temporarily unavailable.");setBusy(false);return;}
   try{
    const [{data,error:queryError},{data:internationalData,error:internationalError},{data:awardData,error:awardError},{data:standingsData,error:standingsError},{data:honoursData,error:honoursError}]=await Promise.all([
     supabase.from("competitions").select("id,name,season,status,start_date,end_date,venue,description,sport_id,sports(name,slug),competition_standings(team_name,won,points,position),competition_squads(id,team_name,squad_label,is_complete,source_url,source_checked_at,notes,competition_match_id,competition_squad_members(id,player_name,squad_number,position,role,is_captain,is_vice_captain,display_order,player_profile_id,player_profiles(id,full_name,display_name))),competition_matches(id,starts_at,home_team,away_team,home_score,away_score,match_status,match_round,group_name,venue),competition_team_statistics(team_name),competition_player_statistics(team_name),teams(name)").order("start_date",{ascending:false,nullsFirst:false}).order("name"),
     supabase.from("player_international_appearances").select("id,player_name,player_profile_id,country,national_team,event_name,season,appearance_date,opponent,caps,source_url,player_profiles(full_name,display_name),sports(name)").eq("approval_status","approved").order("appearance_date",{ascending:false,nullsFirst:false}).limit(100),
     supabase.from("player_awards").select("id,player_name,player_profile_id,award_title,award_category,season,team_name,award_date,source_url,player_profiles(full_name,display_name),sports(name),competitions(name)").eq("approval_status","approved").not("player_profile_id","is",null).order("award_date",{ascending:false,nullsFirst:false}).limit(100),
     supabase.from("competition_standings").select("id,team_name,won,competition_id,competitions!inner(id,name,season,sport_id,sports(name))").order("won",{ascending:false}).limit(1000),
     supabase.from("competition_honours").select("id,competition_id,winning_team,achievement_type,season,source_url,competitions(name,season,sports(name))").eq("approval_status","approved").order("season",{ascending:false}).limit(200)
    ]);
    if(!active)return;
    if(queryError||internationalError||awardError||standingsError||honoursError)setError("Some archive information could not be loaded. Available published records are shown below.");
    const totals=new Map();
    (standingsData||[]).forEach(row=>{
     if(!/(\bCUT\b|Central University of Technology|Central University of FS|Ixias)/i.test(String(row.team_name||"")))return;
     const sport=row.competitions?.sports?.name||"Sport not specified";
     const key=sport+"::"+String(row.team_name||"").trim();
     if(!row.team_name)return;
     const item=totals.get(key)||{team_name:row.team_name,sport,wins:0,seasons:new Set(),competitions:new Set()};
     item.wins+=Number(row.won||0);
     if(row.competitions?.season)item.seasons.add(String(row.competitions.season));
     if(row.competition_id)item.competitions.add(row.competition_id);
     totals.set(key,item);
    });
    setCompetitions(data||[]);setInternationalRecords(internationalData||[]);setPlayerAwards(awardData||[]);setCompetitionHonours(honoursData||[]);
    setTeamWinTotals([...totals.values()].map(x=>({...x,seasons:x.seasons.size,competitions:x.competitions.size})).sort((a,b)=>b.wins-a.wins||a.team_name.localeCompare(b.team_name)));
   }catch(err){
    if(active)setError("Archive information could not be loaded. Please try again.");
   }finally{
    if(active)setBusy(false);
   }
  }
  load();return()=>{active=false;};
 },[]);
 const sports=[...new Map(competitions.filter(c=>c.sports?.name).map(c=>[c.sport_id,{id:c.sport_id,name:c.sports.name}])).values()].sort((a,b)=>a.name.localeCompare(b.name));
 const seasons=[...new Set(competitions.map(c=>c.season).filter(Boolean))].sort((a,b)=>String(b).localeCompare(String(a),undefined,{numeric:true}));
 const term=search.trim().toLowerCase();
 const cutCompetitions=competitions.filter(hasCutSportParticipation);
 const filtered=cutCompetitions.filter(c=>(sportFilter==="all"||c.sport_id===sportFilter)&&(seasonFilter==="all"||c.season===seasonFilter)&&(!term||[c.name,c.season,c.status,c.sports?.name,c.venue].some(v=>String(v||"").toLowerCase().includes(term))));
 const yearOf=c=>{const match=String(c.season||"").match(/^(\d{4})/);return match?Number(match[1]):(c.start_date?new Date(c.start_date).getFullYear():null);};
 const isHeritage=c=>/varsity\s*(netball|football|cup)/i.test(c.name||"");
 const hasRecordedWin=c=>(c.competition_standings||[]).some(row=>Number(row.won||0)>0);
 const recent=filtered.filter(c=>{const year=yearOf(c);return year===currentYear||year===previousYear;}).sort((a,b)=>(yearOf(b)||0)-(yearOf(a)||0)||String(a.name).localeCompare(String(b.name)));
 const heritage=filtered.filter(c=>isHeritage(c)||hasRecordedWin(c)).sort((a,b)=>(yearOf(b)||0)-(yearOf(a)||0)||String(a.name).localeCompare(String(b.name)));
 const heritageOnly=heritage.filter(c=>!recent.some(r=>r.id===c.id));
 const date=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Johannesburg"}).format(new Date(value)):"Date TBC";
 const card=c=><article className="competition-card competition-directory-card" key={c.id}>
  <div className="competition-directory-card-head"><div><small className="eyebrow">{c.sports?.name||"CUT SPORT"}{c.season?" · "+c.season:""}</small><b><Link to={"/competitions/"+c.id}>{c.name}</Link></b></div><span className="competition-directory-status">{c.status||"Listed"}</span></div>
  <p>{c.description||"Explore published competition teams, match results, statistics and standings."}</p>
  <small>{[c.start_date&&date(c.start_date),c.end_date&&date(c.end_date),c.venue].filter(Boolean).join(" – ")||"Dates and venue to be confirmed"}</small>
  {(isHeritage(c)||hasRecordedWin(c))&&<small className="competition-heritage-tag">{isHeritage(c)?"Varsity heritage": "Recorded match wins"}</small>}
  <Link className="competition-directory-open" to={"/competitions/"+c.id}>View season & records <ChevronRight size={15}/></Link>
 </article>;
 return <><Header title="Seasons & heritage" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · SEASON ARCHIVE</span><h1>Our seasons. Our history.</h1><p>Browse the current season and previous year, then explore CUT Sport heritage records, international representation, player honours, recorded match wins and Varsity Netball, Varsity Football and Varsity Cup history. Public browsing is open to everyone — no sign-in required.</p></div>
  <div className="competition-directory-tools">
   <label className="competition-search-label" htmlFor="competition-search">Search seasons & competitions</label>
   <input id="competition-search" className="competition-directory-input" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by competition, sport, season or venue"/>
   <div className="competition-filter-grid">
    <label>Sport<select value={sportFilter} onChange={e=>setSportFilter(e.target.value)}><option value="all">All sports</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label>Season<select value={seasonFilter} onChange={e=>setSeasonFilter(e.target.value)}><option value="all">All visible seasons</option>{seasons.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
   </div>
   <div className="competition-directory-summary"><b>{filtered.length}</b> {filtered.length===1?"record":"records"} available to public visitors</div>
  </div>
  {busy?<p className="muted">Loading current seasons and heritage archive…</p>:<>
   {error&&<div className="data-sync-error" role="alert"><div><b>Some archive information is unavailable</b><p>{error}</p></div><button className="btn secondary" type="button" onClick={()=>window.location.reload()}>Try again</button></div>}
   <Section title={"Current & previous seasons · "+recent.length}>
    <p className="muted">Showing {currentYear} and {previousYear} season records.</p>
    {recent.length?<div className="competition-directory-list">{recent.map(card)}</div>:<Empty title="No recent seasons published" body="Current and previous-year competition records will appear here when published by CUT Sport."/>}
   </Section>
   <Section title={"Heritage & historic seasons · "+heritageOnly.length}>
    <p className="muted">Explore Varsity Netball, Varsity Football, Varsity Cup and older seasons with published standings. Recorded wins are match wins, not automatically competition titles.</p>
    {heritageOnly.length?<div className="competition-directory-list">{heritageOnly.map(card)}</div>:<Empty title="Heritage records are being prepared" body="Older Varsity seasons and historic seasons with recorded wins will appear here."/>}
   </Section>
   <Section title={"Verified team honours & titles · "+competitionHonours.length}>
     <p className="muted">Official competition achievements approved by CUT Sport administrators. Match wins and league standings are not treated as championship titles.</p>
     {competitionHonours.length?<div className="competition-directory-list">{competitionHonours.map(h=><article className="competition-card competition-directory-card" key={h.id}><div className="competition-directory-card-head"><div><small className="eyebrow">{h.competitions?.sports?.name||"CUT SPORT"}{h.season||h.competitions?.season?" · "+(h.season||h.competitions?.season):""}</small><b>{h.winning_team}</b></div><span className="competition-directory-status">{({champion:"Champion",runner_up:"Runner-up",third_place:"Third place",promotion:"Promotion",other:"Honour"})[h.achievement_type]||"Honour"}</span></div><p>{h.competitions?.name||"Competition not recorded"}</p><a href={h.source_url} target="_blank" rel="noreferrer">Official record source</a></article>)}</div>:<Empty title="No verified team titles published yet" body="Official winners will appear here after a CUT Sport administrator submits a sourced record and a super administrator approves it."/>}
    </Section>
    <Section title={"All-time CUT team match wins · "+teamWinTotals.length}>
    <p className="muted">CUT team totals include published team names containing CUT, Central University or Ixias identifiers. Totals are summed from visible competition standings; these are match wins, not confirmed tournament titles. Historical aliases still require institutional verification.</p>
    {teamWinTotals.length?<div className="competition-directory-list">{teamWinTotals.slice(0,30).map((item,index)=><article className="competition-card competition-directory-card" key={item.sport+"-"+item.team_name}>
     <div className="competition-directory-card-head"><div><small className="eyebrow">{item.sport}</small><b>{index+1}. {item.team_name}</b></div><span className="competition-directory-status">{item.wins} wins</span></div>
     <small>{item.competitions} competition records · {item.seasons} seasons represented</small>
    </article>)}</div>:<Empty title="No published win totals yet" body="Team win totals will appear when competition standings containing recorded wins are published."/>}
   </Section>
   <Section title={"International representation · "+internationalRecords.length}>
    <p className="muted">Approved CUT athlete appearances for national teams are shown here. Only verified records linked to public athlete profiles are visible without signing in.</p>
    {internationalRecords.length?<div className="competition-directory-list">{internationalRecords.map(r=><article className="competition-card competition-directory-card" key={r.id}>
     <div className="competition-directory-card-head"><div><small className="eyebrow">{r.sports?.name||"CUT SPORT"}{r.season?" · "+r.season:""}</small><b>{r.player_profiles?.display_name||r.player_profiles?.full_name||r.player_name}</b></div><span className="competition-directory-status">{r.country}</span></div>
     <p>{[r.national_team,r.event_name,r.opponent?"vs "+r.opponent:null,r.caps?r.caps+" cap(s)":null].filter(Boolean).join(" · ")||"International appearance"}</p>
     <small>{r.appearance_date||"Date not recorded"}</small>{r.source_url&&/^https?:\/\//i.test(r.source_url)&&<a className="competition-source-link" href={r.source_url} target="_blank" rel="noreferrer">Verified source ↗</a>}
     {r.player_profile_id&&<Link className="competition-directory-open" to={"/players/"+r.player_profile_id}>View athlete profile <ChevronRight size={15}/></Link>}
    </article>)}</div>:<Empty title="International records are being verified" body="Approved national-team appearances will appear here once the source and public athlete profile have been verified."/>}
   </Section>
   <Section title={"Player awards & honours · "+playerAwards.length}>
    <p className="muted">Approved honours linked to public athlete profiles. Each published award includes its recorded season and source where available.</p>
    {playerAwards.length?<div className="competition-directory-list">{playerAwards.map(a=><article className="competition-card competition-directory-card" key={a.id}>
     <div className="competition-directory-card-head"><div><small className="eyebrow">{a.sports?.name||"CUT SPORT"}{a.season?" · "+a.season:""}</small><b>{a.player_profiles?.display_name||a.player_profiles?.full_name||a.player_name}</b></div><span className="competition-directory-status">Approved</span></div>
     <p>{a.award_title}{a.award_category?" · "+a.award_category:""}</p>
     <small>{[a.team_name,a.competitions?.name,a.award_date].filter(Boolean).join(" · ")||"Award date not recorded"}</small>
     {a.source_url&&/^https?:\/\//i.test(a.source_url)&&<a className="competition-source-link" href={a.source_url} target="_blank" rel="noreferrer">Award source ↗</a>}
     {a.player_profile_id&&<Link className="competition-directory-open" to={"/players/"+a.player_profile_id}>View athlete profile <ChevronRight size={15}/></Link>}
    </article>)}</div>:<Empty title="No approved player awards published yet" body="Player honours will appear here after a sport administrator submits the record, a super administrator approves it, and the athlete profile is public."/>}
   </Section>
   <Section title={"Other publicly available records · "+filtered.filter(c=>!recent.some(r=>r.id===c.id)&&!heritage.some(h=>h.id===c.id)).length}>
    {filtered.filter(c=>!recent.some(r=>r.id===c.id)&&!heritage.some(h=>h.id===c.id)).length?<div className="competition-directory-list">{filtered.filter(c=>!recent.some(r=>r.id===c.id)&&!heritage.some(h=>h.id===c.id)).map(card)}</div>:<p className="muted">No additional records match these filters.</p>}
   </Section>
  </>}
  <div className="review-actions"><Link className="btn secondary" to="/sport">Explore sport codes</Link></div>
  <small className="muted">Only published competition data and approved public records are displayed. Private athlete information and unapproved submissions remain protected.</small>
 </main></>;
}

function HockeyCompetitionData({competition}) {
 const matches=[...(competition.competition_matches||[])].sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
 const scorers=[...(competition.competition_player_statistics||[])].sort((a,b)=>b.total_goals-a.total_goals||a.player_name.localeCompare(b.player_name));
 const teamStats=(competition.competition_team_statistics||[]).find(x=>x.team_name==="Central University of Technology");
 const competitionId=competition.name.includes("Men C")?155:competition.name.includes("Women C")?156:competition.name.includes("Men B")?264:265;
 const base="https://saha.altiusrt.com/competitions/"+competitionId;
 const matchDate=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Africa/Johannesburg"}).format(new Date(value)):"Date TBC";
 return <div className="hockey-data">
  <div className="hockey-source-links"><a href={base+"/matches"} target="_blank" rel="noreferrer">Official SAHA fixtures & results ↗</a><a href={base+"/statistics"} target="_blank" rel="noreferrer">Official SAHA statistics ↗</a></div>
  {teamStats&&<div className="hockey-team-stat"><b>CUT team scoring</b><div><span><strong>{teamStats.field_goals}</strong><small>Field goals</small></span><span><strong>{teamStats.penalty_corner_goals}</strong><small>Penalty corners</small></span><span><strong>{teamStats.penalty_stroke_goals}</strong><small>Penalty strokes</small></span><span><strong>{teamStats.total_goals}</strong><small>Total goals</small></span></div></div>}
  <div className="hockey-data-grid">
   <section className="hockey-data-panel"><h3>CUT fixtures & results</h3>{matches.length?<div className="hockey-match-list">{matches.map(m=><article className="hockey-match-row" key={m.id}><div><b>{m.home_team} <span>vs</span> {m.away_team}</b><small>{matchDate(m.starts_at)} · {m.venue||"Venue TBC"} · {m.match_round||m.group_name||"Match"}</small>{/^\d+$/.test(String(m.source_match_id))&&<a className="hockey-match-report" href={"https://saha.altiusrt.com/matches/"+m.source_match_id} target="_blank" rel="noreferrer">Official match report & statistics ↗</a>}</div><strong>{m.home_score} – {m.away_score}</strong></article>)}</div>:<p className="muted">No verified CUT matches are available for this competition.</p>}</section>
   <section className="hockey-data-panel"><h3>CUT player goal statistics</h3>{scorers.length?<div className="hockey-scorer-list"><div className="hockey-scorer-head"><span>Player</span><span>FG</span><span>PC</span><span>PS</span><span>G</span></div>{scorers.map(p=><div className="hockey-scorer-row" key={p.id}><b>{p.player_profile_id?<Link to={"/players/"+p.player_profile_id}>{p.player_name}</Link>:p.player_name}<small>{p.squad_number?"#"+p.squad_number:"CUT"}</small></b><span>{p.field_goals}</span><span>{p.penalty_corner_goals}</span><span>{p.penalty_stroke_goals}</span><strong>{p.total_goals}</strong></div>)}</div>:<p className="muted">No player scoring statistics are published for this competition.</p>}</section>
  </div>
  <small className="hockey-data-note">FG = field goals · PC = penalty-corner goals · PS = penalty-stroke goals · G = total goals. Data sourced from SAHA AltiusRT.</small>
 </div>;
}
async function recordCutReportExport(entry){
 if(!supabase)return;
 try{
  const {data:{user:actor}}=await supabase.auth.getUser();
  if(!actor?.id)return;
  const {error}=await supabase.from("report_export_history").insert({created_by:actor.id,report_type:entry.report_type,report_title:String(entry.report_title||"CUT Sport report").slice(0,180),scope_label:entry.scope_label?String(entry.scope_label).slice(0,180):null,season_id:entry.season_id||null,period_start:entry.period_start||null,period_end:entry.period_end||null,output_format:entry.output_format||"pdf",export_action:entry.export_action||"print_dialog_opened"});
  if(error)console.warn("CUT report history was not recorded:",error.message);
 }catch(error){console.warn("CUT report history was not recorded:",error?.message||error);}
}
function openCutPrintableReport(title,subtitle,content,landscape=false,history={}){
 const win=window.open("","_blank");
 if(!win)return false;
 const safeTitle=String(title||"CUT Sport report").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 win.document.open();win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+safeTitle+'</title><style>*{box-sizing:border-box}body{font:13px Arial,sans-serif;color:#17233a;margin:0;background:#eef2f7}.toolbar{padding:14px;text-align:center;background:#102d57;color:white}.toolbar button{border:0;border-radius:6px;padding:10px 18px;font-weight:700;background:#f5c542;color:#102d57;cursor:pointer}.sheet{max-width:1000px;margin:22px auto;background:white;padding:36px;box-shadow:0 4px 24px #17233a20}.brand{border-bottom:6px solid #f5c542;padding-bottom:16px;margin-bottom:22px}.brand b{font-size:24px;letter-spacing:1px;color:#123766}.brand small{display:block;color:#52647e;margin-top:5px}.eyebrow{color:#b32736;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase}h1{font-size:25px;margin:7px 0}h2,h3{color:#123766}h2{font-size:17px;border-bottom:1px solid #d9e0e9;padding-bottom:7px;margin:24px 0 12px}p{line-height:1.45}table{width:100%;border-collapse:collapse;font-size:11px}th,td{text-align:left;padding:8px;border-bottom:1px solid #e4e9f0;vertical-align:top}th{background:#edf2f8}ol,ul{padding-left:24px}li{padding:5px 0;border-bottom:1px solid #e8edf3}.muted{color:#64748b}.foot{border-top:1px solid #d9e0e9;margin-top:24px;padding-top:10px;color:#64748b;font-size:10px}@media print{body{background:white}.toolbar{display:none}.sheet{margin:0;max-width:none;padding:10mm;box-shadow:none}h2,h3{break-after:avoid}li,tr{break-inside:avoid}@page{size:A4 '+(landscape?'landscape':'portrait')+';margin:9mm}}</style></head><body><div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button><span style="margin-left:10px;font-size:12px">Choose “Save as PDF” in the print destination.</span></div><main class="sheet"><header class="brand"><b>CUT SPORT</b><small>THE BLUES · OFFICIAL TEAM INFORMATION</small></header><div class="eyebrow">'+String(subtitle||"CUT Sport")+'</div><h1>'+safeTitle+'</h1><p class="muted">Generated '+new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"long",year:"numeric"}).format(new Date())+'</p>'+content+'<footer class="foot">CUT Sport · Printed report generated from currently available records. Verify source completeness and latest updates before official distribution.</footer></main></body></html>');win.document.close();recordCutReportExport({...history,report_title:title,output_format:"pdf",export_action:"print_dialog_opened"});return true;
}
function CompetitionSquads({squads=[]}) {
 const cutSquads=squads.filter(squad=>isCutSportTeamName(squad.team_name));
 if(!cutSquads.length)return null;
 return <section className="competition-data-panel competition-squads-panel"><h3>Published CUT team lists</h3>{cutSquads.map(squad=>{
  const members=[...(squad.competition_squad_members||[])].sort((a,b)=>(a.display_order??0)-(b.display_order??0)||String(a.player_name).localeCompare(String(b.player_name)));
  const printContent='<p><b>'+String(squad.team_name||"CUT team")+'</b> · '+String(squad.squad_label||"Competition squad")+' · '+members.length+' listed</p>'+(squad.notes?'<p>'+String(squad.notes)+'</p>':'')+'<ol>'+members.map(m=>'<li><b>'+String(m.player_name||"Player")+'</b> '+(m.squad_number!==null&&m.squad_number!==undefined?'· #'+m.squad_number:'')+' '+[m.position,m.role,m.is_captain?"Captain":null,m.is_vice_captain?"Vice-captain":null].filter(Boolean).join(" · ")+'</li>').join("")+'</ol><p class="muted">'+(squad.is_complete?"Source record marked as a full team sheet.":"Source completeness is not confirmed; this is a squad list, not a confirmed full team sheet.")+'</p>';

  return <article className="competition-squad" key={squad.id}>
   <div className="competition-squad-head"><div><b>{squad.team_name}</b><small>{squad.squad_label||"Competition squad"} · {members.length} listed</small></div><span className={squad.is_complete?"squad-complete":"squad-partial"}>{squad.is_complete?"Full team sheet":"Squad list"}</span></div>
   {squad.notes&&<p>{squad.notes}</p>}<button type="button" className="btn secondary" onClick={()=>{if(!openCutPrintableReport(squad.team_name+" · "+(squad.squad_label||"Team sheet"),"COMPETITION TEAM SHEET",printContent,false,{report_type:"team_sheet",scope_label:squad.team_name||"CUT team"}))window.alert("Allow pop-ups to print this team sheet.");}}>Print / Save team sheet as PDF</button>
   {members.length?<ol className="competition-squad-members">{members.map(member=><li key={member.id}>
    <span className="squad-member-name">{member.player_profile_id?<Link to={"/players/"+member.player_profile_id}>{member.player_name}</Link>:member.player_name}{member.is_captain&&<small>Captain</small>}{member.is_vice_captain&&<small>Vice-captain</small>}</span>
    <span className="squad-member-details">{member.squad_number!==null&&member.squad_number!==undefined?"#"+member.squad_number:""}{member.position||member.role?[member.position,member.role].filter(Boolean).join(" · "):""}</span>
   </li>)}</ol>:<p className="muted">No players have been added to this squad record yet.</p>}
   {squad.source_url&&<a className="competition-source-link" href={squad.source_url} target="_blank" rel="noreferrer">Team sheet source</a>}
  </article>;
 })}<small className="competition-source-note">Full team sheet labels are used only when the source-backed squad record is explicitly marked complete. Other lists are not presented as complete.</small></section>;
}
function CompetitionData({competition,sport}) {
 const matches=[...(competition.competition_matches||[])].filter(x=>isCutSportTeamName(x.home_team)||isCutSportTeamName(x.away_team)).sort((a,b)=>new Date(a.starts_at||a.statistics?.match_date||"9999-12-31")-new Date(b.starts_at||b.statistics?.match_date||"9999-12-31"));
 const teamStats=(competition.competition_team_statistics||[]).filter(x=>isCutSportTeamName(x.team_name));
 const playerStats=(competition.competition_player_statistics||[]).filter(x=>isCutSportTeamName(x.team_name));
 const fmtDate=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Johannesburg"}).format(new Date(value)):"Date TBC";
 const matchDateLabel=m=>fmtDate(m.starts_at||m.statistics?.match_date);
 const matchScoreLabel=m=>m.statistics?.cut_innings&&m.statistics?.opposition_innings?m.statistics.cut_innings+" – "+m.statistics.opposition_innings:(m.home_score??"—")+" – "+(m.away_score??"—");
 const matchTeamsLabel=m=>(isCutSportTeamName(m.home_team)?m.home_team:"Opponent")+" vs "+(isCutSportTeamName(m.away_team)?m.away_team:"Opponent");
 const metricLabels={wickets:"Wickets",runs:"Runs",batting_average:"Batting average",strike_rate:"Strike rate",economy:"Bowling economy",overs:"Overs",maidens:"Maidens",catches:"Catches",run_outs:"Run-outs",stumpings:"Stumpings",highest_score:"Highest score",not_outs:"Not-outs",tournament_wicket_taker_rank:"Tournament wicket-taker rank",tournament_run_scorer_rank:"Tournament run-scorer rank"};
 const label=k=>metricLabels[k]||String(k).replaceAll("_"," ").replace(/\b\w/g,x=>x.toUpperCase());
 const formatMetricValue=v=>Array.isArray(v)?v.map(formatMetricValue).join(" · "):v&&typeof v==="object"?Object.entries(v).map(([k,val])=>label(k)+": "+formatMetricValue(val)).join("; "):String(v);
 const metricEntries=row=>Object.entries(row.statistics||{}).filter(([k,v])=>k!=="stat_category"&&v!==null&&v!==undefined).map(([k,v])=>[k,formatMetricValue(v)]);
 const statsContent='<h2>Team statistics</h2>'+ (teamStats.length?'<table><thead><tr><th>Team</th><th>Statistics</th></tr></thead><tbody>'+teamStats.map(t=>'<tr><td>'+String(t.team_name||"Team")+'</td><td>'+metricEntries(t).map(([k,v])=>label(k)+": "+v).join(" · ")+'</td></tr>').join("")+'</tbody></table>':'<p>No team statistics available.</p>')+'<h2>Player statistics</h2>'+ (playerStats.length?'<table><thead><tr><th>Player</th><th>Team</th><th>Statistics</th></tr></thead><tbody>'+playerStats.map(p=>'<tr><td>'+String(p.player_name||"Player")+'</td><td>'+String(p.team_name||"CUT")+'</td><td>'+metricEntries(p).map(([k,v])=>label(k)+": "+v).join(" · ")+'</td></tr>').join("")+'</tbody></table>':'<p>No player statistics available.</p>')+'<h2>Fixtures & results</h2>'+ (matches.length?'<table><thead><tr><th>Match</th><th>Date</th><th>Score</th><th>Venue</th></tr></thead><tbody>'+matches.map(m=>'<tr><td>'+matchTeamsLabel(m)+'</td><td>'+matchDateLabel(m)+'</td><td>'+matchScoreLabel(m)+'</td><td>'+String(m.venue||"—")+'</td></tr>').join("")+'</tbody></table>':'<p>No match records available.</p>');

 return <div className="competition-data">
  {(teamStats.length>0||playerStats.length>0||matches.length>0)&&<button type="button" className="btn secondary" onClick={()=>{if(!openCutPrintableReport(competition.name+" · Statistics",[sport,competition.season||""].filter(Boolean).join(" · "),statsContent,true,{report_type:"competition_report",scope_label:competition.name,period_start:competition.start_date||null,period_end:competition.end_date||null}))window.alert("Allow pop-ups to print these statistics.");}}>Print / Save statistics as PDF</button>}
  {matches.length>0&&<section className="competition-data-panel"><h3>Fixtures & results</h3><div className="competition-result-list">{matches.map(m=><article className="competition-result" key={m.id}><div><b>{isCutSportTeamName(m.home_team)?m.home_team:"Opponent"} <span>vs</span> {isCutSportTeamName(m.away_team)?m.away_team:"Opponent"}</b><small>{m.match_round||m.group_name||"Match"} · {matchDateLabel(m)}{m.venue?" · "+m.venue:""}{m.match_status?" · "+m.match_status:""}</small>{metricEntries(m).length>0&&<small className="competition-result-details">{metricEntries(m).map(([k,v])=>label(k)+": "+v).join(" · ")}</small>}{m.source_url&&<a className="competition-source-link" href={m.source_url} target="_blank" rel="noreferrer">Match source</a>}</div><strong>{matchScoreLabel(m)}</strong></article>)}</div></section>}
  {teamStats.length>0&&<section className="competition-data-panel"><h3>Team statistics</h3><div className="competition-stat-grid">{teamStats.map(t=><article key={t.id}><b>{t.team_name}</b>{metricEntries(t).map(([k,v])=><span key={k}><small>{label(k)}</small><strong>{v}</strong></span>)}{t.source_url&&<a className="competition-source-link" href={t.source_url} target="_blank" rel="noreferrer">Statistics source</a>}</article>)}</div></section>}
  {playerStats.length>0&&<section className="competition-data-panel"><h3>{sport==="cricket"?"Cricket player statistics":"Player statistics"}</h3><div className="competition-player-list">{playerStats.map(p=><article key={p.id}><b>{p.player_profile_id?<Link to={"/players/"+p.player_profile_id}>{p.player_name}</Link>:p.player_name}</b><small>{p.team_name}{p.squad_number?" · #"+p.squad_number:""}{p.statistics?.stat_category?" · "+label(p.statistics.stat_category):""}</small>{metricEntries(p).length>0?<div>{metricEntries(p).map(([k,v])=><span key={k}>{label(k)}: <strong>{v}</strong></span>)}</div>:<div><span>Goals: <strong>{p.total_goals}</strong></span></div>}{p.source_url&&<a className="competition-source-link" href={p.source_url} target="_blank" rel="noreferrer">Player source</a>}</article>)}</div></section>}
  <small className="competition-source-note">Competition statistics are displayed as published by the linked source. Player-level figures are shown only where a source provides them.</small>
 </div>;
}
function PublicCompetitionProfile() {
 const {id}=useParams();
 const [competition,setCompetition]=useState(null),[standings,setStandings]=useState([]),[matches,setMatches]=useState([]),[fixtures,setFixtures]=useState([]),[teams,setTeams]=useState([]),[squads,setSquads]=useState([]),[teamStats,setTeamStats]=useState([]),[playerStats,setPlayerStats]=useState([]);
 const [busy,setBusy]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   setBusy(true);setError("");setCompetition(null);setStandings([]);setMatches([]);setFixtures([]);setTeams([]);setSquads([]);setTeamStats([]);setPlayerStats([]);
   if(!supabase){setError("Competition information is temporarily unavailable.");setBusy(false);return;}
   const {data:c,error:ce}=await supabase.from("competitions").select("id,sport_id,name,season,status,start_date,end_date,venue,description,sports(name,slug)").eq("id",id).maybeSingle();
   if(!active)return;
   if(ce||!c){setError(ce?"This competition could not be loaded.":"This competition was not found.");setBusy(false);return;}
   const [st,mt,fx,tm,sq,ts,ps]=await Promise.all([
    supabase.from("competition_standings").select("id,team_name,team_logo_url,group_name,position,played,won,drawn,lost,scored,conceded,points_difference,bonus_points,points,source_url,source_checked_at").eq("competition_id",id).order("group_name").order("position"),
    supabase.from("competition_matches").select("id,starts_at,home_team,away_team,home_score,away_score,match_status,match_round,group_name,venue,source_url,source_checked_at,statistics").eq("competition_id",id).order("starts_at"),
    supabase.from("fixtures").select("id,team_id,opponent,venue,starts_at,status,home_score,away_score,result_summary,source_url,teams(name)").eq("competition_id",id).order("starts_at"),
    supabase.from("teams").select("id,name,category,season,image_url").eq("competition_id",id).eq("is_active",true).order("name"),
    supabase.from("competition_squads").select("id,team_name,squad_label,is_complete,source_url,source_checked_at,notes,competition_squad_members(id,player_name,squad_number,position,role,is_captain,is_vice_captain,display_order)").eq("competition_id",id).order("team_name"),
    supabase.from("competition_team_statistics").select("id,team_name,field_goals,penalty_corner_goals,penalty_stroke_goals,total_goals,source_url,source_checked_at,statistics").eq("competition_id",id).order("team_name"),
    supabase.from("competition_player_statistics").select("id,player_name,team_name,squad_number,field_goals,penalty_corner_goals,penalty_stroke_goals,total_goals,player_profile_id,source_url,source_checked_at,statistics").eq("competition_id",id).order("total_goals",{ascending:false}).order("player_name")
   ]);
   if(!active)return;
   const failed=[st,mt,fx,tm,sq,ts,ps].some(x=>x.error);
   if(failed)setError("Some competition sections could not be loaded. Available published information is shown below.");
   const cutStandings=(st.data||[]).filter(x=>isCutSportTeamName(x.team_name));
   const cutMatches=(mt.data||[]).filter(x=>isCutSportTeamName(x.home_team)||isCutSportTeamName(x.away_team));
   const cutFixtures=(fx.data||[]).filter(x=>isCutSportTeamName(x.teams?.name));
   const cutTeams=(tm.data||[]).filter(x=>isCutSportTeamName(x.name));
   const cutSquads=(sq.data||[]).filter(x=>isCutSportTeamName(x.team_name));
   const cutTeamStats=(ts.data||[]).filter(x=>isCutSportTeamName(x.team_name));
   const cutPlayerStats=(ps.data||[]).filter(x=>isCutSportTeamName(x.team_name));
   if(![cutStandings,cutMatches,cutFixtures,cutTeams,cutSquads,cutTeamStats,cutPlayerStats].some(x=>x.length)){
    setCompetition(null);setError("This competition has no published CUT Sport team participation.");setBusy(false);return;
   }
   setCompetition(c);setStandings(cutStandings);setMatches(cutMatches);setFixtures(cutFixtures);setTeams(cutTeams);setSquads(cutSquads);setTeamStats(cutTeamStats);setPlayerStats(cutPlayerStats);setBusy(false);
  }
  load();return()=>{active=false;};
 },[id]);
 const date=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Johannesburg"}).format(new Date(value)):"Date to be confirmed";
 if(busy)return <><Header title="Competition" back/><main className="page"><p className="muted">Loading competition…</p></main></>;
 if(!competition)return <><Header title="Competition" back/><main className="page"><Empty title="Competition unavailable" body={error||"This competition may no longer be published."}/><Link className="btn secondary" to="/sport">Explore sports</Link></main></>;
 const officialMatches=[...matches].sort((a,b)=>new Date(a.starts_at||"9999-12-31")-new Date(b.starts_at||"9999-12-31"));
 const compData={...competition,competition_matches:officialMatches,competition_team_statistics:teamStats,competition_player_statistics:playerStats};
 const groups=[...new Set(standings.map(x=>x.group_name||"Overall"))];
 return <><Header title={competition.name} back/><main className="page">
  <div className="page-intro"><span className="eyebrow">{competition.sports?.name||"CUT SPORT"} · {competition.season||"Competition"}</span><h1>{competition.name}</h1><p>{competition.description||"Follow published competition information, participating CUT teams, fixtures and results."}</p><p className="muted">{[competition.status,competition.start_date&&date(competition.start_date),competition.end_date&&date(competition.end_date),competition.venue].filter(Boolean).join(" · ")}</p></div>
  <div className="quick-links calendar-counts"><div><b>{standings.length}</b><small>Standing entries</small></div><div><b>{officialMatches.length+fixtures.length}</b><small>Match records</small></div><div><b>{squads.length}</b><small>Published squads</small></div></div>
  {error&&<p className="muted">{error}</p>}
  <Section title={"Participating CUT teams · "+teams.length}>{teams.length?<div className="team-grid">{teams.map(t=><Link className="team-card" to={"/teams/"+t.id} key={t.id}>{t.image_url&&<img src={t.image_url} alt={t.name}/>}<div><b>{t.name}</b><small>{[t.category,t.season].filter(Boolean).join(" · ")||"CUT team"}</small><small>View team profile <ChevronRight size={13}/></small></div></Link>)}</div>:<p className="muted">Team links will appear when active CUT teams are assigned to this competition.</p>}</Section>
  <Section title="Standings">{standings.length?groups.map(group=><div className="competition-log" key={group}><h3>{group}</h3><div className="competition-log-head"><span>Team</span><span>P</span><span>W</span><span>D</span><span>L</span><span>For</span><span>Against</span><span>+/-</span><span>BP</span><span>Pts</span></div>{standings.filter(x=>(x.group_name||"Overall")===group).map(row=><div className="competition-log-row competition-log-row-wide" key={row.id}><span className="competition-log-team"><b>{row.position!=null?row.position+". ":""}{row.team_name}</b></span><span>{row.played??"—"}</span><span>{row.won??"—"}</span><span>{row.drawn??"—"}</span><span>{row.lost??"—"}</span><span>{row.scored??"—"}</span><span>{row.conceded??"—"}</span><span>{row.points_difference??"—"}</span><span>{row.bonus_points??"—"}</span><b>{row.points??"—"}</b></div>)}</div>):<Empty title="No standings published" body="Official standings will appear here when competition administrators publish them."/>}</Section>
  <Section title="Fixtures & results">{officialMatches.length?<CompetitionData competition={compData} sport={competition.sports?.slug||"sport"}/>:fixtures.length?<div className="team-grid">{fixtures.map(f=><article className="team-card" key={f.id}><small>{date(f.starts_at)} · {f.status}</small><b>{f.teams?.name||"CUT"} vs {f.opponent||"Opponent"}</b><strong>{f.status==="completed"?(f.home_score??"—")+" – "+(f.away_score??"—"):"VS"}</strong>{f.venue&&<small>{f.venue}</small>}{f.result_summary&&<small>{f.result_summary}</small>}</article>)}</div>:<Empty title="No fixtures published" body="Competition fixtures will appear here when entered by CUT Sport staff or imported from an official source."/>}</Section>
  {squads.length>0&&<Section title="Published team sheets"><CompetitionSquads squads={squads}/></Section>}
  {officialMatches.length===0&&(teamStats.length>0||playerStats.length>0)&&<Section title="Competition statistics"><CompetitionData competition={compData} sport={competition.sports?.slug||"sport"}/></Section>}
  <div className="review-actions"><Link className="btn secondary" to={competition.sports?.slug?"/sport/"+competition.sports.slug:"/sport"}>Back to {competition.sports?.name||"sport hub"}</Link><Link className="btn secondary" to="/teams">All CUT teams</Link></div>
  <small className="muted">Only information published in the CUT Sport competition records is displayed here.</small>
 </main></>;
}
function SportCodeIcon({sport,size=22,className=""}) {
 const key=String(sport?.slug||sport?.name||"").toLowerCase().trim().replace(/\s*&\s*/g,"-").replace(/\s+/g,"-");
 const art={
 "athletics-cross-country":<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 76Q48 40 92 76M4 86Q48 50 92 86"/></g><g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><circle cx="57" cy="17" r="6" fill="currentColor" stroke="none"/><path d="m52 28-12 15 13 7 11-13M47 34l-17-1-7 9m29-14 13-9 9 6M53 50 36 68l-15 2m32-20 16 12 16 1"/></g></>,
 basketball:<><g opacity=".2" stroke="currentColor"><path d="M5 80h86M5 89h86"/></g><circle cx="48" cy="45" r="27" fill="none" stroke="currentColor" strokeWidth="4"/><path d="M21 45h54M48 18c-12 13-12 41 0 54M48 18c12 13 12 41 0 54M29 26q19 19 38 38M67 26Q48 45 29 64" fill="none" stroke="currentColor" strokeWidth="2.5"/></>,
 cheerleading:<><g opacity=".2" stroke="currentColor"><path d="M8 82h80M16 90h64"/></g><g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"><circle cx="48" cy="30" r="6" fill="currentColor" stroke="none"/><path d="m47 39-4 18 13 5M44 45 26 29m29 15 17-18M43 57 27 76m29-14 19 12M26 29l-8-9m8 9-12 1m12-1-3-12m49-4-3 12m3-12 8-8m-8 8 12 2"/></g><g fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="18" cy="20" r="7"/><circle cx="78" cy="14" r="7"/></g></>,
 cricket:<><g opacity=".2" stroke="currentColor"><path d="M12 80h72M18 88h60"/></g><path d="m28 68 28-48q5-5 10 0l-1 8-28 47q-5 5-10 0z" fill="none" stroke="currentColor" strokeWidth="4"/><circle cx="73" cy="55" r="6" fill="none" stroke="currentColor" strokeWidth="3"/><path d="M69 68V42m9 26V42m-4 26V42M64 69h19M18 79h60" fill="none" stroke="currentColor" strokeWidth="2.5"/></>,
 "e-sport":<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 12h12v12H12zM72 12h12v12H72zM12 72h12v12H12zM72 72h12v12H72zM30 12v72M48 12v72M66 12v72M12 30h72M12 48h72M12 66h72"/></g><path d="M27 38q2-8 11-8h21q9 0 11 8l7 23q2 9-6 9-4 0-10-10H36q-6 10-10 10-8 0-6-9z" fill="none" stroke="currentColor" strokeWidth="4"/><path d="M37 43v14m-7-7h14m22-4h.1m-7 9h.1" stroke="currentColor" strokeWidth="4" strokeLinecap="round"/></>,
 football:<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><rect x="7" y="13" width="82" height="68"/><path d="M48 13v68M7 34h13v26H7m82-26H76v26h13"/></g><circle cx="48" cy="47" r="17" fill="none" stroke="currentColor" strokeWidth="2" opacity=".5"/><path d="m39 34 9-6 9 6v11l-9 6-9-6zM39 34l-8-4m26 4 8-4m-26 15-8 4m26-4 8 4" fill="none" stroke="currentColor" strokeWidth="3"/></>,
 golf:<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 76q22-20 42 0t38 0M8 86q22-20 42 0t38 0"/></g><path d="M43 70V18l28 9-28 9" fill="none" stroke="currentColor" strokeWidth="3.5"/><path d="M28 72h32" stroke="currentColor" strokeWidth="3"/><circle cx="27" cy="67" r="5" fill="none" stroke="currentColor" strokeWidth="3"/></>,
 hockey:<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 78a40 40 0 0 1 80 0M17 78a31 31 0 0 1 62 0"/></g><path d="m28 20 30 48q5 8 13 3l6-5" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/><circle cx="23" cy="73" r="5" fill="none" stroke="currentColor" strokeWidth="3"/></>,
 netball:<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 15v68M48 15v68M86 15v68M10 49h76"/></g><circle cx="48" cy="48" r="23" fill="none" stroke="currentColor" strokeWidth="3.5"/><path d="M25 48h46M48 25c-10 12-10 34 0 46M48 25c10 12 10 34 0 46" fill="none" stroke="currentColor" strokeWidth="2.2"/><path d="M76 16v45m-7-45h14" stroke="currentColor" strokeWidth="3"/><circle cx="76" cy="9" r="5" fill="none" stroke="currentColor" strokeWidth="2.5"/></>,
 rugby:<><g opacity=".2" stroke="currentColor"><path d="M15 78h66M22 87h52"/></g><path d="M24 51Q31 19 64 27q14 4 8 18-11 30-39 25Q18 67 24 51z" fill="none" stroke="currentColor" strokeWidth="4" transform="rotate(-20 48 49)"/><path d="m37 42 23 14M21 17v38m54-38v38M21 18h54" fill="none" stroke="currentColor" strokeWidth="2.8"/></>,
 volleyball:<><g opacity=".2" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 72h80M8 82h80M12 66v30m14-30v30m14-30v30m14-30v30m14-30v30m14-30v30"/></g><circle cx="48" cy="43" r="27" fill="none" stroke="currentColor" strokeWidth="3.5"/><path d="M48 16q-2 17 17 27M75 43Q56 49 48 70M48 70Q42 51 21 43M21 43q18-4 27-27M29 23q18 14 46 8" fill="none" stroke="currentColor" strokeWidth="2.7"/></>
 };
 const drawing=art[key]||art["football"];
 return <span className={"sport-code-icon "+className} aria-hidden="true"><svg width={size} height={size} viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg">{drawing}</svg></span>;
}
function escapePrint(value) {
 return String(value??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
}
function isCutSportTeamName(value) {
 return /\bCUT\b|Central University of Technology|Central University of FS|\bIxias\b/i.test(String(value||""));
}
function hasCutSportParticipation(competition) {
 const names=[
  ...(competition?.teams||[]).map(x=>x?.name),
  ...(competition?.competition_standings||[]).map(x=>x?.team_name),
  ...(competition?.competition_squads||[]).map(x=>x?.team_name),
  ...(competition?.competition_matches||[]).flatMap(x=>[x?.home_team,x?.away_team]),
  ...(competition?.competition_team_statistics||[]).map(x=>x?.team_name),
  ...(competition?.competition_player_statistics||[]).map(x=>x?.team_name),
  ...(competition?.fixtures||[]).map(x=>x?.teams?.name)
 ];
 return names.some(isCutSportTeamName);
}
function CompetitionSportCard({competition,sport}) {
 const [expanded,setExpanded]=useState(false);
 const standings=[...(competition.competition_standings||[])].filter(x=>isCutSportTeamName(x.team_name)).sort((a,b)=>(a.position??999)-(b.position??999));
 const matches=[...(competition.competition_matches||[])].filter(x=>isCutSportTeamName(x.home_team)||isCutSportTeamName(x.away_team)).sort((a,b)=>new Date(a.starts_at||a.statistics?.match_date||"9999-12-31")-new Date(b.starts_at||b.statistics?.match_date||"9999-12-31"));
 const playerStats=(competition.competition_player_statistics||[]).filter(x=>isCutSportTeamName(x.team_name));
 const teamStats=(competition.competition_team_statistics||[]).filter(x=>isCutSportTeamName(x.team_name));
 const cutSquads=(competition.competition_squads||[]).filter(x=>isCutSportTeamName(x.team_name));
 const cutTeams=(competition.teams||[]).filter(x=>isCutSportTeamName(x.name));
 if(![standings,matches,playerStats,teamStats,cutSquads,cutTeams].some(x=>x.length))return null;
 const fmtDate=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric",timeZone:"Africa/Johannesburg"}).format(new Date(value)):"Date to be confirmed";
 const dateRange=[competition.start_date?fmtDate(competition.start_date):null,competition.end_date?fmtDate(competition.end_date):null].filter(Boolean).join(" – ")||"Dates to be confirmed";
 const cutRows=standings.filter(row=>/\bCUT\b|Central University of Technology|Ixias/i.test(row.team_name||""));
 const cutMatches=matches.filter(m=>/\bCUT\b|Central University of Technology|Ixias/i.test((m.home_team||"")+" "+(m.away_team||"")));
 const played=cutMatches.length||cutRows.reduce((n,row)=>n+Number(row.played||0),0);
 const won=cutMatches.length?cutMatches.filter(m=>{const hs=Number(m.home_score),as=Number(m.away_score);return m.home_score!==null&&m.home_score!==undefined&&m.away_score!==null&&m.away_score!==undefined&&( /\bCUT\b|Central University of Technology|Ixias/i.test(m.home_team||"")?hs>as:as>hs);}).length:cutRows.reduce((n,row)=>n+Number(row.won||0),0);
 const topPerformer=[...playerStats].map(p=>({p,score:Number(p.statistics?.runs??p.statistics?.wickets??p.total_goals??-1)})).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score)[0]?.p;
 const topLabel=topPerformer?topPerformer.player_name:"Not recorded";
 const summaryParts=[];
 if(matches.length)summaryParts.push(matches.length+" published match "+(matches.length===1?"record":"records"));
 if(standings.length)summaryParts.push(standings.length+" standings entries");
 if(playerStats.length)summaryParts.push(playerStats.length+" player statistics records");
 const summary=summaryParts.length?competition.name+" includes "+summaryParts.join(", ")+".":"Official competition records are being prepared.";
 const metricLabels={runs:"Runs",wickets:"Wickets",batting_average:"Batting average",strike_rate:"Strike rate",economy:"Bowling economy",overs:"Overs",maidens:"Maidens",catches:"Catches",run_outs:"Run-outs",stumpings:"Stumpings",highest_score:"Highest score",not_outs:"Not-outs"};
 const label=k=>metricLabels[k]||String(k).replaceAll("_"," ").replace(/\b\w/g,x=>x.toUpperCase());
 const entries=row=>Object.entries(row.statistics||{}).filter(([k,v])=>k!=="stat_category"&&v!==null&&v!==undefined).map(([k,v])=>label(k)+": "+(typeof v==="object"?JSON.stringify(v):String(v)));
 const score=m=>m.statistics?.cut_innings&&m.statistics?.opposition_innings?m.statistics.cut_innings+" – "+m.statistics.opposition_innings:(m.home_score??"—")+" – "+(m.away_score??"—");
 const matchTeamsLabel=m=>(isCutSportTeamName(m.home_team)?m.home_team:"Opponent")+" vs "+(isCutSportTeamName(m.away_team)?m.away_team:"Opponent");
 const safeSummary=escapePrint(competition.description||summary);
 const printable='<p>'+safeSummary+'</p><h2>Competition details</h2><p>'+escapePrint(competition.status||"Status not published")+' · '+escapePrint(dateRange)+' · '+escapePrint(competition.venue||"Venue to be confirmed")+'</p><h2>Highlights</h2><p>Played: '+played+' · Won: '+won+' · Top performer: '+escapePrint(topLabel)+'</p><h2>Competition log</h2>'+(standings.length?'<table><thead><tr><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>For</th><th>Against</th><th>Pts</th></tr></thead><tbody>'+standings.map(r=>'<tr><td>'+escapePrint(r.team_name)+'</td><td>'+escapePrint(r.played??"—")+'</td><td>'+escapePrint(r.won??"—")+'</td><td>'+escapePrint(r.drawn??"—")+'</td><td>'+escapePrint(r.lost??"—")+'</td><td>'+escapePrint(r.scored??"—")+'</td><td>'+escapePrint(r.conceded??"—")+'</td><td>'+escapePrint(r.points??"—")+'</td></tr>').join("")+'</tbody></table>':'<p>No standings published.</p>')+'<h2>Fixtures & results</h2>'+(matches.length?'<table><thead><tr><th>Match</th><th>Score</th><th>Date</th><th>Venue</th></tr></thead><tbody>'+matches.map(m=>'<tr><td>'+escapePrint(matchTeamsLabel(m))+'</td><td>'+escapePrint(score(m))+'</td><td>'+escapePrint(fmtDate(m.starts_at||m.statistics?.match_date))+'</td><td>'+escapePrint(m.venue||"—")+'</td></tr>').join("")+'</tbody></table>':'<p>No match results published.</p>')+(teamStats.length?'<h2>Team statistics</h2><table><tbody>'+teamStats.map(t=>'<tr><td>'+escapePrint(t.team_name)+'</td><td>'+escapePrint(entries(t).join(" · "))+'</td></tr>').join("")+'</tbody></table>':'')+(playerStats.length?'<h2>Player statistics</h2><table><tbody>'+playerStats.map(p=>'<tr><td>'+escapePrint(p.player_name)+'</td><td>'+escapePrint(p.team_name)+'</td><td>'+escapePrint(entries(p).join(" · "))+'</td></tr>').join("")+'</tbody></table>':'');
 const savePdf=()=>{if(!openCutPrintableReport(competition.name+" · "+(competition.season||"Competition"),sport.name+" · COMPETITION REPORT",printable,true,{report_type:"competition_report",scope_label:competition.name,period_start:competition.start_date||null,period_end:competition.end_date||null}))window.alert("Allow pop-ups to save this competition report as a PDF.");};
 return <article className="sport-competition-card">
  <header className="sport-competition-head"><div className="sport-competition-title"><span className="sport-competition-kicker">{competition.season||"Competition"} · {competition.status||"Status not published"}</span><h3><Link to={"/competitions/"+competition.id}>{competition.name}</Link></h3></div><button className="sport-save-pdf" type="button" onClick={savePdf}><FileText size={15}/><span>Save PDF</span></button></header>
  <div className="sport-competition-meta"><span><CalendarDays size={15}/>{dateRange}</span><span><MapPin size={15}/>{competition.venue||"Venue to be confirmed"}</span></div>
  {competition.description&&<p className="sport-competition-description">{competition.description}</p>}
  {cutTeams.length>0&&<div className="sport-competition-teams"><b>Participating CUT teams</b><div>{cutTeams.map(team=><Link to={"/teams/"+team.id} key={team.id}>{team.name}</Link>)}</div></div>}
  <div className="sport-highlight-grid"><div><b>{played||"—"}</b><small>Played</small></div><div><b>{won||"—"}</b><small>Won</small></div><div className="sport-top-performer"><b>{topLabel}</b><small>Top performer</small></div></div>
  <div className="sport-summary"><p>{summary}</p>{expanded&&<p>{competition.description||"Published records include competition standings, match results and player statistics where available. Only source-backed data is displayed."}</p>}<button type="button" onClick={()=>setExpanded(v=>!v)}>{expanded?"Read less":"Read more"}</button></div>
  {competition.competition_squads?.length>0&&<CompetitionSquads squads={competition.competition_squads}/>}
  {standings.length>0&&<section className="sport-log"><h4>Competition log</h4>{[...new Set(standings.map(x=>x.group_name||"Overall"))].map(group=><div className="sport-log-group" key={group}><b>{group}</b><div className="sport-log-head"><span>Team</span><span>P</span><span>W</span><span>D</span><span>L</span><span>Pts</span></div>{standings.filter(x=>(x.group_name||"Overall")===group).map(x=><div className="sport-log-row" key={x.id}><strong>{x.position?x.position+". ":""}{x.team_name}</strong><span>{group==="Final Standing"?"—":x.played??"—"}</span><span>{group==="Final Standing"?"—":x.won??"—"}</span><span>{group==="Final Standing"?"—":x.drawn??"—"}</span><span>{group==="Final Standing"?"—":x.lost??"—"}</span><b>{group==="Final Standing"?"—":x.points??"—"}</b></div>)}</div>)}</section>}
  {matches.length>0&&<section className="sport-match-section"><h4>Fixtures & results</h4>{matches.map(m=>{const hs=Number(m.home_score),as=Number(m.away_score),hasScore=m.home_score!==null&&m.home_score!==undefined&&m.away_score!==null&&m.away_score!==undefined;const cutHome=/\bCUT\b|Central University of Technology|Ixias/i.test(m.home_team||"");const cutAway=/\bCUT\b|Central University of Technology|Ixias/i.test(m.away_team||"");const result=hasScore&&(cutHome||cutAway)?(hs===as?"Draw":((cutHome?hs>as:as>hs)?"Win":"Loss")):"Result";return <article className="sport-match-card" key={m.id}><div className="sport-match-scoreboard"><div><strong>{isCutSportTeamName(m.home_team)?m.home_team:"Opponent"}</strong><b>{m.home_score??(cutHome?m.statistics?.cut_innings:m.statistics?.opposition_innings)??"—"}</b></div><span>VS</span><div><strong>{isCutSportTeamName(m.away_team)?m.away_team:"Opponent"}</strong><b>{m.away_score??(cutAway?m.statistics?.cut_innings:m.statistics?.opposition_innings)??"—"}</b></div></div><div className="sport-match-result"><span className={result.toLowerCase()}>{result}</span><p>{m.match_round||m.group_name||"Competition match"} · {score(m)}</p></div><small className="sport-match-meta"><CalendarDays size={13}/>{fmtDate(m.starts_at||m.statistics?.match_date)}{m.venue?" · "+m.venue:""}</small>{m.source_url&&<a className="sport-match-source" href={m.source_url} target="_blank" rel="noreferrer">Match source</a>}</article>})}</section>}
  {teamStats.length>0&&<section className="sport-extra-data"><h4>Team statistics</h4>{teamStats.map(t=><p key={t.id}><b>{t.team_name}</b> · {entries(t).join(" · ")}</p>)}</section>}
  {playerStats.length>0&&<section className="sport-extra-data"><h4>{sport.slug==="cricket"?"Player statistics":"Athlete statistics"}</h4>{playerStats.map(p=><article key={p.id}><b>{p.player_profile_id?<Link to={"/players/"+p.player_profile_id}>{p.player_name}</Link>:p.player_name}</b><small>{p.team_name}{p.squad_number?" · #"+p.squad_number:""}</small><p>{entries(p).join(" · ")||"No published statistics"}</p>{p.source_url&&<a className="sport-match-source" href={p.source_url} target="_blank" rel="noreferrer">Player source</a>}</article>)}</section>}
 </article>;
}
function Hub({sports,teams,competitions,fixtures,articles,athletes,teamLogos=[]}) {
 const {slug}=useParams();
 const s=sports.find(x=>x.slug===slug);
 const currentYear=new Date().getFullYear();
 const [seasonRows,setSeasonRows]=useState([]);
 const [ussaHockeyAppearanceTotals,setUssaHockeyAppearanceTotals]=useState([]);
 const [leaderboardStats,setLeaderboardStats]=useState([]);
 const [competitionStatData,setCompetitionStatData]=useState([]);
 const [leaderboardAwards,setLeaderboardAwards]=useState([]);
 const [competitionHonours,setCompetitionHonours]=useState([]);
 const [hubBusy,setHubBusy]=useState(false);
 const [hubError,setHubError]=useState("");
 const [refresh,setRefresh]=useState(0);
 useEffect(()=>{
  if(!s?.id||!supabase)return;
  let active=true;
  const load=async()=>{
   setHubBusy(true);setHubError("");
   const [seasonResult,statsResult,awardsResult,competitionStatsResult,honoursResult,hockeyTotalsResult]=await Promise.all([
    supabase.from("sport_season_squad_public").select("season_id,sport_id,team_id,season_label,season_status,starts_on,ends_on,team_name,team_category,member_id,membership_status,position,squad_number,player_profile_id,player_name,athlete_photo_url,approved_profile_photo_path").eq("sport_id",s.id).order("starts_on",{ascending:false,nullsFirst:false}).limit(1000),
    supabase.from("player_match_statistics").select("id,player_name,player_profile_id,match_date,metrics,competition_id,fixture_id,player_profiles(id,full_name,display_name,photo_path,photo_approved_at)").eq("sport_id",s.id).eq("approval_status","approved").gte("match_date",currentYear+"-01-01").lte("match_date",currentYear+"-12-31").not("player_profile_id","is",null).limit(3000),
    supabase.from("player_awards").select("id,player_name,player_profile_id,award_title,award_category,season,award_date,competition_id,player_profiles(id,full_name,display_name,photo_path,photo_approved_at)").eq("sport_id",s.id).eq("approval_status","approved").gte("award_date",currentYear+"-01-01").lte("award_date",currentYear+"-12-31").not("player_profile_id","is",null).limit(1500),
    supabase.from("competition_player_statistics").select("id,competition_id,player_profile_id,player_name,team_name,squad_number,field_goals,penalty_corner_goals,penalty_stroke_goals,total_goals,source_url,source_checked_at,statistics,player_profiles(id,full_name,display_name,photo_path,photo_approved_at),competitions!inner(id,name,season,sport_id)").eq("competitions.sport_id",s.id).eq("competitions.season",String(currentYear)).not("player_profile_id","is",null).limit(1500),
    supabase.from("competition_honours").select("id,competition_id,winning_team,achievement_type,season,approval_status,competitions(name,season,sport_id)").eq("approval_status","approved").limit(500),
    s.slug==="hockey"?supabase.from("player_ussa_hockey_appearance_totals").select("player_profile_id,ussa_hockey_appearances,ussa_hockey_seasons,ussa_hockey_years"):Promise.resolve({data:[],error:null})
   ]);
   if(!active)return;
   const failed=[seasonResult,statsResult,awardsResult,competitionStatsResult,honoursResult,hockeyTotalsResult].filter(x=>x.error);
   if(failed.length)setHubError("Some season or performance information could not be loaded. Please refresh to try again.");
   const groupedSeasons=new Map();
   (seasonResult.data||[]).forEach(row=>{
    const season=groupedSeasons.get(row.season_id)||{id:row.season_id,sport_id:row.sport_id,team_id:row.team_id,season_label:row.season_label,status:row.season_status,starts_on:row.starts_on,ends_on:row.ends_on,team_name_snapshot:row.team_name,team_category_snapshot:row.team_category,teams:{name:row.team_name,category:row.team_category},team_hub_season_members:[]};
    season.team_hub_season_members.push({id:row.member_id,membership_status:row.membership_status,player_name:row.player_name,position:row.position,squad_number:row.squad_number,player_profile_id:row.player_profile_id,athlete_photo_url:row.athlete_photo_url,approved_profile_photo_path:row.approved_profile_photo_path});
    groupedSeasons.set(row.season_id,season);
   });
   setSeasonRows([...groupedSeasons.values()]);
   setUssaHockeyAppearanceTotals(hockeyTotalsResult.data||[]);
   setLeaderboardStats(statsResult.data||[]);
   setCompetitionStatData(competitionStatsResult.data||[]);
   setLeaderboardAwards(awardsResult.data||[]);
   setCompetitionHonours((honoursResult.data||[]).filter(x=>x.competitions?.sport_id===s.id));
   setHubBusy(false);
  };
  load();
  const channel=supabase.channel("sport-hub-live:"+s.id)
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_seasons",filter:"sport_id=eq."+s.id},()=>setRefresh(v=>v+1))
   .on("postgres_changes",{event:"*",schema:"public",table:"player_match_statistics",filter:"sport_id=eq."+s.id},()=>setRefresh(v=>v+1))
   .on("postgres_changes",{event:"*",schema:"public",table:"player_awards",filter:"sport_id=eq."+s.id},()=>setRefresh(v=>v+1))
   .on("postgres_changes",{event:"*",schema:"public",table:"fixtures",filter:"sport_id=eq."+s.id},()=>setRefresh(v=>v+1))
   .on("postgres_changes",{event:"*",schema:"public",table:"competition_matches"},()=>setRefresh(v=>v+1))
   .on("postgres_changes",{event:"*",schema:"public",table:"competition_player_statistics"},()=>setRefresh(v=>v+1))
   .on("postgres_changes",{event:"*",schema:"public",table:"competition_honours"},()=>setRefresh(v=>v+1))
   .subscribe();
  return()=>{active=false;supabase.removeChannel(channel)};
 },[s?.id,refresh,currentYear]);
 const ts=teams.filter(t=>t.sport_id===s?.id&&isCutSportTeamName(t.name));
 const cs=competitions.filter(c=>c.sport_id===s?.id).sort((a,b)=>String(b.season||b.start_date||"").localeCompare(String(a.season||a.start_date||""),undefined,{numeric:true})||a.name.localeCompare(b.name));
 const fs=fixtures.filter(f=>f.sport_id===s?.id&&isCutSportTeamName(f.teams?.name));
 const as=articles.filter(a=>a.sport_id===s?.id);
 const currentOrMostRecent=(()=>{
  const inProgress=seasonRows.filter(x=>x.status==="in_progress");
  const current=inProgress.filter(x=>(x.starts_on&&new Date(x.starts_on).getFullYear()===currentYear)||(x.ends_on&&new Date(x.ends_on).getFullYear()===currentYear)||String(x.season_label||"").includes(String(currentYear)));
  if(current.length)return current;
  const candidates=(inProgress.length?inProgress:seasonRows.filter(x=>x.status!=="draft")).slice().sort((a,b)=>String(b.starts_on||b.created_at||"").localeCompare(String(a.starts_on||a.created_at||"")));
  const latestByTeam=new Map();
  candidates.forEach(x=>{if(!latestByTeam.has(x.team_id))latestByTeam.set(x.team_id,x)});
  return [...latestByTeam.values()];
 })();
 const teamHubMembers=currentOrMostRecent.flatMap(season=>(season.team_hub_season_members||[]).filter(m=>["selected","retained"].includes(m.membership_status)).map(m=>({ ...m, season, team:season.teams })));
 const competitionSeasonYear=comp=>{const match=String(comp.season||"").match(/\d{4}/);return match?Number(match[0]):(comp.start_date?new Date(comp.start_date+"T00:00:00").getFullYear():null)};
 const availableCompetitionYears=cs.map(competitionSeasonYear).filter(Number.isFinite);
 const selectedCompetitionYear=availableCompetitionYears.includes(currentYear)?currentYear:(availableCompetitionYears.length?Math.max(...availableCompetitionYears):null);
 const competitionSquadRows=cs.filter(comp=>selectedCompetitionYear&&competitionSeasonYear(comp)===selectedCompetitionYear).flatMap(comp=>(comp.competition_squads||[]).flatMap(squad=>(squad.competition_squad_members||[]).map(member=>{
  const profile=member.player_profiles||{};
  const athlete=athletes.find(a=>a.player_profile_id===member.player_profile_id);
  return {id:"competition:"+comp.id+":"+member.id,membership_status:"selected",player_profile_id:member.player_profile_id,player_name:profile.display_name||profile.full_name||member.player_name,position:member.position,squad_number:member.squad_number,approved_profile_photo_path:profile.photo_approved_at?profile.photo_path:null,athlete_photo_url:athlete?.photo_url||null,team:{name:squad.team_name},season:{season_label:comp.season||String(selectedCompetitionYear),teams:{name:squad.team_name}},competition_name:comp.name};
 })));
 const uniqueCompetitionPlayers=new Map();
 competitionSquadRows.forEach(member=>{const key=member.player_profile_id||((member.player_name||"").toLowerCase()+"::"+(member.team?.name||""));if(!uniqueCompetitionPlayers.has(key))uniqueCompetitionPlayers.set(key,member)});
 const competitionCurrentMembers=[...uniqueCompetitionPlayers.values()];
 const currentMembersByTeam=new Map();
 competitionCurrentMembers.forEach(member=>currentMembersByTeam.set((member.player_profile_id||member.id)+"::"+(member.team?.name||""),member));
 teamHubMembers.forEach(member=>currentMembersByTeam.set((member.player_profile_id||member.id)+"::"+(member.team?.name||""),member));
 const currentMembers=[...currentMembersByTeam.values()];
 const currentSquadLabel=teamHubMembers.length?(currentOrMostRecent.some(x=>x.status==="in_progress")?"Current season squad":"Most recent season squad"):(competitionCurrentMembers.length?"Current / most recent competition squads":"Current season squad");
 const ussaHockeyAppearanceByPlayer=new Map(ussaHockeyAppearanceTotals.map(row=>[row.player_profile_id,row]));
 const playerIdentity=row=>row.player_profile_id||row.player_profiles?.id||null;
 const displayName=row=>row.player_profiles?.display_name||row.player_profiles?.full_name||row.player_name||"CUT athlete";
 const imageFor=row=>{
  const profile=row.player_profiles;
  if(profile?.photo_path&&profile.photo_approved_at&&supabase)return supabase.storage.from("player-profile-photos").getPublicUrl(profile.photo_path).data.publicUrl;
  const athlete=athletes.find(a=>a.player_profile_id===playerIdentity(row));
  return athlete?.photo_url||null;
 };
 const competitionStatRows=competitionStatData.filter(record=>record.player_profile_id&&record.player_profiles?.id&&record.source_url&&record.source_checked_at).map(record=>{
  const raw=record.statistics||{};
  const metrics=Object.fromEntries(Object.entries(raw).filter(([key,value])=>key!=="player_of_match_awards"&&typeof value==="number"&&Number.isFinite(value)));
  if(raw.goal_total_zero_is_placeholder!==true){
   for(const key of ["field_goals","penalty_corner_goals","penalty_stroke_goals","total_goals"])if(typeof record[key]==="number")metrics[key]=record[key];
  }
  return {...record,metrics,competitionAggregate:true,competition_name:record.competitions?.name};
 });
 const performanceRecords=[...leaderboardStats,...competitionStatRows];
 const competitionMotmAwards=competitionStatRows.flatMap(record=>{
  const count=Number(record.statistics?.player_of_match_awards||0);
  return count>0?[{...record,award_title:"Player of the Match",award_category:"MOTM",count}]:[];
 });
 const metricKeys=[...new Set(performanceRecords.flatMap(r=>Object.entries(r.metrics||{}).filter(([,v])=>typeof v==="number"&&Number.isFinite(v)).map(([k])=>k)))];
 const percentile=(value,values)=>{
  if(values.length<2)return 0.5;
  const below=values.filter(v=>v<value).length, equal=values.filter(v=>v===value).length;
  return (below+(equal-1)/2)/(values.length-1);
 };
 const performance=new Map();
 performanceRecords.forEach(record=>{
  const id=playerIdentity(record);if(!id)return;
  const metricScores=metricKeys.flatMap(key=>{
   const value=record.metrics?.[key];
   if(typeof value!=="number"||!Number.isFinite(value))return [];
   const values=performanceRecords.map(r=>r.metrics?.[key]).filter(v=>typeof v==="number"&&Number.isFinite(v));
   const lowerIsBetter=/(error|turnover|foul|penalt(y|ies) conceded|conceded|missed|lost|against)/i.test(key);
   const rank=percentile(value,values);
   return [(lowerIsBetter?1-rank:rank)*100];
  });
  if(!metricScores.length)return;
  const item=performance.get(id)||{id,name:displayName(record),profile:record.player_profiles,score:0,appearances:0,competitionRecords:0,statScore:0,mvp:0,motm:0,records:0};
  item.score+=metricScores.reduce((a,b)=>a+b,0)/metricScores.length;
  if(record.competitionAggregate)item.competitionRecords++;else item.appearances++;
  item.statScore+=metricScores.reduce((a,b)=>a+b,0)/metricScores.length;item.records++;
  performance.set(id,item);
 });
 [...leaderboardAwards,...competitionMotmAwards].forEach(award=>{
  const id=playerIdentity(award);if(!id)return;
  const label=(String(award.award_title||"")+" "+String(award.award_category||"")).toLowerCase();
  const isMvp=/\bmvp\b|most valuable/.test(label),isMotm=/\bmotm\b|man of the match|player of the match/.test(label);
  if(!isMvp&&!isMotm)return;
  const count=Math.max(1,Number(award.count||1));
  const item=performance.get(id)||{id,name:displayName(award),profile:award.player_profiles,score:0,appearances:0,competitionRecords:0,statScore:0,mvp:0,motm:0,records:0};
  if(isMvp){item.mvp+=count;item.score+=5*count}
  if(isMotm){item.motm+=count;item.score+=3*count}
  performance.set(id,item);
 });
 const topPlayers=[...performance.values()].filter(p=>p.appearances||p.mvp||p.motm).map(p=>({...p,photo:imageFor({player_profile_id:p.id,player_profiles:p.profile})})).sort((a,b)=>b.score-a.score||b.mvp-a.mvp||b.motm-a.motm||b.appearances-a.appearances||a.name.localeCompare(b.name)).slice(0,3);
 const seasonGroups=[...new Map(cs.map(c=>[String(c.season||((c.start_date||"").slice(0,4))||"Season to be confirmed"),String(c.season||((c.start_date||"").slice(0,4))||"Season to be confirmed")])).values()];
 const groupedCompetitions=seasonGroups.map(label=>({label,items:cs.filter(c=>String(c.season||((c.start_date||"").slice(0,4))||"Season to be confirmed")===label)}));
 const dateText=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric"}).format(new Date(value)):"Date TBC";
 return <><main className="sport-hub-page">{s?<><header className="sport-hub-header"><Link to="/sport" aria-label="All sport codes"><ArrowLeft size={18}/></Link><SportCodeIcon sport={s} size={25}/><div><small>CUT SPORT · THE BLUES</small><h1>{s.name}</h1></div></header><section className="sport-hub-intro"><span className="eyebrow">SPORT CODE</span><p>{s.description||"Follow teams, competitions and stories from this CUT Sport code."}</p></section>
 {hubError&&<div className="data-sync-error" role="alert"><p>{hubError}</p><button className="btn secondary" onClick={()=>setRefresh(v=>v+1)}>Refresh</button></div>}
 <section className="sport-hub-section"><div className="sport-hub-section-head"><h2>{currentSquadLabel}</h2><span>{currentMembers.length} players</span></div>
  {hubBusy&&!seasonRows.length?<p className="muted">Loading current season registrations…</p>:currentMembers.length?<><div className="sport-season-squad-meta">{teamHubMembers.length?currentOrMostRecent.map(x=><span key={x.id}>{x.season_label} · {x.teams?.name||x.team_name_snapshot||"CUT team"}</span>):<span>{selectedCompetitionYear||"Latest season"} · {new Set(competitionCurrentMembers.map(x=>x.team?.name).filter(Boolean)).size} teams · {new Set(competitionCurrentMembers.map(x=>x.competition_name).filter(Boolean)).size} competitions</span>}</div><div className="sport-hub-list">{currentMembers.map(m=>{const photo=m.approved_profile_photo_path&&supabase?supabase.storage.from("player-profile-photos").getPublicUrl(m.approved_profile_photo_path).data.publicUrl:m.athlete_photo_url;const id=m.player_profile_id;const name=m.player_name||"CUT athlete";return <Link className="sport-hub-athlete" to={id?"/players/"+id:"/players"} key={m.id}>{photo?<img src={photo} alt={name}/>:<span className="athlete-avatar">{name.slice(0,1)}</span>}<span><b>{name}</b><small>{m.position||"CUT athlete"}{m.squad_number?" · #"+m.squad_number:""}</small><small>{m.team?.name||m.season?.team_name_snapshot||"CUT team"} · {m.membership_status==="retained"?"Retained":"Selected"}</small>{s.slug==="hockey"&&id&&ussaHockeyAppearanceByPlayer.has(id)&&<small className="player-ussa-appearance-count">USSA Hockey · {ussaHockeyAppearanceByPlayer.get(id).ussa_hockey_appearances} appearances · {(ussaHockeyAppearanceByPlayer.get(id).ussa_hockey_years||[]).join(", ")}</small>}</span><ChevronRight size={17}/></Link>})}</div></>:<Empty title="Current squad not published yet" body="The active or most recently submitted season squad will appear here once team registrations are published."/>}
 </section>
 <section className="sport-hub-section"><div className="sport-hub-section-head"><h2>Top performers · {currentYear}</h2><span>Live leaderboard</span></div><p className="sport-leaderboard-note">Each approved match appearance is scored using within-sport metric percentiles; verified MVP awards add 5 points and MOTM awards add 3. Lower-is-better metrics such as errors and turnovers are scored in reverse. Rankings refresh when match results, statistics or awards change.</p>{topPlayers.length?<div className="sport-leaderboard-grid">{[0,1,2].map((rank)=>{const p=topPlayers[rank];return <article className={"sport-leaderboard-card sport-leaderboard-rank-"+(rank+1)} key={p?.id||rank}>{p?<><span className="sport-leaderboard-number">{rank+1}</span>{p.photo?<img src={p.photo} alt={p.name}/>:<span className="sport-leaderboard-avatar">{p.name.slice(0,1)}</span>}<b>{p.name}</b><small>{p.appearances} match records · {p.competitionRecords} competition stat records · {p.mvp} MVP · {p.motm} MOTM</small><strong>{p.score.toFixed(1)} pts</strong><Link to={"/players/"+p.id}>View player profile <ChevronRight size={13}/></Link></>:<><span className="sport-leaderboard-number">{rank+1}</span><span className="sport-leaderboard-avatar">—</span><b>Awaiting verified records</b><small>Player will appear when an approved statistic or award is recorded.</small></>}</article>})}</div>:<Empty title="Leaderboard awaiting verified records" body="Approved match statistics and MVP/MOTM awards will determine the top three players."/>}</section>
 <section className="sport-hub-section"><div className="sport-hub-section-head"><h2>Seasons & competitions</h2><span>{cs.length} competitions</span></div>{groupedCompetitions.length?groupedCompetitions.map(group=><details className="sport-season-tile" key={group.label}><summary><span><small>SEASON</small><b>{group.label}</b><em>{group.items.length} {group.items.length===1?"competition":"competitions"}</em></span><ChevronRight size={19}/></summary><div className="sport-season-competitions">{group.items.map(c=>{const compFixtures=fs.filter(f=>f.competition_id===c.id);const matches=c.competition_matches||[];const squads=c.competition_squads||[];const standings=c.competition_standings||[];const honours=competitionHonours.filter(h=>h.competition_id===c.id);return <details className="sport-competition-tile" key={c.id}><summary><span><small>{c.status||"Competition"} · {c.season||group.label}</small><b>{c.name}</b><em>{[dateText(c.start_date),dateText(c.end_date),c.venue].filter((v,i)=>i===0||c.end_date||c.venue).join(" – ")}</em></span><ChevronRight size={17}/></summary><div className="sport-competition-detail"><p>{c.description||"Competition details and official records."}</p><div className="sport-competition-detail-grid"><div><b>{compFixtures.length+matches.length}</b><small>Fixtures & results</small></div><div><b>{squads.length}</b><small>Team sheets & rosters</small></div><div><b>{honours.length}</b><small>Achievements</small></div></div>
 {compFixtures.length||matches.length?<div className="sport-detail-block"><h4>Fixtures & results</h4>{compFixtures.map(f=><Fixture key={f.id} f={f} teamLogos={teamLogos}/>)}{matches.filter(m=>!compFixtures.some(f=>f.competition_match_id===m.id)).map(m=><div className="sport-detail-match" key={m.id}><Fixture f={m} teamLogos={teamLogos}/>{m.source_url&&<a href={m.source_url} target="_blank" rel="noreferrer">Official source ↗</a>}</div>)}</div>:<div className="sport-detail-block"><h4>Fixtures & results</h4><p className="muted">No fixtures or results published for this competition yet.</p></div>}
 {standings.length?<div className="sport-detail-block"><h4>Standings</h4>{[...standings].sort((a,b)=>String(a.group_name||"").localeCompare(String(b.group_name||""))||Number(a.position||999)-Number(b.position||999)).map(row=><article className="sport-detail-match" key={row.id}><b>{row.position?row.position+". ":""}{row.team_name}</b><small>{[row.group_name,row.played+" P",row.won+" W",row.drawn+" D",row.lost+" L",row.scored+":"+row.conceded,row.points+" pts"].filter(Boolean).join(" · ")}</small></article>)}</div>:null}
 {squads.length?<div className="sport-detail-block"><h4>Team sheets & competition rosters</h4>{squads.map(sq=>{const sheetMatch=matches.find(m=>m.id===sq.competition_match_id);return <div className="sport-detail-squad" key={sq.id}><b>{sq.team_name} · {sq.squad_label||"Official squad"}</b><small>{sheetMatch?"Official match sheet · "+sheetMatch.home_team+" "+(sheetMatch.home_score??"–")+" : "+(sheetMatch.away_score??"–")+" "+sheetMatch.away_team+" · "+dateText(sheetMatch.starts_at):"Competition roster · no match-specific lineup supplied"}</small>{sq.source_url&&<a href={sq.source_url} target="_blank" rel="noreferrer">View source ↗</a>}{(sq.competition_squad_members||[]).sort((a,b)=>(a.display_order||0)-(b.display_order||0)).map(member=><span key={member.id}>{member.player_profiles?.display_name||member.player_profiles?.full_name||member.player_name}{member.squad_number?" · #"+member.squad_number:""}{member.role?" · "+member.role:""}{member.is_captain?" · Captain":member.is_vice_captain?" · Vice-captain":""}</span>)}</div>})}</div>:null}
 {honours.length?<div className="sport-detail-block"><h4>Achievements</h4>{honours.map(h=><p key={h.id}><b>{h.winning_team}</b> · {String(h.achievement_type||"achievement").replaceAll("_"," ")}{h.season?" · "+h.season:""}</p>)}</div>:<div className="sport-detail-block"><h4>Achievements</h4><p className="muted">No approved achievements recorded yet.</p></div>}
 </div></details>})}</div></details>):<Empty title="No competition seasons published" body="Season and competition tiles will appear here as official records are added."/>}</section>
 <section className="sport-hub-section"><div className="sport-hub-section-head"><h2>News & highlights</h2><span>{as.length} stories</span></div>{as.length?as.map(a=><StoryCard key={a.id} a={a}/>):<Empty title="No stories published" body="New stories will appear here."/>}</section></>:<Empty title="Sport code not found" body="Choose a sport from the Sport Updates page."/>}</main></>;
}
function News({articles}) {return <><Header title="Articles & news"/><main className="page"><h1>Stories that move us.</h1>{articles.length?articles.map(a=><StoryCard key={a.id} a={a}/>):<Empty title="No stories published yet" body="The latest CUT Sport news will appear here."/>}<SocialFeed limit={12}/><SocialChannels/></main></>}
function Story({articles}) {const {slug}=useParams();const a=articles.find(x=>x.slug===slug);return <><Header title="Article" back/><main className="page">{a?<article><small>{dateLabel(a.published_at)}</small><h1>{a.title}</h1>{a.cover_image_url&&<img className="article-cover" src={a.cover_image_url} alt=""/>}<p>{a.excerpt}</p><div className="article-body">{a.body}</div></article>:<Empty title="Story not found" body="This story is no longer available."/>}</main></>}
function Sponsors({sponsors}) {return <><Header title="Our sponsors" back/><main className="page"><h1>Stronger together.</h1>{sponsors.length?sponsors.map(s=><div className="sponsor-card" key={s.id}><b>{s.name}</b><p>{s.description}</p>{s.website_url&&<a href={s.website_url} target="_blank" rel="noreferrer">Visit partner</a>}</div>):<Empty title="Partner directory coming soon" body="Official sponsor profiles will be published here."/>}</main></>}


function PublicTeamDirectory({teams=[],teamLogos=[]}) {
 const [search,setSearch]=useState("");
 const [staffProfiles,setStaffProfiles]=useState([]);
 const [staffBusy,setStaffBusy]=useState(true),[staffError,setStaffError]=useState("");
 useEffect(()=>{
  let active=true;
  async function loadStaff(){
   if(!supabase){setStaffBusy(false);return;}
   const {data,error}=await supabase.from("team_staff_profiles")
    .select("id,display_name,role_title,bio,photo_url,photo_path,sport_id,team_id,display_order,sports(name),teams(name)")
    .eq("is_published",true).order("display_order").order("display_name").limit(300);
   if(!active)return;
   if(error)setStaffError(error.message);
   setStaffProfiles(data||[]);setStaffBusy(false);
  }
  loadStaff();return()=>{active=false;};
 },[]);
 const staffPhotoUrl=path=>path&&supabase?.storage.from("player-profile-photos").getPublicUrl(path).data.publicUrl;
 const term=search.trim().toLocaleLowerCase();
 const active=teams.filter(t=>t.is_active!==false&&isCutSportTeamName(t.name));
 const filtered=active.filter(t=>[t.name,t.category,t.season,t.sports?.name,t.coach_name].filter(Boolean).join(" ").toLocaleLowerCase().includes(term));
 const visibleStaff=staffProfiles.filter(p=>(!p.teams?.name||isCutSportTeamName(p.teams.name))&&[p.display_name,p.role_title,p.bio,p.sports?.name,p.teams?.name].filter(Boolean).join(" ").toLocaleLowerCase().includes(term));
 return <><Header title="Teams & staff" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · PUBLIC DIRECTORY</span><h1>Meet the teams<br/><em>behind the Blues.</em></h1><p>Explore CUT Sport teams and the people who lead them. Public information is available to supporters, families, alumni and the wider community.</p></div>
  <label className="player-search">Find a team or staff member<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search sport, team, coach or staff…"/></label>
  <Section title={"CUT Sport teams · "+filtered.length}>{filtered.length?<div className="team-grid">{filtered.map(t=><Link className="team-card" to={"/teams/"+t.id} key={t.id}><TeamLogo name={t.name} logos={teamLogos} fallbackUrl={t.image_url} size={56}/><div><b>{t.name}</b><small>{t.sports?.name||"CUT Sport"}{t.category?" · "+t.category:""}</small>{t.season&&<small>{t.season}</small>}{t.coach_name&&<small>Head coach: {t.coach_name}</small>}<Link to={t.sports?.slug?"/sport/"+t.sports.slug:"/sport"}>Explore sport <ChevronRight size={14}/></Link></div></Link>)}</div>:<Empty title="No matching teams" body="Try another sport or team name."/>}</Section>
  <Section title={"Coaching & technical staff · "+visibleStaff.length}>{staffError&&<p className="form-error">{staffError}</p>}{staffBusy?<p className="muted">Loading verified staff profiles…</p>:visibleStaff.length?<div className="team-grid">{visibleStaff.map(p=><Link className="team-card" to={"/staff/"+p.id} key={p.id}>{(p.photo_path||p.photo_url)&&<img src={p.photo_path?staffPhotoUrl(p.photo_path):p.photo_url} alt={p.display_name}/>}<div><b>{p.display_name}</b><small>{p.role_title}</small><small>{p.sports?.name||"CUT Sport"}{p.teams?.name?" · "+p.teams.name:" · Sport-wide"}</small>{p.bio&&<p className="muted">{p.bio}</p>}</div></Link>)}</div>:<Empty title="Staff profiles are being prepared" body="Official coaching and technical staff details will appear here once CUT Sport has verified and published the information. No private staff contact details are displayed."/>}</Section>
  <p className="muted">Only active teams and published staff information are shown. Player profiles are available in the <Link to="/players">player directory</Link>.</p>
 </main></>;
}



function PublicTeamProfile({teamLogos=[]}) {
 const {id}=useParams();
 const [team,setTeam]=useState(null),[staff,setStaff]=useState([]),[players,setPlayers]=useState([]),[fixtures,setFixtures]=useState([]),[competition,setCompetition]=useState(null),[standings,setStandings]=useState([]);
 const [busy,setBusy]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   setBusy(true);setError("");setTeam(null);setStaff([]);setPlayers([]);setFixtures([]);setCompetition(null);setStandings([]);
   if(!supabase){setError("Team information is temporarily unavailable.");setBusy(false);return;}
   const {data:teamData,error:teamError}=await supabase.from("teams")
    .select("id,sport_id,name,category,season,coach_name,image_url,is_active,competition_id,sports(name,slug)")
    .eq("id",id).eq("is_active",true).maybeSingle();
   if(!active)return;
   if(teamError){setError("This team could not be loaded.");setBusy(false);return;}
   if(!teamData||!isCutSportTeamName(teamData.name)){setBusy(false);return;}
   setTeam(teamData);
   const [staffResult,playerResult,fixtureResult,competitionResult,standingResult]=await Promise.all([
    supabase.from("team_staff_profiles").select("id,display_name,role_title,photo_url,photo_path,bio,display_order")
     .eq("team_id",id).eq("is_published",true).order("display_order").order("display_name").limit(50),
    supabase.from("athletes").select("id,player_profile_id,full_name,preferred_name,position,squad_number,photo_url,bio,is_featured")
     .eq("team_id",id).eq("approval_status","approved").eq("profile_visibility","public")
     .order("is_featured",{ascending:false}).order("squad_number").order("full_name").limit(100),
    supabase.from("fixtures").select("id,opponent,venue,starts_at,status,home_score,away_score,result_summary,competition_id")
     .eq("team_id",id).order("starts_at",{ascending:false}).limit(30),
    teamData.competition_id
     ? supabase.from("competitions").select("id,name,season,status,start_date,end_date").eq("id",teamData.competition_id).maybeSingle()
     : Promise.resolve({data:null,error:null}),
    teamData.competition_id
     ? supabase.from("competition_standings").select("id,team_name,group_name,position,played,won,drawn,lost,scored,conceded,points_difference,bonus_points,points,source_url,source_checked_at").eq("competition_id",teamData.competition_id).order("group_name").order("position")
     : Promise.resolve({data:[],error:null})
   ]);
   if(!active)return;
   if(staffResult.error||playerResult.error||fixtureResult.error||competitionResult.error||standingResult.error)setError("Some team information could not be loaded. The sections that are available are shown below.");
   setStaff(staffResult.data||[]);setPlayers(playerResult.data||[]);setFixtures(fixtureResult.data||[]);
   setCompetition(competitionResult.data||null);setStandings((standingResult.data||[]).filter(row=>isCutSportTeamName(row.team_name)));
   setBusy(false);
  }
  load();return()=>{active=false;};
 },[id]);
 const photo=path=>path&&supabase?.storage.from("player-profile-photos").getPublicUrl(path).data.publicUrl;
 const staffPhoto=p=>p.photo_path?photo(p.photo_path):p.photo_url;
 const date=value=>value?new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(value)):"Date to be confirmed";
 const statusLabel=value=>({scheduled:"Upcoming",live:"Live",completed:"Completed",postponed:"Postponed",cancelled:"Cancelled"}[value]||value||"Fixture");
 if(busy)return <><Header title="Team profile" back/><main className="page"><p className="muted">Loading team profile…</p></main></>;
 if(!team)return <><Header title="Team profile" back/><main className="page"><Empty title="Team not found" body={error||"This team may be inactive or the link may be incorrect."}/><Link className="btn secondary" to="/teams">Back to teams & staff</Link></main></>;
 const upcoming=fixtures.filter(f=>f.status==="scheduled"||f.status==="live").sort((x,y)=>new Date(x.starts_at||0)-new Date(y.starts_at||0));
 const results=fixtures.filter(f=>f.status==="completed").sort((x,y)=>new Date(y.starts_at||0)-new Date(x.starts_at||0));
 const standingGroups=[...new Set(standings.map(row=>row.group_name||"Overall"))];
 const ownStanding=standings.find(row=>{const label=String(row.team_name||"").trim().toLowerCase();const teamLabel=String(team.name||"").trim().toLowerCase();return label===teamLabel||(label==="cut"&&teamLabel.startsWith("cut "));});
 return <><Header title={team.name} back/><main className="page">
  <section className="team-card" style={{padding:0,overflow:"hidden",marginBottom:24}}>
   <div style={{minHeight:150,background:"linear-gradient(120deg,#164A98,#1F5FBF 65%,#2E73D2)",color:"#fff",display:"grid",placeItems:"center",padding:24}}><TeamLogo name={team.name} logos={teamLogos} fallbackUrl={team.image_url} size={104}/></div>
   <div style={{padding:22}}><span className="eyebrow">{team.sports?.name||"CUT Sport"}{team.category?" · "+team.category:""}</span><h1 style={{margin:"8px 0"}}>{team.name}</h1>{team.season&&<p className="muted">Season: {team.season}</p>}{team.coach_name&&<p><b>Head coach:</b> {team.coach_name}</p>}<Link className="btn secondary" to={team.sports?.slug?"/sport/"+team.sports.slug:"/sport"}>Explore sport hub <ChevronRight size={15}/></Link></div>
  </section>
  {error&&<p className="muted">{error}</p>}
  <Section title={"Technical staff · "+staff.length}>
   {staff.length>0 ? (
    <div className="team-grid">
     {staff.map(person => (
      <Link className="team-card" to={"/staff/"+person.id} key={person.id}>
       {staffPhoto(person) ? <img src={staffPhoto(person)} alt={person.display_name}/> : null}
       <div><b>{person.display_name}</b><small>{person.role_title}</small>{person.bio ? <p className="muted">{person.bio}</p> : null}</div>
      </Link>
     ))}
    </div>
   ) : <Empty title="Staff profiles coming soon" body="Published coaches and technical staff assigned to this team will appear here."/>}
  </Section>
  <Section title={"Public player squad · "+players.length}>
   {players.length>0 ? (
    <div className="team-grid">
     {players.map(player => (
      <Link className="team-card" to={player.player_profile_id ? "/players/"+player.player_profile_id : "/players"} key={player.id}>
       {player.photo_url ? <img src={player.photo_url} alt={player.preferred_name||player.full_name}/> : null}
       <div><b>{player.squad_number!=null ? "#"+player.squad_number+" · " : ""}{player.preferred_name||player.full_name}</b><small>{player.position||"Squad member"}</small><small>{player.player_profile_id ? "View player profile" : "Browse player archive"} <ChevronRight size={13}/></small></div>
      </Link>
     ))}
    </div>
   ) : <Empty title="Public squad list coming soon" body="Only approved player profiles marked public are listed here."/>}
  </Section>
  {(competition||standings.length>0)&&<Section title={competition?(competition.name+" · "+(competition.season||team.season||"Season")):"Competition standings"}>
   {competition&&<p className="muted" style={{marginTop:0}}>{[competition.status,competition.start_date&&date(competition.start_date).split(",")[0],competition.end_date&&date(competition.end_date).split(",")[0]].filter(Boolean).join(" · ")}</p>}
   {competition&&<div className="review-actions" style={{margin:"0 0 16px"}}><Link className="btn primary" to={"/competitions/"+competition.id}>View full competition <ChevronRight size={15}/></Link><Link className="btn secondary" to="/competitions">All competitions</Link></div>}
   {ownStanding&&<div className="team-grid" style={{marginBottom:16}}>
    {[["Position",ownStanding.position!=null?"#"+ownStanding.position:"Not ranked"],["Played",ownStanding.played],["Won",ownStanding.won],["Drawn",ownStanding.drawn],["Lost",ownStanding.lost],["Points",ownStanding.points]].map(([label,value])=><div className="team-card" key={label}><small>{label}</small><strong style={{display:"block",fontSize:22,marginTop:5}}>{value??"—"}</strong></div>)}
   </div>}
   {standings.length?standingGroups.map(group=><div className="competition-log" key={group}>
    <h3>{group}</h3>
    <div className="competition-log-head"><span>Team</span><span>P</span><span>W</span><span>D</span><span>L</span><span>For</span><span>Against</span><span>Pts</span></div>
    {standings.filter(row=>(row.group_name||"Overall")===group).map(row=>{
     const label=String(row.team_name||"").trim().toLowerCase(),teamLabel=String(team.name||"").trim().toLowerCase();
     const isCutTeam=label===teamLabel||(label==="cut"&&teamLabel.startsWith("cut "));
     return <div className="competition-log-row competition-log-row-wide" key={row.id} style={isCutTeam?{background:"rgba(245,196,0,.16)",borderRadius:8}:undefined}>
      <span className="competition-log-team"><b>{row.position!=null?row.position+". ":""}{row.team_name}</b></span><span>{row.played??"—"}</span><span>{row.won??"—"}</span><span>{row.drawn??"—"}</span><span>{row.lost??"—"}</span><span>{row.scored??"—"}</span><span>{row.conceded??"—"}</span><b>{row.points??"—"}</b>
     </div>;
    })}
   </div>):<p className="muted">No official standings have been published for this competition yet.</p>}
   {ownStanding?.source_checked_at&&<small className="muted">Standings last checked {date(ownStanding.source_checked_at)}.</small>}
  </Section>}
  {fixtures.length>0&&<Section title="Season snapshot">
   <div className="team-grid" style={{marginBottom:10}}>
    {[["Completed fixtures",results.length],["Upcoming / live",upcoming.length],["Scorecards recorded",results.filter(f=>f.home_score!=null&&f.away_score!=null).length]].map(([label,value])=><div className="team-card" key={label}><small>{label}</small><strong style={{display:"block",fontSize:24,marginTop:5}}>{value}</strong></div>)}
   </div>
   <p className="muted">Counts reflect up to the 30 most recent fixture records loaded for this team. Results are shown as recorded home–away scores; win/loss outcomes are not inferred.</p>
  </Section>}
  <Section title={"Upcoming fixtures · "+upcoming.length}>{upcoming.length?<div className="team-grid">{upcoming.map(f=><article className="team-card" key={f.id}><div><small>{date(f.starts_at)} · {statusLabel(f.status)}</small><div className="team-matchup"><div><TeamLogo name={team.name} logos={teamLogos} fallbackUrl={team.image_url} size={48}/><b>{team.name}</b></div><span>VS</span><div><TeamLogo name={f.opponent} logos={teamLogos} size={48}/><b>Opponent</b></div></div>{f.venue&&<small>{f.venue}</small>}</div></article>)}</div>:<p className="muted">No upcoming fixtures have been published for this team.</p>}</Section>
  <Section title={"Recent results · "+results.length}>{results.length?<div className="team-grid">{results.slice(0,8).map(f=><article className="team-card" key={f.id}><div><small>{date(f.starts_at)} · Completed</small><div className="team-matchup"><div><TeamLogo name={team.name} logos={teamLogos} fallbackUrl={team.image_url} size={48}/><b>{team.name}</b><strong>{f.home_score??"–"}</strong></div><span>–</span><div><TeamLogo name={f.opponent} logos={teamLogos} size={48}/><b>Opponent</b><strong>{f.away_score??"–"}</strong></div></div><small className="muted">Recorded home–away score</small></div></article>)}</div>:<p className="muted">Completed results will appear here when available.</p>}</Section>
  <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>{competition&&<Link className="btn primary" to={"/competitions/"+competition.id}>Explore {competition.name} <ChevronRight size={15}/></Link>}<Link className="btn secondary" to="/teams">All teams</Link><Link className="btn secondary" to="/players">Player directory</Link></div>
  <p className="muted">Team information is public. Player cards include only approved profiles with public visibility; staff cards include only published profiles.</p>
 </main></>;
}

function PublicStaffProfile() {
 const {id}=useParams();
 const [staff,setStaff]=useState(null),[related,setRelated]=useState([]);
 const [busy,setBusy]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   setBusy(true);setError("");setStaff(null);setRelated([]);
   if(!supabase){setBusy(false);setError("Staff profiles are temporarily unavailable.");return;}
   const {data,error}=await supabase.from("team_staff_profiles")
    .select("id,display_name,role_title,bio,photo_url,photo_path,sport_id,team_id,display_order,sports(name,slug),teams(name)")
    .eq("id",id).eq("is_published",true).maybeSingle();
   if(!active)return;
   if(error){setError("This staff profile could not be loaded.");setBusy(false);return;}
   if(!data){setStaff(null);setBusy(false);return;}
   setStaff(data);
   const relatedQuery=supabase.from("team_staff_profiles")
    .select("id,display_name,role_title,photo_url,photo_path,sports(name),teams(name)")
    .eq("is_published",true).neq("id",id).order("display_order").order("display_name").limit(6);
   const scoped=data.team_id?relatedQuery.eq("team_id",data.team_id):relatedQuery.eq("sport_id",data.sport_id);
   const {data:others,error:relatedError}=await scoped;
   if(!active)return;
   if(relatedError)setError("Related staff profiles could not be loaded.");
   else setRelated(others||[]);
   setBusy(false);
  }
  load();return()=>{active=false;};
 },[id]);
 const photo=path=>path&&supabase?.storage.from("player-profile-photos").getPublicUrl(path).data.publicUrl;
 if(busy)return <><Header title="Staff profile" back/><main className="page"><p className="muted">Loading published staff profile…</p></main></>;
 if(error&&!staff)return <><Header title="Staff profile" back/><main className="page"><Empty title="Profile unavailable" body={error}/><Link className="btn secondary" to="/teams">Back to teams & staff</Link></main></>;
 if(!staff)return <><Header title="Staff profile" back/><main className="page"><Empty title="Profile not found" body="This staff profile may be unpublished or the link may be incorrect."/><Link className="btn secondary" to="/teams">Explore teams & staff</Link></main></>;
 return <><Header title="Staff profile" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · PEOPLE BEHIND THE TEAM</span><h1>{staff.display_name}.</h1><p>{staff.role_title}</p></div>
  <section className="team-card" style={{display:"flex",alignItems:"flex-start",gap:18,padding:18,marginBottom:22}}>
   {staff.photo_path||staff.photo_url?<img src={staff.photo_path?photo(staff.photo_path):staff.photo_url} alt={staff.display_name} style={{width:116,height:140,objectFit:"cover",borderRadius:12,flexShrink:0}}/>:<div aria-hidden="true" style={{width:116,height:140,borderRadius:12,background:"#1F5FBF",color:"#fff",display:"grid",placeItems:"center",fontSize:42,fontWeight:800,flexShrink:0}}>{staff.display_name.slice(0,1).toUpperCase()}</div>}
   <div style={{minWidth:0}}><h2 style={{marginTop:0}}>{staff.display_name}</h2><b>{staff.role_title}</b><p className="muted">{staff.sports?.name||"CUT Sport"}{staff.teams?.name?" · "+staff.teams.name:" · Sport-wide role"}</p></div>
  </section>
  <Section title="Biography">{staff.bio?<div className="form-card"><p style={{whiteSpace:"pre-wrap",lineHeight:1.75,margin:0}}>{staff.bio}</p></div>:<p className="muted">A biography has not yet been added to this published profile.</p>}</Section>
  {error&&<p className="muted">{error}</p>}
  {related.length>0&&<Section title={staff.team_id?"More from this team":"More from this sport"}><div className="team-grid">{related.map(person=><Link className="team-card" to={"/staff/"+person.id} key={person.id}>{(person.photo_path||person.photo_url)&&<img src={person.photo_path?photo(person.photo_path):person.photo_url} alt={person.display_name}/>}<div><b>{person.display_name}</b><small>{person.role_title}</small><small>{person.sports?.name||"CUT Sport"}{person.teams?.name?" · "+person.teams.name:""}</small></div></Link>)}</div></Section>}
  <Link className="btn secondary" to="/teams">Back to all teams & staff</Link>
  <p className="muted">This page displays only information that CUT Sport has approved for public publication. Private contact and account details are not shown.</p>
 </main></>;
}

function PlayerDirectory({user}) {
 const [players,setPlayers]=useState([]),[career,setCareer]=useState({}),[search,setSearch]=useState(""),[busy,setBusy]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   if(!supabase){setBusy(false);return;}
   const {data,error}=await supabase.from("player_profiles").select("id,full_name,display_name,claimed_at,photo_path,photo_approved_at,profile_visibility").eq("profile_visibility","public").order("full_name").limit(500);
   if(!active)return;
   if(error){setError(error.message);setPlayers([]);setBusy(false);return;}
   const publicPlayers=data||[];
   const careerForSort={};
   if(publicPlayers.length){
    const {data:records,error:recordsError}=await supabase.from("player_profile_records").select("player_profile_id,sport_name,team_name,season,competition_name,record_type,record_date").in("player_profile_id",publicPlayers.map(p=>p.id)).order("record_date",{ascending:false});
    if(!active)return;
    if(recordsError){setError("Player profiles loaded, but career details are temporarily unavailable.");}
    else{
     const grouped={};
     (records||[]).forEach(record=>{
      if(!grouped[record.player_profile_id])grouped[record.player_profile_id]={sports:[],teams:[],seasons:[],competitions:[],appearances:0,squadSelections:0,statistics:0};
      const item=grouped[record.player_profile_id];
      if(record.sport_name&&!item.sports.includes(record.sport_name))item.sports.push(record.sport_name);
      if(record.team_name&&!item.teams.includes(record.team_name))item.teams.push(record.team_name);
      if(record.season&& !item.seasons.includes(String(record.season)))item.seasons.push(String(record.season));
      if(record.competition_name&&!item.competitions.includes(record.competition_name))item.competitions.push(record.competition_name);
      if(record.record_type==="match_appearance")item.appearances+=1;
      if(record.record_type==="squad_appearance")item.squadSelections+=1;
      if(record.record_type==="competition_statistics")item.statistics+=1;
     });
     setCareer(grouped);
     Object.assign(careerForSort,grouped);
    }
   }
   const latestSeasonByPlayer={};
   Object.entries(careerForSort).forEach(([playerId,details])=>{
    const years=(details.seasons||[]).map(value=>Number(String(value).match(/\d{4}/)?.[0]||0)).filter(Boolean);
    latestSeasonByPlayer[playerId]=years.length?Math.max(...years):0;
   });
   const prioritisedPlayers=[...publicPlayers].sort((a,b)=>{
    const aHasPhoto=Boolean(a.photo_path&&a.photo_approved_at);
    const bHasPhoto=Boolean(b.photo_path&&b.photo_approved_at);
    if(aHasPhoto!==bHasPhoto)return Number(bHasPhoto)-Number(aHasPhoto);
    const aName=String(a.display_name||a.full_name||"");
    const bName=String(b.display_name||b.full_name||"");
    if(aHasPhoto&&bHasPhoto)return aName.localeCompare(bName,undefined,{sensitivity:"base"});
    const yearDifference=(latestSeasonByPlayer[b.id]||0)-(latestSeasonByPlayer[a.id]||0);
    return yearDifference||aName.localeCompare(bName,undefined,{sensitivity:"base"});
   });
   setPlayers(prioritisedPlayers);
   setBusy(false);
  }
  load();return()=>{active=false};
 },[]);
 const term=search.trim().toLocaleLowerCase();
 const visible=players.filter(p=>{
  const details=career[p.id];
  const searchable=[p.display_name,p.full_name,...(details?.sports||[]),...(details?.teams||[]),...(details?.seasons||[]),...(details?.competitions||[])].filter(Boolean).join(" ").toLocaleLowerCase();
  return searchable.includes(term);
 });
 const photoUrl=(path,approvedAt)=>path&&approvedAt&&supabase?.storage.from("player-profile-photos").getPublicUrl(path).data.publicUrl;
 return <><Header title="Player directory" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · PLAYER ARCHIVE</span><h1>Every player.<br/><em>Every season.</em></h1><p>One player identity across CUT teams, sport codes and competition years. Explore career history, verified statistics and appearances.</p></div>
  <label className="player-search">Search players, sports, teams or seasons<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, sport, team or season…"/></label>
  {error&&<p className="form-error">{error}</p>}
  <div className="player-directory-count">{visible.length} of {players.length} player profiles</div>
  {busy?<p className="muted">Loading the CUT player archive…</p>:visible.length?<div className="player-directory-grid">{visible.map(p=>{
   const details=career[p.id];
   const sportLabels=(details?.sports||[]).slice(0,2);
   const teamLabels=(details?.teams||[]).slice(0,2);
   const seasonLabels=(details?.seasons||[]).slice(0,3);
   return <Link className="player-directory-card" to={"/players/"+p.id} key={p.id}>
    <span className="player-directory-avatar">{photoUrl(p.photo_path,p.photo_approved_at)?<img src={photoUrl(p.photo_path,p.photo_approved_at)} alt=""/>:(p.display_name||p.full_name).slice(0,1)}</span>
    <span className="player-directory-copy"><b>{p.display_name||p.full_name}</b><small>Public player profile · {p.claimed_at?"Claim verified":"Unclaimed profile"}</small>
     {(sportLabels.length>0||teamLabels.length>0)&&<span className="player-directory-meta">{[...sportLabels,...teamLabels].join(" · ")}</span>}
     {seasonLabels.length>0&&<small className="player-directory-seasons">Seasons: {seasonLabels.join(", ")}{(details?.seasons||[]).length>3?"…":""}</small>}
     {(details?.appearances||details?.squadSelections||details?.statistics)&&<small className="player-directory-records">{[details.appearances?details.appearances+" match appearances":null,details.squadSelections?details.squadSelections+" team-sheet selections":null,details.statistics?details.statistics+" competition-stat records":null].filter(Boolean).join(" · ")}</small>}
    </span><ChevronRight size={18}/>
   </Link>;
  })}</div>:<Empty title="No players found" body="Try another name, sport, team or season."/>}
  <p className="muted">Career details are drawn from published competition squads and approved competition statistics. Profiles are grouped only when recorded names match exactly, including spelling, order and capitalisation. Similar-looking names remain separate until verified.</p>
  {!user&&<p className="muted">Sign in to request ownership of your player profile.</p>}
 </main></>;
}

function PlayerProfilePage({user,roles=[]}) {
 const {id}=useParams();
 const [player,setPlayer]=useState(null),[records,setRecords]=useState([]),[claim,setClaim]=useState(null),[claimNote,setClaimNote]=useState(""),[busy,setBusy]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState(""),[pending,setPending]=useState([]);
 const [publicDetails,setPublicDetails]=useState(null),[draftDetails,setDraftDetails]=useState({bio:"",instagram_handle:"",tiktok_handle:"",facebook_handle:""}),[detailsEditing,setDetailsEditing]=useState(false),[detailsSaving,setDetailsSaving]=useState(false);
 const [photoBusy,setPhotoBusy]=useState(false),[hubSeasons,setHubSeasons]=useState([]);
 const [avatarOpen,setAvatarOpen]=useState(false);
 const isSuper=roles.includes("super_admin");
 async function load(){
  if(!supabase)return;
  setBusy(true);setError("");
  const [p,r,d]=await Promise.all([
   supabase.from("player_profiles").select("id,full_name,display_name,claimed_by,claimed_at,photo_path,photo_approved_at,profile_visibility").eq("id",id).maybeSingle(),
   supabase.from("player_profile_records").select("*").eq("player_profile_id",id).order("record_date",{ascending:false,nullsFirst:false}).limit(1000),
   supabase.from("player_profile_public_details").select("bio,instagram_handle,tiktok_handle,facebook_handle,updated_at").eq("player_profile_id",id).maybeSingle()
  ]);
  if(p.error||r.error||d.error)setError(p.error?.message||r.error?.message||d.error?.message||"Unable to load this player profile.");
  const details=d.data||{bio:"",instagram_handle:"",tiktok_handle:"",facebook_handle:""};
  setPlayer(p.data||null);setRecords(r.data||[]);setPublicDetails(details);setDraftDetails({bio:details.bio||"",instagram_handle:details.instagram_handle||"",tiktok_handle:details.tiktok_handle||"",facebook_handle:details.facebook_handle||""});
  if(user?.id&&p.data){
   const {data:hubRows,error:hubError}=await supabase.from("team_hub_season_members")
    .select("season_id,player_profile_id,team_hub_seasons(id,season_label,status,team_name_snapshot,sports(name))")
    .eq("player_profile_id",id).order("selected_at",{ascending:false});
   if(hubError)setError(hubError.message);setHubSeasons(hubRows||[]);
  }else setHubSeasons([]);
  if(user?.id){
   const {data,error:ce}=await supabase.from("player_profile_claims").select("id,status,review_note,created_at").eq("player_profile_id",id).eq("user_id",user.id).maybeSingle();
   if(ce)setError(ce.message);setClaim(data||null);
  }else setClaim(null);
  if(isSuper){
   const {data,error:pe}=await supabase.from("player_profile_claims").select("id,player_profile_id,user_id,evidence_note,created_at,player_profiles(full_name)").eq("status","pending").order("created_at",{ascending:true}).limit(50);
   if(pe)setError(pe.message);setPending(data||[]);
  }
  setBusy(false);
 }
 useEffect(()=>{load()},[id,user?.id,isSuper]);
 async function requestClaim(){
  if(!user?.id){setMessage("Sign in first, then return here to request this profile.");return;}
  if(!supabase||saving||!player||player.claimed_at||claim?.status==="pending")return;
  setSaving(true);setError("");setMessage("");
  const {data,error}=await supabase.from("player_profile_claims").insert({player_profile_id:id,user_id:user.id,evidence_note:claimNote.trim()||null}).select("id,status,review_note,created_at").single();
  if(error)setError(error.message);else{setClaim(data);setMessage("Your claim request has been submitted for CUT Sport verification.");setClaimNote("")}
  setSaving(false);
 }
 async function reviewClaim(claimId,decision){
  if(!supabase||!isSuper)return;
  setSaving(true);setError("");setMessage("");
  const {error}=await supabase.rpc("review_player_profile_claim",{p_claim_id:claimId,p_decision:decision,p_note:null});
  if(error)setError(error.message);else{setMessage("Claim "+decision+".");await load()}
  setSaving(false);
 }
 async function uploadApprovedPhoto(event){
  const file=event.target.files?.[0];event.target.value="";
  if(!file||!supabase||!isSuper||!user?.id)return;
  const allowed=["image/jpeg","image/png","image/webp"];
  if(!allowed.includes(file.type)){setError("Use a JPG, PNG or WebP image.");return;}
  if(file.size>5*1024*1024){setError("The profile photo must be 5 MB or smaller.");return;}
  setPhotoBusy(true);setError("");setMessage("");
  const ext=file.type==="image/jpeg"?"jpg":file.type==="image/png"?"png":"webp";
  const path=id+"/"+crypto.randomUUID()+"."+ext;
  const {error:uploadError}=await supabase.storage.from("player-profile-photos").upload(path,file,{contentType:file.type,cacheControl:"3600",upsert:false});
  if(uploadError){setError(uploadError.message);setPhotoBusy(false);return;}
  const previous=player?.photo_path;
  const {error:updateError}=await supabase.from("player_profiles").update({photo_path:path,photo_approved_at:new Date().toISOString(),photo_approved_by:user.id}).eq("id",id);
  if(updateError){
   setError("Photo uploaded but could not be assigned: "+updateError.message);
   setPhotoBusy(false);return;
  }
  if(previous)await supabase.storage.from("player-profile-photos").remove([previous]);
  setMessage("Photo assigned and approved for public display.");
  await load();setPhotoBusy(false);
 }
 async function removeApprovedPhoto(){
  if(!supabase||!isSuper||!player?.photo_path)return;
  setPhotoBusy(true);setError("");const old=player.photo_path;
  const {error:updateError}=await supabase.from("player_profiles").update({photo_path:null,photo_approved_at:null,photo_approved_by:null}).eq("id",id);
  if(updateError)setError(updateError.message);
  else{await supabase.storage.from("player-profile-photos").remove([old]);setMessage("Profile photo removed.");await load()}
  setPhotoBusy(false);
 }
 async function savePublicDetails(){
  if(!supabase||!user?.id||player?.claimed_by!==user.id||!player?.claimed_at||detailsSaving)return;
  setDetailsSaving(true);setError("");setMessage("");
  const clean=value=>String(value||"").trim().replace(/^@/,"")||null;
  const payload={player_profile_id:id,bio:String(draftDetails.bio||"").trim()||null,instagram_handle:clean(draftDetails.instagram_handle),tiktok_handle:clean(draftDetails.tiktok_handle),facebook_handle:clean(draftDetails.facebook_handle),updated_at:new Date().toISOString()};
  const {data,error}=await supabase.from("player_profile_public_details").upsert(payload,{onConflict:"player_profile_id"}).select("bio,instagram_handle,tiktok_handle,facebook_handle,updated_at").single();
  if(error)setError(error.message);
  else{setPublicDetails(data);setDraftDetails({bio:data.bio||"",instagram_handle:data.instagram_handle||"",tiktok_handle:data.tiktok_handle||"",facebook_handle:data.facebook_handle||""});setDetailsEditing(false);setMessage("Your bio and social links have been saved.");}
  setDetailsSaving(false);
 }
 const socialHref=(platform,value)=>{
  const raw=String(value||"").trim();if(!raw)return null;
  const hosts={instagram:["instagram.com","www.instagram.com"],tiktok:["tiktok.com","www.tiktok.com"],facebook:["facebook.com","www.facebook.com","m.facebook.com"]};
  if(/^https:\/\//i.test(raw)){try{const url=new URL(raw);return hosts[platform]?.includes(url.hostname.toLowerCase())?url.href:null;}catch{return null;}}
  const handle=raw.replace(/^@/,"");
  if(!handle)return null;
  const base={instagram:"https://www.instagram.com/",tiktok:"https://www.tiktok.com/@",facebook:"https://www.facebook.com/"}[platform];
  return base+encodeURIComponent(handle);
 }
 async function changeVisibility(next){
  if(!supabase||saving)return;
  setSaving(true);setError("");setMessage("");
  const {data,error}=await supabase.from("player_profiles").update({profile_visibility:next}).eq("id",id).select("id,profile_visibility").single();
  if(error)setError(error.message);else{setPlayer(current=>({...current,profile_visibility:data.profile_visibility}));setMessage(next==="public"?"Player profile is now public.":"Player profile is now hidden from public view.");}
  setSaving(false);
 }
 const externalTeamName=row=>row.team_name||row.details?.national_team||row.details?.representative_team||row.details?.team_name||row.details?.team||row.details?.country||null;
 const isExternalTeamRecord=row=>row.record_type==="international_appearance"||Boolean(externalTeamName(row)&&!isCutSportTeamName(externalTeamName(row)));
 const cutRecords=records.filter(row=>!isExternalTeamRecord(row));
 const externalTeamRecords=records.filter(isExternalTeamRecord);
 const grouped=records.reduce((acc,row)=>{const key=[row.season||"Season not recorded",row.competition_name||"Team history",row.sport_name||"Sport not recorded"].join(" · ");(acc[key]||(acc[key]=[])).push(row);return acc},{});
 const detailsText=row=>{
  const d=row.details||{};
  if(row.record_type==="competition_statistics"){
   const stats=d.statistics&&typeof d.statistics==="object"?d.statistics:{};
   const placeholderGoals=stats.goal_total_zero_is_placeholder===true||stats.goal_scoring_data_status==="not_published_in_available_sources";
   const goalFields=new Set(["total_goals","field_goals","penalty_corner_goals","penalty_stroke_goals"]);
   const values=Object.entries({...stats,field_goals:d.field_goals,penalty_corner_goals:d.penalty_corner_goals,penalty_stroke_goals:d.penalty_stroke_goals,total_goals:d.total_goals}).filter(([k,v])=>v!==null&&v!==undefined&&k!=="stat_category"&&!(placeholderGoals&&goalFields.has(k)));
   return values.map(([k,v])=>k.replaceAll("_"," ")+": "+(typeof v==="object"?JSON.stringify(v):v)).join(" · ");
  }
  if(row.record_type==="athlete_statistics")return Object.entries(d.metrics||{}).map(([k,v])=>k.replaceAll("_"," ")+": "+v).join(" · ");
  if(row.record_type==="match_appearance"){
   const metrics=d.metrics&&typeof d.metrics==="object"?d.metrics:{};
   const values=Object.entries(metrics).filter(([k,v])=>k!=="match_note"&&k!=="statistics_not_quantified"&&v!==null&&v!==undefined&&typeof v!=="object").map(([k,v])=>k.replaceAll("_"," ")+": "+v);
   return [d.match_date||null,d.opponent?"vs "+d.opponent:null,...values,d.match_note||null].filter(Boolean).join(" · ");
  }
  if(row.record_type==="athlete_achievement")return [row.role,d.description,d.is_verified?"Verified achievement":null].filter(Boolean).join(" · ");
  if(row.record_type==="international_appearance")return [d.country,d.national_team,d.opponent?"vs "+d.opponent:null,d.caps?d.caps+" cap(s)":null,...Object.entries(d.metrics||{}).map(([k,v])=>k.replaceAll("_"," ")+": "+v)].filter(Boolean).join(" · ");
  if(row.record_type==="player_award")return [d.award_category||null,"Verified award"].filter(Boolean).join(" · ");
  if(row.record_type==="team_membership")return [d.joined_at?"Joined "+d.joined_at:null,d.left_at?"Left "+d.left_at:null,d.is_active?"Current membership":"Past membership"].filter(Boolean).join(" · ");
  return [row.position,row.role,row.is_captain?"Captain":null,row.is_vice_captain?"Vice-captain":null,row.squad_number!==null?"#"+row.squad_number:null].filter(Boolean).join(" · ");
 };
 const timelineRecords=cutRecords.slice().sort((a,b)=>{
  const dateA=a.record_date||a.details?.match_date||a.details?.joined_at||"";
  const dateB=b.record_date||b.details?.match_date||b.details?.joined_at||"";
  return String(dateB).localeCompare(String(dateA));
 });
 const appearances=new Set();
 const totals={};
 const additive=new Set(["total_goals","goals","field_goals","penalty_corner_goals","penalty_stroke_goals","tries","total_tries","wickets","runs","assists","tackles","saves","points","yellow_cards","red_cards","clean_sheets","goals_conceded","shots","shots_on_target","passes","pass_accuracy","interceptions","rebounds","blocks","steals","fouls","minutes_played","aces","double_faults","sets_won","games_won","birdies","pars","eagles","bogeys","penalty_strokes","rounds","overs","maidens","catches","run_outs","stumpings","boundaries","sixes","fours","sprint_time","distance_covered","successful_dribbles","key_passes","crosses","clearances","saves_made","shots_faced"]);
 let statisticRecords=0,squadSelections=0,internationalAppearances=externalTeamRecords.filter(row=>row.record_type==="international_appearance").length;
 const awardRecords=cutRecords.filter(row=>row.record_type==="player_award").length;
 const aggregateCompetitions=new Set(cutRecords.filter(r=>r.record_type==="competition_statistics"&&r.competition_id).map(r=>r.competition_id));
 const metricPayloadKey=(row,payload)=>{
  const stable=value=>{
   if(Array.isArray(value))return value.map(stable);
   if(value&&typeof value==="object")return Object.keys(value).sort().reduce((out,key)=>{out[key]=stable(value[key]);return out;},{});
   return value;
  };
  const d=row.details||{};
  const eventIdentity=row.record_type==="competition_statistics"?"competition-total":(d.fixture_id||[d.match_date||row.record_date||"",d.opponent||""].join("|")||row.record_id);
  return [row.record_type,row.competition_id||"",row.season||"",row.team_name||"",eventIdentity,JSON.stringify(stable(payload||{}))].join("|");
 };
 const seenMetricPayloads=new Set(),seenSquadRecords=new Set(),seenInternationalRecords=new Set();
 const isNewMetricPayload=(row,payload)=>{
  const key=metricPayloadKey(row,payload);
  if(seenMetricPayloads.has(key))return false;
  seenMetricPayloads.add(key);return true;
 };
 const addMetrics=(obj)=>{
  if(!obj||typeof obj!=="object"||Array.isArray(obj))return false;
  let found=false;
  Object.entries(obj).forEach(([key,value])=>{
   if(additive.has(key)&&typeof value==="number"&&Number.isFinite(value)){const label=key==="total_tries"?"tries":key==="goals"?"total_goals":key;totals[label]=(totals[label]||0)+value;found=true;}
  });
  return found;
 };
 cutRecords.forEach(row=>{
  const d=row.details||{},stats=d.statistics&&typeof d.statistics==="object"?d.statistics:{};
  if(row.record_type==="squad_appearance"&&!seenSquadRecords.has(row.record_id)){seenSquadRecords.add(row.record_id);squadSelections++;}
  if(row.record_type==="competition_statistics"){
   const metricPayload={statistics:stats,total_goals:d.total_goals,field_goals:d.field_goals,penalty_corner_goals:d.penalty_corner_goals,penalty_stroke_goals:d.penalty_stroke_goals};
   const uniquePayload=isNewMetricPayload(row,metricPayload);
   const hasNumeric=Object.values(stats).some(v=>typeof v==="number"&&Number.isFinite(v))||[d.total_goals,d.field_goals,d.penalty_corner_goals,d.penalty_stroke_goals].some(v=>typeof v==="number");
   if(uniquePayload&&hasNumeric)statisticRecords++;
   if(uniquePayload){addMetrics(stats);addMetrics({total_goals:d.total_goals,field_goals:d.field_goals,penalty_corner_goals:d.penalty_corner_goals,penalty_stroke_goals:d.penalty_stroke_goals});}
   if(stats.match_date&&stats.match_opponent)appearances.add([row.competition_id,stats.match_date,stats.match_opponent].join("|"));
   (Array.isArray(stats.matches)?stats.matches:[]).forEach(m=>{if(m?.date&&m?.opponent)appearances.add([row.competition_id,m.date,m.opponent].join("|"));});
  }
  if(row.record_type==="athlete_statistics"){
   const metrics=d.metrics||{};
   const uniquePayload=isNewMetricPayload(row,metrics);
   if(uniquePayload&&Object.values(metrics).some(v=>typeof v==="number"&&Number.isFinite(v)))statisticRecords++;
   if(uniquePayload)addMetrics(metrics);
   if(d.fixture_id)appearances.add("fixture:"+d.fixture_id);
  }
  if(row.record_type==="international_appearance"){
   if(!seenInternationalRecords.has(row.record_id)){seenInternationalRecords.add(row.record_id);internationalAppearances++;}
   const metrics=d.metrics||{};
   const uniquePayload=isNewMetricPayload(row,metrics);
   if(uniquePayload&&Object.values(metrics).some(v=>typeof v==="number"&&Number.isFinite(v)))statisticRecords++;
   if(uniquePayload)addMetrics(metrics);
  }
  if(row.record_type==="match_appearance"){
   appearances.add(d.fixture_id?"fixture:"+d.fixture_id:[row.competition_id,d.match_date||row.record_date,d.opponent||""].join("|"));
   const metrics=d.metrics||{};
   const uniquePayload=isNewMetricPayload(row,metrics);
   if(uniquePayload&&Object.values(metrics).some(v=>typeof v==="number"&&Number.isFinite(v)))statisticRecords++;
   // Competition-level totals take precedence where available, preventing double-counting
   // when individual match records are later added for the same competition.
   if(uniquePayload&&(!row.competition_id||!aggregateCompetitions.has(row.competition_id)))addMetrics(metrics);
  }
 });
 const totalAppearances=appearances.size+internationalAppearances;
 const competitions=new Set(cutRecords.map(x=>x.competition_id).filter(Boolean)).size;
 const performanceGroups={};
 const placeholderGoalMetrics=new Set(["total_goals","field_goals","penalty_corner_goals","penalty_stroke_goals"]);
 cutRecords.filter(row=>row.record_type==="competition_statistics").forEach(row=>{
  const d=row.details||{},stats=d.statistics&&typeof d.statistics==="object"?d.statistics:{};
  const key=[row.season||"Season not recorded",row.competition_name||"Competition",row.sport_name||"Sport"].join("|");
  const group=performanceGroups[key]||(performanceGroups[key]={season:row.season||"Season not recorded",competition:row.competition_name||"Competition",competitionId:row.competition_id||null,sport:row.sport_name||"Sport",team:row.team_name||"CUT",entries:0,metrics:{},rounds:[],partial:false});
  const payload={statistics:stats,total_goals:d.total_goals,field_goals:d.field_goals,penalty_corner_goals:d.penalty_corner_goals,penalty_stroke_goals:d.penalty_stroke_goals};
  const normalizedPayload=JSON.stringify((value)=>{
   const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==="object"?Object.keys(v).sort().reduce((out,key)=>{out[key]=stable(v[key]);return out;},{}):v;
   return stable(value);
  })(payload);
  const seenGroupPayloads=group.seenPayloads||(group.seenPayloads=new Set());
  const uniqueGroupPayload=!seenGroupPayloads.has(normalizedPayload);
  if(uniqueGroupPayload){seenGroupPayloads.add(normalizedPayload);group.entries++;}
  const placeholderGoals=stats.goal_total_zero_is_placeholder===true||stats.goal_scoring_data_status==="not_published_in_available_sources";
  if(stats.season_total_complete===false||placeholderGoals)group.partial=true;
  if(stats.award_round&&!group.rounds.includes(stats.award_round))group.rounds.push(stats.award_round);
  if(uniqueGroupPayload)Object.entries({...stats,total_goals:d.total_goals,field_goals:d.field_goals,penalty_corner_goals:d.penalty_corner_goals,penalty_stroke_goals:d.penalty_stroke_goals}).forEach(([metric,value])=>{
   if(metric==="player_of_match_awards"&&typeof value==="number"&&Number.isFinite(value)){
    group.metrics.player_of_match_awards=(group.metrics.player_of_match_awards||0)+value;
   }else if(additive.has(metric)&&typeof value==="number"&&Number.isFinite(value)&&!(placeholderGoals&&placeholderGoalMetrics.has(metric))){
    group.metrics[metric]=(group.metrics[metric]||0)+value;
   }
  });
 });
 const competitionPerformance=Object.values(performanceGroups).sort((a,b)=>String(b.season).localeCompare(String(a.season))||a.competition.localeCompare(b.competition));
 const verifiedHonours=cutRecords.filter(row=>row.record_type==="player_award"||(row.record_type==="athlete_achievement"&&row.details?.is_verified===true));
 const statLabels={total_goals:"Goals",goals:"Goals",field_goals:"Field goals",penalty_corner_goals:"Penalty-corner goals",penalty_stroke_goals:"Penalty-stroke goals",tries:"Tries",wickets:"Wickets",runs:"Runs",assists:"Assists",tackles:"Tackles",saves:"Saves",points:"Points",yellow_cards:"Yellow cards",red_cards:"Red cards",clean_sheets:"Clean sheets"};
 const photoUrl=player?.photo_path&&player?.photo_approved_at&&supabase?supabase.storage.from("player-profile-photos").getPublicUrl(player.photo_path).data.publicUrl:null;
 const canManageVisibility=isSuper||claim?.status==="approved";
 return <><Header title="Player profile" back/><main className="page">
  {busy?<p className="muted">Loading player history…</p>:!player?<Empty title="Player profile not found" body="This player profile may have been removed or the link is incorrect."/>:<>
   <div className="player-profile-hero"><button type="button" className={"player-profile-avatar"+(photoUrl?" has-photo":"")} onClick={()=>photoUrl&&setAvatarOpen(true)} disabled={!photoUrl} aria-label={photoUrl?"Open player profile photo":"No approved player photo available"}>{photoUrl?<><img src={photoUrl} alt={player.display_name||player.full_name}/><span className="player-avatar-zoom-hint"><ZoomIn size={14}/> View photo</span></>:((player.display_name||player.full_name).slice(0,1))}</button><div><span className="eyebrow">CUT SPORT · PLAYER RECORD</span><h1>{player.display_name||player.full_name}</h1><p>{totalAppearances} total appearance(s) · {appearances.size} match appearance(s) · {internationalAppearances} international appearance(s) · {competitions} competition(s)</p><span className={player.claimed_at?"player-claimed":"player-unclaimed"}>{player.claimed_at?"Claim verified":"Unclaimed player profile"}</span><span className="player-visibility-tag">{player.profile_visibility==="private"?"Private profile":"Public profile"}</span>{photoUrl&&<small className="player-photo-open-hint">Tap the photo to view it larger</small>}</div></div>
   <Section title="About the athlete"><div className="player-public-details">
    <div className="player-bio-block"><div className="player-public-section-heading"><b>Biography</b>{player.claimed_by===user?.id&&player.claimed_at&&<button type="button" className="btn secondary player-edit-details" onClick={()=>setDetailsEditing(v=>!v)}>{detailsEditing?"Cancel":"Edit profile"}</button>}</div>
     {detailsEditing?<label className="player-profile-field">Your bio<textarea value={draftDetails.bio} onChange={e=>setDraftDetails(v=>({...v,bio:e.target.value}))} rows={5} maxLength={1200} placeholder="Tell supporters about your sporting journey, achievements, interests and goals."/><small>{(draftDetails.bio||"").length}/1200 characters</small></label>:<p className="player-profile-bio">{publicDetails?.bio||"This athlete has not added a biography yet."}</p>}
    </div>
    <div className="player-social-block"><b>Social media</b>{detailsEditing?<div className="player-social-edit-grid">
      <label>Instagram handle or profile URL<input value={draftDetails.instagram_handle} onChange={e=>setDraftDetails(v=>({...v,instagram_handle:e.target.value}))} maxLength={100} placeholder="@yourinstagram"/></label>
      <label>TikTok handle or profile URL<input value={draftDetails.tiktok_handle} onChange={e=>setDraftDetails(v=>({...v,tiktok_handle:e.target.value}))} maxLength={100} placeholder="@yourtiktok"/></label>
      <label>Facebook handle or profile URL<input value={draftDetails.facebook_handle} onChange={e=>setDraftDetails(v=>({...v,facebook_handle:e.target.value}))} maxLength={100} placeholder="Your Facebook username"/></label>
      <button type="button" className="btn primary" onClick={savePublicDetails} disabled={detailsSaving}>{detailsSaving?"Saving…":"Save bio & social links"}</button>
    </div>:<div className="player-social-links">
      {["instagram","tiktok","facebook"].map(platform=>{const value=publicDetails?.[platform+"_handle"];const href=socialHref(platform,value);return value&&href?<a key={platform} href={href} target="_blank" rel="noopener noreferrer" className={"player-social-link player-social-"+platform}><span>{platform==="instagram"?"Instagram":platform==="tiktok"?"TikTok":"Facebook"}</span><b>{value.startsWith("@")||value.startsWith("https://")?value:"@"+value}</b><span aria-hidden="true">↗</span></a>:null;})}
      {!["instagram","tiktok","facebook"].some(platform=>publicDetails?.[platform+"_handle"]&&socialHref(platform,publicDetails[platform+"_handle"]))&&<p className="muted">No social media accounts linked yet.</p>}
    </div>}
    {!user&&<small className="muted">Sign in and claim your verified player profile to add your bio and social links.</small>}
    </div>
   </div></Section>
   {avatarOpen&&photoUrl&&<div className="player-avatar-lightbox" role="dialog" aria-modal="true" aria-label={(player.display_name||player.full_name)+" profile photo"} onClick={()=>setAvatarOpen(false)}><button type="button" className="player-avatar-lightbox-close" aria-label="Close enlarged photo" onClick={()=>setAvatarOpen(false)}><X size={22}/></button><div className="player-avatar-lightbox-content" onClick={e=>e.stopPropagation()}><img src={photoUrl} alt={player.display_name||player.full_name+" — enlarged profile photo"}/><b>{player.display_name||player.full_name}</b><small>Tap outside the photo or close to return to the profile</small></div></div>}
   {user?.id&&claim?.status==="approved"&&player.claimed_by===user.id&&player.claimed_at&&player.profile_visibility==="public"&&<PlayerProfileQr profileId={player.id}/>}
   <div className="player-career-stats">
    <article className="player-appearance-total"><b>{totalAppearances}</b><small>Total appearances</small></article><article><b>{appearances.size}</b><small>Match appearances</small></article><article><b>{internationalAppearances}</b><small>International appearances</small></article><article><b>{statisticRecords}</b><small>Statistics records</small></article><article><b>{competitions}</b><small>Competitions</small></article><article><b>{squadSelections}</b><small>Squad selections</small></article><article><b>{awardRecords}</b><small>Awards & honours</small></article>
   </div>
   {(()=>{const sports=[...new Set(cutRecords.map(r=>r.sport_name).filter(Boolean))];const teams=[...new Set(cutRecords.map(r=>r.team_name).filter(Boolean))];const rolesList=[...new Set(cutRecords.flatMap(r=>[r.position,r.role,r.is_captain?"Captain":null,r.is_vice_captain?"Vice-captain":null].filter(Boolean)))];const squadNumbers=[...new Set(cutRecords.map(r=>r.squad_number).filter(v=>v!==null&&v!==undefined))];return <Section title="Player information"><div className="player-information-grid"><article><small>FULL NAME</small><div><span>{player.full_name}</span></div></article>{player.display_name&&player.display_name!==player.full_name&&<article><small>DISPLAY NAME</small><div><span>{player.display_name}</span></div></article>}{sports.length>0&&<article><small>SPORTS</small><div>{sports.map(x=><span key={x}>{x}</span>)}</div></article>}{teams.length>0&&<article><small>TEAMS</small><div>{teams.map(x=><span key={x}>{x}</span>)}</div></article>}{rolesList.length>0&&<article><small>POSITIONS & ROLES</small><div>{rolesList.map(x=><span key={x}>{x}</span>)}</div></article>}{squadNumbers.length>0&&<article><small>SQUAD NUMBER(S)</small><div>{squadNumbers.map(x=><span key={x}>#{x}</span>)}</div></article>}</div></Section>;})()}
   {hubSeasons.length>0&&<Section title="Team hubs"><div className="metric-trend">{hubSeasons.map(row=><article className="performance-record" key={row.season_id}><div className="performance-record-head"><div><b>{row.team_hub_seasons?.sports?.name||"CUT Sport"} · {row.team_hub_seasons?.team_name_snapshot||"Team"}</b><small>Season {row.team_hub_seasons?.season_label||"—"}</small></div><span className="status-pill">{row.team_hub_seasons?.status==="in_progress"?"In progress":"Completed"}</span></div><Link className="btn secondary" to={"/team-hub/"+row.season_id}>Open team hub</Link></article>)}</div></Section>}
   {timelineRecords.length>0&&<Section title="Career timeline"><div className="player-career-timeline">{timelineRecords.slice(0,30).map((row,index)=>{
    const label=row.record_label||row.record_type.replaceAll("_"," ");
    const date=row.record_date||row.details?.match_date||row.details?.joined_at||"Date not recorded";
    return <article className="player-timeline-item" key={row.record_type+"-"+row.record_id+"-"+index}>
     <span className="player-timeline-marker" aria-hidden="true"/>
     <div className="player-timeline-content">
      <div className="player-timeline-heading"><b>{label}</b><time>{date}</time></div>
      <small>{[row.sport_name,row.team_name,row.season].filter(Boolean).join(" · ")||"CUT Sport record"}</small>
      {row.competition_name&&<small className="player-timeline-competition">{row.competition_name}</small>}
      {detailsText(row)&&<p>{detailsText(row)}</p>}
      <div className="player-timeline-links">{row.competition_id&&<Link to={"/competitions/"+row.competition_id}>Competition details</Link>}{row.source_url&&<a href={row.source_url} target="_blank" rel="noreferrer">Source ↗</a>}</div>
     </div>
    </article>;
   })}</div>{timelineRecords.length>30&&<p className="muted">Showing the 30 most recent records. The complete archive remains available below.</p>}</Section>}
   {competitionPerformance.length>0&&<Section title="Competition performance"><div className="player-performance-grid">{competitionPerformance.map((group,index)=>{
    const metricRows=Object.entries(group.metrics).filter(([,value])=>value!==0);
    return <article className="player-performance-card" key={group.season+"-"+group.competition+"-"+group.sport+"-"+index}>
     <div className="player-performance-head"><div><span className="eyebrow">{group.sport} · {group.season}</span><b>{group.competition}</b><small>{group.team}</small></div>{group.partial&&<span className="status-pill warning">Partial data</span>}</div>
     {metricRows.length>0?<div className="player-performance-metrics">{metricRows.map(([metric,value])=><div key={metric}><b>{value}</b><small>{metric==="player_of_match_awards"?"Player of the Match awards":statLabels[metric]||metric.replaceAll("_"," ")}</small></div>)}</div>:<p className="muted">No published numeric performance totals for this competition.</p>}
     {group.rounds.length>0&&<small className="player-performance-rounds">Awards recorded: {group.rounds.join(", ")}</small>}
     <small className="player-performance-source">{group.entries} source record(s) · {group.partial?"Some statistics are not yet published or complete":"Published competition records"}</small>{group.competitionId&&<Link className="player-performance-link" to={"/competitions/"+group.competitionId}>View competition details <ChevronRight size={14}/></Link>}
    </article>;
   })}</div><p className="muted">Figures are grouped from the player's linked competition records. Partial records are labelled; unpublished or placeholder goal values are not counted as zero-goal performances.</p></Section>}
   {verifiedHonours.length>0&&<Section title="Awards & verified achievements"><div className="player-performance-grid">{verifiedHonours.map(row=><article className="player-honour-card" key={row.record_type+row.record_id}><span className="eyebrow">{row.season||"CUT Sport"} · {row.sport_name||"Sport"}</span><b>{row.record_label||row.details?.title||"Verified recognition"}</b><small>{row.competition_name||row.team_name||"CUT Sport"}{row.record_date?" · "+row.record_date:""}</small>{row.role&&<small>{row.role}</small>}{row.source_url&&<a href={row.source_url} target="_blank" rel="noreferrer">View source ↗</a>}</article>)}</div></Section>}
   {Object.keys(totals).some(k=>totals[k]!==0)&&<Section title="Recorded career totals"><div className="player-total-grid">{Object.entries(totals).filter(([,v])=>v!==0).map(([k,v])=><article key={k}><b>{v}</b><small>{statLabels[k]||k.replaceAll("_"," ")}</small></article>)}</div><p className="muted">Totals combine available source-backed records only. They are not represented as complete career totals unless the underlying competition records are complete.</p></Section>}
   {canManageVisibility&&<section className="player-privacy-panel"><div><b>Public profile visibility</b><p>{player.profile_visibility==="public"?"Anyone can view this player dashboard.":"This player dashboard is hidden from public visitors."}</p></div><button className="btn secondary" disabled={saving} onClick={()=>changeVisibility(player.profile_visibility==="public"?"private":"public")}>{player.profile_visibility==="public"?"Hide profile":"Make profile public"}</button></section>}
   {isSuper&&<section className="player-photo-admin"><div><b>Official CUT profile photo</b><p>Upload a professional CUT photo and assign it to this player. Assigning the image approves it for public display.</p></div><label className="btn secondary">{photoBusy?"Uploading…":player.photo_path?"Replace approved photo":"Upload and approve photo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadApprovedPhoto} disabled={photoBusy} hidden/></label>{player.photo_path&&<button className="btn secondary" type="button" onClick={removeApprovedPhoto} disabled={photoBusy}>Remove photo</button>}{player.photo_approved_at&&<small>Approved {dateLabel(player.photo_approved_at)}</small>}</section>}
   {!player.claimed_at&&<section className="player-claim-panel"><h3>Is this your player profile?</h3><p>Request to claim this profile. CUT Sport administrators will verify your identity before linking it to your account.</p>{!user?<Link className="btn primary" to="/profile">Sign in to claim profile</Link>:claim?.status==="pending"?<p className="player-claim-status">Your claim is awaiting verification.</p>:claim?.status==="rejected"?<p className="form-error">Your previous claim was not approved. Contact CUT Sport administration if you believe this is incorrect.</p>:<><label>Verification details (optional)<textarea value={claimNote} onChange={e=>setClaimNote(e.target.value)} maxLength={1000} placeholder="Add a short note to help administrators verify your identity."/></label><button className="btn primary" disabled={saving} onClick={requestClaim}>{saving?"Submitting…":"Request to claim this profile"}</button></>}</section>}
   {player.claimed_at&&user?.id&&claim?.status==="approved"&&<p className="player-claim-status">This is your claimed CUT Sport player profile.</p>}
   {message&&<p className="success-message">{message}</p>}{error&&<p className="form-error">{error}</p>}
   <Section title="Representative & external teams">{externalTeamRecords.length?externalTeamRecords.map(row=><article className="player-history-group" key={"external-"+row.record_type+row.record_id}><div className="player-history-row"><div><b>{externalTeamName(row)||"Representative team"}</b><small>{row.competition_name||"Competition not recorded"} · {row.season||"Season not recorded"}</small><small className="player-history-type">{row.sport_name||"Sport not recorded"} · {row.record_label||row.record_type.replaceAll("_"," ")}</small>{row.details?.notes&&<small>{row.details.notes}</small>}{player.full_name==="Gomotso Sebetlele"&&String(row.details?.notes||"").includes("Gomotso Sebetlele participation is recorded on CUT Sport confirmation")?<small>Source: CUT Sport confirmation (internal)</small>:row.source_url?<a href={row.source_url} target="_blank" rel="noreferrer">Source ↗</a>:player.full_name==="Gomotso Sebetlele"&&row.competition_name==="Basketball National League (BNL)"&&row.season==="2026"?<a href="https://www.afrobasket.com/South-Africa/basketball-league-wbnl_2026.aspx?women=1" target="_blank" rel="noreferrer">AfroBasket 2026 source ↗</a>:<small>Source URL not recorded</small>}</div><span>{row.record_date||""}</span></div></article>):<Empty title="No representative or external teams recorded" body="Verified provincial, national, international and club-team entries will appear here when supported by a source."/>}</Section>
   <Section title="CUT Sport career history">{records.filter(row=>!row.team_name||isCutSportTeamName(row.team_name)).length?Object.entries(grouped).map(([group,items])=>{const cutItems=items.filter(row=>!row.team_name||isCutSportTeamName(row.team_name));return cutItems.length?<article className="player-history-group" key={group}><h3>{group}</h3>{cutItems.map(row=><div className="player-history-row" key={row.record_type+row.record_id}><div><b>{row.team_name||"CUT Sport"}</b><small>{row.record_label||row.record_type.replaceAll("_"," ")}</small><small className="player-history-type">{row.record_type.replaceAll("_"," ")}</small>{detailsText(row)&&<small>{detailsText(row)}</small>}{row.competition_id&&<Link className="player-history-competition" to={"/competitions/"+row.competition_id}>Open {row.competition_name||"competition"}</Link>}{row.source_url&&<a href={row.source_url} target="_blank" rel="noreferrer">View source ↗</a>}</div><span>{row.record_date||""}</span></div>)}</article>:null;}):<Empty title="No linked CUT Sport records yet" body="Published CUT team sheets, competition statistics and approved athlete records will appear here as they are added to the archive."/>}</Section>
   {isSuper&&<Section title="Pending player claims">{pending.length?pending.map(c=><article className="player-claim-admin" key={c.id}><b>{c.player_profiles?.full_name||"Player profile"}</b><small>Account: {c.user_id} · Submitted {dateLabel(c.created_at)}</small>{c.evidence_note&&<p>{c.evidence_note}</p>}<div><button disabled={saving} onClick={()=>reviewClaim(c.id,"approved")}>Approve claim</button><button disabled={saving} onClick={()=>reviewClaim(c.id,"rejected")}>Reject claim</button></div></article>):<p className="muted">No pending player claims.</p>}</Section>}
  </>}
 </main></>;
}


function AdminTeamSeasons({roles=[],user}) {
 const [teams,setTeams]=useState([]),[teamId,setTeamId]=useState(""),[seasons,setSeasons]=useState([]),[seasonId,setSeasonId]=useState("");
 const [athletes,setAthletes]=useState([]),[members,setMembers]=useState([]),[seasonLabel,setSeasonLabel]=useState(""),[startsOn,setStartsOn]=useState(""),[endsOn,setEndsOn]=useState(""),[athleteId,setAthleteId]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [logoEntries,setLogoEntries]=useState([]),[logoForm,setLogoForm]=useState({team_name:"",aliases:"",logo_url:""}),[logoEditing,setLogoEditing]=useState(null);
 const [announcementTitle,setAnnouncementTitle]=useState("Our squad is set!"),[announcementMessage,setAnnouncementMessage]=useState("Congratulations to every athlete selected to represent CUT Sport. We look forward to seeing you represent The Blues with pride.");
 const [socialPlatform,setSocialPlatform]=useState("Instagram"),[socialFormat,setSocialFormat]=useState("Post"),[socialDate,setSocialDate]=useState(localDateKey()),[socialTime,setSocialTime]=useState("18:00"),[socialIdea,setSocialIdea]=useState(""),[socialCaption,setSocialCaption]=useState(""),[socialPlan,setSocialPlan]=useState([]),[socialLoading,setSocialLoading]=useState(false),[socialSaving,setSocialSaving]=useState(false),[socialAssets,setSocialAssets]=useState([]),[socialAssetId,setSocialAssetId]=useState("");
 const superAdmin=roles.includes("super_admin"),sportAdmin=roles.includes("sport_admin"),canReview=superAdmin||sportAdmin;
 const allowed=!!user?.id && roles.some(r=>["super_admin","sport_admin","coach","team_manager"].includes(r));
 async function loadTeams(){
  if(!supabase||!allowed)return;
  const [t,a]=await Promise.all([
   supabase.from("teams").select("id,name,sport_id,season,category,sports(name)").eq("is_active",true).order("name"),
   supabase.from("sport_admin_assignments").select("team_id,sport_id,assignment_role,is_active,starts_on,ends_on").eq("admin_profile_id",user.id).eq("is_active",true)
  ]);
  if(t.error||a.error){setError(t.error?.message||a.error?.message);return;}
  const today=localDateKey(),assignments=a.data||[];
  const visible=superAdmin?(t.data||[]):(t.data||[]).filter(team=>assignments.some(x=>((sportAdmin&&x.assignment_role==="sport_admin"&&x.sport_id===team.sport_id&&!x.team_id)||(x.team_id===team.id&&["coach","team_manager"].includes(x.assignment_role)))&&(!x.starts_on||x.starts_on<=today)&&(!x.ends_on||x.ends_on>=today)));
  setTeams(visible);if(!teamId&&visible.length)setTeamId(visible[0].id);
 }
 async function loadSeasons(id=teamId){
  if(!supabase||!id){setSeasons([]);setSeasonId("");return;}
  const selectedTeam=teams.find(t=>t.id===id);if(!selectedTeam){setSeasons([]);return;}
  const {data,error:e}=await supabase.from("team_hub_seasons").select("id,team_id,sport_id,season_label,status,starts_on,ends_on,squad_submitted_at,closed_at,team_name_snapshot,team_category_snapshot").eq("team_id",selectedTeam.id).eq("sport_id",selectedTeam.sport_id).order("created_at",{ascending:false});
  if(e){setError(e.message);return;}const scoped=data||[];setSeasons(scoped);
  if(!seasonId&&scoped.length)setSeasonId(scoped[0].id);else if(seasonId&&!scoped.some(x=>x.id===seasonId))setSeasonId(scoped[0]?.id||"");
 }
 async function loadMembers(id=seasonId){
  if(!supabase||!id){setMembers([]);return;}
  const {data,error:e}=await supabase.from("team_hub_season_members").select("id,athlete_id,player_profile_id,player_name,membership_status,position,squad_number").eq("season_id",id).order("selected_at",{ascending:true});
  if(e)setError(e.message);else setMembers(data||[]);
 }
 async function loadAthletes(){
  const selected=teams.find(t=>t.id===teamId);if(!selected){setAthletes([]);return;}
  setError("");
  const [primary,membershipResult]=await Promise.all([
   supabase.from("athletes").select("id,full_name,preferred_name,position,squad_number,player_profile_id,approval_status").eq("approval_status","approved").eq("sport_id",selected.sport_id).eq("team_id",selected.id).order("full_name").limit(1000),
   supabase.from("athlete_team_memberships").select("athlete_id,position,squad_number,joined_at").eq("team_id",selected.id).eq("sport_id",selected.sport_id).eq("is_active",true).order("joined_at",{ascending:false}).limit(1000)
  ]);
  if(primary.error||membershipResult.error){setError(primary.error?.message||membershipResult.error?.message||"Could not load the approved team roster.");setAthletes([]);return;}
  const membershipRows=membershipResult.data||[];
  const membershipIds=[...new Set(membershipRows.map(x=>x.athlete_id))];
  const extraIds=membershipIds.filter(id=>!(primary.data||[]).some(a=>a.id===id));
  let extra=[];
  if(extraIds.length){
   const {data,error:e}=await supabase.from("athletes").select("id,full_name,preferred_name,position,squad_number,player_profile_id,approval_status").in("id",extraIds).eq("approval_status","approved").eq("sport_id",selected.sport_id);
   if(e){setError(e.message);setAthletes([]);return;}extra=data||[];
  }
  const membershipByAthlete=new Map();
  membershipRows.forEach(row=>{if(!membershipByAthlete.has(row.athlete_id))membershipByAthlete.set(row.athlete_id,row);});
  const merged=[...(primary.data||[]),...extra].map(a=>{
   const membership=membershipByAthlete.get(a.id);
   return {...a,team_membership_position:membership?.position??null,team_membership_squad_number:membership?.squad_number??null,has_active_team_membership:Boolean(membership)};
  }).sort((a,b)=>String(a.preferred_name||a.full_name).localeCompare(String(b.preferred_name||b.full_name)));
  setAthletes(merged);
 }
 useEffect(()=>{loadTeams()},[allowed,user?.id,roles.join("|")]);
 useEffect(()=>{if(teamId){setSeasonId("");loadSeasons(teamId);loadAthletes()}else{setSeasons([]);setMembers([])}},[teamId]);
 useEffect(()=>{if(seasonId)loadMembers(seasonId);else setMembers([])},[seasonId]);
 const team=teams.find(t=>t.id===teamId),season=seasons.find(x=>x.id===seasonId),draft=season?.status==="draft";
 const announcementMembers=members.filter(m=>["selected","retained"].includes(m.membership_status)).slice().sort((a,b)=>(a.squad_number??999)-(b.squad_number??999)||String(a.player_name||"").localeCompare(String(b.player_name||"")));
 const eligibleAthletes=athletes.filter(a=>!members.some(m=>m.athlete_id===a.id&&m.membership_status!=="released"));
 const announcementTeamName=season?.team_name_snapshot||team?.name||"CUT Team";
 function mapSocialContentRow(row){
  const d=new Date(row.scheduled_at),pad=n=>String(n).padStart(2,"0");
  return {...row,date:d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()),time:pad(d.getHours())+":"+pad(d.getMinutes()),idea:row.content_idea,caption:row.caption,format:row.content_format};
 }
 async function loadApprovedSocialAssets(id=seasonId){
  if(!supabase||!id){setSocialAssets([]);setSocialAssetId("");return;}
  const {data,error:e}=await supabase.from("team_hub_media_assets").select("id,title,asset_type,storage_path,original_filename").eq("season_id",id).eq("approval_status","approved").order("created_at",{ascending:false});
  if(e){setError("Could not load approved media for the content calendar: "+e.message);setSocialAssets([]);return;}
  const signed=await Promise.all((data||[]).map(async asset=>{const {data:link}=await supabase.storage.from("cut-sport-media").createSignedUrl(asset.storage_path,600);return {...asset,signedUrl:link?.signedUrl||null};}));
  setSocialAssets(signed);
 }
 async function loadSocialPlan(id=seasonId){
  if(!supabase||!id){setSocialPlan([]);return;}
  setSocialLoading(true);
  const {data,error:e}=await supabase.from("team_hub_social_content").select("id,season_id,platform,content_format,scheduled_at,content_idea,caption,status,media_asset_id,created_by,updated_by,created_at,updated_at").eq("season_id",id).order("scheduled_at",{ascending:true});
  if(e){setError("Could not load the saved social media calendar: "+e.message);setSocialPlan([]);}
  else setSocialPlan((data||[]).map(mapSocialContentRow));
  setSocialLoading(false);
 }
 useEffect(()=>{setSocialPlan([]);setSocialAssets([]);setSocialAssetId("");if(seasonId){loadSocialPlan(seasonId);loadApprovedSocialAssets(seasonId);}},[seasonId,season?.status]);
 const announcementText=[
  "CUT SPORT · THE BLUES",
  announcementTeamName+" · "+(season?.season_label||"Current season"),
  announcementTitle.trim()||"Squad announcement",
  announcementMessage.trim(),
  "",
  "CONFIRMED SQUAD",
  ...announcementMembers.map((m,i)=>(i+1)+". "+(m.player_name||"Athlete")+(m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:"")+(m.position?" · "+m.position:"")),
  "",
  "#CUTSport #TheBlues"
 ].join("\n");
 function escapeAnnouncementHtml(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
 async function copySquadAnnouncement(){
  if(season?.status!=="in_progress"||!announcementMembers.length)return;
  try{await navigator.clipboard.writeText(announcementText);setNotice("Squad announcement copied. You can paste it into your approved CUT Sport communication channel.");}
  catch(e){setError("Copy is unavailable in this browser. Use Share or Print instead.");}
 }
 async function shareSquadAnnouncement(){
  if(season?.status!=="in_progress"||!announcementMembers.length)return;
  try{
   if(navigator.share){await navigator.share({title:announcementTeamName+" · Squad announcement",text:announcementText});setNotice("Share sheet opened for the squad announcement.");}
   else{await navigator.clipboard.writeText(announcementText);setNotice("This browser does not offer a share sheet, so the announcement text was copied instead.");}
  }catch(e){if(e?.name!=="AbortError")setError("The announcement could not be shared from this browser.");}
 }
 async function addSocialPlanItem(e){
  e.preventDefault();
  if(!season||season.status!=="in_progress"||!socialDate||!socialIdea.trim()||!socialCaption.trim()||socialSaving)return;
  const scheduled=new Date(socialDate+"T"+(socialTime||"18:00"));
  if(Number.isNaN(scheduled.getTime())){setError("Choose a valid publishing date and time.");return;}
  setSocialSaving(true);setError("");setNotice("");
  const payload={season_id:season.id,platform:socialPlatform,content_format:socialFormat,scheduled_at:scheduled.toISOString(),content_idea:socialIdea.trim(),caption:socialCaption.trim(),status:"planned",media_asset_id:socialAssetId||null,created_by:user.id,updated_by:user.id};
  const {data,error:e1}=await supabase.from("team_hub_social_content").insert(payload).select("id,season_id,platform,content_format,scheduled_at,content_idea,caption,status,media_asset_id,created_by,updated_by,created_at,updated_at").single();
  if(e1)setError("Could not save this calendar item: "+e1.message);
  else{setSocialPlan(current=>[...current,mapSocialContentRow(data)].sort((a,b)=>a.scheduled_at.localeCompare(b.scheduled_at)));setSocialIdea("");setSocialCaption("");setSocialAssetId("");setNotice("Content item saved to the shared team calendar.");}
  setSocialSaving(false);
 }
 async function removeSocialPlanItem(id){
  if(!season||season.status!=="in_progress"||socialSaving)return;
  setSocialSaving(true);setError("");
  const {error:e}=await supabase.from("team_hub_social_content").delete().eq("id",id).eq("season_id",season.id);
  if(e)setError("Could not remove this calendar item: "+e.message);
  else{setSocialPlan(current=>current.filter(item=>item.id!==id));setNotice("Calendar item removed.");}
  setSocialSaving(false);
 }
 async function updateSocialPlanStatus(id,status){
  if(!season||season.status!=="in_progress"||socialSaving)return;
  setSocialSaving(true);setError("");
  const {data,error:e}=await supabase.from("team_hub_social_content").update({status,updated_by:user.id}).eq("id",id).eq("season_id",season.id).select("id,status").maybeSingle();
  if(e||!data)setError("Could not update the calendar status: "+(e?.message||"No authorised row was updated."));
  else{setSocialPlan(current=>current.map(item=>item.id===id?{...item,status:data.status}:item));setNotice("Calendar status updated.");}
  setSocialSaving(false);
 }
 function copySocialPlan(){
  const content=socialPlan.map((item,i)=>(i+1)+". "+item.date+" "+item.time+" · "+item.platform+" · "+item.format+" · "+item.status+"\n"+item.idea+"\n"+item.caption).join("\n\n");
  if(!content)return;
  navigator.clipboard.writeText(content).then(()=>setNotice("Saved social media calendar copied." )).catch(()=>setError("Copy is unavailable in this browser. Use Print to export the schedule."));
 }
 function printSocialPlan(){
  if(!socialPlan.length)return;
  const esc=escapeAnnouncementHtml;
  const rows=socialPlan.map((item,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(item.date)+' · '+esc(item.time)+'</td><td>'+esc(item.platform)+'</td><td>'+esc(item.format)+'</td><td>'+esc(item.idea)+'</td><td>'+esc(item.caption).replace(/\n/g,"<br>")+'</td></tr>').join("");
  const content='<p><b>'+esc(announcementTeamName)+'</b> · Season '+esc(season?.season_label||"—")+'</p><p>Prepared content items: '+socialPlan.length+'</p><table><thead><tr><th>#</th><th>Publish date / time</th><th>Platform</th><th>Format</th><th>Content idea</th><th>Caption</th></tr></thead><tbody>'+rows+'</tbody></table><p class="muted">Planning document only. Posts are not scheduled or published automatically.</p>';
  if(!openCutPrintableReport(announcementTeamName+" · Social media content plan","CUT SPORT · SOCIAL MEDIA PLANNER",content,false))setError("Allow pop-ups for CUT Sport to print the content plan.");
 }
 function printGeneratedSquadAnnouncement(){
  if(season?.status!=="in_progress"||!announcementMembers.length)return;
  const esc=escapeAnnouncementHtml;
  const players=announcementMembers.map((m,i)=>'<li><b>'+esc(m.player_name||"Athlete")+'</b>'+(m.squad_number!==null&&m.squad_number!==undefined?' · #'+esc(m.squad_number):"")+(m.position?' · '+esc(m.position):"")+'</li>').join("");
  const content='<p><b>'+esc(announcementTeamName)+'</b> · Season '+esc(season.season_label||"—")+'</p><h2>'+esc(announcementTitle.trim()||"Squad announcement")+'</h2><p>'+esc(announcementMessage.trim()).replace(/\n/g,"<br>")+'</p><h2>Confirmed squad · '+announcementMembers.length+' athletes</h2><ol>'+players+'</ol><p class="muted">This announcement is generated from the active team season roster. Check the latest team communication before distribution.</p>';
  if(!openCutPrintableReport(announcementTeamName+" · Squad announcement","CUT SPORT · DIGITAL SQUAD ANNOUNCEMENT",content,false,{report_type:"squad_announcement",scope_label:announcementTeamName+" · "+season.season_label,season_id:season.id,period_start:season.starts_on||null,period_end:season.ends_on||null}))setError("Allow pop-ups for CUT Sport to print the squad announcement.");
 }
 async function createSeason(e){
  e.preventDefault();if(!team||!seasonLabel.trim()||busy)return;
  if(startsOn&&endsOn&&endsOn<startsOn){setError("The season end date must be on or after its start date.");return;}
  setBusy(true);setError("");setNotice("");
  const {data,error:e1}=await supabase.from("team_hub_seasons").insert({team_id:team.id,sport_id:team.sport_id,season_label:seasonLabel.trim(),starts_on:startsOn||null,ends_on:endsOn||null,created_by:user.id}).select("id").single();
  if(e1)setError(e1.code==="23505"?"A season with that name already exists for this team.":e1.message);
  else{setSeasonLabel("");setStartsOn("");setEndsOn("");await loadSeasons(team.id);setSeasonId(data.id);setNotice("Season draft created. Add or retain players, then submit the squad to activate its team hub.");}
  setBusy(false);
 }
 async function addPlayer(e){
  e.preventDefault();const athlete=athletes.find(a=>a.id===athleteId);if(!season||!athlete||!draft||busy)return;
  setBusy(true);setError("");setNotice("");
  const {error:e1}=await supabase.from("team_hub_season_members").insert({season_id:season.id,team_id:team.id,sport_id:team.sport_id,athlete_id:athlete.id,position:athlete.team_membership_position??athlete.position??null,squad_number:athlete.team_membership_squad_number??athlete.squad_number??null,selected_by:user.id});
  if(e1)setError(e1.code==="23505"?"This player is already on this season's squad.":e1.message);
  else{setAthleteId("");setNotice("Player added to the season draft.");await loadMembers(season.id);}
  setBusy(false);
 }
 async function retainPrevious(){
  if(!season||!draft||busy)return;
  const previous=seasons.find(x=>x.id!==season.id&&x.status==="completed");
  if(!previous){setError("There is no previous completed season with a submitted squad to retain.");return;}
  setBusy(true);setError("");setNotice("");
  const {data,error:e1}=await supabase.from("team_hub_season_members").select("athlete_id,position,squad_number").eq("season_id",previous.id).in("membership_status",["selected","retained"]);
  if(e1){setError(e1.message);setBusy(false);return;}
  if(!data?.length){setError("The previous season has no saved squad members.");setBusy(false);return;}
  const rows=data.map(x=>({...x,season_id:season.id,team_id:team.id,sport_id:team.sport_id,membership_status:"retained",selected_by:user.id}));
  const {error:e2}=await supabase.from("team_hub_season_members").upsert(rows,{onConflict:"season_id,athlete_id",ignoreDuplicates:true});
  if(e2)setError(e2.message);else{setNotice("Returning players copied from "+previous.season_label+". Review the new squad before submitting.");await loadMembers(season.id);}
  setBusy(false);
 }
 async function releaseMember(member){
  if(!season||!draft||busy)return;
  setBusy(true);setError("");const {error:e}=await supabase.from("team_hub_season_members").update({membership_status:"released"}).eq("id",member.id);
  if(e)setError(e.message);else{setNotice("Player removed from the draft squad. Previous-season records remain unchanged.");await loadMembers(season.id);}setBusy(false);
 }
 async function submitSquad(){
  if(!season||!draft||busy)return;
  if(!window.confirm("Submit this squad and activate the "+season.season_label+" team hub? Complete the previous in-progress season first; its history will remain available."))return;
  setBusy(true);setError("");setNotice("");
  const {error:e}=await supabase.rpc("submit_team_hub_squad",{p_season_id:season.id});
  if(e)setError(e.message);else{setNotice("Squad submitted. The team hub is now active for this season.");await loadSeasons(team.id);}
  setBusy(false);
 }
 async function completeSeason(){
  if(!season||season.status!=="in_progress"||busy)return;
  if(!window.confirm("End this season? Players will no longer be able to post, respond to polls or interact in this season's hub. Its history will remain available."))return;
  setBusy(true);setError("");const {error:e}=await supabase.from("team_hub_seasons").update({status:"completed"}).eq("id",season.id);
  if(e)setError(e.message);else{setNotice("Season completed. Its team hub is now read-only for players.");await loadSeasons(team.id);}setBusy(false);
 }
 if(!allowed)return <><Header title="Team season access required" back/><main className="page"><Empty title="Restricted area" body="Only authorised sport administrators, coaches and team managers can manage season squads."/></main></>;
 return <><Header title="Team seasons & squads" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">SQUAD RENEWAL · TEAM HUB</span><h1>Manage team seasons.</h1><p>Create a season draft, retain returning players from a previous squad, add new players, then submit the approved squad to activate its dedicated team hub.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="admin-notice">{notice}</p>}
  <div className="form-card"><label>Team<select value={teamId} onChange={e=>setTeamId(e.target.value)}><option value="">Choose a team you manage</option>{teams.map(t=><option key={t.id} value={t.id}>{t.sports?.name||"Sport"} · {t.name} · {t.season||"Season not labelled"}</option>)}</select></label></div>
  {!teams.length&&<Empty title="No active team assignment" body="This account has no active coach or team-manager assignment to an active CUT team. Ask the sport administrator to review the team assignment."/>}
  {team&&<Section title={"Create a season · "+team.name}><form className="form-card" onSubmit={createSeason}><label>Season label<input required maxLength="80" value={seasonLabel} onChange={e=>setSeasonLabel(e.target.value)} placeholder="e.g. 2027"/></label><div className="form-grid"><label>Start date<input type="date" value={startsOn} onChange={e=>setStartsOn(e.target.value)}/></label><label>End date<input type="date" value={endsOn} onChange={e=>setEndsOn(e.target.value)}/></label></div><button className="btn primary" disabled={busy||!seasonLabel.trim()}>Create season draft</button></form><p className="muted">Squad candidates are drawn from approved athlete profiles assigned to this team, including active team memberships. Adding a candidate below is an explicit season selection; it does not change their permanent team membership.</p></Section>}
  {team&&<Section title="Season history">{seasons.length?seasons.map(x=><article className="performance-record" key={x.id}><div className="performance-record-head"><div><b>{x.season_label}</b><small>{x.starts_on||"Start date not set"} · {x.ends_on||"End date not set"}</small></div><span className="status-pill">{x.status.replace("_"," ")}</span></div><button className="btn secondary" type="button" onClick={()=>setSeasonId(x.id)}>Manage squad</button><Link className="btn secondary" to={"/team-hub/"+x.id}>Open hub</Link></article>):<Empty title="No managed seasons yet" body="Create a season draft above. Existing historical competition seasons have not been automatically converted into team hubs."/ >}</Section>}
  {season&&<Section title={"Squad · "+season.season_label}><div className="form-card"><p className="muted">{season.status==="draft"?"This is a draft. Only selected players will receive access after squad submission.":season.status==="in_progress"?"This season is active. Its approved squad can interact in the team hub.":"This season is completed. Its roster and team hub history are retained."}</p>
   {draft&&<><button className="btn secondary" type="button" disabled={busy} onClick={retainPrevious}>Retain players from previous season</button>{eligibleAthletes.length>0?<form onSubmit={addPlayer}><label>Add approved athlete<select required value={athleteId} onChange={e=>setAthleteId(e.target.value)}><option value="">Choose athlete</option>{eligibleAthletes.map(a=><option key={a.id} value={a.id}>{a.preferred_name||a.full_name}{a.squad_number!==null&&a.squad_number!==undefined?" · #"+a.squad_number:""}</option>)}</select></label><button className="btn primary" disabled={busy||!athleteId}>Add to draft squad</button></form>:athletes.length>0?<p className="muted">All approved athletes for this team are already on this draft. You can retain previous players or review the athlete list.</p>:<div className="admin-notice"><ShieldCheck/><div><b>No approved athletes available for this team yet</b><p>Register each athlete in Athlete Management, assign this exact team as their primary team, and have the profile approved. Pending profiles cannot be selected into a squad.</p><Link to="/admin/athletes">Open Athlete Management</Link></div></div>}</>}
   {members.length?members.map(m=><div className="player-history-row" key={m.id}><div><b>{m.player_name||"Athlete record"}</b><small>{m.position||"Position not recorded"}{m.squad_number!==null?" · #"+m.squad_number:""} · {m.membership_status}</small></div>{draft&&m.membership_status!=="released"&&<button type="button" disabled={busy} onClick={()=>releaseMember(m)}>Remove</button>}</div>):<Empty title="No squad members yet" body="Add players or retain the previous season's squad before submitting."/>}
   {draft&&<button className="btn primary" type="button" disabled={busy||!members.some(m=>["selected","retained"].includes(m.membership_status))} onClick={submitSquad}>Submit squad & activate hub</button>}
   {season.status==="in_progress"&&<><Link className="btn primary" to={"/team-hub/"+season.id}>Open active team hub</Link><button className="btn secondary" type="button" disabled={busy} onClick={completeSeason}>Complete season</button></>}
  </div></Section>}
  {season?.status==="in_progress"&&announcementMembers.length>0&&<Section title="Digital squad announcement generator">
   <p className="muted">Prepare a share-ready announcement from this active season's confirmed roster. Only selected and retained season members are included; draft applicants and released players are excluded.</p>
   <div className="form-card">
    <div className="performance-metric-chips"><span><b>{announcementMembers.length}</b> Confirmed squad members</span><span><b>{season.season_label}</b> Active season</span></div>
    <label>Announcement headline<input maxLength="120" value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)} placeholder="Our squad is set!"/></label>
    <label>Announcement message<textarea rows={3} maxLength={1200} value={announcementMessage} onChange={e=>setAnnouncementMessage(e.target.value)} placeholder="Write a message to athletes and supporters."/></label>
    <div className="performance-record"><span className="eyebrow">CUT SPORT · THE BLUES</span><h3>{announcementTeamName} · {season.season_label}</h3><h2>{announcementTitle.trim()||"Squad announcement"}</h2><p>{announcementMessage||"Add an announcement message above."}</p><h3>Confirmed squad</h3><ol>{announcementMembers.map((m,i)=><li key={m.id}>{m.player_name||"Athlete"}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}{m.position?" · "+m.position:""}</li>)}</ol><small className="muted">Generated from the active season roster · {announcementMembers.length} members</small></div>
    <div className="review-actions"><button type="button" className="btn secondary" disabled={!announcementMembers.length} onClick={copySquadAnnouncement}>Copy announcement text</button><button type="button" className="btn secondary" disabled={!announcementMembers.length} onClick={shareSquadAnnouncement}>Share announcement</button><button type="button" className="btn primary" disabled={!announcementMembers.length} onClick={printGeneratedSquadAnnouncement}>Print branded announcement</button></div>
    <small className="muted">Sharing uses your device's share sheet when supported. Otherwise, the text is copied. This tool does not publish automatically to CUT Sport social accounts.</small>
   </div>
  </Section>}
  <Section title="Persistent social media calendar">
   <p className="muted">A shared calendar saved to CUT Sport's database. Authorised staff assigned to this team can revisit its content plan across devices. Status updates are manual; posts are never published automatically.</p>
   <div className="performance-record-head"><div><b>{announcementTeamName} · {season?.season_label||"Season"}</b><small>{socialPlan.length} saved item(s) · sorted by publishing date</small></div><span className="status-pill">{season?.status==="in_progress"?"Active calendar":"Read-only season"}</span></div>
   {season?.status==="in_progress"&&<form className="form-card" onSubmit={addSocialPlanItem}>
    <h3>Add calendar item</h3>
    <div className="form-grid">
     <label>Platform<select value={socialPlatform} onChange={e=>setSocialPlatform(e.target.value)}><option>Instagram</option><option>Facebook</option><option>TikTok</option><option>YouTube</option><option>CUT official platforms</option></select></label>
     <label>Content format<select value={socialFormat} onChange={e=>setSocialFormat(e.target.value)}><option>Post</option><option>Story</option><option>Reel / Short</option><option>Video</option><option>Graphic</option><option>Carousel</option></select></label>
     <label>Planned date<input type="date" required value={socialDate} onChange={e=>setSocialDate(e.target.value)}/></label>
     <label>Planned time<input type="time" value={socialTime} onChange={e=>setSocialTime(e.target.value)}/></label>
    </div>
    <label>Content idea<input required maxLength="160" value={socialIdea} onChange={e=>setSocialIdea(e.target.value)} placeholder="e.g. Training week highlights"/></label>
    <label>Attach approved media<select value={socialAssetId} onChange={e=>setSocialAssetId(e.target.value)}><option value="">No media attached</option>{socialAssets.map(asset=><option key={asset.id} value={asset.id}>{asset.title} · {asset.asset_type}</option>)}</select></label>
    {socialAssetId&&socialAssets.find(asset=>asset.id===socialAssetId)?.signedUrl&&<div className="admin-notice"><ShieldCheck/><div><b>Approved asset selected</b><p>{socialAssets.find(asset=>asset.id===socialAssetId)?.title} · This file remains private; the calendar only stores its reference.</p></div></div>}
    <label>Caption / copy<textarea required rows={4} maxLength={1800} value={socialCaption} onChange={e=>setSocialCaption(e.target.value)} placeholder="Write the caption, call to action and relevant hashtags."/></label>
    <button className="btn primary" type="submit" disabled={socialSaving||!socialDate||!socialIdea.trim()||!socialCaption.trim()}>{socialSaving?"Saving…":"Save to shared calendar"}</button>
   </form>}
   {socialLoading?<p className="muted">Loading saved calendar…</p>:socialPlan.length?socialPlan.map((item,index)=><article className="performance-record" key={item.id}>
    <div className="performance-record-head"><div><b>{item.date} · {item.time}</b><small>{item.platform} · {item.format}</small></div>{season?.status==="in_progress"?<button type="button" className="btn secondary" disabled={socialSaving} onClick={()=>removeSocialPlanItem(item.id)}>Remove</button>:<span className="status-pill">Archived</span>}</div>
    <b>{index+1}. {item.idea}</b><p>{item.caption}</p>{item.media_asset_id&&<div className="admin-notice"><ShieldCheck/><div><b>Approved media attached</b><p>{socialAssets.find(asset=>asset.id===item.media_asset_id)?.title||"Linked approved asset"}</p>{socialAssets.find(asset=>asset.id===item.media_asset_id)?.signedUrl&&<a href={socialAssets.find(asset=>asset.id===item.media_asset_id).signedUrl} target="_blank" rel="noreferrer">Open private media preview</a>}</div></div>}
    <div className="form-grid"><label>Workflow status<select value={item.status} disabled={season?.status!=="in_progress"||socialSaving} onChange={e=>updateSocialPlanStatus(item.id,e.target.value)}><option value="planned">Planned</option><option value="ready">Ready for publishing</option><option value="published">Published (manually)</option><option value="cancelled">Cancelled</option></select></label><small className="muted">Last updated {new Date(item.updated_at).toLocaleString()}</small></div>
   </article>):<Empty title="No saved calendar items" body="Add the first post, story, reel or video to this team's shared content calendar."/ >}
   <div className="review-actions"><button type="button" className="btn secondary" disabled={!socialPlan.length} onClick={copySocialPlan}>Copy calendar</button><button type="button" className="btn primary" disabled={!socialPlan.length} onClick={printSocialPlan}>Print content plan</button></div>
   <small className="muted">Only staff with permission to manage this exact team season can view or edit its calendar. Completed seasons remain available as read-only history.</small>
  </Section>
  <div className="admin-notice"><ShieldCheck/><div><b>Season access rules</b><p>Only approved athletes whose canonical player profile is claimed by their own account can participate. Coaches and team managers retain access to previous seasons. Completed seasons are read-only for players; a newly submitted squad activates the next season.</p></div></div>
 </main></>;
}

function TeamHub({user,roles=[]}) {
 const {seasonId}=useParams();
 const [season,setSeason]=useState(null),[members,setMembers]=useState([]),[posts,setPosts]=useState([]),[polls,setPolls]=useState([]),[options,setOptions]=useState([]),[responses,setResponses]=useState([]),[attendanceRows,setAttendanceRows]=useState([]),[developmentNotes,setDevelopmentNotes]=useState([]),[playerActions,setPlayerActions]=useState([]),[myProfiles,setMyProfiles]=useState([]),[myAthletes,setMyAthletes]=useState([]),[staffScope,setStaffScope]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [postType,setPostType]=useState("practice"),[title,setTitle]=useState(""),[body,setBody]=useState(""),[startsAt,setStartsAt]=useState(""),[venue,setVenue]=useState("");
 const [pollType,setPollType]=useState("attendance"),[question,setQuestion]=useState(""),[pollOptions,setPollOptions]=useState("Attending\nNot attending\nUnsure"),[attendancePracticeId,setAttendancePracticeId]=useState("");
 const [reviewMemberId,setReviewMemberId]=useState(""),[reviewDate,setReviewDate]=useState(localDateKey()),[reviewCategory,setReviewCategory]=useState("technical"),[progressSummary,setProgressSummary]=useState(""),[developmentFocus,setDevelopmentFocus]=useState(""),[nextAction,setNextAction]=useState(""),[followUpOn,setFollowUpOn]=useState("");
 const [attendanceScannerPracticeId,setAttendanceScannerPracticeId]=useState(""),[scannedAttendanceMember,setScannedAttendanceMember]=useState(null);
 const [fixtureAttendanceRows,setFixtureAttendanceRows]=useState([]),[seasonFixtures,setSeasonFixtures]=useState([]),[approvedMatchStats,setApprovedMatchStats]=useState([]),[availabilityRecords,setAvailabilityRecords]=useState([]),[availabilityMemberId,setAvailabilityMemberId]=useState(""),[availabilityStatus,setAvailabilityStatus]=useState("unavailable"),[availabilityReason,setAvailabilityReason]=useState("undisclosed"),[availabilityFrom,setAvailabilityFrom]=useState(localDateKey()),[availabilityExpectedReturn,setAvailabilityExpectedReturn]=useState(""),[availabilityNote,setAvailabilityNote]=useState(""),[attendanceScannerFixtureId,setAttendanceScannerFixtureId]=useState(""),[scannedFixtureAttendanceMember,setScannedFixtureAttendanceMember]=useState(null);
 useEffect(()=>{setStaffScope(false);setAvailabilityRecords([]);setPlayerActions([]);setApprovedMatchStats([]);},[seasonId,user?.id]);
 async function load(){
  if(!supabase||!user?.id){setSeason(null);setMembers([]);setPlayerActions([]);setAvailabilityRecords([]);setStaffScope(false);setMyProfiles([]);setMyAthletes([]);return;}
  setBusy(true);setError("");
  const {data:s,error:se}=await supabase.from("team_hub_seasons").select("id,team_id,sport_id,season_label,status,starts_on,ends_on,team_name_snapshot,team_category_snapshot,sports(name)").eq("id",seasonId).maybeSingle();
  if(se||!s){setError(se?.message||"This team hub is unavailable or you are not authorised to view it.");setSeason(null);setAvailabilityRecords([]);setApprovedMatchStats([]);setPlayerActions([]);setStaffScope(false);setBusy(false);return;}
  const [m,p,pl,prof,athletes,attendance,fixtureAttendance,fixtureRows,development]=await Promise.all([
   supabase.from("team_hub_season_members").select("id,athlete_id,player_profile_id,player_name,membership_status,position,squad_number").eq("season_id",seasonId).in("membership_status",["selected","retained"]),
   supabase.from("team_hub_posts").select("id,post_type,status,title,body,starts_at,ends_at,venue,status_note,created_at,updated_at,created_by").eq("season_id",seasonId).order("created_at",{ascending:false}).limit(100),
   supabase.from("team_hub_polls").select("id,post_id,poll_type,question,status,closes_at,created_at").eq("season_id",seasonId).order("created_at",{ascending:false}).limit(100),
   supabase.from("player_profiles").select("id").eq("claimed_by",user.id),
   supabase.from("athletes").select("id,player_profile_id").eq("profile_id",user.id),
   supabase.from("team_hub_practice_attendance").select("id,practice_post_id,season_member_id,status,note,marked_by,marked_at").eq("season_id",seasonId),
   supabase.from("team_hub_fixture_attendance").select("id,fixture_id,season_member_id,status,note,marked_by,marked_at").eq("season_id",seasonId),
   supabase.from("fixtures").select("id,team_id,sport_id,opponent,venue,starts_at,status,home_score,away_score,competitions(name)").eq("team_id",s.team_id).order("starts_at",{ascending:true}).limit(100),
   supabase.from("team_hub_player_development_notes").select("id,season_member_id,review_date,category,progress_summary,development_focus,next_action,follow_up_on,created_by,created_at").eq("season_id",seasonId).order("review_date",{ascending:false}).order("created_at",{ascending:false})
  ]);
  const profileIds=(prof.data||[]).map(x=>x.id);
  let linkedAthletes=athletes.data||[];
  let linkedAthleteError=null;
  if(profileIds.length){
   const {data:profileLinked,error:profileLinkError}=await supabase.from("athletes").select("id,player_profile_id").in("player_profile_id",profileIds);
   linkedAthleteError=profileLinkError;
   if(profileLinked)linkedAthletes=[...linkedAthletes,...profileLinked];
  }
  const failure=m.error||p.error||pl.error||prof.error||athletes.error||linkedAthleteError||attendance.error||fixtureAttendance.error||fixtureRows.error||development.error;
  if(failure)setError(failure.message);
  setSeason(s);setMembers(m.data||[]);setPosts(p.data||[]);setPolls(pl.data||[]);setAttendanceRows(attendance.data||[]);setFixtureAttendanceRows(fixtureAttendance.data||[]);setSeasonFixtures((fixtureRows.data||[]).filter(x=>x.status!=="cancelled"));setDevelopmentNotes(development.data||[]);setMyProfiles(profileIds);setMyAthletes([...new Map(linkedAthletes.map(a=>[a.id,a])).values()]);
  let canViewStaffRecords=roles.some(r=>["super_admin","sport_admin"].includes(r));
  if(!canViewStaffRecords){const {data:assignments}=await supabase.from("sport_admin_assignments").select("assignment_role,starts_on,ends_on,is_active").eq("admin_profile_id",user.id).eq("sport_id",s.sport_id).eq("team_id",s.team_id).eq("is_active",true);const today=localDateKey();canViewStaffRecords=(assignments||[]).some(x=>["coach","team_manager"].includes(x.assignment_role)&&(!x.starts_on||x.starts_on<=today)&&(!x.ends_on||x.ends_on>=today));}
  setStaffScope(canViewStaffRecords);
  if(canViewStaffRecords){const [actionResult,statsResult,availabilityResult]=await Promise.all([supabase.from("coach_action_tasks").select("id,season_id,season_member_id,title,description,due_date,priority,status,created_at,completed_at,outcome_review,outcome_reviewed_at,outcome_reviewed_by,assigned_to,created_by,updated_at").eq("season_id",seasonId).order("created_at",{ascending:false}),supabase.from("player_match_statistics").select("id,player_name,player_profile_id,fixture_id,opponent,match_date,metrics,approval_status").eq("team_id",s.team_id).eq("sport_id",s.sport_id).eq("approval_status","approved").order("match_date",{ascending:false}).limit(250),supabase.from("team_hub_player_availability").select("id,season_member_id,status,reason_category,effective_from,expected_return_on,staff_note,created_at").eq("season_id",seasonId).order("effective_from",{ascending:false}).order("created_at",{ascending:false}).limit(500)]);if(actionResult.error){setError("Unable to load private player development actions: "+actionResult.error.message);setPlayerActions([]);}else setPlayerActions(actionResult.data||[]);if(statsResult.error){setError("Unable to load approved player match statistics: "+statsResult.error.message);setApprovedMatchStats([]);}else setApprovedMatchStats(statsResult.data||[]);if(availabilityResult.error){setError("Unable to load staff-only player availability records: "+availabilityResult.error.message);setAvailabilityRecords([]);}else setAvailabilityRecords(availabilityResult.data||[]);}else{setPlayerActions([]);setApprovedMatchStats([]);setAvailabilityRecords([]);}
  const pollIds=(pl.data||[]).map(x=>x.id);
  if(pollIds.length){
   const [o,r]=await Promise.all([
    supabase.from("team_hub_poll_options").select("id,poll_id,label,display_order").in("poll_id",pollIds).order("display_order"),
    supabase.from("team_hub_poll_responses").select("id,poll_id,option_id,player_profile_id,user_id,responded_at").in("poll_id",pollIds)
   ]);
   if(o.error||r.error)setError(o.error?.message||r.error?.message);
   setOptions(o.data||[]);setResponses(r.data||[]);
  }else{setOptions([]);setResponses([]);}
  setBusy(false);
 }
 useEffect(()=>{load()},[seasonId,user?.id,roles.join("|")]);
 useEffect(()=>{
  if(!supabase||!user?.id||!seasonId)return;
  const channel=supabase.channel("team-hub:"+seasonId)
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_seasons",filter:"id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_posts",filter:"season_id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_fixture_attendance",filter:"season_id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_polls",filter:"season_id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_season_members",filter:"season_id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_poll_options"},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_poll_responses",filter:"season_id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"team_hub_player_development_notes",filter:"season_id=eq."+seasonId},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"coach_action_tasks",filter:"season_id=eq."+seasonId},()=>load());
  if(staffScope)channel.on("postgres_changes",{event:"*",schema:"public",table:"team_hub_player_availability",filter:"season_id=eq."+seasonId},()=>load());
  if(staffScope&&season?.team_id){channel
   .on("postgres_changes",{event:"*",schema:"public",table:"fixtures",filter:"team_id=eq."+season.team_id},()=>load())
   .on("postgres_changes",{event:"*",schema:"public",table:"player_match_statistics",filter:"team_id=eq."+season.team_id},()=>load());}
  channel.subscribe();
  return()=>{supabase.removeChannel(channel);};
 },[seasonId,user?.id,roles.join("|"),season?.team_id,staffScope]);
 const myMember=members.find(m=>myProfiles.includes(m.player_profile_id)||myAthletes.some(a=>a.id===m.athlete_id));
 const myPlayerProfileId=myMember?.player_profile_id||myAthletes.find(a=>a.id===myMember?.athlete_id)?.player_profile_id||null;
 const localDate=new Date(),todayKey=[localDate.getFullYear(),String(localDate.getMonth()+1).padStart(2,"0"),String(localDate.getDate()).padStart(2,"0")].join("-");
 const active=season?.status==="in_progress"&&(!season.starts_on||season.starts_on<=todayKey)&&(!season.ends_on||season.ends_on>=todayKey),playerCanInteract=!!myMember&&active,staffCanInteract=staffScope;
 const analyticsPractices=posts.filter(p=>p.post_type==="practice"&&p.status!=="cancelled").sort((a,b)=>new Date(a.starts_at||a.created_at)-new Date(b.starts_at||b.created_at));
 const playerAttendanceStats=members.map(member=>{
  const rows=attendanceRows.filter(a=>a.season_member_id===member.id&&analyticsPractices.some(p=>p.id===a.practice_post_id));
  const presentCount=rows.filter(a=>a.status==="present").length,lateCount=rows.filter(a=>a.status==="late").length,absentCount=rows.filter(a=>a.status==="absent").length,attendedCount=presentCount+lateCount,recordedCount=rows.length;
  return {member,presentCount,lateCount,absentCount,attendedCount,recordedCount,missingCount:Math.max(0,analyticsPractices.length-recordedCount),attendanceRate:recordedCount?Math.round(attendedCount/recordedCount*100):null,lateRate:attendedCount?Math.round(lateCount/attendedCount*100):null};
 });
 function exportSeasonAttendance(){
  const csvRows=[["Player","Squad number","Practices in season view","Present","Late","Absent","Not recorded","Attendance % of recorded check-ins","Late % of attended check-ins"]];
  playerAttendanceStats.forEach(x=>csvRows.push([x.member.player_name||"Squad member",x.member.squad_number??"",analyticsPractices.length,x.presentCount,x.lateCount,x.absentCount,x.missingCount,x.attendanceRate===null?"":x.attendanceRate,x.lateRate===null?"":x.lateRate]));
  csvRows.push([]);
  csvRows.push(["Practice","Date","Player","Poll response","Actual check-in"]);
  analyticsPractices.forEach(practice=>{
   const poll=polls.find(p=>p.post_id===practice.id&&p.poll_type==="attendance"),choices=poll?options.filter(o=>o.poll_id===poll.id):[],pollRows=poll?responses.filter(r=>r.poll_id===poll.id):[];
   members.forEach(member=>{const response=pollRows.find(r=>r.player_profile_id&&r.player_profile_id===member.player_profile_id);const record=attendanceRows.find(a=>a.practice_post_id===practice.id&&a.season_member_id===member.id);csvRows.push([practice.title,dateTimeLabel(practice.starts_at),member.player_name||"Squad member",choices.find(c=>c.id===response?.option_id)?.label||"No response",record?.status||"Not recorded"]);});
  });
  const csv="\uFEFF"+csvRows.map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download="cut-sport-team-hub-attendance-"+(season?.season_label||"season").toLowerCase().replace(/[^a-z0-9]+/g,"-")+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);recordCutReportExport({report_type:"team_season_performance",report_title:"Team Hub Attendance Export",scope_label:(season?.team_name_snapshot||"Team")+" · "+season?.season_label,season_id:season?.id,period_start:season?.starts_on||null,period_end:season?.ends_on||null,output_format:"csv",export_action:"csv_download_started"});
 }
 async function saveAvailabilityRecord(event){
  event.preventDefault();
  if(!active||!staffCanInteract||!availabilityMemberId||!availabilityFrom)return;
  const member=members.find(x=>x.id===availabilityMemberId);
  if(!member){setError("Choose a current squad member.");return;}
  if(availabilityExpectedReturn&&availabilityExpectedReturn<availabilityFrom){setError("Expected return date cannot be earlier than the effective date.");return;}
  setBusy(true);setError("");setNotice("");
  const {error:e}=await supabase.from("team_hub_player_availability").insert({
   season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,season_member_id:member.id,
   status:availabilityStatus,reason_category:availabilityReason,effective_from:availabilityFrom,
   expected_return_on:availabilityExpectedReturn||null,staff_note:availabilityNote.trim()||null,created_by:user.id
  });
  if(e)setError("Unable to save player availability update: "+e.message);
  else{setNotice("Availability update recorded for "+(member.player_name||"the selected player")+". Previous entries remain in the history.");setAvailabilityNote("");setAvailabilityExpectedReturn("");await load();}
  setBusy(false);
 }
 async function saveDevelopmentReview(event){
  event.preventDefault();
  if(!active||!staffCanInteract||!reviewMemberId||!progressSummary.trim())return;
  const member=members.find(x=>x.id===reviewMemberId);
  if(!member){setError("Choose a current squad member.");return;}
  setBusy(true);setError("");setNotice("");
  const {error:e}=await supabase.from("team_hub_player_development_notes").insert({
   season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,season_member_id:member.id,
   review_date:reviewDate,category:reviewCategory,progress_summary:progressSummary.trim(),
   development_focus:developmentFocus.trim()||null,next_action:nextAction.trim()||null,
   follow_up_on:followUpOn||null,created_by:user.id
  });
  if(e)setError("Unable to save private coaching note: "+e.message);
  else{setNotice("Private development review saved for "+(member.player_name||"the selected player")+".");setProgressSummary("");setDevelopmentFocus("");setNextAction("");setFollowUpOn("");setReviewMemberId(member.id);await load();}
  setBusy(false);
 }
 async function handleAttendanceQrScan(raw){
  const match=String(raw||"").trim().match(/^CUTPLAYER:([0-9a-f-]{36})$/i);
  if(!match){setError("This is not a valid CUT Sport player QR code.");return;}
  setError("");setNotice("");setScannedAttendanceMember(null);
  const {data:profileRecord,error:profileError}=await supabase.from("player_profiles").select("id,full_name,display_name,claimed_by,claimed_at,profile_visibility").eq("id",match[1]).maybeSingle();
  if(profileError){setError("Could not verify this player profile: "+profileError.message);return;}
  if(!profileRecord||profileRecord.profile_visibility!=="public"||!profileRecord.claimed_by||!profileRecord.claimed_at){setError("This player profile is not publicly visible and verified as claimed.");return;}
  const member=members.find(m=>m.player_profile_id===profileRecord.id);
  if(!member){setError("This player is not on the selected team season roster. Register and approve the player before taking attendance.");return;}
  const practice=posts.find(p=>p.id===attendanceScannerPracticeId);
  if(!practice||practice.post_type!=="practice"||practice.status==="cancelled"){setError("Select an active practice before scanning a player.");return;}
  setScannedAttendanceMember({member,practice,profileName:profileRecord.display_name||profileRecord.full_name});
  setAttendanceScannerPracticeId("");
  setNotice("Player QR verified. Confirm the player's identity in person before recording attendance.");
 }
 async function handleFixtureAttendanceQrScan(raw){
  const match=String(raw||"").trim().match(/^CUTPLAYER:([0-9a-f-]{36})$/i);
  if(!match){setError("This is not a valid CUT Sport player QR code.");return;}
  setError("");setNotice("");setScannedFixtureAttendanceMember(null);
  const {data:profileRecord,error:profileError}=await supabase.from("player_profiles").select("id,full_name,display_name,claimed_by,claimed_at,profile_visibility").eq("id",match[1]).maybeSingle();
  if(profileError){setError("Could not verify this player profile: "+profileError.message);return;}
  if(!profileRecord||profileRecord.profile_visibility!=="public"||!profileRecord.claimed_by||!profileRecord.claimed_at){setError("This player profile is not publicly visible and verified as claimed.");return;}
  const member=members.find(m=>m.player_profile_id===profileRecord.id);
  if(!member){setError("This player is not on the selected team season roster. Register and approve the player before taking attendance.");return;}
  const fixture=seasonFixtures.find(f=>f.id===attendanceScannerFixtureId);
  if(!fixture||fixture.status==="cancelled"||fixture.team_id!==season.team_id||fixture.sport_id!==season.sport_id){setError("Select a valid, non-cancelled fixture for this team before scanning.");return;}
  setScannedFixtureAttendanceMember({member,fixture,profileName:profileRecord.display_name||profileRecord.full_name});
  setAttendanceScannerFixtureId("");
  setNotice("Player QR verified. Confirm the player's identity in person before recording match-day attendance.");
 }
 async function markFixtureAttendance(fixture,member,status){
  if(!active||!staffCanInteract||!fixture?.id||fixture.status==="cancelled"||!member?.id)return;
  setBusy(true);setError("");setNotice("");
  const {error:e}=await supabase.from("team_hub_fixture_attendance").upsert({fixture_id:fixture.id,season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,season_member_id:member.id,status,marked_by:user.id},{onConflict:"fixture_id,season_member_id"});
  if(e)setError("Unable to save match-day attendance: "+e.message);
  else{setNotice("Match-day attendance updated for "+(member.player_name||"the selected squad member")+".");await load();}
  setBusy(false);
 }
 function downloadMatchAttendanceCsv(rows,filename,heading){
  const detailed=rows.some(x=>x.fixture);const csvRows=[heading,detailed?["Fixture","Date","Player","Squad number","Match attendance","Recorded at"]:["Player","Squad number","Match attendance","Recorded at"]];
  rows.forEach(({member,record,fixture})=>csvRows.push(detailed?[fixture?.opponent||"Fixture",dateTimeLabel(fixture?.starts_at),member.player_name||"Squad member",member.squad_number??"",record?.status||"Not recorded",record?.marked_at?dateTimeLabel(record.marked_at):""]:[member.player_name||"Squad member",member.squad_number??"",record?.status||"Not recorded",record?.marked_at?dateTimeLabel(record.marked_at):""]));
  const csv="\uFEFF"+csvRows.map(row=>row.map(v=>'"'+String(v??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  recordCutReportExport({report_type:"team_match_attendance",report_title:"Match-day Attendance Register",scope_label:(season?.team_name_snapshot||"Team")+" · "+heading[1],season_id:season?.id,output_format:"csv",export_action:"csv_download_started"});
 }
 function exportFixtureAttendance(fixture){
  const rows=members.map(member=>({member,record:fixtureAttendanceRows.find(a=>a.fixture_id===fixture.id&&a.season_member_id===member.id)}));
  const slug=(value)=>String(value||"fixture").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  downloadMatchAttendanceCsv(rows,"cut-sport-match-register-"+slug(fixture.opponent)+".csv",["CUT Sport Match Register","vs "+fixture.opponent,dateTimeLabel(fixture.starts_at),fixture.venue||"Venue TBC",fixture.competitions?.name||""]);
 }
 function exportPlayerMatchHistory(){
  const rows=[];
  members.forEach(member=>seasonFixtures.forEach(fixture=>{const record=fixtureAttendanceRows.find(a=>a.fixture_id===fixture.id&&a.season_member_id===member.id);rows.push({member,fixture,record:record||null});}));
  downloadMatchAttendanceCsv(rows,"cut-sport-player-match-history-"+String(season?.season_label||"season").toLowerCase().replace(/[^a-z0-9]+/g,"-")+".csv",["CUT Sport Player Match History","Season: "+(season?.season_label||"")]);
 }
 function exportSinglePlayerMatchHistory(member){
  const rows=seasonFixtures.map(fixture=>({member,fixture,record:fixtureAttendanceRows.find(a=>a.fixture_id===fixture.id&&a.season_member_id===member.id)||null}));
  const slug=String(member.player_name||"player").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  downloadMatchAttendanceCsv(rows,"cut-sport-player-match-history-"+slug+".csv",["CUT Sport Player Match History",member.player_name||"Squad member"]);
 }
 async function markPracticeAttendance(practice,member,status){
  if(!active||!staffCanInteract||practice.post_type!=="practice"||practice.status==="cancelled"||!member?.id)return;
  setBusy(true);setError("");setNotice("");
  const {error:e}=await supabase.from("team_hub_practice_attendance").upsert({practice_post_id:practice.id,season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,season_member_id:member.id,status,marked_by:user.id},{onConflict:"practice_post_id,season_member_id"});
  if(e)setError("Unable to save practice check-in: "+e.message);
  else{setNotice("Actual attendance updated for "+(member.player_name||"the selected squad member")+".");await load();}
  setBusy(false);
 }
 async function createPost(event){
  event.preventDefault();if(!active||!title.trim())return;
  setBusy(true);setError("");setNotice("");
  const {data:createdPost,error:e}=await supabase.from("team_hub_posts").insert({season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,post_type:postType,title:title.trim(),body:body.trim()||null,starts_at:postType==="practice"&&startsAt?new Date(startsAt).toISOString():null,venue:postType==="practice"?venue.trim()||null:null,created_by:user.id}).select("id").single();
  if(e)setError(e.message);else{
   let attendanceError=null;
   if(postType==="practice"){
    const {data:attendancePoll,error:pollError}=await supabase.from("team_hub_polls").insert({season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,post_id:createdPost.id,poll_type:"attendance",question:"Attendance: "+title.trim(),created_by:user.id}).select("id").single();
    if(pollError)attendanceError=pollError;
    else{const {error:optionError}=await supabase.from("team_hub_poll_options").insert(["Attending","Not attending","Unsure"].map((label,i)=>({poll_id:attendancePoll.id,label,display_order:i})));if(optionError)attendanceError=optionError;}
   }
   setTitle("");setBody("");setStartsAt("");setVenue("");setNotice(attendanceError?"Practice published, but its attendance poll could not be created: "+attendanceError.message:"Team update published."+(postType==="practice"?" An attendance poll was added for the squad.":""));await load();
  }setBusy(false);
 }
 async function changePracticeStatus(post,status){
  if(!active||post.post_type!=="practice"||post.status==="cancelled")return;
  const note=window.prompt(status==="postponed"?"Add a postponement update:":"Add a short cancellation reason:");
  if(note===null)return;if(!note.trim()){setError("Add a short update so the squad knows what changed.");return;}
  const changes={status,status_note:note.trim(),updated_at:new Date().toISOString()};
  if(status==="postponed"){
   const revised=window.prompt("Enter the new practice date and time (YYYY-MM-DDTHH:MM):");
   if(revised===null)return;const revisedDate=new Date(revised);
   if(!revised.trim()||Number.isNaN(revisedDate.getTime())){setError("Enter a valid new practice date and time.");return;}
   changes.starts_at=revisedDate.toISOString();
  }
  setBusy(true);setError("");
  const {error:e}=await supabase.from("team_hub_posts").update(changes).eq("id",post.id);
  if(e)setError(e.message);else{setNotice(status==="postponed"?"Practice rescheduled and squad updated.":"Practice cancelled and squad updated.");await load();}setBusy(false);
 }
 async function createPoll(e){
  e.preventDefault();if(!active||!question.trim())return;
  const labels=pollOptions.split("\n").map(x=>x.trim()).filter(Boolean);
  if(labels.length<2||labels.length>8){setError("A poll needs between 2 and 8 answer options.");return;}
  setBusy(true);setError("");setNotice("");
  const {data:p,error:e1}=await supabase.from("team_hub_polls").insert({season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,post_id:pollType==="attendance"&&attendancePracticeId?attendancePracticeId:null,poll_type:pollType,question:question.trim(),created_by:user.id}).select("id").single();
  if(e1){setError(e1.message);setBusy(false);return;}
  const {error:e2}=await supabase.from("team_hub_poll_options").insert(labels.map((label,i)=>({poll_id:p.id,label,display_order:i})));
  if(e2)setError(e2.message);else{setQuestion("");setAttendancePracticeId("");setNotice("Poll published to the active squad.");await load();}setBusy(false);
 }
 async function closePoll(poll){
  if(!active||!staffCanInteract||poll.status!=="open")return;
  if(!window.confirm("Close this poll? Players will no longer be able to submit or change their responses."))return;
  setBusy(true);setError("");
  const {error:e}=await supabase.from("team_hub_polls").update({status:"closed"}).eq("id",poll.id);
  if(e)setError(e.message);else{setNotice("Poll closed. Responses have been preserved.");await load();}setBusy(false);
 }
 async function vote(poll,option){
  if(!playerCanInteract||!myMember)return;
  if(!myPlayerProfileId){setError("Your athlete record is linked to this squad, but its player profile link is missing. Please ask the team manager to link your player profile before voting.");return;}
  setBusy(true);setError("");
  const existing=myResponse(poll);
  const result=existing
   ? await supabase.from("team_hub_poll_responses").update({option_id:option.id}).eq("id",existing.id).select("id").maybeSingle()
   : await supabase.from("team_hub_poll_responses").insert({poll_id:poll.id,option_id:option.id,season_id:season.id,team_id:season.team_id,sport_id:season.sport_id,player_profile_id:myPlayerProfileId,user_id:user.id}).select("id").maybeSingle();
  if(result.error)setError("Unable to save your response: "+result.error.message);
  else{setNotice(existing?"Your response has been updated.":"Your response has been recorded.");await load();}setBusy(false);
 }

 function printPlayerDevelopmentReport(member){
  if(!staffScope||!member||!season)return;
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const reviews=developmentNotes.filter(n=>n.season_member_id===member.id).slice().sort((a,b)=>String(a.review_date||a.created_at).localeCompare(String(b.review_date||b.created_at)));
  const actions=playerActions.filter(a=>a.season_member_id===member.id).slice().sort((a,b)=>String(a.created_at).localeCompare(String(b.created_at)));
  const records=attendanceRows.filter(a=>a.season_member_id===member.id&&analyticsPractices.some(p=>p.id===a.practice_post_id)).slice().sort((a,b)=>{const pa=analyticsPractices.find(p=>p.id===a.practice_post_id),pb=analyticsPractices.find(p=>p.id===b.practice_post_id);return new Date(pa?.starts_at||a.marked_at||0)-new Date(pb?.starts_at||b.marked_at||0);});
  const attended=records.filter(a=>["present","late"].includes(a.status)).length;
  const rate=records.length?Math.round(attended/records.length*100)+"%":"No recorded check-ins";
  const date=value=>value?dateLabel(value):"Not recorded";
  const list=(rows,empty)=>rows.length?rows: null;
  const reviewHtml=reviews.length?reviews.map(n=>'<article><h3>'+esc(n.category||"General")+' review · '+esc(date(n.review_date))+'</h3><p><b>Progress observed:</b> '+esc(n.progress_summary||"Not recorded")+'</p><p><b>Development focus:</b> '+esc(n.development_focus||"Not recorded")+'</p><p><b>Next coaching action:</b> '+esc(n.next_action||"Not recorded")+'</p><p><b>Follow-up:</b> '+esc(date(n.follow_up_on))+'</p></article>').join(""):'<p class="empty">No coaching reviews recorded for this player in this season.</p>';
  const actionHtml=actions.length?actions.map(a=>'<article><h3>'+esc(a.title)+'</h3><p>'+esc(a.description||"No description recorded")+'</p><p><b>Status:</b> '+esc((a.status||"Not recorded").replaceAll("_"," "))+' · <b>Priority:</b> '+esc(a.priority||"Not recorded")+'</p><p><b>Due:</b> '+esc(date(a.due_date))+' · <b>Completed:</b> '+esc(date(a.completed_at))+'</p><p><b>Outcome assessment:</b> '+esc(a.outcome_review||"No outcome assessment recorded")+'</p></article>').join(""):'<p class="empty">No player-linked development actions recorded for this season.</p>';
  const attendanceHtml=records.length?records.map(a=>{const p=analyticsPractices.find(x=>x.id===a.practice_post_id);return '<tr><td>'+esc(p?.title||"Practice")+'</td><td>'+esc(date(p?.starts_at||a.marked_at))+'</td><td>'+esc(a.status)+'</td></tr>';}).join(""):'<tr><td colspan="3">No attendance check-ins recorded for this player.</td></tr>';
  const generated=new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"long",year:"numeric"}).format(new Date());
  const html='<!doctype html><html><head><meta charset="utf-8"><title>CUT Sport · Player Development Report</title><style>*{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#17233a;margin:0;background:#eef2f7}.toolbar{padding:16px;text-align:center;background:#102d57;color:white}.toolbar button{border:0;border-radius:6px;padding:11px 18px;font-weight:700;background:#f5c542;color:#102d57;cursor:pointer}.sheet{max-width:850px;margin:24px auto;background:white;padding:42px;box-shadow:0 4px 24px #17233a20}.brand{border-bottom:6px solid #f5c542;padding-bottom:18px;margin-bottom:24px}.brand strong{font-size:25px;letter-spacing:1px;color:#123766}.brand small{display:block;color:#52647e;margin-top:6px}.eyebrow{color:#b32736;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase}h1{font-size:28px;margin:8px 0}h2{font-size:17px;color:#123766;border-bottom:1px solid #d9e0e9;padding-bottom:8px;margin:28px 0 12px}.meta,.metrics{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.meta div,.metric{background:#f3f6fa;padding:12px;border-radius:6px}.meta small,.metric small{display:block;color:#64748b;font-size:11px;text-transform:uppercase}.meta b,.metric b{display:block;margin-top:5px}.metrics{grid-template-columns:repeat(3,1fr)}article{padding:12px 0;border-bottom:1px solid #e4e9f0;break-inside:avoid}article h3{font-size:14px;margin:0 0 8px;color:#193e6c}p{line-height:1.45;margin:6px 0}.empty{color:#68778b;font-style:italic}table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:9px;border-bottom:1px solid #e4e9f0}th{background:#edf2f8}.foot{border-top:1px solid #d9e0e9;margin-top:28px;padding-top:12px;color:#64748b;font-size:11px}.note{background:#fff8df;border-left:4px solid #f5c542;padding:12px;margin-top:14px;font-size:12px}@media print{body{background:white}.toolbar{display:none}.sheet{margin:0;max-width:none;padding:14mm;box-shadow:none}.sheet h2{break-after:avoid}article{break-inside:avoid}@page{size:A4;margin:10mm}}</style></head><body><div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button><span style="margin-left:12px;font-size:12px">Choose “Save as PDF” in your print destination.</span></div><main class="sheet"><header class="brand"><strong>CUT SPORT</strong><small>PLAYER DEVELOPMENT · CONFIDENTIAL STAFF REPORT</small></header><div class="eyebrow">'+esc(season.sports?.name||"CUT Sport")+' · '+esc(season.team_name_snapshot||"Team")+'</div><h1>Individual Player Development Report</h1><p>Season '+esc(season.season_label)+' · Generated '+esc(generated)+'</p><section class="meta"><div><small>Player</small><b>'+esc(member.player_name||"Player")+'</b></div><div><small>Squad number</small><b>'+esc(member.squad_number===null||member.squad_number===undefined?"Not recorded":"#"+member.squad_number)+'</b></div><div><small>Position / event</small><b>'+esc(member.position||"Not recorded")+'</b></div><div><small>Season membership</small><b>'+esc(member.membership_status||"Selected / retained")+'</b></div></section><h2>Season overview</h2><section class="metrics"><div class="metric"><small>Recorded attendance</small><b>'+esc(rate)+'</b></div><div class="metric"><small>Attendance check-ins</small><b>'+records.length+'</b></div><div class="metric"><small>Coaching reviews</small><b>'+reviews.length+'</b></div><div class="metric"><small>Development actions</small><b>'+actions.length+'</b></div><div class="metric"><small>Completed actions</small><b>'+actions.filter(a=>a.status==="completed").length+'</b></div><div class="metric"><small>Open actions</small><b>'+actions.filter(a=>!["completed","cancelled"].includes(a.status)).length+'</b></div></section><div class="note">Attendance percentage is calculated as Present + Late divided by recorded check-ins only. Practices without a check-in are excluded and are not treated as absences. This report contains recorded information only; no automated player rating or unverified performance statistic is inferred.</div><h2>Coaching reviews</h2>'+reviewHtml+'<h2>Development actions and outcome assessments</h2>'+actionHtml+'<h2>Attendance history</h2><table><thead><tr><th>Practice</th><th>Date</th><th>Recorded status</th></tr></thead><tbody>'+attendanceHtml+'</tbody></table><footer class="foot">Confidential CUT Sport staff record · Prepared from the selected Team Hub season membership. Coaching notes and action outcomes are restricted to authorised staff. Generated '+esc(generated)+'.</footer></main></body></html>';
  const reportWindow=window.open("","_blank");
  if(!reportWindow){setError("Your browser blocked the report window. Allow pop-ups for CUT Sport and try again.");return;}
  reportWindow.document.open();reportWindow.document.write(html);reportWindow.document.close();recordCutReportExport({report_type:"player_development",report_title:"Individual Player Development Report",scope_label:(season.team_name_snapshot||"Team")+" · "+season.season_label,season_id:season.id,period_start:season.starts_on||null,period_end:season.ends_on||null,output_format:"pdf"});
 }


 function printCurrentTeamSheet(){
  if(!staffScope||!season)return;
  const selected=members.filter(m=>["selected","retained"].includes(m.membership_status));
  const rows=selected.map((m,i)=>'<tr><td>'+(i+1)+'</td><td>'+String(m.player_name||"Player")+'</td><td>'+(m.squad_number===null||m.squad_number===undefined?"—":"#"+m.squad_number)+'</td><td>'+String(m.position||"Not recorded")+'</td><td>'+String(m.membership_status||"")+'</td></tr>').join("");
  const content='<p><b>'+String(season.team_name_snapshot||"CUT Team")+'</b> · Season '+String(season.season_label||"—")+'</p><p class="muted">'+selected.length+' selected / retained squad members · Season status: '+String(season.status||"")+'</p><table><thead><tr><th>No.</th><th>Player</th><th>Squad number</th><th>Position</th><th>Membership</th></tr></thead><tbody>'+(rows||'<tr><td colspan="5">No selected squad members recorded.</td></tr>')+'</tbody></table>';
  if(!openCutPrintableReport((season.team_name_snapshot||"Team")+" · Team sheet","SEASON SQUAD · "+(season.sports?.name||"CUT Sport"),content,false,{report_type:"team_sheet",scope_label:(season.team_name_snapshot||"Team")+" · "+season.season_label,season_id:season.id,period_start:season.starts_on||null,period_end:season.ends_on||null}))setError("Allow pop-ups for CUT Sport to print the team sheet.");
 }
 function printSquadAnnouncement(post){
  if(!staffScope||!season||!post)return;
  const content='<p><b>'+String(season.team_name_snapshot||"CUT Team")+'</b> · Season '+String(season.season_label||"—")+'</p><h2>'+String(post.title||"Squad announcement")+'</h2><p>'+String((post.post_type||"squad_announcement").replaceAll("_"," "))+' · '+dateTimeLabel(post.created_at)+'</p>'+(post.starts_at?'<p><b>Date / time:</b> '+dateTimeLabel(post.starts_at)+'</p>':'')+(post.venue?'<p><b>Venue:</b> '+String(post.venue)+'</p>':'')+'<p>'+String(post.body||"No additional details recorded.")+'</p>'+(post.status_note?'<p><b>Status note:</b> '+String(post.status_note)+'</p>':'')+'<h2>Selected squad</h2><ol>'+members.map(m=>'<li>'+String(m.player_name||"Player")+(m.squad_number!==null&&m.squad_number!==undefined?' · #'+m.squad_number:'')+(m.position?' · '+String(m.position):'')+'</li>').join("")+'</ol>';
  if(!openCutPrintableReport(post.title||"Squad selection announcement","SQUAD SELECTION / ANNOUNCEMENT · "+(season.team_name_snapshot||"CUT Sport"),content,false,{report_type:"squad_announcement",scope_label:(season.team_name_snapshot||"Team")+" · "+season.season_label,season_id:season.id,period_start:season.starts_on||null,period_end:season.ends_on||null}))setError("Allow pop-ups for CUT Sport to print the announcement.");
 }
 function printTeamSeasonReport(){
  if(!staffScope||!season)return;
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const generated=new Intl.DateTimeFormat("en-ZA",{day:"numeric",month:"long",year:"numeric"}).format(new Date());
  const checkins=attendanceRows.filter(a=>analyticsPractices.some(p=>p.id===a.practice_post_id));
  const completed=playerActions.filter(a=>a.status==="completed").length;
  const open=playerActions.filter(a=>!["completed","cancelled"].includes(a.status)).length;
  const playerRows=playerAttendanceStats.map(x=>{
   const reviews=developmentNotes.filter(n=>n.season_member_id===x.member.id);
   const actions=playerActions.filter(a=>a.season_member_id===x.member.id);
   return '<tr><td>'+esc(x.member.player_name||"Squad member")+'</td><td>'+esc(x.member.squad_number===null||x.member.squad_number===undefined?"—":"#"+x.member.squad_number)+'</td><td>'+esc(x.attendanceRate===null?"No records":x.attendanceRate+"%")+'</td><td>'+x.presentCount+'</td><td>'+x.lateCount+'</td><td>'+x.absentCount+'</td><td>'+x.missingCount+'</td><td>'+reviews.length+'</td><td>'+actions.length+'</td><td>'+actions.filter(a=>a.status==="completed").length+'</td><td>'+actions.filter(a=>!["completed","cancelled"].includes(a.status)).length+'</td></tr>';
  }).join("");
  const practiceRows=analyticsPractices.map(p=>{
   const rows=checkins.filter(a=>a.practice_post_id===p.id);
   return '<tr><td>'+esc(p.title)+'</td><td>'+esc(dateTimeLabel(p.starts_at||p.created_at))+'</td><td>'+esc(p.venue||"Not recorded")+'</td><td>'+rows.filter(a=>a.status==="present").length+'</td><td>'+rows.filter(a=>a.status==="late").length+'</td><td>'+rows.filter(a=>a.status==="absent").length+'</td><td>'+Math.max(0,members.length-rows.length)+'</td></tr>';
  }).join("");
  const activityRows=posts.slice().sort((a,b)=>new Date(a.starts_at||a.created_at)-new Date(b.starts_at||b.created_at)).map(p=>'<tr><td>'+esc((p.post_type||"update").replaceAll("_"," "))+'</td><td>'+esc(p.title)+'</td><td>'+esc(dateTimeLabel(p.starts_at||p.created_at))+'</td><td>'+esc(p.status||"published")+'</td></tr>').join("");
  const html='<!doctype html><html><head><meta charset="utf-8"><title>CUT Sport · Team Season Performance Report</title><style>*{box-sizing:border-box}body{font:13px Arial,sans-serif;color:#17233a;margin:0;background:#eef2f7}.toolbar{padding:16px;text-align:center;background:#102d57;color:white}.toolbar button{border:0;border-radius:6px;padding:11px 18px;font-weight:700;background:#f5c542;color:#102d57;cursor:pointer}.sheet{max-width:1000px;margin:24px auto;background:white;padding:38px;box-shadow:0 4px 24px #17233a20}.brand{border-bottom:6px solid #f5c542;padding-bottom:18px;margin-bottom:24px}.brand strong{font-size:25px;letter-spacing:1px;color:#123766}.brand small{display:block;color:#52647e;margin-top:6px}.eyebrow{color:#b32736;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase}h1{font-size:28px;margin:8px 0}h2{font-size:17px;color:#123766;border-bottom:1px solid #d9e0e9;padding-bottom:8px;margin:26px 0 12px}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.metric{background:#f3f6fa;padding:12px;border-radius:6px}.metric small{display:block;color:#64748b;font-size:10px;text-transform:uppercase}.metric b{display:block;margin-top:5px;font-size:19px}table{width:100%;border-collapse:collapse;font-size:10px}th,td{text-align:left;padding:7px 6px;border-bottom:1px solid #e4e9f0;vertical-align:top}th{background:#edf2f8;color:#193e6c}tr{break-inside:avoid}.note{background:#fff8df;border-left:4px solid #f5c542;padding:12px;margin-top:14px;font-size:11px;line-height:1.45}.foot{border-top:1px solid #d9e0e9;margin-top:28px;padding-top:12px;color:#64748b;font-size:10px}@media print{body{background:white}.toolbar{display:none}.sheet{margin:0;max-width:none;padding:10mm;box-shadow:none}h2{break-after:avoid}table{break-inside:auto}thead{display:table-header-group}@page{size:A4 landscape;margin:8mm}}</style></head><body><div class="toolbar"><button onclick="window.print()">Print / Save as PDF</button><span style="margin-left:12px;font-size:12px">Choose “Save as PDF” in your print destination.</span></div><main class="sheet"><header class="brand"><strong>CUT SPORT</strong><small>TEAM PERFORMANCE · CONFIDENTIAL STAFF REPORT</small></header><div class="eyebrow">'+esc(season.sports?.name||"CUT Sport")+' · '+esc(season.team_name_snapshot||"Team")+'</div><h1>Team Season Performance Report</h1><p>Season '+esc(season.season_label)+' · '+esc(season.status.replaceAll("_"," "))+' · Generated '+esc(generated)+'</p><section class="metrics"><div class="metric"><small>Squad members</small><b>'+members.length+'</b></div><div class="metric"><small>Scheduled practices</small><b>'+analyticsPractices.length+'</b></div><div class="metric"><small>Recorded check-ins</small><b>'+checkins.length+'</b></div><div class="metric"><small>Attendance coverage</small><b>'+(members.length&&analyticsPractices.length?Math.round(checkins.length/(members.length*analyticsPractices.length)*100)+"%":"Not available")+'</b></div><div class="metric"><small>Coaching reviews</small><b>'+developmentNotes.length+'</b></div><div class="metric"><small>Development actions</small><b>'+playerActions.length+'</b></div><div class="metric"><small>Completed actions</small><b>'+completed+'</b></div><div class="metric"><small>Open actions</small><b>'+open+'</b></div></section><div class="note">This report summarises records available in the selected Team Hub season. Attendance percentage per player is based only on recorded check-ins (Present + Late divided by recorded check-ins). “Not recorded” is shown separately and is not treated as absence. Team attendance coverage compares check-in records with all roster-member/practice combinations. It is a data-completeness indicator, not an attendance rate. Coaching reviews and action totals reflect entries recorded by authorised staff; no unverified results, rankings or player ratings are inferred.</div><h2>Player season overview</h2><table><thead><tr><th>Player</th><th>Squad no.</th><th>Recorded attendance</th><th>Present</th><th>Late</th><th>Absent</th><th>Not recorded</th><th>Reviews</th><th>Actions</th><th>Completed</th><th>Open</th></tr></thead><tbody>'+ (playerRows||'<tr><td colspan="11">No squad member records available.</td></tr>')+'</tbody></table><h2>Practice attendance summary</h2><table><thead><tr><th>Practice</th><th>Date</th><th>Venue</th><th>Present</th><th>Late</th><th>Absent</th><th>Not recorded</th></tr></thead><tbody>'+(practiceRows||'<tr><td colspan="7">No practice records available.</td></tr>')+'</tbody></table><h2>Season activity log</h2><table><thead><tr><th>Type</th><th>Activity / update</th><th>Date</th><th>Status</th></tr></thead><tbody>'+(activityRows||'<tr><td colspan="4">No team activity records available.</td></tr>')+'</tbody></table><footer class="foot">Confidential CUT Sport staff record · Prepared from the selected Team Hub season and its active/retained roster snapshot. Private coaching records are not published to player profiles. Generated '+esc(generated)+'.</footer></main></body></html>';
  const reportWindow=window.open("","_blank");
  if(!reportWindow){setError("Your browser blocked the team report window. Allow pop-ups for CUT Sport and try again.");return;}
  reportWindow.document.open();reportWindow.document.write(html);reportWindow.document.close();recordCutReportExport({report_type:"team_season_performance",report_title:"Team Season Performance Report",scope_label:(season.team_name_snapshot||"Team")+" · "+season.season_label,season_id:season.id,period_start:season.starts_on||null,period_end:season.ends_on||null,output_format:"pdf"});
 }

 const myResponse=poll=>responses.find(r=>r.poll_id===poll.id&&r.user_id===user?.id);
 return <><Header title="Team hub" back/><main className="page">
  {!user?<Empty title="Sign in to open this team hub" body="Only claimed players selected for this season and authorised team staff can access the hub."/>:!season?<><p className="form-error">{error||"Loading team hub…"}</p></>:<>
   <div className="page-intro"><span className="eyebrow">{season.sports?.name||"CUT SPORT"} · TEAM HUB</span><h1>{season.team_name_snapshot||"Team"}.</h1><p>Season {season.season_label} · {season.status.replace("_"," ")}</p>{staffScope&&<Link className="btn secondary" to="/admin/team-seasons">Manage season squads</Link>}</div>
   {!active&&<div className="admin-notice"><ShieldCheck/><div><b>Season not currently active</b><p>This season is completed or outside its approved start/end dates. Players can review previous updates and poll responses, but cannot interact. Coaches and team managers can review the archive.</p></div></div>}
   <Section title="Season squad">{staffScope&&<button type="button" className="btn secondary" onClick={printCurrentTeamSheet} disabled={!members.length}>Print / Save team sheet as PDF</button>}{members.length?members.map(m=><div className="player-history-row" key={m.id}><div><b>{m.player_name||"Player"}</b><small>{m.position||"Position not recorded"}{m.squad_number!==null?" · #"+m.squad_number:""}</small></div></div>):<Empty title="No squad records" body="The season squad will appear here after it is submitted by the coaching staff."/ >}</Section>
   {active&&staffCanInteract&&<Section title="Team updates"><form className="form-card" onSubmit={createPost}><h3>Publish to the squad</h3><label>Update type<select value={postType} onChange={e=>setPostType(e.target.value)}><option value="practice">Practice schedule</option><option value="squad_announcement">Squad announcement</option><option value="instruction">Instructions</option></select></label><label>Title<input required minLength="3" maxLength="180" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Thursday training session"/></label>{postType==="practice"&&<><label>Practice date & time<input type="datetime-local" required value={startsAt} onChange={e=>setStartsAt(e.target.value)}/></label><label>Venue<input maxLength="240" value={venue} onChange={e=>setVenue(e.target.value)} placeholder="Training venue"/></label></>}<label>Details<textarea rows={4} maxLength="5000" value={body} onChange={e=>setBody(e.target.value)} placeholder="Share the information the squad needs…"/></label><button className="btn primary" disabled={busy||!title.trim()}>Publish update</button></form>
   <form className="form-card" onSubmit={createPoll}><h3>Create a squad poll</h3><label>Poll type<select value={pollType} onChange={e=>{setPollType(e.target.value);setPollOptions(e.target.value==="attendance"?"Attending\nNot attending\nUnsure":"Yes\nNo");}}><option value="attendance">Practice / event attendance</option><option value="general">General poll</option></select></label><label>Question<input required maxLength="500" value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Can you attend Friday's practice?"/></label>{pollType==="attendance"&&<label>Link to practice (optional)<select value={attendancePracticeId} onChange={e=>setAttendancePracticeId(e.target.value)}><option value="">General attendance poll</option>{posts.filter(x=>x.post_type==="practice"&&x.status!=="cancelled"&&!polls.some(p=>p.post_id===x.id&&p.poll_type==="attendance")).map(x=><option key={x.id} value={x.id}>{x.title} · {dateTimeLabel(x.starts_at)}</option>)}</select></label>}<label>Answer options<textarea rows={4} value={pollOptions} onChange={e=>setPollOptions(e.target.value)} maxLength="1000"/></label><small>Enter one answer per line (2–8 options).</small><button className="btn primary" disabled={busy||!question.trim()}>Publish poll</button></form></Section>}
   <Section title="Updates & announcements">{posts.length?posts.map(post=><article className="performance-record" key={post.id}><div className="performance-record-head"><div><b>{post.title}</b><small>{post.post_type.replaceAll("_"," ")} · {dateLabel(post.created_at)}</small>{staffScope&&post.post_type==="squad_announcement"&&<button type="button" className="btn secondary" onClick={()=>printSquadAnnouncement(post)}>Print / Save announcement as PDF</button>}</div><span className="status-pill">{post.status}</span></div>{post.starts_at&&<p>{dateTimeLabel(post.starts_at)}{post.venue?" · "+post.venue:""}</p>}{post.body&&<p>{post.body}</p>}{post.status_note&&<p className="muted">{post.status_note}</p>}{active&&staffCanInteract&&post.post_type==="practice"&&post.status!=="cancelled"&&<div className="review-actions">{post.status==="published"&&<button type="button" disabled={busy} onClick={()=>changePracticeStatus(post,"postponed")}>Postpone / reschedule</button>}<button type="button" disabled={busy} onClick={()=>changePracticeStatus(post,"cancelled")}>Cancel practice</button></div>}</article>):<Empty title="No updates yet" body="Practice schedules, squad announcements and instructions will appear here."/ >}</Section>
   {staffScope&&<Section title="Player availability & return-to-training"><p className="muted">A private operational register for squad selection and training planning. Each update is saved as a new history entry; earlier records are retained. Do not enter diagnoses, medication or treatment details. Follow CUT and team protocols for any required medical clearance.</p><div className="performance-metric-chips">{(()=>{const latest=new Map();availabilityRecords.filter(record=>record.effective_from<=todayKey).forEach(record=>{if(!latest.has(record.season_member_id))latest.set(record.season_member_id,record);});const values=[...latest.values()],scheduled=availabilityRecords.filter(record=>record.effective_from>todayKey).length;return <><span><b>{values.filter(x=>x.status==="available").length}</b> Available</span><span><b>{values.filter(x=>x.status==="modified_training").length}</b> Modified training</span><span><b>{values.filter(x=>x.status==="unavailable").length}</b> Unavailable</span><span><b>{values.filter(x=>x.status==="returning_to_training").length}</b> Returning</span><span><b>{scheduled}</b> Scheduled updates</span></>;})()}</div>{active&&<form className="form-card" onSubmit={saveAvailabilityRecord}><h3>Record an availability update</h3><label>Squad member<select required value={availabilityMemberId} onChange={e=>setAvailabilityMemberId(e.target.value)}><option value="">Choose a player</option>{members.map(m=><option key={m.id} value={m.id}>{m.player_name||"Squad member"}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}</option>)}</select></label><label>Availability status<select value={availabilityStatus} onChange={e=>setAvailabilityStatus(e.target.value)}><option value="available">Available for full training</option><option value="modified_training">Modified training / restricted participation</option><option value="unavailable">Unavailable</option><option value="returning_to_training">Returning to training</option></select></label><label>Reason category<select value={availabilityReason} onChange={e=>setAvailabilityReason(e.target.value)}><option value="undisclosed">Not disclosed</option><option value="injury">Injury / health-related</option><option value="illness">Illness</option><option value="personal">Personal</option><option value="other">Other</option></select></label><label>Effective from<input type="date" required value={availabilityFrom} onChange={e=>setAvailabilityFrom(e.target.value)}/></label><label>Expected return date (optional)<input type="date" min={availabilityFrom} value={availabilityExpectedReturn} onChange={e=>setAvailabilityExpectedReturn(e.target.value)}/></label><label>Operational note (optional)<textarea rows={2} maxLength={1000} value={availabilityNote} onChange={e=>setAvailabilityNote(e.target.value)} placeholder="Training restriction or planning note only — no diagnosis or treatment details."/></label><button className="btn primary" disabled={busy||!availabilityMemberId||!availabilityFrom}>Save availability update</button></form>}{members.length?<div className="event-report-list">{members.map(member=>{const history=availabilityRecords.filter(x=>x.season_member_id===member.id),latest=history.find(x=>x.effective_from<=todayKey),upcoming=history.filter(x=>x.effective_from>todayKey),past=history.filter(x=>x.effective_from<=todayKey&&x.id!==latest?.id);const statusLabel={available:"Available",modified_training:"Modified training",unavailable:"Unavailable",returning_to_training:"Returning to training"};return <article className="performance-record" key={member.id}><div className="performance-record-head"><div><b>{member.player_name||"Squad member"}{member.squad_number!==null&&member.squad_number!==undefined?" · #"+member.squad_number:""}</b><small>{latest?"Updated "+dateLabel(latest.effective_from)+" · "+(latest.reason_category||"Not disclosed"):"No availability record"}</small></div>{latest&&<span className="status-pill">{statusLabel[latest.status]||latest.status}</span>}</div>{latest?.expected_return_on&&<p className="muted">Expected return: {dateLabel(latest.expected_return_on)}</p>}{latest?.staff_note&&<p>{latest.staff_note}</p>}{upcoming.length>0&&<details><summary>Scheduled changes ({upcoming.length})</summary><div className="event-report-list">{upcoming.map(item=><article key={item.id}><div><b>{statusLabel[item.status]||item.status}</b><small>Effective {dateLabel(item.effective_from)} · {item.reason_category||"Not disclosed"}{item.expected_return_on?" · Expected return "+dateLabel(item.expected_return_on):""}</small>{item.staff_note&&<p>{item.staff_note}</p>}</div></article>)}</div></details>}{past.length>0&&<details><summary>Previous availability history ({past.length})</summary><div className="event-report-list">{past.map(item=><article key={item.id}><div><b>{statusLabel[item.status]||item.status}</b><small>{dateLabel(item.effective_from)} · {item.reason_category||"Not disclosed"}{item.expected_return_on?" · Expected return "+dateLabel(item.expected_return_on):""}</small>{item.staff_note&&<p>{item.staff_note}</p>}</div></article>)}</div></details>}</article>})}</div>:<Empty title="No squad members" body="Availability tracking will appear once this season has a selected squad."/>}</Section>}
   {staffScope&&<Section title="Coach performance dashboard"><p className="muted">A season overview combining recorded attendance with coach-entered development activity. These are indicators of recorded information, not automated player ratings.</p><div className="review-actions"><button type="button" className="btn primary" onClick={printTeamSeasonReport} disabled={!members.length}>Print / Save team season report as PDF</button></div><div className="performance-metric-chips"><span><b>{members.length}</b> Squad members</span><span><b>{developmentNotes.length}</b> Development reviews</span><span><b>{developmentNotes.filter(n=>n.follow_up_on).length}</b> Scheduled follow-ups</span><span><b>{developmentNotes.filter(n=>n.review_date>=todayKey.slice(0,7)+"-01"&&n.review_date<=todayKey).length}</b> Reviews this month</span></div>{(()=>{const scoredFixtures=seasonFixtures.filter(f=>f.status==="completed"&&f.home_score!==null&&f.home_score!==undefined&&f.away_score!==null&&f.away_score!==undefined),practiceCheckins=attendanceRows.filter(a=>analyticsPractices.some(p=>p.id===a.practice_post_id)),matchCheckins=fixtureAttendanceRows.filter(a=>seasonFixtures.some(f=>f.id===a.fixture_id));return <><h3>Team availability & competition record</h3><div className="performance-metric-chips"><span><b>{analyticsPractices.length}</b> Practices scheduled</span><span><b>{practiceCheckins.length}</b> Practice check-ins</span><span><b>{seasonFixtures.length}</b> Fixtures listed</span><span><b>{scoredFixtures.length}</b> Completed with scores</span><span><b>{matchCheckins.length}</b> Match-day check-ins</span></div><p className="muted">Scorelines are shown only where a fixture is marked completed and both score fields are recorded. Win/loss labels are intentionally omitted because the current fixture schema does not identify which score belongs to CUT for every match.</p>{scoredFixtures.length?<div className="event-report-list">{scoredFixtures.slice().sort((a,b)=>new Date(b.starts_at)-new Date(a.starts_at)).map(f=><article key={f.id}><div><b>vs Opponent · Stored score {f.home_score}–{f.away_score}</b><small>{dateLabel(f.starts_at)} · {f.competitions?.name||"Competition not recorded"} · {f.venue||"Venue not recorded"}</small></div><span className="status-pill">Score recorded</span></article>)}</div>:<Empty title="No scored fixtures in this season" body="Completed fixtures without both score values are not counted in the scoreline summary."/>}</>;})()}<h3>Approved player match statistics</h3><p className="muted">Only statistics marked approved in the existing match-statistics register are included. Pending or rejected records are excluded from this performance view.</p>{approvedMatchStats.length?<div className="event-report-list">{approvedMatchStats.map(stat=><article key={stat.id}><div><b>{stat.player_name||"Player"}{stat.opponent?" · vs "+stat.opponent:""}</b><small>{dateLabel(stat.match_date)} · Approved match record</small>{stat.metrics&&typeof stat.metrics==="object"&&<div className="performance-metric-chips">{Object.entries(stat.metrics).map(([key,value])=><span key={key}><b>{String(value??"—")}</b> {key.replaceAll("_"," ")}</span>)}</div>}</div></article>)}</div>:<Empty title="No approved player statistics yet" body="Approved player match-statistics records for this team will appear here once they are entered and reviewed."/>}<h3>Player overview</h3>{members.length?<div className="event-report-list">{members.map(member=>{const attendance=playerAttendanceStats.find(x=>x.member.id===member.id),notes=developmentNotes.filter(n=>n.season_member_id===member.id),latest=notes[0],recent=notes.filter(n=>n.review_date>=new Date(Date.now()-30*86400000).toISOString().slice(0,10)).length,previous=notes.filter(n=>n.review_date<new Date(Date.now()-30*86400000).toISOString().slice(0,10)&&n.review_date>=new Date(Date.now()-60*86400000).toISOString().slice(0,10)).length;return <article key={member.id}><div><b>{member.player_name||"Squad member"}{member.squad_number!==null&&member.squad_number!==undefined?" · #"+member.squad_number:""}</b><small>Attendance: {attendance?.attendanceRate===null||!attendance?"No recorded check-ins":attendance.attendanceRate+"%"} · {attendance?.presentCount||0} present · {attendance?.lateCount||0} late · {attendance?.absentCount||0} absent</small></div><div><b>{notes.length} reviews</b><small>{recent} in last 30 days · {previous} in previous 30 days</small><small>{latest?"Latest: "+dateLabel(latest.review_date)+" · "+latest.category:"No review recorded"}</small></div></article>})}</div>:<Empty title="No squad members" body="The player overview will appear when the season roster is available."/>}<h3>Follow-ups to action</h3>{developmentNotes.filter(n=>n.follow_up_on).sort((a,b)=>a.follow_up_on.localeCompare(b.follow_up_on)).length?<div className="event-report-list">{developmentNotes.filter(n=>n.follow_up_on).sort((a,b)=>a.follow_up_on.localeCompare(b.follow_up_on)).map(note=>{const member=members.find(m=>m.id===note.season_member_id);return <article key={note.id}><div><b>{member?.player_name||"Squad member"}</b><small>{note.category} · {note.next_action||note.development_focus||"Review follow-up"}</small></div><div><b>{dateLabel(note.follow_up_on)}</b><small>{note.follow_up_on===todayKey?"Due today":note.follow_up_on<todayKey.slice(0,10)?"Due":"Upcoming"}</small></div></article>})}</div>:<Empty title="No scheduled follow-ups" body="Follow-up items will appear here when coaches add a follow-up date to a review."/>}</Section>}{staffScope&&<Section title="Player development reviews"><p className="muted">Private coaching records for authorised staff only. Notes are tied to this exact season squad membership and are not shown on public athlete profiles or to players.</p>{active&&<form className="form-card" onSubmit={saveDevelopmentReview}><h3>Add a development review</h3><label>Squad member<select required value={reviewMemberId} onChange={e=>setReviewMemberId(e.target.value)}><option value="">Choose a player</option>{members.map(m=><option key={m.id} value={m.id}>{m.player_name||"Squad member"}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}</option>)}</select></label><label>Review date<input type="date" required value={reviewDate} onChange={e=>setReviewDate(e.target.value)}/></label><label>Development area<select value={reviewCategory} onChange={e=>setReviewCategory(e.target.value)}><option value="technical">Technical</option><option value="tactical">Tactical</option><option value="physical">Physical</option><option value="mental">Mental</option><option value="teamwork">Teamwork</option><option value="general">General</option></select></label><label>Progress observed / strengths<textarea rows={3} required maxLength={4000} value={progressSummary} onChange={e=>setProgressSummary(e.target.value)} placeholder="Record specific progress or strengths observed…"/></label><label>Development focus<textarea rows={3} maxLength={4000} value={developmentFocus} onChange={e=>setDevelopmentFocus(e.target.value)} placeholder="What should the player continue developing?"/></label><label>Next coaching action<textarea rows={2} maxLength={2000} value={nextAction} onChange={e=>setNextAction(e.target.value)} placeholder="Agreed drill, support or coaching action…"/></label><label>Follow-up date (optional)<input type="date" min={reviewDate} value={followUpOn} onChange={e=>setFollowUpOn(e.target.value)}/></label><button className="btn primary" disabled={busy||!reviewMemberId||!progressSummary.trim()}>Save private review</button></form>}{members.length?<><label>View player history<select value={reviewMemberId} onChange={e=>setReviewMemberId(e.target.value)}><option value="">Choose a player</option>{members.map(m=><option key={m.id} value={m.id}>{m.player_name||"Squad member"}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}</option>)}</select></label>{reviewMemberId?(()=>{const selected=members.find(m=>m.id===reviewMemberId),history=developmentNotes.filter(n=>n.season_member_id===reviewMemberId),actions=playerActions.filter(a=>a.season_member_id===reviewMemberId),attendance=attendanceRows.filter(a=>a.season_member_id===reviewMemberId&&analyticsPractices.some(p=>p.id===a.practice_post_id)),attended=attendance.filter(a=>["present","late"].includes(a.status)).length,attendanceRate=attendance.length?Math.round(attended/attendance.length*100):null,timeline=[...history.map(n=>({id:"review-"+n.id,type:"review",date:n.review_date||n.created_at,title:(n.category||"General")+" development review",summary:n.progress_summary,detail:n.development_focus,followUp:n.follow_up_on,created:n.created_at})),...actions.map(a=>({id:"action-"+a.id,type:"action",date:a.completed_at||a.updated_at||a.created_at,title:a.title,summary:a.description,status:a.status,due:a.due_date,outcome:a.outcome_review,created:a.created_at})),...attendance.map(a=>{const practice=analyticsPractices.find(p=>p.id===a.practice_post_id);return {id:"attendance-"+a.id,type:"attendance",date:a.marked_at||practice?.starts_at,title:practice?.title||"Practice attendance",summary:"Recorded as "+a.status,created:a.marked_at};})].sort((a,b)=>new Date(b.date||b.created||0)-new Date(a.date||a.created||0));return <><h3>{selected?.player_name||"Player"} · individual season development profile</h3><div className="review-actions"><button type="button" className="btn primary" onClick={()=>printPlayerDevelopmentReport(selected)} disabled={!selected}>Print / Save player report as PDF</button></div><div className="performance-metric-chips"><span><b>{history.length}</b> Coaching reviews</span><span><b>{actions.length}</b> Development actions</span><span><b>{actions.filter(a=>a.status==="completed").length}</b> Completed actions</span><span><b>{actions.filter(a=>!["completed","cancelled"].includes(a.status)).length}</b> Open actions</span><span><b>{attendanceRate===null?"—":attendanceRate+"%"}</b> Recorded attendance</span><span><b>{attendance.length}</b> Attendance records</span></div><p className="muted">Attendance rate uses only recorded check-ins; sessions without a check-in are not counted. Development notes and action outcomes are visible to authorised staff only.</p>{timeline.length?<div className="event-report-list">{timeline.map(item=><article className="performance-record" key={item.id}><div className="performance-record-head"><div><b>{item.title}</b><small>{dateLabel(item.date||item.created)} · {item.type==="review"?"Coaching review":item.type==="action"?"Development action":"Attendance"}</small></div>{item.type==="action"&&<span className="status-pill">{(item.status||"").replace("_"," ")}</span>}{item.type==="attendance"&&<span className="status-pill">{item.summary?.replace("Recorded as ","")}</span>}</div>{item.summary&&<p>{item.type==="attendance"?item.summary:item.type==="review"?<><b>Progress observed:</b> {item.summary}</>:item.summary}</p>}{item.detail&&<p><b>Development focus:</b> {item.detail}</p>}{item.due&&<small>Due: {dateLabel(item.due)}</small>}{item.followUp&&<small>Coach follow-up: {dateLabel(item.followUp)}</small>}{item.outcome&&<p><b>Outcome review:</b> {item.outcome}</p>}</article>)}</div>:<Empty title="No season development history yet" body="Reviews, assigned actions and recorded attendance will appear here as staff enter verified information."/>}</>})():<p className="muted">Choose a squad member to view their season development history.</p>}</>:<Empty title="No squad members" body="Player development reviews will be available when the season roster is submitted."/>}</Section>}
   {staffScope&&<Section title="Season attendance analytics"><div className="performance-metric-chips"><span><b>{analyticsPractices.length}</b> Non-cancelled practices</span><span><b>{attendanceRows.filter(a=>analyticsPractices.some(p=>p.id===a.practice_post_id)).length}</b> Check-in records</span><span><b>{playerAttendanceStats.filter(x=>x.attendanceRate!==null).length}</b> Players with records</span></div><p className="muted">Attendance % = (Present + Late) ÷ recorded check-ins. Late % = Late ÷ (Present + Late). Not-recorded sessions are shown separately and are excluded from attendance percentages.</p><div className="review-actions"><button className="btn secondary" type="button" disabled={!members.length||!analyticsPractices.length} onClick={exportSeasonAttendance}>Download season report (CSV)</button></div>{playerAttendanceStats.length?<div className="event-report-list">{playerAttendanceStats.slice().sort((a,b)=>(b.attendanceRate??-1)-(a.attendanceRate??-1)).map(x=><article key={x.member.id}><div><b>{x.member.player_name||"Squad member"}{x.member.squad_number!==null&&x.member.squad_number!==undefined?" · #"+x.member.squad_number:""}</b><small>{x.presentCount} present · {x.lateCount} late · {x.absentCount} absent · {x.missingCount} not recorded</small></div><div><b>{x.attendanceRate===null?"No records":x.attendanceRate+"%"}</b><small>{x.lateRate===null?"Late rate unavailable":x.lateRate+"% late among attended sessions"}</small></div></article>)}</div>:<Empty title="No squad members" body="Season analytics will appear when the season roster is available."/>}{analyticsPractices.length>0&&<details><summary>Session-by-session attendance history ({analyticsPractices.length})</summary><div className="event-report-list">{analyticsPractices.map(practice=>{const rows=attendanceRows.filter(a=>a.practice_post_id===practice.id);const p=rows.filter(a=>a.status==="present").length,l=rows.filter(a=>a.status==="late").length,a=rows.filter(a=>a.status==="absent").length;return <article key={practice.id}><div><b>{practice.title}</b><small>{dateTimeLabel(practice.starts_at)}</small></div><div><b>{p} present · {l} late · {a} absent</b><small>{Math.max(0,members.length-rows.length)} not recorded</small></div></article>})}</div></details>}</Section>}
   {staffScope&&<Section title="Practice attendance & check-in"> {posts.filter(x=>x.post_type==="practice").length?posts.filter(x=>x.post_type==="practice").map(practice=>{const poll=polls.find(x=>x.post_id===practice.id&&x.poll_type==="attendance");const choices=poll?options.filter(x=>x.poll_id===poll.id):[];const rows=poll?responses.filter(x=>x.poll_id===poll.id):[];const attendingChoice=choices.find(x=>["attending","available","yes","present"].includes(x.label.trim().toLowerCase()));const unavailableChoice=choices.find(x=>["not attending","unavailable","no","absent"].includes(x.label.trim().toLowerCase()));const unsureChoice=choices.find(x=>["unsure","maybe","not sure"].includes(x.label.trim().toLowerCase()));const attending=attendingChoice?rows.filter(x=>x.option_id===attendingChoice.id).length:0;const unavailable=unavailableChoice?rows.filter(x=>x.option_id===unavailableChoice.id).length:0;const unsure=unsureChoice?rows.filter(x=>x.option_id===unsureChoice.id).length:0;const responded=rows.length;const pending=members.filter(m=>!rows.some(r=>r.player_profile_id===m.player_profile_id));const coverage=members.length?Math.round(responded/members.length*100):0;const attendanceRate=members.length?Math.round(attending/members.length*100):0;const actual=members.map(m=>({member:m,record:attendanceRows.find(a=>a.practice_post_id===practice.id&&a.season_member_id===m.id),response:rows.find(r=>r.player_profile_id&&r.player_profile_id===m.player_profile_id)}));const present=actual.filter(x=>x.record?.status==="present").length;const late=actual.filter(x=>x.record?.status==="late").length;const absent=actual.filter(x=>x.record?.status==="absent").length;const recorded=present+late+absent;const mismatches=actual.filter(x=>{if(!x.record||!x.response)return false;const label=choices.find(c=>c.id===x.response.option_id)?.label?.trim().toLowerCase()||"";return (["attending","available","yes","present"].includes(label)&&x.record.status==="absent")||(["not attending","unavailable","no","absent"].includes(label)&&(x.record.status==="present"||x.record.status==="late"));});return <article className="performance-record" key={practice.id}><div className="performance-record-head"><div><b>{practice.title}</b><small>{dateTimeLabel(practice.starts_at)}{practice.venue?" · "+practice.venue:""} · {practice.status}</small></div><span className="status-pill">{poll?.status||"No poll"}</span></div>{poll?<><div className="performance-metric-chips"><span><b>{attending}</b> Poll: attending</span><span><b>{unavailable}</b> Not attending</span><span><b>{unsure}</b> Unsure</span><span><b>{pending.length}</b> No response</span></div><p className="muted">Poll response coverage: {responded} of {members.length} ({coverage}%). Expected attending: {attendanceRate}% of the full squad.</p>{pending.length>0&&<details><summary>Players who have not responded ({pending.length})</summary><div className="performance-metric-chips">{pending.map(m=><span key={m.id}>{m.player_name||"Player"}</span>)}</div></details>}</>:<p className="muted">No attendance poll is linked to this practice. Actual check-in can still be recorded below.</p>}<div className="performance-metric-chips"><span><b>{present}</b> Present</span><span><b>{late}</b> Late</span><span><b>{absent}</b> Absent</span><span><b>{members.length-recorded}</b> Not recorded</span></div><p className="muted">Actual check-in recorded for {recorded} of {members.length} squad members. Poll/check-in mismatches: {mismatches.length}.</p>{active&&practice.status!=="cancelled"&&<div className="review-actions"><button type="button" className="btn secondary" disabled={busy} onClick={()=>{setAttendanceScannerPracticeId(attendanceScannerPracticeId===practice.id?"":practice.id);setScannedAttendanceMember(null);}}>Scan player QR</button></div>}{attendanceScannerPracticeId===practice.id&&<div className="form-card"><b>Scan player for {practice.title}</b><PlayerQrScanner onScan={handleAttendanceQrScan}/><button type="button" className="btn secondary" onClick={()=>setAttendanceScannerPracticeId("")}>Close scanner</button></div>}{scannedAttendanceMember?.practice.id===practice.id&&<div className="form-card"><b>Verified roster player: {scannedAttendanceMember.profileName}</b><p className="muted">Confirm that the person standing in front of you matches this player before saving.</p><div className="admin-actions"><button type="button" className="btn primary" disabled={busy} onClick={async()=>{await markPracticeAttendance(practice,scannedAttendanceMember.member,"present");setScannedAttendanceMember(null);}}>Confirm present</button><button type="button" disabled={busy} onClick={async()=>{await markPracticeAttendance(practice,scannedAttendanceMember.member,"late");setScannedAttendanceMember(null);}}>Confirm late</button><button type="button" className="btn secondary" onClick={()=>setScannedAttendanceMember(null)}>Cancel</button></div></div>}{active&&practice.status!=="cancelled"&&<details><summary>Record or update player check-in</summary><div className="event-report-list">{actual.map(({member,record,response})=>{const responseLabel=choices.find(c=>c.id===response?.option_id)?.label||"No response";return <article key={member.id}><div><b>{member.player_name||"Squad member"}</b><small>Poll: {responseLabel} · Actual: {record?.status||"Not recorded"}</small></div><div className="admin-actions"><button type="button" disabled={busy} onClick={()=>markPracticeAttendance(practice,member,"present")}>Present</button><button type="button" disabled={busy} onClick={()=>markPracticeAttendance(practice,member,"late")}>Late</button><button type="button" disabled={busy} onClick={()=>markPracticeAttendance(practice,member,"absent")}>Absent</button></div></article>})}</div></details>}{mismatches.length>0&&<details><summary>Poll/check-in mismatches ({mismatches.length})</summary><div className="performance-metric-chips">{mismatches.map(({member,record,response})=><span key={member.id}><b>{member.player_name||"Squad member"}</b>: poll “{choices.find(c=>c.id===response.option_id)?.label}”, actual “{record.status}”</span>)}</div></details>}</article>;}):<Empty title="No practices recorded" body="Practice attendance and check-in reports will appear here after the coaching staff schedules sessions."/ >}</Section>}<Section title="Match-day attendance">{staffCanInteract&&seasonFixtures.length>0&&<div className="review-actions"><button type="button" className="btn secondary" onClick={exportPlayerMatchHistory}>Export full player match history (CSV)</button></div>}{seasonFixtures.length?seasonFixtures.map(fixture=>{const rows=members.map(member=>({member,record:fixtureAttendanceRows.find(a=>a.fixture_id===fixture.id&&a.season_member_id===member.id)}));const present=rows.filter(x=>x.record?.status==="present").length;const late=rows.filter(x=>x.record?.status==="late").length;const absent=rows.filter(x=>x.record?.status==="absent").length;const recorded=present+late+absent;return <article className="performance-record" key={fixture.id}><div className="performance-record-head"><div><b>{season.team_name_snapshot||"CUT team"} vs {fixture.opponent}</b><small>{dateTimeLabel(fixture.starts_at)} · {fixture.venue||"Venue TBC"}{fixture.competitions?.name?" · "+fixture.competitions.name:""} · {fixture.status}</small></div><span className="status-pill">{fixture.status}</span></div><div className="performance-metric-chips"><span><b>{present}</b> Present</span><span><b>{late}</b> Late</span><span><b>{absent}</b> Absent</span><span><b>{members.length-recorded}</b> Not recorded</span></div><p className="muted">Match-day attendance recorded for {recorded} of {members.length} selected squad members.</p>{staffCanInteract&&<div className="review-actions"><button type="button" className="btn secondary" onClick={()=>exportFixtureAttendance(fixture)}>Export match register (CSV)</button></div>}{staffCanInteract&&active&&<div className="review-actions"><button type="button" className="btn secondary" disabled={busy} onClick={()=>{setAttendanceScannerFixtureId(attendanceScannerFixtureId===fixture.id?"":fixture.id);setScannedFixtureAttendanceMember(null);}}>Scan player QR</button></div>}{attendanceScannerFixtureId===fixture.id&&<div className="form-card"><b>Scan player for {fixture.opponent}</b><PlayerQrScanner onScan={handleFixtureAttendanceQrScan}/><button type="button" className="btn secondary" onClick={()=>setAttendanceScannerFixtureId("")}>Close scanner</button></div>}{scannedFixtureAttendanceMember?.fixture.id===fixture.id&&<div className="form-card"><b>Verified roster player: {scannedFixtureAttendanceMember.profileName}</b><p className="muted">Confirm that the person standing in front of you matches this player before saving match-day attendance.</p><div className="admin-actions"><button type="button" className="btn primary" disabled={busy} onClick={async()=>{await markFixtureAttendance(fixture,scannedFixtureAttendanceMember.member,"present");setScannedFixtureAttendanceMember(null);}}>Confirm present</button><button type="button" disabled={busy} onClick={async()=>{await markFixtureAttendance(fixture,scannedFixtureAttendanceMember.member,"late");setScannedFixtureAttendanceMember(null);}}>Confirm late</button><button type="button" className="btn secondary" onClick={()=>setScannedFixtureAttendanceMember(null)}>Cancel</button></div></div>}{staffCanInteract&&active&&<details><summary>Record or update match-day attendance</summary><div className="event-report-list">{rows.map(({member,record})=><article key={member.id}><div><b>{member.player_name||"Squad member"}</b><small>Match-day: {record?.status||"Not recorded"}</small></div><div className="admin-actions"><button type="button" disabled={busy} onClick={()=>markFixtureAttendance(fixture,member,"present")}>Present</button><button type="button" disabled={busy} onClick={()=>markFixtureAttendance(fixture,member,"late")}>Late</button><button type="button" disabled={busy} onClick={()=>markFixtureAttendance(fixture,member,"absent")}>Absent</button></div></article>)}</div></details>}</article>;}):<Empty title="No fixtures for this team" body="Non-cancelled fixtures linked to this team will appear here for match-day attendance."/>}<details><summary>Player match history</summary><div className="event-report-list">{(staffCanInteract?members:members.filter(m=>m.id===myMember?.id)).map(member=>{const history=seasonFixtures.map(f=>({fixture:f,record:fixtureAttendanceRows.find(a=>a.fixture_id===f.id&&a.season_member_id===member.id)})).filter(x=>x.record?.status);return <article key={member.id}><div><b>{member.player_name||"Squad member"}</b><small>{history.length} recorded match{history.length===1?"":"es"}</small></div>{staffCanInteract&&<button type="button" className="btn secondary" onClick={()=>exportSinglePlayerMatchHistory(member)}>Export player history</button>}<div className="performance-metric-chips">{history.length?history.map(x=><span key={x.fixture.id}><b>{x.record.status}</b> vs {x.fixture.opponent} · {dateLabel(x.fixture.starts_at)}</span>):<span>No match attendance recorded</span>}</div></article>})}</div></details></Section><Section title="Squad polls">{polls.length?polls.map(poll=>{const my=myResponse(poll),choices=options.filter(x=>x.poll_id===poll.id),counts=choices.map(option=>({option,rows:responses.filter(r=>r.poll_id===poll.id&&r.option_id===option.id)}));return <article className="performance-record" key={poll.id}><div className="performance-record-head"><div><b>{poll.question}</b><small>{poll.poll_type==="attendance"?"Attendance poll":"Team poll"} · {dateLabel(poll.created_at)}</small></div><span className="status-pill">{poll.status}</span></div>{my&&<p className="muted">Your response: <b>{choices.find(x=>x.id===my.option_id)?.label||"Recorded"}</b>{poll.status==="open"&&playerCanInteract?" · You can change your answer while the poll is open.":""}</p>}{playerCanInteract&&poll.status==="open"&&<div className="metric-trend">{choices.map(option=><button className="btn secondary" type="button" key={option.id} disabled={busy} onClick={()=>vote(poll,option)}>{option.id===my?.option_id?"✓ ":""}{option.label}</button>)}</div>}{staffCanInteract&&<><div className="performance-metric-chips">{counts.map(x=><span key={x.option.id}><b>{x.rows.length}</b> {x.option.label}{x.rows.length?": "+x.rows.map(r=>members.find(m=>m.player_profile_id===r.player_profile_id)?.player_name||"Squad member").join(", "):""}</span>)}</div>{active&&poll.status==="open"&&<button className="btn secondary" type="button" disabled={busy} onClick={()=>closePoll(poll)}>Close poll</button>}</>}</article>;}):<Empty title="No polls yet" body="Attendance and team polls will appear here."/ >}</Section>
  </>}
 </main></>;}

function AthletePerformance({user}) {
 const [athlete,setAthlete]=useState(null),[legacyProfile,setLegacyProfile]=useState(null),[records,setRecords]=useState([]),[achievements,setAchievements]=useState([]),[squadAppearances,setSquadAppearances]=useState([]);
 const [season,setSeason]=useState(""),[metric,setMetric]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   if(!supabase||!user?.id){setAthlete(null);setLegacyProfile(null);setRecords([]);setAchievements([]);setSquadAppearances([]);setBusy(false);return;}
   setBusy(true);setError("");
   const [athleteResult,profileResult]=await Promise.all([
    supabase.from("athletes").select("id,full_name,preferred_name,position,squad_number,approval_status,sports(name),teams(name)").eq("profile_id",user.id).maybeSingle(),
    supabase.from("player_profiles").select("id,full_name,display_name,claimed_at").eq("claimed_by",user.id).limit(1).maybeSingle()
   ]);
   if(!active)return;
   if(athleteResult.error||profileResult.error){setError(athleteResult.error?.message||profileResult.error?.message||"Unable to load your athlete profile.");setBusy(false);return;}
   let linkedAthlete=athleteResult.data;
   if(!linkedAthlete&&profileResult.data){
    const {data:linked,error:linkedError}=await supabase.from("athletes").select("id,full_name,preferred_name,position,squad_number,approval_status,sports(name),teams(name)").eq("player_profile_id",profileResult.data.id).maybeSingle();
    if(!active)return;
    if(linkedError){setError(linkedError.message);setBusy(false);return;}
    linkedAthlete=linked||null;
   }
   if(linkedAthlete){
    const a=linkedAthlete;
    const [stats,awards]=await Promise.all([
     supabase.from("athlete_statistics").select("id,competition_id,fixture_id,season,period_label,metrics,created_at,competitions(name),fixtures(opponent,starts_at)").eq("athlete_id",a.id).eq("approval_status","approved").order("created_at",{ascending:true}).limit(500),
     supabase.from("athlete_achievements").select("id,title,description,category,award_date,competition_id,created_at").eq("athlete_id",a.id).eq("review_status","approved").order("award_date",{ascending:false}).limit(100)
    ]);
    if(!active)return;
    if(stats.error||awards.error)setError(stats.error?.message||awards.error?.message||"Unable to load approved performance data.");
    setAthlete(a);setLegacyProfile(null);setRecords(stats.data||[]);setAchievements(awards.data||[]);setSquadAppearances([]);setBusy(false);return;
   }
   if(profileResult.data){
    const {data:history,error:historyError}=await supabase.from("player_profile_records").select("record_id,record_type,competition_name,season,sport_name,team_name,record_label,squad_number,position,role,is_captain,is_vice_captain,details,record_date").eq("player_profile_id",profileResult.data.id).order("record_date",{ascending:true,nullsFirst:true}).limit(1000);
    if(!active)return;
    if(historyError){setError(historyError.message);setBusy(false);return;}
    const rows=history||[];
    const stats=rows.filter(r=>["competition_statistics","athlete_statistics","match_appearance","international_appearance"].includes(r.record_type)).map(r=>{
     const details=r.details&&typeof r.details==="object"?r.details:{};
     const source=details.statistics&&typeof details.statistics==="object"?details.statistics:(details.metrics&&typeof details.metrics==="object"?details.metrics:{});
     const metrics={...source};
     ["field_goals","penalty_corner_goals","penalty_stroke_goals","total_goals"].forEach(k=>{if(details[k]!==null&&details[k]!==undefined)metrics[k]=details[k];});
     return {id:r.record_id,season:r.season,period_label:r.record_label||r.competition_name||"Competition record",metrics:{...((details.metrics&&typeof details.metrics==="object")?details.metrics:source),...metrics},created_at:r.record_date||null,competitions:r.competition_name?{name:r.competition_name}:null,fixtures:details.opponent?{opponent:details.opponent}:null};
    });
    const appearances=rows.filter(r=>r.record_type==="squad_appearance"||r.record_type==="team_membership").map(r=>({...r,id:r.record_id}));
    const awards=rows.filter(r=>["player_award","athlete_achievement"].includes(r.record_type)).map(r=>({id:r.record_id,title:r.record_label||r.details?.title||"Achievement",description:r.details?.description||"",category:r.details?.award_category||r.details?.category||r.record_type,award_date:r.record_date}));
    setAthlete(null);setLegacyProfile(profileResult.data);setRecords(stats);setAchievements(awards);setSquadAppearances(appearances);setBusy(false);return;
   }
   setAthlete(null);setLegacyProfile(null);setRecords([]);setAchievements([]);setSquadAppearances([]);setBusy(false);
  }
  load();return()=>{active=false;};
 },[user?.id]);
 const seasons=[...new Set(records.map(r=>r.season).filter(Boolean))].sort().reverse();
 const filtered=records.filter(r=>!season||r.season===season);
 const metricKeys=[...new Set(filtered.flatMap(r=>Object.entries(r.metrics||{}).filter(([,v])=>typeof v==="number"&&Number.isFinite(v)).map(([k])=>k)))].sort();
 const selectedMetric=metricKeys.includes(metric)?metric:(metricKeys[0]||"");
 const metricRows=filtered.filter(r=>typeof r.metrics?.[selectedMetric]==="number");
 const competitionCount=new Set(filtered.map(r=>r.competition_id||r.competitions?.name).filter(Boolean)).size;
 const identity=athlete||legacyProfile;
 if(!user)return <><Header title="My performance" back/><main className="page"><Empty title="Sign in to view performance" body="Sign in to see your CUT Sport statistics, competition history and achievements."/><Link className="btn primary" to="/profile">Sign in</Link></main></>;
 return <><Header title="My performance" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · ATHLETE DEVELOPMENT</span><h1>My performance.</h1><p>Your approved statistics, competition records and achievements in one place.</p></div>
  {error&&<p className="form-error">{error}</p>}
  {busy&&!identity?<p className="muted">Loading your athlete profile…</p>:!identity?<><Empty title="No athlete profile linked" body="Find your existing CUT player profile and request a verified link, or ask your coach or sport administrator to create your athlete record."/><div className="review-actions"><Link className="btn primary" to="/players">Find my athlete profile</Link><Link className="btn secondary" to="/profile">Open my account</Link></div></>:<>
   <div className="admin-notice"><Trophy size={18}/><div><b>{athlete?.preferred_name||athlete?.full_name||legacyProfile?.display_name||legacyProfile?.full_name}</b><p>{athlete?[(athlete.sports?.name||"CUT Sport"),athlete.teams?.name,athlete.position,"Profile "+athlete.approval_status].filter(Boolean).join(" · "):"Verified historical player profile · Claim approved"}</p></div></div>
   <div className="performance-filters"><label>Season<select value={season} onChange={e=>setSeason(e.target.value)}><option value="">All seasons</option>{seasons.map(x=><option key={x} value={x}>{x}</option>)}</select></label></div>
   <div className="admin-stats"><div><b>{filtered.length}</b><small>{legacyProfile?"Historical stat records":"Approved stat entries"}</small></div><div><b>{competitionCount}</b><small>Competitions recorded</small></div><div><b>{achievements.length}</b><small>Achievements</small></div><div><b>{legacyProfile?squadAppearances.length:metricKeys.length}</b><small>{legacyProfile?"Squad appearances":"Numeric metrics"}</small></div></div>
   <Section title="Performance trends">{metricKeys.length?<><label className="metric-picker">Choose a recorded metric<select value={selectedMetric} onChange={e=>setMetric(e.target.value)}>{metricKeys.map(k=><option key={k} value={k}>{k.replaceAll("_"," ")}</option>)}</select></label><div className="metric-trend">{metricRows.slice(-20).map(r=><div className="metric-trend-row" key={r.id}><span>{r.period_label||r.competitions?.name||r.season||dateLabel(r.created_at)}<small>{r.competitions?.name||r.fixtures?.opponent||dateLabel(r.created_at)}</small></span><div className="metric-bar"><i style={{width:Math.max(3,Number(r.metrics[selectedMetric])/Math.max(1,...metricRows.map(x=>Number(x.metrics[selectedMetric])))*100)+"%"}}/></div><b>{r.metrics[selectedMetric]}</b></div>)}</div></>:<Empty title={busy?"Refreshing performance":"No numeric performance metrics yet"} body="Recorded statistics will appear here when verified CUT Sport data is linked to your profile. No sample results are displayed."/>}</Section>
   <Section title={legacyProfile?"Historical competition records":"Approved statistics"}>{filtered.length?filtered.slice().reverse().map(r=><article className="performance-record" key={r.id}><div className="performance-record-head"><div><b>{r.period_label||r.competitions?.name||"Performance entry"}</b><small>{r.season||"Season not set"} · {r.competitions?.name||r.fixtures?.opponent||"Competition not linked"}</small></div><span>{dateLabel(r.created_at)}</span></div><div className="performance-metric-chips">{Object.entries(r.metrics||{}).map(([k,v])=><span key={k}><b>{String(v)}</b> {k.replaceAll("_"," ")}</span>)}</div></article>):<Empty title="No statistics recorded yet" body="Your competition and performance records will be listed here once they are published and linked to your account."/>}</Section>
   {legacyProfile&&<Section title="Squad appearances">{squadAppearances.length?squadAppearances.map(r=><article className="performance-record" key={r.id}><div className="performance-record-head"><div><b>{r.record_label||r.competition_name||"Squad appearance"}</b><small>{[r.season,r.sport_name,r.team_name,r.squad_number?"#"+r.squad_number:null,r.position,r.role].filter(Boolean).join(" · ")}</small></div><span>{dateLabel(r.record_date)}</span></div></article>):<Empty title="No squad appearances recorded" body="Published squad selection history will appear here when available."/ >}</Section>}
   <Section title="Achievements">{achievements.length?achievements.map(a=><article className="performance-record" key={a.id}><div className="performance-record-head"><div><b>{a.title}</b><small>{a.category||"Achievement"}</small></div><span>{a.award_date?dateLabel(a.award_date):dateLabel(a.created_at)}</span></div>{a.description&&<p>{a.description}</p>}</article>):<Empty title="No verified achievements yet" body="Achievements appear here after they have been approved by your sport administrator."/ >}</Section>
   <p className="muted">Only approved statistics and published historical records are shown. Pending or rejected submissions remain available in your Profile review section.</p>
  </>}
 </main></>;
}
function Profile({user,profile,roles}) {
 const [mode,setMode]=useState("login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[newPassword,setNewPassword]=useState(""),[name,setName]=useState(profile?.full_name||""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const [athleteReview,setAthleteReview]=useState({athlete:null,statistics:[],achievements:[],media:[],history:[],memberships:[]});
 const [reviewLoading,setReviewLoading]=useState(false),[reviewError,setReviewError]=useState(""),[reviewNotice,setReviewNotice]=useState("");
 const [teamHubAssignment,setTeamHubAssignment]=useState(false);
 const [reviewDrafts,setReviewDrafts]=useState({}),[reviewSaving,setReviewSaving]=useState("");
 useEffect(()=>setName(profile?.full_name||""),[profile]);
 useEffect(()=>{
  let active=true;
  async function checkTeamHubAccess(){
   if(!user?.id||!supabase){setTeamHubAssignment(false);return;}
   const {data,error}=await supabase.from("sport_admin_assignments").select("assignment_role,starts_on,ends_on,is_active").eq("admin_profile_id",user.id).eq("is_active",true);
   const today=localDateKey();
   if(active)setTeamHubAssignment(!error&&(data||[]).some(a=>["coach","team_manager"].includes(a.assignment_role)&&(!a.starts_on||a.starts_on<=today)&&(!a.ends_on||a.ends_on>=today)));
  }
  checkTeamHubAccess();return()=>{active=false;};
 },[user?.id]);
 useEffect(()=>{
  let active=true;
  async function loadAthleteReview(){
   if(!user?.id||!supabase){setAthleteReview({athlete:null,statistics:[],achievements:[],media:[],history:[],memberships:[]});setReviewError("");return;}
   setReviewLoading(true);setReviewError("");
   let athleteResult=await supabase.from("athletes").select("id,full_name,preferred_name,position,gender,nationality,hometown,province,faculty,qualification,year_of_study,student_status,years_representing_cut,previous_clubs,squad_number,bio,photo_url,approval_status,review_note,reviewed_at,sports(name),teams(name)").eq("profile_id",user.id).maybeSingle();
   if(!active)return;
   if(athleteResult.error){setReviewError(athleteResult.error.message);setReviewLoading(false);return;}
   if(!athleteResult.data){
    const claimedProfile=await supabase.from("player_profiles").select("id").eq("claimed_by",user.id).limit(1).maybeSingle();
    if(!active)return;
    if(claimedProfile.error){setReviewError(claimedProfile.error.message);setReviewLoading(false);return;}
    if(claimedProfile.data){
     athleteResult=await supabase.from("athletes").select("id,full_name,preferred_name,position,gender,nationality,hometown,province,faculty,qualification,year_of_study,student_status,years_representing_cut,previous_clubs,squad_number,bio,photo_url,approval_status,review_note,reviewed_at,sports(name),teams(name)").eq("player_profile_id",claimedProfile.data.id).maybeSingle();
     if(!active)return;
     if(athleteResult.error){setReviewError(athleteResult.error.message);setReviewLoading(false);return;}
    }
   }
   if(!athleteResult.data){setAthleteReview({athlete:null,statistics:[],achievements:[],media:[],history:[],memberships:[]});setReviewLoading(false);return;}
   const athleteId=athleteResult.data.id;
   const [stats,achievements,media,history,memberships]=await Promise.all([
    supabase.from("athlete_statistics").select("id,competition_id,fixture_id,season,period_label,metrics,approval_status,review_note,created_at").eq("athlete_id",athleteId).order("created_at",{ascending:false}),
    supabase.from("athlete_achievements").select("id,title,description,category,award_date,competition_id,review_status,review_note,created_at").eq("athlete_id",athleteId).order("created_at",{ascending:false}),
    supabase.from("athlete_media").select("id,media_type,title,description,external_url,review_status,review_note,created_at").eq("athlete_id",athleteId).order("created_at",{ascending:false}),
    supabase.from("athlete_review_history").select("id,record_type,record_id,from_status,to_status,previous_note,review_note,reviewed_at,changed_at").eq("athlete_id",athleteId).order("changed_at",{ascending:false}).limit(30),
    supabase.from("athlete_team_memberships").select("id,team_id,sport_id,position,squad_number,is_active,joined_at,teams(name),sports(name)").eq("athlete_id",athleteId).eq("is_active",true).order("created_at",{ascending:false})
   ]);
   if(!active)return;
   const failed=[stats,achievements,media,history,memberships].find(x=>x.error);
   if(failed)setReviewError(failed.error.message);
   setAthleteReview({athlete:athleteResult.data,statistics:stats.data||[],achievements:achievements.data||[],media:media.data||[],history:history.data||[],memberships:memberships.data||[]});
   setReviewLoading(false);
  }
  loadAthleteReview();
  return()=>{active=false;};
 },[user?.id]);
 function draftFor(type,row){
  const key=type+":"+row.id;
  if(reviewDrafts[key])return reviewDrafts[key];
  if(type==="athlete")return {...row,previous_clubs:(row.previous_clubs||[]).join(", ")};
  if(type==="statistics")return {...row,metrics:JSON.stringify(row.metrics||{},null,2)};
  return {...row};
 }
 function changeDraft(type,row,patch){
  const key=type+":"+row.id;
  setReviewDrafts(current=>({...current,[key]:{...draftFor(type,row),...patch}}));
 }
 async function resubmitRecord(type,row,e){
  e.preventDefault();
  if(!supabase||reviewSaving)return;
  const key=type+":"+row.id,d=draftFor(type,row);
  let changes={};
  setReviewError("");setReviewNotice("");
  if(type==="athlete"){
   changes={full_name:d.full_name,preferred_name:d.preferred_name||null,position:d.position||null,gender:d.gender||null,nationality:d.nationality||null,hometown:d.hometown||null,province:d.province||null,faculty:d.faculty||null,qualification:d.qualification||null,year_of_study:d.year_of_study===""?null:Number(d.year_of_study),student_status:d.student_status,years_representing_cut:d.years_representing_cut===""?null:Number(d.years_representing_cut),previous_clubs:(d.previous_clubs||"").split(",").map(x=>x.trim()).filter(Boolean),squad_number:d.squad_number===""?null:Number(d.squad_number),bio:d.bio||null,photo_url:d.photo_url||null};
  }else if(type==="statistics"){
   try{changes={competition_id:d.competition_id||null,fixture_id:d.fixture_id||null,season:d.season||null,period_label:d.period_label||null,metrics:JSON.parse(d.metrics||"{}")};}
   catch{setReviewError("Statistics metrics must be valid JSON.");return;}
  }else if(type==="achievement"){
   changes={title:d.title,description:d.description||null,category:d.category||null,award_date:d.award_date||null,competition_id:d.competition_id||null};
  }else if(type==="media"){
   changes={media_type:d.media_type,title:d.title||null,description:d.description||null,external_url:d.external_url||null};
  }
  if(type==="athlete"){
   if(!String(changes.full_name||"").trim()){setReviewError("Full name is required before resubmitting your athlete profile.");return;}
   const year=changes.year_of_study,years=changes.years_representing_cut,number=changes.squad_number;
   if(year!==null&&(!Number.isInteger(year)||year<1||year>12)){setReviewError("Year of study must be a whole number between 1 and 12.");return;}
   if(years!==null&&(!Number.isInteger(years)||years<0||years>100)){setReviewError("Years representing CUT must be a whole number from 0 to 100.");return;}
   if(number!==null&&(!Number.isInteger(number)||number<0||number>999)){setReviewError("Squad number must be a whole number from 0 to 999.");return;}
   if(changes.photo_url&&!/^https?:\/\//i.test(changes.photo_url)){setReviewError("Photo URL must begin with http:// or https://.");return;}
  }else if(type==="statistics"){
   if(!changes.metrics||typeof changes.metrics!=="object"||Array.isArray(changes.metrics)){setReviewError("Statistics metrics must be a JSON object.");return;}
  }else if(type==="achievement"){
   if(!String(changes.title||"").trim()){setReviewError("Achievement title is required before resubmitting.");return;}
  }else if(type==="media"){
   if(!["photo","video","certificate","document"].includes(changes.media_type)){setReviewError("Choose a valid media type.");return;}
   if(changes.external_url&&!/^https?:\/\//i.test(changes.external_url)){setReviewError("Media URL must begin with http:// or https://.");return;}
  }
  setReviewSaving(key);
  const {data,error}=await supabase.rpc("resubmit_athlete_record",{p_record_type:type,p_record_id:row.id,p_changes:changes});
  if(error){setReviewError(error.message);setReviewSaving("");return;}
  if(!data?.success||data?.review_status!=="pending"){setReviewError("The server did not confirm that your correction was returned to the review queue.");setReviewSaving("");return;}
  const {data:historyRows}=await supabase.from("athlete_review_history").select("id,record_type,record_id,from_status,to_status,previous_note,review_note,reviewed_at,changed_at").eq("athlete_id",athleteReview.athlete.id).order("changed_at",{ascending:false}).limit(30);
  setReviewDrafts(current=>{const next={...current};delete next[key];return next;});
  setAthleteReview(current=>{
   if(type==="athlete")return {...current,history:historyRows||current.history,athlete:{...current.athlete,...changes,approval_status:"pending",review_note:null}};
   const field=type==="statistics"?"statistics":type==="achievement"?"achievements":"media";
   const statusField=type==="statistics"?"approval_status":"review_status";
   return {...current,history:historyRows||current.history,[field]:current[field].map(item=>item.id===row.id?{...item,...changes,[statusField]:"pending",review_note:null}:item)};
  });
  setReviewSaving("");
  setReviewNotice("Your corrected "+(type==="athlete"?"athlete profile":type==="statistics"?"statistics record":type==="achievement"?"achievement":"media submission")+" has been resubmitted. It is pending review; previous reviewer feedback remains in your history.");
 }
 function correctionField(type,row,key,label,inputType="text"){
  const d=draftFor(type,row);
  return <label>{label}<input type={inputType} value={d[key]??""} onChange={e=>changeDraft(type,row,{[key]:e.target.value})}/></label>;
 }
 function correctionArea(type,row,key,label,rows=3){
  const d=draftFor(type,row);
  return <label>{label}<textarea rows={rows} value={d[key]??""} onChange={e=>changeDraft(type,row,{[key]:e.target.value})}/></label>;
 }
 function correctionForm(type,row){
  if((type==="athlete"?row.approval_status:row.review_status)!=="rejected")return null;
  const key=type+":"+row.id,d=draftFor(type,row),saving=reviewSaving===key;
  return <form className="form-card" onSubmit={e=>resubmitRecord(type,row,e)}>
   <h4>Correct and resubmit</h4>
   {type==="athlete"?<>
    {correctionField(type,row,"full_name","Full name")}
    {correctionField(type,row,"preferred_name","Preferred name")}
    {correctionField(type,row,"position","Playing position")}
    <label>Gender<select value={d.gender||""} onChange={e=>changeDraft(type,row,{gender:e.target.value})}><option value="">Not specified</option><option value="female">Female</option><option value="male">Male</option><option value="non_binary">Non-binary</option><option value="prefer_not_to_say">Prefer not to say</option></select></label>
    {correctionField(type,row,"nationality","Nationality")}{correctionField(type,row,"hometown","Hometown")}{correctionField(type,row,"province","Province")}{correctionField(type,row,"faculty","Faculty")}{correctionField(type,row,"qualification","Qualification")}
    {correctionField(type,row,"year_of_study","Year of study","number")}
    <label>Student status<select value={d.student_status||"current"} onChange={e=>changeDraft(type,row,{student_status:e.target.value})}><option value="current">Current student</option><option value="alumni">Alumni</option><option value="former">Former student</option><option value="staff">Staff</option></select></label>
    {correctionField(type,row,"years_representing_cut","Years representing CUT","number")}{correctionField(type,row,"previous_clubs","Previous clubs (comma separated)")}{correctionField(type,row,"squad_number","Squad number","number")}{correctionArea(type,row,"bio","Biography",4)}{correctionField(type,row,"photo_url","Photo URL","url")}
   </>:type==="statistics"?<>
    {correctionField(type,row,"season","Season")}{correctionField(type,row,"period_label","Period label")}
    {correctionField(type,row,"competition_id","Competition ID")}{correctionField(type,row,"fixture_id","Fixture ID")}
    {correctionArea(type,row,"metrics","Statistics metrics (JSON)",5)}
   </>:type==="achievement"?<>
    {correctionField(type,row,"title","Achievement title")}{correctionField(type,row,"category","Category")}{correctionField(type,row,"award_date","Award date","date")}{correctionField(type,row,"competition_id","Competition ID")}{correctionArea(type,row,"description","Description",4)}
   </>:<>
    <label>Media type<select value={d.media_type||"photo"} onChange={e=>changeDraft(type,row,{media_type:e.target.value})}><option value="photo">Photo</option><option value="video">Video</option><option value="certificate">Certificate</option><option value="document">Document</option></select></label>
    {correctionField(type,row,"title","Title")}{correctionField(type,row,"external_url","External media URL","url")}{correctionArea(type,row,"description","Description",3)}
    <p className="muted">Resubmitted media stays private until an administrator approves it.</p>
   </>}
   <button className="btn primary" disabled={saving}>{saving?"Submitting…":"Resubmit for review"}</button>
  </form>;
 }
 function beginCorrection(r){
  setEditingRecordId(r.id);setSportId(r.sport_id);setTeamId(r.team_id||"");setTeamName(r.team_name||"");setCompetitionId(r.competition_id||"");setFixtureId(r.fixture_id||"");setPlayerId(r.player_profile_id||"");setOpponent(r.opponent||"");setMatchDate(r.match_date||localDate());setSourceUrl(r.source_url||"");setMetrics(Object.entries(r.metrics||{}).map(([key,value])=>({key,value:String(value)})).concat([]).length?Object.entries(r.metrics||{}).map(([key,value])=>({key,value:String(value)})):[{key:"",value:""}]);setError("");setMessage("Correct the details below, then resubmit. The original review note will remain in the audit history.");window.scrollTo({top:0,behavior:"smooth"});
 }
 async function submit(e){
  e.preventDefault();if(!supabase){setMessage("Connect Supabase environment variables first.");return}
  setBusy(true);setMessage("");
  const r=mode==="login"
   ?await supabase.auth.signInWithPassword({email,password})
   :await supabase.auth.signUp({email,password,options:{data:{full_name:name}}});
  setMessage(r.error?.message||(mode==="signup"?"Account request submitted. Check your email if confirmation is required.":"Signed in successfully."));
  setBusy(false);
 }
 async function requestPasswordReset(){
  if(!supabase||!email.trim()){setMessage("Enter your account email address first.");return}
  setBusy(true);setMessage("");
  const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/profile"});
  setMessage(error?.message||"If an account exists for that email, a password reset link will be sent.");
  setBusy(false);
 }
 async function updatePassword(e){
  e.preventDefault();if(!supabase||newPassword.length<8){setMessage("Choose a password with at least 8 characters.");return}
  setBusy(true);setMessage("");
  const {error}=await supabase.auth.updateUser({password:newPassword});
  setMessage(error?.message||"Your password has been updated.");
  if(!error)setNewPassword("");
  setBusy(false);
 }
 async function save(e){
  e.preventDefault();if(!supabase||!user)return;
  setBusy(true);const {error}=await supabase.from("profiles").upsert({id:user.id,full_name:name,email:user.email},{onConflict:"id"});
  setMessage(error?.message||"Profile updated.");setBusy(false);
 }
 function reviewStatus(label,status,note,id){
  return <div className="sponsor-card" key={id}><div><b>{label}</b><small>Status: {status||"pending"}</small>{note&&<p className="form-error">Review note: {note}</p>}</div></div>;
 }
 return <><Header title="Profile"/><main className="page">{user?<><h1>{profile?.full_name||user.email}</h1><form className="form-card" onSubmit={save}><label>Full name<input value={name} onChange={e=>setName(e.target.value)}/></label><label>Email<input value={user.email||""} disabled/></label><button className="btn primary" disabled={busy}>{busy?"Saving…":"Save profile"}</button></form><form className="form-card" onSubmit={updatePassword}><h3>Change password</h3><label>New password<input type="password" minLength="8" required value={newPassword} onChange={e=>setNewPassword(e.target.value)} autoComplete="new-password"/></label><button className="btn secondary" disabled={busy||newPassword.length<8}>{busy?"Updating…":"Update password"}</button></form>{message&&<p>{message}</p>}
 {reviewNotice&&<p className="success-message" role="status">{reviewNotice}</p>}
 <Section title="Athlete submissions & review status">{reviewLoading?<p className="muted">Loading your athlete review information…</p>:reviewError?<p className="form-error">{reviewError}</p>:!athleteReview.athlete?<Empty title="No athlete profile linked yet" body="Your CUT Sport account is not linked to an athlete profile. Ask your coach or sport administrator to link your account before submitting or viewing athlete records."/>:<><div className="admin-notice"><ShieldCheck size={18}/><div><b>{athleteReview.athlete.preferred_name||athleteReview.athlete.full_name}</b><p>{athleteReview.athlete.sports?.name||"CUT Sport"}{athleteReview.athlete.teams?.name?" · "+athleteReview.athlete.teams.name:""} · Profile status: {athleteReview.athlete.approval_status}</p>{athleteReview.athlete.review_note&&<p className="form-error">Review note: {athleteReview.athlete.review_note}</p>}{correctionForm("athlete",athleteReview.athlete)}</div></div>
 {athleteReview.memberships.length>0&&<><h3>Sport & team memberships</h3><div className="performance-grid">{athleteReview.memberships.map(m=><div className="sponsor-card" key={m.id}><b>{m.sports?.name||"Sport"}</b><small>{m.teams?.name||"Team"}{m.position?" · "+m.position:""}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}</small></div>)}</div></>}
 {athleteReview.statistics.length>0&&<><h3>Performance statistics</h3>{athleteReview.statistics.map(x=><React.Fragment key={x.id}>{reviewStatus([x.season,x.period_label].filter(Boolean).join(" · ")||"Statistics submission",x.approval_status,x.review_note,x.id)}{correctionForm("statistics",x)}</React.Fragment>)}</>}
 {athleteReview.achievements.length>0&&<><h3>Achievements</h3>{athleteReview.achievements.map(x=><React.Fragment key={x.id}>{reviewStatus(x.title,x.review_status,x.review_note,x.id)}{correctionForm("achievement",x)}</React.Fragment>)}</>}
 {athleteReview.media.length>0&&<><h3>Media submissions</h3>{athleteReview.media.map(x=><React.Fragment key={x.id}>{reviewStatus(x.title||"Media submission",x.review_status,x.review_note,x.id)}{correctionForm("media",x)}</React.Fragment>)}</>}
 {!athleteReview.statistics.length&&!athleteReview.achievements.length&&!athleteReview.media.length&&<p className="muted">No statistics, achievements or media submissions are linked to this athlete profile yet.</p>}
 {athleteReview.history.length>0&&<><h3>Review history</h3>{athleteReview.history.map(h=><div className="sponsor-card" key={h.id}><b>{h.record_type.charAt(0).toUpperCase()+h.record_type.slice(1)} · {h.from_status||"new"} → {h.to_status}</b><small>{dateLabel(h.changed_at)}</small>{h.previous_note&&<p>Previous feedback: {h.previous_note}</p>}{h.review_note&&<p>Reviewer note: {h.review_note}</p>}</div>)}</>}
 <p className="muted">Rejected submissions can be corrected here and sent back to the assigned sport administrator. Resubmitted records return to pending review; media remains private until approved.</p></>}</Section>
 <div className="account-links"><Link to="/my-team"><Users/> My team & squad hub</Link><Link to="/orders"><Package/> My orders</Link><Link to="/tickets"><Ticket/> My tickets</Link><Link to="/notifications"><Bell/> Notifications</Link><Link to="/messages"><MessageSquare/> Messages</Link><Link to="/performance"><Trophy/> My performance</Link><Link to="/trials"><ClipboardList/> Trials & recruitment</Link>{roles.some(r=>["sport_admin","super_admin","coach","team_manager","shop_admin"].includes(r))&&<Link to="/admin">CUT Sport admin dashboard</Link>}{(roles.some(r=>["sport_admin","super_admin","coach"].includes(r))||teamHubAssignment)&&<Link to="/admin/team-seasons">Team seasons & squad hubs</Link>}{(roles.some(r=>["sport_admin","super_admin","coach"].includes(r))||teamHubAssignment)&&<Link to="/admin/athletes">Athlete profiles & QR registration</Link>}<p>Roles: {roles.join(", ")||"Member"}</p><button onClick={()=>supabase.auth.signOut()}><LogOut/> Sign out</button></div></>:<><h1>Join the Blues.</h1><div className="tabs"><button type="button" onClick={()=>{setMode("login");setMessage("")}}>Log in</button><button type="button" onClick={()=>{setMode("signup");setMessage("")}}>Create account</button></div><form className="form-card" onSubmit={submit}>{mode==="signup"&&<label>Full name<input required value={name} onChange={e=>setName(e.target.value)}/></label>}<label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label><label>Password<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="login"?"current-password":"new-password"}/></label><button className="btn primary" disabled={busy}>{busy?"Please wait…":"Continue"}</button>{mode==="login"&&<button type="button" className="btn secondary" disabled={busy} onClick={requestPasswordReset}>Forgot password?</button>}{message&&<p>{message}</p>}</form><p className="muted">Student and staff discounts require verified institutional eligibility.</p></>}</main></>;
}
let cutQrCodeLoader=null;
function loadCutQrCode(){
 if(window.QRCode)return Promise.resolve();
 if(cutQrCodeLoader)return cutQrCodeLoader;
 cutQrCodeLoader=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
  script.async=true;
  script.onload=resolve;
  script.onerror=()=>{script.remove();reject(new Error("QR code library could not be loaded."))};
  document.head.appendChild(script);
 }).catch(error=>{cutQrCodeLoader=null;throw error});
 return cutQrCodeLoader;
}
function TicketQr({value}) {
 const target=useRef(null),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  if(!value||!target.current)return;
  loadCutQrCode().then(()=>{
   if(!active||!target.current)return;
   target.current.innerHTML="";
   new window.QRCode(target.current,{text:value,width:216,height:216,colorDark:"#10213a",colorLight:"#ffffff",correctLevel:window.QRCode.CorrectLevel.M});
  }).catch(()=>{if(active)setError("QR preview unavailable. The secure ticket code below can still be entered manually.")});
  return()=>{active=false;if(target.current)target.current.innerHTML=""};
 },[value]);
 return <div className="ticket-qr-block"><div ref={target} className="ticket-qr" style={{display:"inline-block",background:"#ffffff",padding:10,borderRadius:12,minHeight:216,minWidth:216}}/>{error&&<small>{error}</small>}</div>;
}

function Personal({title,user,kind}) {
 const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const isNotifications=kind==="notifications";
 async function load(){
  if(!user){setItems([]);return}
  setBusy(true);setError("");
  const fn=isNotifications?api.notifications:kind==="tickets"?api.tickets:api.orders;
  const result=await fn(user.id);
  if(result.error)setError(result.error.message||"Unable to load your records.");
  setItems(result.data||[]);setBusy(false);
 }
 useEffect(()=>{load()},[user,kind]);
 useEffect(()=>{
  if(!isNotifications||!user||!supabase)return;
  const channel=supabase.channel("notification-inbox:"+user.id)
   .on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:"user_id=eq."+user.id},()=>load())
   .subscribe();
  return()=>{supabase.removeChannel(channel)};
 },[user,kind]);
 const unread=items.filter(x=>!x.read_at);
 async function markRead(id){
  if(!supabase||!user)return;
  const now=new Date().toISOString();
  const {error}=await supabase.from("notifications").update({read_at:now}).eq("id",id).eq("user_id",user.id).is("read_at",null);
  if(error)setError(error.message);else setItems(old=>old.map(x=>x.id===id?{...x,read_at:now}:x));
 }
 async function markAllRead(){
  if(!supabase||!user||!unread.length)return;
  setBusy(true);setError("");const now=new Date().toISOString();
  const {error}=await supabase.from("notifications").update({read_at:now}).eq("user_id",user.id).is("read_at",null);
  if(error)setError(error.message);else setItems(old=>old.map(x=>({...x,read_at:x.read_at||now})));
  setBusy(false);
 }
 return <><Header title={title} back/><main className="page">
  {isNotifications?<div className="notifications-heading"><div><span className="eyebrow">CUT SPORT · YOUR UPDATES</span><h1>Notifications</h1><p>{unread.length} unread update(s)</p></div><div><button type="button" onClick={load} disabled={busy}>Refresh</button>{unread.length>0&&<button type="button" onClick={markAllRead} disabled={busy}>Mark all read</button>}</div></div>:<h1>{title}</h1>}
  {!user?<Empty title="Sign in to continue" body="Your personal information will appear here after you sign in."/>:null}
  {error&&<p className="form-error">{error}</p>}
  {user&&items.length?items.map(x=>isNotifications?<article className={"personal-card notification-card "+(x.read_at?"is-read":"is-unread")} key={x.id}><div className="notification-card-head"><b>{x.title||"CUT Sport update"}</b><small>{dateLabel(x.created_at)}</small></div><p>{x.body}</p><div className="notification-card-foot"><span>{x.read_at?"Read":"Unread"}</span><div className="notification-actions">{x.action_url?.startsWith("/")&&<Link to={x.action_url} onClick={()=>!x.read_at&&markRead(x.id)}>Open update</Link>}{!x.read_at&&<button type="button" onClick={()=>markRead(x.id)}>Mark as read</button>}</div></div></article>:<div className="personal-card" key={x.id}><b>{x.title||x.event?.title||x.order_number||"CUT Sport update"}</b><p>{x.body||x.payment_status||x.status||dateLabel(x.created_at)}</p>{x.ticket_code&&<><small>Scan this QR code at the event entrance</small><TicketQr value={x.ticket_code}/><small>If scanning is unavailable, staff can enter this secure code manually</small><code className="ticket-code">{x.ticket_code}</code>{x.redeemed_at&&<small>Redeemed · {dateLabel(x.redeemed_at)}</small>}</>}</div>):null}
  {user&&!items.length&&!busy&&<Empty title={isNotifications?"No notifications yet":"Nothing here yet"} body={isNotifications?"Payment confirmations and important CUT Sport updates will appear here.":"Your updates will appear here when available."}/>}
  {busy&&!items.length&&<p className="muted">Loading…</p>}
 </main></>;
}


function AdminMessages({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [athletes,setAthletes]=useState([]),[messages,setMessages]=useState([]);
 const [athleteId,setAthleteId]=useState(""),[subject,setSubject]=useState(""),[body,setBody]=useState(""),[messageType,setMessageType]=useState("general"),[parentId,setParentId]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 async function load(){
  if(!supabase||!allowed||!user)return;
  setBusy(true);setError("");
  const [a,m]=await Promise.all([
   supabase.from("athletes").select("id,profile_id,full_name,preferred_name,sport_id,sports(name)").not("profile_id","is",null).order("full_name"),
   supabase.from("athlete_messages").select("id,athlete_id,sender_id,recipient_id,parent_message_id,subject,body,message_type,read_at,created_at,athletes(full_name,preferred_name,sports(name))").order("created_at",{ascending:false}).limit(100)
  ]);
  const failure=a.error||m.error;
  if(failure)setError(failure.message);
  else{setAthletes(a.data||[]);setMessages(m.data||[]);}
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed,user?.id]);
 function replyTo(message){
  const athlete=athletes.find(x=>x.id===message.athlete_id);
  if(!athlete)return;
  setAthleteId(athlete.id);
  setSubject(message.subject?.toLowerCase().startsWith("re:")?message.subject:"Re: "+message.subject);
  setParentId(message.id);
  setMessageType(message.message_type==="correction"?"correction":"general");
  setSuccess("");setError("");
  document.getElementById("athlete-message-compose")?.scrollIntoView({behavior:"smooth",block:"start"});
 }
 async function send(e){
  e.preventDefault();
  if(!allowed||!user||!supabase)return;
  const athlete=athletes.find(x=>x.id===athleteId);
  if(!athlete?.profile_id){setError("Choose an athlete with a linked CUT Sport account.");return;}
  if(!subject.trim()||!body.trim()){setError("Enter a subject and message.");return;}
  setBusy(true);setError("");setSuccess("");
  const {error:sendError}=await supabase.from("athlete_messages").insert({
   athlete_id:athlete.id,sender_id:user.id,recipient_id:athlete.profile_id,
   parent_message_id:parentId||null,subject:subject.trim(),body:body.trim(),message_type:messageType
  });
  if(sendError)setError(sendError.message);
  else{setSuccess("Message sent. The athlete will receive an in-app notification.");setSubject("");setBody("");setParentId("");setMessageType("general");await load();}
  setBusy(false);
 }
 async function markRead(message){
  if(!user||message.read_at||message.recipient_id!==user.id)return;
  const now=new Date().toISOString();
  const {error:e}=await supabase.from("athlete_messages").update({read_at:now}).eq("id",message.id).eq("recipient_id",user.id).is("read_at",null);
  if(e)setError(e.message);else setMessages(old=>old.map(x=>x.id===message.id?{...x,read_at:now}:x));
 }
 if(!allowed)return <><Header title="Athlete communication" back/><main className="page"><Empty title="Restricted area" body="Only assigned sport administrators and super administrators can manage athlete messages."/></main></>;
 return <><Header title="Athlete communication" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · ATHLETE SUPPORT</span><h1>Communication centre</h1><p>Send athletes direct guidance, correction instructions and important updates. Messages are visible only to their participants.</p></div>
  <form id="athlete-message-compose" className="message-compose" onSubmit={send}>
   <h2>{parentId?"Reply to athlete":"New message"}</h2>
   <label>Choose athlete<select value={athleteId} onChange={e=>{setAthleteId(e.target.value);setParentId("");}} required><option value="">Select an athlete</option>{athletes.map(x=><option key={x.id} value={x.id}>{x.preferred_name||x.full_name} · {x.sports?.name||"Sport"}</option>)}</select></label>
   <label>Message type<select value={messageType} onChange={e=>setMessageType(e.target.value)}><option value="general">General message</option><option value="correction">Correction guidance</option><option value="announcement">Important announcement</option></select></label>
   <label>Subject<input value={subject} onChange={e=>setSubject(e.target.value)} maxLength={160} placeholder="e.g. Athlete profile corrections required" required/></label>
   <label>Message<textarea value={body} onChange={e=>setBody(e.target.value)} rows={5} maxLength={5000} placeholder="Write clear instructions or guidance for the athlete…" required/></label>
   {error&&<p className="form-error">{error}</p>}{success&&<p className="form-success">{success}</p>}
   <div className="message-compose-actions"><button className="btn primary" type="submit" disabled={busy||!athletes.length}><Send size={16}/>{busy?"Sending…":"Send message"}</button>{parentId&&<button type="button" onClick={()=>{setParentId("");setSubject("");setBody("");}}>Cancel reply</button>}</div>
   {!athletes.length&&!busy&&<p className="muted">No athletes with linked user accounts are currently available to message.</p>}
  </form>
  <section className="section"><div className="section-head"><h2>Recent conversations</h2><button type="button" onClick={load} disabled={busy}>Refresh</button></div>
   {messages.length?messages.map(m=><article className="message-card" key={m.id}>
    <div className="message-card-top"><div><b>{m.athletes?.preferred_name||m.athletes?.full_name||"Athlete"}</b><small>{m.athletes?.sports?.name||"CUT Sport"} · {dateLabel(m.created_at)}</small></div><span className={m.read_at?"message-status":"message-status unread"}>{m.recipient_id===user?.id?(m.read_at?"Read":"Unread"):"Sent"}</span></div>
    <b className="message-subject">{m.subject}</b><p>{m.body}</p>
    <div className="message-card-actions">{m.recipient_id===user?.id&&!m.read_at&&<button type="button" onClick={()=>markRead(m)}>Mark read</button>}<button type="button" onClick={()=>replyTo(m)}><Reply size={14}/> Reply</button></div>
   </article>):<Empty title="No messages yet" body="Messages sent to or received from athletes will appear here."/>}
  </section>
 </main></>;
}

function AthleteMessages({user}) {
 const [messages,setMessages]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[replyId,setReplyId]=useState(""),[replyBody,setReplyBody]=useState("");
 async function load(){
  if(!supabase||!user){setMessages([]);return;}
  setBusy(true);setError("");
  const {data,error:e}=await supabase.from("athlete_messages").select("id,athlete_id,sender_id,recipient_id,parent_message_id,subject,body,message_type,read_at,created_at,athletes(full_name,preferred_name,sports(name))").order("created_at",{ascending:false}).limit(100);
  if(e)setError(e.message);else setMessages(data||[]);
  setBusy(false);
 }
 useEffect(()=>{load()},[user?.id]);
 async function markRead(m){
  if(!user||m.read_at||m.recipient_id!==user.id)return;
  const now=new Date().toISOString();
  const {error:e}=await supabase.from("athlete_messages").update({read_at:now}).eq("id",m.id).eq("recipient_id",user.id).is("read_at",null);
  if(e)setError(e.message);else setMessages(old=>old.map(x=>x.id===m.id?{...x,read_at:now}:x));
 }
 async function reply(m){
  if(!user||!supabase||!replyBody.trim())return;
  const {error:e}=await supabase.from("athlete_messages").insert({
   athlete_id:m.athlete_id,sender_id:user.id,recipient_id:m.sender_id,parent_message_id:m.id,
   subject:m.subject.toLowerCase().startsWith("re:")?m.subject:"Re: "+m.subject,
   body:replyBody.trim(),message_type:"general"
  });
  if(e)setError(e.message);else{setReplyBody("");setReplyId("");await load();}
 }
 const unread=messages.filter(m=>m.recipient_id===user?.id&&!m.read_at).length;
 return <><Header title="My messages" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · YOUR ACCOUNT</span><h1>Messages</h1><p>{unread} unread message(s). Read guidance from your sport administrators and reply when needed.</p></div>
  {!user?<Empty title="Sign in to view messages" body="Your athlete messages will appear here after signing in."/>:null}
  {error&&<p className="form-error">{error}</p>}
  {messages.length?messages.map(m=><article className="message-card" key={m.id}>
   <div className="message-card-top"><div><b>{m.subject}</b><small>{m.message_type==="correction"?"Correction guidance":m.message_type==="announcement"?"Important announcement":"CUT Sport message"} · {dateLabel(m.created_at)}</small></div><span className={m.read_at?"message-status":"message-status unread"}>{m.recipient_id===user?.id?(m.read_at?"Read":"Unread"):"Sent"}</span></div>
   <p>{m.body}</p>
   <div className="message-card-actions">{m.recipient_id===user?.id&&!m.read_at&&<button type="button" onClick={()=>markRead(m)}>Mark read</button>}{m.recipient_id===user?.id&&<button type="button" onClick={()=>{setReplyId(replyId===m.id?"":m.id);setReplyBody("");markRead(m);}}><Reply size={14}/> Reply</button>}</div>
   {replyId===m.id&&<div className="message-reply"><textarea rows={3} maxLength={5000} value={replyBody} onChange={e=>setReplyBody(e.target.value)} placeholder="Write your reply…"/><button className="btn primary" type="button" disabled={!replyBody.trim()} onClick={()=>reply(m)}><Send size={15}/> Send reply</button></div>}
  </article>):user&&!busy?<Empty title="No messages yet" body="Messages from your sport administrators will appear here."/>:null}
  {busy&&!messages.length&&<p className="muted">Loading messages…</p>}
 </main></>;
}

function AdminTicketGate({roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [ticketCode,setTicketCode]=useState(""),[busy,setBusy]=useState(false),[result,setResult]=useState(null),[error,setError]=useState("");
 const [scannerActive,setScannerActive]=useState(false),[scannerBusy,setScannerBusy]=useState(false);
 const scannerRef=useRef(null),startingRef=useRef(false);
 async function stopScanner(){
  const scanner=scannerRef.current;
  if(scanner){
   try{await scanner.stop()}catch{}
   try{await scanner.clear()}catch{}
   scannerRef.current=null;
  }
  setScannerActive(false);startingRef.current=false;
 }
 useEffect(()=>()=>{const scanner=scannerRef.current;if(scanner){try{scanner.stop().catch(()=>{}).finally(()=>scanner.clear().catch(()=>{}))}catch{}}},[]);
 async function startScanner(){
  if(!allowed||startingRef.current||scannerRef.current)return;
  startingRef.current=true;setScannerBusy(true);setError("");
  try{
   if(!window.isSecureContext){throw new Error("Camera scanning requires a secure HTTPS address.")}
   if(!navigator.mediaDevices?.getUserMedia){throw new Error("This browser does not provide camera access. Use the ticket-code field instead.")}
   if(!window.Html5Qrcode){
    await new Promise((resolve,reject)=>{
     const existing=document.querySelector('script[data-cut-qr-scanner="true"]');
     if(existing){existing.addEventListener("load",resolve,{once:true});existing.addEventListener("error",()=>reject(new Error("The QR scanner could not be loaded.")),{once:true});return}
     const script=document.createElement("script");
     script.src="https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js";
     script.async=true;script.crossOrigin="anonymous";script.dataset.cutQrScanner="true";
     script.onload=resolve;script.onerror=()=>reject(new Error("The QR scanner library could not be loaded. Check your internet connection."));
     document.head.appendChild(script);
    });
   }
   if(!window.Html5Qrcode)throw new Error("QR scanner is unavailable in this browser.");
   const scanner=new window.Html5Qrcode("cut-ticket-reader",{verbose:false});
   scannerRef.current=scanner;
   await scanner.start({facingMode:"environment"},{fps:10,qrbox:{width:240,height:240},aspectRatio:1},async(decodedText)=>{
    const value=String(decodedText||"").trim();
    if(!value)return;
    setTicketCode(value);setResult(null);setError("Ticket code scanned. Review it, then select Validate and admit.");
    await stopScanner();
   },()=>{});
   setScannerActive(true);
  }catch(e){
   await stopScanner();
   setError(e?.message||"Unable to start the camera. Check browser camera permissions.");
  }finally{startingRef.current=false;setScannerBusy(false)}
 }
 async function scanImage(event){
  const file=event.target.files?.[0];if(!file)return;
  if(scannerActive)await stopScanner();
  setScannerBusy(true);setError("");
  try{
   if(!window.Html5Qrcode){
    await new Promise((resolve,reject)=>{
     const existing=document.querySelector('script[data-cut-qr-scanner="true"]');
     if(existing){existing.addEventListener("load",resolve,{once:true});existing.addEventListener("error",()=>reject(new Error("The QR scanner could not be loaded.")),{once:true});return}
     const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js";script.async=true;script.crossOrigin="anonymous";script.dataset.cutQrScanner="true";script.onload=resolve;script.onerror=()=>reject(new Error("The QR scanner library could not be loaded."));document.head.appendChild(script);
    });
   }
   const scanner=new window.Html5Qrcode("cut-ticket-reader",{verbose:false});scannerRef.current=scanner;
   const decoded=await scanner.scanFile(file,true);
   setTicketCode(String(decoded||"").trim());setResult(null);setError("QR code decoded locally. Review the code, then select Validate and admit.");
   await scanner.clear();scannerRef.current=null;
  }catch(e){await stopScanner();setError(e?.message||"No readable QR code was found in that image.")}
  finally{setScannerBusy(false);event.target.value=""}
 }
 async function redeem(e){
  e.preventDefault();if(!supabase||!ticketCode.trim())return;
  setBusy(true);setError("");setResult(null);
  const {data,error:invokeError}=await supabase.functions.invoke("redeem-ticket",{body:{ticketCode:ticketCode.trim()}});
  if(invokeError||data?.error)setError(data?.error||invokeError?.message||"Ticket could not be redeemed.");
  else{setResult(data);setTicketCode("");}
  setBusy(false);
 }
 if(!allowed)return <><Header title="Staff access required" back/><main className="page"><Empty title="Restricted area" body="Only authorised sport administrators can redeem tickets."/></main></>;
 return <><Header title="Event entry" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · GATE CHECK-IN</span><h1>Validate a ticket.</h1><p>Use the device camera to scan a ticket QR code, or enter the ticket code manually. A successful redemption is recorded securely and each ticket can only be used once.</p></div>
  <div className="scanner-card">
   <div className="scanner-head"><b>QR ticket scanner</b><span>{scannerActive?"Camera active":"Camera stopped"}</span></div>
   <div id="cut-ticket-reader" className="qr-reader" aria-label="Camera QR code scanner"/>
   <label className="scanner-file">Scan from a photo or screenshot<input type="file" accept="image/*" onChange={scanImage} disabled={scannerBusy}/></label>
   <div className="scanner-actions">
    {!scannerActive?<button className="btn primary" type="button" disabled={scannerBusy} onClick={startScanner}>{scannerBusy?"Starting camera…":"Open camera scanner"}</button>:<button className="btn primary" type="button" onClick={stopScanner}>Stop camera</button>}
   </div>
   <small>Camera access requires HTTPS and your permission. The camera is used only to read the QR code; the code is checked by CUT Sport's secure ticket service.</small>
  </div>
  <form className="form-card" onSubmit={redeem}>
   <label>Ticket code<input autoComplete="off" required value={ticketCode} onChange={e=>setTicketCode(e.target.value)} placeholder="Scanned code appears here, or paste it"/></label>
   <button className="btn primary" disabled={busy||!ticketCode.trim()}>{busy?"Checking ticket…":"Validate and admit"}</button>
   {error&&<p className="form-error">{error}</p>}
   {result&&<div className="admin-notice"><ShieldCheck/><div><b>Ticket accepted</b><p>{result.event} · Ticket {result.ticketId}</p></div></div>}
  </form>
 </main></>;
}


function AdminCalendar({roles,sports}) {
 const sportAdmin=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const coach=roles.includes("coach");
 const allowed=sportAdmin||coach;
 const [records,setRecords]=useState([]);
 const [sportFilter,setSportFilter]=useState("all");
 const [typeFilter,setTypeFilter]=useState("all");
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  setLoading(true);setError("");
  const [f,c,e,t]=await Promise.all([
   supabase.from("fixtures").select("id,opponent,venue,starts_at,status,sport_id,teams(name),sports(name)").order("starts_at",{ascending:true}).limit(250),
   supabase.from("competitions").select("id,name,season,start_date,end_date,venue,status,sport_id").order("start_date",{ascending:true}).limit(250),
   supabase.from("events").select("id,title,venue,starts_at,ends_at,published,archived_at,sport_id,sports(name)").order("starts_at",{ascending:true}).limit(250),
   supabase.from("recruitment_opportunities").select("id,title,venue,starts_at,closes_at,status,sport_id,sports(name),teams(name)").order("starts_at",{ascending:true}).limit(250)
  ]);
  const failure=[f,c,e,t].find(x=>x.error);
  if(failure)setError(failure.error.message);
  else{
   setRecords([
    ...(f.data||[]).map(x=>({id:"fixture-"+x.id,sourceId:x.id,type:"Fixture",title:(x.teams?.name||"CUT")+" vs "+x.opponent,sportId:x.sport_id,sport:x.sports?.name||"CUT Sport",date:x.starts_at,venue:x.venue,status:x.status})),
    ...(c.data||[]).map(x=>({id:"competition-"+x.id,sourceId:x.id,type:"Competition",title:x.name,sportId:x.sport_id,sport:sports.find(s=>s.id===x.sport_id)?.name||"CUT Sport",date:x.start_date,endDate:x.end_date,venue:x.venue,status:x.status,season:x.season})),
    ...(e.data||[]).map(x=>({id:"event-"+x.id,sourceId:x.id,type:"Event",title:x.title,sportId:x.sport_id,sport:x.sports?.name||"Institution-wide",date:x.starts_at,endDate:x.ends_at,venue:x.venue,status:x.archived_at?"Archived":x.published?"Published":"Draft"})),
    ...(t.data||[]).map(x=>({id:"trial-"+x.id,sourceId:x.id,type:"Trial",title:x.title,sportId:x.sport_id,sport:x.sports?.name||"CUT Sport",date:x.starts_at,venue:x.venue,status:x.status,team:x.teams?.name}))
   ]);
  }
  setLoading(false);
 }
 useEffect(()=>{load()},[allowed]);
 const filtered=records.filter(x=>{
  if(sportFilter!=="all"&&x.sportId!==sportFilter)return false;
  if(typeFilter!=="all"&&x.type!==typeFilter)return false;
  const q=search.trim().toLowerCase();
  return !q||[x.title,x.sport,x.venue,x.status,x.team].filter(Boolean).join(" ").toLowerCase().includes(q);
 }).sort((a,b)=>{if(!a.date)return 1;if(!b.date)return -1;return new Date(a.date)-new Date(b.date)});
 const counts={Fixture:records.filter(x=>x.type==="Fixture").length,Competition:records.filter(x=>x.type==="Competition").length,Event:records.filter(x=>x.type==="Event").length,Trial:records.filter(x=>x.type==="Trial").length};
 if(!allowed)return <><Header title="Calendar administration access required" back/><main className="page"><Empty title="Restricted area" body="A sport administrator, super administrator or coach role is required."/></main></>;
 return <><Header title="Calendar administration" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · OPERATIONS</span><h1>Calendar control centre.</h1><p>Review the records feeding the public calendar. Create and update each record in its existing secure management workspace.</p></div>
  <div className="admin-stats"><div><b>{counts.Fixture}</b><small>Fixtures</small></div><div><b>{counts.Competition}</b><small>Competitions</small></div><div><b>{counts.Event}</b><small>Events</small></div><div><b>{counts.Trial}</b><small>Trials</small></div></div>
  <Section title="Publishing workspaces"><div className="admin-module-grid">
   <article className="admin-module"><div className="admin-module-icon"><CalendarClock size={20}/></div><div className="admin-module-copy"><b>Fixtures & competitions</b><p>Create fixtures, update match status and manage competition dates.</p></div><Link to="/admin/operations" aria-label="Manage fixtures and competitions"><ChevronRight/></Link></article>
   {sportAdmin&&<article className="admin-module"><div className="admin-module-icon"><FileText size={20}/></div><div className="admin-module-copy"><b>Events & publishing</b><p>Create events, publish or unpublish them, and retain ticket and order history.</p></div><Link to="/admin/editorial" aria-label="Manage events"><ChevronRight/></Link></article>}
   <article className="admin-module"><div className="admin-module-icon"><ClipboardList size={20}/></div><div className="admin-module-copy"><b>Trials & recruitment</b><p>Publish trial opportunities and manage recruitment workflows.</p></div><Link to="/admin/recruitment" aria-label="Manage trials"><ChevronRight/></Link></article>
  </div></Section>
  <div className="form-card"><h3>Calendar records</h3>
   <label>Search<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search title, team, venue or status"/></label>
   <label>Sport code<select value={sportFilter} onChange={e=>setSportFilter(e.target.value)}><option value="all">All sports</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>Record type<select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">All types</option><option value="Fixture">Fixtures</option><option value="Competition">Competitions</option><option value="Event">Events</option><option value="Trial">Trials</option></select></label>
  </div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  <Section title={filtered.length+" records"}>{loading?<p className="muted">Loading calendar records…</p>:filtered.length?filtered.map(x=><article className="sponsor-card admin-sponsor" key={x.id}><div><b>{x.title}</b><small>{x.sport} · {x.type} · {x.status}</small><small>{x.date?dateLabel(x.date):"Date TBC"}{x.endDate?" – "+dateLabel(x.endDate):""}{x.venue?" · "+x.venue:""}</small></div></article>):<Empty title="No calendar records found" body="Try another filter, or create the first record in one of the publishing workspaces above."/>}</Section>
  <p className="muted">This page is a combined operations view, not a second data store. Editing remains in the existing role-scoped modules; Supabase RLS controls which records each staff member can see or change.</p>
 </main></>;
}


function AdminVerificationCentre({roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach"].includes(r));
 const isSuper=roles.includes("super_admin");
 const [athletes,setAthletes]=useState([]),[claims,setClaims]=useState([]),[auditEvents,setAuditEvents]=useState([]);
 const [loading,setLoading]=useState(false),[error,setError]=useState("");
 const [matches,setMatches]=useState({}),[matchingId,setMatchingId]=useState(""),[linkingId,setLinkingId]=useState(""),[linkMessage,setLinkMessage]=useState("");
 const [qualityIssueFilter,setQualityIssueFilter]=useState("all"),[qualitySearch,setQualitySearch]=useState(""),[qualityStatusFilter,setQualityStatusFilter]=useState("open");
 const [qualityReviews,setQualityReviews]=useState([]),[qualityHistory,setQualityHistory]=useState([]),[qualityDrafts,setQualityDrafts]=useState({}),[qualitySaving,setQualitySaving]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  setLoading(true);setError("");
  const athleteResult=await supabase.from("athletes")
   .select("id,full_name,preferred_name,position,squad_number,approval_status,player_profile_id,sport_id,team_id,created_at,sports(name),teams(name,sport_id)")
   .order("full_name").limit(500);
  if(athleteResult.error){setError(athleteResult.error.message);setLoading(false);return;}
  const athleteRows=athleteResult.data||[];
  setAthletes(athleteRows);
  const athleteIds=athleteRows.map(a=>a.id);
  if(athleteIds.length){
   const [reviewResult,historyResult]=await Promise.all([
    supabase.from("athlete_data_quality_reviews").select("id,athlete_id,issue_key,issue_type,status,review_note,reviewed_by,reviewed_at,created_at,updated_at").in("athlete_id",athleteIds),
    supabase.from("athlete_data_quality_review_history").select("id,athlete_id,issue_key,issue_type,previous_status,new_status,previous_note,new_note,changed_by,changed_at").in("athlete_id",athleteIds).order("changed_at",{ascending:false}).limit(500)
   ]);
   if(reviewResult.error)setError(reviewResult.error.message);else setQualityReviews(reviewResult.data||[]);
   if(historyResult.error)setError(historyResult.error.message);else setQualityHistory(historyResult.data||[]);
  }else{setQualityReviews([]);setQualityHistory([]);}
  if(isSuper){
   const [claimResult,auditResult]=await Promise.all([
    supabase.from("player_profile_claims").select("id,player_profile_id,user_id,evidence_note,created_at,player_profiles(full_name)").eq("status","pending").order("created_at",{ascending:true}).limit(100),
    supabase.from("athlete_player_profile_link_audit").select("id,athlete_id,athlete_full_name,previous_profile_name,new_profile_name,changed_by,changed_at,reason").order("changed_at",{ascending:false}).limit(100)
   ]);
   if(claimResult.error)setError(claimResult.error.message);
   else setClaims(claimResult.data||[]);
   if(auditResult.error)setError(auditResult.error.message);
   else setAuditEvents(auditResult.data||[]);
  }else{setClaims([]);setAuditEvents([]);}
  setLoading(false);
 }
 useEffect(()=>{load()},[allowed,isSuper]);
 async function saveQualityReview(item){
  if(!supabase||!allowed||qualitySaving)return;
  const saved=qualityReviewByKey.get(item.key);
  const draft=qualityDrafts[item.key]||{};
  const status=draft.status||saved?.status||"reviewed";
  const note=(draft.note??saved?.review_note??"").trim();
  if((status==="resolved"||status==="dismissed")&&!note){setError("Add an evidence note before resolving or dismissing this flag.");return;}
  setQualitySaving(item.key);setError("");
  const payload=item.recordIds.map(athlete_id=>({athlete_id,issue_key:item.key,issue_type:item.type,status,review_note:note||null}));
  const results=await Promise.all(payload.map(row=>supabase.from("athlete_data_quality_reviews").upsert(row,{onConflict:"issue_key,athlete_id"})));
  const failure=results.find(result=>result.error)?.error;
  if(failure)setError(failure.message);
  else{setQualityDrafts(current=>{const next={...current};delete next[item.key];return next;});await load();}
  setQualitySaving("");
 }
 async function findExactProfile(a){
  if(!supabase||!allowed||a.player_profile_id)return;
  setMatchingId(a.id);setLinkMessage("");setError("");
  const {data,error:matchError}=await supabase.from("player_profiles")
   .select("id,full_name,display_name,profile_visibility,claimed_at,claimed_by")
   .eq("full_name",a.full_name).limit(20);
  if(matchError)setError(matchError.message);
  else setMatches(current=>({...current,[a.id]:data||[]}));
  setMatchingId("");
 }
 async function linkExactProfile(a,p){
  if(!supabase||!roles.some(r=>["sport_admin","super_admin"].includes(r))||a.player_profile_id||p.full_name!==a.full_name)return;
  if(p.claimed_by&&!isSuper){setError("This canonical profile is already claimed. A super administrator must review its ownership before an athlete link can be made.");return;}
  const confirmation=window.prompt("Identity verification required. Review the athlete record and supporting evidence first. To confirm this exact canonical profile link, type the full name exactly as shown:\n\n"+p.full_name);
  if(confirmation!==p.full_name){setLinkMessage("No identity link was changed. The exact-name confirmation was not completed.");return;}
  const reason=window.prompt("Enter the evidence or reason supporting this identity link. This will be saved in the permanent audit trail.");
  if(!reason||!reason.trim()){setLinkMessage("No identity link was changed because an audit reason is required.");return;}
  setLinkingId(a.id);setError("");setLinkMessage("");
  const {data,error:linkError}=await supabase.from("athletes")
   .update({player_profile_id:p.id,player_profile_link_note:reason.trim()}).eq("id",a.id).is("player_profile_id",null).select("id").maybeSingle();
  if(linkError)setError(linkError.message);
  else if(!data)setError("The link was not saved. The athlete may already have been linked, or your assigned sport/team permissions may not allow this change.");
  else{
   setLinkMessage("Canonical profile link saved and audit event recorded.");
   setMatches(current=>{const next={...current};delete next[a.id];return next;});
   await load();
  }
  setLinkingId("");
 }

 const pendingAthletes=athletes.filter(x=>x.approval_status==="pending");
 const missingCanonical=athletes.filter(x=>!x.player_profile_id);
 const linked=athletes.filter(x=>Boolean(x.player_profile_id));
 const duplicateBuckets=new Map();
 athletes.forEach(a=>{
  const key=JSON.stringify([a.full_name,a.sport_id||null,a.team_id||null,a.player_profile_id||null]);
  if(!duplicateBuckets.has(key))duplicateBuckets.set(key,[]);
  duplicateBuckets.get(key).push(a);
 });
 const possibleDuplicates=[...duplicateBuckets.values()].filter(group=>group.length>1);
 const missingTeam=athletes.filter(a=>!a.team_id);
 const missingPosition=athletes.filter(a=>!a.position||!a.position.trim());
 const missingSquadNumber=athletes.filter(a=>a.squad_number===null||a.squad_number===undefined);
 const teamSportMismatch=athletes.filter(a=>a.team_id&&a.sport_id&&a.teams?.sport_id&&a.teams.sport_id!==a.sport_id);
 const qualityIssueCount=possibleDuplicates.length+missingTeam.length+missingPosition.length+missingSquadNumber.length+teamSportMismatch.length;
 const qualityQueue=[
  ...possibleDuplicates.map(group=>({key:"duplicate:"+group.map(a=>a.id).sort().join(":"),type:"duplicate",label:"Possible duplicate",title:group[0].full_name,detail:(group[0].sports?.name||"Sport not recorded")+" · "+(group[0].teams?.name||"No primary team"),recordIds:group.map(a=>a.id),description:"Exact name, sport, team and canonical profile reference match across multiple athlete records."})),
  ...missingTeam.map(a=>({key:"team:"+a.id,type:"team",label:"Missing primary team",title:a.full_name,detail:a.sports?.name||"Sport not recorded",recordIds:[a.id],description:"No primary team is assigned to this athlete record."})),
  ...missingPosition.map(a=>({key:"position:"+a.id,type:"position",label:"Missing position / event",title:a.full_name,detail:(a.sports?.name||"Sport not recorded")+" · "+(a.teams?.name||"No primary team"),recordIds:[a.id],description:"The playing position or event field is empty."})),
  ...missingSquadNumber.map(a=>({key:"number:"+a.id,type:"number",label:"Missing squad number",title:a.full_name,detail:(a.sports?.name||"Sport not recorded")+" · "+(a.teams?.name||"No primary team"),recordIds:[a.id],description:"The squad number field is empty."})),
  ...teamSportMismatch.map(a=>({key:"mismatch:"+a.id,type:"mismatch",label:"Team / sport mismatch",title:a.full_name,detail:"Recorded sport: "+(a.sports?.name||a.sport_id)+" · Team: "+(a.teams?.name||a.team_id),recordIds:[a.id],description:"The selected team belongs to a different sport than the athlete record."}))
 ];
 const qualityReviewByKey=new Map();
 qualityReviews.forEach(row=>{const current=qualityReviewByKey.get(row.issue_key);if(!current||new Date(row.updated_at)>new Date(current.updated_at))qualityReviewByKey.set(row.issue_key,row)});
 const filteredQualityQueue=qualityQueue.filter(item=>{const saved=qualityReviewByKey.get(item.key);const status=saved?.status||"open";return (qualityIssueFilter==="all"||item.type===qualityIssueFilter)&&(qualityStatusFilter==="all"||status===qualityStatusFilter)&&(!qualitySearch.trim()||(item.title+" "+item.detail+" "+item.recordIds.join(" ")).toLowerCase().includes(qualitySearch.trim().toLowerCase()))});
 const qualityStatusCounts={open:0,reviewed:0,resolved:0,dismissed:0};
 qualityQueue.forEach(item=>{const status=qualityReviewByKey.get(item.key)?.status||"open";qualityStatusCounts[status]=(qualityStatusCounts[status]||0)+1;});
 const qualityTypeLabels={duplicate:"Possible duplicates",team:"Missing team",position:"Missing position / event",number:"Missing squad number",mismatch:"Team / sport mismatch"};
 const qualityTypeCounts=Object.fromEntries(Object.keys(qualityTypeLabels).map(type=>[type,qualityQueue.filter(item=>item.type===type).length]));
 const qualitySportStats=new Map();
 qualityQueue.forEach(item=>{const sport=athletes.find(a=>item.recordIds.includes(a.id))?.sports?.name||"Sport not recorded";if(!qualitySportStats.has(sport))qualitySportStats.set(sport,{sport,total:0,open:0,resolved:0,dismissed:0});const row=qualitySportStats.get(sport);row.total++;const status=qualityReviewByKey.get(item.key)?.status||"open";if(status==="open")row.open++;if(status==="resolved")row.resolved++;if(status==="dismissed")row.dismissed++;});
 const qualitySportRows=[...qualitySportStats.values()].sort((a,b)=>b.total-a.total);
 const reviewDurations=qualityReviews.filter(r=>r.created_at&&r.reviewed_at).map(r=>(new Date(r.reviewed_at)-new Date(r.created_at))/3600000).filter(hours=>Number.isFinite(hours)&&hours>=0);
 const averageReviewHours=reviewDurations.length?reviewDurations.reduce((sum,h)=>sum+h,0)/reviewDurations.length:null;
 const resolvedQualityRate=qualityQueue.length?Math.round((qualityStatusCounts.resolved/qualityQueue.length)*100):0;
 if(!allowed)return <><Header title="Verification access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator, coach or super administrator role is required."/></main></>;
 return <><Header title="Athlete Verification" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · TRUST & IDENTITY</span><h1>Verification Centre.</h1><p>A single review workspace for athlete publication status, canonical player-profile links and ownership claims. Existing role and database permissions remain in force.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  <div className="admin-stats">
   <div><b>{athletes.length}</b><small>Visible athlete records</small></div>
   <div><b>{pendingAthletes.length}</b><small>Awaiting athlete approval</small></div>
   <div><b>{missingCanonical.length}</b><small>Missing player-profile link</small></div>
   <div><b>{linked.length}</b><small>Linked to canonical profile</small></div>
   {isSuper&&<div><b>{claims.length}</b><small>Pending ownership claims</small></div>}
  </div>
  <Section title="Athlete publication review">
   <p className="muted">These records are visible within your current assigned sport/team scope. Approval decisions remain in the existing Athlete Approvals workspace.</p>
   {loading?<p className="muted">Loading verification records…</p>:pendingAthletes.length?pendingAthletes.map(a=><article className="performance-record" key={a.id}>
    <div className="performance-record-head"><div><b>{a.preferred_name||a.full_name}</b><small>{a.sports?.name||"Sport not recorded"}{a.teams?.name?" · "+a.teams.name:""}</small></div><span className="status-pill">Pending approval</span></div>
    <p>{a.position||"Position / event not recorded"} · {a.player_profile_id?"Canonical profile linked":"Canonical profile link missing"}</p>
    <Link className="btn secondary" to="/admin/athletes">Open athlete management</Link>
   </article>):<Empty title="No pending athlete approvals" body="There are no pending athlete records in the scope available to your account."/>}
   {roles.some(r=>["sport_admin","super_admin"].includes(r))&&<p><Link to="/admin/approvals">Open Athlete Approvals <ChevronRight size={15}/></Link></p>}
  </Section>
  <Section title="Data Quality Analytics">
   <p className="muted">Live summary of the currently loaded athlete records and saved review decisions within your assigned sport/team access. The source queue is limited to the first 500 athlete records returned by the verification workspace; these figures are not an institution-wide audit.</p>
   <div className="admin-stats">
    <div><b>{qualityQueue.length}</b><small>Current issue flags</small></div>
    <div><b>{qualityStatusCounts.open}</b><small>Open flags</small></div>
    <div><b>{qualityStatusCounts.resolved}</b><small>Resolved flags</small></div>
    <div><b>{resolvedQualityRate}%</b><small>Resolved rate</small></div>
    <div><b>{averageReviewHours===null?"—":averageReviewHours.toFixed(1)+"h"}</b><small>Average review time</small></div>
   </div>
   <div className="form-card">
    <b>Issue distribution</b>
    {Object.entries(qualityTypeLabels).map(([type,label])=><div key={type} style={{marginTop:12}}>
     <div className="performance-record-head"><span>{label}</span><b>{qualityTypeCounts[type]}</b></div>
     <div style={{height:8,background:"var(--surface-muted, #e8edf3)",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:(qualityQueue.length?qualityTypeCounts[type]/qualityQueue.length*100:0)+"%",background:"var(--accent, #2457a6)",borderRadius:99}}/></div>
    </div>)}
   </div>
   <div className="form-card">
    <b>Review outcome</b>
    {Object.entries({Open:qualityStatusCounts.open,Reviewed:qualityStatusCounts.reviewed,Resolved:qualityStatusCounts.resolved,Dismissed:qualityStatusCounts.dismissed}).map(([label,count])=><div key={label} className="performance-record-head" style={{padding:"8px 0"}}><span>{label}</span><b>{count}</b></div>)}
    <p className="muted">“Reviewed” means examined, not necessarily corrected. The resolved rate counts only flags explicitly marked resolved.</p>
   </div>
   <div className="form-card">
    <b>Sport-by-sport overview</b>
    {qualitySportRows.length?qualitySportRows.map(row=><div key={row.sport} style={{padding:"12px 0",borderBottom:"1px solid var(--border, #e5e9ef)"}}>
     <div className="performance-record-head"><b>{row.sport}</b><span>{row.total} flags</span></div>
     <small className="muted">{row.open} open · {row.resolved} resolved · {row.dismissed} dismissed</small>
    </div>):<p className="muted">No data-quality flags in the currently loaded records.</p>}
   </div>
   <p className="muted">{reviewDurations.length?("Average review time is calculated from "+reviewDurations.length+" saved review record(s), using record creation to latest review timestamp."):"Average review time will appear after review decisions have been saved."}</p>
  </Section>
  <Section title="Athlete Data Quality Resolution Queue">
   <p className="muted">Review flags are saved in Supabase and remain available across sessions. Access follows the same assigned sport/team permissions as the athlete records. Duplicate candidates use exact, case-sensitive full names with matching sport, primary team and canonical profile reference; same-name athletes in different teams are not grouped.</p>
   <div className="admin-stats">
    <div><b>{qualityQueue.length}</b><small>Total review flags</small></div>
    <div><b>{qualityQueue.filter(x=>(qualityReviewByKey.get(x.key)?.status||"open")==="open").length}</b><small>Open</small></div>
    <div><b>{qualityQueue.filter(x=>qualityReviewByKey.get(x.key)?.status==="reviewed").length}</b><small>Reviewed</small></div>
    <div><b>{qualityQueue.filter(x=>qualityReviewByKey.get(x.key)?.status==="resolved").length}</b><small>Resolved</small></div>
    <div><b>{possibleDuplicates.length}</b><small>Possible duplicate groups</small></div>
   </div>
   <div className="form-card">
    <label>Search athlete, team or record ID<input value={qualitySearch} onChange={e=>setQualitySearch(e.target.value)} placeholder="Search the review queue"/></label>
    <label>Issue type<select value={qualityIssueFilter} onChange={e=>setQualityIssueFilter(e.target.value)}><option value="all">All issue types</option><option value="duplicate">Possible duplicates</option><option value="team">Missing primary team</option><option value="position">Missing position / event</option><option value="number">Missing squad number</option><option value="mismatch">Team / sport mismatch</option></select></label>
    <label>Review status<select value={qualityStatusFilter} onChange={e=>setQualityStatusFilter(e.target.value)}><option value="open">Open</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option><option value="all">All statuses</option></select></label>
   </div>
   {loading?<p className="muted">Loading the resolution queue…</p>:filteredQualityQueue.length?filteredQualityQueue.slice(0,100).map(item=>{
    const saved=qualityReviewByKey.get(item.key);
    const draft=qualityDrafts[item.key]||{};
    const status=draft.status||saved?.status||"open";
    const note=draft.note??saved?.review_note??"";
    const history=qualityHistory.filter(event=>event.issue_key===item.key).slice(0,3);
    return <article className="performance-record" key={item.key}>
     <div className="performance-record-head"><div><b>{item.title}</b><small>{item.label} · {item.detail}</small></div><span className="status-pill">{status.replaceAll("_"," ")}</span></div>
     <p>{item.description}</p>
     {item.recordIds.map(id=><p key={id}><small>Record ID: {id}</small></p>)}
     <label>Review decision<select value={status} onChange={e=>setQualityDrafts(current=>({...current,[item.key]:{...current[item.key],status:e.target.value}}))}><option value="open">Open / reopen</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved — corrected through Athlete Management</option><option value="dismissed">Dismissed — verified as not an issue</option></select></label>
     <label>Evidence / review note<textarea rows="3" maxLength="2000" value={note} onChange={e=>setQualityDrafts(current=>({...current,[item.key]:{...current[item.key],note:e.target.value}}))} placeholder="Record the evidence checked, correction reference or reason for dismissal…"/></label>
     <div className="review-actions">
      <Link className="btn secondary" to="/admin/athletes">Review athlete record{item.recordIds.length>1?"s":""}</Link>
      <button className="btn primary" disabled={qualitySaving===item.key} onClick={()=>saveQualityReview(item)}>{qualitySaving===item.key?"Saving…":"Save review"}</button>
     </div>
     {saved&&<p className="muted"><small>Last reviewed {saved.reviewed_at?new Date(saved.reviewed_at).toLocaleString():"at an unspecified time"} · Reviewer ID: {saved.reviewed_by||"Unavailable"}</small></p>}
     {history.length>0&&<div className="review-history"><b>Review history</b>{history.map(event=><p key={event.id}><small>{new Date(event.changed_at).toLocaleString()} · {event.previous_status?event.previous_status+" → ":""}{event.new_status} · Reviewer {event.changed_by||"unavailable"}{event.new_note?" · "+event.new_note:""}</small></p>)}</div>}
    </article>;
   }):<Empty title="No matching review flags" body={qualityQueue.length?"Try changing the search, issue type or review-status filters.":"No data-quality flags were found in the currently loaded athlete records."}/>}
   {filteredQualityQueue.length>100&&<p className="muted">Showing the first 100 matching flags. Narrow the filters to review more efficiently.</p>}
   <div className="admin-notice"><ShieldCheck size={18}/><div><b>Human review required</b><p>“Resolved” means the issue was corrected separately through the authorised Athlete Management workflow; this queue does not change athlete data. “Dismissed” means a reviewer checked the evidence and concluded the flag is not an issue. Every save records reviewer identity, timestamp and a permanent review-history event.</p></div></div>
  </Section>
  <Section title="Canonical player-profile links">
   <p className="muted">A canonical player profile is distinct from a CUT Sport account link. Exact, case-sensitive matches are suggestions only. Linking requires a sport administrator or super administrator to inspect the record and type the candidate’s full name to confirm. Claimed profiles are reserved for super-administrator review.</p>
   {loading?<p className="muted">Loading athlete links…</p>:missingCanonical.length?missingCanonical.slice(0,50).map(a=><article className="performance-record" key={a.id}>
    <div className="performance-record-head"><div><b>{a.full_name}</b><small>{a.sports?.name||"Sport not recorded"}{a.teams?.name?" · "+a.teams.name:""}</small></div><span className="status-pill">Not linked</span></div>
    <p>Search for an exact, case-sensitive full-name match in canonical player profiles. A match is only a candidate; review the evidence before linking.</p>
    <div className="review-actions">
     <button className="btn secondary" disabled={matchingId===a.id} onClick={()=>findExactProfile(a)}>{matchingId===a.id?"Searching…":"Find exact-name candidates"}</button>
     <Link className="btn secondary" to="/admin/athletes">Review athlete record</Link>
    </div>
    {matches[a.id]&&<div className="review-history">
     <b>{matches[a.id].length} exact-name candidate{matches[a.id].length===1?"":"s"}</b>
     {matches[a.id].length?matches[a.id].map(p=><div key={p.id}>
      <p><b>{p.full_name}</b>{p.display_name&&p.display_name!==p.full_name?" · Display name: "+p.display_name:""}<br/><small>{p.profile_visibility||"Visibility not recorded"} · {p.claimed_at?"Claimed profile":"Unclaimed profile"}</small></p>
      <button className="btn primary" disabled={Boolean(linkingId)||(!isSuper&&Boolean(p.claimed_by))} onClick={()=>linkExactProfile(a,p)}>{linkingId===a.id?"Linking…":p.claimed_by&&!isSuper?"Super admin review required":"Confirm identity and link"}</button>
     </div>):<p className="muted">No exact full-name candidate is visible under your current profile access permissions. Do not use a fuzzy match as a substitute.</p>}
    </div>}
   </article>):<Empty title="All visible athletes have a canonical link" body="No missing player-profile links were found in the records visible to your account."/>}
  </Section>
  {isSuper&&<Section title="Player ownership claims">
   <p className="muted">Only super administrators can review ownership claims. Open a claim’s existing player-profile review screen to approve or reject it.</p>
   {loading?<p className="muted">Loading ownership claims…</p>:claims.length?claims.map(c=><article className="performance-record" key={c.id}>
    <div className="performance-record-head"><div><b>{c.player_profiles?.full_name||"Player profile"}</b><small>Submitted {dateLabel(c.created_at)}</small></div><span className="status-pill">Pending claim</span></div>
    {c.evidence_note&&<p>Evidence supplied: {c.evidence_note}</p>}
    <Link className="btn primary" to={"/players/"+c.player_profile_id}>Review claim <ChevronRight size={15}/></Link>
   </article>):<Empty title="No pending ownership claims" body="New player-profile ownership requests will appear here."/>}
  </Section>}
  {isSuper&&<Section title="Identity link audit trail">
   <p className="muted">Permanent history of canonical profile link changes. Entries are written by the database when an athlete identity link changes and are readable only by super administrators.</p>
   {auditEvents.length?auditEvents.map(event=><article className="performance-record" key={event.id}>
    <div className="performance-record-head"><div><b>{event.athlete_full_name}</b><small>{dateLabel(event.changed_at)} · Admin ID: {event.changed_by||"Not recorded"}</small></div><span className="status-pill">Identity change</span></div>
    <p>{event.previous_profile_name||"No previous canonical profile"} → {event.new_profile_name||"Profile unlinked"}</p>
    <p><b>Reason / evidence:</b> {event.reason||"No reason supplied"}</p>
    <small>Athlete record: {event.athlete_id}</small>
   </article>):<Empty title="No identity changes recorded" body="New canonical profile links will appear here after they are verified and saved."/ >}
  </Section>}
  {linkMessage&&<p className="success-message" role="status">{linkMessage}</p>}
  <div className="admin-notice"><ShieldCheck size={18}/><div><b>Identity protection</b><p>Exact full-name matches only. No fuzzy matching, automatic merges, profile reassignment or approval changes are performed by this dashboard.</p></div></div>
 </main></>;
}

function AdminPlanningCentre({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach"].includes(r));
 const superAdmin=roles.includes("super_admin");
 const [teams,setTeams]=useState([]),[members,setMembers]=useState([]),[opportunities,setOpportunities]=useState([]),[applications,setApplications]=useState([]),[tasks,setTasks]=useState([]),[taskHistory,setTaskHistory]=useState([]),[taskAssignees,setTaskAssignees]=useState([]),[taskSeasons,setTaskSeasons]=useState([]),[taskPlayerMembers,setTaskPlayerMembers]=useState([]);
 const [taskTeam,setTaskTeam]=useState(""),[taskTitle,setTaskTitle]=useState(""),[taskDescription,setTaskDescription]=useState(""),[taskAssignee,setTaskAssignee]=useState(""),[taskDue,setTaskDue]=useState(""),[taskPriority,setTaskPriority]=useState("normal"),[taskSeason,setTaskSeason]=useState(""),[taskPlayer,setTaskPlayer]=useState(""),[taskOutcomeDrafts,setTaskOutcomeDrafts]=useState({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[scopeNote,setScopeNote]=useState("");
 async function load(){
  if(!supabase||!allowed||!user?.id)return;
  setBusy(true);setError("");setScopeNote("");
  let assignments=[];
  if(!superAdmin){
   const {data,error:assignmentError}=await supabase.from("sport_admin_assignments")
    .select("sport_id,team_id,assignment_role,starts_on,ends_on,is_active")
    .eq("admin_profile_id",user.id).eq("is_active",true);
   if(assignmentError){setError(assignmentError.message);setBusy(false);return;}
   const today=localDateKey();
   assignments=(data||[]).filter(a=>(!a.starts_on||a.starts_on<=today)&&(!a.ends_on||a.ends_on>=today));
  }
  const {data:teamRows,error:teamError}=await supabase.from("teams")
   .select("id,name,sport_id,category,season,coach_name,is_active,sports(name)")
   .eq("is_active",true).order("name");
  if(teamError){setError(teamError.message);setBusy(false);return;}
  const visibleTeams=superAdmin?(teamRows||[]):(teamRows||[]).filter(t=>assignments.some(a=>
   (a.assignment_role==="sport_admin"&&a.sport_id===t.sport_id)||(a.team_id&&a.team_id===t.id)
  ));
  setTeams(visibleTeams);
  if(!superAdmin&&!visibleTeams.length)setScopeNote("No active team assignment is visible for this account. A super administrator can review staff assignments in Team management & staff.");
  const ids=visibleTeams.map(t=>t.id),sportIds=[...new Set(visibleTeams.map(t=>t.sport_id).filter(Boolean))];
  if(!ids.length){setMembers([]);setOpportunities([]);setApplications([]);setTasks([]);setTaskHistory([]);setTaskAssignees([]);setTaskSeasons([]);setTaskPlayerMembers([]);setBusy(false);return;}
  const [memberResult,opportunityResult,taskResult,assignmentResult,seasonResult]=await Promise.all([
   supabase.from("athlete_team_memberships")
    .select("id,athlete_id,team_id,sport_id,position,squad_number,is_active,athletes(id,full_name,player_profile_id,approval_status,profile_visibility)")
    .in("team_id",ids).eq("is_active",true).order("joined_at",{ascending:false}),
   supabase.from("recruitment_opportunities")
    .select("id,title,sport_id,team_id,status,starts_at,closes_at,teams(name),sports(name)")
    .order("created_at",{ascending:false}),
   supabase.from("coach_action_tasks").select("id,sport_id,team_id,title,description,assigned_to,due_date,priority,status,created_by,created_at,updated_at,completed_at,season_id,season_member_id,outcome_review,outcome_reviewed_at,outcome_reviewed_by")
    .in("team_id",ids).order("due_date",{ascending:true,nullsFirst:false}).order("created_at",{ascending:false}),
   supabase.from("sport_admin_assignments").select("admin_profile_id,sport_id,team_id,assignment_role,starts_on,ends_on,is_active").in("team_id",ids).eq("is_active",true),
   supabase.from("team_hub_seasons").select("id,team_id,sport_id,season_label,status").in("team_id",ids).eq("status","in_progress").order("season_label")
  ]);
  if(memberResult.error||opportunityResult.error||taskResult.error||assignmentResult.error||seasonResult.error){setError(memberResult.error?.message||opportunityResult.error?.message||taskResult.error?.message||assignmentResult.error?.message||seasonResult.error?.message);setBusy(false);return;}
  const memberRows=memberResult.data||[];
  const scopedOpportunities=(opportunityResult.data||[]).filter(o=>
   (o.team_id&&ids.includes(o.team_id))||(!o.team_id&&sportIds.includes(o.sport_id))
  );
  setMembers(memberRows);setOpportunities(scopedOpportunities);setTasks(taskResult.data||[]);setTaskSeasons(seasonResult.data||[]);
  const seasonIds=(seasonResult.data||[]).map(s=>s.id);
  if(seasonIds.length){const {data:seasonMembers,error:seasonMemberError}=await supabase.from("team_hub_season_members").select("id,season_id,team_id,sport_id,player_name,squad_number,membership_status").in("season_id",seasonIds).in("membership_status",["selected","retained"]).order("player_name");if(seasonMemberError){setError(seasonMemberError.message);setTaskPlayerMembers([]);}else setTaskPlayerMembers(seasonMembers||[]);}else setTaskPlayerMembers([]);
  const taskIds=(taskResult.data||[]).map(t=>t.id);
  if(taskIds.length){
   const {data:historyRows,error:historyError}=await supabase.from("coach_action_task_history")
    .select("id,task_id,action_type,previous_values,new_values,changed_by,changed_at")
    .in("task_id",taskIds).order("changed_at",{ascending:false}).limit(150);
   if(historyError){setError(historyError.message);setTaskHistory([]);}else setTaskHistory(historyRows||[]);
  }else setTaskHistory([]);
  const today=localDateKey();
  const activeAssignments=(assignmentResult.data||[]).filter(a=>(!a.starts_on||a.starts_on<=today)&&(!a.ends_on||a.ends_on>=today)&&["coach","team_manager"].includes(a.assignment_role));
  const assigneeIds=[...new Set(activeAssignments.map(a=>a.admin_profile_id))];
  if(assigneeIds.length){
   const [staffResult,profileResult]=await Promise.all([
    supabase.from("sport_admin_profiles").select("profile_id,job_title,department,employment_status").in("profile_id",assigneeIds),
    supabase.from("profiles").select("id,full_name,email").in("id",assigneeIds)
   ]);
   if(staffResult.error||profileResult.error)setError(staffResult.error?.message||profileResult.error?.message);
   else{
    const profileMap=Object.fromEntries((profileResult.data||[]).map(p=>[p.id,p]));
    setTaskAssignees(activeAssignments.map(a=>({id:a.admin_profile_id,team_id:a.team_id,role:a.assignment_role,profile:profileMap[a.admin_profile_id]})).filter(a=>a.profile));
   }
  }else setTaskAssignees([]);
  const opportunityIds=scopedOpportunities.map(o=>o.id);
  if(opportunityIds.length){
   const {data:appRows,error:appError}=await supabase.from("trial_applications")
    .select("id,opportunity_id,status,created_at").in("opportunity_id",opportunityIds);
   if(appError)setError(appError.message);else setApplications(appRows||[]);
  }else setApplications([]);
  setBusy(false);
 }
 async function createTask(e){
  e.preventDefault();if(!supabase||!user?.id||!taskTeam||!taskTitle.trim()||!taskAssignee)return;
  const team=teams.find(t=>t.id===taskTeam),assignee=taskAssignees.find(a=>a.id===taskAssignee&&a.team_id===taskTeam);
  if(!team||!assignee){setError("Choose a staff member with an active assignment to the selected team.");return;}
  const linkedSeason=taskSeason?taskSeasons.find(s=>s.id===taskSeason&&s.team_id===taskTeam):null;
  const linkedPlayer=taskPlayer?taskPlayerMembers.find(m=>m.id===taskPlayer&&m.season_id===taskSeason&&m.team_id===taskTeam&&m.sport_id===team.sport_id):null;
  if(taskPlayer&&(!linkedSeason||!linkedPlayer)){setError("Choose a player from the selected active team season.");return;}
  setBusy(true);setError("");
  const {error:saveError}=await supabase.from("coach_action_tasks").insert({sport_id:team.sport_id,team_id:team.id,title:taskTitle.trim(),description:taskDescription.trim()||null,assigned_to:taskAssignee,due_date:taskDue||null,priority:taskPriority,created_by:user.id,season_id:linkedPlayer?taskSeason:null,season_member_id:linkedPlayer?taskPlayer:null});
  if(saveError)setError(saveError.message);else{setTaskTitle("");setTaskDescription("");setTaskAssignee("");setTaskDue("");setTaskPriority("normal");setTaskPlayer("");await load();}
  setBusy(false);
 }
 async function saveTaskOutcome(task){
  if(!supabase||busy||task.status!=="completed")return;
  const outcome=(taskOutcomeDrafts[task.id]??task.outcome_review??"").trim();
  if(!outcome){setError("Record what happened after the development action before saving the outcome review.");return;}
  setBusy(true);setError("");
  const {data,error:saveError}=await supabase.from("coach_action_tasks").update({outcome_review:outcome,outcome_reviewed_at:new Date().toISOString(),outcome_reviewed_by:user.id}).eq("id",task.id).select("id").maybeSingle();
  if(saveError)setError(saveError.message);else if(!data)setError("Outcome review was not saved. Check your active team assignment.");else{setTaskOutcomeDrafts(prev=>({...prev,[task.id]:outcome}));await load();}
  setBusy(false);
 }
 async function updateTaskStatus(task,status){
  if(!supabase||busy)return;
  setBusy(true);setError("");
  const {data,error:saveError}=await supabase.from("coach_action_tasks").update(status==="completed"?{status}:{status,outcome_review:null,outcome_reviewed_at:null,outcome_reviewed_by:null}).eq("id",task.id).select("id").maybeSingle();
  if(saveError)setError(saveError.message);else if(!data)setError("Task was not updated. Check your active team assignment.");else await load();
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed,user?.id,superAdmin]);
 if(!allowed)return <><Header title="Planning access required" back/><main className="page"><Empty title="Restricted area" body="A coach, assigned sport administrator or super administrator role is required."/></main></>;
 const activeMembers=members.filter(m=>m.is_active);
 const completeMembers=activeMembers.filter(m=>m.position?.trim()&&m.squad_number!==null&&m.squad_number!==undefined&&m.athletes?.player_profile_id);
 const missingPosition=activeMembers.filter(m=>!m.position?.trim()).length;
 const missingNumber=activeMembers.filter(m=>m.squad_number===null||m.squad_number===undefined).length;
 const missingProfile=activeMembers.filter(m=>!m.athletes?.player_profile_id).length;
 const openOpportunities=opportunities.filter(o=>o.status==="open").length;
 const pendingApplications=applications.filter(a=>a.status==="submitted").length;
 const teamReadiness=teams.map(t=>{
  const roster=activeMembers.filter(m=>m.team_id===t.id);
  const complete=roster.filter(m=>m.position?.trim()&&m.squad_number!==null&&m.squad_number!==undefined&&m.athletes?.player_profile_id).length;
  const pipeline=opportunities.filter(o=>o.team_id===t.id||(o.team_id===null&&o.sport_id===t.sport_id));
  const applicants=applications.filter(a=>pipeline.some(o=>o.id===a.opportunity_id));
  return {...t,rosterCount:roster.length,complete,missing:roster.length-complete,opportunityCount:pipeline.length,applicantCount:applicants.length,pending:applicants.filter(a=>a.status==="submitted").length};
 });
 const pct=activeMembers.length?Math.round(completeMembers.length/activeMembers.length*100):0;
 const localToday=new Date();
 const todayKey=[localToday.getFullYear(),String(localToday.getMonth()+1).padStart(2,"0"),String(localToday.getDate()).padStart(2,"0")].join("-");
 const soonDate=new Date(localToday.getFullYear(),localToday.getMonth(),localToday.getDate()+2);
 const dueSoonKey=[soonDate.getFullYear(),String(soonDate.getMonth()+1).padStart(2,"0"),String(soonDate.getDate()).padStart(2,"0")].join("-");
 return <><Header title="Sport administration planning" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · TEAM OPERATIONS</span><h1>Planning centre.</h1><p>One view of team readiness, roster data quality and recruitment activity across the teams visible within your assigned sport or team scope.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{scopeNote&&<div className="admin-notice"><ShieldCheck/><div><b>Assignment scope</b><p>{scopeNote}</p></div></div>}
  <div className="admin-stats">
   <div><b>{teams.length}</b><small>Active teams in scope</small></div>
   <div><b>{activeMembers.length}</b><small>Active roster memberships</small></div>
   <div><b>{pct}%</b><small>Core roster data complete</small></div>
   <div><b>{openOpportunities}</b><small>Open recruitment opportunities</small></div>
   <div><b>{pendingApplications}</b><small>Submitted applications</small></div>
  </div>
  <Section title="Team readiness overview">{teamReadiness.length?<div className="metric-trend">{teamReadiness.map(t=><article className="performance-record" key={t.id}>
   <div className="performance-record-head"><div><b>{t.name}</b><small>{t.sports?.name||"Sport"} · {t.category||"Category not recorded"} · {t.season||"Season not recorded"}</small></div><span className="status-pill">{t.rosterCount} active</span></div>
   <div className="performance-metric-chips"><span><b>{t.complete}</b> complete core records</span><span><b>{t.missing}</b> need data checks</span><span><b>{t.opportunityCount}</b> recruitment opportunities</span><span><b>{t.pending}</b> applications pending</span></div>
   <div className="metric-bar"><i style={{width:(t.rosterCount?Math.round(t.complete/t.rosterCount*100):0)+"%"}}/></div>
   <small className="muted">Coach recorded on team: {t.coach_name||"Not recorded"} · {t.applicantCount} total applications</small>
  </article>)}</div>:<Empty title={busy?"Loading team readiness":"No assigned teams available"} body="Active teams and their roster records will appear here when they are visible under your current access scope."/>}</Section>
  <Section title="Squad data completeness">{activeMembers.length?<><p className="muted">A roster record is counted as core-complete only when its position, squad number and canonical player-profile link are present. This is a data-quality check, not a judgement of athlete readiness or selection.</p><div className="performance-metric-chips"><span><b>{completeMembers.length}</b> complete</span><span><b>{missingPosition}</b> missing position</span><span><b>{missingNumber}</b> missing squad number</span><span><b>{missingProfile}</b> missing canonical profile</span></div><p className="muted">Use <Link to="/admin/rosters">Team rosters</Link> to correct approved membership details and <Link to="/admin/verification">Athlete Verification Centre</Link> to review canonical profile links.</p></>:<Empty title="No active roster memberships" body="No roster completeness percentage is calculated until active team membership records are available in this scope."/>}</Section>
  <Section title="Recruitment workflow">{opportunities.length?<div className="metric-trend">{opportunities.map(o=>{
   const apps=applications.filter(a=>a.opportunity_id===o.id);
   const pending=apps.filter(a=>a.status==="submitted").length;
   return <article className="performance-record" key={o.id}><div className="performance-record-head"><div><b>{o.title}</b><small>{o.sports?.name||"Sport"} · {o.teams?.name||"Sport-wide opportunity"}</small></div><span className="status-pill">{o.status}</span></div><div className="performance-metric-chips"><span><b>{apps.length}</b> applications</span><span><b>{pending}</b> awaiting review</span><span><b>{apps.filter(a=>a.status==="shortlisted").length}</b> shortlisted</span><span><b>{apps.filter(a=>a.status==="selected").length}</b> selected</span></div><small className="muted">{o.closes_at?"Closes "+dateLabel(o.closes_at):"No closing date recorded"}</small></article>;
  })}</div>:<Empty title="No recruitment opportunities in scope" body="Recruitment activity will appear here when a real opportunity is created for an assigned team or sport."/>}
   <p className="muted">Manage opportunities, applicant reviews and evaluation criteria in <Link to="/admin/recruitment">Trials & recruitment</Link>.</p>
  </Section>
  <Section title="Coach action lists">
   <form className="form-card" onSubmit={createTask}>
    <h3>Assign a team action</h3>
    <label>Team<select value={taskTeam} onChange={e=>{setTaskTeam(e.target.value);setTaskAssignee("");setTaskSeason("");setTaskPlayer("");}} required><option value="">Choose a team</option>{teams.map(t=><option key={t.id} value={t.id}>{t.name} · {t.sports?.name||"Sport"}</option>)}</select></label>
    <label>Link to active season (optional)<select value={taskSeason} onChange={e=>{setTaskSeason(e.target.value);setTaskPlayer("");}}><option value="">General team action</option>{taskSeasons.filter(s=>s.team_id===taskTeam).map(s=><option key={s.id} value={s.id}>{s.season_label||"Active season"}</option>)}</select></label>
    {taskSeason&&<label>Player (optional)<select value={taskPlayer} onChange={e=>setTaskPlayer(e.target.value)}><option value="">Team-level action</option>{taskPlayerMembers.filter(m=>m.season_id===taskSeason&&m.team_id===taskTeam).map(m=><option key={m.id} value={m.id}>{m.player_name||"Squad member"}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}</option>)}</select></label>}
    <label>Task title<input value={taskTitle} onChange={e=>setTaskTitle(e.target.value)} minLength="3" maxLength="160" required placeholder="e.g. Complete left-side passing drill"/></label>
    <label>Details<textarea value={taskDescription} onChange={e=>setTaskDescription(e.target.value)} maxLength="3000" rows="3" placeholder="Add the action required and any useful context"/></label>
    <label>Assign to<select value={taskAssignee} onChange={e=>setTaskAssignee(e.target.value)} required><option value="">Choose assigned coach / team manager</option>{taskAssignees.filter(a=>a.team_id===taskTeam).map(a=><option key={a.id} value={a.id}>{a.profile?.full_name||a.profile?.email||"Staff member"} · {a.role==="coach"?"Coach":"Team manager"}</option>)}</select></label>
    <div className="form-grid"><label>Due date<input type="date" value={taskDue} onChange={e=>setTaskDue(e.target.value)}/></label><label>Priority<select value={taskPriority} onChange={e=>setTaskPriority(e.target.value)}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label></div>
    <button className="button-primary" type="submit" disabled={busy||!taskTeam||!taskTitle.trim()||!taskAssignee}>Assign action</button>
    <p className="muted">Player-linked actions are private to authorised team staff. Choose an active season and squad member to connect a drill or development task to that player's coaching history. Completion requires a separate outcome review before progress is treated as assessed.</p>}{!superAdmin&&<p className="muted">Team coaches and managers can assign actions to themselves. Super administrators can assign actions to any active coach or team manager in the selected team. Assignment and status changes generate notifications in the personal inbox.</p>}
    {!superAdmin&&!taskAssignees.some(a=>a.team_id===taskTeam)&&taskTeam&&<p className="muted">Your account has no active coach or team-manager assignment to this team. A super administrator can assign actions here.</p>}
   </form>
   {tasks.length?<div className="metric-trend">{tasks.map(task=>{const assignee=taskAssignees.find(a=>a.id===task.assigned_to);const overdue=task.due_date&&task.due_date<todayKey&&!["completed","cancelled"].includes(task.status);const dueSoon=task.due_date&&task.due_date>=todayKey&&task.due_date<=dueSoonKey&&!["completed","cancelled"].includes(task.status);const history=taskHistory.filter(event=>event.task_id===task.id).slice(0,3);return <article className="performance-record" key={task.id}>
    <div className="performance-record-head"><div><b>{task.title}</b><small>{teams.find(t=>t.id===task.team_id)?.name||"Team"} · Assigned to {task.assigned_to===user?.id?"you":(assignee?.profile?.full_name||"assigned staff")}</small></div><span className="status-pill">{task.status.replace("_"," ")}</span></div>
    {task.description&&<p>{task.description}</p>}
    {task.season_member_id&&<p className="muted"><b>Player development action:</b> {taskPlayerMembers.find(m=>m.id===task.season_member_id)?.player_name||"Season player"} · {taskSeasons.find(s=>s.id===task.season_id)?.season_label||"Season"}</p>}
    <div className="performance-metric-chips"><span><b>{task.priority}</b> priority</span><span><b>{task.due_date||"No due date"}</b> due</span><span><b>{task.created_at?dateLabel(task.created_at):"—"}</b> created</span></div>
    {overdue&&<p className="form-error" role="status"><b>Overdue</b> · This action passed its due date.</p>}
    {dueSoon&&<p className="muted" role="status"><b>Due soon</b> · Due within the next 48 hours.</p>}
    <label>Update status<select value={task.status} disabled={busy} onChange={e=>updateTaskStatus(task,e.target.value)}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
    {task.season_member_id&&task.status==="completed"&&<div className="form-card"><h4>Review the development outcome</h4><p className="muted">Record what changed after this action. Use observed evidence; do not assume the action was successful.</p><textarea rows="3" maxLength="3000" value={taskOutcomeDrafts[task.id]??task.outcome_review??""} onChange={e=>setTaskOutcomeDrafts(prev=>({...prev,[task.id]:e.target.value}))} placeholder="What did the coach observe? What should happen next?"/><button type="button" className="button-primary" disabled={busy||!(taskOutcomeDrafts[task.id]??task.outcome_review??"").trim()} onClick={()=>saveTaskOutcome(task)}>Save outcome review</button>{task.outcome_reviewed_at&&<small>Last reviewed {dateLabel(task.outcome_reviewed_at)}</small>}{task.outcome_review&&<p><b>Recorded outcome:</b><br/>{task.outcome_review}</p>}</div>}
    {history.length>0&&<div className="task-history"><b>Recent activity</b>{history.map(event=>{const before=event.previous_values||{};const after=event.new_values||{};const description=event.action_type==="created"?"Task created":event.action_type==="assigned"?"Assignment changed":event.action_type==="status_changed"?"Status changed: "+String(before.status||"—").replace("_"," ")+" → "+String(after.status||"—").replace("_"," "):event.action_type==="updated"&&before.outcome_review!==after.outcome_review?"Development outcome reviewed":"Task details updated";return <small key={event.id}>{description} · {event.changed_by===user?.id?"You":"Staff member"} · {dateLabel(event.changed_at)}</small>})}</div>}
   </article>})}</div>:<Empty title="No coach actions assigned yet" body="Create the first action above. Only staff with an active coach or team-manager assignment to the selected team can be assigned."/>}
  </Section>
  <div className="admin-notice"><ShieldCheck/><div><b>Data and access safeguards</b><p>All records are read from existing Supabase tables under their current Row Level Security policies. This page creates no data, changes no squad memberships and does not treat an incomplete roster as proof of a recruitment vacancy.</p></div></div>
 </main></>;
}


function AdminMediaLibrary({roles=[],user}) {
 const [teams,setTeams]=useState([]),[seasons,setSeasons]=useState([]),[assets,setAssets]=useState([]);
 const [teamId,setTeamId]=useState(""),[seasonId,setSeasonId]=useState("");
 const [description,setDescription]=useState(""),[search,setSearch]=useState(""),[typeFilter,setTypeFilter]=useState("all"),[statusFilter,setStatusFilter]=useState("all"),[reviewNotes,setReviewNotes]=useState({});
 const [loading,setLoading]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const superAdmin=roles.includes("super_admin"),sportAdmin=roles.includes("sport_admin");
 const allowed=roles.some(r=>["coach","sport_admin","super_admin"].includes(r));
 const team=teams.find(t=>t.id===teamId),season=seasons.find(x=>x.id===seasonId);
 async function loadTeams(){
  if(!supabase||!user?.id||!allowed)return;
  const [t,a]=await Promise.all([
   supabase.from("teams").select("id,name,sport_id,category,sports(name)").eq("is_active",true).order("name"),
   supabase.from("sport_admin_assignments").select("team_id,sport_id,assignment_role,is_active,starts_on,ends_on").eq("admin_profile_id",user.id).eq("is_active",true)
  ]);
  if(t.error||a.error){setError(t.error?.message||a.error?.message);return;}
  const today=localDateKey(),assignments=a.data||[];
  const visible=superAdmin?(t.data||[]):(t.data||[]).filter(x=>assignments.some(v=>(sportAdmin&&v.sport_id===x.sport_id&&(!v.team_id||v.team_id===x.id)||v.team_id===x.id&&["coach","team_manager"].includes(v.assignment_role))&&(!v.starts_on||v.starts_on<=today)&&(!v.ends_on||v.ends_on>=today)));
  setTeams(visible);
  if(!teamId&&visible.length)setTeamId(visible[0].id);
 }
 async function loadSeasons(id=teamId){
  if(!supabase||!id){setSeasons([]);setSeasonId("");return;}
  const selected=teams.find(x=>x.id===id);if(!selected){setSeasons([]);return;}
  const {data,error:e}=await supabase.from("team_hub_seasons").select("id,team_id,sport_id,season_label,status,starts_on,ends_on,created_at,team_name_snapshot").eq("team_id",selected.id).eq("sport_id",selected.sport_id).order("created_at",{ascending:false});
  if(e){setError(e.message);setSeasons([]);return;}
  const rows=data||[];setSeasons(rows);
  if(!rows.some(x=>x.id===seasonId))setSeasonId((rows.find(x=>x.status==="in_progress")||rows[0])?.id||"");
 }
 async function loadAssets(id=seasonId){
  if(!supabase||!id){setAssets([]);return;}
  setLoading(true);setError("");
  const {data,error:e}=await supabase.from("team_hub_media_assets").select("id,season_id,storage_path,title,description,asset_type,original_filename,mime_type,size_bytes,uploaded_by,created_at,approval_status,reviewed_by,reviewed_at,review_notes").eq("season_id",id).order("created_at",{ascending:false});
  if(e){setError("Could not load the media library: "+e.message);setAssets([]);setLoading(false);return;}
  const signed=await Promise.all((data||[]).map(async item=>{
   const {data:link,error:linkError}=await supabase.storage.from("cut-sport-media").createSignedUrl(item.storage_path,600);
   return {...item,signedUrl:linkError?null:link?.signedUrl||null};
  }));
  setAssets(signed);setLoading(false);
 }
 useEffect(()=>{loadTeams()},[user?.id,roles.join("|")]);
 useEffect(()=>{if(teamId){setSeasonId("");loadSeasons(teamId)}else{setSeasons([]);setSeasonId("");setAssets([])}},[teamId,teams.length]);
 useEffect(()=>{if(seasonId)loadAssets(seasonId);else setAssets([])},[seasonId]);
 async function uploadFiles(event){
  const files=Array.from(event.target.files||[]);event.target.value="";
  if(!files.length||!season||season.status!=="in_progress"||!user?.id||uploading)return;
  const allowedTypes=["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/quicktime","video/webm","application/pdf"];
  const invalid=files.find(f=>!allowedTypes.includes(f.type)||f.size>52428800||f.size===0);
  if(invalid){setError("Unsupported file or file over 50 MB: "+invalid.name);return;}
  setUploading(true);setError("");setNotice("");
  let saved=0;
  for(const file of files){
   const safeName=file.name.replace(/[^\w.\-]+/g,"_").slice(-180)||"asset";
   const path=season.id+"/"+user.id+"/"+crypto.randomUUID()+"-"+safeName;
   const {error:uploadError}=await supabase.storage.from("cut-sport-media").upload(path,file,{cacheControl:"3600",contentType:file.type,upsert:false});
   if(uploadError){setError("Upload failed for "+file.name+": "+uploadError.message);continue;}
   const assetType=file.type.startsWith("image/")?"image":file.type.startsWith("video/")?"video":"document";
   const title=file.name.replace(/\.[^.]+$/,"").slice(0,180)||file.name.slice(0,180);
   const {error:rowError}=await supabase.from("team_hub_media_assets").insert({season_id:season.id,storage_path:path,title,description:description.trim(),asset_type:assetType,original_filename:file.name.slice(0,255),mime_type:file.type,size_bytes:file.size,uploaded_by:user.id});
   if(rowError){await supabase.storage.from("cut-sport-media").remove([path]);setError("File uploaded but its library record could not be saved: "+rowError.message);continue;}
   saved++;
  }
  if(saved)setNotice(saved+" media asset(s) saved to the private team library.");
  setUploading(false);await loadAssets(season.id);
 }
 async function deleteAsset(item){
  if(!season||season.status!=="in_progress"||uploading)return;
  if(!window.confirm("Remove "+item.original_filename+" from this team media library?"))return;
  setUploading(true);setError("");setNotice("");
  const {error:storageError}=await supabase.storage.from("cut-sport-media").remove([item.storage_path]);
  if(storageError){setError("Could not remove the stored file: "+storageError.message);setUploading(false);return;}
  const {error:rowError}=await supabase.from("team_hub_media_assets").delete().eq("id",item.id).eq("season_id",season.id);
  if(rowError)setError("The file was removed but its metadata could not be deleted: "+rowError.message);
  else{setAssets(current=>current.filter(x=>x.id!==item.id));setNotice("Media asset removed.");}
  setUploading(false);
 }
 async function reviewAsset(item,status){
  if(!canReview||!season||season.status!=="in_progress"||uploading)return;
  setUploading(true);setError("");setNotice("");
  const {error:e}=await supabase.from("team_hub_media_assets").update({approval_status:status,review_notes:(reviewNotes[item.id]??item.review_notes??"").trim()}).eq("id",item.id).eq("season_id",season.id);
  if(e)setError("Could not save the media review: "+e.message);
  else{setNotice("Media review saved: "+status+".");setReviewNotes(current=>({...current,[item.id]:(reviewNotes[item.id]??item.review_notes??"").trim()}));}
  setUploading(false);await loadAssets(season.id);
 }
 const filtered=assets.filter(x=>(typeFilter==="all"||x.asset_type===typeFilter)&&(statusFilter==="all"||x.approval_status===statusFilter)&&[x.title,x.original_filename,x.description].join(" ").toLowerCase().includes(search.toLowerCase()));
 const formatSize=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB";
 if(!allowed)return <><Header title="Media library" back/><main className="page"><Empty title="Staff access required" body="Only authorised CUT Sport coaches, team managers and administrators can access team media."/></main></>;
 return <><Header title="Media asset library" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · THE BLUES</span><h1>Media asset<br/><em>library.</em></h1><p>One secure workspace for team photography, match footage, graphics and campaign files. Assets are private to authorised staff for the selected team season.</p></div>
  {error&&<p className="form-error">{error}</p>}{notice&&<div className="admin-notice"><ShieldCheck/><div><b>Library update</b><p>{notice}</p></div></div>}
  <Section title="Choose team and season">
   <div className="form-card"><div className="form-grid">
    <label>Team<select value={teamId} onChange={e=>setTeamId(e.target.value)}><option value="">Select a team</option>{teams.map(x=><option key={x.id} value={x.id}>{x.name} · {x.sports?.name||"Sport"}</option>)}</select></label>
    <label>Season<select value={seasonId} onChange={e=>setSeasonId(e.target.value)} disabled={!seasons.length}><option value="">Select a season</option>{seasons.map(x=><option key={x.id} value={x.id}>{x.season_label} · {x.status==="in_progress"?"Active":x.status==="completed"?"Completed":"Draft"}</option>)}</select></label>
   </div>{team&&!seasons.length&&<p className="muted">No team seasons have been created for this team yet. Create a season in Team Seasons first.</p>}</div>
  </Section>
  {season&&<><Section title="Add media">
   {season.status==="in_progress"?<div className="form-card">
    <p className="muted">Upload photographs, graphics, match videos or PDF campaign documents. Files are stored in a private bucket; previews use short-lived signed links.</p>
    <label>Asset notes (optional)<textarea rows={2} maxLength={1200} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Add context, campaign name, event or usage notes."/></label>
    <label>Choose files<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm,application/pdf" onChange={uploadFiles} disabled={uploading}/></label>
    <small className="muted">Maximum 50 MB per file. Accepted: JPG, PNG, WebP, GIF, MP4, MOV, WebM and PDF.</small>
    {uploading&&<p className="muted">Uploading or removing media… please keep this page open.</p>}
   </div>:<div className="admin-notice"><ShieldCheck/><div><b>Archived season</b><p>This season's media can be viewed and downloaded, but uploads and removals are disabled.</p></div></div>}
  </Section>
  <Section title="Saved media">
   <div className="form-grid"><label>Search library<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search title, filename or notes…"/></label><label>Asset type<select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">All media</option><option value="image">Photographs & graphics</option><option value="video">Videos</option><option value="document">PDF documents</option></select></label><label>Approval status<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="pending">Pending review</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label></div>
   <div className="performance-record-head"><div><b>{team?.name} · {season.season_label}</b><small>{filtered.length} of {assets.length} asset(s) · private team library</small></div><button className="btn secondary" type="button" onClick={()=>loadAssets(season.id)} disabled={loading}>{loading?"Refreshing…":"Refresh"}</button></div>
   {loading?<p className="muted">Loading saved media…</p>:filtered.length?<div className="admin-module-grid">{filtered.map(item=><article className="admin-module" key={item.id} style={{display:"block"}}>
    {item.asset_type==="image"&&item.signedUrl&&<img src={item.signedUrl} alt={item.title} loading="lazy" style={{width:"100%",maxHeight:230,objectFit:"cover",borderRadius:10,marginBottom:10}}/>}
    {item.asset_type==="video"&&item.signedUrl&&<video src={item.signedUrl} controls preload="metadata" style={{width:"100%",maxHeight:230,borderRadius:10,marginBottom:10}}/>}
    <div className="admin-module-copy"><b>{item.title}</b><p>{item.original_filename}</p><small>{item.asset_type.toUpperCase()} · {formatSize(item.size_bytes)} · {dateTimeLabel(item.created_at)}</small><p><b>Review status:</b> <span className="eyebrow">{(item.approval_status||"pending").toUpperCase()}</span></p>{item.description&&<p>{item.description}</p>}{item.reviewed_at&&<small>Reviewed {dateTimeLabel(item.reviewed_at)}</small>}{item.review_notes&&<p><b>Reviewer notes:</b> {item.review_notes}</p>}</div>
    {item.signedUrl&&<a className="btn secondary" href={item.signedUrl} target="_blank" rel="noreferrer">Open / download</a>}
    {season.status==="in_progress"&&<button className="btn secondary" type="button" onClick={()=>deleteAsset(item)} disabled={uploading}>Remove asset</button>}
    {!item.signedUrl&&<small className="muted">Preview unavailable. Refresh the library to request a new secure link.</small>}
    {canReview&&season.status==="in_progress"&&<div className="form-card" style={{marginTop:12}}><label>Review notes<textarea rows={2} maxLength={1200} value={reviewNotes[item.id]??item.review_notes??""} onChange={e=>setReviewNotes(current=>({...current,[item.id]:e.target.value}))} placeholder="Feedback for the media submitter…"/></label><div className="form-grid"><button className="btn primary" type="button" onClick={()=>reviewAsset(item,"approved")} disabled={uploading}>Approve for CUT Sport use</button><button className="btn secondary" type="button" onClick={()=>reviewAsset(item,"rejected")} disabled={uploading}>Reject asset</button></div></div>}
   </article>)}</div>:<Empty title="No media in this season yet" body="Upload the first team photo, match video, graphic or campaign document to start building the library."/>}
  </Section></>}
  <div className="admin-notice"><ShieldCheck/><div><b>Privacy and access</b><p>The storage bucket is private. Access is restricted by database policies to staff assigned to the exact team season. Public visitors and other teams cannot browse these files. Signed preview links expire after 10 minutes.</p></div></div>
 </main></>;
}

function AdminOverview({sports,teams,competitions,fixtures,articles,events,sponsors,products,athletes,roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [live,setLive]=useState({seasons:null,opportunities:null,applications:null});
 const [busy,setBusy]=useState(true),[error,setError]=useState("");
 const refresh=async()=>{
  if(!allowed||!supabase){setBusy(false);return}
  setBusy(true);setError("");
  const [seasonRes,opportunityRes,applicationRes]=await Promise.all([
   supabase.from("team_hub_seasons").select("id",{count:"exact",head:true}).eq("status","in_progress"),
   supabase.from("recruitment_opportunities").select("id",{count:"exact",head:true}).eq("status","open"),
   supabase.from("trial_applications").select("id",{count:"exact",head:true})
  ]);
  const failures=[seasonRes,opportunityRes,applicationRes].filter(x=>x.error);
  setLive({seasons:seasonRes.error?null:(seasonRes.count||0),opportunities:opportunityRes.error?null:(opportunityRes.count||0),applications:applicationRes.error?null:(applicationRes.count||0)});
  if(failures.length)setError("Some operational totals could not be read under the current database access policies. Unavailable figures are shown as —.");
  setBusy(false);
 };
 useEffect(()=>{refresh()},[allowed]);
 if(!allowed)return <><Header title="Management overview" back/><main className="page"><Empty title="Admin access required" body="This institution-wide overview is restricted to CUT Sport administrators."/></main></>;
 const metrics=[
  ["Sport codes",sports.length,"/admin/sports"],
  ["Teams",teams.length,"/admin/teams"],
  ["Approved/public athletes",athletes.length,"/admin/athletes"],
  ["Competitions",competitions.length,"/admin/operations"],
  ["Fixtures",fixtures.length,"/admin/calendar"],
  ["Published stories",articles.length,"/admin/editorial"],
  ["Events",events.length,"/admin/editorial"],
  ["Active sponsors",sponsors.length,"/admin/sponsors"],
  ["Active products",products.length,"/admin/products"],
  ["In-progress Team Hub seasons",live.seasons,"/admin/team-seasons"],
  ["Open recruitment opportunities",live.opportunities,"/admin/recruitment"],
  ["Trial applications recorded",live.applications,"/admin/recruitment"]
 ];
 const upcoming=[...fixtures].filter(x=>x.starts_at&&new Date(x.starts_at)>=new Date()&&["scheduled","live"].includes(x.status)).sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)).slice(0,5);
 return <><Header title="Management overview" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · OPERATIONS</span><h1>Management overview</h1><p>A live snapshot of the sporting programme, publishing activity and team operations visible to your administrator account.</p></div>
  <div className="admin-stats">{metrics.map(([label,value,to])=><Link key={label} to={to} className="admin-stat-link"><b>{value===null||value===undefined?"—":value}</b><small>{label}</small></Link>)}</div>
  <div className="admin-notice"><ShieldCheck size={18}/><div><b>{busy?"Refreshing operational totals…":"Live database snapshot"}</b><p>Figures follow the current Supabase access policies and existing records. Public catalogue totals come from the app's loaded data; operational totals are queried directly. No records are created or changed here.</p>{error&&<p>{error}</p>}<button className="btn secondary" onClick={refresh} disabled={busy}>Refresh overview</button></div></div>
  <Section title="Student usefulness priorities"><p className="muted">These are the next data tasks that will make CUT Sport more useful to students and athletes. Only verified, published information should be added.</p><div className="launch-priority-grid">{[
   ...(!upcoming.length?[{title:"Publish upcoming fixtures",detail:"Give students confirmed match dates, venues and opponents.",to:"/admin/operations"}]:[]),
   ...(live.seasons===0?[{title:"Activate team seasons",detail:"Open the correct team hubs for squads, notices and attendance.",to:"/admin/team-seasons"}]:[]),
   ...(!athletes.length?[{title:"Verify athlete profiles",detail:"Publish approved athlete profiles and connect canonical player records.",to:"/admin/verification"}]:[]),
   ...(!articles.length?[{title:"Publish team stories",detail:"Keep students informed with results, achievements and sport updates.",to:"/admin/editorial"}]:[]),
   ...(!events.length?[{title:"Publish upcoming events",detail:"Add confirmed campus sport events and ticket information.",to:"/admin/editorial"}]:[]),
   ...(live.opportunities===0?[{title:"Open recruitment opportunities",detail:"Show verified trial dates and application information.",to:"/admin/recruitment"}]:[]),
   ...(!sponsors.length?[{title:"Publish official partners",detail:"Show the organisations supporting CUT Sport.",to:"/admin/sponsors"}]:[]),
   ...(!products.length?[{title:"Stock the Heritage Collection",detail:"Publish real products and current prices in the shop.",to:"/admin/products"}]:[])
  ].slice(0,6).map((x,i)=><Link className="launch-priority" to={x.to} key={x.title}><span>{String(i+1).padStart(2,"0")}</span><div><b>{x.title}</b><small>{x.detail}</small></div><ChevronRight size={18}/></Link>)}</div>{!upcoming.length&&!athletes.length&&!articles.length&&!events.length&&!sponsors.length&&!products.length&&live.seasons===0&&live.opportunities===0&&<p className="muted">The app structure is in place; verified institutional content is the remaining launch dependency.</p>}</Section>
  <Section title="Upcoming fixtures">{upcoming.length?upcoming.map(f=><Fixture key={f.id} f={f}/>):<Empty title="No upcoming fixtures found" body="No scheduled or live fixtures are currently visible in the loaded calendar data."/>}</Section>
  <Section title="Management workspaces"><div className="admin-module-grid">{[{title:"Teams & staff",to:"/admin/teams",icon:Users},{title:"Athlete verification",to:"/admin/verification",icon:ShieldCheck},{title:"Fixtures & competitions",to:"/admin/operations",icon:CalendarClock},{title:"Trials & recruitment",to:"/admin/recruitment",icon:ClipboardList},{title:"Reports & downloads",to:"/admin/reports",icon:FileText},{title:"Events & publishing",to:"/admin/editorial",icon:Newspaper}].map(x=><article className="admin-module" key={x.title}><div className="admin-module-icon"><x.icon size={20}/></div><div className="admin-module-copy"><b>{x.title}</b><p>Open the existing CUT Sport workspace.</p></div><Link to={x.to} aria-label={"Open "+x.title}><ChevronRight/></Link></article>)}</div></Section>
 </main></>;
}


function AdminContentPerformance({roles=[]}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [seasons,setSeasons]=useState([]),[entries,setEntries]=useState([]);
 const [seasonFilter,setSeasonFilter]=useState("all"),[period,setPeriod]=useState("90");
 const [busy,setBusy]=useState(true),[error,setError]=useState(""),[refreshedAt,setRefreshedAt]=useState(null);
 const refresh=async()=>{
  if(!allowed||!supabase){setBusy(false);return}
  setBusy(true);setError("");
  const seasonRes=await supabase.from("team_hub_seasons").select("id,season_label,status,team_id,team_name_snapshot").order("created_at",{ascending:false});
  if(seasonRes.error){setError("Team-season records could not be read under your current access permissions.");setBusy(false);return}
  const visibleSeasons=seasonRes.data||[];
  setSeasons(visibleSeasons);
  if(!visibleSeasons.length){setEntries([]);setRefreshedAt(new Date());setBusy(false);return}
  const contentRes=await supabase.from("team_hub_social_content").select("id,season_id,platform,content_format,scheduled_at,content_idea,status,created_at").in("season_id",visibleSeasons.map(x=>x.id)).order("scheduled_at",{ascending:false});
  if(contentRes.error){setError("Content calendar records could not be read under your current access permissions.");setBusy(false);return}
  setEntries(contentRes.data||[]);
  setRefreshedAt(new Date());
  setBusy(false);
 };
 useEffect(()=>{refresh()},[allowed]);
 const seasonMap=Object.fromEntries(seasons.map(x=>[x.id,x]));
 const now=Date.now(),cutoff=period==="all"?0:now-(Number(period)*86400000);
 const scoped=entries.filter(x=>(seasonFilter==="all"||x.season_id===seasonFilter)&&new Date(x.scheduled_at).getTime()>=cutoff);
 const active=scoped.filter(x=>x.status!=="cancelled");
 const count=status=>scoped.filter(x=>x.status===status).length;
 const published=count("published"),planned=count("planned"),ready=count("ready"),cancelled=count("cancelled");
 const overdue=scoped.filter(x=>!["published","cancelled"].includes(x.status)&&new Date(x.scheduled_at).getTime()<now).length;
 const nextWeek=scoped.filter(x=>!["published","cancelled"].includes(x.status)&&new Date(x.scheduled_at).getTime()>=now&&new Date(x.scheduled_at).getTime()<=now+7*86400000).length;
 const completion=active.length?Math.round(published/active.length*100):0;
 const groupCount=(key)=>Object.entries(scoped.reduce((acc,x)=>{const label=key==="team"?(seasonMap[x.season_id]?.team_name_snapshot||"Team"):x[key]||"Not specified";acc[label]=(acc[label]||0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]);
 const teams=groupCount("team"),platforms=groupCount("platform"),formats=groupCount("content_format");
 const recent=[...scoped].sort((a,b)=>new Date(b.scheduled_at)-new Date(a.scheduled_at)).slice(0,8);
 if(!allowed)return <><Header title="Content performance" back/><main className="page"><Empty title="Admin access required" body="This dashboard is restricted to CUT Sport administrators."/></main></>;
 return <><Header title="Content performance" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · CONTENT OPERATIONS</span><h1>Content performance.</h1><p>Track the delivery of your team social-content plan across seasons, platforms and formats.</p></div>
  <div className="form-card">
   <label>Team season<select value={seasonFilter} onChange={e=>setSeasonFilter(e.target.value)}><option value="all">All accessible team seasons</option>{seasons.map(x=><option key={x.id} value={x.id}>{x.team_name_snapshot} · {x.season_label}</option>)}</select></label>
   <label>Schedule period<select value={period} onChange={e=>setPeriod(e.target.value)}><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All scheduled content</option></select></label>
   <button className="btn" onClick={refresh} disabled={busy}>{busy?"Refreshing…":"Refresh dashboard"}</button>
  </div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  <div className="admin-stats">
   <div><b>{busy?"—":scoped.length}</b><small>Planned items</small></div>
   <div><b>{busy?"—":ready}</b><small>Ready to publish</small></div>
   <div><b>{busy?"—":published}</b><small>Marked published</small></div>
   <div><b>{busy?"—":overdue}</b><small>Past scheduled date</small></div>
   <div><b>{busy?"—":nextWeek}</b><small>Due in next 7 days</small></div>
   <div><b>{busy?"—":completion+"%"}</b><small>Completion rate*</small></div>
  </div>
  <div className="admin-notice"><ShieldCheck size={18}/><div><b>What these figures mean</b><p>Metrics are calculated from the internal CUT Sport content calendar and the statuses staff have recorded. “Published” is manually marked in the planner. This dashboard does not retrieve social-platform reach, impressions, views or engagement, and does not publish posts automatically.</p></div></div>
  <Section title="Workflow status">
   {busy?<p className="muted">Loading content records…</p>:<div className="admin-stats"><div><b>{planned}</b><small>Planned</small></div><div><b>{ready}</b><small>Ready</small></div><div><b>{published}</b><small>Published</small></div><div><b>{cancelled}</b><small>Cancelled</small></div></div>}
  </Section>
  <Section title="Team activity">
   {busy?<p className="muted">Loading…</p>:teams.length?teams.map(([name,total])=><article className="performance-record" key={name}><b>{name}</b><span>{total} calendar {total===1?"item":"items"}</span></article>):<Empty title="No content in this period" body="Social content planned for the selected season and period will appear here."/>}
  </Section>
  <Section title="Platform & format mix">
   {busy?<p className="muted">Loading…</p>:<><div className="admin-module-grid">{platforms.map(([name,total])=><article className="performance-record" key={"p"+name}><b>{name}</b><span>{total} items</span></article>)}</div><div className="admin-module-grid">{formats.map(([name,total])=><article className="performance-record" key={"f"+name}><b>{name}</b><span>{total} items</span></article>)}</div>{!platforms.length&&<p className="muted">No platform or format data for this period.</p>}</>}
  </Section>
  <Section title="Scheduled content">
   {busy?<p className="muted">Loading…</p>:recent.length?recent.map(x=><article className="performance-record" key={x.id}><div><b>{x.content_idea}</b><small>{seasonMap[x.season_id]?.team_name_snapshot||"Team"} · {x.platform} · {x.content_format}</small><small>{dateTimeLabel(x.scheduled_at)}</small></div><span className="status-pill">{x.status}</span></article>):<Empty title="No scheduled items" body="Add content in Team Management → Team seasons → Social content planner."/>}
  </Section>
  <p className="muted">* Completion rate = items marked published divided by all non-cancelled items in the selected scope. Past scheduled date counts exclude items marked published or cancelled. {refreshedAt?"Last refreshed "+dateTimeLabel(refreshedAt.toISOString()):""}</p>
  <div className="admin-notice"><FileText size={18}/><div><b>Data and access safeguards</b><p>Only team seasons and content records visible to your signed-in administrator under existing Supabase Row Level Security are included. No sample data or external engagement figures are added.</p></div></div>
 </main></>;
}

function AdminDashboard({sports,teams,competitions,fixtures,articles,events,sponsors,athletes,roles}) {
 const sportAdmin=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const coach=roles.includes("coach");
 const shopAdmin=roles.includes("shop_admin");
 const teamManager=roles.includes("team_manager");
 const allowed=sportAdmin||coach||shopAdmin||teamManager;
 const [pendingReviews,setPendingReviews]=useState(null),[pendingCountError,setPendingCountError]=useState("");
 useEffect(()=>{
  let active=true;
  async function loadPending(){
   if(!sportAdmin||!supabase){setPendingReviews(null);return;}
   const results=await Promise.all([
    supabase.from("athletes").select("id",{count:"exact",head:true}).eq("approval_status","pending"),
    supabase.from("athlete_statistics").select("id",{count:"exact",head:true}).eq("approval_status","pending"),
    supabase.from("athlete_achievements").select("id",{count:"exact",head:true}).eq("review_status","pending"),
    supabase.from("athlete_media").select("id",{count:"exact",head:true}).eq("review_status","pending")
   ]);
   if(!active)return;
   const failed=results.some(x=>x.error);
   setPendingReviews(failed?null:results.reduce((n,x)=>n+(x.count||0),0));
   setPendingCountError(failed?"Some approval totals are unavailable under your current access scope.":"");
  }
  loadPending();
  return()=>{active=false;};
 },[sportAdmin]);
 const modules=[...(roles.includes("super_admin")?[{title:"Player profile imports",description:"Create canonical player profiles and upload portraits without assigning a sport or team.",to:"/admin/player-profiles",icon:Users,state:"Available"}]:[]),
  ...(sportAdmin?[{title:"Management overview",description:"Live operational snapshot of teams, athletes, fixtures, events, recruitment and active team seasons.",to:"/admin/overview",icon:CalendarClock,state:"Available"}, {title:"Content performance",description:"Track planned, ready and published team social content across seasons, platforms and formats.",to:"/admin/content-performance",icon:Newspaper,state:"Available"},{title:"Sport codes",description:"Manage the official sport directory; create new codes or edit/archive assigned sports.",to:"/admin/sports",icon:Settings2,state:"Available"},{title:"Team management & staff",description:"Create squads, manage seasons and categories, and assign coaches or team managers.",to:"/admin/teams",icon:Users,state:"Available"},{title:"Sponsor directory",description:"Create, update and archive official partner profiles.",to:"/admin/sponsors",icon:Handshake,state:"Available"},{title:"Sport operations",description:"Team, competition and fixture publishing tools.",to:"/admin/operations",icon:CalendarClock,state:"Available"},{title:"News & events",description:"Editorial publishing and event management.",to:"/admin/editorial",icon:FileText,state:"Available"}]:[]),
  ...((sportAdmin||coach||teamManager)?[{title:"Team season workspace",description:"Manage your assigned team's season hub, squad communications and social content within your existing team permissions.",to:"/admin/team-seasons",icon:CalendarClock,state:"Available"}]:[]),
  ...((sportAdmin||coach)?[{title:"Calendar administration",description:"Review the combined sporting calendar and jump to the correct publishing workspace for fixtures, competitions, events and trials.",to:"/admin/calendar",icon:CalendarDays,state:"Available"},{title:"Athlete Verification Centre",description:"Unified view of athlete approval, canonical profile links and player ownership claims.",to:"/admin/verification",icon:ShieldCheck,state:"Available"},{title:"Athlete profiles",description:"Register and update profiles within your assigned sport or team scope.",to:"/admin/athletes",icon:Users,state:"Available"},{title:"Team rosters",description:"View squads, add approved athletes, update positions and squad numbers, and retain membership history.",to:"/admin/rosters",icon:Users,state:"Available"},{title:"Performance dashboards",description:"Compare approved athlete statistics by sport, athlete, season and metric.",to:"/admin/performance",icon:Trophy,state:"Available"},{title:"Reports & downloads",description:"Open the central library for printable team sheets, squad announcements, season reports and verified statistics.",to:"/admin/reports",icon:FileText,state:"Available"},{title:"Media asset library",description:"Securely store and organise team photos, match footage, graphics and campaign files by team season.",to:"/admin/media-library",icon:FileText,state:"Available"},{title:"Sport administration planning",description:"Review team readiness, squad data completeness and recruitment pipeline activity within your assigned scope.",to:"/admin/planning",icon:ClipboardList,state:"Available"},{title:"Match statistics & appearances",description:"Record, verify and publish match-by-match player appearances and sport-specific statistics.",to:"/admin/match-statistics",icon:ClipboardList,state:"Available"}]:[]),
  ...(sportAdmin?[{title:"International appearances",description:"Record national-team appearances and country representation, with source verification and approval.",to:"/admin/international-appearances",icon:Trophy,state:"Available"},{title:"Player awards & honours",description:"Record verified league and tournament awards and publish them to player career histories.",to:"/admin/player-awards",icon:Trophy,state:"Available"},{title:"Competition honours register",description:"Submit sourced team championships and placements for super-admin verification and public heritage publication.",to:"/admin/competition-honours",icon:Trophy,state:"Available"}]:[]),
  ...((sportAdmin||coach)?[{title:"Trials & recruitment",description:"Configure sport-specific evaluation, score applicants, select candidates and allocate squad places.",to:"/admin/recruitment",icon:ClipboardList,state:"Available"}]:[]),
  ...(sportAdmin?[{title:"Athlete approvals",description:"Review athlete profiles before publication.",to:"/admin/approvals",icon:ShieldCheck,state:"Available"},{title:"Athlete communication",description:"Send correction guidance and direct messages to registered athletes.",to:"/admin/messages",icon:MessageSquare,state:"Available"},{title:"Event ticket gate",description:"Validate and redeem paid event tickets at entry.",to:"/admin/ticket-gate",icon:Ticket,state:"Available"},{title:"Event sales & attendees",description:"Review ticket sales, revenue, attendee registers and check-ins.",to:"/admin/event-reports",icon:ClipboardList,state:"Available"}]:[]),
  ...(teamManager&&!sportAdmin&&!coach?[{title:"Team rosters",description:"View and maintain the roster for teams assigned to your account.",to:"/admin/rosters",icon:Users,state:"Available"},{title:"Athlete profiles",description:"Register and update athlete records within your assigned team scope; the workspace checks the active team assignment.",to:"/admin/athletes",icon:Users,state:"Available"},{title:"Reports & downloads",description:"Open team sheets, squad announcements and season reports available within your assigned scope.",to:"/admin/reports",icon:FileText,state:"Available"}]:[]),
  ...((shopAdmin||roles.includes("super_admin"))?[{title:"Shop catalogue",description:"Create, update and archive products and manage published stock.",to:"/admin/products",icon:ShoppingBag,state:"Available"},{title:"Shop orders",description:"Review paid shop orders, line items and fulfilment status.",to:"/admin/shop-orders",icon:Package,state:"Available"}]:[])
 ];
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="A CUT Sport administrator, coach, team manager or shop administrator role is required."/></main></>;
 return <><Header title="Admin dashboard" back/><main className="page"><div className="page-intro"><span className="eyebrow">CUT SPORT · MANAGEMENT</span><h1>Admin dashboard</h1><p>Manage the information published in the CUT Sport app. Access to each record is still enforced by Supabase policies.</p></div><div className="admin-stats">{sportAdmin&&<Link to="/admin/approvals"><b>{pendingReviews===null?"—":pendingReviews}</b><small>Pending reviews</small></Link>}<div><b>{sports.length}</b><small>Sport codes</small></div><div><b>{teams.length}</b><small>Teams</small></div><div><b>{competitions.length}</b><small>Competitions</small></div><div><b>{fixtures.length}</b><small>Fixtures</small></div><div><b>{articles.length}</b><small>Published stories</small></div><div><b>{events.length}</b><small>Events</small></div><div><b>{athletes.length}</b><small>Public athletes</small></div><div><b>{sponsors.length}</b><small>Active sponsors</small></div></div><Section title="Management tools"><div className="admin-module-grid">{modules.map(m=><article className="admin-module" key={m.title}><div className="admin-module-icon"><m.icon size={20}/></div><div className="admin-module-copy"><b>{m.title}</b><p>{m.description}</p><small>{m.state}</small></div>{m.to?<Link to={m.to} aria-label={"Open "+m.title}><ChevronRight/></Link>:<ShieldCheck size={18} className="muted-icon"/>}</article>)}</div></Section>{sportAdmin&&pendingCountError&&<p className="muted">{pendingCountError}</p>}<div className="admin-notice"><ShieldCheck size={18}/><div><b>Security-first publishing</b><p>Planned management tools remain read-only or unavailable until their role scopes, Row Level Security policies and server-side workflows are reviewed and tested. This dashboard does not grant new permissions.</p></div></div></main></> ;
}


function AdminReports({roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach","team_manager"].includes(r));
 const [history,setHistory]=useState([]),[historyBusy,setHistoryBusy]=useState(false),[historyError,setHistoryError]=useState("");
 useEffect(()=>{let active=true;async function loadHistory(){if(!allowed||!supabase)return;setHistoryBusy(true);setHistoryError("");const {data,error}=await supabase.from("report_export_history").select("id,report_type,report_title,scope_label,period_start,period_end,output_format,export_action,created_at").order("created_at",{ascending:false}).limit(50);if(!active)return;if(error)setHistoryError(error.message);else setHistory(data||[]);setHistoryBusy(false);}loadHistory();return()=>{active=false};},[allowed]);
 const reports=[
  {title:"Athlete performance & statistics",description:"Print verified CUT squad representation, approved match appearances and published competition statistics. Pending or unapproved records are excluded.",to:"/admin/performance",label:"Open performance reports",icon:Trophy},
  {title:"Team sheets & squad announcements",description:"Open a team season workspace to print the current season roster or an individual squad announcement as PDF.",to:"/admin/team-seasons",label:"Choose a team season",icon:Users},
  {title:"Team season performance reports",description:"Access season attendance summaries, coach activity and recorded team performance. Reports reflect recorded information and identify missing check-ins.",to:"/admin/team-seasons",label:"Open team season workspaces",icon:ClipboardList},
  {title:"Individual player development reports",description:"Staff-only player reports containing season attendance, private coaching reviews, development actions and practice history.",to:"/admin/team-seasons",label:"Choose a player season",icon:FileText},
  {title:"Competition team sheets & statistics",description:"Open the competition and sport views to print available published team sheets, results and competition statistics.",to:"/sport",label:"Browse sport & competition data",icon:CalendarDays}
 ];
 if(roles.some(r=>["sport_admin","super_admin"].includes(r)))reports.push({title:"Event sales & attendee reports",description:"Review verified paid ticket sales, event revenue, ticket types, attendee registers and check-in status.",to:"/admin/event-reports",label:"Open event reports",icon:Ticket});
 if(!allowed)return <><Header title="Reports access required" back/><main className="page"><Empty title="Restricted area" body="A coach, team manager, assigned sport administrator or super administrator role is required."/></main></>;
 return <><Header title="Reports & downloads" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · STAFF WORKSPACE</span><h1>Reports & downloads.</h1><p>A central starting point for printable team, player, competition and event reports. Each report opens its existing role-scoped workspace; no duplicate reporting database is created here.</p></div>
  <div className="admin-notice"><ShieldCheck size={18}/><div><b>Staff access & data integrity</b><p>Private player-development notes remain restricted to authorised staff. Statistics and squad information are presented only where the underlying source records permit them; incomplete squad lists and missing attendance records are not silently treated as complete.</p></div></div>
  <Section title="Available reporting workspaces"><div className="admin-module-grid">{reports.map(report=><article className="admin-module" key={report.title}><div className="admin-module-icon"><report.icon size={20}/></div><div className="admin-module-copy"><b>{report.title}</b><p>{report.description}</p><small>Existing report workspace</small></div><Link to={report.to} aria-label={report.label}><ChevronRight/></Link></article>)}</div></Section>
  <Section title="Your report export history"><p className="muted">The register records when a PDF print window was opened or a CSV download was started. It does not confirm that a file was saved, and it never stores report contents or private coaching notes.</p>{historyError&&<p className="form-error">{historyError}</p>}{historyBusy?<p className="muted">Loading your recent exports…</p>:history.length?<div className="event-report-list">{history.map(item=><article key={item.id}><div><b>{item.report_title}</b><small>{item.report_type.replaceAll("_"," ")} · {item.scope_label||"General CUT Sport report"}</small><small>{new Date(item.created_at).toLocaleString("en-ZA")} · {(item.output_format||"pdf").toUpperCase()} · {item.export_action==="csv_download_started"?"CSV download started":"Print window opened"}</small>{(item.period_start||item.period_end)&&<small>Period: {item.period_start||"Start not set"} – {item.period_end||"End not set"}</small>}</div></article>)}</div>:<Empty title="No report exports recorded yet" body="Once you open a PDF print view or start a CSV export, the activity will appear here. The register is personal to your signed-in staff account."/>}</Section>
  <p className="muted">PDF reports use the existing Print / Save as PDF actions. In the print dialog, choose “Save as PDF” to save a copy to your device. Access to underlying records continues to be enforced by each workspace and Supabase Row Level Security.</p>
 </main></>;
}


function Trials({user,profile}) {
 const [opportunities,setOpportunities]=useState([]),[applications,setApplications]=useState([]),[athlete,setAthlete]=useState(null);
 const [selected,setSelected]=useState(""),[applicantName,setApplicantName]=useState(profile?.full_name||""),[position,setPosition]=useState(""),[experience,setExperience]=useState(""),[motivation,setMotivation]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   if(!supabase){setError("Recruitment is temporarily unavailable.");return;}
   const {data:o,error:oe}=await supabase.from("recruitment_opportunities").select("id,title,description,venue,starts_at,closes_at,sport_id,team_id,sports(name),teams(name)").eq("status","open").order("starts_at",{ascending:true});
   if(!active)return;
   if(oe){setError(oe.message);return;}
   setOpportunities(o||[]);
   if(user?.id){
    const [a,apps]=await Promise.all([
     supabase.from("athletes").select("id,full_name,preferred_name,position").eq("profile_id",user.id).maybeSingle(),
     supabase.from("trial_applications").select("id,opportunity_id,status,created_at").eq("applicant_user_id",user.id).order("created_at",{ascending:false})
    ]);
    if(!active)return;
    if(a.error||apps.error)setError(a.error?.message||apps.error?.message||"Unable to load your applications.");
    setAthlete(a.data||null);setApplications(apps.data||[]);
   }
  }
  load();return()=>{active=false;};
 },[user?.id]);
 async function apply(e,opportunityId){
  e.preventDefault();if(!user?.id){setError("Please sign in before applying.");return;}
  if(!opportunityId)return;
  setBusy(true);setError("");setNotice("");
  const {error:e1}=await supabase.from("trial_applications").insert({
   opportunity_id:opportunityId,applicant_user_id:user.id,athlete_id:athlete?.id||null,
   full_name:applicantName.trim(),playing_position:position.trim()||athlete?.position||null,
   experience:experience.trim()||null,motivation:motivation.trim()||null
  });
  if(e1)setError(e1.code==="23505"?"You have already applied for this trial.":e1.message);
  else{
   setNotice("Application submitted. You can track its status below.");
   setPosition("");setExperience("");setMotivation("");
   const {data}=await supabase.from("trial_applications").select("id,opportunity_id,status,created_at").eq("applicant_user_id",user.id).order("created_at",{ascending:false});
   setApplications(data||[]);
  }
  setBusy(false);
 }
 useEffect(()=>{if(profile?.full_name)setApplicantName(profile.full_name);else if(athlete?.full_name)setApplicantName(athlete.full_name)},[profile?.full_name,athlete?.full_name]);
 const statusLabel={submitted:"Submitted",shortlisted:"Shortlisted",selected:"Selected",not_selected:"Not selected"};
 return <><Header title="Trials & recruitment" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">YOUR NEXT OPPORTUNITY</span><h1>Earn your blue.</h1><p>Find open CUT Sport trials and put your name forward. Coaches will update your application when decisions are made.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="admin-notice">{notice}</p>}
  {!user&&<div className="admin-notice"><ShieldCheck size={18}/><div><b>Sign in to apply</b><p>You can browse open opportunities now. Sign in through your Profile to submit an application.</p><Link to="/profile">Go to Profile</Link></div></div>}
  <Section title="Open trials">{opportunities.length?opportunities.map(o=><article className="performance-record" key={o.id}><div className="performance-record-head"><div><b>{o.title}</b><small>{o.sports?.name||"CUT Sport"}{o.teams?.name?" · "+o.teams.name:" · All teams"}</small></div><span className="status-pill">Open</span></div><p>{o.description||"Trial details will be provided by the coaching staff."}</p><div className="fixture-foot"><span><CalendarDays size={14}/>{o.starts_at?dateLabel(o.starts_at):"Date to be confirmed"}</span><span><MapPin size={14}/>{o.venue||"Venue to be confirmed"}</span></div>{o.closes_at&&<small>Applications close: {dateLabel(o.closes_at)}</small>}
   {user&&<form className="form-card" onSubmit={e=>apply(e,o.id)}><h4>Apply for this trial</h4><label>Your full name<input required minLength="2" maxLength="120" value={applicantName} onChange={e=>setApplicantName(e.target.value)}/></label><label>Playing position / event<input value={selected===o.id?position:athlete?.position||""} onFocus={()=>setSelected(o.id)} onChange={e=>{setSelected(o.id);setPosition(e.target.value)}} placeholder="Your position or event"/></label><label>Previous playing / sporting experience<textarea rows="2" value={selected===o.id?experience:""} onFocus={()=>setSelected(o.id)} onChange={e=>{setSelected(o.id);setExperience(e.target.value)}} placeholder="Teams, clubs, competitions or experience"/></label><label>Why would you like to join? <textarea rows="3" maxLength="3000" value={selected===o.id?motivation:""} onFocus={()=>setSelected(o.id)} onChange={e=>{setSelected(o.id);setMotivation(e.target.value)}}/></label><button className="btn primary" disabled={busy}>{busy&&selected===o.id?"Submitting…":"Submit application"}</button></form>}
  </article>):<Empty title="No open trials at the moment" body="New recruitment opportunities will appear here when CUT Sport coaches publish them."/>}</Section>
  {user&&<Section title="My applications">{applications.length?applications.map(a=><div className="sponsor-card" key={a.id}><div><b>{opportunities.find(o=>o.id===a.opportunity_id)?.title||"CUT Sport trial"}</b><small>{dateLabel(a.created_at)} · {statusLabel[a.status]||a.status}</small></div></div>):<Empty title="No applications yet" body="Your submitted trial applications and selection updates will appear here."/>}</Section>}
 </main></>;
}

function AdminRecruitment({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach"].includes(r));
 const [sports,setSports]=useState([]),[teams,setTeams]=useState([]),[opportunities,setOpportunities]=useState([]),[applications,setApplications]=useState([]),[criteria,setCriteria]=useState([]),[scores,setScores]=useState([]);
 const [form,setForm]=useState({sport_id:"",team_id:"",title:"",description:"",venue:"",starts_at:"",closes_at:"",status:"draft"});
 const [criteriaDraft,setCriteriaDraft]=useState({title:"",description:"",max_score:"10"});
 const [scoreDrafts,setScoreDrafts]=useState({}),[teamAssignments,setTeamAssignments]=useState({});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[notes,setNotes]=useState({});
 async function load(){
  if(!supabase||!allowed)return;
  const [sp,tm,op]=await Promise.all([
   supabase.from("sports").select("id,name").order("name"),
   supabase.from("teams").select("id,name,sport_id,sports(name)").eq("is_active",true).order("name"),
   supabase.from("recruitment_opportunities").select("id,title,sport_id,team_id,status,starts_at,closes_at,venue,sports(name),teams(name)").order("created_at",{ascending:false})
  ]);
  const failure=sp.error||tm.error||op.error;if(failure){setError(failure.message);return;}
  setSports(sp.data||[]);setTeams(tm.data||[]);setOpportunities(op.data||[]);
  const ids=(op.data||[]).map(x=>x.id);
  if(!ids.length){setApplications([]);setCriteria([]);setScores([]);return;}
  const [appResult,criteriaResult]=await Promise.all([
   supabase.from("trial_applications").select("id,opportunity_id,athlete_id,full_name,playing_position,experience,motivation,status,reviewed_at,created_at").in("opportunity_id",ids).order("created_at",{ascending:false}),
   supabase.from("trial_evaluation_criteria").select("id,opportunity_id,title,description,max_score,display_order").in("opportunity_id",ids).order("display_order").order("created_at")
  ]);
  if(appResult.error||criteriaResult.error){setError(appResult.error?.message||criteriaResult.error?.message);return;}
  const appRows=appResult.data||[];
  setApplications(appRows);
  setCriteria(criteriaResult.data||[]);
  const {data:reviews,error:reviewError}=appRows.length
   ? await supabase.from("trial_application_reviews").select("application_id,coach_notes").in("application_id",appRows.map(x=>x.id))
   : {data:[],error:null};
  if(reviewError)setError(reviewError.message);
  const byId=new Map((reviews||[]).map(x=>[x.application_id,x.coach_notes]));
  setApplications(appRows.map(x=>({...x,coach_notes:byId.get(x.id)||""})));
  const {data:scoreRows,error:scoreError}=await supabase.from("trial_application_scores").select("id,application_id,opportunity_id,criterion_id,reviewer_id,score,comments").in("opportunity_id",ids);
  if(scoreError)setError(scoreError.message);else setScores(scoreRows||[]);
 }
 useEffect(()=>{load()},[allowed]);
 const sportAnalytics=sports.map(sport=>{
  const sportOps=opportunities.filter(o=>o.sport_id===sport.id),sportApps=applications.filter(a=>sportOps.some(o=>o.id===a.opportunity_id));
  return {id:sport.id,name:sport.name,opportunities:sportOps.length,open:sportOps.filter(o=>o.status==="open").length,applications:sportApps.length,awaiting:sportApps.filter(a=>!a.reviewed_at).length,shortlisted:sportApps.filter(a=>a.status==="shortlisted").length,selected:sportApps.filter(a=>a.status==="selected").length,notSelected:sportApps.filter(a=>a.status==="not_selected").length};
 }).filter(x=>x.opportunities||x.applications);
 const opportunityAnalytics=opportunities.map(o=>{
  const rows=applications.filter(a=>a.opportunity_id===o.id),cs=criteria.filter(c=>c.opportunity_id===o.id);
  const completed=rows.filter(a=>cs.length>0&&cs.every(c=>scores.some(sc=>sc.application_id===a.id&&sc.criterion_id===c.id))).length;
  return {...o,applicantCount:rows.length,awaitingCount:rows.filter(a=>!a.reviewed_at).length,shortlistedCount:rows.filter(a=>a.status==="shortlisted").length,selectedCount:rows.filter(a=>a.status==="selected").length,notSelectedCount:rows.filter(a=>a.status==="not_selected").length,evaluationComplete:completed};
 });
 const availableTeams=teams.filter(t=>(!form.sport_id||t.sport_id===form.sport_id)&&(superAdmin||manageableTeams.some(m=>m.id===t.id)));
 const completenessFor=a=>{
  const missing=[];
  if(!a.player_profile_id)missing.push("Canonical player profile link");
  if(!a.team_id)missing.push("Primary team");
  if(!a.position)missing.push("Position / event");
  if(a.squad_number===null||a.squad_number===undefined)missing.push("Squad number");
  return missing;
 };
 const incompleteItems=items.map(a=>({...a,missingFields:completenessFor(a)})).filter(a=>a.missingFields.length>0);
 const completenessCounts={
  total:items.length,
  complete:items.length-incompleteItems.length,
  missingProfile:items.filter(a=>!a.player_profile_id).length,
  missingTeam:items.filter(a=>!a.team_id).length,
  missingPosition:items.filter(a=>!a.position).length,
  missingNumber:items.filter(a=>a.squad_number===null||a.squad_number===undefined).length
 };
 async function create(e){
  e.preventDefault();if(!allowed||!user?.id)return;
  setBusy(true);setError("");setNotice("");
  const {error:e1}=await supabase.from("recruitment_opportunities").insert({
   sport_id:form.sport_id,team_id:form.team_id||null,title:form.title.trim(),description:form.description.trim()||null,
   venue:form.venue.trim()||null,starts_at:form.starts_at?new Date(form.starts_at).toISOString():null,
   closes_at:form.closes_at?new Date(form.closes_at).toISOString():null,status:form.status,created_by:user.id
  });
  if(e1)setError(e1.message);else{setForm({sport_id:"",team_id:"",title:"",description:"",venue:"",starts_at:"",closes_at:"",status:"draft"});setNotice("Recruitment opportunity saved.");await load();}
  setBusy(false);
 }
 async function setOpportunityStatus(item,status){
  setError("");const {error:e}=await supabase.from("recruitment_opportunities").update({status,updated_at:new Date().toISOString()}).eq("id",item.id);
  if(e)setError(e.message);else await load();
 }
 async function addCriterion(e,opportunity){
  e.preventDefault();const title=criteriaDraft.title.trim(),max=Number(criteriaDraft.max_score);
  if(!title||!Number.isFinite(max)||max<=0||max>1000){setError("Enter a criterion title and a maximum score greater than 0 and no more than 1,000.");return;}
  setBusy(true);setError("");setNotice("");
  const {error:e1}=await supabase.from("trial_evaluation_criteria").insert({opportunity_id:opportunity.id,title,description:criteriaDraft.description.trim()||null,max_score:max,display_order:criteria.filter(c=>c.opportunity_id===opportunity.id).length,created_by:user.id});
  if(e1)setError(e1.message);else{setCriteriaDraft({title:"",description:"",max_score:"10"});setNotice("Evaluation criterion added.");await load();}
  setBusy(false);
 }
 async function saveScore(application,criterion){
  const key=application.id+":"+criterion.id,raw=scoreDrafts[key];
  const value=Number(raw);
  if(raw===""||raw===undefined||!Number.isFinite(value)||value<0||value>Number(criterion.max_score)){setError("Enter a valid score between 0 and "+criterion.max_score+".");return;}
  setError("");setNotice("");
  const {error:e}=await supabase.from("trial_application_scores").upsert({application_id:application.id,opportunity_id:application.opportunity_id,criterion_id:criterion.id,reviewer_id:user.id,score:value},{onConflict:"application_id,criterion_id,reviewer_id"});
  if(e)setError(e.message);else{setNotice("Evaluation score saved.");await load();}
 }
 async function reviewApplication(item,status){
  setError("");const now=new Date().toISOString();
  const {error:noteError}=await supabase.from("trial_application_reviews").upsert({application_id:item.id,coach_notes:notes[item.id]??item.coach_notes??null,reviewer_id:user.id,updated_at:now},{onConflict:"application_id"});
  if(noteError){setError(noteError.message);return;}
  const {error:e}=await supabase.from("trial_applications").update({status,reviewed_by:user.id,reviewed_at:now,updated_at:now}).eq("id",item.id);
  if(e)setError(e.message);else{setNotice("Application decision saved.");await load();}
 }
 async function allocateTeam(application){
  const opportunity=opportunities.find(o=>o.id===application.opportunity_id),teamId=teamAssignments[application.id];
  if(!application.athlete_id){setError("This application has no linked athlete profile. Link or create the athlete profile before allocating a team.");return;}
  if(!teamId||!opportunity){setError("Choose a team for this selected applicant.");return;}
  const team=teams.find(t=>t.id===teamId);
  if(!team){setError("Choose a valid active team.");return;}
  if(application.status!=="selected"){setError("Only applicants with a saved Selected decision can be allocated to a squad.");return;}
  if(team.sport_id!==opportunity.sport_id){setError("The selected team must belong to the same sport as the recruitment opportunity.");return;}
  if(opportunity.team_id&&team.id!==opportunity.team_id){setError("This opportunity is restricted to its assigned team. Choose that team to continue.");return;}
  setError("");setNotice("");
  const {data:existingRows,error:lookupError}=await supabase.from("athlete_team_memberships").select("id,is_active").eq("athlete_id",application.athlete_id).eq("team_id",team.id);
  if(lookupError){setError(lookupError.message);return;}
  const activeRows=(existingRows||[]).filter(x=>x.is_active);
  if(activeRows.length>1){setError("This athlete already has multiple active memberships for this team. Resolve the duplicate records before finalising the squad allocation.");return;}
  const existingActive=activeRows[0];
  const result=existingActive
   ? {error:null}
   : (existingRows||[]).length
    ? await supabase.from("athlete_team_memberships").update({is_active:true,left_at:null,position:application.playing_position||null,updated_at:new Date().toISOString()}).eq("id",existingRows[0].id)
    : await supabase.from("athlete_team_memberships").insert({athlete_id:application.athlete_id,team_id:team.id,sport_id:team.sport_id,position:application.playing_position||null,created_by:user.id});
  if(result.error)setError(result.error.message);else{setNotice("Squad allocation confirmed for "+team.name+" ("+(team.sports?.name||"sport")+"). Existing active membership was preserved where already present.");await load();}
 }
 function exportReport(opportunity){
  const opCriteria=criteria.filter(c=>c.opportunity_id===opportunity.id);
  const rows=[["Applicant","Position","Application status",...opCriteria.map(c=>c.title+" average")]];
  applications.filter(a=>a.opportunity_id===opportunity.id).forEach(a=>{
   rows.push([a.full_name,a.playing_position||"",a.status,...opCriteria.map(c=>{
    const entries=scores.filter(s=>s.application_id===a.id&&s.criterion_id===c.id);
    return entries.length?(entries.reduce((sum,s)=>sum+Number(s.score),0)/entries.length).toFixed(2):"";
   })]);
  });
  const csv=rows.map(row=>row.map(v=>"\""+String(v??"").replaceAll("\"","\"\"")+"\"").join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="cut-sport-trial-"+opportunity.id+".csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator, team manager or coach role is required."/></main></>;
 return <><Header title="Recruitment management" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">TALENT IDENTIFICATION</span><h1>Trials, evaluation & squads.</h1><p>Publish opportunities, configure sport-specific assessment criteria, score applicants, select candidates and allocate linked athlete profiles to teams.</p></div>
  <Section title="Recruitment analytics"><div className="admin-stats">
   <div><b>{applications.length}</b><small>Applications visible to your role</small></div>
   <div><b>{opportunities.filter(o=>o.status==="open").length}</b><small>Open opportunities</small></div>
   <div><b>{applications.filter(a=>a.status==="shortlisted").length}</b><small>Shortlisted</small></div>
   <div><b>{applications.filter(a=>a.status==="selected").length}</b><small>Selected</small></div>
   <div><b>{applications.filter(a=>a.status==="not_selected").length}</b><small>Not selected</small></div>
   <div><b>{applications.filter(a=>!a.reviewed_at).length}</b><small>Awaiting first review</small></div>
  </div>
  <p className="muted">Aggregated figures only. Results reflect the opportunities and applications your current staff role is permitted to access; they are not necessarily institution-wide totals.</p>
  <h4>By sport</h4>
  {sportAnalytics.length?<div className="admin-module-grid">{sportAnalytics.map(x=><article className="performance-record" key={x.id}><div className="performance-record-head"><b>{x.name}</b><span>{x.applications} applications</span></div><div className="admin-stats"><div><b>{x.opportunities}</b><small>Opportunities</small></div><div><b>{x.open}</b><small>Open</small></div><div><b>{x.awaiting}</b><small>Awaiting review</small></div><div><b>{x.shortlisted}</b><small>Shortlisted</small></div><div><b>{x.selected}</b><small>Selected</small></div><div><b>{x.notSelected}</b><small>Not selected</small></div></div></article>)}</div>:<Empty title="No sport activity to analyse" body="Create an opportunity or wait for applications to appear."/>}
  <h4>By opportunity</h4>
  {opportunityAnalytics.length?<div className="admin-module-grid">{opportunityAnalytics.map(x=><article className="performance-record" key={x.id}><div className="performance-record-head"><div><b>{x.title}</b><small>{x.sports?.name||"Sport"} · {x.teams?.name||"Whole sport"}</small></div><span>{x.status}</span></div><div className="admin-stats"><div><b>{x.applicantCount}</b><small>Applications</small></div><div><b>{x.awaitingCount}</b><small>Awaiting review</small></div><div><b>{x.shortlistedCount}</b><small>Shortlisted</small></div><div><b>{x.selectedCount}</b><small>Selected</small></div><div><b>{x.notSelectedCount}</b><small>Not selected</small></div><div><b>{x.evaluationComplete}</b><small>Evaluation complete</small></div></div></article>)}</div>:<Empty title="No opportunities to analyse" body="Recruitment analytics will appear when opportunities are created."/>}
  </Section>
  <Section title="Squad selection & finalisation">
   <div className="admin-stats">
    <div><b>{applications.filter(a=>a.status==="selected").length}</b><small>Selected applicants</small></div>
    <div><b>{applications.filter(a=>a.status==="selected"&&!!a.athlete_id).length}</b><small>Linked athlete profiles</small></div>
    <div><b>{applications.filter(a=>a.status==="selected"&&!a.athlete_id).length}</b><small>Awaiting profile link</small></div>
    <div><b>{applications.filter(a=>{const o=opportunities.find(x=>x.id===a.opportunity_id),t=teams.find(x=>x.id===teamAssignments[a.id]);return a.status==="selected"&&!!a.athlete_id&&!!t&&t.sport_id===o?.sport_id&&(!o?.team_id||o.team_id===t.id);}).length}</b><small>Ready for allocation</small></div>
   </div>
   <p className="muted">Only applicants already marked Selected are listed. Confirming an allocation uses the existing athlete profile and team membership; it does not create another athlete record or remove other team memberships.</p>
   {applications.filter(a=>a.status==="selected").length?applications.filter(a=>a.status==="selected").map(a=>{
    const opportunity=opportunities.find(o=>o.id===a.opportunity_id);
    const selectedTeam=teams.find(t=>t.id===teamAssignments[a.id]);
    const eligibleTeams=teams.filter(t=>opportunity?.team_id?t.id===opportunity.team_id:(!opportunity?.sport_id||t.sport_id===opportunity.sport_id));
    const checks=[{label:"Application decision is Selected",ok:a.status==="selected"},{label:"Approved athlete profile is linked",ok:!!a.athlete_id},{label:"Playing position is recorded",ok:!!a.playing_position},{label:"Active team is selected",ok:!!selectedTeam},{label:"Team matches opportunity scope",ok:!!selectedTeam&&selectedTeam.sport_id===opportunity?.sport_id&&(!opportunity?.team_id||selectedTeam.id===opportunity.team_id)}];
    const ready=checks.every(x=>x.ok);
    return <article className="performance-record" key={"squad-"+a.id}>
     <div className="performance-record-head"><div><b>{a.full_name}</b><small>{opportunity?.title||"Recruitment opportunity"} · {opportunity?.sports?.name||"Sport"}</small></div><span>{ready?"Ready for finalisation":"Readiness checks outstanding"}</span></div>
     <div className="form-card"><h4>Readiness checklist</h4>{checks.map((check,index)=><p key={index} className="muted"><b>{check.ok?"✓":"○"}</b> {check.label}{!check.ok&&check.label==="Playing position is recorded"?" — confirm the correct position before publishing the squad":""}</p>)}</div>
     {a.athlete_id&&<><label>Final squad team<select value={teamAssignments[a.id]||""} onChange={e=>setTeamAssignments(current=>({...current,[a.id]:e.target.value}))}><option value="">Choose an active team</option>{eligibleTeams.map(t=><option key={t.id} value={t.id}>{t.name} — {t.sports?.name||"Sport"}</option>)}</select></label><div className="review-actions"><button type="button" className="btn primary" disabled={!ready} onClick={()=>allocateTeam(a)}>Confirm squad allocation</button></div></>}
    </article>;
   }):<Empty title="No selected applicants yet" body="Applicants marked Selected will appear here for final squad allocation."/>}
  </Section>
  <Section title="Recruitment pipeline"><div className="admin-stats">
   <div><b>{opportunities.length}</b><small>Total opportunities</small></div>
   <div><b>{opportunities.filter(x=>x.status==="open").length}</b><small>Open opportunities</small></div>
   <div><b>{applications.length}</b><small>Total applications</small></div>
   <div><b>{applications.filter(x=>!x.reviewed_at).length}</b><small>Awaiting first review</small></div>
   <div><b>{applications.filter(x=>x.status==="shortlisted").length}</b><small>Shortlisted</small></div>
   <div><b>{applications.filter(x=>x.status==="selected").length}</b><small>Selected</small></div>
   <div><b>{applications.filter(x=>x.status==="not_selected").length}</b><small>Not selected</small></div>
   <div><b>{applications.filter(a=>{const cs=criteria.filter(c=>c.opportunity_id===a.opportunity_id);return cs.length>0&&cs.every(c=>scores.some(sc=>sc.application_id===a.id&&sc.criterion_id===c.id));}).length}</b><small>Evaluations complete</small></div>
  </div><p className="muted">Pipeline totals are calculated from applications and evaluation records visible to your current account. Awaiting first review means no review timestamp has been recorded.</p></Section>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="admin-notice">{notice}</p>}
  <form className="form-card" onSubmit={create}><h3>Create recruitment opportunity</h3>
   <label>Sport<select required value={form.sport_id} onChange={e=>setForm({...form,sport_id:e.target.value,team_id:""})}><option value="">Choose sport</option>{sports.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
   <label>Team scope<select value={form.team_id} onChange={e=>setForm({...form,team_id:e.target.value})}><option value="">Whole sport</option>{availableTeams.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
   <label>Opportunity title<input required minLength="3" maxLength="140" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. 2027 Varsity squad trials"/></label>
   <label>Trial information<textarea rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
   <label>Venue<input value={form.venue} onChange={e=>setForm({...form,venue:e.target.value})}/></label>
   <label>Trial date and time<input type="datetime-local" value={form.starts_at} onChange={e=>setForm({...form,starts_at:e.target.value})}/></label>
   <label>Application closing date<input type="datetime-local" value={form.closes_at} onChange={e=>setForm({...form,closes_at:e.target.value})}/></label>
   <label>Publication status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="draft">Save as draft</option><option value="open">Publish open trial</option></select></label>
   <button className="btn primary" disabled={busy||!sports.length}>{busy?"Saving…":"Save opportunity"}</button>
  </form>
  <Section title={"Recruitment opportunities · "+opportunities.length}>{opportunities.length?opportunities.map(o=>{
   const opCriteria=criteria.filter(c=>c.opportunity_id===o.id),opApplications=applications.filter(a=>a.opportunity_id===o.id);
   return <article className="performance-record" key={o.id}>
    <div className="performance-record-head"><div><b>{o.title}</b><small>{o.sports?.name||"Sport"}{o.teams?.name?" · "+o.teams.name:" · Whole sport"}</small></div><span>{o.status}</span></div>
    <p>{o.venue||"Venue TBC"} · {o.starts_at?dateLabel(o.starts_at):"Date TBC"}</p>
    <div className="admin-stats">
     <div><b>{opApplications.length}</b><small>Applicants</small></div>
     <div><b>{opApplications.filter(a=>!a.reviewed_at).length}</b><small>Awaiting review</small></div>
     <div><b>{opApplications.filter(a=>a.status==="shortlisted").length}</b><small>Shortlisted</small></div>
     <div><b>{opApplications.filter(a=>a.status==="selected").length}</b><small>Selected</small></div>
     <div><b>{opApplications.filter(a=>{const cs=opCriteria;return cs.length>0&&cs.every(c=>scores.some(sc=>sc.application_id===a.id&&sc.criterion_id===c.id));}).length}</b><small>Scoring complete</small></div>
    </div>
    <div className="review-actions">{o.status!=="open"&&<button className="btn primary" onClick={()=>setOpportunityStatus(o,"open")}>Open applications</button>}{o.status==="open"&&<button className="btn secondary" onClick={()=>setOpportunityStatus(o,"closed")}>Close applications</button>}{o.status==="closed"&&<button className="btn secondary" onClick={()=>setOpportunityStatus(o,"draft")}>Move to draft</button>}<button className="btn secondary" onClick={()=>exportReport(o)}>Export trial report CSV</button></div>
    <div className="form-card"><h4>Evaluation criteria · {opCriteria.length}</h4>
     {opCriteria.map(c=><div className="sponsor-card" key={c.id}><div><b>{c.title}</b><small>{c.description||"No description"} · scored out of {Number(c.max_score)}</small></div></div>)}
     {!opCriteria.length&&<p className="muted">No criteria yet. Add assessment measures appropriate to this sport and trial.</p>}
     <form onSubmit={e=>addCriterion(e,o)}><label>Criterion title<input required minLength="2" maxLength="120" value={criteriaDraft.title} onChange={e=>setCriteriaDraft({...criteriaDraft,title:e.target.value})} placeholder="e.g. Technical skill"/></label><label>What should coaches assess?<textarea rows="2" maxLength="1000" value={criteriaDraft.description} onChange={e=>setCriteriaDraft({...criteriaDraft,description:e.target.value})}/></label><label>Maximum score<input type="number" min="0.01" max="1000" step="0.01" required value={criteriaDraft.max_score} onChange={e=>setCriteriaDraft({...criteriaDraft,max_score:e.target.value})}/></label><button className="btn secondary" disabled={busy}>Add criterion</button></form>
    </div>
    <h4>Applicants · {opApplications.length}</h4>
    {opApplications.length?opApplications.map(a=>{
     const appCriteria=opCriteria,appScores=scores.filter(s=>s.application_id===a.id);
     const averages=appCriteria.map(c=>{const entries=appScores.filter(s=>s.criterion_id===c.id);return {criterion:c,average:entries.length?entries.reduce((sum,s)=>sum+Number(s.score),0)/entries.length:null,count:entries.length};});
     const complete=averages.length>0&&averages.every(x=>x.average!==null);
     const totalAverage=averages.reduce((sum,x)=>sum+(x.average??0),0),totalMaximum=appCriteria.reduce((sum,c)=>sum+Number(c.max_score),0);
     const linkedTeams=teams;
     return <div className="performance-record" key={a.id}>
      <div className="performance-record-head"><div><b>{a.full_name}</b><small>{a.playing_position||"Position not specified"} · {a.athlete_id?"Linked athlete profile":"No linked athlete profile"}</small></div><span>{a.status.replaceAll("_"," ")}</span></div>
      {a.experience&&<p><b>Experience:</b> {a.experience}</p>}{a.motivation&&<p><b>Motivation:</b> {a.motivation}</p>}
      {appCriteria.length>0?<div className="form-card"><h4>Coach scoring</h4>{appCriteria.map(c=>{
       const key=a.id+":"+c.id,myScore=appScores.find(s=>s.criterion_id===c.id&&s.reviewer_id===user.id),summary=averages.find(x=>x.criterion.id===c.id);
       return <div key={c.id}><label>{c.title} (0–{Number(c.max_score)})<input type="number" min="0" max={Number(c.max_score)} step="0.01" value={scoreDrafts[key]??(myScore?String(myScore.score):"")} onChange={e=>setScoreDrafts(current=>({...current,[key]:e.target.value}))} placeholder="Enter your score"/></label><small>{summary.count} coach score(s) · average {summary.average===null?"Not scored":summary.average.toFixed(2)}</small><button type="button" className="btn secondary" onClick={()=>saveScore(a,c)}>Save score</button></div>;
      })}{complete&&<p className="admin-notice">Average total: {totalAverage.toFixed(2)} / {totalMaximum.toFixed(2)} ({((totalAverage/totalMaximum)*100).toFixed(1)}%)</p>}</div>:<p className="muted">Add evaluation criteria above before scoring applicants.</p>}
      <label>Private coach evaluation notes<textarea rows="2" value={notes[a.id]??a.coach_notes??""} onChange={e=>setNotes(current=>({...current,[a.id]:e.target.value}))} placeholder="Private notes for the selection record"/></label>
      <div className="review-actions"><button className="btn secondary" onClick={()=>reviewApplication(a,"shortlisted")}>Shortlist</button><button className="btn primary" onClick={()=>reviewApplication(a,"selected")}>Select</button><button className="btn secondary" onClick={()=>reviewApplication(a,"not_selected")}>Not selected</button></div>
      {a.status==="selected"&&a.athlete_id&&<div className="form-card"><h4>Squad allocation</h4><label>Assign to an additional team (any sport)<select value={teamAssignments[a.id]||""} onChange={e=>setTeamAssignments(current=>({...current,[a.id]:e.target.value}))}><option value="">Choose team</option>{linkedTeams.map(t=><option key={t.id} value={t.id}>{t.name} — {t.sports?.name||"Sport"}</option>)}</select></label><button type="button" className="btn primary" onClick={()=>allocateTeam(a)}>Save team allocation</button></div>}
      {a.status==="selected"&&!a.athlete_id&&<p className="muted">To allocate this selected applicant, first link their application to an approved athlete profile.</p>}
     </div>;
    }):<Empty title="No applications received" body="Applications submitted to this opportunity will appear here."/>}
   </article>;
  }):<Empty title="No opportunities created" body="Create a trial opportunity above. It will only be visible publicly when published as open."/>}</Section>
 </main></>;
}

function AdminTeams({roles,user}) {
 const sportAdmin=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const superAdmin=roles.includes("super_admin");
 const blank={sport_id:"",name:"",category:"",season:"",coach_name:""};
 const [sports,setSports]=useState([]),[teams,setTeams]=useState([]),[teamTallies,setTeamTallies]=useState([]),[form,setForm]=useState(blank),[editing,setEditing]=useState(null);
 const [assignments,setAssignments]=useState([]),[staff,setStaff]=useState([]),[selectedStaff,setSelectedStaff]=useState(""),[assignmentSport,setAssignmentSport]=useState(""),[assignmentTeam,setAssignmentTeam]=useState(""),[assignmentRole,setAssignmentRole]=useState("coach"),[startsOn,setStartsOn]=useState(""),[endsOn,setEndsOn]=useState("");
 const [staffProfiles,setStaffProfiles]=useState([]),[staffEditing,setStaffEditing]=useState(null),[staffPhotoFile,setStaffPhotoFile]=useState(null),[staffForm,setStaffForm]=useState({sport_id:"",team_id:"",display_name:"",role_title:"",bio:"",display_order:"0",is_published:false});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [logoEntries,setLogoEntries]=useState([]),[logoForm,setLogoForm]=useState({team_name:"",aliases:"",logo_url:""}),[logoEditing,setLogoEditing]=useState(null);
 async function load(){
  if(!supabase||!sportAdmin)return;
  setBusy(true);setError("");
  const [s,t,ft,st]=await Promise.all([
   supabase.from("sports").select("id,name,is_active").order("name"),
   supabase.from("teams").select("id,name,sport_id,category,season,competition_id,coach_name,is_active,created_at,sports(name)").order("name"),
   supabase.from("team_fixture_tallies").select("team_id,competition_name,matches_listed,completed_matches,results_recorded,dated_calendar_fixtures,undated_match_records,wins,draws,losses"),
   supabase.from("team_staff_profiles").select("id,sport_id,team_id,display_name,role_title,bio,photo_url,photo_path,display_order,is_published,created_at,sports(name),teams(name)").order("display_order").order("display_name")
  ]);
  if(s.error||t.error||ft.error||st.error){setError(s.error?.message||t.error?.message||ft.error?.message||st.error?.message);setBusy(false);return}
  setSports(s.data||[]);setTeams(t.data||[]);setTeamTallies(ft.data||[]);setStaffProfiles(st.data||[]);
  if(superAdmin){
   const {data:logoData,error:logoError}=await supabase.from("team_logo_registry").select("id,team_key,team_name,aliases,logo_url,storage_path").order("team_name");
   if(logoError)setError(logoError.message);else setLogoEntries(logoData||[]);
   const [a,sp,pr]=await Promise.all([
    supabase.from("sport_admin_assignments").select("id,admin_profile_id,sport_id,team_id,assignment_role,starts_on,ends_on,is_active,created_at").order("created_at",{ascending:false}),
    supabase.from("sport_admin_profiles").select("profile_id,job_title,department,employment_status"),
    supabase.from("profiles").select("id,full_name,email").order("full_name")
   ]);
   if(a.error||sp.error||pr.error)setError(a.error?.message||sp.error?.message||pr.error?.message);
   else{
    const profileMap=Object.fromEntries((pr.data||[]).map(x=>[x.id,x]));
    const staffMap=Object.fromEntries((sp.data||[]).map(x=>[x.profile_id,{...x,profile:profileMap[x.profile_id]}]));
    setStaff(Object.entries(staffMap).filter(([id,x])=>x.profile).map(([id,x])=>({id,...x})));
    setAssignments((a.data||[]).map(x=>({...x,person:staffMap[x.admin_profile_id]?.profile,staff:staffMap[x.admin_profile_id]})));
   }
  }
  setBusy(false);
 }
 useEffect(()=>{load()},[sportAdmin,superAdmin,user?.id]);
 function reset(){setEditing(null);setForm(blank);setError("");}
 function edit(t){setEditing(t.id);setForm({sport_id:t.sport_id,name:t.name,category:t.category||"",season:t.season||"",coach_name:t.coach_name||""});setError("");}
 async function saveTeam(e){
  e.preventDefault();if(!sportAdmin||!supabase)return;
  if(!form.sport_id||!form.name.trim()){setError("Choose a sport and enter a team name.");return}
  setBusy(true);setError("");setNotice("");
  const payload={sport_id:form.sport_id,name:form.name.trim(),category:form.category.trim()||null,season:form.season.trim()||null,coach_name:form.coach_name.trim()||null};
  const result=editing?await supabase.from("teams").update(payload).eq("id",editing).select("id").maybeSingle():await supabase.from("teams").insert(payload).select("id").maybeSingle();
  if(result.error)setError(result.error.message);else if(!result.data)setError("No team change was saved. Confirm your active sport-admin assignment.");else{reset();setNotice(editing?"Team details updated.":"Team created.");await load()}
  setBusy(false);
 }
 async function archiveTeam(t){
  if(!sportAdmin||!supabase)return;
  setBusy(true);setError("");setNotice("");
  const {data,error}=await supabase.from("teams").update({is_active:!t.is_active}).eq("id",t.id).select("id").maybeSingle();
  if(error)setError(error.message);else if(!data)setError("No team status changed. Check your sport-admin assignment.");else{setNotice(t.is_active?"Team archived; its roster and history remain intact.":"Team restored.");await load()}
  setBusy(false);
 }
 function resetStaff(){setStaffEditing(null);setStaffPhotoFile(null);setStaffForm({sport_id:"",team_id:"",display_name:"",role_title:"",bio:"",display_order:"0",is_published:false});}
 function editStaffProfile(p){setStaffEditing(p.id);setStaffPhotoFile(null);setStaffForm({sport_id:p.sport_id,team_id:p.team_id||"",display_name:p.display_name,role_title:p.role_title,bio:p.bio||"",display_order:String(p.display_order??0),is_published:Boolean(p.is_published)});}
 async function saveStaffProfile(e){
  e.preventDefault();if(!sportAdmin||!supabase)return;
  if(!staffForm.sport_id||staffForm.display_name.trim().length<2||staffForm.role_title.trim().length<2){setError("Choose a sport and enter the staff member's name and role.");return;}
  if(staffPhotoFile){
   if(!["image/jpeg","image/png","image/webp"].includes(staffPhotoFile.type)){setError("Portraits must be JPG, PNG or WebP images.");return;}
   if(staffPhotoFile.size>5*1024*1024){setError("Portrait image must be 5 MB or smaller.");return;}
  }
  setBusy(true);setError("");setNotice("");
  const payload={sport_id:staffForm.sport_id,team_id:staffForm.team_id||null,display_name:staffForm.display_name.trim(),role_title:staffForm.role_title.trim(),bio:staffForm.bio.trim()||null,photo_url:null,display_order:Math.max(0,Math.min(9999,Number.parseInt(staffForm.display_order,10)||0)),is_published:Boolean(staffForm.is_published),updated_at:new Date().toISOString()};
  const result=staffEditing
   ?await supabase.from("team_staff_profiles").update(payload).eq("id",staffEditing).select("id,photo_path").maybeSingle()
   :await supabase.from("team_staff_profiles").insert({...payload,created_by:user?.id||null}).select("id,photo_path").maybeSingle();
  if(result.error){setError(result.error.message);setBusy(false);return;}
  if(!result.data){setError("No staff profile was saved. Confirm your active sport-admin assignment.");setBusy(false);return;}
  const savedId=result.data.id;
  if(staffPhotoFile){
   const ext=staffPhotoFile.type==="image/png"?"png":staffPhotoFile.type==="image/webp"?"webp":"jpg";
   const path=payload.sport_id+"/"+savedId+"/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+"."+ext;
   const {error:uploadError}=await supabase.storage.from("player-profile-photos").upload(path,staffPhotoFile,{cacheControl:"3600",contentType:staffPhotoFile.type,upsert:false});
   if(uploadError){
    setError("Staff profile saved, but the portrait upload failed: "+uploadError.message);
    await load();setStaffEditing(savedId);setBusy(false);return;
   }
   const {error:photoUpdateError}=await supabase.from("team_staff_profiles").update({photo_path:path,photo_url:null,updated_at:new Date().toISOString()}).eq("id",savedId);
   if(photoUpdateError){
    await supabase.storage.from("player-profile-photos").remove([path]);
    setError("Portrait uploaded but could not be linked to the profile: "+photoUpdateError.message);
    await load();setStaffEditing(savedId);setBusy(false);return;
   }
   if(result.data.photo_path&&result.data.photo_path!==path)await supabase.storage.from("player-profile-photos").remove([result.data.photo_path]);
  }
  resetStaff();setNotice(staffEditing?"Staff profile updated.":"Staff profile created.");await load();
  setBusy(false);
 }
 async function deleteStaffProfile(p){
  if(!sportAdmin||!supabase)return;
  if(!window.confirm("Delete this staff profile? This does not affect the staff member's private account or access."))return;
  setBusy(true);setError("");setNotice("");
  const {data,error}=await supabase.from("team_staff_profiles").delete().eq("id",p.id).select("id").maybeSingle();
  if(error)setError(error.message);else if(!data)setError("The profile was not deleted. Check your sport-admin assignment.");else{
   if(p.photo_path){const {error:photoError}=await supabase.storage.from("player-profile-photos").remove([p.photo_path]);if(photoError)setError("Profile deleted, but its portrait could not be removed: "+photoError.message);}
   if(!error)setNotice("Public staff profile deleted.");
   await load();
  }
  setBusy(false);
 }
 async function saveTeamLogo(e){
  e.preventDefault();if(!superAdmin||!supabase)return;
  const teamName=logoForm.team_name.trim(),logoUrl=logoForm.logo_url.trim();
  if(!teamName||!(logoUrl.startsWith("https://")||logoUrl.startsWith("http://"))){setError("Enter a team or institution name and a valid public logo URL.");return;}
  const key=teamName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const payload={team_key:key,team_name:teamName,aliases:logoForm.aliases.split(",").map(x=>x.trim()).filter(Boolean),logo_url:logoUrl,storage_path:logoUrl.includes("/institution-logos/")?decodeURIComponent(logoUrl.split("/institution-logos/")[1].split("?")[0]):null,source_bucket:"institution-logos",updated_by:user?.id||null,updated_at:new Date().toISOString()};
  setBusy(true);setError("");setNotice("");
  const result=logoEditing?await supabase.from("team_logo_registry").update(payload).eq("id",logoEditing).select("id").maybeSingle():await supabase.from("team_logo_registry").upsert(payload,{onConflict:"team_key"}).select("id").maybeSingle();
  if(result.error)setError(result.error.message);else if(!result.data)setError("No logo assignment was saved. Confirm super-admin access.");else{
   const teamNames=[teamName,...payload.aliases];
   const {error:teamImageError}=await supabase.from("teams").update({image_url:logoUrl}).in("name",teamNames);
   setLogoForm({team_name:"",aliases:"",logo_url:""});setLogoEditing(null);
   setNotice(teamImageError?"Logo mapping saved. Some team profile image fields could not be synchronised; fixtures use the central logo registry.":"Team logo assignment saved and synchronised to matching team records.");
   const {data}=await supabase.from("team_logo_registry").select("id,team_key,team_name,aliases,logo_url,storage_path").order("team_name");setLogoEntries(data||[]);
  }
  setBusy(false);
 }
 function editTeamLogo(entry){setLogoEditing(entry.id);setLogoForm({team_name:entry.team_name,aliases:(entry.aliases||[]).join(", "),logo_url:entry.logo_url});}
 async function deleteTeamLogo(entry){if(!superAdmin||!supabase)return;if(!window.confirm("Remove this team logo assignment? The original image in storage will not be deleted."))return;setBusy(true);const {error}=await supabase.from("team_logo_registry").delete().eq("id",entry.id);if(error)setError(error.message);else{setLogoEntries(old=>old.filter(x=>x.id!==entry.id));setNotice("Logo assignment removed. The stored image remains untouched.");}setBusy(false);}
 async function saveAssignment(e){
  e.preventDefault();if(!superAdmin||!supabase)return;
  if(!selectedStaff||!assignmentSport){setError("Choose a staff profile and sport.");return}
  if(assignmentRole!=="sport_admin"&&!assignmentTeam){setError("Choose a team for coach or team-manager access.");return}
  if(startsOn&&endsOn&&endsOn<startsOn){setError("The end date must be on or after the start date.");return}
  setBusy(true);setError("");setNotice("");
  const {error}=await supabase.from("sport_admin_assignments").insert({admin_profile_id:selectedStaff,sport_id:assignmentSport,team_id:assignmentRole==="sport_admin"?null:assignmentTeam,assignment_role:assignmentRole,starts_on:startsOn||null,ends_on:endsOn||null,is_active:true});
  if(error)setError(error.message);else{setSelectedStaff("");setAssignmentTeam("");setStartsOn("");setEndsOn("");setNotice("Staff assignment created.");await load()}
  setBusy(false);
 }
 async function toggleAssignment(a){
  if(!superAdmin||!supabase)return;
  setBusy(true);setError("");setNotice("");
  const {data,error}=await supabase.from("sport_admin_assignments").update({is_active:!a.is_active}).eq("id",a.id).select("id").maybeSingle();
  if(error)setError(error.message);else if(!data)setError("Assignment was not changed.");else{setNotice(a.is_active?"Staff assignment deactivated.":"Staff assignment reactivated.");await load()}
  setBusy(false);
 }
 if(!sportAdmin)return <><Header title="Team management access required" back/><main className="page"><Empty title="Restricted area" body="A sport administrator or super administrator role is required."/></main></>;
 const availableTeams=teams.filter(t=>t.sport_id===assignmentSport&&t.is_active);
 return <><Header title="Teams & staff" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · TEAM OPERATIONS</span><h1>Teams & staff.</h1><p>Create and maintain squads by sport, category and season. Staff access is assigned to a specific sport or team; Supabase Row Level Security remains authoritative.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="admin-notice">{notice}</p>}
  <Section title={editing?"Edit team":"Create a team"}>
   <form className="form-card" onSubmit={saveTeam}>
    <label>Sport<select required value={form.sport_id} onChange={e=>setForm({...form,sport_id:e.target.value})}><option value="">Choose sport</option>{sports.filter(s=>s.is_active).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label>Team / squad name<input required maxLength="120" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Men's First Team"/></label>
    <label>Category<input maxLength="80" value={form.category} onChange={e=>setForm({...form,category:e.target.value})} placeholder="Men, Women, U21, Open…"/></label>
    <label>Season<input maxLength="40" value={form.season} onChange={e=>setForm({...form,season:e.target.value})} placeholder="2026"/></label>
    <label>Coach display name (optional)<input maxLength="120" value={form.coach_name} onChange={e=>setForm({...form,coach_name:e.target.value})}/></label>
    <div className="review-actions"><button className="btn primary" disabled={busy}>{busy?"Saving…":editing?"Save team":"Create team"}</button>{editing&&<button type="button" onClick={reset}>Cancel</button>}</div>
   </form>
  </Section>
  {superAdmin&&<Section title="Team & institution logo assignments">
   <p className="muted">Assign one official image to a team, university or opponent. Use aliases to cover spelling variations (for example, “UFS Kovsies, UFS Shimlas”). This assignment is shared across fixtures and results. Images remain in the institution-logos bucket in the linked storage project.</p>
   <form className="form-card" onSubmit={saveTeamLogo}>
    <label>Team / institution name<input required maxLength="120" value={logoForm.team_name} onChange={e=>setLogoForm({...logoForm,team_name:e.target.value})} placeholder="e.g. University of Cape Town"/></label>
    <label>Other names / aliases<input maxLength="500" value={logoForm.aliases} onChange={e=>setLogoForm({...logoForm,aliases:e.target.value})} placeholder="Comma-separated: UCT, Ikeys"/></label>
    <label>Choose an existing bucket image<select value="" onChange={e=>{if(e.target.value)setLogoForm({...logoForm,logo_url:"https://catyedxfusffvbjfushb.supabase.co/storage/v1/object/public/institution-logos/"+encodeURIComponent(e.target.value).replace(/%2F/g,"/")})}}>
     <option value="">Select uploaded image…</option>
     {["A70D7989-3EFE-42A0-A04A-11921EF7C77E_L0_001-07_07_2026, 20_05_11.png","Canva - download.png","CUT New Logo w.png","CUT New Logo.png","cut-header-logo.PNG","cut-seal.PNG","D4C82A4A-DEEE-4D5C-A99C-321A87D06493.png","E6907A92-DCE1-4915-BF43-5C83894326E7_L0_001-13_09_2026, 15_48_24.jpeg","IMG_0347.png","IMG_1040.png","IMG_1442.jpeg","IMG_9520.png","NMU.png","NWU Eagles.png","NWU.png","SU Maties Sport.png","SU.png","UFS.png","UJ.png","UP-Tuks.png","Wits.png"].map(name=><option key={name} value={name}>{name}</option>)}
    </select></label>
    <label>Public logo URL<input required type="url" value={logoForm.logo_url} onChange={e=>setLogoForm({...logoForm,logo_url:e.target.value})} placeholder="https://…/institution-logos/logo.png"/></label>
    <div className="review-actions"><button className="btn primary" disabled={busy}>{busy?"Saving…":logoEditing?"Update logo assignment":"Save logo assignment"}</button>{logoEditing&&<button type="button" disabled={busy} onClick={()=>{setLogoEditing(null);setLogoForm({team_name:"",aliases:"",logo_url:""})}}>Cancel</button>}</div>
   </form>
   <div className="team-logo-admin-list">{logoEntries.map(entry=><article className="performance-record" key={entry.id}><div className="performance-record-head"><div className="team-logo-admin-item"><img src={entry.logo_url} alt="" onError={e=>{e.currentTarget.style.opacity=".25"}}/><span><b>{entry.team_name}</b><small>{(entry.aliases||[]).join(" · ")||"No aliases"}</small></span></div></div><small className="muted">{entry.storage_path||entry.logo_url}</small><div className="review-actions"><button type="button" disabled={busy} onClick={()=>editTeamLogo(entry)}>Edit</button><button type="button" disabled={busy} onClick={()=>deleteTeamLogo(entry)}>Remove assignment</button></div></article>)}</div>
  </Section>}
  <Section title="Team directory">{teams.length?teams.map(t=><article className="performance-record" key={t.id}><div className="performance-record-head"><div className="team-logo-admin-item"><TeamLogo name={t.name} logos={logoEntries} fallbackUrl={t.image_url} size={44}/><span><b>{t.name}</b><small>{t.sports?.name||"Sport"} · {t.category||"Category not set"} · {t.season||"Season not set"}</small></span></div><span className={"order-status "+(t.is_active?"is-paid":"")}>{t.is_active?"Active":"Archived"}</span></div>{t.coach_name&&<p className="muted">Coach: {t.coach_name}</p>}{teamTallies.filter(x=>x.team_id===t.id).map(x=><p className="muted" key={x.team_id}>{x.competition_name||"Competition"} · {x.matches_listed} matches listed · {x.completed_matches} completed · {x.wins} W / {x.draws} D / {x.losses} L{x.undated_match_records? " · "+x.undated_match_records+" undated archive record(s)":""}</p>)}<div className="review-actions"><button type="button" disabled={busy} onClick={()=>edit(t)}>Edit</button><button type="button" disabled={busy} onClick={()=>archiveTeam(t)}>{t.is_active?"Archive team":"Restore team"}</button></div></article>):<Empty title={busy?"Loading teams":"No teams created"} body="Create the first squad above. Existing athlete and fixture records are preserved when a team is archived."/>}</Section>
  <Section title={staffEditing?"Edit public staff profile":"Public staff profiles"}>
   <p className="muted">Publish approved names, roles, biographies and portraits. Images are stored in CUT Sport media storage; private email addresses, phone numbers and student details are never included in this public directory.</p>
   <form className="form-card" onSubmit={saveStaffProfile}>
    <label>Sport<select required value={staffForm.sport_id} onChange={e=>setStaffForm({...staffForm,sport_id:e.target.value,team_id:""})}><option value="">Choose sport</option>{sports.filter(x=>x.is_active).map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
    <label>Team (optional)<select value={staffForm.team_id} onChange={e=>setStaffForm({...staffForm,team_id:e.target.value})}><option value="">Sport-wide / all teams</option>{teams.filter(x=>x.sport_id===staffForm.sport_id).map(x=><option key={x.id} value={x.id}>{x.name}{x.category?" · "+x.category:""}</option>)}</select></label>
    <label>Display name<input required minLength={2} maxLength={120} value={staffForm.display_name} onChange={e=>setStaffForm({...staffForm,display_name:e.target.value})} placeholder="Full name"/></label>
    <label>Role / position<input required minLength={2} maxLength={100} value={staffForm.role_title} onChange={e=>setStaffForm({...staffForm,role_title:e.target.value})} placeholder="Head Coach, Team Manager, Analyst…"/></label>
    <label>Biography<textarea maxLength={1200} rows={3} value={staffForm.bio} onChange={e=>setStaffForm({...staffForm,bio:e.target.value})} placeholder="Short public biography (optional)"/></label>
    <label>Portrait image (JPG, PNG or WebP · max 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setStaffPhotoFile(e.target.files?.[0]||null)}/></label>
    {staffPhotoFile&&<small className="muted">Selected: {staffPhotoFile.name}</small>}
    <label>Display order<input type="number" min="0" max="9999" value={staffForm.display_order} onChange={e=>setStaffForm({...staffForm,display_order:e.target.value})}/></label>
    <label className="check-row"><input type="checkbox" checked={staffForm.is_published} onChange={e=>setStaffForm({...staffForm,is_published:e.target.checked})}/> Publish this profile in the public directory</label>
    <div className="review-actions"><button className="btn primary" disabled={busy}>{busy?"Saving…":staffEditing?"Save staff profile":"Create staff profile"}</button>{staffEditing&&<button type="button" disabled={busy} onClick={resetStaff}>Cancel</button>}</div>
   </form>
   <Section title={"Published and draft profiles · "+staffProfiles.length}>{staffProfiles.length?staffProfiles.map(p=><article className="performance-record" key={p.id}><div className="performance-record-head"><div>{p.photo_path&&<img src={supabase.storage.from("player-profile-photos").getPublicUrl(p.photo_path).data.publicUrl} alt="" style={{width:56,height:56,objectFit:"cover",borderRadius:10,marginBottom:8}}/>}<b>{p.display_name}</b><small>{p.role_title} · {p.sports?.name||"Sport"}{p.teams?.name?" · "+p.teams.name:" · Sport-wide"}</small></div><span className={"order-status "+(p.is_published?"is-paid":"")}>{p.is_published?"Published":"Draft"}</span></div>{p.bio&&<p className="muted">{p.bio}</p>}<div className="review-actions"><button type="button" disabled={busy} onClick={()=>editStaffProfile(p)}>Edit</button><button type="button" disabled={busy} onClick={()=>deleteStaffProfile(p)}>Delete</button></div></article>):<Empty title="No public staff profiles yet" body="Create the first verified coaching or technical staff profile above."/>}</Section>
  </Section>
  {superAdmin&&<Section title="Staff assignments">
   <p className="muted">Only existing CUT Sport staff profiles are eligible. Sport administrators receive full-sport management; coaches and team managers receive team-level access.</p>
   <form className="form-card" onSubmit={saveAssignment}>
    <label>Staff member<select required value={selectedStaff} onChange={e=>setSelectedStaff(e.target.value)}><option value="">Choose staff profile</option>{staff.filter(s=>s.employment_status==="active").map(s=><option key={s.id} value={s.id}>{s.profile?.full_name||s.profile?.email||s.id} · {s.job_title}</option>)}</select></label>
    <label>Sport<select required value={assignmentSport} onChange={e=>{setAssignmentSport(e.target.value);setAssignmentTeam("")}}><option value="">Choose sport</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label>Assignment role<select value={assignmentRole} onChange={e=>setAssignmentRole(e.target.value)}><option value="coach">Coach</option><option value="team_manager">Team manager</option><option value="sport_admin">Sport administrator</option></select></label>
    {assignmentRole!=="sport_admin"&&<label>Team<select required value={assignmentTeam} onChange={e=>setAssignmentTeam(e.target.value)}><option value="">Choose team</option>{availableTeams.map(t=><option key={t.id} value={t.id}>{t.name}{t.category?" · "+t.category:""}</option>)}</select></label>}
    <label>Starts on (optional)<input type="date" value={startsOn} onChange={e=>setStartsOn(e.target.value)}/></label>
    <label>Ends on (optional)<input type="date" min={startsOn||undefined} value={endsOn} onChange={e=>setEndsOn(e.target.value)}/></label>
    <button className="btn primary" disabled={busy||!staff.length}>{busy?"Saving…":"Assign staff access"}</button>
   </form>
   <Section title="Current and historical assignments">{assignments.length?assignments.map(a=><article className="performance-record" key={a.id}><div className="performance-record-head"><div><b>{a.person?.full_name||a.person?.email||"Staff profile"}</b><small>{sports.find(s=>s.id===a.sport_id)?.name||"Sport"} · {a.assignment_role.replaceAll("_"," ")}{a.team_id?" · "+(teams.find(t=>t.id===a.team_id)?.name||"Team"):" · All teams"}</small></div><span className={"order-status "+(a.is_active?"is-paid":"")}>{a.is_active?"Active":"Inactive"}</span></div><small>{a.starts_on||"No start date"} → {a.ends_on||"No end date"}</small><div className="review-actions"><button type="button" disabled={busy} onClick={()=>toggleAssignment(a)}>{a.is_active?"Deactivate":"Reactivate"}</button></div></article>):<Empty title="No staff assignments" body="Staff access assignments will be listed here once created."/>}</Section>
  </Section>}
  <p className="muted">Team archival is non-destructive. Staff access changes are restricted to super administrators and use the existing assignment security policies.</p>
 </main></>;
}

function AdminRosters({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach","team_manager"].includes(r));
 const [teams,setTeams]=useState([]),[selectedTeam,setSelectedTeam]=useState(""),[fixtures,setFixtures]=useState([]),[selectedFixture,setSelectedFixture]=useState("");
 const [members,setMembers]=useState([]),[athletes,setAthletes]=useState([]),[selectedSquadIds,setSelectedSquadIds]=useState([]),[fixtureAvailability,setFixtureAvailability]=useState({loading:false,seasonFound:false,members:[],records:[],message:""});
 const [athleteId,setAthleteId]=useState(""),[position,setPosition]=useState(""),[number,setNumber]=useState("");
 const [editing,setEditing]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function loadTeams(){
  if(!supabase||!allowed)return;
  const {data,error}=await supabase.from("teams").select("id,name,sport_id,category,season,coach_name,sports(name)").eq("is_active",true).order("name");
  if(error){setError(error.message);return}
  const allTeams=data||[];
  if(roles.includes("super_admin")){
   setTeams(allTeams);
   setSelectedTeam(current=>allTeams.some(team=>team.id===current)?current:(allTeams[0]?.id||""));
   return;
  }
  if(!user?.id){setTeams([]);setSelectedTeam("");return;}
  const {data:assignments,error:assignmentError}=await supabase.from("sport_admin_assignments")
   .select("sport_id,team_id,assignment_role,starts_on,ends_on")
   .eq("admin_profile_id",user.id).eq("is_active",true);
  if(assignmentError){setTeams([]);setSelectedTeam("");setError(assignmentError.message);return;}
  const today=localDateKey();
  const visible=allTeams.filter(team=>(assignments||[]).some(assignment=>{
   const dateActive=(!assignment.starts_on||assignment.starts_on<=today)&&(!assignment.ends_on||assignment.ends_on>=today);
   const sportScope=roles.includes("sport_admin")&&assignment.assignment_role==="sport_admin"&&assignment.sport_id===team.sport_id&&!assignment.team_id;
   const teamScope=assignment.team_id===team.id&&["coach","team_manager"].includes(assignment.assignment_role);
   return dateActive&&(sportScope||teamScope);
  }));
  setTeams(visible);
  setSelectedTeam(current=>visible.some(team=>team.id===current)?current:(visible[0]?.id||""));
 }
 async function loadRoster(teamId=selectedTeam){
  if(!supabase||!teamId){setMembers([]);return}
  const {data,error}=await supabase.from("athlete_team_memberships").select("id,athlete_id,team_id,sport_id,position,squad_number,is_active,joined_at,left_at,athletes(id,full_name,preferred_name,approval_status,profile_visibility,player_profile_id),sports(name),teams(name)").eq("team_id",teamId).order("is_active",{ascending:false}).order("joined_at",{ascending:false});
  if(error){setError(error.message);return}
  setMembers(data||[]);
  setSelectedSquadIds((data||[]).filter(m=>m.is_active&&m.athletes?.approval_status==="approved").map(m=>m.id));
  setEditing(Object.fromEntries((data||[]).map(m=>[m.id,{position:m.position||"",squad_number:m.squad_number??""}])));
 }
 async function loadAthletes(){
  if(!supabase||!allowed)return;
  const {data,error}=await supabase.from("athletes").select("id,full_name,preferred_name,approval_status").eq("approval_status","approved").order("full_name");
  if(error)setError(error.message);else setAthletes(data||[]);
 }
 useEffect(()=>{loadTeams();loadAthletes()},[allowed]);
 useEffect(()=>{
  let active=true;
  async function loadTeamFixtures(){
   setFixtures([]);setSelectedFixture("");
   if(!supabase||!selectedTeam)return;
   const {data,error}=await supabase.from("fixtures").select("id,opponent,venue,starts_at,status,competitions(name)").eq("team_id",selectedTeam).order("starts_at",{ascending:true}).limit(100);
   if(!active)return;
   if(error){setError("Unable to load team fixtures: "+error.message);return;}
   const available=(data||[]).filter(x=>x.status!=="cancelled");
   setFixtures(available);
  }
  loadTeamFixtures();
  return()=>{active=false};
 },[selectedTeam]);
 useEffect(()=>{if(selectedTeam)loadRoster(selectedTeam);else setMembers([])},[selectedTeam]);
 useEffect(()=>{let active=true;async function loadFixtureAvailability(){if(!selectedTeam||!selectedFixture){setFixtureAvailability({loading:false,seasonFound:false,members:[],records:[],message:"Select a fixture to check date-specific availability."});return;}setFixtureAvailability({loading:true,seasonFound:false,members:[],records:[],message:"Checking staff-only availability records…"});const fixture=fixtures.find(x=>x.id===selectedFixture);if(!fixture?.starts_at){if(active)setFixtureAvailability({loading:false,seasonFound:false,members:[],records:[],message:"The selected fixture has no confirmed date; availability cannot be checked."});return;}const matchDate=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(fixture.starts_at));const {data:seasonRows,error:seasonError}=await supabase.from("team_hub_seasons").select("id,season_label,status,starts_on,ends_on,team_id,sport_id").eq("team_id",selectedTeam).order("starts_on",{ascending:false}).limit(30);if(!active)return;if(seasonError){setFixtureAvailability({loading:false,seasonFound:false,members:[],records:[],message:"Availability could not be verified for this fixture. "+seasonError.message});return;}const matchingSeason=(seasonRows||[]).filter(x=>x.status!=="draft"&&(!x.starts_on||x.starts_on<=matchDate)&&(!x.ends_on||x.ends_on>=matchDate)).sort((a,b)=>String(b.starts_on||"").localeCompare(String(a.starts_on||"")))[0];if(!matchingSeason){setFixtureAvailability({loading:false,seasonFound:false,members:[],records:[],message:"No Team Hub season covers "+matchDate+". Availability is not verified; check the season setup before confirming this team sheet."});return;}const {data:seasonRoster,error:rosterError}=await supabase.from("team_hub_season_members").select("id,athlete_id,player_profile_id,player_name,membership_status").eq("season_id",matchingSeason.id).in("membership_status",["selected","retained"]);if(!active)return;if(rosterError){setFixtureAvailability({loading:false,seasonFound:true,members:[],records:[],message:"The season roster could not be checked. "+rosterError.message});return;}const memberIds=(seasonRoster||[]).map(x=>x.id);let records=[];if(memberIds.length){const {data:availabilityRows,error:availabilityError}=await supabase.from("team_hub_player_availability").select("id,season_member_id,status,effective_from,expected_return_on,created_at").eq("season_id",matchingSeason.id).in("season_member_id",memberIds).lte("effective_from",matchDate).order("effective_from",{ascending:false}).order("created_at",{ascending:false}).limit(1000);if(!active)return;if(availabilityError){setFixtureAvailability({loading:false,seasonFound:true,members:seasonRoster||[],records:[],message:"Staff availability records are not accessible for this fixture. "+availabilityError.message});return;}records=availabilityRows||[];}if(active)setFixtureAvailability({loading:false,seasonFound:true,members:seasonRoster||[],records,message:"Availability checked against "+matchingSeason.season_label+" for "+matchDate+"."});}loadFixtureAvailability();return()=>{active=false};},[selectedTeam,selectedFixture,fixtures]);
 const team=teams.find(t=>t.id===selectedTeam);
 const activeApprovedMembers=members.filter(m=>m.is_active&&m.athletes?.approval_status==="approved");
 const getMatchAvailability=m=>{const seasonMember=fixtureAvailability.members.find(x=>x.athlete_id===m.athlete_id||(x.player_profile_id&&x.player_profile_id===m.athletes?.player_profile_id));if(!seasonMember)return {status:"not_recorded",expected_return_on:null};const record=fixtureAvailability.records.find(x=>x.season_member_id===seasonMember.id);return record?{status:record.status,expected_return_on:record.expected_return_on}:{status:"not_recorded",expected_return_on:null};};
 const matchUnavailableMembers=selectedFixture&&fixtureAvailability.seasonFound?activeApprovedMembers.filter(m=>getMatchAvailability(m).status==="unavailable"):[];
 const matchCautionMembers=selectedFixture&&fixtureAvailability.seasonFound?activeApprovedMembers.filter(m=>["modified_training","returning_to_training"].includes(getMatchAvailability(m).status)):[];
 const missingPositionMembers=activeApprovedMembers.filter(m=>!(m.position||"").trim());
 const numberedMembers=activeApprovedMembers.filter(m=>m.squad_number!==null&&m.squad_number!==undefined);
 const numberCounts=numberedMembers.reduce((acc,m)=>({...acc,[m.squad_number]:(acc[m.squad_number]||0)+1}),{});
 const duplicateNumbers=Object.entries(numberCounts).filter(([,count])=>count>1).map(([number])=>number);
 const rosterReadiness={active:members.filter(m=>m.is_active).length,approved:activeApprovedMembers.length,unapproved:members.filter(m=>m.is_active&&m.athletes?.approval_status!=="approved").length,missingPosition:missingPositionMembers.length,duplicateNumbers:duplicateNumbers.length};
 const escapeSheet=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function generateFinalTeamSheet(){
  const selectedMembers=activeApprovedMembers.filter(m=>selectedSquadIds.includes(m.id)&&(!selectedFixture||!fixtureAvailability.seasonFound||getMatchAvailability(m).status!=="unavailable"));
  if(!team||!selectedMembers.length)return;
  const ordered=[...selectedMembers].sort((a,b)=>{
   const an=a.squad_number===null||a.squad_number===undefined?10000:Number(a.squad_number),bn=b.squad_number===null||b.squad_number===undefined?10000:Number(b.squad_number);
   return an-bn||String(a.athletes?.full_name||"").localeCompare(String(b.athletes?.full_name||""));
  });
  const rows=ordered.map((m,index)=>"<tr><td>"+(m.squad_number===null||m.squad_number===undefined?"—":escapeSheet(m.squad_number))+"</td><td>"+(index+1)+"</td><td>"+escapeSheet(m.athletes?.full_name||"Athlete record")+"</td><td>"+escapeSheet(m.position||"Not recorded")+"</td></tr>").join("");
  const warnings=[];
  if(rosterReadiness.unapproved)warnings.push(rosterReadiness.unapproved+" active membership(s) excluded because the athlete profile is not approved.");
  if(rosterReadiness.missingPosition)warnings.push(rosterReadiness.missingPosition+" approved squad member(s) have no position/event recorded.");
  if(rosterReadiness.duplicateNumbers)warnings.push("Duplicate squad number(s): "+duplicateNumbers.join(", ")+".");
  if(selectedFixture&&!fixtureAvailability.seasonFound)warnings.push("Player availability could not be verified for this fixture: "+(fixtureAvailability.message||"No matching season roster."));
  if(selectedFixture&&fixtureAvailability.seasonFound&&matchUnavailableMembers.length)warnings.push(matchUnavailableMembers.length+" player(s) marked unavailable on the fixture date were excluded from the printable squad.");
  const selectedCautionCount=selectedMembers.filter(m=>["modified_training","returning_to_training"].includes(getMatchAvailability(m).status)).length;
  if(selectedFixture&&selectedCautionCount)warnings.push(selectedCautionCount+" selected player(s) have modified-training or returning-to-training status; coach review is required.");
  const fixture=fixtures.find(x=>x.id===selectedFixture);
  const fixtureDetails=fixture?"<p><b>Match:</b> "+escapeSheet(team.name)+" vs "+escapeSheet(fixture.opponent||"Opponent TBC")+" · "+escapeSheet(dateTimeLabel(fixture.starts_at))+" · "+escapeSheet(fixture.venue||"Venue TBC")+(fixture.competitions?.name?" · "+escapeSheet(fixture.competitions.name):"")+"</p>":"<p><b>Match details:</b> To be confirmed</p>";
  const content="<p><b>"+escapeSheet(team.sports?.name||"Sport")+" · "+escapeSheet(team.category||"Squad")+"</b> · "+escapeSheet(team.season||"Season not specified")+"</p>"+fixtureDetails+"<p>Coach: "+escapeSheet(team.coach_name||"Not recorded")+" · Coach-selected match-day squad: "+ordered.length+"</p>"+(warnings.length?"<div style='border:1px solid #d99b36;padding:10px;background:#fff8e8'><b>Readiness notes</b><ul>"+warnings.map(x=>"<li>"+escapeSheet(x)+"</li>").join("")+"</ul></div>":"<p><b>Readiness:</b> No missing positions or duplicate squad numbers detected in the included records.</p>")+"<h2>Confirmed team sheet</h2><table><thead><tr><th>Squad no.</th><th>#</th><th>Athlete</th><th>Position / event</th></tr></thead><tbody>"+rows+"</tbody></table><p style='margin-top:28px'>Team manager: __________________________ &nbsp;&nbsp; Coach: __________________________</p><p>Authorised sign-off: __________________________ &nbsp;&nbsp; Date: __________________</p>";
  openCutPrintableReport(team.name+" — Final Team Sheet","CONFIRMED SQUAD · "+(team.sports?.name||"CUT Sport"),content,false,{report_type:"team_sheet",scope_label:team.name});
 }
 async function addAthlete(e){
  e.preventDefault();if(!user?.id||!team||!athleteId||busy)return;
  setBusy(true);setError("");setNotice("");
  const existing=members.find(m=>m.athlete_id===athleteId);
  const values={position:position.trim()||null,squad_number:number===""?null:Number(number)};
  if(values.squad_number!==null&&(!Number.isInteger(values.squad_number)||values.squad_number<0||values.squad_number>999)){setError("Squad number must be a whole number from 0 to 999.");setBusy(false);return}
  let result;
  if(existing)result=await supabase.from("athlete_team_memberships").update({...values,is_active:true,left_at:null,joined_at:existing.is_active?existing.joined_at:localDateKey(),updated_at:new Date().toISOString()}).eq("id",existing.id).select("id").maybeSingle();
  else result=await supabase.from("athlete_team_memberships").insert({athlete_id:athleteId,team_id:team.id,sport_id:team.sport_id,created_by:user.id,...values}).select("id").maybeSingle();
  if(result.error)setError(result.error.message);
  else if(!result.data)setError("No roster change was made. Confirm that you have management permission for this team.");
  else{setAthleteId("");setPosition("");setNumber("");setNotice("Athlete added to "+team.name+".");await loadRoster(team.id)}
  setBusy(false);
 }
 async function saveMember(m){
  const value=editing[m.id]||{};
  const squad=value.squad_number===""?null:Number(value.squad_number);
  if(squad!==null&&(!Number.isInteger(squad)||squad<0||squad>999)){setError("Squad number must be a whole number from 0 to 999.");return}
  if((value.position||"").trim().length>120){setError("Position must be 120 characters or fewer.");return}
  setBusy(true);setError("");setNotice("");
  const {data,error}=await supabase.from("athlete_team_memberships").update({position:(value.position||"").trim()||null,squad_number:squad,updated_at:new Date().toISOString()}).eq("id",m.id).select("id").maybeSingle();
  if(error)setError(error.message);else if(!data)setError("Membership was not updated. Check team-level permissions.");else{setNotice("Roster details saved.");await loadRoster()}
  setBusy(false);
 }
 async function endMember(m){
  if(!window.confirm("End this athlete's membership of "+(team?.name||"this team")+"? The membership history will be kept."))return;
  setBusy(true);setError("");setNotice("");
  const {data,error}=await supabase.from("athlete_team_memberships").update({is_active:false,left_at:localDateKey(),updated_at:new Date().toISOString()}).eq("id",m.id).eq("is_active",true).select("id").maybeSingle();
  if(error)setError(error.message);else if(!data)setError("Membership was not changed. Check team-level permissions.");else{setNotice("Membership ended; its history has been retained.");await loadRoster()}
  setBusy(false);
 }
 if(!allowed)return <><Header title="Roster access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator, coach or team manager role is required."/></main></>;
 return <><Header title="Team roster management" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">SQUAD MANAGEMENT</span><h1>Team rosters.</h1><p>View and maintain athlete lists by team. Memberships are managed independently, so an athlete can represent multiple CUT sport codes.</p><Link className="btn secondary" to="/admin/team-seasons">Manage season squads & team hubs</Link></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="admin-notice">{notice}</p>}
  <div className="form-card"><label>Select team<select value={selectedTeam} onChange={e=>setSelectedTeam(e.target.value)}><option value="">Choose an active team</option>{teams.map(t=><option key={t.id} value={t.id}>{t.sports?.name||"Sport"} · {t.name}{t.category?" · "+t.category:""}</option>)}</select></label>
   {team&&<p className="muted">{team.season||"Current squad"}{team.coach_name?" · Coach: "+team.coach_name:""} · {members.filter(m=>m.is_active).length} active athlete(s)</p>}
  </div>
  {team&&<Section title="Add athlete to this squad"><form className="form-card" onSubmit={addAthlete}>
   <label>Approved athlete<select required value={athleteId} onChange={e=>setAthleteId(e.target.value)}><option value="">Choose athlete</option>{athletes.filter(a=>!members.some(m=>m.athlete_id===a.id&&m.is_active)).map(a=><option key={a.id} value={a.id}>{a.preferred_name||a.full_name}</option>)}</select></label>
   <label>Position / event<input maxLength="120" value={position} onChange={e=>setPosition(e.target.value)}/></label>
   <label>Squad number<input type="number" min="0" max="999" step="1" value={number} onChange={e=>setNumber(e.target.value)}/></label>
   <button className="btn primary" disabled={busy||!athleteId}>{busy?"Saving…":"Add to roster"}</button>
  </form></Section>}
  {team&&<Section title="Squad readiness & final team sheet">
   <label>Match fixture (optional)<select value={selectedFixture} onChange={e=>setSelectedFixture(e.target.value)}><option value="">No fixture selected / details TBC</option>{fixtures.map(f=><option key={f.id} value={f.id}>{dateTimeLabel(f.starts_at)} · {team.name} vs {f.opponent||"Opponent TBC"}{f.venue?" · "+f.venue:""}</option>)}</select></label>
   <div className="admin-stats">
    <div><b>{rosterReadiness.active}</b><small>Active memberships</small></div>
    <div><b>{rosterReadiness.approved}</b><small>Approved players included</small></div>
    <div><b>{rosterReadiness.unapproved}</b><small>Unapproved profiles excluded</small></div>
    <div><b>{rosterReadiness.missingPosition}</b><small>Missing positions</small></div>
    <div><b>{rosterReadiness.duplicateNumbers.length}</b><small>Duplicate squad numbers</small></div>
   </div>
   <p className="muted">The printable sheet includes only active memberships linked to approved athlete profiles. Inactive and unapproved records are excluded. Missing positions and duplicate squad numbers are disclosed on the sheet.</p>
   {rosterReadiness.unapproved>0&&<p className="form-error">{rosterReadiness.unapproved} active membership(s) are excluded until the athlete profiles are approved.</p>}
   {rosterReadiness.duplicateNumbers.length>0&&<p className="form-error">Duplicate squad numbers detected: {duplicateNumbers.join(", ")}. Correct these before official distribution.</p>}
   {rosterReadiness.missingPosition>0&&<p className="muted">{rosterReadiness.missingPosition} included player(s) need a position/event recorded.</p>}
   <div className="form-card"><h3>Choose the match-day squad</h3><p className="muted">Select the approved, active players you intend to name. Permanent team memberships are not changed.</p>{selectedFixture&&<p className={fixtureAvailability.seasonFound?"admin-notice":"form-error"} role="status">{fixtureAvailability.loading?"Checking availability…":fixtureAvailability.message}</p>}{selectedFixture&&fixtureAvailability.seasonFound&&<p className="muted">Unavailable: {matchUnavailableMembers.length} · Coach review required: {matchCautionMembers.length} · No recorded status: {activeApprovedMembers.filter(m=>getMatchAvailability(m).status==="not_recorded").length}</p>}<div className="review-actions"><button type="button" className="btn secondary" disabled={!activeApprovedMembers.length||fixtureAvailability.loading} onClick={()=>setSelectedSquadIds(activeApprovedMembers.filter(m=>!selectedFixture||!fixtureAvailability.seasonFound||getMatchAvailability(m).status!=="unavailable").map(m=>m.id))}>Select all eligible</button><button type="button" className="btn secondary" disabled={!selectedSquadIds.length} onClick={()=>setSelectedSquadIds([])}>Clear selection</button></div>{activeApprovedMembers.map(m=>{const availability=selectedFixture&&fixtureAvailability.seasonFound?getMatchAvailability(m):{status:"not_checked"};const blocked=availability.status==="unavailable";const caution=["modified_training","returning_to_training"].includes(availability.status);const label=availability.status==="available"?"Available":availability.status==="unavailable"?"Unavailable":availability.status==="modified_training"?"Modified training":availability.status==="returning_to_training"?"Returning to training":availability.status==="not_recorded"?"No status recorded":"Not checked";return <label key={m.id} className="checkbox-row"><input type="checkbox" checked={selectedSquadIds.includes(m.id)&&!blocked} disabled={blocked||fixtureAvailability.loading} onChange={e=>setSelectedSquadIds(ids=>e.target.checked?[...ids,m.id]:ids.filter(id=>id!==m.id))}/><span>{m.athletes?.preferred_name||m.athletes?.full_name||"Athlete record"}{m.squad_number!==null&&m.squad_number!==undefined?" · #"+m.squad_number:""}{m.position?" · "+m.position:""}{selectedFixture?" · "+label:""}{blocked?" — excluded from selection":caution?" — coach review required":""}</span></label>})}<p className="muted">{selectedSquadIds.filter(id=>activeApprovedMembers.some(m=>m.id===id)&&(!selectedFixture||!fixtureAvailability.seasonFound||getMatchAvailability(activeApprovedMembers.find(m=>m.id===id)).status!=="unavailable")).length} selected of {activeApprovedMembers.length} approved, active roster members.</p></div><button type="button" className="btn primary" disabled={!activeApprovedMembers.some(m=>selectedSquadIds.includes(m.id)&&(!selectedFixture||!fixtureAvailability.seasonFound||getMatchAvailability(m).status!=="unavailable"))||busy||fixtureAvailability.loading} onClick={generateFinalTeamSheet}>Generate selected team sheet · Print / Save PDF</button>
  </Section>}
  <Section title={team?"Squad members · "+team.name:"Squad members"}>
   {members.length?members.map(m=><article className="performance-record" key={m.id}>
    <div className="performance-record-head"><div><b>{m.athletes?.preferred_name||m.athletes?.full_name||"Athlete record"}</b><small>{m.sports?.name||"Sport"} · {m.athletes?.approval_status||"Profile status unavailable"} · Joined {dateLabel(m.joined_at)}</small></div><span className={"order-status "+(m.is_active?"is-paid":"")}>{m.is_active?"Active":"Inactive"}</span></div>
    {m.is_active?<><label>Position / event<input maxLength="120" value={editing[m.id]?.position??""} onChange={e=>setEditing(v=>({...v,[m.id]:{...v[m.id],position:e.target.value}}))}/></label><label>Squad number<input type="number" min="0" max="999" step="1" value={editing[m.id]?.squad_number??""} onChange={e=>setEditing(v=>({...v,[m.id]:{...v[m.id],squad_number:e.target.value}}))}/></label><div className="review-actions"><button type="button" className="btn secondary" disabled={busy} onClick={()=>saveMember(m)}>Save details</button><button type="button" disabled={busy} onClick={()=>endMember(m)}>End membership</button></div></>:<p className="muted">Membership ended {m.left_at?dateLabel(m.left_at):"on an unspecified date"}. Historical record retained.</p>}
   </article>):<Empty title="No athletes in this roster" body="Add approved athlete profiles to build this team's squad. You will only be able to save changes where your team assignment permits it."/>}
  </Section>
  <p className="muted">Need to create or approve an athlete profile? <Link to="/admin/athletes">Open Athlete Management</Link>.</p>
 </main></>;
}


function AdminPlayerProfiles({roles=[],user}) {
 const allowed=roles.includes("super_admin");
 const [profiles,setProfiles]=useState([]);
 const [search,setSearch]=useState("");
 const [name,setName]=useState("");
 const [file,setFile]=useState(null);
 const [batchFiles,setBatchFiles]=useState([]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [batchResults,setBatchResults]=useState([]);
 const [editingDetailsProfile,setEditingDetailsProfile]=useState(null);
 const [adminDetails,setAdminDetails]=useState({bio:"",instagram_handle:"",tiktok_handle:"",facebook_handle:""});
 const [detailsBusy,setDetailsBusy]=useState(false);
 async function load(){
  if(!allowed||!supabase)return;
  const {data,error}=await supabase.from("player_profiles").select("id,full_name,display_name,photo_path,photo_approved_at,created_at").order("full_name").limit(500);
  if(error)setError(error.message);else setProfiles(data||[]);
 }
 useEffect(()=>{load()},[allowed]);
 function validImage(f){return ["image/jpeg","image/png","image/webp"].includes(f.type)&&f.size<=5*1024*1024;}
 async function findOrCreateProfile(clean){
  const found=await supabase.from("player_profiles").select("id,full_name,photo_path").ilike("full_name",clean).limit(2);
  if(found.error)throw new Error(found.error.message);
  if((found.data||[]).length>1)throw new Error("Duplicate profile names need manual review.");
  if(found.data?.length)return found.data[0];
  const created=await supabase.from("player_profiles").insert({full_name:clean,display_name:clean}).select("id,full_name,photo_path").single();
  if(created.error)throw new Error(created.error.message);
  return created.data;
 }
 async function uploadToProfile(profile,f){
  if(profile.photo_path)throw new Error("A photo is already linked; existing photos are protected.");
  const ext=f.type==="image/png"?"png":f.type==="image/webp"?"webp":"jpg";
  const path="imports/"+profile.id+"/"+crypto.randomUUID()+"."+ext;
  const uploaded=await supabase.storage.from("player-profile-photos").upload(path,f,{contentType:f.type,cacheControl:"3600",upsert:false});
  if(uploaded.error)throw new Error(uploaded.error.message);
  const saved=await supabase.from("player_profiles").update({photo_path:path,updated_at:new Date().toISOString()}).eq("id",profile.id).is("photo_path",null).select("id").maybeSingle();
  if(saved.error||!saved.data)throw new Error("Photo uploaded but profile linking was not confirmed. Stored file: "+path);
 }
 async function saveOne(e){
  e.preventDefault();
  if(!allowed||!user?.id||!supabase||busy)return;
  const clean=name.trim().replace(/\s+/g," ");
  if(clean.length<2){setError("Enter the player's full name.");return;}
  if(file&&!validImage(file)){setError("Choose a JPG, PNG or WebP image no larger than 5 MB.");return;}
  setBusy(true);setError("");setNotice("");
  try{
   const profile=await findOrCreateProfile(clean);
   if(file)await uploadToProfile(profile,file);
   setName("");setFile(null);
   const input=document.getElementById("cut-player-profile-photo");if(input)input.value="";
   setNotice((file?"Profile and photo saved: ":"Profile saved: ")+profile.full_name+". No sport or team has been assigned. "+(file?"Photo approval is still required.":""));
   await load();
  }catch(err){setError(err.message||"Could not save this player profile.");}
  setBusy(false);
 }
 async function linkStoredPhotos(){
  if(!allowed||!user?.id||!supabase||busy)return;
  setBusy(true);setError("");setNotice("");setBatchResults([]);
  // Exact filename-to-profile matches are safe to link automatically.
  // These three spelling variants were explicitly confirmed by the CUT Sport owner.
  const approvedAliases=new Map([
   ["boeletsang rankadi","Boeletsane Rankadi"],
   ["job maswabathi","Job Mashwabathi"],
   ["siseko faku","Seseko Faku"]
  ]);
  try{
   const [listed,profilesResult]=await Promise.all([
    supabase.storage.from("player-profile-photos").list("",{limit:1000}),
    supabase.from("player_profiles").select("id,full_name,photo_path").limit(1000)
   ]);
   if(listed.error)throw new Error(listed.error.message);
   if(profilesResult.error)throw new Error(profilesResult.error.message);
   const candidates=profilesResult.data||[];
   const outcomes=[];
   for(const file of listed.data||[]){
    if(!file.name||file.name.startsWith(".")||!/\.(jpe?g|png|webp)$/i.test(file.name))continue;
    const base=file.name.replace(/\.[^.]+$/,"").trim().toLocaleLowerCase();
    const targetName=approvedAliases.get(base)||base;
    const matches=candidates.filter(p=>String(p.full_name||"").trim().toLocaleLowerCase()===targetName.toLocaleLowerCase());
    if(matches.length!==1){outcomes.push({file:file.name,ok:false,message:matches.length?"Duplicate profile names; skipped for manual review.":"No exact player profile match; skipped."});continue;}
    const profile=matches[0];
    if(profile.photo_path){outcomes.push({file:file.name,ok:false,message:profile.full_name+" already has a linked photo; left unchanged."});continue;}
    const saved=await supabase.from("player_profiles").update({photo_path:file.name,updated_at:new Date().toISOString()}).eq("id",profile.id).is("photo_path",null).select("id,photo_path").maybeSingle();
    if(saved.error||!saved.data||saved.data.photo_path!==file.name){outcomes.push({file:file.name,ok:false,message:saved.error?.message||"Profile link was not confirmed by a read-back."});continue;}
    outcomes.push({file:file.name,ok:true,message:profile.full_name+" — linked; photo approval remains pending."});
   }
   const linked=outcomes.filter(x=>x.ok).length;
   setBatchResults(outcomes);
   setNotice("Storage photo matching complete: "+linked+" photo(s) linked. Exact filename matches and the 3 owner-confirmed spelling variants were processed; unmatched files, duplicate names and already-linked profiles were left untouched.");
   await load();
  }catch(err){setError(err.message||"Could not match stored photos.");}
  setBusy(false);
 }
 async function saveBatch(){
  if(!allowed||!user?.id||!supabase||busy||!batchFiles.length)return;
  setBusy(true);setError("");setNotice("");setBatchResults([]);
  const results=[];
  for(const f of batchFiles){
   const base=f.name.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").replace(/\s+/g," ").trim();
   try{
    if(!validImage(f))throw new Error("Unsupported image or file exceeds 5 MB.");
    if(base.length<2)throw new Error("Filename does not contain a usable player name.");
    const profile=await findOrCreateProfile(base);
    await uploadToProfile(profile,f);
    results.push({file:f.name,ok:true,message:profile.full_name+" — photo uploaded; approval pending."});
   }catch(err){results.push({file:f.name,ok:false,message:err.message||"Import failed."});}
   setBatchResults([...results]);
  }
  const success=results.filter(x=>x.ok).length;
  setNotice("Batch finished: "+success+" of "+results.length+" photos linked. No sport or team assignments were made.");
  setBatchFiles([]);
  const input=document.getElementById("cut-player-profile-batch");if(input)input.value="";
  await load();setBusy(false);
 }
 async function openDetailsEditor(profile){
  setEditingDetailsProfile(profile);setError("");setNotice("");setAdminDetails({bio:"",instagram_handle:"",tiktok_handle:"",facebook_handle:""});
  const {data,error}=await supabase.from("player_profile_public_details").select("bio,instagram_handle,tiktok_handle,facebook_handle").eq("player_profile_id",profile.id).maybeSingle();
  if(error){setError(error.message);return;}
  setAdminDetails({bio:data?.bio||"",instagram_handle:data?.instagram_handle||"",tiktok_handle:data?.tiktok_handle||"",facebook_handle:data?.facebook_handle||""});
 }
 async function saveAdminDetails(e){
  e.preventDefault();
  if(!allowed||!user?.id||!supabase||!editingDetailsProfile||detailsBusy)return;
  setDetailsBusy(true);setError("");setNotice("");
  const clean=value=>String(value||"").trim().replace(/^@/,"")||null;
  const payload={player_profile_id:editingDetailsProfile.id,bio:String(adminDetails.bio||"").trim()||null,instagram_handle:clean(adminDetails.instagram_handle),tiktok_handle:clean(adminDetails.tiktok_handle),facebook_handle:clean(adminDetails.facebook_handle),updated_at:new Date().toISOString()};
  const {error}=await supabase.from("player_profile_public_details").upsert(payload,{onConflict:"player_profile_id"});
  if(error)setError(error.message);
  else{setNotice("Public biography and social links saved for "+editingDetailsProfile.full_name+".");setEditingDetailsProfile(null);setAdminDetails({bio:"",instagram_handle:"",tiktok_handle:"",facebook_handle:""});}
  setDetailsBusy(false);
 }
 const term=search.trim().toLocaleLowerCase();
 const visible=profiles.filter(p=>(p.full_name||"").toLocaleLowerCase().includes(term)||(p.display_name||"").toLocaleLowerCase().includes(term));
 if(!allowed)return <><Header title="Player profile imports" back/><main className="page"><Empty title="Super-admin access required" body="Only a CUT Sport super administrator can create player profiles or upload profile photos."/></main></>;
 return <><Header title="Player profile imports" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · ADMIN</span><h1>Player profiles<br/><em>& photo imports.</em></h1><p>Create profiles and attach portraits without assigning a sport or team. Existing photos are protected from replacement.</p></div>
  <section className="panel" style={{padding:18,marginBottom:20}}>
   <h2>Single profile / photo</h2>
   <form onSubmit={saveOne} className="form-widget">
    <label>Player full name<input value={name} onChange={e=>setName(e.target.value)} required maxLength={160} placeholder="Enter the exact roster name"/></label>
    <label>Portrait (optional)<input id="cut-player-profile-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>
    <small className="muted">JPG, PNG or WebP · maximum 5 MB. Existing photos are never overwritten.</small>
    <button className="button primary" type="submit" disabled={busy}>{busy?"Saving…":"Create profile / upload photo"}</button>
   </form>
  </section>
  <section className="panel" style={{padding:18,marginBottom:20}}>
   <h2>Link photos already in Storage</h2>
   <p className="muted">Match existing files in the player photo bucket to existing profiles by exact filename and full-name match. Duplicate names, unmatched files and profiles that already have a photo are skipped.</p>
   <button className="button primary" type="button" disabled={busy} onClick={linkStoredPhotos}>{busy?"Matching…":"Link exact-name stored photos"}</button>
   {batchResults.length>0&&<div style={{display:"grid",gap:8,marginTop:14}}>{batchResults.map((r,i)=><p key={r.file+i} className={r.ok?"form-success":"form-error"}><b>{r.file}</b> — {r.message}</p>)}</div>}
  </section>
  <section className="panel" style={{padding:18,marginBottom:20}}>
   <h2>Bulk photo import</h2>
   <p className="muted">Select multiple JPG, PNG or WebP photos. Each filename must be the player's full name, for example <b>Alwande Sibiya.jpg</b>. The importer matches an existing profile or creates one if none exists. No sport or team is assigned.</p>
   <input id="cut-player-profile-batch" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>setBatchFiles(Array.from(e.target.files||[]))}/>
   <small className="muted" style={{display:"block",marginTop:8}}>{batchFiles.length} file(s) selected · maximum 5 MB per photo</small>
   <button className="button primary" type="button" disabled={busy||!batchFiles.length} onClick={saveBatch}>{busy?"Importing…":"Import selected photos"}</button>
   {batchResults.length>0&&<div style={{display:"grid",gap:8,marginTop:14}}>{batchResults.map((r,i)=><p key={r.file+i} className={r.ok?"form-success":"form-error"}><b>{r.file}</b> — {r.message}</p>)}</div>}
  </section>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {notice&&<p className="form-success" role="status">{notice}</p>}
  {editingDetailsProfile&&<section className="panel" style={{padding:18,marginBottom:20}}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><span className="eyebrow">PUBLIC PLAYER PROFILE</span><h2 style={{margin:"4px 0"}}>{editingDetailsProfile.full_name}</h2></div><button className="button secondary" type="button" onClick={()=>setEditingDetailsProfile(null)}>Close editor</button></div>
   <form onSubmit={saveAdminDetails} className="form-widget">
    <label>Biography<textarea rows={5} maxLength={1200} value={adminDetails.bio} onChange={e=>setAdminDetails({...adminDetails,bio:e.target.value})} placeholder="Add an approved player biography (maximum 1,200 characters)."/></label>
    <label>Instagram handle or profile URL<input value={adminDetails.instagram_handle} onChange={e=>setAdminDetails({...adminDetails,instagram_handle:e.target.value})} maxLength={100} placeholder="@username or https://instagram.com/username"/></label>
    <label>TikTok handle or profile URL<input value={adminDetails.tiktok_handle} onChange={e=>setAdminDetails({...adminDetails,tiktok_handle:e.target.value})} maxLength={100} placeholder="@username or https://tiktok.com/@username"/></label>
    <label>Facebook handle or profile URL<input value={adminDetails.facebook_handle} onChange={e=>setAdminDetails({...adminDetails,facebook_handle:e.target.value})} maxLength={100} placeholder="username or Facebook profile URL"/></label>
    <small className="muted">Only public-facing biography and social links are edited here. Official names, team assignments, positions, jersey numbers and statistics remain in their existing controlled records.</small>
    <button className="button primary" type="submit" disabled={detailsBusy}>{detailsBusy?"Saving…":"Save public profile details"}</button>
   </form>
  </section>}
  <section className="panel" style={{padding:18}}>
   <h2>Existing player profiles · {profiles.length}</h2>
   <input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search player names…"/>
   <div style={{display:"grid",gap:10,marginTop:14}}>
    {visible.map(p=><div key={p.id} style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",padding:"10px 0",borderBottom:"1px solid var(--line,#ddd)"}}>
     <div><b>{p.full_name}</b><small style={{display:"block",opacity:.7}}>{p.photo_path?"Photo linked":"No photo"} · {p.photo_approved_at?"Photo approved":"Photo not yet approved"}</small></div>
     <button className="button secondary" type="button" onClick={()=>openDetailsEditor(p)}>Edit bio & socials</button>
    </div>)}
    {!visible.length&&<p className="muted">No matching profiles.</p>}
   </div>
  </section>
 </main></>;
}

function AdminAthletes({roles,user}) {
 const superAdmin=roles.includes("super_admin");
 const [hasStaffAssignmentAccess,setHasStaffAssignmentAccess]=useState(false),[staffAssignments,setStaffAssignments]=useState([]);
 const allowed=superAdmin||hasStaffAssignmentAccess;
 const today=localDateKey();
 const [sports,setSports]=useState([]),[teams,setTeams]=useState([]),[items,setItems]=useState([]),[profiles,setProfiles]=useState([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[editing,setEditing]=useState(null);
 const [membershipAthlete,setMembershipAthlete]=useState(null),[memberships,setMemberships]=useState([]),[membershipTeam,setMembershipTeam]=useState(""),[membershipPosition,setMembershipPosition]=useState(""),[membershipNumber,setMembershipNumber]=useState(""),[membershipBusy,setMembershipBusy]=useState(false),[membershipError,setMembershipError]=useState("");
 const blank={sport_id:"",team_id:"",profile_id:"",full_name:"",preferred_name:"",position:"",gender:"",nationality:"",hometown:"",province:"",faculty:"",qualification:"",year_of_study:"",student_status:"current",years_representing_cut:"",previous_clubs:"",squad_number:"",bio:"",photo_url:"",is_featured:false,profile_visibility:"public"};
 const [form,setForm]=useState(blank);
 const [scannerOpen,setScannerOpen]=useState(false),[scanTeamId,setScanTeamId]=useState(""),[scannedPlayer,setScannedPlayer]=useState(null),[scanBusy,setScanBusy]=useState(false),[scanError,setScanError]=useState(""),[scanNotice,setScanNotice]=useState("");
 async function load(){
  if(!supabase||!user?.id)return;
  const [s,t,a,p,staff]=await Promise.all([
   supabase.from("sports").select("id,name").eq("is_active",true).order("display_order"),
   supabase.from("teams").select("id,name,sport_id,sports(name)").eq("is_active",true).order("name"),
   supabase.from("athletes").select("id,profile_id,player_profile_id,sport_id,team_id,full_name,preferred_name,position,gender,nationality,hometown,province,faculty,qualification,year_of_study,student_status,years_representing_cut,previous_clubs,squad_number,bio,photo_url,is_featured,approval_status,profile_visibility,sports(name),teams(name)").order("full_name"),
   superAdmin?supabase.from("profiles").select("id,full_name,email,student_number").order("full_name"):Promise.resolve({data:[],error:null}),
   supabase.from("sport_admin_assignments").select("sport_id,team_id,assignment_role,is_active,starts_on,ends_on").eq("admin_profile_id",user.id).eq("is_active",true)
  ]);
  const failure=s.error||t.error||a.error||p.error||staff.error;
  if(failure)setError(failure.message);
  else{setSports(s.data||[]);setTeams(t.data||[]);setItems(a.data||[]);setProfiles(p.data||[]);setStaffAssignments(staff.data||[]);setHasStaffAssignmentAccess((staff.data||[]).some(x=>["sport_admin","team_manager","coach"].includes(x.assignment_role)&&(!x.starts_on||x.starts_on<=today)&&(!x.ends_on||x.ends_on>=today)));}
 }
 useEffect(()=>{load()},[user?.id,roles.join("|")]);
 const manageableTeams=teams.filter(t=>superAdmin||staffAssignments.some(a=>a.is_active&&(!a.starts_on||a.starts_on<=today)&&(!a.ends_on||a.ends_on>=today)&&((a.assignment_role==="sport_admin"&&a.sport_id===t.sport_id&&!a.team_id)||(["coach","team_manager"].includes(a.assignment_role)&&a.team_id===t.id))));
 const availableTeams=manageableTeams.filter(t=>!form.sport_id||t.sport_id===form.sport_id);
 async function handlePlayerQrScan(decoded){
  setScanError("");setScanNotice("");
  const match=String(decoded||"").trim().match(/^CUTPLAYER:([0-9a-f-]{36})$/i);
  if(!match){setScanError("This is not a valid CUT Sport player QR code. Ask the player to open their own player profile QR.");return;}
  setScanBusy(true);
  const {data,error:e}=await supabase.from("player_profiles").select("id,full_name,display_name,claimed_by,claimed_at,profile_visibility").eq("id",match[1]).eq("profile_visibility","public").maybeSingle();
  setScanBusy(false);
  if(e){setScanError("Could not verify this player profile: "+e.message);return;}
  if(!data){setScanError("Player profile not found or not publicly available. Ask the player to make their profile public and show their QR again.");return;}
  if(!data.claimed_at){setScanError("This player profile has not been claimed and verified by its owner yet. Ask the player to complete the profile claim process first.");return;}
  setScannedPlayer(data);
 }
 async function registerScannedPlayer(){
  const team=manageableTeams.find(t=>t.id===scanTeamId);
  if(!team||!scannedPlayer||!user?.id||scanBusy)return;
  setScanBusy(true);setScanError("");setScanNotice("");
  const {data,error}=await supabase.rpc("register_player_to_team_from_qr",{p_player_profile_id:scannedPlayer.id,p_team_id:team.id});
  if(error){setScanError(error.message);setScanBusy(false);return;}
  const result=Array.isArray(data)?data[0]:data;
  if(!result?.athlete_id){setScanError("The player registration could not be confirmed. No success was reported.");setScanBusy(false);return;}
  setScanBusy(false);setScannerOpen(false);setScannedPlayer(null);setScanTeamId("");
  await load();
  setScanNotice((scannedPlayer.display_name||scannedPlayer.full_name)+(result.athlete_created?" registered":" matched to the existing athlete record")+(result.membership_created?" and assigned":"; existing team membership confirmed")+" for "+team.name+". "+(result.approval_status==="approved"?"The athlete profile is approved.":"Athlete approval is pending; the player can be selected for a Team Hub squad after approval."));
 }
 async function openMemberships(item){
  setMembershipAthlete(item);setMembershipError("");setMembershipTeam("");setMembershipPosition("");setMembershipNumber("");setMemberships([]);
  if(!supabase)return;
  const {data,error}=await supabase.from("athlete_team_memberships").select("id,athlete_id,team_id,sport_id,position,squad_number,is_active,joined_at,left_at,teams(name),sports(name)").eq("athlete_id",item.id).order("joined_at",{ascending:false});
  if(error)setMembershipError(error.message);else setMemberships(data||[]);
 }
 function edit(item){setEditing(item.id);setForm({...blank,...item,year_of_study:item.year_of_study??"",years_representing_cut:item.years_representing_cut??"",previous_clubs:(item.previous_clubs||[]).join(", "),squad_number:item.squad_number??"",team_id:item.team_id||""});setError("");}
 function reset(){setEditing(null);setForm(blank);setError("");}
 async function save(e){
  e.preventDefault();if(!allowed||!supabase)return;
  const selectedTeam=form.team_id?teams.find(t=>t.id===form.team_id):null;
  if(!superAdmin&&!form.team_id){setError("Choose one of the teams assigned to your account. Team staff must register an athlete against a team they manage.");return;}
  if(form.team_id&&(!selectedTeam||selectedTeam.sport_id!==form.sport_id)){setError("The selected team does not belong to the chosen sport. Select a matching team.");return;}
  if(form.team_id&&!superAdmin&&!manageableTeams.some(t=>t.id===form.team_id)){setError("Your account is not currently assigned to manage this team. Choose a team in your active assignment.");return;}
  setBusy(true);setError("");
  const payload={profile_id:superAdmin?(form.profile_id||null):undefined,sport_id:form.sport_id,team_id:form.team_id||null,full_name:form.full_name.trim(),preferred_name:form.preferred_name.trim()||null,position:form.position.trim()||null,gender:form.gender||null,nationality:form.nationality.trim()||null,hometown:form.hometown.trim()||null,province:form.province.trim()||null,faculty:form.faculty.trim()||null,qualification:form.qualification.trim()||null,year_of_study:form.year_of_study===""?null:Number(form.year_of_study),student_status:form.student_status,years_representing_cut:form.years_representing_cut===""?null:Number(form.years_representing_cut),previous_clubs:form.previous_clubs.split(",").map(x=>x.trim()).filter(Boolean),squad_number:form.squad_number===""?null:Number(form.squad_number),bio:form.bio.trim()||null,photo_url:form.photo_url.trim()||null,is_featured:Boolean(form.is_featured),profile_visibility:form.profile_visibility};
  const result=editing
   ?await supabase.from("athletes").update(payload).eq("id",editing).select("id").maybeSingle()
   :await supabase.from("athletes").insert({...payload,approval_status:"pending"}).select("id").single();
  if(result.error)setError(result.error.message);
  else if(!result.data)setError("No athlete record was changed. Check your assigned sport permissions.");
  else{
   let membershipFailure=null;
   if(form.team_id){
    const {data:existing,error:lookupError}=await supabase.from("athlete_team_memberships").select("id,is_active,joined_at").eq("athlete_id",result.data.id).eq("team_id",form.team_id).maybeSingle();
    if(lookupError)membershipFailure=lookupError.message;
    else{
     const team=teams.find(t=>t.id===form.team_id);
     const values={position:form.position.trim()||null,squad_number:form.squad_number===""?null:Number(form.squad_number)};
     const membershipResult=existing
      ?await supabase.from("athlete_team_memberships").update({...values,is_active:true,joined_at:existing.is_active?existing.joined_at:localDateKey(),left_at:null,updated_at:new Date().toISOString()}).eq("id",existing.id).select("id").maybeSingle()
      :await supabase.from("athlete_team_memberships").insert({athlete_id:result.data.id,team_id:form.team_id,sport_id:team?.sport_id||form.sport_id,created_by:user.id,...values}).select("id").maybeSingle();
     if(membershipResult.error)membershipFailure=membershipResult.error.message;
     else if(!membershipResult.data)membershipFailure="Your account may not have permission to manage the selected team.";
    }
   }
   reset();await load();
   if(membershipFailure)setError("Athlete profile saved, but the primary-team membership could not be saved: "+membershipFailure);
  }
  setBusy(false);
 }
 async function saveMembership(e){
  e.preventDefault();
  if(!membershipAthlete||!membershipTeam||!user||!supabase||membershipBusy)return;
  const team=teams.find(t=>t.id===membershipTeam);
  if(!team){setMembershipError("Choose an active team.");return}
  const number=membershipNumber===""?null:Number(membershipNumber);
  if(number!==null&&(!Number.isInteger(number)||number<0||number>999)){setMembershipError("Squad number must be a whole number from 0 to 999.");return}
  if(membershipPosition.trim().length>120){setMembershipError("Position must be 120 characters or fewer.");return}
  setMembershipBusy(true);setMembershipError("");
  const existing=memberships.find(m=>m.team_id===team.id);
  const values={position:membershipPosition.trim()||null,squad_number:number};
  let result;
  if(existing){
   result=await supabase.from("athlete_team_memberships").update({...values,is_active:true,joined_at:existing.is_active?existing.joined_at:localDateKey(),left_at:null,updated_at:new Date().toISOString()}).eq("id",existing.id).select("id").maybeSingle();
  }else{
   result=await supabase.from("athlete_team_memberships").insert({athlete_id:membershipAthlete.id,team_id:team.id,sport_id:team.sport_id,created_by:user.id,...values}).select("id").maybeSingle();
  }
  if(result.error)setMembershipError(result.error.message);
  else if(!result.data)setMembershipError("No membership was changed. Your account may not have management permission for that team.");
  else{setMembershipTeam("");setMembershipPosition("");setMembershipNumber("");await openMemberships(membershipAthlete);}
  setMembershipBusy(false);
 }
 async function deactivateMembership(membership){
  if(!supabase||membershipBusy)return;
  setMembershipBusy(true);setMembershipError("");
  const {data,error}=await supabase.from("athlete_team_memberships").update({is_active:false,left_at:localDateKey(),updated_at:new Date().toISOString()}).eq("id",membership.id).eq("is_active",true).select("id").maybeSingle();
  if(error)setMembershipError(error.message);else if(!data)setMembershipError("This membership was not changed. Check your team-level permissions.");
  else await openMemberships(membershipAthlete);
  setMembershipBusy(false);
 }
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator, coach or super administrator role is required."/></main></>;
 return <><Header title="Athlete management" back/><main className="page"><div className="page-intro"><span className="eyebrow">ASSIGNED SPORT ACCESS</span><h1>Athlete profiles</h1><p>Manage athlete records and their memberships across multiple CUT sport codes. Team-level permissions determine which squads you can manage.</p></div>
 <div className="review-actions"><button type="button" className="btn primary" onClick={()=>{setScannerOpen(true);setScannedPlayer(null);setScanError("");setScanNotice("");}}><Users size={16}/> Scan player QR to register</button><Link className="btn secondary" to="/admin/approvals">Review pending athlete approvals</Link></div>
 {scanNotice&&<p className="success-message">{scanNotice}</p>}
 {scannerOpen&&<section className="form-card"><div className="performance-record-head"><div><b>Register a claimed player profile</b><small>Scan the player's CUT Sport QR, then confirm the team assignment.</small></div><button type="button" className="btn secondary" onClick={()=>{setScannerOpen(false);setScannedPlayer(null);setScanError("");}}>Close</button></div>
  <label>Register to team<select required value={scanTeamId} onChange={e=>{setScanTeamId(e.target.value);setScannedPlayer(null);setScanError("");}}><option value="">Choose an active team you manage</option>{manageableTeams.map(t=><option key={t.id} value={t.id}>{t.sports?.name||"Sport"} · {t.name}</option>)}</select></label>
  {scanTeamId&&!scannedPlayer&&<PlayerQrScanner onScan={handlePlayerQrScan}/>}
  {scannedPlayer&&<div className="admin-notice"><ShieldCheck/><div><b>{scannedPlayer.display_name||scannedPlayer.full_name}</b><p>Claimed player profile · {teams.find(t=>t.id===scanTeamId)?.name}</p><p>Check the player against their CUT student ID before confirming. The existing canonical profile will be linked to a team-specific athlete record; profile ownership and claim status will not change.</p><button type="button" className="btn primary" disabled={scanBusy} onClick={registerScannedPlayer}>{scanBusy?"Registering…":"Confirm team registration"}</button></div></div>}
  {scanBusy&&!scannedPlayer&&<p className="muted">Verifying the scanned player profile…</p>}
  {scanError&&<p className="form-error" role="alert">{scanError}</p>}
  <small className="muted">Only publicly visible, owner-claimed player profiles can be registered by QR. New athlete records remain pending administrator approval.</small>
 </section>}
 <form className="form-card" onSubmit={save}><h3>{editing?"Update athlete profile":"Register athlete profile"}</h3>
 <label>Sport code<select required value={form.sport_id} onChange={e=>setForm({...form,sport_id:e.target.value,team_id:""})}><option value="">Choose sport</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label>Primary team<select value={form.team_id} onChange={e=>setForm({...form,team_id:e.target.value})}><option value="">No primary team selected</option>{availableTeams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>{!superAdmin&&<small>Only teams in your active staff assignments are available. A team assignment is required when registering an athlete.</small>}</label>{superAdmin&&<label>Link CUT Sport account<select value={form.profile_id||""} onChange={e=>setForm({...form,profile_id:e.target.value})}><option value="">No account linked</option>{profiles.map(p=><option key={p.id} value={p.id}>{p.full_name||p.email||p.id}{p.student_number?" · "+p.student_number:""}</option>)}</select><small>Only a super administrator can link an athlete record to a member account.</small></label>}
 <label>Full name<input required value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})}/></label>
 <label>Preferred name<input value={form.preferred_name||""} onChange={e=>setForm({...form,preferred_name:e.target.value})}/></label>
 <label>Playing position / event<input value={form.position||""} onChange={e=>setForm({...form,position:e.target.value})}/></label>
 <label>Gender<select value={form.gender||""} onChange={e=>setForm({...form,gender:e.target.value})}><option value="">Not specified</option><option value="female">Female</option><option value="male">Male</option><option value="non_binary">Non-binary</option><option value="prefer_not_to_say">Prefer not to say</option></select></label>
 <label>Nationality<input value={form.nationality} onChange={e=>setForm({...form,nationality:e.target.value})}/></label>
 <label>Hometown<input value={form.hometown} onChange={e=>setForm({...form,hometown:e.target.value})}/></label>
 <label>Province<input value={form.province} onChange={e=>setForm({...form,province:e.target.value})}/></label>
 <label>Faculty<input value={form.faculty} onChange={e=>setForm({...form,faculty:e.target.value})}/></label>
 <label>Qualification<input value={form.qualification} onChange={e=>setForm({...form,qualification:e.target.value})}/></label>
 <label>Year of study<input type="number" min="1" max="12" value={form.year_of_study} onChange={e=>setForm({...form,year_of_study:e.target.value})}/></label>
 <label>Student status<select value={form.student_status} onChange={e=>setForm({...form,student_status:e.target.value})}><option value="current">Current student</option><option value="alumni">Alumni</option><option value="former">Former student</option><option value="staff">Staff</option></select></label>
 <label>Years representing CUT<input type="number" min="0" value={form.years_representing_cut} onChange={e=>setForm({...form,years_representing_cut:e.target.value})}/></label>
 <label>Previous clubs (comma separated)<input value={form.previous_clubs} onChange={e=>setForm({...form,previous_clubs:e.target.value})}/></label>
 <label>Squad number (primary team)<input type="number" min="0" max="999" value={form.squad_number} onChange={e=>setForm({...form,squad_number:e.target.value})}/></label>
 <label>Short biography<textarea value={form.bio||""} onChange={e=>setForm({...form,bio:e.target.value})}/></label>
 <label>Photo URL<input type="url" value={form.photo_url||""} onChange={e=>setForm({...form,photo_url:e.target.value})}/></label>
 <label>Profile visibility<select value={form.profile_visibility} onChange={e=>setForm({...form,profile_visibility:e.target.value})}><option value="public">Public after approval</option><option value="private">Private</option></select></label>
 <label className="check-label"><input type="checkbox" checked={Boolean(form.is_featured)} onChange={e=>setForm({...form,is_featured:e.target.checked})}/> Feature on sport profile</label>
 <button className="btn primary" disabled={busy||!sports.length}>{busy?"Saving…":editing?"Save athlete":"Register athlete"}</button>{editing&&<button type="button" onClick={reset}>Cancel edit</button>}{error&&<p className="form-error">{error}</p>}</form>
 <Section title="Profile completeness">
  <p className="muted">A review checklist for athlete records visible within your assigned sport and team permissions. Missing fields are flagged for administrators to verify; nothing is filled automatically.</p>
  <div className="player-career-stats">
   <article><b>{completenessCounts.total}</b><small>Visible athlete records</small></article>
   <article><b>{completenessCounts.complete}</b><small>Core fields complete</small></article>
   <article><b>{completenessCounts.missingProfile}</b><small>Missing canonical link</small></article>
   <article><b>{completenessCounts.missingTeam}</b><small>Missing primary team</small></article>
   <article><b>{completenessCounts.missingPosition}</b><small>Missing position / event</small></article>
   <article><b>{completenessCounts.missingNumber}</b><small>Missing squad number</small></article>
  </div>
  {incompleteItems.length?incompleteItems.map(a=><article className="performance-record" key={"completeness-"+a.id}>
   <div className="performance-record-head"><div><b>{a.preferred_name||a.full_name}</b><small>{a.sports?.name||"Sport not set"} · {a.teams?.name||"No primary team"} · {a.approval_status}</small></div><span className="order-status">{a.missingFields.length} item(s) to verify</span></div>
   <p className="muted">{a.missingFields.join(" · ")}</p><button type="button" onClick={()=>edit(a)}>Review athlete record</button>
  </article>):<Empty title="Core profile details complete" body="All athlete records visible to your account have a canonical player link, primary team, position / event and squad number."/>}
 </Section>
 <Section title="Athlete records">{items.length?items.map(a=><div className="sponsor-card admin-sponsor" key={a.id}><div><b>{a.preferred_name||a.full_name}</b><small>{a.sports?.name||"Sport not set"} · {a.teams?.name||"No primary team"} · {a.approval_status}</small></div><button onClick={()=>edit(a)}>Edit</button><button disabled={membershipBusy} onClick={()=>openMemberships(a)}>Manage teams</button></div>):<Empty title="No athlete records" body="No athlete profiles are currently available within your assigned sport or team permissions."/>}</Section>
 {membershipAthlete&&<Section title={"Team memberships · "+(membershipAthlete.preferred_name||membershipAthlete.full_name)}>
  <div className="form-card"><p className="muted">Add this athlete to another active team without changing their primary sport or existing memberships. Your account must have management permission for the destination team.</p>
   <form onSubmit={saveMembership}>
    <label>Sport team<select required value={membershipTeam} onChange={e=>{setMembershipTeam(e.target.value);const existing=memberships.find(m=>m.team_id===e.target.value);setMembershipPosition(existing?.position||"");setMembershipNumber(existing?.squad_number??"")}}><option value="">Choose a team you manage</option>{teams.filter(t=>superAdmin||manageableTeams.some(m=>m.id===t.id)).map(t=><option key={t.id} value={t.id}>{t.sports?.name||"Sport"} · {t.name}{memberships.some(m=>m.team_id===t.id&&m.is_active)?" · Active membership":memberships.some(m=>m.team_id===t.id)?" · Reactivate":""}</option>)}</select></label>
    <label>Position / event<input maxLength="120" value={membershipPosition} onChange={e=>setMembershipPosition(e.target.value)}/></label>
    <label>Squad number<input type="number" min="0" max="999" step="1" value={membershipNumber} onChange={e=>setMembershipNumber(e.target.value)}/></label>
    <button className="btn primary" disabled={membershipBusy||!membershipTeam}>{membershipBusy?"Saving…":memberships.some(m=>m.team_id===membershipTeam)?"Save / reactivate membership":"Add team membership"}</button>
    <button type="button" disabled={membershipBusy} onClick={()=>{setMembershipAthlete(null);setMemberships([]);setMembershipError("")}}>Close</button>
   </form>
  </div>
  {membershipError&&<p className="form-error">{membershipError}</p>}
  {memberships.length?memberships.map(m=><article className="performance-record" key={m.id}><div className="performance-record-head"><div><b>{m.sports?.name||"Sport"} · {m.teams?.name||"Team"}</b><small>{m.position||"Position not set"}{m.squad_number!==null?" · #"+m.squad_number:""} · Joined {dateLabel(m.joined_at)}</small></div><span className={"order-status "+(m.is_active?"is-paid":"")}>{m.is_active?"Active":"Inactive"}</span></div>{!m.is_active&&m.left_at&&<p className="muted">Membership ended {dateLabel(m.left_at)}. You can reactivate it using the team selector.</p>}{m.is_active&&<button type="button" disabled={membershipBusy} onClick={()=>deactivateMembership(m)}>End membership</button>}</article>):<Empty title="No team memberships recorded" body="Add the athlete to one or more active teams. Existing primary-team details remain unchanged until separately edited."/>}
 </Section>}
 </main></>;
}


function AdminSports({roles,user,setSports}) {
 const sportAdmin=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const superAdmin=roles.includes("super_admin");
 const blank={name:"",slug:"",description:"",image_url:"",display_order:"0",is_active:true};
 const [items,setItems]=useState([]),[editableIds,setEditableIds]=useState([]);
 const [form,setForm]=useState(blank),[editing,setEditing]=useState(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function load(){
  if(!supabase||!sportAdmin||!user){setItems([]);setEditableIds([]);return}
  setBusy(true);setError("");
  const {data,error}=await supabase.from("sports")
   .select("id,name,slug,description,image_url,is_active,display_order")
   .order("display_order",{ascending:true}).order("name",{ascending:true});
  if(error){setError(error.message);setBusy(false);return}
  const rows=data||[];
  setItems(rows);setSports(rows.filter(x=>x.is_active));
  if(superAdmin){setEditableIds(rows.map(x=>x.id));setBusy(false);return}
  const {data:assignments,error:assignmentError}=await supabase.from("sport_admin_assignments")
   .select("sport_id,starts_on,ends_on")
   .eq("admin_profile_id",user.id).eq("assignment_role","sport_admin")
   .is("team_id",null).eq("is_active",true);
  if(assignmentError){setError(assignmentError.message);setEditableIds([])}
  else{
   const today=localDateKey();
   setEditableIds((assignments||[]).filter(x=>(!x.starts_on||x.starts_on<=today)&&(!x.ends_on||x.ends_on>=today)).map(x=>x.sport_id));
  }
  setBusy(false);
 }
 useEffect(()=>{load()},[sportAdmin,superAdmin,user?.id]);
 const canEdit=id=>superAdmin||editableIds.includes(id);
 function reset(){setEditing(null);setForm(blank);setError("")}
 function edit(item){
  if(!canEdit(item.id))return;
  setEditing(item.id);
  setForm({name:item.name,slug:item.slug,description:item.description||"",image_url:item.image_url||"",display_order:String(item.display_order??0),is_active:Boolean(item.is_active)});
  setError("");
 }
 async function save(e){
  e.preventDefault();
  if(!supabase||!sportAdmin||(!editing&&!superAdmin))return;
  if(editing&&!canEdit(editing)){setError("You do not have an active full-sport assignment for this sport.");return}
  const name=form.name.trim();
  const slug=(form.slug||name).trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
  const displayOrder=Number(form.display_order);
  if(!name||!slug){setError("A sport name and valid URL slug are required.");return}
  if(!Number.isInteger(displayOrder)||displayOrder<0){setError("Display order must be a non-negative whole number.");return}
  const payload={name,slug,description:form.description.trim()||null,image_url:form.image_url.trim()||null,display_order:displayOrder,is_active:Boolean(form.is_active)};
  setBusy(true);setError("");
  const result=editing
   ?await supabase.from("sports").update(payload).eq("id",editing).select("id").maybeSingle()
   :await supabase.from("sports").insert(payload).select("id").single();
  if(result.error)setError(result.error.message);
  else if(!result.data)setError("No sport record was changed. Check that your administrator assignment is still active.");
  else{reset();await load()}
  setBusy(false);
 }
 async function setActive(item,isActive){
  if(!supabase||!canEdit(item.id))return;
  setBusy(true);setError("");
  const {data,error}=await supabase.from("sports").update({is_active:isActive}).eq("id",item.id).select("id").maybeSingle();
  if(error)setError(error.message);
  else if(!data)setError("No sport record was changed. Check that your administrator assignment is still active.");
  else await load();
  setBusy(false);
 }
 if(!sportAdmin)return <><Header title="Sport administration access required" back/><main className="page"><Empty title="Restricted area" body="A sport administrator or super administrator role is required."/></main></>;
 return <><Header title="Sport codes" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · DIRECTORY MANAGEMENT</span><h1>Official sport codes.</h1><p>Maintain the sport directory used across the app. Super administrators can add codes; assigned sport administrators can edit or archive only the sports in their active full-sport assignment.</p></div>
  {error&&<p className="form-error">{error}</p>}
  {(superAdmin||editing)&&<form className="form-card" onSubmit={save}>
   <h3>{editing?"Edit sport code":"Add sport code"}</h3>
   <label>Sport name<input required maxLength="100" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
   <label>URL slug<input maxLength="120" value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="generated-from-name"/></label>
   <label>Description<textarea maxLength="1000" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
   <label>Image URL<input type="url" value={form.image_url} onChange={e=>setForm({...form,image_url:e.target.value})}/></label>
   <label>Display order<input type="number" min="0" step="1" required value={form.display_order} onChange={e=>setForm({...form,display_order:e.target.value})}/></label>
   <label className="check-label"><input type="checkbox" checked={Boolean(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked})}/> Published in the public sport directory</label>
   <button className="btn primary" disabled={busy}>{busy?"Saving…":editing?"Save sport code":"Create sport code"}</button>
   {editing&&<button type="button" onClick={reset}>Cancel edit</button>}
  </form>}
  <Section title="Official sport codes">{items.length?items.map(item=><div className="sponsor-card admin-sponsor" key={item.id}>
   <div><b>{item.name}</b><small>{item.slug} · {item.is_active?"Active":"Archived"} · Display order {item.display_order}</small></div>
   {canEdit(item.id)&&<button type="button" disabled={busy} onClick={()=>edit(item)}>Edit</button>}
   {canEdit(item.id)&&<button type="button" disabled={busy} onClick={()=>setActive(item,!item.is_active)}>{item.is_active?"Archive":"Restore"}</button>}
  </div>):<Empty title={busy?"Loading sport codes":"No sport codes available"} body={busy?"The official directory is being retrieved.":"Sport codes will appear here when available to your account."}/>}</Section>
  <p className="muted">Archiving hides a sport from the public directory without deleting linked teams, fixtures, competitions or athlete records. Database RLS remains authoritative for every change.</p>
 </main></>;
}

function AdminOperations({roles,user}) {
 const admin=roles.some(r=>["sport_admin","super_admin"].includes(r)), allowed=admin||roles.includes("coach");
 const [sports,setSports]=useState([]),[teams,setTeams]=useState([]),[competitions,setCompetitions]=useState([]),[fixtures,setFixtures]=useState([]),[submissions,setSubmissions]=useState([]),[error,setError]=useState(""),[busy,setBusy]=useState(false),[editing,setEditing]=useState(null);
 const blankTeam={sport_id:"",name:"",category:"",season:""};
 const blankComp={sport_id:"",name:"",season:"",start_date:"",end_date:"",venue:"",description:""};
 const blankFixture={sport_id:"",team_id:"",competition_id:"",opponent:"",venue:"",starts_at:"",status:"scheduled"};
 const [team,setTeam]=useState(blankTeam),[comp,setComp]=useState(blankComp),[fixture,setFixture]=useState(blankFixture);
 const [result,setResult]=useState({fixture_id:"",home_score:"",away_score:"",result_summary:""});
 const [seasonFilter,setSeasonFilter]=useState("all"),[sportFilter,setSportFilter]=useState("all"),[fixtureStatusFilter,setFixtureStatusFilter]=useState("all");
 async function load(){
  if(!supabase||!allowed)return;
  setBusy(true);setError("");
  const rs=await Promise.all([
   supabase.from("sports").select("id,name").eq("is_active",true).order("display_order"),
   supabase.from("teams").select("id,name,sport_id,is_active,category,season").order("name"),
   supabase.from("competitions").select("id,name,sport_id,season,status,start_date,end_date,venue,description").order("name"),
   supabase.from("fixtures").select("id,sport_id,team_id,competition_id,opponent,venue,starts_at,status,home_score,away_score,teams(name)").order("starts_at"),
   supabase.from("fixture_result_submissions").select("id,fixture_id,home_score,away_score,review_status,created_at,fixtures(opponent,teams(name))").order("created_at",{ascending:false})
  ]);
  const fail=rs.find(x=>x.error);
  if(fail)setError(fail.error.message);
  else{setSports(rs[0].data||[]);setTeams(rs[1].data||[]);setCompetitions(rs[2].data||[]);setFixtures(rs[3].data||[]);setSubmissions(rs[4].data||[]);}
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed]);
 function resetEditor(){
  setEditing(null);setTeam(blankTeam);setComp(blankComp);setFixture(blankFixture);setError("");
 }
 function editRecord(kind,item){
  if(!admin)return;
  setEditing({kind,id:item.id});
  setError("");
  if(kind==="team")setTeam({sport_id:item.sport_id||"",name:item.name||"",category:item.category||"",season:item.season||""});
  if(kind==="competition")setComp({sport_id:item.sport_id||"",name:item.name||"",season:item.season||"",start_date:item.start_date||"",end_date:item.end_date||"",venue:item.venue||"",description:item.description||""});
  if(kind==="fixture")setFixture({sport_id:item.sport_id||"",team_id:item.team_id||"",competition_id:item.competition_id||"",opponent:item.opponent||"",venue:item.venue||"",starts_at:item.starts_at?new Date(item.starts_at).toISOString().slice(0,16):"",status:item.status||"scheduled"});
  window.scrollTo({top:0,behavior:"smooth"});
 }
 async function saveRecord(kind,payload,reset){
  if((kind==="fixture_result_submission"?!allowed:!admin)||!supabase)return;
  setBusy(true);setError("");
  const currentEdit=editing?.kind===kind?editing:null;
  const table=kind==="team"?"teams":kind==="competition"?"competitions":kind==="fixture"?"fixtures":"fixture_result_submissions";
  const query=currentEdit
   ?supabase.from(table).update(payload).eq("id",currentEdit.id).select("id").maybeSingle()
   :supabase.from(table).insert(payload).select("id").single();
  const {data,error}=await query;
  if(error)setError(error.message);
  else if(!data)setError("No record was changed. Confirm that your administrator assignment is still active for this sport.");
  else{reset();await load();}
  setBusy(false);
 }
 async function archiveRecord(kind,item){
  if(!admin||!supabase)return;
  const label=kind==="team"?"team":kind==="competition"?"competition":"fixture";
  if(!window.confirm("Archive this "+label+"? This keeps linked records and history; nothing will be permanently deleted."))return;
  setBusy(true);setError("");
  const table=kind==="team"?"teams":kind==="competition"?"competitions":"fixtures";
  const patch=kind==="team"?{is_active:false}:kind==="competition"?{status:"archived"}:{status:"cancelled"};
  const {data,error}=await supabase.from(table).update(patch).eq("id",item.id).select("id").maybeSingle();
  if(error)setError(error.message);
  else if(!data)setError("No record was changed. Confirm that your administrator assignment is still active for this sport.");
  else{if(editing?.id===item.id)resetEditor();await load();}
  setBusy(false);
 }
 async function review(item,status){
  if(!admin||!supabase)return;
  setBusy(true);setError("");
  const response=status==="accepted"
   ?await supabase.rpc("publish_fixture_result_submission",{p_submission_id:item.id,p_review_note:null})
   :await supabase.from("fixture_result_submissions").update({review_status:"rejected",reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",item.id).select("id").maybeSingle();
  if(response.error)setError(response.error.message);else await load();
  setBusy(false);
 }
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="Only assigned sport staff can access operations."/></main></>;
 const sportOptions=sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>);
 const seasonOptions=[...new Set([...teams.map(t=>t.season),...competitions.map(c=>c.season)].filter(Boolean))].sort((a,b)=>b.localeCompare(a));
 const visibleTeams=teams.filter(t=>(sportFilter==="all"||t.sport_id===sportFilter)&&(seasonFilter==="all"||t.season===seasonFilter));
 const visibleCompetitions=competitions.filter(c=>(sportFilter==="all"||c.sport_id===sportFilter)&&(seasonFilter==="all"||c.season===seasonFilter));
 const visibleFixtures=fixtures.filter(f=>(sportFilter==="all"||f.sport_id===sportFilter)&&(fixtureStatusFilter==="all"||f.status===fixtureStatusFilter)&&((seasonFilter==="all")||visibleCompetitions.some(c=>c.id===f.competition_id)||visibleTeams.some(t=>t.id===f.team_id)));

 const teamForm=editing?.kind==="team",compForm=editing?.kind==="competition",fixtureForm=editing?.kind==="fixture";
 return <><Header title="Sport operations" back/><main className="page"><div className="page-intro"><span className="eyebrow">ASSIGNED SPORT SCOPE</span><h1>Sport operations</h1><p>Administrators can create, edit and archive teams, competitions and fixtures within their assigned sport scope. Coaches can submit scores for review; submissions do not overwrite published results.</p></div>
 {admin&&<>{editing&&<div className="admin-notice"><ShieldCheck/><div><b>Editing {editing.kind}</b><p>Changes are checked by Supabase row-level security against your active sport assignment.</p></div><button type="button" onClick={resetEditor}>Cancel</button></div>}
 <form className="form-card" onSubmit={e=>{e.preventDefault();saveRecord("team",{sport_id:team.sport_id,name:team.name.trim(),category:team.category.trim()||null,season:team.season.trim()||null},()=>{setEditing(null);setTeam(blankTeam);});}}><h3>{teamForm?"Edit team":"Create team"}</h3><label>Sport<select required value={team.sport_id} onChange={e=>setTeam({...team,sport_id:e.target.value})}><option value="">Choose sport</option>{sportOptions}</select></label><label>Team name<input required maxLength="120" value={team.name} onChange={e=>setTeam({...team,name:e.target.value})}/></label><label>Category<input maxLength="100" value={team.category} onChange={e=>setTeam({...team,category:e.target.value})}/></label><label>Season<input maxLength="40" value={team.season} onChange={e=>setTeam({...team,season:e.target.value})}/></label><button className="btn primary" disabled={busy}>{busy?"Saving…":teamForm?"Save team":"Create team"}</button>{teamForm&&<button type="button" onClick={resetEditor}>Cancel edit</button>}</form>
 <form className="form-card" onSubmit={e=>{e.preventDefault();if(comp.start_date&&comp.end_date&&comp.end_date<comp.start_date){setError("Competition end date cannot be earlier than its start date.");return;}saveRecord("competition",{sport_id:comp.sport_id,name:comp.name.trim(),season:comp.season.trim()||null,start_date:comp.start_date||null,end_date:comp.end_date||null,venue:comp.venue.trim()||null,description:comp.description.trim()||null},()=>{setEditing(null);setComp(blankComp);});}}><h3>{compForm?"Edit competition":"Create competition"}</h3><label>Sport<select required value={comp.sport_id} onChange={e=>setComp({...comp,sport_id:e.target.value})}><option value="">Choose sport</option>{sportOptions}</select></label><label>Name<input required maxLength="160" value={comp.name} onChange={e=>setComp({...comp,name:e.target.value})}/></label><label>Season<input maxLength="40" value={comp.season} onChange={e=>setComp({...comp,season:e.target.value})}/></label><label>Start date<input type="date" value={comp.start_date} onChange={e=>setComp({...comp,start_date:e.target.value})}/></label><label>End date<input type="date" min={comp.start_date||undefined} value={comp.end_date} onChange={e=>setComp({...comp,end_date:e.target.value})}/></label><label>Venue<input maxLength="160" value={comp.venue} onChange={e=>setComp({...comp,venue:e.target.value})}/></label><label>Description<textarea maxLength="2000" value={comp.description} onChange={e=>setComp({...comp,description:e.target.value})}/></label><button className="btn primary" disabled={busy}>{busy?"Saving…":compForm?"Save competition":"Create competition"}</button>{compForm&&<button type="button" onClick={resetEditor}>Cancel edit</button>}</form>
 <form className="form-card" onSubmit={e=>{e.preventDefault();if(!fixture.starts_at){setError("Choose a fixture date and time.");return;}saveRecord("fixture",{sport_id:fixture.sport_id,team_id:fixture.team_id||null,competition_id:fixture.competition_id||null,opponent:fixture.opponent.trim(),venue:fixture.venue.trim()||null,starts_at:new Date(fixture.starts_at).toISOString(),status:fixture.status},()=>{setEditing(null);setFixture(blankFixture);});}}><h3>{fixtureForm?"Edit fixture":"Create fixture"}</h3><label>Sport<select required value={fixture.sport_id} onChange={e=>setFixture({...fixture,sport_id:e.target.value,team_id:"",competition_id:""})}><option value="">Choose sport</option>{sportOptions}</select></label><label>Team<select value={fixture.team_id} onChange={e=>setFixture({...fixture,team_id:e.target.value})}><option value="">No team</option>{teams.filter(t=>t.sport_id===fixture.sport_id&&t.is_active).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><label>Competition<select value={fixture.competition_id} onChange={e=>setFixture({...fixture,competition_id:e.target.value})}><option value="">No competition</option>{competitions.filter(c=>c.sport_id===fixture.sport_id&&c.status!=="archived").map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Opponent<input required maxLength="160" value={fixture.opponent} onChange={e=>setFixture({...fixture,opponent:e.target.value})}/></label><label>Venue<input maxLength="160" value={fixture.venue} onChange={e=>setFixture({...fixture,venue:e.target.value})}/></label><label>Date/time<input type="datetime-local" required value={fixture.starts_at} onChange={e=>setFixture({...fixture,starts_at:e.target.value})}/></label><label>Status<select value={fixture.status} onChange={e=>setFixture({...fixture,status:e.target.value})}>{["scheduled","live","completed","postponed","cancelled"].map(x=><option key={x} value={x}>{x}</option>)}</select></label><button className="btn primary" disabled={busy}>{busy?"Saving…":fixtureForm?"Save fixture":"Publish fixture"}</button>{fixtureForm&&<button type="button" onClick={resetEditor}>Cancel edit</button>}</form></>}
 <form className="form-card" onSubmit={e=>{e.preventDefault();if(!supabase||!user)return;saveRecord("fixture_result_submission",{fixture_id:result.fixture_id,submitted_by:user.id,home_score:Number(result.home_score),away_score:Number(result.away_score),result_summary:result.result_summary||null},()=>setResult({fixture_id:"",home_score:"",away_score:"",result_summary:""}));}}><h3>Submit result for review</h3><label>Fixture<select required value={result.fixture_id} onChange={e=>setResult({...result,fixture_id:e.target.value})}><option value="">Choose fixture</option>{fixtures.filter(f=>f.team_id&&f.status!=="cancelled").map(f=><option key={f.id} value={f.id}>{(f.teams?.name||"CUT")+" vs "+f.opponent+" · "+dateLabel(f.starts_at)}</option>)}</select></label><label>CUT score<input type="number" min="0" required value={result.home_score} onChange={e=>setResult({...result,home_score:e.target.value})}/></label><label>Opponent score<input type="number" min="0" required value={result.away_score} onChange={e=>setResult({...result,away_score:e.target.value})}/></label><label>Notes<textarea maxLength="1000" value={result.result_summary} onChange={e=>setResult({...result,result_summary:e.target.value})}/></label><button className="btn primary" disabled={busy}>Submit result</button></form>
 {error&&<p className="form-error">{error}</p>}
 <Section title="Season & fixture filters"><div className="form-card">
 <label>Sport<select value={sportFilter} onChange={e=>setSportFilter(e.target.value)}><option value="all">All sports</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
 <label>Season<select value={seasonFilter} onChange={e=>setSeasonFilter(e.target.value)}><option value="all">All seasons</option>{seasonOptions.map(s=><option key={s} value={s}>{s}</option>)}</select></label>
 <label>Fixture status<select value={fixtureStatusFilter} onChange={e=>setFixtureStatusFilter(e.target.value)}><option value="all">All statuses</option>{["scheduled","live","completed","postponed","cancelled"].map(s=><option key={s} value={s}>{s}</option>)}</select></label>
 <div className="admin-stats"><div><b>{visibleTeams.length}</b><small>Teams</small></div><div><b>{visibleCompetitions.length}</b><small>Competitions</small></div><div><b>{visibleFixtures.length}</b><small>Fixtures</small></div><div><b>{visibleFixtures.filter(f=>f.status==="completed").length}</b><small>Completed</small></div></div>
 </div></Section>
 <Section title={"Official teams · "+visibleTeams.length}>{visibleTeams.length?visibleTeams.map(t=><div className="sponsor-card admin-sponsor" key={t.id}><div><b>{t.name}</b><small>{sports.find(s=>s.id===t.sport_id)?.name||"Sport"} · {t.category||"Category not set"} · {t.season||"Season not set"} · {t.is_active?"Active":"Archived"}</small></div>{admin&&<><button type="button" disabled={busy||!t.is_active} onClick={()=>editRecord("team",t)}>Edit</button>{t.is_active&&<button type="button" disabled={busy} onClick={()=>archiveRecord("team",t)}>Archive</button>}</>}</div>):<Empty title="No teams yet" body="No official team records have been entered."/>}</Section>
 <Section title={"Competitions · "+visibleCompetitions.length}>{visibleCompetitions.length?visibleCompetitions.map(c=><div className="sponsor-card admin-sponsor" key={c.id}><div><b>{c.name}</b><small>{sports.find(s=>s.id===c.sport_id)?.name||"Sport"} · {c.season||c.status} · {c.status}</small></div>{admin&&<><button type="button" disabled={busy||c.status==="archived"} onClick={()=>editRecord("competition",c)}>Edit</button>{c.status!=="archived"&&<button type="button" disabled={busy} onClick={()=>archiveRecord("competition",c)}>Archive</button>}</>}</div>):<Empty title="No competitions yet" body="No official competitions have been entered."/>}</Section>
 <Section title={"Fixtures · "+visibleFixtures.length}>{visibleFixtures.length?visibleFixtures.map(f=><div className="sponsor-card admin-sponsor" key={f.id}><div><b>{(f.teams?.name||"CUT")+" vs "+f.opponent}</b><small>{dateLabel(f.starts_at)} · {f.status}{f.home_score!==null&&f.away_score!==null?" · "+f.home_score+"–"+f.away_score:""}</small></div>{admin&&<><button type="button" disabled={busy||f.status==="cancelled"} onClick={()=>editRecord("fixture",f)}>Edit</button>{f.status!=="cancelled"&&<button type="button" disabled={busy} onClick={()=>archiveRecord("fixture",f)}>Cancel fixture</button>}</>}</div>):<Empty title="No fixtures yet" body="No fixtures have been entered."/>}</Section>
 <Section title="Submitted results">{submissions.length?submissions.map(x=><div className="sponsor-card admin-sponsor" key={x.id}><div><b>{(x.fixtures?.teams?.name||"CUT")+" vs "+x.fixtures?.opponent+" · "+x.home_score+"–"+x.away_score}</b><small>{x.review_status}</small></div>{admin&&x.review_status==="pending"&&<><button disabled={busy} onClick={()=>review(x,"accepted")}>Accept</button><button disabled={busy} onClick={()=>review(x,"rejected")}>Reject</button></>}</div>):<Empty title="No submissions" body="Coach result submissions will appear here."/>}</Section>
 <p className="muted">Archiving is non-destructive: teams are deactivated, competitions are marked archived, and fixtures are cancelled. Published results remain in the fixture record. Coaches can submit results only; administrators review and publish them through the atomic database workflow.</p>
 </main></>;
}

function AdminApprovals({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [items,setItems]=useState([]),[stats,setStats]=useState([]),[achievements,setAchievements]=useState([]),[media,setMedia]=useState([]),[history,setHistory]=useState([]),[memberships,setMemberships]=useState([]);
 const [error,setError]=useState(""),[loading,setLoading]=useState(false),[busyKey,setBusyKey]=useState("");
 const [notes,setNotes]=useState({});
 async function load(){
  if(!supabase||!allowed)return;
  setLoading(true);setError("");
  const [a,s,g,m]=await Promise.all([
   supabase.from("athletes").select("id,full_name,preferred_name,approval_status,review_note,sport_id,team_id,position,player_profile_id,gender,nationality,faculty,qualification,year_of_study,student_status,years_representing_cut,squad_number,bio,photo_url,profile_visibility,created_at,sports(name),teams(name,is_active)").eq("approval_status","pending").order("created_at",{ascending:false}),
   supabase.from("athlete_statistics").select("id,athlete_id,season,period_label,competition_id,fixture_id,metrics,approval_status,review_note,created_at,athletes(full_name,preferred_name,position,player_profile_id,sports(name),teams(name))").eq("approval_status","pending").order("created_at",{ascending:false}),
   supabase.from("athlete_achievements").select("id,athlete_id,title,description,category,award_date,competition_id,is_verified,review_status,review_note,created_at,athletes(full_name,preferred_name,player_profile_id,sports(name),teams(name))").eq("review_status","pending").order("created_at",{ascending:false}),
   supabase.from("athlete_media").select("id,athlete_id,title,description,media_type,visibility,approved_at,external_url,storage_path,review_status,review_note,created_at,athletes(full_name,preferred_name,player_profile_id,sports(name),teams(name))").eq("review_status","pending").order("created_at",{ascending:false})
  ]);
  const fail=[a,s,g,m].find(x=>x.error);
  if(fail)setError(fail.error.message);
  else{
   const pendingAthleteIds=(a.data||[]).map(x=>x.id);
   const membershipResult=pendingAthleteIds.length
    ?await supabase.from("athlete_team_memberships").select("id,athlete_id,team_id,sport_id,is_active").in("athlete_id",pendingAthleteIds)
    :{data:[],error:null};
   if(membershipResult.error)setError("Could not verify primary-team memberships: "+membershipResult.error.message);
   setItems(a.data||[]);setStats(s.data||[]);setAchievements(g.data||[]);setMedia(m.data||[]);setMemberships(membershipResult.data||[]);
   const h=await supabase.from("athlete_review_history").select("id,athlete_id,record_type,record_id,from_status,to_status,previous_note,review_note,reviewed_by,reviewed_at,changed_by,changed_at,athletes(full_name,preferred_name,sports(name),teams(name))").order("changed_at",{ascending:false}).limit(100);
   if(h.error)setError("Could not load recent review history: "+h.error.message);else setHistory(h.data||[]);
  }
  setLoading(false);
 }
 useEffect(()=>{load()},[allowed]);
 async function review(kind,item,decision){
  if(!allowed||!supabase||!user?.id)return;
  const key=kind+":"+item.id;
  const note=(notes[key]||"").trim();
  if(decision==="rejected"&&!note){setError("Add a short reason before rejecting this submission.");return;}
  if(kind==="athlete"&&decision==="approved"){
   if(!item.sport_id||!item.team_id){setError("This athlete cannot be approved yet: assign the athlete to a primary sport and team in Athlete Management first.");return;}
   if(item.teams?.is_active===false){setError("This athlete cannot be approved yet: the selected team is inactive. Move the athlete to an active team first.");return;}
   const activeMembership=memberships.some(x=>x.athlete_id===item.id&&x.team_id===item.team_id&&x.sport_id===item.sport_id&&x.is_active);
   if(!activeMembership){setError("This athlete cannot be approved yet: an active membership for the selected primary team is missing. Open Athlete Management, save or reactivate the team membership, then refresh this queue.");return;}
  }
  setBusyKey(key);setError("");
  const now=new Date().toISOString();
  const audit={review_note:note||null,reviewed_by:user.id,reviewed_at:now};
  let table="",payload={...audit};
  if(kind==="athlete"){
   table="athletes";
   payload={...payload,approval_status:decision,verified_by:decision==="approved"?user.id:null,verified_at:decision==="approved"?now:null};
  }else if(kind==="statistics"){
   table="athlete_statistics";
   payload={...payload,approval_status:decision,approved_by:decision==="approved"?user.id:null,approved_at:decision==="approved"?now:null};
  }else if(kind==="achievement"){
   table="athlete_achievements";
   payload={...payload,review_status:decision,is_verified:decision==="approved",verified_by:decision==="approved"?user.id:null,verified_at:decision==="approved"?now:null};
  }else if(kind==="media"){
   table="athlete_media";
   payload={...payload,review_status:decision,approved_by:decision==="approved"?user.id:null,approved_at:decision==="approved"?now:null,visibility:decision==="rejected"?"private":item.visibility};
  }
  const result=await supabase.from(table).update(payload).eq("id",item.id).select("id").maybeSingle();
  if(result.error)setError(result.error.message);
  else if(!result.data)setError("No review action was saved. Your sport assignment may not allow this record.");
  else{setNotes(current=>{const next={...current};delete next[key];return next;});await load();}
  setBusyKey("");
 }
 function reviewHistory(kind,item){
  const rows=history.filter(h=>h.record_type===kind&&h.record_id===item.id);
  if(!rows.length)return null;
  return <div className="review-history"><b>Previous review activity</b>{rows.slice(0,3).map(h=><div key={h.id}><small>{h.from_status||"New"} → {h.to_status} · {dateLabel(h.changed_at)}</small>{h.previous_note&&<p>Previous feedback: {h.previous_note}</p>}{h.review_note&&<p>Reviewer note: {h.review_note}</p>}</div>)}</div>;
 }
 function reviewNote(kind,item){
  const key=kind+":"+item.id;
  return <>{reviewHistory(kind,item)}<label className="review-note-field">Rejection reason<textarea rows="2" placeholder="Explain what needs to be corrected before resubmission" value={notes[key]||""} onChange={e=>setNotes(current=>({...current,[key]:e.target.value}))}/></label></>;
 }
 function actions(kind,item){
  const key=kind+":"+item.id,working=busyKey===key;
  return <div className="review-actions"><button className="btn primary" disabled={Boolean(busyKey)} onClick={()=>review(kind,item,"approved")}>{working?"Saving…":"Approve"}</button><button className="btn secondary" disabled={Boolean(busyKey)} onClick={()=>review(kind,item,"rejected")}>{working?"Saving…":"Reject"}</button></div>;
 }
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="Only sport administrators and super administrators can approve records."/></main></>;
 const total=items.length+stats.length+achievements.length+media.length;
 return <><Header title="Athlete approvals" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">VERIFICATION QUEUE</span><h1>Athlete approvals</h1><p>Review athlete profiles, performance records, achievements and media. Rejections require a reason, and review actions are recorded against the signed-in administrator.</p></div>
  <div className="admin-notice"><ShieldCheck size={18}/><div><b>{loading?"Refreshing review queue…":total+" submissions awaiting review"}</b><p>Only pending submissions are shown. Rejected media is kept private until it is reviewed and approved again.</p></div><button className="btn secondary" disabled={loading||Boolean(busyKey)} onClick={load}>Refresh</button></div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {loading?<div className="loading-state">Loading review queue…</div>:<>
   <Section title={"Athlete profiles · "+items.length}>{items.length?items.map(a=>{const activeMembership=memberships.some(x=>x.athlete_id===a.id&&x.team_id===a.team_id&&x.sport_id===a.sport_id&&x.is_active);const ready=Boolean(a.sport_id&&a.team_id&&a.teams?.is_active!==false&&activeMembership);return <div className="sponsor-card admin-sponsor" key={a.id}><div><b>{a.preferred_name||a.full_name}</b><small>{a.sports?.name||"Sport"} · {a.teams?.name||"No team"} · Pending profile verification · Submitted {dateLabel(a.created_at)}</small><small>Record ID: {a.id} · {a.position||"Position not recorded"}{a.squad_number!==null&&a.squad_number!==undefined?" · #"+a.squad_number:""} · {a.student_status||"Student status not recorded"}{a.year_of_study?" · Year "+a.year_of_study:""}</small>{a.bio&&<p>{a.bio}</p>}{a.player_profile_id&&<a href={"/players/"+a.player_profile_id}>Open linked player profile</a>}<p className={ready?"success-message":"form-error"}>{ready?"Ready for approval · active primary-team membership verified":!a.team_id?"Action required · assign a primary team":a.teams?.is_active===false?"Action required · selected team is inactive":!activeMembership?"Action required · active primary-team membership missing":"Action required · confirm sport and team assignment"}</p>{reviewNote("athlete",a)}{actions("athlete",a)}</div></div>}):<Empty title="No athlete profiles awaiting approval" body="New registrations will appear here."/>}</Section>
   <Section title={"Performance statistics · "+stats.length}>{stats.length?stats.map(x=><div className="sponsor-card admin-sponsor" key={x.id}><div><b>{(x.athletes?.preferred_name||x.athletes?.full_name||"Athlete")+" · "+(x.season||x.period_label||"Statistics")}</b><small>{x.athletes?.sports?.name||"Sport"} · {x.athletes?.teams?.name||"Team not recorded"}{x.athletes?.position?" · "+x.athletes.position:""} · Submitted {dateLabel(x.created_at)}</small><small>Record ID: {x.id} · Competition: {x.competition_id||"Not linked"} · Fixture: {x.fixture_id||"Not linked"}</small><div className="performance-metric-chips">{Object.entries(x.metrics||{}).map(([key,value])=><span key={key}><b>{String(value)}</b> {key.replaceAll("_"," ")}</span>)}</div>{x.athletes?.player_profile_id&&<a href={"/players/"+x.athletes.player_profile_id}>Open linked player profile</a>}{reviewNote("statistics",x)}{actions("statistics",x)}</div></div>):<Empty title="No statistics awaiting approval" body="Pending statistics will appear here."/>}</Section>
   <Section title={"Achievements · "+achievements.length}>{achievements.length?achievements.map(x=><div className="sponsor-card admin-sponsor" key={x.id}><div><b>{(x.athletes?.preferred_name||x.athletes?.full_name||"Athlete")+" · "+x.title}</b><small>{x.athletes?.sports?.name||"Sport"} · {x.athletes?.teams?.name||"Team not recorded"} · Submitted {dateLabel(x.created_at)}</small><small>Record ID: {x.id} · {x.category||"Category not recorded"} · Award date: {dateLabel(x.award_date)} · Competition: {x.competition_id||"Not linked"}</small><p>{x.description||"Achievement submitted for verification"}</p>{x.athletes?.player_profile_id&&<a href={"/players/"+x.athletes.player_profile_id}>Open linked player profile</a>}{reviewNote("achievement",x)}{actions("achievement",x)}</div></div>):<Empty title="No achievements awaiting approval" body="Pending achievements will appear here."/>}</Section>
   <Section title={"Athlete media · "+media.length}>{media.length?media.map(x=><div className="sponsor-card admin-sponsor" key={x.id}><div><b>{(x.athletes?.preferred_name||x.athletes?.full_name||"Athlete")+" · "+(x.title||x.media_type)}</b><small>{x.athletes?.sports?.name||"Sport"} · {x.athletes?.teams?.name||"Team not recorded"} · {x.media_type} · Submitted {dateLabel(x.created_at)}</small><small>Record ID: {x.id} · Submitted visibility: {x.visibility}</small>{x.description&&<p>{x.description}</p>}{x.athletes?.player_profile_id&&<a href={"/players/"+x.athletes.player_profile_id}>Open linked player profile</a>}{x.external_url&&<a href={x.external_url} target="_blank" rel="noreferrer">Open submitted media</a>}{reviewNote("media",x)}{actions("media",x)}</div></div>):<Empty title="No media awaiting approval" body="Pending media will appear here."/>}</Section>
   <Section title={"Recent review history · "+history.length}>{history.length?history.map(h=><div className="sponsor-card admin-sponsor" key={h.id}><div><b>{h.athletes?.preferred_name||h.athletes?.full_name||"Athlete"} · {({athlete:"Profile",statistics:"Statistics",achievement:"Achievement",media:"Media"})[h.record_type]||h.record_type}</b><small>{h.from_status||"New"} → {h.to_status} · {dateLabel(h.changed_at)}</small>{h.previous_note&&<p>Previous feedback: {h.previous_note}</p>}{h.review_note&&<p>Decision note: {h.review_note}</p>}</div></div>):<Empty title="No review history available" body="Review decisions and resubmissions will appear here when recorded for your assigned sports."/>}</Section>
  </>}
 </main></>;
}

function AdminEditorial({roles,user,sports}) {
 const isSuper=roles.includes("super_admin");
 const allowed=isSuper||roles.includes("sport_admin");
 const blankArticle={sport_id:"",title:"",slug:"",excerpt:"",body:"",cover_image_url:"",status:"draft",published_at:null};
 const blankEvent={sport_id:"",title:"",description:"",venue:"",starts_at:"",ends_at:"",published:false,ticketed:false,ticket_price:"",ticket_quantity:""};
 const [articles,setArticles]=useState([]),[events,setEvents]=useState([]),[error,setError]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false);
 const [editingArticle,setEditingArticle]=useState(null),[editingEvent,setEditingEvent]=useState(null);
 const [article,setArticle]=useState(blankArticle),[event,setEvent]=useState(blankEvent);
 async function load(){
  if(!supabase||!allowed)return;
  setLoading(true);setError("");
  const [a,e]=await Promise.all([
   supabase.from("articles").select("id,title,slug,excerpt,body,cover_image_url,status,published_at,author_id,sport_id,sports(name)").order("created_at",{ascending:false}),
   supabase.from("events").select("id,title,description,venue,starts_at,ends_at,ticketed,published,archived_at,sport_id,sports(name)").order("starts_at")
  ]);
  const fail=a.error||e.error;
  if(fail)setError(fail.message);
  else{setArticles(a.data||[]);setEvents(e.data||[]);}
  setLoading(false);
 }
 useEffect(()=>{load()},[allowed]);
 function resetArticle(){setEditingArticle(null);setArticle(blankArticle);setError("");}
 function resetEvent(){setEditingEvent(null);setEvent(blankEvent);setError("");}
 function editArticle(item){
  setEditingArticle(item.id);
  setArticle({sport_id:item.sport_id||"",title:item.title||"",slug:item.slug||"",excerpt:item.excerpt||"",body:item.body||"",cover_image_url:item.cover_image_url||"",status:item.status,published_at:item.published_at});
  setError("");
 }
 function editEvent(item){
  setEditingEvent(item.id);
  setEvent({sport_id:item.sport_id||"",title:item.title||"",description:item.description||"",venue:item.venue||"",starts_at:item.starts_at?new Date(item.starts_at).toISOString().slice(0,16):"",ends_at:item.ends_at?new Date(item.ends_at).toISOString().slice(0,16):"",published:item.published,ticketed:item.ticketed,ticket_price:"",ticket_quantity:""});
  setError("");
 }
 async function saveArticle(e){
  e.preventDefault();if(!allowed||!supabase||!user)return;
  const slug=(article.slug||article.title).toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
  if(!slug){setError("Add a valid headline or URL slug.");return;}
  setBusy(true);setError("");
  const payload={sport_id:article.sport_id||null,title:article.title.trim(),slug,excerpt:article.excerpt.trim()||null,body:article.body.trim()||null,cover_image_url:article.cover_image_url.trim()||null,status:article.status,published_at:article.status==="published"?(article.published_at||new Date().toISOString()):null};
  const response=editingArticle
   ?await supabase.from("articles").update(payload).eq("id",editingArticle).select("id").maybeSingle()
   :await supabase.from("articles").insert({...payload,author_id:user.id}).select("id").single();
  if(response.error)setError(response.error.message);
  else if(!response.data)setError("No article was changed. Check your author and sport assignment permissions.");
  else{resetArticle();await load();}
  setBusy(false);
 }
 async function saveEvent(e){
  e.preventDefault();if(!allowed||!supabase)return;
  if(!event.starts_at){setError("Choose an event start date and time.");return;}
  if(event.ends_at&&new Date(event.ends_at)<new Date(event.starts_at)){setError("Event end time cannot be earlier than its start time.");return;}
  if(!editingEvent&&event.ticketed&&(Number(event.ticket_price)<2||!Number.isInteger(Number(event.ticket_quantity))||Number(event.ticket_quantity)<1)){setError("Ticketed events need a ticket price of at least R2 and a positive whole-number ticket quantity.");return;}
  setBusy(true);setError("");
  const payload={sport_id:event.sport_id||null,title:event.title.trim(),description:event.description.trim()||null,venue:event.venue.trim()||null,starts_at:new Date(event.starts_at).toISOString(),ends_at:event.ends_at?new Date(event.ends_at).toISOString():null,published:Boolean(event.published&&!events.find(item=>item.id===editingEvent)?.archived_at),ticketed:editingEvent?event.ticketed:Boolean(event.ticketed)};
  const response=editingEvent
   ?await supabase.from("events").update(payload).eq("id",editingEvent).select("id").maybeSingle()
   :await supabase.from("events").insert(payload).select("id").single();
  if(response.error)setError(response.error.message);
  else if(!response.data)setError("No event was changed. Check your sport assignment permissions.");
  else{
   let ticketError=null;
   if(!editingEvent&&event.ticketed){
    const created=await supabase.from("event_ticket_types").insert({event_id:response.data.id,name:"General Admission",price_cents:Math.round(Number(event.ticket_price)*100),quantity_available:Number(event.ticket_quantity),max_per_order:6,is_active:true});
    ticketError=created.error;
   }
   resetEvent();await load();
   if(ticketError)setError("Event saved, but the general admission ticket type could not be created: "+ticketError.message);
  }
  setBusy(false);
 }
 async function setArticleStatus(item,status){
  if(!allowed||!supabase)return;
  setBusy(true);setError("");
  const payload={status,published_at:status==="published"?(item.published_at||new Date().toISOString()):null};
  const {error}=await supabase.from("articles").update(payload).eq("id",item.id);
  if(error)setError(error.message);else await load();
  setBusy(false);
 }
 async function setEventPublished(item,published){
  if(!allowed||!supabase||item.archived_at)return;
  setBusy(true);setError("");
  const {error}=await supabase.from("events").update({published}).eq("id",item.id);
  if(error)setError(error.message);else await load();
  setBusy(false);
 }
 async function archiveEvent(item,restore=false){
  if(!allowed||!supabase)return;
  const message=restore?"Restore this event as an unpublished draft?":"Archive this event? It will be unpublished and ticket sales will stop. Existing ticket and order history will be retained.";
  if(!window.confirm(message))return;
  setBusy(true);setError("");
  const {error}=await supabase.from("events").update({archived_at:restore?null:new Date().toISOString(),published:false}).eq("id",item.id);
  if(error)setError(error.message);else await load();
  setBusy(false);
 }
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="Only sport administrators and super administrators can publish news and events."/></main></>;
 const sportOptions=sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>);
 return <><Header title="News & events" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">PUBLISHING WORKSPACE</span><h1>News & events</h1><p>Manage stories and event records. Sport administrators are restricted by assigned sport scope; institution-wide content is reserved for super administrators.</p></div>
  <form className="form-card" onSubmit={saveArticle}><h3>{editingArticle?"Edit story":"New story"}</h3>
   <label>Sport scope<select required={!isSuper} value={article.sport_id} onChange={e=>setArticle({...article,sport_id:e.target.value})}><option value="" disabled={!isSuper}>Institution-wide {isSuper?"(super administrator)": "(super administrator only)"}</option>{sportOptions}</select></label>
   {!isSuper&&!editingArticle&&<p className="muted">Choose a sport assigned to your administrator account. Institution-wide publishing is restricted to the super administrator.</p>}
   <label>Headline<input required maxLength="180" value={article.title} onChange={e=>setArticle({...article,title:e.target.value})}/></label>
   <label>Slug<input maxLength="200" value={article.slug} onChange={e=>setArticle({...article,slug:e.target.value})} placeholder="generated-from-headline"/></label>
   <label>Summary<textarea maxLength="500" value={article.excerpt} onChange={e=>setArticle({...article,excerpt:e.target.value})}/></label>
   <label>Story body<textarea required maxLength="50000" value={article.body} onChange={e=>setArticle({...article,body:e.target.value})}/></label>
   <label>Cover image URL<input type="url" value={article.cover_image_url} onChange={e=>setArticle({...article,cover_image_url:e.target.value})}/></label>
   <label>Workflow<select value={article.status} onChange={e=>setArticle({...article,status:e.target.value})}><option value="draft">Save draft</option><option value="published">Publish now</option><option value="archived">Archive</option></select></label>
   <div className="admin-form-actions"><button className="btn primary" disabled={busy}>{busy?"Saving…":editingArticle?"Save story changes":"Save story"}</button>{editingArticle&&<button type="button" onClick={resetArticle}>Cancel edit</button>}</div>
  </form>
  <form className="form-card" onSubmit={saveEvent}><h3>{editingEvent?"Edit event":"New event"}</h3>
   <label>Sport scope<select required={!isSuper} value={event.sport_id} onChange={e=>setEvent({...event,sport_id:e.target.value})}><option value="" disabled={!isSuper}>Institution-wide {isSuper?"(super administrator)": "(super administrator only)"}</option>{sportOptions}</select></label>
   <label>Event name<input required maxLength="180" value={event.title} onChange={e=>setEvent({...event,title:e.target.value})}/></label>
   <label>Description<textarea maxLength="5000" value={event.description} onChange={e=>setEvent({...event,description:e.target.value})}/></label>
   <label>Venue<input maxLength="240" value={event.venue} onChange={e=>setEvent({...event,venue:e.target.value})}/></label>
   <label>Start<input type="datetime-local" required value={event.starts_at} onChange={e=>setEvent({...event,starts_at:e.target.value})}/></label>
   <label>End<input type="datetime-local" min={event.starts_at||undefined} value={event.ends_at} onChange={e=>setEvent({...event,ends_at:e.target.value})}/></label>
   {editingEvent?<p className="muted">Ticket configuration is preserved while editing event details. Existing ticket inventory and orders are not modified.</p>:<><label className="check-label"><input type="checkbox" checked={event.ticketed} onChange={e=>setEvent({...event,ticketed:e.target.checked})}/> Ticketed event</label>{event.ticketed&&<><label>General admission price (R)<input type="number" min="2" step="0.01" required value={event.ticket_price} onChange={e=>setEvent({...event,ticket_price:e.target.value})}/></label><label>Tickets available<input type="number" min="1" step="1" required value={event.ticket_quantity} onChange={e=>setEvent({...event,ticket_quantity:e.target.value})}/></label></>}</>}
   <label className="check-label"><input type="checkbox" checked={event.published} disabled={Boolean(editingEvent&&events.find(item=>item.id===editingEvent)?.archived_at)} onChange={e=>setEvent({...event,published:e.target.checked})}/> Publish event</label>
   <div className="admin-form-actions"><button className="btn primary" disabled={busy}>{busy?"Saving…":editingEvent?"Save event changes":"Save event"}</button>{editingEvent&&<button type="button" onClick={resetEvent}>Cancel edit</button>}</div>
  </form>
  {error&&<p className="form-error">{error}</p>}
  <Section title="Stories">{loading?<p className="muted">Loading stories…</p>:articles.length?articles.map(item=><div className="sponsor-card admin-sponsor" key={item.id}><div><b>{item.title}</b><small>{item.sports?.name||"Institution-wide"} · {item.status}</small></div>{canEditArticle(item)&&<><button type="button" disabled={busy} onClick={()=>editArticle(item)}>Edit</button>{item.status==="published"?<button type="button" disabled={busy} onClick={()=>setArticleStatus(item,"draft")}>Unpublish</button>:item.status!=="archived"?<button type="button" disabled={busy} onClick={()=>setArticleStatus(item,"published")}>Publish</button>:<button type="button" disabled={busy} onClick={()=>setArticleStatus(item,"draft")}>Restore</button>}{item.status!=="archived"&&<button type="button" disabled={busy} onClick={()=>setArticleStatus(item,"archived")}>Archive</button>}</>}</div>):<Empty title="No stories yet" body="No article records have been created."/>}</Section>
  <Section title="Events">{loading?<p className="muted">Loading events…</p>:events.length?events.map(item=><div className="sponsor-card admin-sponsor" key={item.id}><div><b>{item.title}</b><small>{item.sports?.name||"Institution-wide"} · {dateLabel(item.starts_at)} · {item.archived_at?"Archived":item.published?"Published":"Draft"}</small></div><button type="button" disabled={busy} onClick={()=>editEvent(item)}>Edit</button>{item.archived_at?<button type="button" disabled={busy} onClick={()=>archiveEvent(item,true)}>Restore</button>:<><button type="button" disabled={busy} onClick={()=>setEventPublished(item,!item.published)}>{item.published?"Unpublish":"Publish"}</button><button type="button" disabled={busy} onClick={()=>archiveEvent(item)}>Archive</button></>}</div>):<Empty title="No events yet" body="No event records have been created."/>}</Section>
  <p className="muted">Archiving an event unpublishes it and stops public ticket availability while retaining ticket and order history. Editing an existing event does not change ticket prices or inventory.</p>
 </main></>;
}

function AdminSponsors({user,roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[editing,setEditing]=useState(null);
 const blank={name:"",slug:"",description:"",logo_url:"",website_url:"",sponsorship_tier:"",display_order:0,is_active:true};
 const [form,setForm]=useState(blank);
 async function load(){if(!supabase||!allowed)return;const {data,error}=await supabase.from("sponsors").select("id,name,slug,description,logo_url,website_url,sponsorship_tier,display_order,is_active").order("display_order");if(error)setError(error.message);else setItems(data||[]);}
 useEffect(()=>{load()},[allowed]);
 function edit(item){setEditing(item.id);setForm({...blank,...item});setError("");}
 function reset(){setEditing(null);setForm(blank);setError("");}
 async function save(e){e.preventDefault();if(!allowed||!supabase)return;setBusy(true);setError("");const payload={name:form.name.trim(),slug:(form.slug||form.name).trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,""),description:form.description||null,logo_url:form.logo_url||null,website_url:form.website_url||null,sponsorship_tier:form.sponsorship_tier||null,display_order:Number(form.display_order)||0,is_active:Boolean(form.is_active)};const result=editing?await supabase.from("sponsors").update(payload).eq("id",editing):await supabase.from("sponsors").insert(payload);if(result.error)setError(result.error.message);else{reset();await load();}setBusy(false);}
 async function archive(id){if(!allowed||!supabase)return;const {error}=await supabase.from("sponsors").update({is_active:false}).eq("id",id);if(error)setError(error.message);else load();}
 if(!allowed)return <><Header title="Admin access required" back/><main className="page"><Empty title="Restricted area" body="This account does not have a CUT Sport administrator role."/></main></>;
 return <><Header title="Sport admin" back/><main className="page"><div className="page-intro"><span className="eyebrow">ROLE-SECURED MANAGEMENT</span><h1>Sponsor directory</h1><p>Manage active sponsor profiles. Database permissions remain the final authority.</p></div>
 <form className="form-card" onSubmit={save}><h3>{editing?"Edit sponsor":"Add sponsor"}</h3>
 <label>Organisation name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
 <label>Slug<input value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="generated-from-name"/></label>
 <label>Description<textarea value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})}/></label>
 <label>Logo URL<input type="url" value={form.logo_url||""} onChange={e=>setForm({...form,logo_url:e.target.value})}/></label>
 <label>Website URL<input type="url" value={form.website_url||""} onChange={e=>setForm({...form,website_url:e.target.value})}/></label>
 <label>Sponsorship tier<input value={form.sponsorship_tier||""} onChange={e=>setForm({...form,sponsorship_tier:e.target.value})}/></label>
 <label>Display order<input type="number" value={form.display_order??0} onChange={e=>setForm({...form,display_order:e.target.value})}/></label>
 <label className="check-label"><input type="checkbox" checked={Boolean(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked})}/> Published / active</label>
 <button className="btn primary" disabled={busy}>{busy?"Saving…":editing?"Save changes":"Create sponsor"}</button>{editing&&<button type="button" onClick={reset}>Cancel edit</button>}{error&&<p className="form-error">{error}</p>}</form>
 <Section title="Existing sponsors">{items.length?items.map(item=><div className="sponsor-card admin-sponsor" key={item.id}><div><b>{item.name}</b><small>{item.is_active?"Active":"Archived"} · {item.sponsorship_tier||"No tier"}</small></div><button onClick={()=>edit(item)}>Edit</button>{item.is_active&&<button onClick={()=>archive(item.id)}>Archive</button>}</div>):<Empty title="No sponsor records" body="Add an approved sponsor profile when the details are available."/>}</Section>
 </main></>;
}





function AdminInternationalAppearances({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const isSuper=roles.includes("super_admin");
 const [players,setPlayers]=useState([]),[sports,setSports]=useState([]),[competitions,setCompetitions]=useState([]),[pending,setPending]=useState([]);
 const [playerId,setPlayerId]=useState(""),[sportId,setSportId]=useState(""),[country,setCountry]=useState("South Africa"),[nationalTeam,setNationalTeam]=useState(""),[eventName,setEventName]=useState(""),[competitionId,setCompetitionId]=useState(""),[season,setSeason]=useState(""),[appearanceDate,setAppearanceDate]=useState(localDateKey()),[opponent,setOpponent]=useState(""),[sourceUrl,setSourceUrl]=useState(""),[metricsText,setMetricsText]=useState("{}");
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  setBusy(true);setError("");
  const [p,s,c]=await Promise.all([
   supabase.from("player_profiles").select("id,full_name").order("full_name").limit(1000),
   supabase.from("sports").select("id,name").eq("is_active",true).order("display_order"),
   supabase.from("competitions").select("id,name,season,sport_id").order("start_date",{ascending:false}).limit(500)
  ]);
  const failed=[p,s,c].find(x=>x.error);if(failed)setError(failed.error.message);
  setPlayers(p.data||[]);setSports(s.data||[]);setCompetitions(c.data||[]);
  if(isSuper){const r=await supabase.from("player_international_appearances").select("id,player_name,country,national_team,event_name,season,appearance_date,opponent,source_url,metrics,approval_status,player_profiles(full_name),sports(name)").eq("approval_status","pending").order("created_at",{ascending:true}).limit(100);if(r.error)setError(r.error.message);setPending(r.data||[]);}
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed,isSuper]);
 const selectedPlayer=players.find(x=>x.id===playerId);
 const selectedSport=sports.find(x=>x.id===sportId);
 const matchingCompetitions=competitions.filter(x=>!sportId||x.sport_id===sportId);
 async function submit(e){
  e.preventDefault();if(!supabase||!user?.id||!allowed)return;
  let metrics;try{metrics=JSON.parse(metricsText||"{}");if(!metrics||Array.isArray(metrics)||typeof metrics!=="object")throw new Error();}catch{setError("Statistics must be a valid JSON object, for example { \"caps\": 1, \"goals\": 2 }.");return;}
  if(!selectedPlayer||!selectedSport||!country.trim()||!appearanceDate||!sourceUrl.trim()){setError("Complete the player, sport, country, date and source fields.");return;}
  setBusy(true);setError("");setMessage("");
  const {error}=await supabase.from("player_international_appearances").insert({player_profile_id:selectedPlayer.id,player_name:selectedPlayer.full_name,sport_id:sportId,country:country.trim(),national_team:nationalTeam.trim()||null,event_name:eventName.trim()||null,competition_id:competitionId||null,season:season.trim()||null,appearance_date:appearanceDate,opponent:opponent.trim()||null,source_url:sourceUrl.trim(),metrics,recorded_by:user.id});
  if(error)setError(error.message);else{setMessage("International appearance saved and automatically confirmed from its verified source.");setOpponent("");setSourceUrl("");setMetricsText("{}");await load();}
  setBusy(false);
 }
 async function review(id,status){
  if(!isSuper||!supabase||busy)return;
  setBusy(true);setError("");const {error}=await supabase.from("player_international_appearances").update({approval_status:status,approved_by:status==="approved"?user.id:null,approved_at:status==="approved"?new Date().toISOString():null}).eq("id",id);
  if(error)setError(error.message);else{setMessage(status==="approved"?"International appearance approved and added to the player profile.":"International appearance rejected.");await load();}
  setBusy(false);
 }
 if(!allowed)return <><Header title="International appearances" back/><main className="page"><Empty title="Access restricted" body="Only authorised sport administrators can submit international records."/></main></>;
 return <><Header title="International appearances" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · INTERNATIONAL HONOURS</span><h1>Representing<br/><em>the country.</em></h1><p>Record verified appearances for national teams. Approved records become part of the player's public career history.</p></div>
  {error&&<p className="form-error">{error}</p>}{message&&<p className="success-message">{message}</p>}
  <form className="form-card" onSubmit={submit}>
   <h2>Record an international appearance</h2>
   <label>Player<select required value={playerId} onChange={e=>setPlayerId(e.target.value)}><option value="">Select player</option>{players.map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>
   <label>Sport<select required value={sportId} onChange={e=>{setSportId(e.target.value);setCompetitionId("");}}><option value="">Select sport</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>Country represented<input required value={country} onChange={e=>setCountry(e.target.value)} placeholder="e.g. South Africa"/></label>
   <label>National team / age group<input value={nationalTeam} onChange={e=>setNationalTeam(e.target.value)} placeholder="e.g. South Africa U21"/></label>
   <label>Event / tournament<input value={eventName} onChange={e=>setEventName(e.target.value)} placeholder="e.g. Junior World Cup"/></label>
   <label>Linked competition<select value={competitionId} onChange={e=>setCompetitionId(e.target.value)}><option value="">Not linked</option>{matchingCompetitions.map(c=><option key={c.id} value={c.id}>{c.name} {c.season||""}</option>)}</select></label>
   <label>Season<input value={season} onChange={e=>setSeason(e.target.value)} placeholder="e.g. 2026"/></label>
   <label>Appearance date<input type="date" required value={appearanceDate} onChange={e=>setAppearanceDate(e.target.value)}/></label>
   <label>Opponent (optional)<input value={opponent} onChange={e=>setOpponent(e.target.value)}/></label>
   <label>Statistics JSON<input value={metricsText} onChange={e=>setMetricsText(e.target.value)} placeholder='{"caps":1,"goals":2}'/></label>
   <label>Verified source URL<input type="url" required value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://…"/></label>
   <button className="btn primary" disabled={busy}>{busy?"Submitting…":"Save confirmed international appearance"}</button>
  </form>
  {isSuper&&<Section title="Pending international records">{pending.length?pending.map(r=><article className="player-claim-admin" key={r.id}><b>{r.player_profiles?.full_name||r.player_name} · {r.country}</b><small>{r.sports?.name||"Sport"} · {r.national_team||"National team"} · {r.event_name||"Event"} · {r.appearance_date}</small>{r.opponent&&<p>vs {r.opponent}</p>}<a href={r.source_url} target="_blank" rel="noreferrer">Verify source ↗</a><div><button disabled={busy} onClick={()=>review(r.id,"approved")}>Approve</button><button disabled={busy} onClick={()=>review(r.id,"rejected")}>Reject</button></div></article>):<p className="muted">No pending international records.</p>}</Section>}
 </main></>;
}

function AdminMatchStatistics({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach"].includes(r));
 const [sports,setSports]=useState([]),[teams,setTeams]=useState([]),[competitions,setCompetitions]=useState([]),[fixtures,setFixtures]=useState([]),[players,setPlayers]=useState([]),[records,setRecords]=useState([]),[reviewHistory,setReviewHistory]=useState([]),[submitters,setSubmitters]=useState([]);
 const localDate=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
 const [sportId,setSportId]=useState(""),[teamId,setTeamId]=useState(""),[teamName,setTeamName]=useState(""),[competitionId,setCompetitionId]=useState(""),[fixtureId,setFixtureId]=useState(""),[playerId,setPlayerId]=useState(""),[opponent,setOpponent]=useState(""),[matchDate,setMatchDate]=useState(localDate),[sourceUrl,setSourceUrl]=useState(""),[metrics,setMetrics]=useState([{key:"",value:""}]);
 const [reviewNotes,setReviewNotes]=useState({}),[editingRecordId,setEditingRecordId]=useState(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  setBusy(true);setError("");
  const [s,t,c,f,p,m,h,u]=await Promise.all([
   supabase.from("sports").select("id,name").eq("is_active",true).order("display_order"),
   supabase.from("teams").select("id,name,sport_id,is_active").eq("is_active",true).order("name"),
   supabase.from("competitions").select("id,name,sport_id,season,status").neq("status","archived").order("start_date",{ascending:false}),
   supabase.from("fixtures").select("id,sport_id,team_id,competition_id,opponent,starts_at,status").order("starts_at",{ascending:false}).limit(500),
   supabase.from("player_profiles").select("id,full_name,display_name").order("full_name").limit(1000),
   supabase.from("player_match_statistics").select("id,player_name,player_profile_id,sport_id,team_id,competition_id,team_name,opponent,match_date,metrics,source_url,approval_status,review_note,approved_by,approved_at,recorded_by,created_at,sports(name),teams(name),competitions(name)").order("match_date",{ascending:false}).limit(300),
   supabase.from("player_match_statistics_review_history").select("id,record_id,previous_status,new_status,review_note,reviewer_id,reviewed_at").order("reviewed_at",{ascending:false}).limit(500),
   supabase.rpc("match_statistics_submitters")
  ]);
  const failed=[s,t,c,f,p,m,h,u].find(x=>x.error);
  if(failed)setError(failed.error.message);
  setSports(s.data||[]);setTeams(t.data||[]);setCompetitions(c.data||[]);setFixtures(f.data||[]);setPlayers(p.data||[]);setRecords(m.data||[]);setReviewHistory(h.data||[]);setSubmitters(u.data||[]);
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed]);
 const selectedPlayer=players.find(p=>p.id===playerId);
 const selectedTeam=teams.find(t=>t.id===teamId);
 const availableTeams=teams.filter(t=>t.sport_id===sportId);
 const availableComps=competitions.filter(c=>c.sport_id===sportId);
 const availableFixtures=fixtures.filter(f=>(!sportId||f.sport_id===sportId)&&(!teamId||!f.team_id||f.team_id===teamId));
 async function submit(e){
  e.preventDefault();
  if(!supabase||!user?.id)return;
  if(!selectedPlayer){setError("Choose a player profile.");return}
  if(!sportId||!(teamName.trim()||selectedTeam?.name)||!opponent.trim()||!matchDate||!sourceUrl.trim()){setError("Complete the sport, team or franchise, opponent, match date and source URL.");return}
  let parsed;
  try{parsed=Object.fromEntries(metrics.filter(x=>x.key.trim()&&x.value!=="").map(x=>[x.key.trim().toLowerCase().replace(/[^a-z0-9_]+/g,"_"),Number(x.value)]));}
  catch{setError("Check the statistics values.");return}
  if(metrics.some(x=>x.key.trim()&&(!Number.isFinite(Number(x.value))||x.value===""))){setError("Every statistic needs a valid numeric value.");return}
  if(!Object.keys(parsed).length){setError("Add at least one numeric statistic. Use a value of 0 only when a zero is verified.");return}
  setBusy(true);setError("");setMessage("");
  const payload={player_name:selectedPlayer.full_name,player_profile_id:selectedPlayer.id,sport_id:sportId,team_id:teamId||null,competition_id:competitionId||null,fixture_id:fixtureId||null,team_name:teamName.trim()||selectedTeam?.name||"CUT",opponent:opponent.trim(),match_date:matchDate,metrics:parsed,source_url:sourceUrl.trim(),approval_status:"pending",recorded_by:user.id};
  const result=editingRecordId
   ? await supabase.from("player_match_statistics").update({...payload,review_note:null}).eq("id",editingRecordId).eq("approval_status","correction_requested")
   : await supabase.from("player_match_statistics").insert(payload);
  if(result.error)setError(result.error.message);else{setMessage(editingRecordId?"Corrected match appearance saved and automatically confirmed from its linked player profile and source.":"Match appearance saved and automatically confirmed from its linked player profile and source.");setEditingRecordId(null);setPlayerId("");setFixtureId("");setOpponent("");setSourceUrl("");setMetrics([{key:"",value:""}]);await load()}
  setBusy(false);
 }
 async function review(record,status){
  if(!supabase||busy)return;
  const note=(reviewNotes[record.id]||"").trim();
  if((status==="rejected"||status==="correction_requested")&&!note){setError("Add a review note explaining the rejection or required correction.");return}
  setBusy(true);setError("");setMessage("");
  const patch={approval_status:status,approved_by:status==="approved"?user.id:null,approved_at:status==="approved"?new Date().toISOString():null,review_note:note||null,updated_at:new Date().toISOString()};
  const {error}=await supabase.from("player_match_statistics").update(patch).eq("id",record.id).eq("approval_status","pending");
  if(error)setError(error.message);else{setMessage(status==="approved"?"Record approved and published to the player's profile.":"Record rejected. The reason has been saved for the audit trail.");setReviewNotes(old=>({...old,[record.id]:""}));await load()}
  setBusy(false);
 }
 const pending=records.filter(r=>r.approval_status==="pending");
 const approved=records.filter(r=>r.approval_status==="approved");
 const rejected=records.filter(r=>r.approval_status==="rejected");
 const corrections=records.filter(r=>r.approval_status==="correction_requested"&&r.recorded_by===user?.id);
 const returnedForCorrection=records.filter(r=>r.approval_status==="correction_requested");
 const overdue=pending.filter(r=>r.created_at&&Date.now()-new Date(r.created_at).getTime()>48*60*60*1000);
 const submitterByRecord=Object.fromEntries(submitters.map(x=>[x.record_id,x.submitter_name]));
 const firstReviewHours=records.flatMap(r=>{const first=reviewHistory.filter(h=>h.record_id===r.id&&["approved","rejected","correction_requested"].includes(h.new_status)).sort((a,b)=>new Date(a.reviewed_at)-new Date(b.reviewed_at))[0];if(!first||!r.created_at)return [];const hours=(new Date(first.reviewed_at)-new Date(r.created_at))/3600000;return Number.isFinite(hours)&&hours>=0?[hours]:[]});
 const averageFirstReviewHours=firstReviewHours.length?firstReviewHours.reduce((a,b)=>a+b,0)/firstReviewHours.length:null;
 const waitingLabel=value=>{const ms=Date.now()-new Date(value).getTime();if(!Number.isFinite(ms)||ms<0)return "just submitted";const hours=Math.floor(ms/3600000);return hours<1?"less than 1 hour":hours<24?hours+"h":Math.floor(hours/24)+"d "+(hours%24)+"h"};
 if(!allowed)return <><Header title="Match statistics access required" back/><main className="page"><Empty title="Restricted area" body="A coach, assigned sport administrator or super administrator role is required."/></main></>;
 return <><Header title="Match statistics" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · PERFORMANCE DATA</span><h1>Match-by-match records.</h1><p>Record source-backed match appearances. Linked player records with a verified source are automatically confirmed and published; only records needing correction remain in the review queue.</p></div>
  <div className="admin-stats"><div><b>{records.length}</b><small>Records loaded</small></div><div><b>{pending.length}</b><small>Awaiting review</small></div><div><b>{overdue.length}</b><small>Waiting over 48 hours</small></div><div><b>{approved.length}</b><small>Approved & published</small></div><div><b>{rejected.length}</b><small>Rejected records</small></div><div><b>{returnedForCorrection.length}</b><small>Returned for correction</small></div><div><b>{averageFirstReviewHours===null?"—":averageFirstReviewHours.toFixed(1)+"h"}</b><small>Average first review time</small></div></div>
  <form className="form-card" onSubmit={submit}>
   <h3>{editingRecordId?"Correct and resubmit match record":"Record a match appearance"}</h3>
   {editingRecordId&&<p className="admin-notice">You are editing a record returned for correction. Its player identity is locked, and the original review note remains in its audit history. <button type="button" className="btn secondary" onClick={()=>{setEditingRecordId(null);setMessage("");}}>Cancel correction</button></p>}
   <label>Sport<select required value={sportId} onChange={e=>{setSportId(e.target.value);setTeamId("");setTeamName("");setCompetitionId("");setFixtureId("");}}><option value="">Choose sport</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>Existing team (optional link)<select value={teamId} onChange={e=>{const v=e.target.value;setTeamId(v);setFixtureId("");const t=teams.find(x=>x.id===v);if(t)setTeamName(t.name)}}><option value="">Enter team name manually</option>{availableTeams.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><label>Team / franchise name<input required maxLength="160" value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="e.g. Free State Crinums, Cape Town Tigers, CUT Ixias"/></label>
   <label>Player profile<select required value={playerId} onChange={e=>setPlayerId(e.target.value)}><option value="">Choose player</option>{players.map(p=><option key={p.id} value={p.id}>{p.display_name||p.full_name}</option>)}</select></label>
   <label>Competition (optional)<select value={competitionId} onChange={e=>setCompetitionId(e.target.value)}><option value="">Not linked to a competition</option>{availableComps.map(c=><option key={c.id} value={c.id}>{c.name}{c.season?" · "+c.season:""}</option>)}</select></label>
   <label>Existing fixture (optional)<select value={fixtureId} onChange={e=>{const v=e.target.value;setFixtureId(v);const match=fixtures.find(f=>f.id===v);if(match){setOpponent(match.opponent);setMatchDate(()=>{const d=new Date(match.starts_at);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)});if(match.competition_id)setCompetitionId(match.competition_id)}}}><option value="">Enter match details manually</option>{availableFixtures.map(f=><option key={f.id} value={f.id}>{f.opponent} · {new Date(f.starts_at).toLocaleDateString("en-ZA")} · {f.status}</option>)}</select></label>
   <label>Opponent<input required maxLength="160" value={opponent} onChange={e=>setOpponent(e.target.value)}/></label>
   <label>Match date<input required type="date" value={matchDate} onChange={e=>setMatchDate(e.target.value)}/></label>
   <label>Source URL<input required type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="Official match sheet, result or verified source"/></label>
   <div className="match-metric-editor"><b>Match statistics</b><p>Add only figures supported by the match record. Netball examples: goals, goal_attempts, assists, intercepts, deflections, rebounds, turnovers. Basketball examples: points, rebounds, assists, steals, blocks, turnovers, minutes_played, three_pointers_made, free_throws_made. Other sports can use their own verified metrics.</p>{metrics.map((m,i)=><div className="match-metric-row" key={i}><input aria-label="Statistic name" placeholder="e.g. goals" value={m.key} onChange={e=>setMetrics(old=>old.map((x,j)=>j===i?{...x,key:e.target.value}:x))}/><input aria-label="Statistic value" type="number" step="any" placeholder="Value" value={m.value} onChange={e=>setMetrics(old=>old.map((x,j)=>j===i?{...x,value:e.target.value}:x))}/>{metrics.length>1&&<button type="button" onClick={()=>setMetrics(old=>old.filter((_,j)=>j!==i))}>Remove</button>}</div>)}<button type="button" className="btn secondary" onClick={()=>setMetrics(old=>[...old,{key:"",value:""}])}>Add statistic</button></div>
   <button className="btn primary" disabled={busy}>{busy?"Saving…":"Save confirmed match appearance"}</button>
  </form>
  {error&&<p className="form-error">{error}</p>}{message&&<p className="success-message">{message}</p>}
  <Section title={"Pending review queue · "+pending.length}>{pending.length?pending.map(r=><article className="performance-record" key={r.id}>
   <div className="performance-record-head"><div><b>{r.player_name}</b><small>{r.sports?.name||"Sport"} · {r.team_name} · vs {r.opponent}</small></div><span>{dateLabel(r.match_date)}</span></div>
   <p><b>Player profile:</b> {r.player_profile_id?players.find(p=>p.id===r.player_profile_id)?.full_name||r.player_name:"No linked profile — do not approve until identity is resolved."}</p>
   <p className="muted"><b>Submitted by:</b> {submitterByRecord[r.id]|| (r.recorded_by?"Account holder":"Legacy import / unknown submitter")} · <b>Waiting:</b> {r.created_at?waitingLabel(r.created_at):"Unknown"}</p>
   <div className="performance-metric-chips">{Object.entries(r.metrics||{}).map(([k,v])=><span key={k}><b>{String(v)}</b> {k.replaceAll("_"," ")}</span>)}</div>
   <p><b>Source:</b> <a href={r.source_url} target="_blank" rel="noreferrer">Open original source ↗</a></p>
   {reviewHistory.filter(h=>h.record_id===r.id).length>0&&<details className="review-history"><summary>Review history ({reviewHistory.filter(h=>h.record_id===r.id).length})</summary>{reviewHistory.filter(h=>h.record_id===r.id).map(h=><p key={h.id}>{h.previous_status||"submitted"} → {h.new_status.replaceAll("_"," ")} · {dateLabel(h.reviewed_at)}{h.review_note?": "+h.review_note:""}</p>)}</details>}
   <label className="review-note-field">Administrator review note<textarea rows="2" value={reviewNotes[r.id]||""} onChange={e=>setReviewNotes(old=>({...old,[r.id]:e.target.value}))} placeholder="Optional for approval; required to reject. Record what was checked or what needs correction."/></label>
   <div className="match-review-actions"><button disabled={busy||!r.player_profile_id} onClick={()=>review(r,"approved")}>Approve & publish</button><button disabled={busy} onClick={()=>review(r,"correction_requested")}>Return for correction</button><button disabled={busy} onClick={()=>review(r,"rejected")}>Reject permanently</button></div>
  </article>):<Empty title="No pending match records" body="Newly submitted match statistics will appear here for review."/>}</Section>
  <Section title={"Approved & published · "+approved.length}>{approved.slice(0,100).map(r=><article className="performance-record" key={r.id}><div className="performance-record-head"><div><b>{r.player_name}</b><small>{r.sports?.name||"Sport"} · {r.team_name} · vs {r.opponent}</small></div><span>{dateLabel(r.match_date)}</span></div><div className="performance-metric-chips">{Object.entries(r.metrics||{}).map(([k,v])=><span key={k}><b>{String(v)}</b> {k.replaceAll("_"," ")}</span>)}</div><a href={r.source_url} target="_blank" rel="noreferrer">Published source ↗</a>{r.review_note&&<p className="muted">Review note: {r.review_note}</p>}{r.approved_at&&<small>Approved {dateLabel(r.approved_at)}</small>}</article>)}</Section>
  <Section title={"Returned to you for correction · "+corrections.length}>{corrections.map(r=><article className="performance-record" key={r.id}><div className="performance-record-head"><div><b>{r.player_name}</b><small>{r.team_name} · vs {r.opponent}</small></div><span>{dateLabel(r.match_date)}</span></div><p><b>Administrator's correction request:</b> {r.review_note}</p><a href={r.source_url} target="_blank" rel="noreferrer">Review source ↗</a><button className="btn primary" disabled={busy} onClick={()=>beginCorrection(r)}>Correct and resubmit</button></article>)}</Section>
  <Section title={"Rejected records · "+rejected.length}>{rejected.slice(0,100).map(r=><article className="performance-record" key={r.id}><div className="performance-record-head"><div><b>{r.player_name}</b><small>{r.sports?.name||"Sport"} · {r.team_name} · vs {r.opponent}</small></div><span>{dateLabel(r.match_date)}</span></div><p>{r.review_note||"No review note was recorded."}</p><a href={r.source_url} target="_blank" rel="noreferrer">Source ↗</a></article>)}</Section>
  <Section title="Review audit history">{reviewHistory.slice(0,100).map(h=><article className="performance-record" key={h.id}><b>{records.find(r=>r.id===h.record_id)?.player_name||"Player record"}</b><p>{h.previous_status||"submitted"} → {h.new_status.replaceAll("_"," ")} · {dateLabel(h.reviewed_at)}</p>{h.review_note&&<p>{h.review_note}</p>}</article>)}</Section>
  <div className="admin-notice"><ShieldCheck/><div><b>Review and accuracy controls</b><p>Every entry is tied to one exact player profile and a sport/team scope. A squad selection alone does not create a match appearance. Only approved match records contribute to public appearance and statistic totals. Rejections retain the administrator's reason.</p></div></div>
 </main></>;
}
function AdminPerformance({roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin","coach"].includes(r));
 const [records,setRecords]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [sportId,setSportId]=useState(""),[season,setSeason]=useState(""),[teamName,setTeamName]=useState(""),[metricKey,setMetricKey]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  setBusy(true);setError("");
  const {data,error}=await supabase.from("player_profile_records")
   .select("player_profile_id,record_type,record_id,competition_id,competition_name,season,sport_name,team_name,record_label,details,record_date,source_url")
   .ilike("team_name","%CUT%")
   .order("record_date",{ascending:false,nullsFirst:false})
   .limit(1000);
  if(error)setError(error.message);else setRecords(data||[]);
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed]);
 const sportOptions=[...new Set(records.map(r=>r.sport_name).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const seasonOptions=[...new Set(records.map(r=>r.season).filter(Boolean))].sort((a,b)=>b.localeCompare(a));
 const teamOptions=[...new Set(records.map(r=>r.team_name).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const filtered=records.filter(r=>(!sportId||r.sport_name===sportId)&&(!season||r.season===season)&&(!teamName||r.team_name===teamName));
 const normaliseReviewValue=value=>String(value??"").trim().toLocaleLowerCase().replace(/\s+/g," ");
 const qualityIssues=filtered.flatMap(r=>{
  const issues=[];
  if(!r.player_profile_id)issues.push("Missing canonical player profile");
  if(!r.record_date)issues.push("Missing record date");
  if(["squad_appearance","competition_statistics","athlete_statistics","athlete_achievement","match_appearance","international_appearance","player_award"].includes(r.record_type)&&!r.season)issues.push("Season not recorded");
  if(["squad_appearance","competition_statistics"].includes(r.record_type)&&!r.competition_id&&!r.competition_name)issues.push("Competition not linked");
  if(["squad_appearance","competition_statistics","athlete_statistics","athlete_achievement","match_appearance"].includes(r.record_type)&&!r.team_name)issues.push("Team not recorded");
  if(["competition_statistics","athlete_statistics","match_appearance","international_appearance"].includes(r.record_type)){
   const metrics=r.details?.statistics&&typeof r.details.statistics==="object"?r.details.statistics:r.details?.metrics;
   if(!metrics||typeof metrics!=="object"||!Object.keys(metrics).length)issues.push("No metric values recorded");
  }
  if(r.record_type==="match_appearance"&&!r.details?.opponent)issues.push("Opponent not recorded");
  return issues.length?[{record:r,issues}]:[];
 });
 const duplicateBuckets=new Map();
 filtered.forEach(r=>{
  const profile=r.player_profile_id, type=r.record_type;
  if(!profile||!["squad_appearance","competition_statistics","athlete_statistics","match_appearance","athlete_achievement","player_award"].includes(type))return;
  const event=type==="match_appearance"
   ?[r.details?.fixture_id||"",r.record_date||r.details?.match_date||"",normaliseReviewValue(r.details?.opponent)]
   :type==="athlete_statistics"
    ?[r.details?.fixture_id||"",r.record_date||"",normaliseReviewValue(r.record_label)]
    :type==="athlete_achievement"||type==="player_award"
     ?[r.record_date||"",normaliseReviewValue(r.record_label)]
     :[r.competition_id||normaliseReviewValue(r.competition_name),normaliseReviewValue(r.season),normaliseReviewValue(r.team_name),normaliseReviewValue(r.record_label)];
  if(!event.some(Boolean))return;
  const key=[profile,type,...event].join("::");
  if(!duplicateBuckets.has(key))duplicateBuckets.set(key,[]);
  duplicateBuckets.get(key).push(r);
 });
 const possibleDuplicates=[...duplicateBuckets.values()].filter(group=>group.length>1).flatMap(group=>group.slice(1).map(record=>({record,groupSize:group.length,original:group[0]})));
 const reviewFlags=qualityIssues.length+possibleDuplicates.length;
 const squadRows=filtered.filter(r=>r.record_type==="squad_appearance");
 const matchRows=filtered.filter(r=>r.record_type==="match_appearance");
 const competitionStats=filtered.filter(r=>r.record_type==="competition_statistics");
 const squadProfiles=new Set(squadRows.map(r=>r.player_profile_id).filter(Boolean));
 const teamRows=[...new Map(squadRows.map(r=>[r.sport_name+"::"+r.team_name,{sport:r.sport_name||"Sport",team:r.team_name||"CUT team"}])).values()]
  .map(t=>{
   const rows=squadRows.filter(r=>r.sport_name===t.sport&&r.team_name===t.team);
   return {...t,players:new Set(rows.map(r=>r.player_profile_id).filter(Boolean)).size,
    complete:rows.length>0&&rows.every(r=>r.details?.is_complete===true)};
  }).sort((a,b)=>a.sport.localeCompare(b.sport)||a.team.localeCompare(b.team));
 const seasonTeamRows=[...new Map(squadRows.map(r=>[r.sport_name+"::"+r.team_name+"::"+(r.season||"Season not recorded"),{
  sport:r.sport_name||"Sport",team:r.team_name||"CUT team",season:r.season||"Season not recorded"
 }])).values()].map(t=>{
  const rows=squadRows.filter(r=>r.sport_name===t.sport&&r.team_name===t.team&&(r.season||"Season not recorded")===t.season);
  const players=new Set(rows.map(r=>r.player_profile_id).filter(Boolean)).size;
  const positioned=new Set(rows.filter(r=>r.position?.trim()).map(r=>r.player_profile_id).filter(Boolean)).size;
  const positions=[...new Set(rows.map(r=>r.position?.trim()).filter(Boolean))].sort();
  return {...t,players,positioned,unassigned:Math.max(0,players-positioned),positions,
   complete:rows.length>0&&rows.every(r=>r.details?.is_complete===true)};
 }).sort((a,b)=>a.sport.localeCompare(b.sport)||a.team.localeCompare(b.team)||String(a.season).localeCompare(String(b.season)));
 const metricKeys=[...new Set(matchRows.flatMap(r=>Object.entries(r.details?.metrics||{}).filter(([,v])=>typeof v==="number"&&Number.isFinite(v)).map(([k])=>k)))].sort();
 const selectedMetric=metricKeys.includes(metricKey)?metricKey:(metricKeys[0]||"");
 const metricRows=matchRows.filter(r=>typeof r.details?.metrics?.[selectedMetric]==="number").slice(0,12).reverse();
 const values=matchRows.map(r=>r.details?.metrics?.[selectedMetric]).filter(v=>typeof v==="number"&&Number.isFinite(v));
 const average=values.length?values.reduce((a,b)=>a+b,0)/values.length:0;
 const appearanceMonths=[...new Set(matchRows.map(r=>r.record_date?String(r.record_date).slice(0,7):null).filter(Boolean))].sort();
 function printPerformanceStatistics(){
  if(!allowed)return;
  const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const summary='<p><b>Filters:</b> '+esc(sportId||"All CUT sports")+' · '+esc(season||"All seasons")+' · '+esc(teamName||"All CUT teams")+'</p><h2>Overview</h2><p>'+squadProfiles.size+' public CUT squad profiles · '+matchRows.length+' approved match appearances · '+competitionStats.length+' published competition statistic records · '+metricKeys.length+' approved numeric metrics.</p><h2>Team representation</h2><table><thead><tr><th>Sport</th><th>Team</th><th>Profiles</th><th>Completeness</th></tr></thead><tbody>'+teamRows.map(t=>'<tr><td>'+esc(t.sport)+'</td><td>'+esc(t.team)+'</td><td>'+t.players+'</td><td>'+ (t.complete?"Source marked complete":"Not confirmed")+'</td></tr>').join("")+'</tbody></table><h2>Season squad coverage</h2><table><thead><tr><th>Sport</th><th>Team</th><th>Season</th><th>Profiles</th><th>Positioned</th><th>Unassigned</th><th>Completeness</th></tr></thead><tbody>'+seasonTeamRows.map(t=>'<tr><td>'+esc(t.sport)+'</td><td>'+esc(t.team)+'</td><td>'+esc(t.season)+'</td><td>'+t.players+'</td><td>'+t.positioned+'</td><td>'+t.unassigned+'</td><td>'+(t.complete?"Source marked complete":"Not confirmed")+'</td></tr>').join("")+'</tbody></table><h2>Approved match metric · '+esc(selectedMetric||"Not available")+'</h2><p>Records: '+values.length+' · Average: '+(values.length?average.toFixed(1):"Not available")+'</p><table><thead><tr><th>Player</th><th>Team</th><th>Date</th><th>Metric</th></tr></thead><tbody>'+matchRows.filter(r=>selectedMetric&&typeof r.details?.metrics?.[selectedMetric]==="number").map(r=>'<tr><td>'+esc(r.record_label||"Match appearance")+'</td><td>'+esc(r.team_name)+'</td><td>'+esc(dateLabel(r.record_date))+'</td><td>'+esc(r.details.metrics[selectedMetric])+'</td></tr>').join("")+'</tbody></table><h2>Published competition statistics</h2><table><thead><tr><th>Record</th><th>Sport</th><th>Team</th><th>Season</th><th>Date</th><th>Details</th></tr></thead><tbody>'+competitionStats.map(r=>'<tr><td>'+esc(r.record_label||"Competition statistics")+'</td><td>'+esc(r.sport_name)+'</td><td>'+esc(r.team_name)+'</td><td>'+esc(r.season)+'</td><td>'+esc(dateLabel(r.record_date))+'</td><td>'+Object.entries(r.details||{}).filter(([k,v])=>k!=="statistics"&&v!==null&&v!==undefined).map(([k,v])=>esc(k.replaceAll("_"," "))+": "+esc(v)).join("; ")+'</td></tr>').join("")+'</tbody></table><p class="muted">Only published/approved CUT-linked records are included. Squad membership is not counted as a match appearance. Source completeness is not inferred.</p>';
  if(!openCutPrintableReport("CUT athlete performance & statistics","VERIFIED CUT PERFORMANCE DATA",summary,true,{report_type:"athlete_performance",scope_label:[sportId,teamName,season].filter(Boolean).join(" · ")||"All visible CUT records"}))setError("Allow pop-ups for CUT Sport to print these statistics.");
 }


 function printDataQualityReview(){
  if(!allowed)return;
  const esc=v=>String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const sourceLink=value=>{const url=String(value||"").trim();return /^https?:\/\//i.test(url)?'<a href="'+esc(url)+'" target="_blank" rel="noreferrer">Open source</a>':"Not supplied";};
  const identity=r=>[r.record_type,r.record_label,r.sport_name,r.team_name,r.season,dateLabel(r.record_date)].filter(Boolean).join(" · ");
  const qualityHtml=qualityIssues.map(item=>'<tr><td>'+esc(item.record.record_id)+'</td><td>'+esc(identity(item.record))+'</td><td>'+esc(item.issues.join("; "))+'</td><td>'+sourceLink(item.record.source_url)+'</td></tr>').join("");
  const duplicateHtml=possibleDuplicates.map(item=>'<tr><td>'+esc(item.original.record_id)+'</td><td>'+esc(identity(item.original))+'</td><td>'+sourceLink(item.original.source_url)+'</td><td>'+esc(item.record.record_id)+'</td><td>'+esc(identity(item.record))+'</td><td>'+sourceLink(item.record.source_url)+'</td></tr>').join("");
  const content='<p><b>Filters:</b> '+esc(sportId||"All CUT sports")+' · '+esc(season||"All seasons")+' · '+esc(teamName||"All CUT teams")+'</p><p><b>Records checked:</b> '+filtered.length+' · <b>Incomplete records:</b> '+qualityIssues.length+' · <b>Possible duplicate candidates:</b> '+possibleDuplicates.length+'</p><h2>Incomplete record details</h2><table><thead><tr><th>Record ID</th><th>Record identity</th><th>Review flags</th><th>Source</th></tr></thead><tbody>'+ (qualityHtml||'<tr><td colspan="4">No incomplete records flagged.</td></tr>')+'</tbody></table><h2>Possible duplicate comparisons</h2><p class="muted">Each candidate is shown alongside the first record in its matching identity group. Similarity is not proof of duplication; verify the original source before any correction.</p><table><thead><tr><th>Reference ID</th><th>Reference record</th><th>Source</th><th>Candidate ID</th><th>Candidate record</th><th>Source</th></tr></thead><tbody>'+(duplicateHtml||'<tr><td colspan="6">No possible duplicates flagged.</td></tr>')+'</tbody></table><p class="muted">This report is advisory only. No records were changed, suppressed, merged or removed. It reflects the currently loaded visible records and selected filters.</p>';
  if(!openCutPrintableReport("Player record data quality review","INTERNAL DATA QUALITY AUDIT",content,true,{report_type:"player_record_quality_review",scope_label:[sportId,teamName,season].filter(Boolean).join(" · ")||"All visible CUT records"}))setError("Allow pop-ups for CUT Sport to print the review report.");
 }

 if(!allowed)return <><Header title="Performance access required" back/><main className="page"><Empty title="Restricted area" body="A coach, assigned sport administrator or super administrator role is required."/></main></>;
 return <><Header title="Athlete performance" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">THE BLUES · ATHLETE DEVELOPMENT</span><h1>Performance & participation.</h1><p>Explore CUT squad representation, approved match appearances and published player statistics. Other franchise and non-CUT team records are excluded.</p></div>
  <div className="performance-filters">
   <label>Sport<select value={sportId} onChange={e=>setSportId(e.target.value)}><option value="">All CUT sports</option>{sportOptions.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
   <label>Season<select value={season} onChange={e=>setSeason(e.target.value)}><option value="">All seasons</option>{seasonOptions.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
   <label>CUT team<select value={teamName} onChange={e=>setTeamName(e.target.value)}><option value="">All CUT teams</option>{teamOptions.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
  </div>
  <button type="button" className="btn secondary" onClick={printPerformanceStatistics} disabled={busy||!records.length}>Print / Save statistics as PDF</button>
  {error&&<p className="form-error">{error}</p>}
  <div className="admin-stats">
   <div><b>{squadProfiles.size}</b><small>Public CUT squad profiles</small></div>
   <div><b>{teamRows.length}</b><small>Squad groups represented</small></div>
   <div><b>{matchRows.length}</b><small>Approved match appearances</small></div>
   <div><b>{competitionStats.length}</b><small>Published competition stat records</small></div>
   <div><b>{metricKeys.length}</b><small>Approved match metrics</small></div>
  </div>
  <Section title={"Data quality review · "+reviewFlags+" flags"}>
   <button type="button" className="btn secondary" onClick={printDataQualityReview} disabled={busy||!filtered.length}>Print / Save review report as PDF</button>
   <p className="muted">Review indicators only. These checks do not change publication status, suppress records or alter performance totals. Similar records may be legitimate; confirm the source before taking action.</p>
   {qualityIssues.length||possibleDuplicates.length?<div className="metric-trend">
    {qualityIssues.slice(0,40).map((item,index)=><article className="performance-record" key={"quality-"+item.record.record_id}><div className="performance-record-head"><div><b>{item.record.record_type.replaceAll("_"," ")} · Incomplete details</b><small>{item.record.sport_name||"Sport"} · {item.record.team_name||"Team not recorded"} · {item.record.season||"Season not recorded"}</small></div><span className="status-pill">Check source</span></div><p>{item.issues.join(" · ")}</p>{item.record.player_profile_id&&<a href={"/players/"+item.record.player_profile_id}>Open player profile</a>}</article>)}
    {possibleDuplicates.slice(0,40).map((item,index)=><article className="performance-record" key={"duplicate-"+item.record.record_id}><div className="performance-record-head"><div><b>Possible duplicate · {item.record.record_type.replaceAll("_"," ")}</b><small>{item.record.sport_name||"Sport"} · {item.record.team_name||"Team not recorded"} · {item.record.season||"Season not recorded"}</small></div><span className="status-pill">{item.groupSize} matching rows</span></div><p><b>Reference:</b> {item.original.record_label||"Record"} · {dateLabel(item.original.record_date)} · ID {item.original.record_id}</p><p><b>Candidate:</b> {item.record.record_label||"Record"} · {dateLabel(item.record.record_date)} · ID {item.record.record_id}</p><p>Same player and event/competition identity in this filtered scope. Verify both source records before correction.</p><div className="performance-metric-chips">{item.original.source_url&&/^https?:\/\//i.test(item.original.source_url)&&<a href={item.original.source_url} target="_blank" rel="noreferrer">Reference source</a>}{item.record.source_url&&/^https?:\/\//i.test(item.record.source_url)&&<a href={item.record.source_url} target="_blank" rel="noreferrer">Candidate source</a>}</div>{item.record.player_profile_id&&<a href={"/players/"+item.record.player_profile_id}>Compare player history</a>}</article>)}
    {(qualityIssues.length>40||possibleDuplicates.length>40)&&<p className="muted">Showing the first 40 incomplete records and first 40 possible duplicate candidates. Refine the filters to narrow the review.</p>}
   </div>:<Empty title="No review flags in this filtered set" body="The available records passed these basic completeness and exact-identity duplicate checks. This is not a guarantee that source data is fully accurate."/>}
   <small className="muted">{qualityIssues.length} incomplete-record flags · {possibleDuplicates.length} possible duplicate candidates · {filtered.length} records checked</small>
  </Section>
  <Section title="CUT team representation">{teamRows.length?<div className="metric-trend">{teamRows.map(t=><div className="metric-trend-row" key={t.sport+"::"+t.team}><span>{t.team}<small>{t.sport} · {t.complete?"Source squad marked complete":"Source squad completeness not confirmed"}</small></span><div className="metric-bar"><i style={{width:Math.max(3,t.players/Math.max(1,...teamRows.map(x=>x.players))*100)+"%"}}/></div><b>{t.players}</b></div>)}</div>:<Empty title={busy?"Loading CUT squad records":"No CUT squad records in this scope"} body="Public canonical player profiles linked to CUT squad records will appear here. Unverified or non-CUT teams are not included."/>}</Section>
  <Section title="Season-by-season squad comparison">{seasonTeamRows.length?<div className="metric-trend">{seasonTeamRows.map(t=><div className="performance-record" key={t.sport+"::"+t.team+"::"+t.season}><div className="performance-record-head"><div><b>{t.team}</b><small>{t.sport} · Season {t.season}</small></div><span className="status-pill">{t.players} profiles</span></div><div className="performance-metric-chips"><span><b>{t.positioned}</b> with recorded positions</span><span><b>{t.unassigned}</b> without position details</span><span><b>{t.positions.length}</b> distinct positions listed</span></div><small className="muted">{t.complete?"Source marks this squad list complete":"Source completeness not confirmed"}{t.positions.length?" · "+t.positions.join(", "):" · No position labels recorded"}</small></div>)}</div>:<Empty title="No season comparison available" body="Season-specific CUT squad records will appear here when source data includes a season label."/>}</Section>
  <Section title="Recruitment planning signals">{seasonTeamRows.length?<><p className="muted">These are data-coverage indicators for coaches and recruitment staff—not proof of vacancies or squad shortages. No approved target squad sizes or position requirements are currently linked to this dashboard.</p><div className="metric-trend">{seasonTeamRows.map(t=><div className="metric-trend-row" key={"planning-"+t.sport+"::"+t.team+"::"+t.season}><span>{t.team}<small>{t.sport} · {t.season} · {t.positions.length?t.positions.length+" positions recorded":"Position coverage not recorded"}</small></span><div className="metric-bar"><i style={{width:(t.players?Math.round(t.positioned/t.players*100):0)+"%"}}/></div><b>{t.players?Math.round(t.positioned/t.players*100):0}%</b></div>)}</div><p className="muted">A low or missing position-coverage figure means staff may need to verify profile details. It must not be interpreted as a need to recruit more athletes.</p></>:<Empty title="No recruitment planning evidence yet" body="Add verified squad records and role/position details before using this section for recruitment planning."/>}</Section>
  <Section title="Participation over time">{appearanceMonths.length?<div className="metric-trend">{appearanceMonths.map(month=><div className="metric-trend-row" key={month}><span>{new Date(month+"-01T00:00:00").toLocaleDateString("en-ZA",{month:"long",year:"numeric"})}<small>Approved match records</small></span><div className="metric-bar"><i style={{width:Math.max(3,matchRows.filter(r=>String(r.record_date).startsWith(month)).length/Math.max(1,...appearanceMonths.map(m=>matchRows.filter(r=>String(r.record_date).startsWith(m)).length))*100)+"%"}}/></div><b>{matchRows.filter(r=>String(r.record_date).startsWith(month)).length}</b></div>)}</div>:<Empty title="No approved CUT match appearances yet" body="Squad membership is not counted as a match appearance. This trend will populate only when CUT match-by-match records have been approved and published."/>}</Section>
  <Section title="Approved performance indicators">{metricKeys.length?<><label className="metric-picker">Choose approved match metric<select value={selectedMetric} onChange={e=>setMetricKey(e.target.value)}>{metricKeys.map(k=><option key={k} value={k}>{k.replaceAll("_"," ")}</option>)}</select></label><div className="admin-stats"><div><b>{values.length}</b><small>Records with this metric</small></div><div><b>{average.toFixed(1)}</b><small>{selectedMetric.replaceAll("_"," ")} average</small></div></div><div className="metric-trend">{metricRows.map(r=><div className="metric-trend-row" key={r.record_id}><span>{r.record_label||"Match appearance"}<small>{r.sport_name||"Sport"} · {r.team_name} · {dateLabel(r.record_date)}</small></span><div className="metric-bar"><i style={{width:Math.max(3,Number(r.details.metrics[selectedMetric])/Math.max(1,...metricRows.map(x=>Number(x.details.metrics[selectedMetric])))*100)+"%"}}/></div><b>{r.details.metrics[selectedMetric]}</b></div>)}</div></>:<Empty title="No approved numeric match metrics yet" body="Performance indicators will appear when verified CUT match appearances with numeric statistics are approved. Pending submissions are deliberately excluded."/>}</Section>
  <Section title="Published competition statistics">{competitionStats.length?competitionStats.slice(0,100).map(r=><article className="performance-record" key={r.record_id}><div className="performance-record-head"><div><b>{r.record_label||"Competition statistics"}</b><small>{r.sport_name||"Sport"} · {r.team_name} · {r.season||"Season not set"}</small></div><span>{dateLabel(r.record_date)}</span></div><div className="performance-metric-chips">{Object.entries(r.details||{}).filter(([k,v])=>k!=="statistics"&&v!==null&&v!==undefined).map(([k,v])=><span key={k}><b>{String(v)}</b> {k.replaceAll("_"," ")}</span>)}</div></article>):<Empty title="No published CUT competition statistics" body="Verified competition player statistics for CUT teams will appear here when available."/>}</Section>
  <div className="admin-notice"><ShieldCheck/><div><b>Verified data & scope</b><p>Roster representation comes from public canonical player-profile records attached to CUT squad entries. Match appearances and performance trends use approved match-appearance records only. This dashboard loads up to 1,000 visible records under existing row-level security; squad member counts do not imply that every source squad is complete.</p></div></div>
  <div className="section-head"><small className="muted">{busy?"Refreshing verified records…":records.length+" CUT-linked records loaded"}</small><button className="btn secondary" disabled={busy} onClick={load}>Refresh data</button></div>
 </main></>;
}


function AdminPlayerAwards({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const isSuper=roles.includes("super_admin");
 const [players,setPlayers]=useState([]),[sports,setSports]=useState([]),[competitions,setCompetitions]=useState([]),[items,setItems]=useState([]);
 const [form,setForm]=useState({player_profile_id:"",sport_id:"",competition_id:"",season:"",team_name:"",award_title:"",award_category:"",source_url:""});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  const [p,s,c,a]=await Promise.all([
   supabase.from("player_profiles").select("id,full_name").order("full_name").limit(1000),
   supabase.from("sports").select("id,name").eq("is_active",true).order("display_order"),
   supabase.from("competitions").select("id,name,season,sport_id").order("season",{ascending:false}),
   supabase.from("player_awards").select("id,player_name,award_title,award_category,season,team_name,source_url,approval_status,review_note,player_profiles(full_name),competitions(name),sports(name)").order("created_at",{ascending:false}).limit(150)
  ]);
  if(p.error||s.error||c.error||a.error){setError(p.error?.message||s.error?.message||c.error?.message||a.error?.message||"Unable to load award records.");return}
  setPlayers(p.data||[]);setSports(s.data||[]);setCompetitions(c.data||[]);setItems(a.data||[]);
 }
 useEffect(()=>{load()},[allowed]);
 const filteredCompetitions=competitions.filter(x=>!form.sport_id||x.sport_id===form.sport_id);
 async function save(e){
  e.preventDefault();if(!allowed||!supabase||!user)return;
  if(!form.player_profile_id||!form.sport_id||!form.award_title.trim()||!form.source_url.trim()){setError("Select a player and sport, and provide an award title and source URL.");return}
  const player=players.find(x=>x.id===form.player_profile_id);if(!player){setError("Choose a valid player profile.");return}
  setBusy(true);setError("");setNotice("");
  const payload={player_name:player.full_name,player_profile_id:player.id,sport_id:form.sport_id,competition_id:form.competition_id||null,season:form.season.trim()||null,team_name:form.team_name.trim()||null,award_title:form.award_title.trim(),award_category:form.award_category.trim()||null,source_url:form.source_url.trim(),approval_status:"pending",recorded_by:user.id};
  const {error}=await supabase.from("player_awards").insert(payload);
  if(error)setError(error.message);else{setNotice("Award submitted for super-admin review.");setForm({player_profile_id:"",sport_id:form.sport_id,competition_id:"",season:"",team_name:"",award_title:"",award_category:"",source_url:""});await load()}
  setBusy(false);
 }
 async function review(item,decision){
  if(!isSuper||!supabase)return;
  setBusy(true);setError("");const {error}=await supabase.from("player_awards").update({approval_status:decision,approved_by:decision==="approved"?user?.id:null,approved_at:decision==="approved"?new Date().toISOString():null}).eq("id",item.id);
  if(error)setError(error.message);else await load();setBusy(false);
 }
 if(!allowed)return <><Header title="Player awards access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator or super administrator role is required."/></main></>;
 return <><Header title="Player awards" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">PLAYER PROFILES · HONOURS</span><h1>Awards & honours.</h1><p>Record verified league, tournament and representative awards. Approved honours appear in the player's career history. Every entry must include a source, and awards are not counted as match appearances or statistics.</p></div>
  <form className="form-card" onSubmit={save}>
   <h3>Add an award or honour</h3>
   <label>Player profile<select required value={form.player_profile_id} onChange={e=>setForm({...form,player_profile_id:e.target.value})}><option value="">Choose player</option>{players.map(p=><option key={p.id} value={p.id}>{p.full_name}</option>)}</select></label>
   <label>Sport<select required value={form.sport_id} onChange={e=>setForm({...form,sport_id:e.target.value,competition_id:""})}><option value="">Choose sport</option>{sports.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
   <label>Competition<select value={form.competition_id} onChange={e=>{const c=competitions.find(x=>x.id===e.target.value);setForm({...form,competition_id:e.target.value,season:form.season||c?.season||""})}}><option value="">Not linked to a competition</option>{filteredCompetitions.map(c=><option key={c.id} value={c.id}>{c.name} · {c.season||"Season not set"}</option>)}</select></label>
   <label>Season<input value={form.season} onChange={e=>setForm({...form,season:e.target.value})} placeholder="e.g. 2026"/></label>
   <label>Team / franchise (optional)<input value={form.team_name} onChange={e=>setForm({...form,team_name:e.target.value})}/></label>
   <label>Award title<input required maxLength="180" value={form.award_title} onChange={e=>setForm({...form,award_title:e.target.value})} placeholder="e.g. Player of the Tournament"/></label>
   <label>Award category (optional)<input value={form.award_category} onChange={e=>setForm({...form,award_category:e.target.value})} placeholder="e.g. MVP, Best Defender"/></label>
   <label>Source URL<input required type="url" value={form.source_url} onChange={e=>setForm({...form,source_url:e.target.value})} placeholder="Official results or award announcement"/></label>
   <button className="btn primary" disabled={busy}>{busy?"Saving…":"Submit award for review"}</button>
   {error&&<p className="form-error">{error}</p>}{notice&&<p className="muted">{notice}</p>}
  </form>
  <Section title={isSuper?"Award review queue":"Published player honours"}>{items.filter(x=>isSuper||x.approval_status==="approved").length?items.filter(x=>isSuper||x.approval_status==="approved").map(item=><article className="performance-record" key={item.id}><div className="performance-record-head"><div><b>{item.player_profiles?.full_name||item.player_name}</b><small>{item.sports?.name||"Sport"} · {item.competitions?.name||"Other honour"} · {item.season||"Season not set"}</small></div><span>{item.approval_status}</span></div><p>{item.award_title}{item.award_category?" · "+item.award_category:""}{item.team_name?" · "+item.team_name:""}</p><a href={item.source_url} target="_blank" rel="noreferrer">View source</a>{item.approval_status==="pending"&&isSuper&&<div className="admin-actions"><button type="button" disabled={busy} onClick={()=>review(item,"approved")}>Approve</button><button type="button" disabled={busy} onClick={()=>review(item,"rejected")}>Reject</button></div>}</article>):<Empty title="No award records yet" body="Submitted and approved honours will appear here."/>}</Section>
  <p className="muted">Sport administrators can submit awards for review. Only approved records appear on public player profiles; super administrators control approval.</p>
 </main></>;
}

function AdminCompetitionHonours({roles,user}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r)),isSuper=roles.includes("super_admin");
 const [competitions,setCompetitions]=useState([]),[items,setItems]=useState([]);
 const [form,setForm]=useState({competition_id:"",winning_team:"",achievement_type:"champion",season:"",source_url:""});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  const [c,h]=await Promise.all([
   supabase.from("competitions").select("id,name,season,sport_id,sports(name)").order("season",{ascending:false}),
   supabase.from("competition_honours").select("id,competition_id,winning_team,achievement_type,season,source_url,approval_status,review_note,recorded_by,created_at,competitions(name,season,sport_id,sports(name))").order("created_at",{ascending:false}).limit(200)
  ]);
  if(c.error||h.error){setError(c.error?.message||h.error?.message||"Unable to load competition honours.");return}
  setCompetitions(c.data||[]);setItems(h.data||[]);
 }
 useEffect(()=>{load()},[allowed]);
 async function save(e){
  e.preventDefault();if(!allowed||!supabase||!user)return;
  if(!form.competition_id||!form.winning_team.trim()||!form.source_url.trim()){setError("Choose a competition and provide the winning team and official source URL.");return}
  try{new URL(form.source_url)}catch{setError("Enter a valid official source URL.");return}
  const competition=competitions.find(x=>x.id===form.competition_id);if(!competition){setError("Choose a valid competition.");return}
  setBusy(true);setError("");setNotice("");
  const {error}=await supabase.from("competition_honours").insert({competition_id:competition.id,winning_team:form.winning_team.trim(),achievement_type:form.achievement_type,season:form.season.trim()||competition.season||null,source_url:form.source_url.trim(),approval_status:"pending",recorded_by:user.id});
  if(error)setError(error.message);else{setNotice("Team honour submitted for super-admin verification.");setForm({competition_id:"",winning_team:"",achievement_type:"champion",season:"",source_url:""});await load()}
  setBusy(false);
 }
 async function review(item,decision){
  if(!isSuper||!supabase||!user)return;
  setBusy(true);setError("");
  const {error}=await supabase.from("competition_honours").update({approval_status:decision,approved_by:decision==="approved"?user.id:null,approved_at:decision==="approved"?new Date().toISOString():null}).eq("id",item.id);
  if(error)setError(error.message);else{setNotice(decision==="approved"?"Honour approved and published to the public archive.":"Honour rejected.");await load()}
  setBusy(false);
 }
 if(!allowed)return <><Header title="Competition honours access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator or super administrator role is required."/></main></>;
 const visible=items.filter(x=>isSuper||x.approval_status==="approved"||(x.approval_status==="pending"&&x.recorded_by===user?.id));
 return <><Header title="Competition honours" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · TEAM HISTORY</span><h1>Competition honours.</h1><p>Record official team championships and competition placements separately from match wins and league standings. Every entry requires a source and super-admin approval before public release.</p></div>
  <form className="form-card" onSubmit={save}><h3>Submit a team achievement</h3>
   <label>Competition<select required value={form.competition_id} onChange={e=>{const x=competitions.find(v=>v.id===e.target.value);setForm({...form,competition_id:e.target.value,season:form.season||x?.season||""})}}><option value="">Choose competition</option>{competitions.map(x=><option key={x.id} value={x.id}>{x.name} · {x.season||"Season not set"}{x.sports?.name?" · "+x.sports.name:""}</option>)}</select></label>
   <label>Winning team / franchise<input required maxLength={180} value={form.winning_team} onChange={e=>setForm({...form,winning_team:e.target.value})} placeholder="Official team name"/></label>
   <label>Achievement<select value={form.achievement_type} onChange={e=>setForm({...form,achievement_type:e.target.value})}><option value="champion">Champion / Winner</option><option value="runner_up">Runner-up</option><option value="third_place">Third place</option><option value="promotion">Promotion</option><option value="other">Other honour</option></select></label>
   <label>Season<input value={form.season} onChange={e=>setForm({...form,season:e.target.value})} placeholder="e.g. 2026"/></label>
   <label>Official source URL<input required type="url" value={form.source_url} onChange={e=>setForm({...form,source_url:e.target.value})} placeholder="Official competition result or announcement"/></label>
   <button className="btn primary" disabled={busy}>{busy?"Saving…":"Submit for super-admin approval"}</button>
   {error&&<p className="form-error">{error}</p>}{notice&&<p className="muted">{notice}</p>}
  </form>
  <Section title={isSuper?"Competition honours review queue":"Your submitted / published honours"}>{visible.length?visible.map(item=><article className="performance-record" key={item.id}><div className="performance-record-head"><div><b>{item.winning_team}</b><small>{item.competitions?.sports?.name||"Sport"} · {item.competitions?.name||"Competition"} · {item.season||item.competitions?.season||"Season not set"}</small></div><span>{item.approval_status}</span></div><p>{({champion:"Champion / Winner",runner_up:"Runner-up",third_place:"Third place",promotion:"Promotion",other:"Other honour"})[item.achievement_type]||item.achievement_type}</p><a href={item.source_url} target="_blank" rel="noreferrer">Review official source</a>{item.review_note&&<p>{item.review_note}</p>}{isSuper&&item.approval_status==="pending"&&<div className="admin-actions"><button type="button" disabled={busy} onClick={()=>review(item,"approved")}>Approve & publish</button><button type="button" disabled={busy} onClick={()=>review(item,"rejected")}>Reject</button></div>}</article>):<Empty title="No team honours submitted" body="Sourced and reviewed team achievements will be listed here. No historical winners are preloaded."/ >}</Section>
  <p className="muted">Sport administrators can submit records for competitions they manage. Only the super administrator can approve publication. Public visitors do not need to sign in to view approved honours.</p>
 </main></>;
}

function AdminEventReports({roles}) {
 const allowed=roles.some(r=>["sport_admin","super_admin"].includes(r));
 const [events,setEvents]=useState([]),[eventId,setEventId]=useState(""),[report,setReport]=useState(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  if(!allowed||!supabase)return;
  supabase.functions.invoke("event-report",{body:{}}).then(({data,error})=>{
   if(!active)return;
   if(error||data?.error){setError(data?.error||error?.message||"Unable to load events.");return}
   const rows=data?.events||[];setEvents(rows);if(rows.length)setEventId(rows[0].id);
  });
  return()=>{active=false};
 },[allowed]);
 useEffect(()=>{
  let active=true;
  if(!allowed||!eventId||!supabase){setReport(null);return}
  setBusy(true);setError("");
  supabase.functions.invoke("event-report",{body:{eventId}}).then(({data,error})=>{
   if(!active)return;
   if(error||data?.error){setError(data?.error||error?.message||"Unable to load the event report.");setReport(null)}
   else setReport(data);
   setBusy(false);
  });
  return()=>{active=false};
 },[allowed,eventId]);
 function exportAttendees(){
  if(!report?.attendees?.length)return;
  const rows=[["Attendee","Ticket type","Issued at","Check-in status","Checked in at"],...report.attendees.map(a=>[a.attendee_name,a.ticket_type,a.issued_at,a.redeemed_at?"Checked in":"Not checked in",a.redeemed_at||""])];
  const csv=rows.map(row=>row.map(value=>'"'+String(value??"").replaceAll('"','""')+'"').join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="cut-sport-attendees.csv";link.click();URL.revokeObjectURL(url);recordCutReportExport({report_type:"event_report",report_title:"Event Attendee Register",scope_label:report.event.title,period_start:report.event.starts_at?String(report.event.starts_at).slice(0,10):null,output_format:"csv",export_action:"csv_download_started"});
 }
 if(!allowed)return <><Header title="Event reports access required" back/><main className="page"><Empty title="Restricted area" body="An assigned sport administrator or super administrator role is required."/></main></>;
 const summary=report?.summary;
 return <><Header title="Event reports" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">CUT SPORT · EVENT MANAGEMENT</span><h1>Sales & attendance.</h1><p>Ticket sales are counted only from verified successful payments. Attendee names are returned by the protected reporting service only for events within your assigned sport scope.</p></div>
  <div className="form-card"><label>Select event<select value={eventId} onChange={e=>setEventId(e.target.value)}><option value="">Choose event</option>{events.map(e=><option key={e.id} value={e.id}>{e.title} · {dateLabel(e.starts_at)}</option>)}</select></label>{!events.length&&!error&&<p className="muted">No events are available within your assigned scope.</p>}</div>
  {error&&<p className="form-error">{error}</p>}
  {busy&&<div className="admin-notice"><ClipboardList/><div><b>Building event report…</b><p>Retrieving verified ticket sales and the attendee register.</p></div></div>}
  {report&&<>
   <div className="event-report-title"><div><h2>{report.event.title}</h2><p>{dateLabel(report.event.starts_at)} · {report.event.venue||"Venue TBC"} · {report.event.published?"Published":"Unpublished"}</p></div><span>{report.event.ticketed?"Ticketed event":"Non-ticketed event"}</span></div>
   <div className="admin-stats"><div><b>{summary.tickets_sold}</b><small>Paid tickets sold</small></div><div><b>{summary.checked_in}/{summary.tickets_issued}</b><small>Checked in</small></div><div><b>{money(summary.paid_revenue_cents)}</b><small>Verified revenue</small></div><div><b>{summary.remaining_capacity}</b><small>Remaining capacity</small></div></div>
   <Section title="Ticket type performance">{report.ticketTypes.length?<div className="event-report-list">{report.ticketTypes.map(t=><article key={t.id}><div><b>{t.name}</b><small>{t.is_active?"On sale":"Inactive"} · {money(t.price_cents)} each</small></div><div><b>{t.sold} sold</b><small>{money(t.revenue_cents)} · {t.quantity_available} remaining</small></div></article>)}</div>:<Empty title="No ticket types" body="Ticket categories and inventory will appear when configured for this event."/>}</Section>
   <Section title="Attendee register"><div className="attendee-toolbar"><span>{report.attendees.length} ticket(s) issued</span><button type="button" onClick={exportAttendees} disabled={!report.attendees.length}>Export CSV</button></div>{report.attendees.length?<div className="event-report-list">{report.attendees.map(a=><article key={a.id}><div><b>{a.attendee_name}</b><small>{a.ticket_type} · Issued {dateLabel(a.issued_at)}</small></div><span className={"checkin-status "+(a.redeemed_at?"checked-in":"not-checked")}>{a.redeemed_at?"Checked in":"Not checked in"}</span></article>)}</div>:<Empty title="No tickets issued yet" body="Attendee records will appear after successful payments have been confirmed."/>}</Section>
   <p className="muted">This register contains attendee names and ticket/check-in status only. Email addresses, phone numbers, student numbers and payment credentials are not included.</p>
  </>}
 </main></>;
}

function AdminShopOrders({roles}) {
 const allowed=roles.some(r=>["shop_admin","super_admin"].includes(r));
 const [items,setItems]=useState([]),[filter,setFilter]=useState("all"),[busy,setBusy]=useState(false),[busyOrder,setBusyOrder]=useState(""),[error,setError]=useState(""),[notes,setNotes]=useState({});
 async function load(){
  if(!supabase||!allowed)return;
  setBusy(true);setError("");
  const {data,error}=await supabase.from("orders")
   .select("id,order_number,status,payment_status,total_cents,currency,created_at,order_items(id,product_name,quantity,unit_price_cents,item_type)")
   .eq("order_kind","shop").order("created_at",{ascending:false}).limit(100);
  if(error)setError(error.message);else setItems(data||[]);
  setBusy(false);
 }
 useEffect(()=>{load()},[allowed]);
 async function transition(order,newStatus){
  if(!allowed||!supabase||busyOrder)return;
  setBusyOrder(order.id);setError("");
  const {data,error}=await supabase.functions.invoke("manage-shop-order",{body:{orderId:order.id,newStatus,note:notes[order.id]||null}});
  if(error||data?.error){setError(data?.error||error?.message||"Unable to update this order.");setBusyOrder("");return}
  setNotes(old=>({...old,[order.id]:""}));
  await load();
  setBusyOrder("");
 }
 const visible=items.filter(x=>filter==="all"||x.status===filter);
 const paid=items.filter(x=>x.payment_status==="succeeded");
 const paidTotal=paid.reduce((sum,x)=>sum+Number(x.total_cents||0),0);
 if(!allowed)return <><Header title="Shop admin access required" back/><main className="page"><Empty title="Restricted area" body="A shop administrator or super administrator role is required."/></main></>;
 return <><Header title="Shop orders" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">SHOP MANAGEMENT</span><h1>Orders & fulfilment.</h1><p>Review paid shop orders and progress them through fulfilment. Payment confirmation remains controlled by the verified Yoco webhook; customer contact details and payment credentials are not displayed here.</p></div>
  <div className="admin-stats"><div><b>{items.length}</b><small>Orders loaded</small></div><div><b>{paid.length}</b><small>Paid orders</small></div><div><b>{money(paidTotal)}</b><small>Verified paid value</small></div><div><b>{items.filter(x=>x.status==="processing").length}</b><small>Processing</small></div></div>
  <div className="orders-toolbar"><label>Filter orders<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{["pending","paid","processing","fulfilled","cancelled","refunded"].map(s=><option key={s} value={s}>{s}</option>)}</select></label><button type="button" onClick={load} disabled={busy||Boolean(busyOrder)}>{busy?"Refreshing…":"Refresh orders"}</button></div>
  {error&&<p className="form-error">{error}</p>}
  {visible.length?visible.map(order=><article className="order-admin-card" key={order.id}>
   <div className="order-admin-head"><div><b>Order {order.order_number}</b><small>{dateLabel(order.created_at)}</small></div><span className={"order-status "+(order.payment_status==="succeeded"?"is-paid":"")}>{order.status}</span></div>
   <div className="order-admin-lines">{(order.order_items||[]).filter(line=>line.item_type==="product").map(line=><div key={line.id}><span>{line.product_name} × {line.quantity}</span><b>{money(Number(line.unit_price_cents||0)*Number(line.quantity||0))}</b></div>)}</div>
   <div className="order-admin-foot"><span>Payment: {order.payment_status}</span><b>{money(order.total_cents)} {order.currency||"ZAR"}</b></div>
   {order.payment_status==="succeeded"&&(order.status==="paid"||order.status==="processing")&&<div className="order-fulfilment-controls">
    <label>Internal fulfilment note (optional)<textarea maxLength="500" rows="2" value={notes[order.id]||""} onChange={e=>setNotes(old=>({...old,[order.id]:e.target.value}))} placeholder="e.g. Packed and ready for collection"/></label>
    <button type="button" disabled={busy||Boolean(busyOrder)} onClick={()=>transition(order,order.status==="paid"?"processing":"fulfilled")}>{busyOrder===order.id?"Updating…":order.status==="paid"?"Start processing":"Mark as fulfilled"}</button>
   </div>}
  </article>):<Empty title={busy?"Loading orders":"No orders found"} body={busy?"Shop order records are being retrieved.":filter==="all"?"Paid and pending shop orders will appear here after customers check out.":"No shop orders match this status filter."}/>}
  <p className="muted">Only verified paid orders can enter fulfilment. Permitted transitions are Paid → Processing → Fulfilled. Cancellation and refunds remain outside this workflow and must be handled through the payment provider's authorised process.</p>
 </main></>;
}


function AdminMetaSocial({roles=[],user}){
 const allowed=roles.includes("super_admin");
 const [connections,setConnections]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const redirectUri="https://tnkykdfxzwaqzbichxcl.supabase.co/functions/v1/meta-social-connect";
 async function load(){
  if(!allowed||!supabase)return;
  const {data,error:e}=await supabase.functions.invoke("meta-social-connect",{body:{action:"status"}});
  if(e||data?.error){setError(data?.error||e?.message||"Could not load Meta connection status.");return;}
  setConnections(data?.connections||[]);
 }
 useEffect(()=>{load();const params=new URLSearchParams(window.location.search);if(params.get("connected"))setNotice(params.get("connected")==="connected"?"Meta connected. Run a sync to import the latest posts.":params.get("connected")==="facebook_only"?"Facebook Page connected, but no linked Instagram Professional account was returned.":"Meta authorization completed; check the account connection status.");if(params.get("error"))setError("Meta connection returned: "+params.get("error").replaceAll("_"," "));},[allowed]);
 async function connect(){
  if(!supabase||busy)return;
  setBusy(true);setError("");setNotice("");
  const {data,error:e}=await supabase.functions.invoke("meta-social-connect",{body:{action:"start"}});
  if(e||data?.error||!data?.authorization_url){setError(data?.error||e?.message||"Could not start Meta authorization.");setBusy(false);return;}
  window.location.assign(data.authorization_url);
 }
 async function sync(){
  if(!supabase||busy)return;
  setBusy(true);setError("");setNotice("");
  const {data,error:e}=await supabase.functions.invoke("meta-social-connect",{body:{action:"sync"}});
  if(e||data?.error)setError(data?.error||e?.message||"Social feed sync failed.");
  else{const summary=(data?.results||[]).map(x=>x.error?x.platform+": "+x.error:x.platform+": "+x.imported+" post(s) imported").join(" · ");setNotice(summary||"No connected social accounts were found.");await load();}
  setBusy(false);
 }
 if(!allowed)return <><Header title="Meta social integration" back/><main className="page"><Empty title="Super administrator access required" body="Only a CUT Sport super administrator can connect official social accounts."/></main></>;
 return <><Header title="Meta social integration" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">OFFICIAL SOCIAL CHANNELS</span><h1>Connect CUT Sport social accounts.</h1><p>Authorize the CUT Sport Facebook Page and its linked Instagram Professional account. Imported posts remain attributed to their original channels.</p></div>
  <div className="form-card"><b>Meta developer app</b><p>CUT Sport App · App ID 1777848537028557</p><small>OAuth callback URL — add this exact address to the Meta Facebook Login Valid OAuth Redirect URIs setting:</small><code style={{display:"block",overflowWrap:"anywhere",padding:10,background:"#f3f6fb",borderRadius:8}}>{redirectUri}</code><button type="button" className="btn secondary" onClick={()=>navigator.clipboard?.writeText(redirectUri)}>Copy callback URL</button></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="admin-notice" role="status">{notice}</p>}
  <div className="review-actions"><button className="btn primary" type="button" disabled={busy} onClick={connect}>{busy?"Please wait…":"Connect Facebook & Instagram"}</button><button className="btn secondary" type="button" disabled={busy} onClick={sync}>Sync latest posts</button><button className="btn secondary" type="button" disabled={busy} onClick={load}>Refresh status</button></div>
  <Section title="Connected accounts">{connections.length?connections.map((c)=><article className="performance-record" key={c.platform+":"+c.account_id}><div className="performance-record-head"><div><b>{c.platform==="instagram"?"Instagram":"Facebook"} · {c.account_name}</b><small>{c.instagram_username?"@"+c.instagram_username:"Page ID "+(c.page_id||c.account_id)}</small></div><span className="status-pill">{c.is_active?"Connected":"Inactive"}</span></div><small>Last synced: {c.last_synced_at?new Date(c.last_synced_at).toLocaleString():"Not synced yet"}</small>{c.last_sync_error&&<p className="form-error">{c.last_sync_error}</p>}</article>):<Empty title="No accounts connected yet" body="Connect the official Facebook Page. The linked Instagram Professional account will be discovered during authorization."/>}</Section>
  <p className="muted">The first connection requires Meta app credentials to be saved as Supabase Edge Function secrets. Never paste the App Secret or access tokens into this page or a public chat.</p>
 </main></>;
}

function AdminProducts({roles,products,setProducts}) {
 const allowed=roles.some(r=>["shop_admin","super_admin"].includes(r));
 const blank={name:"",slug:"",description:"",category:"",price:"",stock_quantity:"0",image_url:"",is_active:true};
 const [items,setItems]=useState([]),[form,setForm]=useState(blank),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function load(){
  if(!supabase||!allowed)return;
  const {data,error}=await supabase.from("products").select("id,name,slug,description,category,price_cents,image_url,stock_quantity,is_active,created_at").order("created_at",{ascending:false});
  if(error){setError(error.message);return}
  setItems(data||[]);
  setProducts((data||[]).filter(p=>p.is_active));
 }
 useEffect(()=>{load()},[allowed]);
 function edit(item){
  setEditing(item.id);
  setForm({...blank,...item,price:(Number(item.price_cents||0)/100).toFixed(2),stock_quantity:String(item.stock_quantity??0)});
  setError("");
 }
 function reset(){setEditing(null);setForm(blank);setError("")}
 async function save(e){
  e.preventDefault();
  if(!allowed||!supabase)return;
  const price=Number(form.price),stock=Number(form.stock_quantity);
  if(!Number.isFinite(price)||price<0||!Number.isInteger(stock)||stock<0){setError("Enter a valid non-negative price and whole-number stock quantity.");return}
  const slug=(form.slug||form.name).trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");
  if(!slug){setError("A product name is required to create its URL slug.");return}
  setBusy(true);setError("");
  const payload={name:form.name.trim(),slug,description:form.description.trim()||null,category:form.category.trim()||null,price_cents:Math.round(price*100),stock_quantity:stock,image_url:form.image_url.trim()||null,is_active:Boolean(form.is_active)};
  const result=editing?await supabase.from("products").update(payload).eq("id",editing):await supabase.from("products").insert(payload);
  if(result.error)setError(result.error.message);
  else{reset();await load()}
  setBusy(false);
 }
 async function archive(id){
  if(!allowed||!supabase)return;
  setBusy(true);setError("");
  const {error}=await supabase.from("products").update({is_active:false}).eq("id",id);
  if(error)setError(error.message);else await load();
  setBusy(false);
 }
 if(!allowed)return <><Header title="Shop admin access required" back/><main className="page"><Empty title="Restricted area" body="A shop administrator or super administrator role is required."/></main></>;
 return <><Header title="Shop catalogue" back/><main className="page">
  <div className="page-intro"><span className="eyebrow">SHOP MANAGEMENT</span><h1>Heritage Collection</h1><p>Create and maintain official CUT Sport products. Prices and stock are stored in Supabase and revalidated by the checkout backend.</p></div>
  <form className="form-card" onSubmit={save}>
   <h3>{editing?"Edit product":"Add product"}</h3>
   <label>Product name<input required maxLength="120" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
   <label>URL slug<input maxLength="140" value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="generated-from-name"/></label>
   <label>Category<input value={form.category||""} onChange={e=>setForm({...form,category:e.target.value})} placeholder="Apparel, accessories, equipment…"/></label>
   <label>Description<textarea value={form.description||""} onChange={e=>setForm({...form,description:e.target.value})}/></label>
   <label>Price (R)<input type="number" min="0" step="0.01" required value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label>
   <label>Available stock<input type="number" min="0" step="1" required value={form.stock_quantity} onChange={e=>setForm({...form,stock_quantity:e.target.value})}/></label>
   <label>Product image URL<input type="url" value={form.image_url||""} onChange={e=>setForm({...form,image_url:e.target.value})}/></label>
   <label className="check-label"><input type="checkbox" checked={Boolean(form.is_active)} onChange={e=>setForm({...form,is_active:e.target.checked})}/> Publish in the public shop</label>
   <button className="btn primary" disabled={busy}>{busy?"Saving…":editing?"Save product":"Create product"}</button>
   {editing&&<button type="button" onClick={reset}>Cancel edit</button>}
   {error&&<p className="form-error">{error}</p>}
  </form>
  <Section title="Catalogue records">{items.length?items.map(item=><div className="sponsor-card admin-sponsor admin-product-row" key={item.id}><div>{item.image_url&&<img src={item.image_url} alt=""/>}<section><b>{item.name}</b><small>{money(item.price_cents)} · Stock {item.stock_quantity} · {item.is_active?"Published":"Archived"}</small></section></div><button disabled={busy} onClick={()=>edit(item)}>Edit</button>{item.is_active&&<button disabled={busy} onClick={()=>archive(item.id)}>Archive</button>}</div>):<Empty title="No products in the catalogue" body="Create a product when the official item, price and stock quantity are approved."/>}</Section>
 </main></>;
}

export default App;