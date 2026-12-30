const {useState,useEffect,useRef,useMemo}=React;

// ─── WORLD MAP COMPONENT (D3 Natural Earth projection) ────────────────────────
function WorldMap({threats,depMap,score,target,tierLabel,zoom,pan,onZoomIn,onZoomOut,onResetView,onMarkerClick}){
  const svgRef=useRef(null);
  const [paths,setPaths]=useState([]);
  const [proj,setProj]=useState(null);
  const W=580,H=360;
  const [dragging,setDragging]=useState(false);
  const [dragStart,setDragStart]=useState(null);
  const [localPan,setLocalPan]=useState(pan||{x:0,y:0});

  useEffect(()=>{setLocalPan(pan||{x:0,y:0});},[pan]);

  useEffect(()=>{
    // Load world topojson and build paths using d3-geo
    Promise.all([
      fetch("vendor/countries-110m.json").then(r=>r.json())
    ]).then(([world])=>{
      const projection=d3.geoNaturalEarth1()
        .scale(92)
        .translate([W/2,H/2]);
      const pathGen=d3.geoPath().projection(projection);
      const countries=topojson.feature(world,world.objects.countries);
      const land=topojson.merge(world,world.objects.countries.geometries);
      const graticule=d3.geoGraticule()();
      setPaths({
        land: pathGen(land),
        graticule: pathGen(graticule),
        countries: countries.features.map(f=>({id:f.id,d:pathGen(f)}))
      });
      setProj(()=>projection);
    }).catch(()=>{
      // Fallback: simple equirectangular if CDN unavailable
      const projection=([lng,lat])=>[
        (lng+180)*(W/360),
        (90-lat)*(H/180)
      ];
      setProj(()=>projection);
    });
  },[]);

  // Project a threat's lat/lng to SVG x,y
  function project(t){
    if(!proj)return null;
    try{
      const pt=proj([t.lng,t.lat]);
      if(!pt||isNaN(pt[0])||isNaN(pt[1]))return null;
      return pt;
    }catch(e){return null;}
  }

  return React.createElement("div",{className:"map-area",style:{position:"relative",overflow:"hidden"}},
    React.createElement("div",{
      style:{transform:`scale(${zoom}) translate(${localPan.x/zoom}px,${localPan.y/zoom}px)`,transformOrigin:"center center",width:"100%",height:"100%",cursor:dragging?"grabbing":"grab",touchAction:"none"},
      onMouseDown:e=>{setDragging(true);setDragStart({x:e.clientX-localPan.x,y:e.clientY-localPan.y});},
      onMouseMove:e=>{if(!dragging||!dragStart)return;setLocalPan({x:e.clientX-dragStart.x,y:e.clientY-dragStart.y});},
      onMouseUp:()=>{setDragging(false);setDragStart(null);},
      onMouseLeave:()=>{setDragging(false);setDragStart(null);},
      onTouchStart:e=>{if(e.touches.length!==1)return;const t=e.touches[0];setDragging(true);setDragStart({x:t.clientX-localPan.x,y:t.clientY-localPan.y});},
      onTouchMove:e=>{if(!dragging||!dragStart||e.touches.length!==1)return;const t=e.touches[0];setLocalPan({x:t.clientX-dragStart.x,y:t.clientY-dragStart.y});},
      onTouchEnd:()=>{setDragging(false);setDragStart(null);}
    },
    React.createElement("svg",{ref:svgRef,className:"map-svg",viewBox:`0 0 ${W} ${H}`,xmlns:"http://www.w3.org/2000/svg"},
      React.createElement("defs",null,
        React.createElement("filter",{id:"glow"},
          React.createElement("feGaussianBlur",{stdDeviation:"2.5",result:"cb"}),
          React.createElement("feMerge",null,
            React.createElement("feMergeNode",{in:"cb"}),
            React.createElement("feMergeNode",{in:"SourceGraphic"})
          )
        ),
        React.createElement("linearGradient",{id:"sg",x1:"0%",y1:"0%",x2:"100%",y2:"0%"},
          React.createElement("stop",{offset:"0%",stopColor:"#00d4ff"}),
          React.createElement("stop",{offset:"100%",stopColor:"#aa44ff"})
        ),
        React.createElement("linearGradient",{id:"og",x1:"0%",y1:"0%",x2:"0%",y2:"100%"},
          React.createElement("stop",{offset:"0%",stopColor:"#03192e"}),
          React.createElement("stop",{offset:"100%",stopColor:"#020d1a"})
        )
      ),
      // Background
      React.createElement("rect",{width:W,height:H,fill:"url(#og)"}),
      // Graticule (lat/lng grid lines)
      paths.graticule&&React.createElement("path",{d:paths.graticule,fill:"none",stroke:"#0a2030",strokeWidth:.35,strokeDasharray:"2,8"}),
      // Country fills — all one color for the tactical display look
      paths.countries&&paths.countries.map(c=>
        React.createElement("path",{key:c.id,d:c.d,fill:"#0d2a3f",stroke:"#1a3f5c",strokeWidth:.4})
      ),
      // Land outline (thicker border over country fills)
      paths.land&&React.createElement("path",{d:paths.land,fill:"none",stroke:"#1e4a65",strokeWidth:.9}),
      // Threat markers
      ...threats.map(t=>{
        const pt=project(t);
        if(!pt)return null;
        const [tx,ty]=pt;
        const c=P_COLORS[t.priority]||"#ffaa00";
        const dep=depMap[t.id]&&depMap[t.id].length>0;
        return React.createElement("g",{key:t.id,filter:"url(#glow)",style:{cursor:"pointer"},onClick:e=>{e.stopPropagation();onMarkerClick&&onMarkerClick(t.id);}},
          React.createElement("circle",{cx:tx,cy:ty,r:18,fill:`${c}09`,stroke:c,strokeWidth:.5,className:"pulse-ring"}),
          React.createElement("circle",{cx:tx,cy:ty,r:9,fill:`${c}18`,stroke:c,strokeWidth:1}),
          React.createElement("circle",{cx:tx,cy:ty,r:3.5,fill:c}),
          dep&&React.createElement("circle",{cx:tx,cy:ty,r:13,fill:"none",stroke:"#00d4ff",strokeWidth:1.5,strokeDasharray:"4,3"}),
          React.createElement("text",{x:tx,y:ty-21,textAnchor:"middle",fontSize:6.5,fill:c,fontFamily:"'Share Tech Mono',monospace"},t.loc),
          React.createElement("text",{x:tx,y:ty+26,textAnchor:"middle",fontSize:6.5,fill:"#00d4ff",fontFamily:"'Share Tech Mono',monospace"},`T-${Math.floor(t.timer/60)}:${String(t.timer%60).padStart(2,"0")}`)
        );
      }).filter(Boolean),
      // Score bar
      React.createElement("rect",{x:8,y:350,width:564,height:6,rx:2,fill:"rgba(255,255,255,.04)",stroke:"#0a2a40",strokeWidth:.5}),
      React.createElement("rect",{x:8,y:350,width:Math.min(564,(score/target)*564),height:6,rx:2,fill:"url(#sg)"}),
      React.createElement("text",{x:290,y:348,textAnchor:"middle",fontSize:7.5,fill:"var(--text3)",fontFamily:"'Share Tech Mono',monospace"},`SCORE: ${score} / ${target} [${(tierLabel||"EASY").toUpperCase()}]`)
    )
    ) // close pan/drag div
    ,
    React.createElement("div",{className:"map-zoom-controls"},
      React.createElement("button",{className:"map-zoom-btn",onClick:onZoomIn,title:"Zoom In"},"＋"),
      React.createElement("button",{className:"map-zoom-btn",onClick:onZoomOut,title:"Zoom Out"},"－"),
      React.createElement("button",{className:"map-zoom-btn",onClick:onResetView,title:"Reset View"},"⌂"),
      React.createElement("div",{className:"map-zoom-label"},`${Math.round(zoom*100)}%`)
    )
  );
}
// ─── BACKGROUND MUSIC MANAGER ────────────────────────────────────────────────
// Plain HTMLAudioElement, deliberately kept outside React state/DOM so it survives
// every screen swap (each screen in App() is its own independent early `return`).
const bgMusic=new Audio();
bgMusic.loop=true;
bgMusic.volume=0.55;
let bgMusicMuted=false;
let bgMusicCurrentTrack=null;
function trackForScreen(s){
  if(s==="menu")return"WSPATheme.mp3";
  if(s==="game"||s==="covops"||s==="covops_intro"||s==="gameover")return"WSPAGameplaytheme.mp3";
  return"WSPAHQTheme.mp3";
}
function setBgTrack(screen){
  const track=trackForScreen(screen);
  if(bgMusicCurrentTrack===track)return;
  bgMusicCurrentTrack=track;
  bgMusic.src=track;
  if(!bgMusicMuted)bgMusic.play().catch(()=>{});
}
// Browsers block autoplay until a user gesture — retry once one happens.
["click","keydown","touchend"].forEach(evt=>document.addEventListener(evt,()=>{
  if(bgMusic.paused&&!bgMusicMuted)bgMusic.play().catch(()=>{});
}));
// Small fixed mute toggle, built with plain DOM so it renders above every screen
// regardless of which React branch is currently mounted.
(function initMusicToggle(){
  function mount(){
    if(document.getElementById("music-toggle-btn"))return;
    const btn=document.createElement("button");
    btn.id="music-toggle-btn";
    btn.textContent="🔊";
    btn.title="Toggle music";
    btn.onclick=()=>{
      bgMusicMuted=!bgMusicMuted;
      bgMusic.muted=bgMusicMuted;
      btn.textContent=bgMusicMuted?"🔇":"🔊";
      if(!bgMusicMuted)bgMusic.play().catch(()=>{});
    };
    document.body.appendChild(btn);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount);
  else mount();
})();

// Side panels trimmed by the same amount (45px each, down from 290 / 252) to give the map + PR dock more room.
const SIDE_PANEL_W_HERO=245;
const SIDE_PANEL_W_THREAT=207;

// Shrinks the PR dock + tutorial dialogue text by 2px relative to whatever the stylesheet currently sets.
// Measures real computed sizes (via a throwaway probe mirroring the dock structure) so no CSS file edit is needed.
function applyPrFontTrim(){
  if(document.getElementById("pr-font-trim"))return;
  const probe=document.createElement("div");
  probe.style.cssText="position:absolute;visibility:hidden;pointer-events:none;left:-9999px;top:0";
  probe.innerHTML='<div class="app"><div class="main"><div class="center-col"><div class="dock"><div class="dock-body"><div class="pr-section dock-pr"><div class="pr-content"><div class="pr-speaker-name">x</div><div class="pr-commentary">x</div><div class="pr-controls"><button class="pr-option-btn">x</button><div class="pr-timer-note">x</div><input class="pr-text-input"></div></div><div class="pr-idle">x</div></div></div></div></div></div></div>';
  document.body.appendChild(probe);
  const sels=[".pr-speaker-name",".pr-commentary",".pr-option-btn",".pr-timer-note",".pr-text-input",".pr-idle"];
  let css="";
  sels.forEach(sel=>{
    const el=probe.querySelector(sel);if(!el)return;
    const px=parseFloat(getComputedStyle(el).fontSize);
    if(px>0)css+=`.dock-pr ${sel}{font-size:${Math.max(7,px-2)}px !important;}\n`;
  });
  document.body.removeChild(probe);
  if(!css)return;
  const st=document.createElement("style");st.id="pr-font-trim";st.textContent=css;document.head.appendChild(st);
}

// Speech bubble that escapes the scrolling roster panel (which clips absolutely-positioned children).
// Rendered in a portal on <body>, fixed-positioned just above its hero card, so the top hero's
// bubble draws over both the "HERO ROSTER" header and the news ticker.
function HeroBubble({text}){
  const ph=useRef(null);
  const [rect,setRect]=useState(null);
  const update=()=>{
    const card=ph.current&&ph.current.parentElement;if(!card)return;
    const r=card.getBoundingClientRect();
    setRect(prev=>(prev&&prev.left===r.left&&prev.top===r.top&&prev.width===r.width)?prev:{left:r.left,top:r.top,width:r.width});
  };
  React.useLayoutEffect(update);
  useEffect(()=>{
    window.addEventListener("scroll",update,true);window.addEventListener("resize",update);
    return()=>{window.removeEventListener("scroll",update,true);window.removeEventListener("resize",update);};
  },[]);
  return React.createElement(React.Fragment,null,
    React.createElement("span",{ref:ph,style:{display:"none"}}),
    rect&&ReactDOM.createPortal(
      React.createElement("div",{className:"speech-bubble",style:{position:"fixed",left:rect.left+8,right:"auto",top:"auto",bottom:window.innerHeight-rect.top+6,width:Math.max(120,rect.width-16),transform:"none",zIndex:10000,pointerEvents:"none"}},text),
      document.body)
  );
}

// Panel title that shrinks its own font only as much as needed to fit the space it's given.
function FitHeader({children}){
  const ref=useRef(null);
  React.useLayoutEffect(()=>{
    const el=ref.current;if(!el)return;
    el.style.fontSize="";
    let px=parseFloat(getComputedStyle(el).fontSize)||14,guard=0;
    while(el.scrollWidth>el.clientWidth+0.5&&px>8&&guard<40){px-=0.5;el.style.fontSize=px+"px";guard++;}
  },[children]);
  return React.createElement("div",{ref,className:"panel-header",style:{flex:1,margin:0,minWidth:0,overflow:"hidden",whiteSpace:"nowrap"}},children);
}

function App(){
  const [bank,setBank]=useState(loadBank);
  const [highScores,setHighScores]=useState(loadHighScores);
  const [ownedShop,setOwnedShop]=useState(loadOwned);
  const [codexUnlocked,setCodexUnlocked]=useState(loadCodex);
  const [hotUnlocked,setHotUnlocked]=useState(loadHotUnlocked);
  const [redeemedProspectReady,setRedeemedProspectReady]=useState(loadRedeemedProspectReady);
  const [team,setTeam]=useState(loadTeam);
  const [achievements,setAchievements]=useState(loadAchievements);
  const [endings,setEndings]=useState(loadEndings);
  // ─── SILPHANA REDEMPTION ARC ────────────────────────────────────────────────
  const [aerosSent,setAerosSent]=useState(loadAerosSent);
  const [silphanaProspectReady,setSilphanaProspectReady]=useState(loadSilphanaProspectReady);
  const [silphanaStep,setSilphanaStep]=useState(0); // 0=not picked yet, 1..5 = dialogue steps

  // ─── THE FRANCO SHOW STATE ─────────────────────────────────────────────────
  const [francoQIdx,setFrancoQIdx]=useState(null);
  // ─── HEROES OF TOMORROW (scene) STATE ─────────────────────────────────────
  const [hotPickedHero,setHotPickedHero]=useState(null);
  // ─── CONFIDENTIAL (Omniviporix) STATE ─────────────────────────────────────
  const [confPassInput,setConfPassInput]=useState("");
  const [confError,setConfError]=useState(false);
  const [confUnlocked,setConfUnlocked]=useState(null);

  const [screen,setScreen]=useState("menu");
  const [otherStep,setOtherStep]=useState(0);
  const [otherImage,setOtherImage]=useState(0);
  useEffect(()=>{
    if(screen!=="otherworldly")return;
    const timer=setInterval(()=>setOtherImage(i=>(i+1)%OTHERWORLDLY_IMAGES.length),10000);
    return()=>clearInterval(timer);
  },[screen]);

  // Swap the looping track whenever the screen category changes (module-level
  // bgMusic singleton — see trackForScreen/setBgTrack near the top of the file).
  useEffect(()=>{setBgTrack(screen);},[screen]);


  // Swap the looping track whenever the screen category changes (module-level
  // bgMusic singleton — see trackForScreen/setBgTrack near the top of the file).
  useEffect(()=>{setBgTrack(screen);},[screen]);
  useEffect(()=>{if(screen==="game")applyPrFontTrim();},[screen]);
  const [nameInput,setNameInput]=useState("");
  const [directorName,setDirectorName]=useState("");
  const [ageMode,setAgeMode]=useState(loadAgeMode); // "modern" | "golden" | "silver" — home-screen era dial
  function chooseAgeMode(v){setAgeMode(v);saveAgeMode(v);}
  const [gameOver,setGameOver]=useState(null);
  const [gameOverReason,setGameOverReason]=useState("");
  const [winTier,setWinTier]=useState(0); // 0=Easy(250) 1=Normal(500) 2=Legendary(1000)
  const [rogueCouncilTriggered,setRogueCouncilTriggered]=useState(false);
  const rogueCouncilDeaths=useRef(0);
  const suicideMissionCount=useRef(0);
  const [suicideDisplayCount,setSuicideDisplayCount]=useState(0);
  const cassonikWarnedRef=useRef(false);
  const veteranPrSeenRef=useRef(new Set());
  const affectedHeroTitles=useRef([]); // titles of heroes who died or went rogue on suicide missions

  // ─── TUTORIAL STATE ───────────────────────────────────────────────────────
  const [tutorialActive,setTutorialActive]=useState(false);
  const [tutorialStep,setTutorialStep]=useState(null);
  const t1SpawnedRef=useRef(false);
  const t2SpawnedRef=useRef(false);
  const t3SpawnedRef=useRef(false);
  // ─── BOTTOM-CENTER DOCK (PR / Medical / Top Runs / Bonding) ───
  const [dockTab,setDockTab]=useState("pr"); // PR is always the first tab shown
  useEffect(()=>{
    if(!tutorialActive)return;
    // All tutorial dialogue lives in the PR tab; the Medical / Bonding tabs just glow when they're the next target.
    setDockTab("pr");
  },[tutorialActive,tutorialStep]);

  const [heroes,setHeroes]=useState([]);
  const [villains,setVillains]=useState([]);
  const [threats,setThreats]=useState([]);
  const [threatQueue,setThreatQueue]=useState([]);
  const [selThreat,setSelThreat]=useState(null);
  const [depMap,setDepMap]=useState({});
  const [log,setLog]=useState("");
  const [logTime,setLogTime]=useState("00:00");
  const [modal,setModal]=useState(null);
  const [depModal,setDepModal]=useState(null);
  const [picked,setPicked]=useState([]);
  const [score,setScore]=useState(0);
  const [expandedHero,setExpandedHero]=useState(null);
  const [rom,setRom]=useState({});
  const [dis,setDis]=useState({});
  const [codexTab,setCodexTab]=useState("hero");
  const [shopMsg,setShopMsg]=useState("");
  const [tickerMsg,setTickerMsg]=useState("◈ W.S.P.A. GLOBAL NEWS TICKER ◈ Monitoring all threats worldwide. Stay alert, Director.");
  // ── PUBLIC RELATIONS PANEL (Cassonik tips / Franco Q&A / Augusta's Face the Press) ──
  const [prEvent,setPrEvent]=useState(null);
  const [augustaInput,setAugustaInput]=useState("");
  const [francoRankPicks,setFrancoRankPicks]=useState([]); // in-order hero picks for Franco's "Top 5" question
  const prEventRef=useRef(null);prEventRef.current=prEvent;
  // ── DIRECTOR REPUTATION (General Public / Heroes favor, 0–100) + PR tabs + ad-unlock progress ──
  const [publicFavor,setPublicFavor]=useState(FAVOR_START);
  const [heroFavor,setHeroFavor]=useState(FAVOR_START);
  const pubFavRef=useRef(FAVOR_START);pubFavRef.current=publicFavor;
  const heroFavRef=useRef(FAVOR_START);heroFavRef.current=heroFavor;
  const lastPubTierRef=useRef("Average");
  const [prTab,setPrTab]=useState("inbox");
  const [adProg,setAdProg]=useState(loadAdProgress);   // {heroTitle: flips 0..3}
  const [adPending,setAdPending]=useState(loadAdPending); // heroes unlocked for the NEXT run
  const tutorialActiveRef=useRef(false);tutorialActiveRef.current=tutorialActive;
  const ageModeRef=useRef(ageMode);ageModeRef.current=ageMode;
  const prQueueRef=useRef([]); // Normal-priority FIFO queue: {kind:"augusta",outcome,threatName} — waits for the current PR event to resolve, and for Augusta's own cooldown, before showing
  const prUrgentQueueRef=useRef([]); // Urgent-priority FIFO queue: {kind:"nichols30"|"johnsave"|"suicide"|"george_prospect",...} — preempts an interruptible PR event on screen (tip/augusta/franco) and always drains before the normal queue
  const lastPressTickRef=useRef(0); // Franco's own 5-minute cooldown (independent of Augusta's)
  const lastAugustaTickRef=useRef(0); // Augusta's own 5-minute cooldown (independent of Franco's)
  const warned30Ref=useRef(new Set());
  // ── TEAM BONDING PANEL ──
  const [bondPick,setBondPick]=useState([]);
  const tickerQueue=useRef([]);
  const tickerBusy=useRef(false);
  const TICKER_DURATION=32000;
  const johnOffRef=useRef(0);
  // Hospital: set of hero IDs currently in the medical bay (up to 5, 7x regen)
  const [hospitalIds,setHospitalIds]=useState([]);
  const hospitalRef=useRef([]);hospitalRef.current=hospitalIds;
  // Panel collapse toggles
  const [heroPanelOpen,setHeroPanelOpen]=useState(true);
  const [threatPanelOpen,setThreatPanelOpen]=useState(true);
  // Map zoom/pan
  const [mapZoom,setMapZoom]=useState(1);
  const [mapPan,setMapPan]=useState({x:0,y:0});
  const mapDragRef=useRef(null);

  // ─── COVERT OPERATIONS STATE (signal decoding minigame) ────────────────────
  const [covOps,setCovOps]=useState(null);
  const [covOpsNameInput,setCovOpsNameInput]=useState("");
  const [covOpsLocInput,setCovOpsLocInput]=useState("");
  const [covOpsPriorityInput,setCovOpsPriorityInput]=useState("");
  const [covOpsMsg,setCovOpsMsg]=useState("");
  const [covOpsTutorialStep,setCovOpsTutorialStep]=useState(null);
  const covOpsRef=useRef(null);covOpsRef.current=covOps;
  const covOpsInputsRef=useRef({name:"",loc:"",pri:""});
  covOpsInputsRef.current={name:covOpsNameInput,loc:covOpsLocInput,pri:covOpsPriorityInput};
  const covOpsTimerRef=useRef(null);

  const tick=useRef(0);
  const runIdRef=useRef(0); // bumps whenever a run ends/restarts so stale mission timers are ignored
  const lastRecordedRef=useRef(null); // last leaderboard entry written for the current run
  const lastHeadlineTick=useRef(0); // tracks last tick a headline was pushed
  const hRef=useRef(heroes);hRef.current=heroes;
  const vRef=useRef(villains);vRef.current=villains;
  const tRef=useRef(threats);tRef.current=threats;
  const scoreRef=useRef(score);scoreRef.current=score;
  const romRef=useRef(rom);romRef.current=rom;
  const disRef=useRef(dis);disRef.current=dis;
  const winTierRef=useRef(winTier);winTierRef.current=winTier;
  const aerosSentRef=useRef(aerosSent);aerosSentRef.current=aerosSent;
  const hotUnlockedRef=useRef(hotUnlocked);hotUnlockedRef.current=hotUnlocked;
  const silphanaProspectReadyRef=useRef(silphanaProspectReady);silphanaProspectReadyRef.current=silphanaProspectReady;
  const tqRef=useRef(threatQueue);tqRef.current=threatQueue;
  const achievementsRef=useRef(achievements);achievementsRef.current=achievements;
  const endingsRef=useRef(endings);endingsRef.current=endings;

  function saveAndUpdateBank(n){setBank(n);saveBank(n);}
  // Records this run on the leaderboard once (replaces its earlier entry if exit/win/lose all fire).
  function recordRun(points){
    recordHighScore(directorName,points,lastRecordedRef.current);
    lastRecordedRef.current={name:(directorName||"DIRECTOR").toUpperCase().slice(0,14),points:Math.max(0,Math.floor(points||0))};
    setHighScores(loadHighScores());
  }
  function resetGame(){
    if(!confirm("Reset Game?\n\nThis sets your bank to 0, clears all wins, endings, achievements and high scores, and re-locks every hero and unlock. This cannot be undone."))return;
    resetAllProgress();
    setBank(0);setOwnedShop([]);setCodexUnlocked([]);setHotUnlocked([]);saveAndUpdateRedeemedProspectReady([]);
    setAchievements([]);achievementsRef.current=[];
    setEndings([]);endingsRef.current=[];
    setAerosSent(false);setSilphanaProspectReady(false);setSilphanaStep(0);setHotPickedHero(null);
    setAdProg({});setAdPending([]);setHighScores([]);
    lastRecordedRef.current=null;
    setShopMsg("✓ Game reset. You're starting fresh, Director.");
  }
  function saveAndUpdateOwned(a){setOwnedShop(a);saveOwned(a);}
  function saveAndUpdateCodex(a){setCodexUnlocked(a);saveCodex(a);}
  function saveAndUpdateHotUnlocked(a){setHotUnlocked(a);saveHotUnlocked(a);}
  function saveAndUpdateRedeemedProspectReady(a){setRedeemedProspectReady(a);saveRedeemedProspectReady(a);}
  function forwardAerosToGeorge(){
    if(aerosSent)return;
    setAerosSent(true);saveAerosSent(true);
  }
  function unlockSilphana(){
    if(hotUnlocked.includes("Silphana"))return;
    const nh=[...hotUnlocked,"Silphana"];
    saveAndUpdateHotUnlocked(nh);
    setSilphanaProspectReady(false);saveSilphanaProspectReady(false);
    unlockAchievement("something_to_believe_in");
    // If a game is already in progress, add her to the live roster too.
    setHeroes(prev=>{
      if(prev.some(h=>h.title==="Silphana"))return prev;
      const base=VILLAIN_DEFS.find(v=>v.title==="Silphana");
      if(!base)return prev;
      const{maxHP}=effStats({...base,status:"ready"},romRef.current,disRef.current);
      return[...prev,{...base,startCareer:base.career,currentHP:maxHP,status:"ready",xp:0,levelUpFlash:false,speechBubble:null,
        romancePartner:null,redeemed:true,gameLocked:false,
        romanceStatus:"Dating Deputy Director George Nichols",romanceLocked:true}];
    });
  }
  function saveAndUpdateTeam(t){setTeam(t);saveTeam(t);}

  // ─── COVERT OPERATIONS ──────────────────────────────────────────────────
  function initCovOps(){
    setCovOps({
      round:genCovopsRound(),
      meterPos:7, // Low 4
      points:0,
      hintUsesThisRound:0,
      roundSecondsLeft:COVOPS_ROUND_SECONDS,
      gameStatus:"active",
      nicholsBanner:null
    });
    setCovOpsNameInput("");setCovOpsLocInput("");setCovOpsPriorityInput("");setCovOpsMsg("");
  }

  function covopsExitToHQ(){
    if(covOpsTimerRef.current){clearInterval(covOpsTimerRef.current);covOpsTimerRef.current=null;}
    setCovOps(null); // leaving always resets — next visit starts a fresh run
    setScreen("hq");
  }

  // Grades whatever's currently typed, moves the meter/points, and — if the
  // run is still active — deals a fresh round with a full reset clock.
  function covopsSubmitRound(){
    const cur=covOpsRef.current;
    if(!cur||cur.gameStatus!=="active")return;
    const inputs=covOpsInputsRef.current;
    const grade=covopsGradeRound(cur.round,inputs.name,inputs.loc,inputs.pri);
    let newPos=cur.meterPos+grade.meterDelta;
    let newPoints=cur.points+grade.points;
    let gameStatus="active",banner=null;
    if(newPos>=20){gameStatus="won";newPos=20;}
    else if(newPos<=0){gameStatus="lost";newPos=0;}
    if(gameStatus==="active"){
      if(newPos===2)banner=COVOPS_NICHOLS_LOW_WARNING;
      else if(newPos===18)banner=COVOPS_NICHOLS_HIGH_ENCOURAGE;
    }
    const msg=grade.correctCount===3?`✓ 3/3 — CLEAN INTERCEPT (+${grade.points} pts, meter up)`:
      grade.correctCount===2?`◐ 2/3 — MIXED SIGNAL (+${grade.points} pts, meter holds)`:
      `✗ ${grade.correctCount}/3 — COMPROMISED (+${grade.points} pts, meter down)`;
    if(gameStatus==="won")saveAndUpdateBank(bank+newPoints);
    const nextRound=gameStatus==="active"?genCovopsRound():cur.round;
    setCovOps(prev=>({...prev,round:nextRound,meterPos:newPos,points:newPoints,gameStatus,
      hintUsesThisRound:0,roundSecondsLeft:COVOPS_ROUND_SECONDS,nicholsBanner:banner}));
    setCovOpsMsg(msg);
    setCovOpsNameInput("");setCovOpsLocInput("");setCovOpsPriorityInput("");
  }

  function covopsUseHint(kind){
    const cur=covOpsRef.current;if(!cur||cur.gameStatus!=="active")return;
    const hintLimit=hotUnlockedRef.current.includes("Swirrlous")?2:1;
    if((cur.hintUsesThisRound||0)>=hintLimit){setCovOpsMsg("No more clues are available for this report.");return;}
    if(cur.points<COVOPS_HINT_COST){setCovOpsMsg("Not enough points for a hint.");return;}
    setCovOps(prev=>{
      const round={...prev.round};
      if(kind==="name")round.name=covopsHintRevealLetters(round.name);
      else if(kind==="location")round.location=covopsHintRevealLocationHalf(round.location);
      else if(kind==="priority")round.priority=covopsHintSimplifyPriority(round.priority);
      return{...prev,round,points:prev.points-COVOPS_HINT_COST,hintUsesThisRound:(prev.hintUsesThisRound||0)+1};
    });
    setCovOpsMsg("Cassonik helps out.");
  }

  function covopsTutorialText(step){
    switch(step){
      case 1:return"See the meter up top? You start at Low 4. A clean 3-for-3 report moves you up a half-step; two or more misses drops you a half-step; exactly 2 right holds you steady. Climb to High 10 and you've won. Bottom out at 0 and it's over.";
      case 2:return"Every report has three parts: the threat's name as a letter-reveal puzzle, its location as a scrambled word, and its priority as an equation — punch in the number and the priority label fills itself in below it. You've got two minutes per report.";
      case 3:return"Hit Send to Command whenever you're ready — don't wait for the clock, it submits automatically at zero anyway, whatever's filled in at that point.";
      case 4:return"Stuck? Cassonik's in the corner — spend 5 points to free up her desk so she can help you. With her experience and powers she can open up more letters, unscramble half the location, or simplify the math. Good hunting, Director.";
      default:return"";
    }
  }

  useEffect(()=>{
    if(screen==="covops"&&!covOps)initCovOps();
  },[screen,covOps]);

  // Round clock — ticks once per second, auto-submits at zero. Pauses
  // automatically once the run ends (win or loss).
  useEffect(()=>{
    const active=screen==="covops"&&covOps&&covOps.gameStatus==="active";
    if(!active){
      if(covOpsTimerRef.current){clearInterval(covOpsTimerRef.current);covOpsTimerRef.current=null;}
      return;
    }
    if(covOpsTimerRef.current)return;
    covOpsTimerRef.current=setInterval(()=>{
      setCovOps(prev=>{
        if(!prev||prev.gameStatus!=="active")return prev;
        if(prev.roundSecondsLeft<=1){
          setTimeout(()=>covopsSubmitRound(),0);
          return{...prev,roundSecondsLeft:0};
        }
        return{...prev,roundSecondsLeft:prev.roundSecondsLeft-1};
      });
    },1000);
    return()=>{if(covOpsTimerRef.current){clearInterval(covOpsTimerRef.current);covOpsTimerRef.current=null;}};
  },[screen,covOps&&covOps.gameStatus]);


  function unlockAchievement(key){
    if(achievementsRef.current.includes(key))return;
    const updated=[...achievementsRef.current,key];
    achievementsRef.current=updated;
    setAchievements(updated);
    saveAchievements(updated);
    const def=ACHIEVEMENT_DEFS.find(a=>a.key===key);
    if(def)setLog(`🏆 ACHIEVEMENT UNLOCKED: ${def.title}`);
  }
  function unlockEnding(key){
    if(endingsRef.current.includes(key))return;
    const updated=[...endingsRef.current,key];
    endingsRef.current=updated;
    setEndings(updated);
    saveEndings(updated);
    const def=ENDING_DEFS.find(e=>e.key===key);
    if(def)setLog(`◈ ENDING UNLOCKED: ${def.title}`);
  }

  useEffect(()=>{
    if(ACHIEVEMENT_DEFS.filter(a=>a.key!=="super_easter_egg").every(a=>achievements.includes(a.key))){
      unlockAchievement("super_easter_egg");
      unlockEnding("otherworldly");
    }
  },[achievements]);

  function tryConfPass(){
    const p=confPassInput.trim().toUpperCase();
    if(p==="WSPA"||CONFIDENTIAL_BRIEFINGS[p]){if(p==="WSPA")unlockAchievement("access_granted");setConfUnlocked(p);setConfError(false);}
    else setConfError(true);
  }

  function unlockHotHero(title){
    if(hotUnlocked.includes(title))return;
    const nh=[...hotUnlocked,title];
    saveAndUpdateHotUnlocked(nh);
    // If a game is already in progress, unlock the hero live too
    setHeroes(prev=>prev.map(h=>h.title===title&&(h.hotLocked||h.gameLocked)&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
    if(HOT_LOCK_TITLES.every(t=>nh.includes(t)))unlockAchievement("new_beginnings");
  }
  function setTeamName(name){saveAndUpdateTeam({...team,name});}
  function toggleTeamMember(title){
    const members=team.members.includes(title)?team.members.filter(t=>t!==title):[...team.members,title];
    saveAndUpdateTeam({...team,members});
  }

  function addToHospital(heroId){
    setHospitalIds(prev=>{
      if(prev.includes(heroId)||prev.length>=5)return prev;
      return[...prev,heroId];
    });
  }
  function removeFromHospital(heroId){
    setHospitalIds(prev=>prev.filter(id=>id!==heroId));
    // Immediately recompute deployability from current HP — don't wait for the next regen tick,
    // otherwise a hero pulled out mid-heal stays stuck on the "exhausted" status the hospital forced on them.
    setHeroes(prev=>prev.map(h=>{
      if(h.id!==heroId)return h;
      const{maxHP}=effStats(h,romRef.current,disRef.current);
      const st=h.currentHP<(h.functionalAt||0)?"exhausted":h.currentHP<maxHP?"resting":"ready";
      return{...h,status:st};
    }));
  }
  function autoFillHospital(){
    const eligible=hRef.current.filter(h=>
      !["deployed","gameLocked","shopLocked","kia","rogue","offworld","bonding"].includes(h.status)&&
      !hospitalRef.current.includes(h.id)
    );
    // Sort by lowest HP%, exclude full health
    const wounded=eligible.filter(h=>{
      const{maxHP}=effStats(h,romRef.current,disRef.current);
      return h.currentHP<maxHP;
    }).sort((a,b)=>{
      const{maxHP:ma}=effStats(a,romRef.current,disRef.current);
      const{maxHP:mb}=effStats(b,romRef.current,disRef.current);
      return(a.currentHP/ma)-(b.currentHP/mb);
    });
    const slots=5-hospitalRef.current.length;
    const toAdd=wounded.slice(0,slots).map(h=>h.id);
    if(toAdd.length)setHospitalIds(prev=>[...prev,...toAdd]);
  }

  // ── TEAM BONDING ──
  function startBonding(id1,id2){
    if(id1==null||id2==null||id1===id2)return;
    setHeroes(prev=>prev.map(h=>{
      if(h.id!==id1&&h.id!==id2)return h;
      const partner=h.id===id1?id2:id1;
      return{...h,status:"bonding",bondPartner:partner,bondStartTick:tick.current,speechBubble:null};
    }));
    setBondPick([]);
  }

  // ── FRANCO: periodic multiple-choice PR events ──
  function fireFrancoEvent(){
    const alive=hRef.current.filter(h=>!["kia","gameLocked","shopLocked"].includes(h.status));
    if(alive.length<2)return;
    const shuffled=[...alive].sort(()=>Math.random()-0.5);
    const villainPool=vRef.current.filter(v=>!v.defeated&&!v.redeemed);
    const types=["blame","fight","job","lifeline"];
    if(villainPool.length>=4)types.push("afraid");
    if(villainPool.length>=3)types.push("crush");
    if(alive.length>=5)types.push("top5");
    const type=types[Math.floor(Math.random()*types.length)];
    if(type==="blame"){
      const[a,b]=shuffled;
      setPrEvent({type:"franco",speaker:"franco",francoType:"blame",meta:{a:a.title,b:b.title},
        text:`${a.title} and ${b.title} just got defeated? Who would you say let the team down?`,
        options:[a.title,b.title]});
    } else if(type==="fight"){
      const[a,b]=shuffled;
      setPrEvent({type:"franco",speaker:"franco",francoType:"fight",meta:{a:a.title,b:b.title},
        text:`Who would win in a fight between ${a.title} and ${b.title}?`,
        options:[a.title,b.title]});
    } else if(type==="afraid"){
      const four=[...villainPool].sort(()=>Math.random()-0.5).slice(0,4);
      setPrEvent({type:"franco",speaker:"franco",francoType:"afraid",meta:{},
        text:"Which villain are you most afraid of?",
        options:four.map(v=>v.title)});
    } else if(type==="job"){
      setPrEvent({type:"franco",speaker:"franco",francoType:"job",meta:{},
        text:"How did you get this job?",
        options:["Hard work","Luck"]});
    } else if(type==="lifeline"){
      const four=shuffled.slice(0,4);
      setPrEvent({type:"franco",speaker:"franco",francoType:"lifeline",meta:{},
        text:"Your life is on the line with 3 seconds left on the clock. Who are you deploying?",
        options:four.map(h=>h.title)});
    } else if(type==="crush"){
      const three=[...villainPool].sort(()=>Math.random()-0.5).slice(0,3);
      setPrEvent({type:"franco",speaker:"franco",francoType:"crush",meta:{},
        text:"Which supervillain would you most want to redeem?",
        options:three.map(v=>v.title)});
    } else if(type==="top5"){
      setFrancoRankPicks([]);
      setPrEvent({type:"franco",speaker:"franco",francoType:"top5",meta:{},
        text:"Director, who are your top 5 right now?",
        options:shuffled.map(h=>h.title)});
    }
  }
  function handleFrancoChoice(choice){
    const ev=prEventRef.current;
    if(!ev||ev.type!=="franco")return;
    let headline=null;
    if(ev.francoType==="blame")headline=`[The Franco Show] WSPA director says ${choice} is the reason the team failed.`;
    else if(ev.francoType==="fight")headline=`[The Franco Show] WSPA director says ${choice} would win in a fight between ${ev.meta.a} and ${ev.meta.b}.`;
    else if(ev.francoType==="afraid")headline=`[The Franco Show] WSPA director is shivering their timbers at the thought of ${choice}.`;
    else if(ev.francoType==="job")headline=choice==="Hard work"?"[The Franco Show] Hard work? Yeah right! Why WSPA Director doesn't understand the meaning of luck.":"[The Franco Show] Luck? I sure hope not. WSPA director says they got lucky. Where's our luck?";
    else if(ev.francoType==="lifeline")headline=`[The Franco Show] WSPA Director says GOAT candidate is ${choice}.`;
    else if(ev.francoType==="crush")headline=`[The Franco Show] WSPA Director has a crush on ${choice}.`;
    if(headline)pushHeadline(headline);
    setPrEvent(null);
  }
  // "Top 5" is picked one rank at a time (1st..5th) before it can be submitted.
  function handleFrancoTop5Pick(choice){
    setFrancoRankPicks(prev=>prev.includes(choice)||prev.length>=5?prev:[...prev,choice]);
  }
  function handleFrancoTop5Submit(){
    const ev=prEventRef.current;
    if(!ev||ev.type!=="franco"||ev.francoType!=="top5"||francoRankPicks.length<5)return;
    const ordinals=["1st","2nd","3rd","4th","5th"];
    const ordered=francoRankPicks.map((title,i)=>`${ordinals[i]}: ${title}`).join(", ");
    pushHeadline(`[The Franco Show] WSPA Director gives top 5 (${ordered}). Can you believe that?`);
    setFrancoRankPicks([]);
    setPrEvent(null);
  }

  // ── AUGUSTA SPIN: periodic multiple-choice PR events (separate from her win/loss "Face the Press") ──
  function fireAugustaMCEvent(){
    const alive=hRef.current.filter(h=>!["kia","gameLocked","shopLocked"].includes(h.status));
    if(alive.length<1)return;
    const types=["approval"];
    if(alive.length>=2)types.push("stepped_up");
    const type=types[Math.floor(Math.random()*types.length)];
    if(type==="approval"){
      setPrEvent({type:"augusta_mc",speaker:"augusta",augustaType:"approval",meta:{},
        text:"Director, your approval ratings are low. What do you have to say to worried citizens?",
        options:["Everything's fine.","Everybody panic!"]});
    } else if(type==="stepped_up"){
      const shuffled=[...alive].sort(()=>Math.random()-0.5);
      setPrEvent({type:"augusta_mc",speaker:"augusta",augustaType:"stepped_up",meta:{pool:shuffled.map(h=>h.title)},
        text:"Director, which hero has really stepped up for you?",
        options:shuffled.slice(0,Math.min(5,shuffled.length)).map(h=>h.title)});
    }
  }
  function handleAugustaMCChoice(choice){
    const ev=prEventRef.current;
    if(!ev||ev.type!=="augusta_mc")return;
    let headline=null;
    if(ev.augustaType==="approval"){
      headline=`[Augusta Spin] ${choice} Really? And I thought I was a bad public speaker!`;
    } else if(ev.augustaType==="stepped_up"){
      const pool=(ev.meta.pool||[]).filter(n=>n!==choice);
      const other=pool.length?pool[Math.floor(Math.random()*pool.length)]:choice;
      headline=`[Augusta Spin] ${choice} is the golden child of this particular director. I personally think ${other} deserves it more.`;
    }
    if(headline)pushHeadline(headline);
    setPrEvent(null);
  }

  // ── DIRECTOR REPUTATION helpers ──
  function changeFavor(dp,dh){
    const np=clampFavor(pubFavRef.current+dp),nh=clampFavor(heroFavRef.current+dh);
    pubFavRef.current=np;heroFavRef.current=nh;setPublicFavor(np);setHeroFavor(nh);
  }
  function handleRepAnswer(i){
    const ev=prEventRef.current;
    if(!ev||ev.type!=="augusta"||ev.promptKind!=="rep")return;
    if(i<0){
      changeFavor(-NO_COMMENT_PENALTY,-NO_COMMENT_PENALTY);
      pushHeadline(AUGUSTA_NO_COMMENT_HEADLINE);
      setLog("📰 Augusta Spin: No comment. Public and Hero favor both dropped.");
    } else {
      const a=ev.answers[i];
      changeFavor(a.pub,a.hero);
      const f=n=>n>0?`+${n}`:`${n}`;
      setLog(`📰 Augusta Spin: "${a.label}" — Public ${f(a.pub)}, Heroes ${f(a.hero)}.`);
    }
    setPrEvent(null);
  }
  function handleRecruit(title){
    const price=recruitPrice(title,heroFavRef.current);
    if(scoreRef.current<price)return;
    setScore(s=>s-price);
    setHeroes(prev=>prev.map(h=>h.title===title&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
    setLog(`✓ ${title} recruited for ${price} pts — available for the rest of this run.`);
  }
  function flipAd(title){
    if(adPending.includes(title))return;
    const n=Math.min(AD_WATCHES_REQUIRED,(adProg[title]||0)+1);
    const np={...adProg,[title]:n};setAdProg(np);saveAdProgress(np);
    const pd=[...adPending,title];setAdPending(pd);saveAdPending(pd);
    setShopMsg(n>=AD_WATCHES_REQUIRED?`✓ ${title} is unlocked for your next game — and now waiting in Heroes of Tomorrow for a permanent spot!`:`✓ ${title} unlocked for your next game (${n}/${AD_WATCHES_REQUIRED} ads).`);
  }
  // ── AUGUSTA SPIN: Face the Press ──
  function handleAugustaSubmit(){
    const ev=prEventRef.current;
    const text=augustaInput.trim().slice(0,100);
    if(!ev||ev.type!=="augusta"||ev.promptKind==="rep"||!text)return;
    const pool=ev.outcome==="win"?AUGUSTA_WIN_TEMPLATES:AUGUSTA_LOSS_TEMPLATES;
    const tmpl=pool[Math.floor(Math.random()*pool.length)];
    pushHeadline(`[Augusta Spin] ${tmpl(text,directorName)}`);
    setScore(s=>s+20);
    setLog(`📰 Augusta Spin: "${text}" — quoted in the press. (+20 pts)`);
    setPrEvent(null);setAugustaInput("");
  }
  // ── PR QUEUE: urgent events (Nichols 30s warning, John save, suicide mission, George Prospect) ──
  // always outrank tips/Augusta/Franco. If one of those is currently on screen, it's killed outright
  // (not requeued) and the urgent event takes the front of the urgent line instead.
  function queueUrgentPr(item){
    const cur=prEventRef.current;
    if(cur&&["tip","augusta","augusta_mc","franco"].includes(cur.type)){
      setPrEvent(null);
      if(cur.type==="augusta")setAugustaInput("");
      if(cur.type==="franco"&&cur.francoType==="top5")setFrancoRankPicks([]);
    }
    prUrgentQueueRef.current.push(item);
  }
  function pushHeadline(msg){
    lastHeadlineTick.current=tick.current;
    tickerQueue.current.push(applyEraTags(msg,tutorialActiveRef.current?"modern":ageModeRef.current));
    if(!tickerBusy.current){
      tickerBusy.current=true;
      const advance=()=>{
        const next=tickerQueue.current.shift();
        if(!next){tickerBusy.current=false;return;}
        setTickerMsg(next);
        setTimeout(advance,TICKER_DURATION);
      };
      advance();
    }
  }
  function buyShopHero(title){
    if(bank<SHOP_PRICE||ownedShop.includes(title))return;
    const nb=bank-SHOP_PRICE;saveAndUpdateBank(nb);
    const no=[...ownedShop,title];saveAndUpdateOwned(no);
    setShopMsg(`✓ ${title} purchased! They will be available in your next game.`);
  }
  function buyShopVillain(title){
    if(bank<SHOP_VILLAIN_PRICE||ownedShop.includes("v_"+title))return;
    const nb=bank-SHOP_VILLAIN_PRICE;saveAndUpdateBank(nb);
    const no=[...ownedShop,"v_"+title];saveAndUpdateOwned(no);
    setShopMsg(`✓ ${title} purchased! They may appear in your next game.`);
  }
  function buyCodexEntry(id){
    if(bank<1||codexUnlocked.includes(id))return;
    const nb=bank-1;saveAndUpdateBank(nb);
    const nc=[...codexUnlocked,id];saveAndUpdateCodex(nc);
  }

  // Returns the raw hero-def pool for the currently selected era. Golden/Silver Age Director
  // mode is a first pass: it swaps in that era's roster, but story systems built around
  // Modern-age characters (John, Aeros, Silphana, Nichols, the tutorial, several achievements)
  // are not yet guaranteed safe here — they still reference Modern-only titles directly.
  function eraHeroPool(era=ageMode){
    if(era==="golden")return[...GOLDEN_AGE_DEFS,IRON_LEGEND_DEF,...ALL_HERO_DEFS.filter(h=>GOLDEN_AGE_CROSSOVER.includes(h.title))];
    if(era==="silver")return[...SILVER_AGE_DEFS,IRON_LEGEND_DEF,...ALL_HERO_DEFS.filter(h=>SILVER_AGE_CROSSOVER.includes(h.title))];
    return ALL_HERO_DEFS;
  }
  function eraVillainPool(era=ageMode){
    if(era==="golden")return[...GOLDEN_AGE_VILLAIN_DEFS,...VILLAIN_DEFS.filter(v=>SHARED_AGE_VILLAINS.includes(v.title))];
    if(era==="silver")return[...SILVER_AGE_VILLAIN_DEFS,...VILLAIN_DEFS.filter(v=>SHARED_AGE_VILLAINS.includes(v.title))];
    return VILLAIN_DEFS;
  }
  function eraThreatPool(era=ageMode){
    const reusable=ALL_THREATS.filter(t=>t.isKaiju||t.type==="disaster"); // kaiju & natural-disaster threats reused across every era
    if(era==="golden")return[...GOLDEN_AGE_THREATS,...reusable];
    if(era==="silver")return[...SILVER_AGE_THREATS,...reusable];
    return ALL_THREATS;
  }
  // forceEra lets callers (like the tutorial, which is written around Modern-age
  // characters) opt out of whatever era is set on the home screen dial.
  function buildInitHeroes(forceEra,applyAdUnlocks){
    const era=forceEra||ageMode;
    const base=eraHeroPool(era).map(h=>{
      const isShopLocked=h.shopLocked&&!ownedShop.includes(h.title);
      const isHotLocked=h.hotLocked&&!hotUnlocked.includes(h.title);
      // Gameplay-unlockable heroes can also be opened by a permanent unlock (3 ad watches → Heroes of Tomorrow) or a one-run ad unlock.
      const adOpen=!!applyAdUnlocks&&era==="modern"&&h.gameLocked&&!h.hotLocked&&(hotUnlocked.includes(h.title)||adPending.includes(h.title));
      const isGameLocked=(h.gameLocked&&!adOpen)||isHotLocked;
      const status=isShopLocked?"shopLocked":isGameLocked?"gameLocked":"ready";
      const{maxHP}=effStats({...h,status:"ready"},{},{});
      return{...h,startCareer:h.career,currentHP:maxHP,status,regenTimer:0,xp:0,levelUpFlash:false,speechBubble:null,romancePartner:null,...(adOpen?{gameLocked:false}:{})};
    });
    // Silphana's redemption is a one-time story arc, not a per-run John dice roll — once
    // completed via Heroes of Tomorrow she's a permanent hero on every future roster.
    // Modern-age story arc only — doesn't apply to Golden/Silver Age Director mode.
    if(era==="modern"&&hotUnlocked.includes("Silphana")){
      const sBase=VILLAIN_DEFS.find(v=>v.title==="Silphana");
      if(sBase){
        const{maxHP}=effStats({...sBase,status:"ready"},{},{});
        base.push({...sBase,startCareer:sBase.career,currentHP:maxHP,status:"ready",regenTimer:0,xp:0,levelUpFlash:false,speechBubble:null,
          romancePartner:null,redeemed:true,gameLocked:false,
          romanceStatus:"Dating Deputy Director George Nichols",romanceLocked:true});
      }
    }
    return base;
  }

  function startGame(tier=0){
    const n=nameInput.trim()||directorName;
    if(!n)return;
    setDirectorName(n);
    runIdRef.current++;lastRecordedRef.current=null;
    const ih=buildInitHeroes(undefined,true);
    setHeroes(ih);
    veteranPrSeenRef.current=new Set();
    // One-run ad unlocks are consumed once a Modern run actually starts.
    if(ageMode==="modern"&&adPending.length){setAdPending([]);saveAdPending([]);}
    const ownedVillainTitles=SHOP_VILLAIN_TITLES.filter(t=>ownedShop.includes("v_"+t));
    const silphanaDone=ageMode==="modern"&&hotUnlocked.includes("Silphana");
    const baseVillains=eraVillainPool().filter(v=>(!v.shopVillain||ownedVillainTitles.includes(v.title))&&!(v.title==="Silphana"&&silphanaDone)&&!redeemedProspectReady.includes(v.title)&&!hotUnlocked.includes(v.title));
    setVillains(baseVillains.map(v=>({...v,defeated:false,redeemed:false})));
    const shuffled=shuffle(eraThreatPool());
    setThreats(shuffled.slice(0,4).map(t=>({...t,timer:t.maxTimer})));
    setThreatQueue(shuffled.slice(4));
    setDepMap({});setRom({});setDis({13:[50]});setModal(null);setDepModal(null);setPicked([]);
    setScore(0);setSelThreat(null);setGameOver(null);setGameOverReason("");
    johnOffRef.current=0;
    rogueCouncilDeaths.current=0;
    suicideMissionCount.current=0;
    setSuicideDisplayCount(0);
    cassonikWarnedRef.current=false;
    affectedHeroTitles.current=[];
    setRogueCouncilTriggered(false);
    setHospitalIds([]);
    setHeroPanelOpen(true);
    setThreatPanelOpen(true);
    setMapZoom(1);setMapPan({x:0,y:0});
    setPrEvent(null);setAugustaInput("");setBondPick([]);setFrancoRankPicks([]);setDockTab("pr");
    setPublicFavor(FAVOR_START);setHeroFavor(FAVOR_START);pubFavRef.current=FAVOR_START;heroFavRef.current=FAVOR_START;lastPubTierRef.current="Average";setPrTab("inbox");
    prQueueRef.current=[];prUrgentQueueRef.current=[];lastPressTickRef.current=0;lastAugustaTickRef.current=0;warned30Ref.current=new Set();
    setWinTier(tier);setLog(`Welcome, Director ${n}. WSPA Command online.`);setLogTime("00:00");
    tick.current=0;
    setScreen("game");
  }

  function exitToMenu(keepScore=false){
    // Players keep whatever points they've earned this run, win or lose.
    if(keepScore&&score>0){const nb=bank+score;saveAndUpdateBank(nb);}
    // An early exit is still a run — record it so players have a personal best to chase, even mid-game.
    if(score>0)recordRun(score);
    runIdRef.current++;
    setScreen("menu");setGameOver(null);
  }

  function continueToNextTier(){
    const next=Math.min(2,winTierRef.current+1);
    setWinTier(next);setGameOver(null);
    setLog(`Continuing to ${TIER_TARGETS[next]} points! The world still needs you, Director.`);
  }

  // ─── TUTORIAL FLOW ─────────────────────────────────────────────────────
  function startTutorial(){
    const n=nameInput.trim()||directorName||"Director";
    setDirectorName(n);
    runIdRef.current++;
    const ih=buildInitHeroes("modern"); // tutorial is always Modern age, regardless of the Director Era dial
    setHeroes(ih);
    setVillains(VILLAIN_DEFS.filter(v=>!(v.title==="Silphana"&&hotUnlocked.includes("Silphana"))).map(v=>({...v,defeated:false,redeemed:false})));
    setThreats([]);setThreatQueue([]);
    setDepMap({});setRom({});setDis({});setModal(null);setDepModal(null);setPicked([]);
    setScore(0);setSelThreat(null);setGameOver(null);setGameOverReason("");
    johnOffRef.current=0;
    rogueCouncilDeaths.current=0;suicideMissionCount.current=0;setSuicideDisplayCount(0);
    cassonikWarnedRef.current=false;affectedHeroTitles.current=[];setRogueCouncilTriggered(false);
    setHospitalIds([]);
    setHeroPanelOpen(true);setThreatPanelOpen(true);
    setMapZoom(1);setMapPan({x:0,y:0});
    setPrEvent(null);setAugustaInput("");setBondPick([]);setFrancoRankPicks([]);
    setPublicFavor(FAVOR_START);setHeroFavor(FAVOR_START);pubFavRef.current=FAVOR_START;heroFavRef.current=FAVOR_START;lastPubTierRef.current="Average";setPrTab("inbox");
    prQueueRef.current=[];prUrgentQueueRef.current=[];lastPressTickRef.current=0;lastAugustaTickRef.current=0;warned30Ref.current=new Set();
    setDockTab("pr");
    tick.current=0;setLogTime("00:00");
    setLog(`Welcome, Director ${n}. Deputy Director Nichols is walking you through the basics.`);
    t1SpawnedRef.current=false;t2SpawnedRef.current=false;t3SpawnedRef.current=false;
    setTutorialActive(true);
    setTutorialStep("intro");
    setScreen("game");
  }
  function exitTutorial(){
    setTutorialActive(false);setTutorialStep(null);
    setScreen("menu");
  }
  function tutorialContinue(){
    if(tutorialStep==="intro"){setTutorialStep("heroes");return;}
    if(tutorialStep==="heroes"){setTutorialStep("threats");return;}
    if(tutorialStep==="threats"){
      if(!t1SpawnedRef.current){
        t1SpawnedRef.current=true;
        setThreats(prev=>[...prev,{...TUTORIAL_THREAT_1,timer:TUTORIAL_THREAT_1.maxTimer}]);
      }
      return;
    }
    if(tutorialStep==="mission1_success"){setTutorialStep("hospital");return;}
    if(tutorialStep==="bonding_mention"){
      setThreats(prev=>[...prev,{...TUTORIAL_THREAT_2,timer:TUTORIAL_THREAT_2.maxTimer}]);
      setTutorialStep("threat2");
      return;
    }
    if(tutorialStep==="final1"){setTutorialStep("final2");return;}
    if(tutorialStep==="final2"){setTutorialStep("final3");return;}
    if(tutorialStep==="final3"){setTutorialStep("final4");return;}
    if(tutorialStep==="final4"){
      // Cassonik's wrap-up line is interrupted by a major threat before the tutorial can actually end.
      if(!t3SpawnedRef.current){
        t3SpawnedRef.current=true;
        setThreats(prev=>[...prev,{...TUTORIAL_THREAT_YELLOWSTONE,timer:TUTORIAL_THREAT_YELLOWSTONE.maxTimer}]);
      }
      setTutorialStep("yellowstone1");
      return;
    }
    if(tutorialStep==="yellowstone2"){setTutorialStep("yellowstone3");return;}
    if(tutorialStep==="yellowstone3"){unlockAchievement("watch_mine");exitTutorial();return;}
  }
  function tutorialHighlightFor(step){
    if(step==="heroes")return["heroes","pr"];
    if(step==="threats"){
      // Before the first threat spawns we're only pointing at the Threats card + PR.
      // Once "As I told you..." fires (threat spawned), the map lights up too.
      if(!t1SpawnedRef.current)return["threats","pr"];
      return["threats","map","pr"];
    }
    if(step==="hospital")return["hospital","pr"];
    if(step==="bonding_mention")return["bonding","pr"];
    if(step==="yellowstone1"||step==="yellowstone2"||step==="yellowstone3")return["threats","map","pr"];
    return"none";
  }
  function tSec(name){
    if(!tutorialActive||!tutorialStep)return"";
    const hl=tutorialHighlightFor(tutorialStep);
    if(hl==="none")return"";
    if(name==="pr"&&tutorialStep==="heroes")return""; // only the roster is highlighted; dock stays clickable for Continue
    return hl.includes(name)?" tutorial-spotlight":" tutorial-dim";
  }
  function getTutorialDialogue(){
    switch(tutorialStep){
      case"intro":return{speaker:"nichols",text:"Hi, you must be the new director. I'm your deputy director George Nichols. Let me show you around...",showBtn:true};
      case"heroes":return{speaker:"nichols",text:"These are your heroes. You can click on each to learn more, but for now, all you need to know is that these are the superheroes on our roster to help save the world from threats.",showBtn:true};
      case"threats":
        if(!t1SpawnedRef.current)return{speaker:"nichols",text:"These are your threats. It's been pretty quiet as far as the job goes.",showBtn:true};
        return{speaker:"nichols",text:"As I told you, it's never quiet for long. Go ahead and click on the threat, Deploy Heroes, and then click on a hero to deploy. This band of villains is pretty harmless, so you can send just about anyone... Then click deploy....",showBtn:false};
      case"mission1_success":return{speaker:"nichols",text:"Great, see? No problem. You're already getting the hang of this.",showBtn:true};
      case"hospital":return{speaker:"nichols",text:"This is the hospital unit, specifically designed to get heroes back into the field faster. Go ahead and add the heroes you deployed.",showBtn:false};
      case"bonding_mention":return{speaker:"nichols",text:"One more thing — see that Team Bonding section next to the map? Send two heroes there to smooth over bad blood, or help them grow closer. It takes a minute, but it's worth it.",showBtn:true};
      case"threat2":return{speaker:"nichols",text:"This one's not a threat, even if public speaking can feel like it. Go ahead and pick a hero to speak at the assembly. You'll of course be expected to speak as well...",showBtn:false};
      case"final1":return{speaker:"nichols",text:"You're ready director! Let's go save the world!",showBtn:true};
      case"final2":return{speaker:"cassonik",text:"Aren't you forgetting something Deputy Director?",showBtn:true};
      case"final3":return{speaker:"nichols",text:"Well I didn't want to overwhelm... But yes. Each hero has different abilities, relationships, weaknesses, and more. In order to really succeed as a director, you'll want to learn the ins and outs of your roster. You can do this by clicking on the hero in the roster section. You can also use the codex to learn even more, once you unlock enough credit with the institution...",showBtn:true};
      case"final4":return{speaker:"cassonik",text:"Former Director Ali chose you. We know you'll do a good job. Good luck Director.",showBtn:true};
      case"yellowstone1":return{speaker:"nichols",text:"This is a big one. Red and Purple threats are considered high priority. If that clock reaches 0, it's game over. Quick, send in a hero to stop it!",showBtn:false};
      case"yellowstone2":return{speaker:"nichols",text:"Every mission has a threat level ranging from low (Yellow), medium (Orange) to High (Red) and extreme (Purple). Prioritize taking out the red and purple missions first. If they reach 0, we lose. But don't ignore the yellow and orange for too long, or they'll get bigger.",showBtn:true};
      case"yellowstone3":return{speaker:"cassonik",text:"That Heroes of Tomorrow assembly went great! Make sure to check out our top prospects back at HQ!",showBtn:true,finalBtn:true};
      default:return null;
    }
  }

  function handleWin(){
    unlockAchievement(TIER_ACHIEVEMENTS[winTierRef.current]);
    recordRun(scoreRef.current);
    // ── Endings: victory conditions (more than one can unlock on the same win) ──
    if(hotUnlockedRef.current.includes("Silphana"))unlockEnding("good_ending");
    const isAlive=h=>h&&!["kia","rogue","gameLocked","shopLocked"].includes(h.status);
    const heroesNow=hRef.current;
    const shamrock=heroesNow.find(h=>h.title==="Captain Shamrock");
    const sakura=heroesNow.find(h=>h.title==="The Dragon of the Daimyo"); // Sakura Kitsune
    const skullCrusher=heroesNow.find(h=>h.title==="Skull Crusher");
    if(isAlive(shamrock)&&isAlive(sakura)&&isAlive(skullCrusher))unlockEnding("next_generation");
    if(winTierRef.current>=2)unlockEnding("modern_age"); // reached the 1000-pt Legendary tier
    setGameOver("win");setScreen("gameover");
  }

  useEffect(()=>{
    if(screen!=="game"||gameOver||tutorialActive)return;
    const iv=setInterval(()=>{
      tick.current++;const t=tick.current;
      setLogTime(`${String(Math.floor(t/60)).padStart(2,"0")}:${String(t%60).padStart(2,"0")}`);

      setHeroes(prev=>prev.map(h=>{
        if(["deployed","gameLocked","shopLocked","kia","rogue","offworld","bonding"].includes(h.status))return h;
        const{maxHP,regenSec:rs}=effStats(h,romRef.current,disRef.current);
        // Hospital heroes: 7x regen, locked as exhausted until full or removed
        const inHospital=hospitalRef.current.includes(h.id);
        if(inHospital){
          if(h.currentHP>=maxHP){
            // Auto-discharge when at full health
            setHospitalIds(prev=>prev.filter(id=>id!==h.id));
            return{...h,currentHP:maxHP,status:"ready"};
          }
          const effRs=Math.max(1,Math.floor(rs/7));
          const nt=(h.regenTimer||0)+1;
          if(nt>=effRs){
            const nHP=Math.min(maxHP,h.currentHP+1);
            if(nHP>=maxHP){
              setHospitalIds(prev=>prev.filter(id=>id!==h.id));
              return{...h,currentHP:nHP,regenTimer:0,status:"ready",speechBubble:READY_QUIPS[Math.floor(Math.random()*READY_QUIPS.length)]};
            }
            return{...h,currentHP:nHP,regenTimer:0,status:"exhausted"};
          }
          return{...h,regenTimer:nt,status:"exhausted"};
        }
        if(h.currentHP>=maxHP)return h.status==="ready"?h:{...h,status:"ready"};
        const nt=(h.regenTimer||0)+1;
        if(nt>=rs){
          const nHP=Math.min(maxHP,h.currentHP+1);
          const st=nHP>=maxHP?"ready":nHP<(h.functionalAt||0)?"exhausted":"resting";
          const bubble=nHP>=maxHP?READY_QUIPS[Math.floor(Math.random()*READY_QUIPS.length)]:null;
          return{...h,currentHP:nHP,regenTimer:0,status:st,speechBubble:bubble};
        }
        return{...h,regenTimer:nt};
      }));

      setHeroes(prev=>{
        // Check Morgana veteran pulse and Flip unlock BEFORE mapping so no nested setState
        const morganaVet=prev.find(h=>h.title==="Morgana"&&h.career==="veteran"&&h.status!=="deployed");
        const morganaPulse=morganaVet&&t>0&&t%300===0;
        const flipVet=prev.find(h=>h.title==="The Flip"&&h.career==="veteran");
        const aj=prev.find(h=>h.title==="Adrenaline Junkie");
        const flipUnlock=flipVet&&aj&&aj.status==="gameLocked";
        // Argos veteran special: fully recovers every 3 minutes (180s)
        const argosVet=prev.find(h=>h.title==="Argos"&&h.career==="veteran"&&!["kia","gameLocked","shopLocked","deployed"].includes(h.status));
        const argosPulse=argosVet&&t>0&&t%180===0;
        if(morganaPulse){setLog("✨ Morgana veteran pulse — all heroes restored!");unlockAchievement("understand_it_now");}
        if(flipUnlock)setLog("⭐ The Flip is VETERAN — Adrenaline Junkie unlocked!");
        if(argosPulse)setLog("💰 Argos: Money Talks — fully recovered!");
        return prev.map(h=>{
          let u={...h};
          if(h.healCooldown>0)u.healCooldown=h.healCooldown-1;
          if(h.levelUpFlash)u.levelUpFlash=false;
          if(h.speechBubble&&Math.random()<0.025)u.speechBubble=null;
          if(h.status==="deployed"&&!h.speechBubble&&Math.random()<0.005)u.speechBubble=getRandQuip(h,romRef.current,disRef.current,true);
          if(morganaPulse&&!["kia","gameLocked","shopLocked","bonding"].includes(h.status)){
            const{maxHP}=effStats(h,romRef.current,disRef.current);
            return{...u,currentHP:maxHP,status:"ready",regenTimer:0};
          }
          if(argosPulse&&h.title==="Argos"){
            const{maxHP}=effStats(h,romRef.current,disRef.current);
            return{...u,currentHP:maxHP,status:"ready",regenTimer:0,speechBubble:"Money Talks."};
          }
          if(flipUnlock&&h.title==="Adrenaline Junkie")return{...u,status:"ready",gameLocked:false};
          return u;
        });
      });

      // ── JOHN OFFWORLD CYCLE (180s active, 240s away, returns at 90% HP) ──
      const johnCycleHero=hRef.current.find(h=>h.isJohn&&!h.ckGrief&&!["gameLocked","shopLocked","kia","rogue","bonding"].includes(h.status));
      let newTimer=-1;
      if(johnCycleHero){
        const elapsed=johnOffRef.current;
        if(johnCycleHero.status==="offworld"){
          newTimer=Math.max(180,elapsed)+1;
          johnOffRef.current=newTimer;
        }else if(elapsed<180){
          newTimer=elapsed+1;
          johnOffRef.current=newTimer;
        }
      }
      setHeroes(prev=>{
        if(newTimer<0)return prev;
        const john=prev.find(h=>h.isJohn&&h.status!=="gameLocked"&&h.status!=="kia");
        if(!john)return prev;
        if(newTimer===180){
          // John should go offworld — if deployed, queue it for after the mission
          if(john.status==="deployed"){
            setLog("🚀 John's offworld cycle triggered — will depart immediately after current mission.");
            return prev.map(h=>h.isJohn?{...h,pendingOffworld:true}:h);
          }
          const quote=JOHN_DEPARTURE_QUOTES[Math.floor(Math.random()*JOHN_DEPARTURE_QUOTES.length)];
          const ckQuote=Math.random()<0.5?CK_JOHN_DEPARTURE_RESPONSES[Math.floor(Math.random()*CK_JOHN_DEPARTURE_RESPONSES.length)]:null;
          const headline=pickHeadline("johnLeavesToOtherPlanets",[{title:"John"}],null,null);
          if(headline)pushHeadline(headline);
          queueUrgentPr({kind:"speech",speaker:"john",text:quote});
          setLog(`🚀 John: "${quote}"${ckQuote?` · The Crimson Knight: "${ckQuote}"`:""  }`);
          return prev.map(h=>h.isJohn?{...h,status:"offworld",speechBubble:quote,pendingOffworld:false}:
            (h.title==="The Crimson Knight"&&ckQuote)?{...h,speechBubble:ckQuote}:h);
        }
        if(newTimer===420){
          // John returns at 90% HP — unless he is grieving CK's death
          if(john.ckGrief){
            // He never comes back
            johnOffRef.current=420; // hold timer here permanently
            return prev;
          }
          johnOffRef.current=0;
          const{maxHP}=effStats(john,romRef.current,disRef.current);
          const returnHP=Math.round(maxHP*0.9);
          // Check if an active rogue situation is waiting for John
          const rogueActive=prev.some(h=>h.status==="rogue"&&(h.title==="The Crimson Knight"||h.pendingJohnRogue));
          const councilActive=tRef.current.some(t=>t.isRogueCouncil);
          if(rogueActive||councilActive){
            queueUrgentPr({kind:"speech",speaker:"john",text:"I want this to end peacefully. No one gets hurt."});
            setLog(`🔴 John has returned — and joins the rogue heroes. "I want this to end peacefully. No one gets hurt."`);
            // Update existing rogue council threat to mark John present
            setThreats(p=>p.map(t=>t.isRogueCouncil||t.isCKJohnTeamUp?{...t,johnPresent:true,desc:t.desc+" John has returned and joined them. This is now a 99% loss for the Director."}:t));
            return prev.map(h=>h.isJohn?{...h,status:"rogue",currentHP:returnHP,speechBubble:"I want this to end peacefully. No one gets hurt.",pendingOffworld:false}:
              // Ironside not rogue: give him his quote
              (h.title==="Ironside"&&h.status!=="rogue")?{...h,speechBubble:"We're better off without them."}:h);
          }
          queueUrgentPr({kind:"speech",speaker:"john",text:"I'm back!"});
          setLog(`🌟 John has returned! (90% HP)`);
          return prev.map(h=>h.isJohn?{...h,status:returnHP<(h.functionalAt||0)?"exhausted":"ready",currentHP:returnHP,speechBubble:"I'm back!"}:h);
        }
        return prev;
      });

      // Compute threat updates outside the setState updater to avoid side effects in pure fn
      {
        const curThreats=tRef.current;
        let gameEnd=null;
        const escalationLogs=[];
        const warnings=[];
        const johnSaves=[];
        const johnHeroNow=hRef.current.find(h=>h.isJohn);
        const johnCanSave=johnHeroNow&&johnHeroNow.gameLocked; // only before Crimson Knight reaches Veteran
        const updatedThreats=curThreats.map(th=>{
          if(th.timer>0){
            const newTimer=th.timer-1;
            if((th.priority==="red"||th.priority==="purple")&&newTimer===30&&!warned30Ref.current.has(th.id)){
              warned30Ref.current.add(th.id);
              warnings.push(th);
            }
            return{...th,timer:newTimer};
          }
          if(th.priority==="red"||th.priority==="purple"){
            if(johnCanSave&&Math.random()<0.1){
              johnSaves.push(th);
              return null; // John quietly resolved this one — remove the threat
            }
            gameEnd=th;return th;
          }
          const np=escalate(th.priority);
          escalationLogs.push("⚠ "+th.name+" escalated to "+P_LABELS[np]+"!");
          return{...th,priority:np,timer:th.maxTimer,maxTimer:Math.max(60,th.maxTimer-30)};
        }).filter(Boolean);
        setThreats(updatedThreats);
        escalationLogs.forEach(msg=>setLog(msg));
        warnings.forEach(th=>{
          setLog(`⚠ Nichols: "Director. We need to deal with that now!" (${th.name})`);
          queueUrgentPr({kind:"nichols30",text:"Director. We need to deal with that now!"});
        });
        if(johnSaves.length){
          johnSaves.forEach(th=>{
            const speaker=Math.random()<0.5?"nichols":"cassonik";
            const line=Math.random()<0.5?"He saved us. But we can't rely on him.":"We're lucky he bailed us out.";
            setLog(`🌟 John secretly stepped in and stopped ${th.name} before it reached zero.`);
            queueUrgentPr({kind:"johnsave",speaker,text:line});
          });
          setHeroes(p=>p.map(h=>h.isJohn?{...h,speechBubble:"Seemed like you could use a little help!"}:h));
        }
        if(gameEnd){
          recordRun(scoreRef.current);runIdRef.current++;
          if(gameEnd.isRogueCouncil)unlockEnding("civil_war");
          else if(gameEnd.villainId!=null)unlockEnding("acts_of_evil");
          else unlockEnding("times_up");
          setGameOver("lose");setGameOverReason(gameEnd.name+" reached Priority ONE with no response.");setScreen("gameover");
        }
      }

      // ── TEAM BONDING: resolve pairs whose timer has elapsed ──
      {
        const curHeroes=hRef.current;
        const seen=new Set();
        const pairs=[];
        curHeroes.forEach(h=>{
          if(h.status==="bonding"&&h.bondPartner!=null&&!seen.has(h.id)){
            const partner=curHeroes.find(x=>x.id===h.bondPartner);
            if(partner&&t-(h.bondStartTick||0)>=BOND_DURATION){
              seen.add(h.id);seen.add(partner.id);
              pairs.push([h,partner]);
            }
          }
        });
        if(pairs.length){
          const newRom={...romRef.current};
          const updates={};
          pairs.forEach(([a,b])=>{
            const aDisB=(disRef.current[a.id]||[]).includes(b.id);
            const bDisA=(disRef.current[b.id]||[]).includes(a.id);
            const alreadyAffiliated=(a.affiliates||[]).includes(b.title)||(b.affiliates||[]).includes(a.title);
            const romKey=[a.id,b.id].sort().join(",");
            const alreadyRomantic=!!newRom[romKey];
            const roll=Math.random()<0.5;
            let msg=`${a.title} and ${b.title} finished bonding — no change this time.`;
            if(aDisB||bDisA){
              if(roll){
                setDis(prevDis=>{
                  const nd={...prevDis};
                  if(nd[a.id])nd[a.id]=nd[a.id].filter(x=>x!==b.id);
                  if(nd[b.id])nd[b.id]=nd[b.id].filter(x=>x!==a.id);
                  return nd;
                });
                msg=`🤝 ${a.title} and ${b.title} have put their differences aside.`;
              } else msg=`${a.title} and ${b.title} still don't see eye to eye.`;
            } else if(!alreadyAffiliated){
              if(roll){
                updates[a.id]={affiliates:[...(a.affiliates||[]),b.title]};
                updates[b.id]={affiliates:[...(b.affiliates||[]),a.title]};
                msg=`🤝 ${a.title} and ${b.title} have become affiliated.`;
              }
            } else if(!a.romancePartner&&!b.romancePartner&&!a.romanceLocked&&!b.romanceLocked&&!alreadyRomantic){
              if(roll){
                newRom[romKey]=true;
                updates[a.id]={...(updates[a.id]||{}),romancePartner:b.id};
                updates[b.id]={...(updates[b.id]||{}),romancePartner:a.id};
                msg=`💕 ${a.title} and ${b.title} have developed romantic feelings during team bonding!`;
              }
            }
            setLog(`◈ Team Bonding: ${msg}`);
          });
          setRom(newRom);
          setHeroes(prev=>prev.map(h=>{
            const pair=pairs.find(([a,b])=>a.id===h.id||b.id===h.id);
            if(!pair)return h;
            return{...h,status:"ready",bondPartner:null,bondStartTick:null,...(updates[h.id]||{})};
          }));
        }
      }

      // ── PUBLIC RELATIONS PANEL: cadence for Cassonik tips / Franco / Augusta / urgent interrupts ──
      if(!prEventRef.current){
        if(prUrgentQueueRef.current.length>0){
          // Urgent lane always drains first: Nichols 30s warning, John save, suicide mission, George Prospect.
          // These already preempted (killed) any interruptible event the instant they were queued —
          // here we're just putting the next urgent item on screen once the slot is free.
          const item=prUrgentQueueRef.current.shift();
          if(item.kind==="nichols30"){
            setPrEvent({type:"nichols30",speaker:"nichols",text:item.text,firedAt:t});
          } else if(item.kind==="johnsave"){
            setPrEvent({type:"johnsave",speaker:item.speaker,text:item.text,firedAt:t});
          } else if(item.kind==="suicide"){
            setPrEvent({type:"suicide",speaker:"cassonik",text:item.text,firedAt:t});
          } else if(item.kind==="veteran_pr"){
            setPrEvent({type:"veteran_pr",speaker:item.speaker,text:item.text,character:item.character,portrait:item.portrait,firedAt:t});
          } else if(item.kind==="speech"){
            setPrEvent({type:"speech",speaker:item.speaker,text:item.text,firedAt:t});
          } else if(item.kind==="george_prospect"){
            setPrEvent({type:"george_prospect",speaker:"nichols",
              text:"When you have time, check out our new prospect back at HQ!",firedAt:t});
          }
        } else if(prQueueRef.current.length>0&&(t-lastAugustaTickRef.current>=180||prQueueRef.current[0].criticalLoss)){
          // Normal lane: Augusta only fires once her own 3-minute cooldown has elapsed.
          // If she's still cooling down, we fall through to Franco's cadence / tips below instead
          // of blocking on her — she just keeps waiting at the front of this queue.
          const item=prQueueRef.current.shift();
          lastAugustaTickRef.current=t;
          const pr=pickAugustaPrompt(item.failed?"loss":"win",{priority:item.priority},hRef.current,item.deployedIds,ageModeRef.current);
          if(pr.kind==="rep"){
            setPrEvent({type:"augusta",promptKind:"rep",speaker:"augusta",outcome:item.outcome,threatName:item.threatName,
              text:pr.text,answers:pr.answers,deadlineTick:t+AUGUSTA_REP_SECONDS});
          } else {
            setPrEvent({type:"augusta",promptKind:"press",speaker:"augusta",outcome:item.outcome,threatName:item.threatName,
              text:`Director ${directorName}, what do you have to say about your ${item.outcome==="win"?"win":"loss"} against ${item.threatName}?`,
              deadlineTick:t+AUGUSTA_PRESS_SECONDS});
          }
        } else if(prQueueRef.current.length===0&&t-lastAugustaTickRef.current>=180&&Math.random()<0.06){
          // No win/loss queued up — Augusta still has her own multiple-choice Q&A on the same 3-minute cooldown.
          lastAugustaTickRef.current=t;
          fireAugustaMCEvent();
        } else if(t-lastPressTickRef.current>=180&&Math.random()<0.06){
          // Franco has his own independent 3-minute cooldown — no longer shares a timer with Augusta.
          lastPressTickRef.current=t;
          fireFrancoEvent();
        } else if(t%50===0&&Math.random()<0.6){
          setPrEvent({type:"tip",speaker:"cassonik",text:CASSONIK_TIPS[Math.floor(Math.random()*CASSONIK_TIPS.length)],firedAt:t});
        }
      } else if(prEventRef.current.type==="augusta"&&t>=prEventRef.current.deadlineTick){
        pushHeadline(AUGUSTA_NO_COMMENT_HEADLINE);
        if(prEventRef.current.promptKind==="rep")changeFavor(-NO_COMMENT_PENALTY,-NO_COMMENT_PENALTY);
        setPrEvent(null);setAugustaInput("");
      } else if(["tip","nichols30","johnsave","suicide","speech","veteran_pr"].includes(prEventRef.current.type)&&t-(prEventRef.current.firedAt||t)>=8){
        setPrEvent(null);
      } else if(prEventRef.current.type==="george_prospect"&&t-(prEventRef.current.firedAt||t)>=20){
        setPrEvent(null);
      }

      if(t>0&&t%180===0&&scoreRef.current>=VILLAIN_TEAM_SCORE){
        const av=vRef.current.filter(v=>!v.defeated&&!v.redeemed);
        if(av.length>=2&&Math.random()<0.25){
          const v1=av[Math.floor(Math.random()*av.length)];
          const v2pool=av.filter(v=>v.id!==v1.id);
          if(v2pool.length>0){
            const v2=v2pool[Math.floor(Math.random()*v2pool.length)];
            const tt={id:Date.now(),name:`VILLAIN TEAM-UP: ${v1.title} & ${v2.title}`,loc:v1.loc,lat:((v1.lat||0)+(v2.lat||0))/2,lng:((v1.lng||0)+(v2.lng||0))/2,priority:"purple",type:"military",desc:`${v1.title} and ${v2.title} have allied. Combined threat is severe.`,timer:200,maxTimer:200,reward:v1.reward+v2.reward,villainId:v1.id,villainId2:v2.id,recurring:true,isTeamUp:true,teamUpPower:(v1.basePower||5)+(v2.basePower||5)};
            setThreats(p=>{if(p.length>=7)return p;return[...p,tt];});
            setLog(`🔴 VILLAIN TEAM-UP: ${v1.title} & ${v2.title} have allied!`);
          }
        }
      }

      if(t>0&&t%55===0){
        // Read current state via refs — no nested setState
        const spawnCap=scoreRef.current>=600?Math.round(6*1.21):scoreRef.current>=300?Math.round(6*1.10):6;
        const curThreats=tRef.current;
        if(curThreats.length<spawnCap){
          const av=vRef.current.filter(v=>!v.defeated&&!v.redeemed&&!curThreats.some(p=>p.villainId===v.id));
          if(av.length>0&&Math.random()<0.28){
            const v=av[Math.floor(Math.random()*av.length)];
            const startPriority=villainStartPriority(v.basePower||1);
            const nt={id:Date.now(),name:v.title,loc:v.loc,lat:v.lat,lng:v.lng,priority:startPriority,type:v.threatType||"military",desc:v.personality.slice(0,80)+"…",timer:220,maxTimer:220,reward:v.reward,recurring:true,villainId:v.id};
            setLog("⚠ VILLAIN: "+v.title+" — "+v.loc);
            setThreats(prev=>[...prev,nt]);
          } else {
            // Pick from threat queue without nesting
            let queue=[...tqRef.current];
            if(queue.length===0){queue=shuffle(ALL_THREATS);}
            const pick=queue[0];
            const rest=queue.slice(1);
            setThreatQueue(rest);
            setThreats(prev=>prev.length>=spawnCap?prev:[...prev,{...pick,timer:pick.maxTimer,id:Date.now()}]);
            setLog("⚠ NEW THREAT: "+pick.name+" — "+pick.loc);
          }
        }
      }

      const target=TIER_TARGETS[winTierRef.current];
      if(scoreRef.current>=target)handleWin();

      // ── IDLE HEADLINE: fire generic headline if none pushed for 10+ seconds ──
      if(t-lastHeadlineTick.current>=10){
        const all=hRef.current.filter(h=>!["gameLocked","shopLocked","kia"].includes(h.status));
        const av=vRef.current.filter(v=>!v.defeated&&!v.redeemed);
        const randH=all[Math.floor(Math.random()*all.length)];
        const randV=av[Math.floor(Math.random()*av.length)];
        let idle=GENERIC_IDLE_HEADLINES[Math.floor(Math.random()*GENERIC_IDLE_HEADLINES.length)];
        if(randH)idle=idle.replace(/\bX\b/g,randH.title);
        if(randV)idle=idle.replace(/\bY\b/g,randV.title);
        const src=NEWS_SOURCES[Math.floor(Math.random()*NEWS_SOURCES.length)];
        const favH=(Math.random()<0.5&&!tutorialActiveRef.current)?pickFavorHeadline(pubFavRef.current,hRef.current.filter(h=>!["gameLocked","shopLocked","kia"].includes(h.status)).map(h=>h.title)):null;
        pushHeadline(favH||`[${src}] ${idle}`);
      }
      // Public favor sliding into Subpar/Abysmal triggers a headline right away.
      {
        const lbl=publicFavorTier(pubFavRef.current).label;
        if(lbl!==lastPubTierRef.current){
          lastPubTierRef.current=lbl;
          if(!tutorialActiveRef.current&&(lbl==="Subpar"||lbl==="Abysmal")){
            const fh=pickFavorHeadline(pubFavRef.current,hRef.current.filter(h=>!["gameLocked","shopLocked","kia"].includes(h.status)).map(h=>h.title));
            if(fh)pushHeadline(fh);
          }
        }
      }
    },1000);
    return()=>clearInterval(iv);
  },[screen,gameOver]);

  function openDep(t){setDepModal(t);setPicked([]);}
  function toggleH(id){const h=hRef.current.find(x=>x.id===id);if(!h||!canDeploy(h))return;setPicked(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);}

  async function confirmDep(){
    if(!depModal||!picked.length)return;
    const threat=depModal;
    const assigned=hRef.current.filter(h=>picked.includes(h.id));
    setDepModal(null);
    if(threat.leviathanEffect&&assigned.length>=8)unlockAchievement("my_bad");
    const iceP=assigned.some(h=>h.title==="IceBerg");
    const conductorP=assigned.some(h=>h.title==="The Conductor");
    const gummyP=assigned.some(h=>h.title==="The Gummy Bear");
    setHeroes(prev=>prev.map(h=>{
      if(!picked.includes(h.id))return h;
      const iceBonus=iceP&&h.title!=="IceBerg";
      const conductorBonus=conductorP&&h.cls==="tank"&&h.title!=="The Conductor";
      const decorated={...h,_icebergBonus:iceBonus,_conductorBonus:conductorBonus};
      const{maxHP}=effStats(decorated,romRef.current,disRef.current);
      const bubble=Math.random()<0.55?getRandQuip(h,romRef.current,disRef.current,true):null;
      return{...h,status:"deployed",_icebergBonus:iceBonus,_conductorBonus:conductorBonus,currentHP:Math.min(maxHP,h.currentHP),speechBubble:bubble};
    }));
    setDepMap(prev=>({...prev,[threat.id]:picked}));
    setLog(`⚡ ${assigned.map(h=>h.title).join(" & ")} deployed to ${threat.loc}...`);

    const myRun=runIdRef.current;
    setTimeout(async()=>{
      if(runIdRef.current!==myRun)return;
      let outcome=rollMission(assigned,threat,romRef.current,disRef.current,heroFavRef.current);
      // ── Dr. Destruction special: if this IS Dr. Destruction's threat and outcome is failure,
      // he stopped himself — award a success instead ──
      const drDestructionVillain=threat.villainId===114||threat.name==="Dr. Destruction";
      if(drDestructionVillain&&outcome==="failure"){
        outcome="success";
      }
      let narration="Awaiting field report...";
      try{
        const relNotes=getRelNotes(assigned,romRef.current,disRef.current);
        const villain=threat.villainId?vRef.current.find(v=>v.id===threat.villainId):null;
        const loc=threat.loc;const tname=threat.name;
        const heroList=assigned.map(h=>h.title).join(", ");
        const outStr=outcome==="success"?"achieved a decisive victory":"suffered a defeat";
        let rel="";if(relNotes.length)rel=" "+relNotes.join(" ");
        let vNote="";if(villain)vNote=` They faced off against ${villain.title}.`;
        narration=`${heroList} deployed to ${loc} to confront ${tname} and ${outStr}.${vNote}${rel}`;
      }catch(e){narration=`${assigned[0].title} engaged ${threat.name} at ${threat.loc}. Outcome: ${outcome}.`;}
      const damages={};let anyKIA=false;let turnedVillain=null;let redeemedVillains=[];const levelUps=[];let newRomMsg=null;let newDisMsg=null;let unlockMsg=null;let suicideNoted=false;
      const disdainDamageById={};
      for(let i=0;i<assigned.length;i++)for(let j=i+1;j<assigned.length;j++){
        const a=assigned[i],b=assigned[j];
        if((disRef.current[a.id]||[]).includes(b.id)&&Math.random()<0.5)disdainDamageById[b.id]=(disdainDamageById[b.id]||0)+5+Math.floor(Math.random()*26);
        if((disRef.current[b.id]||[]).includes(a.id)&&Math.random()<0.5)disdainDamageById[a.id]=(disdainDamageById[a.id]||0)+5+Math.floor(Math.random()*26);
      }
      const newRom={...romRef.current};const newDis={...disRef.current};

      // ── Blink: 1/5 chance to halve damage to all OTHER teammates ──
      const blinkPresent=assigned.some(h=>h.title==="Blink");
      const blinkActivates=blinkPresent&&Math.random()<0.2;

      // ── Dragon of the Daimyo: +10 HP to positive affiliates/romance on same mission, -10 to mutual disdain ──
      const dragonPresent=assigned.find(h=>h.dragonDaimyoEffect);
      if(dragonPresent){
        setHeroes(prev=>prev.map(h=>{
          if(!picked.includes(h.id)||h.id===dragonPresent.id)return h;
          const isAffiliate=(dragonPresent.affiliates||[]).includes(h.title);
          const rk=[dragonPresent.id,h.id].sort().join(",");
          const isRomance=!!(romRef.current[rk]);
          const dragonDisdainsH=(disRef.current[dragonPresent.id]||[]).includes(h.id);
          const hDisdainsDragon=(disRef.current[h.id]||[]).includes(dragonPresent.id);
          const isMutualDisdain=dragonDisdainsH||hDisdainsDragon;
          if(isAffiliate||isRomance){const{maxHP}=effStats(h,romRef.current,disRef.current);return{...h,currentHP:Math.min(maxHP,h.currentHP+10)};}
          if(isMutualDisdain){return{...h,currentHP:Math.max(1,h.currentHP-10)};}
          return h;
        }));
      }

      // ── Quaker friendly fire: 5 random damage to one teammate on deployment (until special unlocked) ──
      const quaker=assigned.find(h=>h.quakerFriendlyFire&&h.career==="beginner");
      if(quaker){
        const qtargets=assigned.filter(h=>h.id!==quaker.id);
        if(qtargets.length>0){
          const qffTarget=qtargets[Math.floor(Math.random()*qtargets.length)];
          setHeroes(prev=>prev.map(h=>{
            if(h.id!==qffTarget.id)return h;
            const nHP=Math.max(1,h.currentHP-5);
            return{...h,currentHP:nHP};
          }));
          setLog(`⚠ Quaker accidentally hurt ${qffTarget.title} (-5 HP) on deployment!`);
        }
      }
      // ── Skull Crusher friendly fire: 5 extra damage to one random teammate per mission (until special unlocked) ──
      const skullCrusher=assigned.find(h=>h.skullCrusherFriendlyFire&&h.career==="beginner");
      if(skullCrusher){
        const targets=assigned.filter(h=>h.id!==skullCrusher.id);
        if(targets.length>0){
          const ffTarget=targets[Math.floor(Math.random()*targets.length)];
          setHeroes(prev=>prev.map(h=>{
            if(h.id!==ffTarget.id)return h;
            const nHP=Math.max(1,h.currentHP-5);
            return{...h,currentHP:nHP};
          }));
          setLog(`⚠ Skull Crusher accidentally hurt ${ffTarget.title} (-5 HP)!`);
        }
      }

      const johnHero=assigned.find(h=>h.isJohn);
      if(johnHero&&outcome!=="failure"){
        const cands=[];
        if(threat.villainId){const v=vRef.current.find(x=>x.id===threat.villainId);if(v&&v.redeemable&&!v.redeemed&&v.id!==102)cands.push(v);}
        if(threat.isTeamUp&&threat.villainId2){const v2=vRef.current.find(x=>x.id===threat.villainId2);if(v2&&v2.redeemable&&!v2.redeemed&&v2.id!==102)cands.push(v2);}
        const doRedeem=villain=>{
          redeemedVillains.push(villain);
          unlockAchievement("something_to_believe_in");
          // Mark redeemed in villain list
          setVillains(prev=>prev.map(v=>v.id===villain.id?{...v,redeemed:true}:v));
          // Add or update hero roster
          const{maxHP:rdMaxHP}=effStats(villain,romRef.current,disRef.current);
          setHeroes(hp=>{
            const already=hp.find(x=>x.id===villain.id);
            if(already)return hp.map(x=>x.id===villain.id?{...x,status:"resting",gameLocked:false,redeemed:true,currentHP:rdMaxHP}:x);
            return[...hp,{...villain,startCareer:villain.career,currentHP:rdMaxHP,status:"resting",gameLocked:false,redeemed:true,xp:0,speechBubble:null,defeated:false}];
          });
        };
        cands.forEach(villain=>{
          if(Math.random()<0.2){
            doRedeem(villain);
            // Linked redemption: The Vicountess ⇄ Dr. Stinkenstein — redeeming one redeems the other.
            const partnerTitle=LINKED_REDEMPTION_PAIRS[villain.title];
            if(partnerTitle){
              const partner=vRef.current.find(v=>v.title===partnerTitle);
              if(partner&&!partner.redeemed&&!partner.defeated&&!redeemedVillains.some(v=>v.id===partner.id)){
                doRedeem(partner);
              }
            }
          }
        });
      }

      const pts=outcome!=="failure"?(outcome==="success"?threat.reward:Math.floor(threat.reward/2)):0;
      const xpEach=(assigned.length>5?Math.round(pts/assigned.length*100)/100:pts)+(threat.bonusExperience||0); // teams over 5 split mission XP
      // Reputation: favor tiers scale awarded score (never XP); the mission itself then moves the meters.
      const favorActive=!threat.tutorialGuaranteed&&!tutorialActiveRef.current;
      const favMult=favorActive?favorPointsMultiplier(pubFavRef.current,heroFavRef.current):1;
      const ptsAwarded=Math.round(pts*favMult);
      let favorLine="";
      if(favorActive){
        const d=outcome==="success"?missionFavorDelta(threat.priority,"success"):outcome==="failure"?missionFavorDelta(threat.priority,"failure"):0;
        if(d!==0){changeFavor(d,d);favorLine=`Reputation ${d>0?"+":""}${d} (Public & Heroes)`;}
        if(favMult!==1)favorLine+=`${favorLine?" · ":""}Favor bonus: ${pts} → ${ptsAwarded} pts (×${favMult.toFixed(2)})`;
      }
      const allSnap=hRef.current;
      let johnShouldTurn=false;
      let favorLosses=0,redeemedVeterans=0,newRogueCount=0;const redeemedProspectsThisMission=[];
      const veteranEvents=[];
      let pendingJohnOffworld=null;

      setHeroes(prev=>prev.map(h=>{
        if(!picked.includes(h.id)){
          if(!threat.bonusExperience||["kia","gameLocked","shopLocked","rogue"].includes(h.status))return h;
          const thresh=xpToLevel(h),nXP=(h.xp||0)+threat.bonusExperience;
          let nc=h.career,didLv=false;
          if(nXP>=thresh&&CAREER[h.career]?.next){nc=CAREER[h.career].next;didLv=true;levelUps.push({title:h.title,to:nc});}
          if(nc==="veteran"){
            const veteranPr=VETERAN_PR_SPEAKERS[h.title];
            if(veteranPr&&!veteranPrSeenRef.current.has(h.title)){
              veteranPrSeenRef.current.add(h.title);
              veteranPr.lines.forEach(([speaker,text])=>prUrgentQueueRef.current.push({kind:"veteran_pr",character:h.title,speaker,text,portrait:speaker==="Greg"?"portraits/Greg.jpg":veteranPr.portrait}));
            }
          }
          return{...h,xp:didLv?nXP-thresh:nXP,career:nc,levelUpFlash:didLv};
        }
        let d=calcDmg(outcome,h,threat,assigned);
        if(disdainDamageById[h.id])d={health:d.health+disdainDamageById[h.id]};
        if(threat.villainId===110&&h.title==="The Sportsman")d={health:Math.min(d.health*5,(effStats(h,romRef.current,disRef.current).maxHP))};
        // Silphana redeemed: mace deals 10× damage to villains (she becomes a hero, so the threat she faces IS the villain)
        if(h.title==="Silphana"&&h.redeemed&&threat.villainId){d={health:Math.max(0,d.health-Math.floor(d.health*9))};} // 10× applied as massive damage bonus — lower her own damage taken
        damages[h.id]=d;
        const{maxHP}=effStats(h,romRef.current,disRef.current);
        // Apply Blink flashing lights — halve damage to all teammates except Blink herself
        if(blinkActivates&&h.title!=="Blink")d={health:Math.floor(d.health/2)};
        if(h.isJohn&&h.currentHP-d.health<=0){/* John cannot die: swap look, restore full HP, new quote */const alt=!h.johnAltLook;const q=alt?JOHN_NEW_LOOK_QUOTE:JOHN_CLASSIC_LOOK_QUOTE;const base=ALL_HERO_DEFS.find(x=>x.isJohn);queueUrgentPr({kind:"speech",speaker:"john",text:q});setLog(`🌟 John: "${q}"`);h={...h,currentHP:maxHP,johnAltLook:alt,portrait:alt?base.altPortrait:base.portrait,status:"ready",speechBubble:q,_icebergBonus:false,_conductorBonus:false};if(h.pendingOffworld){return{...h,status:"offworld",pendingOffworld:false};}return h;}if(h.isJohn){const johnNewHP=Math.max(h.functionalAt,h.currentHP-d.health);if(h.pendingOffworld){const quote=JOHN_DEPARTURE_QUOTES[Math.floor(Math.random()*JOHN_DEPARTURE_QUOTES.length)];const ckQuote=Math.random()<0.5?CK_JOHN_DEPARTURE_RESPONSES[Math.floor(Math.random()*CK_JOHN_DEPARTURE_RESPONSES.length)]:null;const headline=pickHeadline("johnLeavesToOtherPlanets",[{title:"John"}],null,null);if(headline)pushHeadline(headline);queueUrgentPr({kind:"speech",speaker:"john",text:quote});setLog(`🚀 John finished the mission — then departed. "${quote}"${ckQuote?` · Crimson Knight: "${ckQuote}"`:"" }`);return{...h,currentHP:johnNewHP,status:"offworld",_icebergBonus:false,_conductorBonus:false,speechBubble:quote,pendingOffworld:false};}return{...h,currentHP:johnNewHP,status:johnNewHP<=h.functionalAt?"resting":"ready",_icebergBonus:false,_conductorBonus:false,speechBubble:null};}
        let nHP=Math.max(0,h.currentHP-d.health);
        if(gummyP&&h.title!=="The Gummy Bear")nHP=Math.max(0,h.currentHP-Math.floor(d.health/2));
        const shamrock=assigned.find(x=>x.title==="Captain Shamrock");
        if(nHP===0&&shamrock&&h.id!==shamrock.id)nHP=1;
        // The Anchor — "Cannot be one-shot": if he entered the mission at full health, no amount of damage kills him (left at 1 HP).
        // "Full" ignores per-mission bonuses (IceBerg / Conductor) so a bonus can't make him look under-full.
        if(nHP===0&&h.title==="The Anchor"){
          const anchorFull=effStats({...h,_icebergBonus:false,_conductorBonus:false},romRef.current,disRef.current).maxHP;
          if(h.currentHP>=anchorFull){nHP=1;setLog("⚓ The Anchor held. Nothing short of a second blow takes him down from full strength — he's left at 1 HP.");}
        }
        if(nHP===0){
          anyKIA=true;
          const isSui=isSuicide(h,allSnap,picked);
          if(isSui&&!suicideNoted){
            suicideNoted=true;
            queueUrgentPr({kind:"suicide",text:CASSONIK_SUICIDE_QUOTES[Math.floor(Math.random()*CASSONIK_SUICIDE_QUOTES.length)]});
          }

          // ── Regular hero on suicide mission: 50% chance goes rogue instead of KIA ──
          if(isSui&&!h.isJohn&&h.title!=="The Crimson Knight"){
            if(Math.random()<0.5){
              // Hero goes ROGUE — count it and track the title for affiliate expansion
              turnedVillain=h;
              rogueCouncilDeaths.current=(rogueCouncilDeaths.current||0)+1;
              suicideMissionCount.current=(suicideMissionCount.current||0)+1;
              setSuicideDisplayCount(suicideMissionCount.current);
              if(!affectedHeroTitles.current.includes(h.title))affectedHeroTitles.current=[...affectedHeroTitles.current,h.title];
              // Cassonik warning after first confirmed suicide event
              if(!cassonikWarnedRef.current){
                cassonikWarnedRef.current=true;
                setTimeout(()=>{
                  setHeroes(p2=>p2.map(x=>x.title==="Cassonik"?{...x,speechBubble:"Heroes don't like being set up to die. They might go rogue…"}:x));
                  setLog("⚠ Cassonik: \"Heroes don't like being set up to die. They might go rogue…\"");queueUrgentPr({kind:"speech",speaker:"cassonik",text:"Heroes don't like being set up to die. They might go rogue…"});
                },600);
              }
              const rogueThreat={
                id:Date.now()+h.id,
                name:`ROGUE: ${h.title}`,
                loc:threat.loc,lat:threat.lat||0,lng:threat.lng||0,
                priority:"purple",type:"military",
                desc:`${h.title} survived a suicide mission and has gone rogue against the WSPA. They retain all hero stats and abilities. Can be redeemed.`,
                timer:300,maxTimer:300,reward:Math.round(h.baseHP/2),
                villainId:null,rogueHeroId:h.id,rogueHero:h,recurring:true,redeemable:true
              };
              setThreats(p2=>[...p2,rogueThreat]);
              unlockAchievement("civil_war");
              favorLosses++;newRogueCount++;return{...h,currentHP:1,status:"rogue",rogueHero:true,_icebergBonus:false,_conductorBonus:false,speechBubble:"You sent me to die. The director has turned evil — I won't let this stand."};
            } else {
              // Hero dies on suicide mission — still counts
              rogueCouncilDeaths.current=(rogueCouncilDeaths.current||0)+1;
              suicideMissionCount.current=(suicideMissionCount.current||0)+1;
              setSuicideDisplayCount(suicideMissionCount.current);
              if(!affectedHeroTitles.current.includes(h.title))affectedHeroTitles.current=[...affectedHeroTitles.current,h.title];
              if(!cassonikWarnedRef.current){
                cassonikWarnedRef.current=true;
                setTimeout(()=>{
                  setHeroes(p2=>p2.map(x=>x.title==="Cassonik"?{...x,speechBubble:"Heroes don't like being set up to die. They might go rogue…"}:x));
                  setLog("⚠ Cassonik: \"Heroes don't like being set up to die. They might go rogue…\"");queueUrgentPr({kind:"speech",speaker:"cassonik",text:"Heroes don't like being set up to die. They might go rogue…"});
                },600);
              }
              favorLosses++;return{...h,currentHP:0,status:"kia",_icebergBonus:false,_conductorBonus:false,speechBubble:null};
            }
          }

          // ── Crimson Knight on suicide mission: 50% chance she goes rogue ──
          if(h.title==="The Crimson Knight"&&isSui&&Math.random()<0.5){
            const{maxHP:ckMax}=effStats(h,romRef.current,disRef.current);
            const johnSnap=allSnap.find(j=>j.isJohn&&j.status!=="kia"&&j.status!=="gameLocked"&&j.status!=="rogue");
            const johnIsOffworld=allSnap.find(j=>j.isJohn)?.status==="offworld";
            rogueCouncilDeaths.current=(rogueCouncilDeaths.current||0)+1;
            suicideMissionCount.current=(suicideMissionCount.current||0)+1;
            setSuicideDisplayCount(suicideMissionCount.current);
            if(!affectedHeroTitles.current.includes(h.title))affectedHeroTitles.current=[...affectedHeroTitles.current,h.title];
            if(!cassonikWarnedRef.current){cassonikWarnedRef.current=true;}
            if(johnSnap&&!johnIsOffworld){
              // John is here — he joins CK immediately, 99% scenario
              johnShouldTurn=true;
              const ckJohnThreat={
                id:Date.now(),
                name:"ROGUE: THE CRIMSON KNIGHT & JOHN",
                loc:"United States",lat:38.9,lng:-77.0,
                priority:"purple",type:"military",
                desc:"You sent The Crimson Knight on a suicide mission — and she survived. She and John are now certain the Director has turned evil and is a threat to the world. They act on conscience and moral duty to protect humanity from a corrupt Director. Heroes they defeat are left at 1 HP. John is with them. This is a 99% loss for the Director.",
                timer:300,maxTimer:300,reward:120,
                isCKJohnTeamUp:true,leavesAt1HP:true,johnPresent:true
              };
              setThreats(p2=>[...p2.filter(x=>!x.isCKJohnTeamUp),ckJohnThreat]);
              setLog("🔴 CATASTROPHIC: The Crimson Knight went rogue — and John stands with her. \"I want this to end peacefully. No one gets hurt.\" They are not here to kill. The Director will be ousted.");
            } else {
              // John is offworld — CK alone, hard but beatable. Flag John as pendingRogue on return
              const ckThreat={
                id:Date.now(),
                name:"ROGUE: THE CRIMSON KNIGHT",
                loc:"United States",lat:38.9,lng:-77.0,
                priority:"purple",type:"military",
                desc:"The Crimson Knight went rogue after surviving a suicide mission. She acts on conscience and moral duty. Heroes defeated are left at 1 HP. John is offworld — if he returns, he will immediately join her.",
                timer:300,maxTimer:300,reward:90,
                isCKJohnTeamUp:true,leavesAt1HP:true,johnPresent:false,ckRogueAlone:true
              };
              setThreats(p2=>[...p2.filter(x=>!x.isCKJohnTeamUp),ckThreat]);
              // Flag John as pendingRogue so he joins on return
              setHeroes(p2=>p2.map(j=>j.isJohn?{...j,pendingRogue:true}:j));
              setLog("🔴 The Crimson Knight has gone rogue after surviving a suicide mission. She acts on conscience. John is offworld — if he returns, he will join her immediately.");
            }
            unlockAchievement("civil_war");
            favorLosses++;newRogueCount++;return{...h,currentHP:Math.round(ckMax*0.3),status:"rogue",regenTimer:0,_icebergBonus:false,_conductorBonus:false,speechBubble:"You sent me to die. The director has become the very evil we swore to stop."};
          }

          // ── Normal CK death (not suicide or rogue roll failed) — she can simply die ──
          // If John is unlocked and alive, he leaves permanently — ONLY triggered by CK's death
          if(h.title==="The Crimson Knight"){
            const johnAlive=allSnap.find(j=>j.isJohn&&j.status!=="gameLocked"&&j.status!=="kia");
            if(johnAlive){
              const griefQuote=JOHN_GRIEF_QUOTES[Math.floor(Math.random()*JOHN_GRIEF_QUOTES.length)];
              setTimeout(()=>{
                setHeroes(p2=>p2.map(j=>j.isJohn?{...j,status:"offworld",speechBubble:griefQuote,pendingOffworld:false,ckGrief:true}:j));
                queueUrgentPr({kind:"speech",speaker:"john",text:griefQuote});
                setLog("💔 John: \""+griefQuote+"\" — He has left Earth. He will not return.");
                const headline=pickHeadline("johnLeavesToOtherPlanets",[{title:"John"}],null,null);
                if(headline)pushHeadline("[Heroes Weekly] John has vanished following the loss of The Crimson Knight. Experts fear he may never return.");
              },500);
            }
          }
          favorLosses++;return{...h,currentHP:0,status:"kia",_icebergBonus:false,_conductorBonus:false,speechBubble:null};
        }
        const st=nHP<(h.functionalAt||0)?"exhausted":nHP<maxHP?"resting":"ready";
        const thresh=xpToLevel(h);const nXP=Math.round(((h.xp||0)+xpEach)*100)/100;
        let nc=h.career;let didLv=false;
        if(nXP>=thresh&&CAREER[h.career]?.next){nc=CAREER[h.career].next;didLv=true;levelUps.push({title:h.title,to:nc});
          // Collect veteran events instead of calling nested setHeroes
          if(h.title==="The Crimson Knight"&&nc==="veteran")veteranEvents.push("ck");
          if(h.title==="Eclipso"&&nc==="veteran")veteranEvents.push("eclipso");
          if(h.title==="Corvair"&&nc==="veteran")veteranEvents.push("corvair");
          if(h.title==="Skull Crusher"&&nc==="veteran")veteranEvents.push("skullcrusher");
          if(nc==="veteran"&&h.redeemed&&h.title!=="Silphana"&&h.title!=="Maniac"){
            redeemedVeterans++;redeemedProspectsThisMission.push(h.title);
          }
          const veteranPr=VETERAN_PR_SPEAKERS[h.title];
          if(nc==="veteran"&&veteranPr&&!veteranPrSeenRef.current.has(h.title)){
            veteranPrSeenRef.current.add(h.title);
            veteranPr.lines.forEach(([speaker,text])=>prUrgentQueueRef.current.push({kind:"veteran_pr",character:h.title,speaker,text,portrait:speaker==="Greg"?"portraits/Greg.jpg":veteranPr.portrait}));
          }
        }
        return{...h,currentHP:nHP,status:st,regenTimer:0,xp:didLv?Math.round((nXP-thresh)*100)/100:nXP,career:nc,levelUpFlash:didLv,_icebergBonus:false,_conductorBonus:false,speechBubble:null,eclipsoLonelyPenalty:h.eclipsoLonelyPenalty&&nc!=="veteran"?true:false};
      }));
      if(favorLosses)changeFavor(-10*favorLosses,-10*favorLosses);
      if(redeemedVeterans){changeFavor(-5*redeemedVeterans,5*redeemedVeterans);const ready=[...new Set([...loadRedeemedProspectReady(),...redeemedProspectsThisMission])];saveAndUpdateRedeemedProspectReady(ready);}
      // Apply veteran unlock side-effects in a separate, non-nested setHeroes call
      if(veteranEvents.length>0){
        setHeroes(p2=>p2.map(x=>{
          let u={...x};
          if(veteranEvents.includes("ck")&&x.isJohn){u={...u,status:"ready",gameLocked:false};}
          if(veteranEvents.includes("corvair")){u={...u,_corvairBuff:true};}
          if(veteranEvents.includes("skullcrusher")&&x.title==="Skull Crusher"){u={...u,skullCrusherFriendlyFire:false};}
          return u;
        }));
        if(veteranEvents.includes("ck"))setLog("⭐ Crimson Knight is VETERAN — John unlocked!");
        if(veteranEvents.includes("corvair"))setLog("⭐ Corvair VETERAN — team-wide +0.5 power boost active!");
        if(veteranEvents.includes("skullcrusher"))setLog("⭐ Skull Crusher VETERAN — Finally Mastered Being Gentle: friendly fire disabled!");
        if(veteranEvents.includes("eclipso"))setLog("⭐ Eclipso VETERAN — Sees the Value of the Team: team penalty removed!");
      }
      if(pendingJohnOffworld){
        const{quote,ckQuote}=pendingJohnOffworld;
        const headline=pickHeadline("johnLeavesToOtherPlanets",[{title:"John"}],null,null);
        if(headline)pushHeadline(headline);
        setLog("🚀 John finished the mission — then departed. \""+quote+"\""+( ckQuote?" · Crimson Knight: \""+ckQuote+"\"":""));
      }

      // ── ROGUE HERO COUNCIL: if 2+ heroes died/went rogue on suicide missions ──
      if(rogueCouncilDeaths.current>=2&&!rogueCouncilTriggered){
        setRogueCouncilTriggered(true);
        // Base least-institutional heroes
        const BASE_COUNCIL=["The Crimson Knight","John","The Dragon of the Daimyo","Dinosia","The Gummy Bear","Captain Shamrock","Corvair"];
        // Expand by one hop of affiliates of affected heroes (those who died or went rogue)
        const affected=affectedHeroTitles.current;
        const allHeroSnap=hRef.current;
        const affiliateExpansion=allHeroSnap.filter(h=>{
          if(BASE_COUNCIL.includes(h.title))return false;
          if(h.status==="kia"||h.status==="gameLocked")return false;
          return (h.affiliates||[]).some(aff=>affected.includes(aff));
        }).map(h=>h.title);
        const councilPool=[...new Set([...BASE_COUNCIL,...affiliateExpansion])];
        const johnSnap=allHeroSnap.find(h=>h.isJohn);
        const johnIsOffworld=johnSnap?.status==="offworld";
        const aliveCouncil=allHeroSnap.filter(h=>councilPool.includes(h.title)&&h.status!=="kia"&&h.status!=="rogue"&&h.status!=="gameLocked");
        const councilNames=aliveCouncil.map(h=>h.title).join(", ")||"several heroes";
        const johnInCouncil=aliveCouncil.some(h=>h.isJohn);
        const councilThreat={
          id:Date.now()+9999,
          name:"THE ROGUE HERO COUNCIL",
          loc:"Multiple Locations",lat:38.9,lng:-77.0,
          priority:"purple",type:"military",
          desc:"The Director has sent heroes to die. A coalition — "+councilNames+" — has formed to remove the Director from power. They leave all defeated heroes at 1 HP. They do not act from malice, but from moral conviction."+(johnInCouncil?" John is among them. This is a 99% loss for the Director.":johnIsOffworld?" John is offworld — if he returns, he will join them immediately. Without him, victory is possible but extremely difficult.":""),
          timer:300,maxTimer:300,reward:200,
          isRogueCouncil:true,leavesAt1HP:true,johnPresent:johnInCouncil,
          rogueMembers:aliveCouncil.map(h=>({title:h.title,basePower:h.basePower,career:h.career,startCareer:h.startCareer,affiliates:h.affiliates||[],isJohn:h.isJohn||false})),
          recurring:true
        };
        setThreats(p2=>[...p2.filter(x=>!x.isRogueCouncil),councilThreat]);
        const logSuffix=johnInCouncil?" John stands with them — the Director will be ousted.":johnIsOffworld?" John is offworld — the council may be stopped without him.":"";
        setLog("🔴 ROGUE HERO COUNCIL FORMED: "+councilNames+" are mobilizing to remove the Director from power."+logSuffix);
        // Set all council members rogue
        setHeroes(p2=>p2.map(h=>{
          if(!councilPool.includes(h.title)||h.status==="kia"||h.status==="gameLocked")return h;
          // Ironside: if NOT going rogue, give him his quote
          if(h.title==="Ironside")return{...h,speechBubble:"We're better off without them."};
          return{...h,status:"rogue",speechBubble:"The Director has turned evil. We must protect the world from them."};
        }));
        // If John is offworld, flag him as pendingRogue
        if(johnIsOffworld){
          setHeroes(p2=>p2.map(h=>h.isJohn?{...h,pendingRogue:true}:h));
        }
      }

      if(assigned.length>=2&&Math.random()<0.05){
        const elig=assigned.filter(h=>!h.romanceLocked&&!h.romancePartner);
        if(elig.length>=2){
          const a=elig[Math.floor(Math.random()*elig.length)];
          const bp=elig.filter(x=>x.id!==a.id&&!x.romancePartner);
          if(bp.length){
            const b=bp[Math.floor(Math.random()*bp.length)];
            const rk=[a.id,b.id].sort().join(",");
            if(!newRom[rk]){
              newRom[rk]=true;
              setHeroes(p2=>p2.map(h=>h.id===a.id?{...h,romancePartner:b.id}:h.id===b.id?{...h,romancePartner:a.id}:h));
              newRomMsg=`💕 ${a.title} and ${b.title} have developed romantic feelings!`;
              const rhl=pickHeadline("heroesDevelopRelationship",[a,b],null,null);
              if(rhl)pushHeadline(rhl);
            }
          }
        }
      }
      assigned.forEach(h=>{
        if(Math.random()<0.04){
          const others=assigned.filter(x=>x.id!==h.id&&!(h.affiliates||[]).includes(x.title));
          const el=others.filter(x=>{const rk=[h.id,x.id].sort().join(",");return!newRom[rk]&&!x.romanceLocked;});
          if(el.length){const target=el[Math.floor(Math.random()*el.length)];const cur=newDis[h.id]||[];if(!cur.includes(target.id)&&cur.length<2){newDis[h.id]=[...cur,target.id];newDisMsg=`😤 ${h.title} has developed a disdain for ${target.title}.`;}}
        }
      });
      setRom(newRom);setDis(newDis);

      if(outcome!=="failure"){
        if(threat.hoaEffect)unlockAchievement("why");
        if(threat.typhonEffect)unlockAchievement("father_of_monsters");
        if(threat.unlockHero){setHeroes(prev=>prev.map(h=>h.title===threat.unlockHero?{...h,gameLocked:false,status:"ready"}:h));unlockMsg=`🔓 ${threat.unlockHero} unlocked!`;}
        if(threat.isOcean)setHeroes(prev=>prev.map(h=>h.title==="Hydrothylre"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        if(threat.isKaiju)setHeroes(prev=>prev.map(h=>h.title==="Dinosia"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        if(threat.isRome)setHeroes(prev=>prev.map(h=>h.title==="El Infinite"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        if(threat.isNorthAmerica)setHeroes(prev=>prev.map(h=>h.title==="The Gummy Bear"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        // Unlock Blink after defeating Cult of Fashion (threat id 228)
        if(threat.name==="Cult of Fashion")setHeroes(prev=>prev.map(h=>h.title==="Blink"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        // Unlock Tremor after defeating Baba Yaga
        if(threat.name&&threat.name.includes("Baba Yaga"))setHeroes(prev=>prev.map(h=>h.title==="Tremor"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        // Unlock Eclipso after defeating Blight threat
        if(threat.name&&threat.name.toLowerCase().includes("blight"))setHeroes(prev=>prev.map(h=>h.title==="Eclipso"&&h.status==="gameLocked"?{...h,status:"ready",gameLocked:false}:h));
        if(threat.isRogueCouncil||threat.isCKJohnTeamUp){
          if(threat.johnPresent){
            // 1% miracle: rogue team stays permanently rogue but threat is removed
            setHeroes(prev=>prev.map(h=>h.status==="rogue"?{...h,status:"rogue",speechBubble:"You surprised us. But we will not return."}:h));
            setLog("✅ Remarkable. The heroes were stopped — but they will not return to service. They remain rogue.");
          } else {
            setHeroes(prev=>prev.map(h=>h.status==="rogue"?{...h,status:"resting",speechBubble:"You've shown us you can change. We're back."}:h));
            setRogueCouncilTriggered(false);
            rogueCouncilDeaths.current=0;
            affectedHeroTitles.current=[];
            setLog("✅ ROGUE HEROES RESOLVED: The heroes have been convinced. They return to the WSPA roster.");
          }
        }
        if(threat.villainId)setVillains(prev=>prev.map(v=>v.id===threat.villainId?{...v,defeated:true}:v));
        if(threat.isTeamUp&&threat.villainId2)setVillains(prev=>prev.map(v=>v.id===threat.villainId2?{...v,defeated:true}:v));
        // ── Silphana's story arc: once the AEROS log has been forwarded to George, the NEXT
        // time she's defeated as a threat (not redeemed by John) queues her HOT prospect ──
        if(threat.villainId===103&&aerosSentRef.current&&!hotUnlockedRef.current.includes("Silphana")&&!silphanaProspectReadyRef.current){
          setSilphanaProspectReady(true);saveSilphanaProspectReady(true);
          queueUrgentPr({kind:"george_prospect"});
        }
        setThreats(prev=>prev.filter(t=>t.id!==threat.id));
        setScore(s=>s+ptsAwarded);
      }
      setDepMap(prev=>{const n={...prev};delete n[threat.id];return n;});
      // ── FACE THE PRESS: a clear win or loss against a high-priority threat or supervillain queues Augusta ──
      if((threat.priority==="red"||threat.priority==="purple"||threat.villainId)&&!threat.tutorialGuaranteed){
        const failed=outcome==="failure";
        prQueueRef.current.push({kind:"augusta",outcome:outcome==="success"?"win":"loss",threatName:threat.name,priority:threat.priority,failed,
          criticalLoss:failed&&(threat.priority==="red"||threat.priority==="purple"),deployedIds:assigned.map(h=>h.id)});
      }
      setModal({threat,heroes:assigned,outcome,narration,damages,anyKIA,turnedVillain,redeemedVillains,levelUps,xpEarned:xpEach,newRomMsg,newDisMsg,unlockMsg,favorLine});
      setLog(`Debrief: ${threat.name} — ${outcome.toUpperCase()}${anyKIA?" ⚠ HERO LOST":""}${turnedVillain?` 🔴 ${turnedVillain.title} ROGUE`:""}${levelUps.length?" ⭐ LVL UP":""}${newRomMsg?" 💕":""}`);
      // ── Generate news headline ──
      {
        const villain=threat.villainId?vRef.current.find(v=>v.id===threat.villainId):null;
        const vname=villain?.title||threat.name;  // Y = villain name or threat name if no villain
        const tname=threat.name;                  // Z = always threat name
        let hline=null;
        if(anyKIA&&!turnedVillain){
          // Use heroes who took lethal damage from this mission — don't rely on live ref timing
          const deadH=assigned.filter(h=>{const d=damages[h.id];return d&&(h.currentHP-d.health)<=0;});
          const useDeadH=deadH.length?deadH:assigned;
          hline=pickHeadline("heroDies",useDeadH,vname,tname);
        }
        else if(redeemedVillains.length>0)hline=pickHeadline("johnRedeemsVillain",assigned,vname,tname);
        else if(assigned.some(h=>h.isJohn)&&outcome!=="failure")hline=pickHeadline("johnStopsVillainOrThreat",assigned,vname,tname);
        else if(outcome==="failure"&&villain)hline=pickHeadline("villainDefeatsHeroes",assigned,vname,tname);
        else if(outcome==="failure")hline=pickHeadline("threatDefeatsHeroes",assigned,vname,tname);
        else if(newRomMsg)hline=pickHeadline("heroesWinRomantic",assigned,vname,tname);
        else if(newDisMsg)hline=pickHeadline("heroesWinDisdain",assigned,vname,tname);
        else if(assigned.length===1&&outcome!=="failure")hline=pickHeadline("heroWinsSolo",assigned,vname,tname);
        else if(assigned.length>=2&&outcome!=="failure")hline=pickHeadline("heroesWinNoRel",assigned,vname,tname);
        if(!hline)hline=pickHeadline("generic",assigned,vname,tname);
        if(hline)pushHeadline(hline);
      }    },4000+Math.random()*2000);
  }

  // ─── TUTORIAL: auto-advance on player actions ───────────────────────────
  useEffect(()=>{
    if(!tutorialActive||tutorialStep!=="threats")return;
    if(t1SpawnedRef.current&&!threats.some(t=>t.id===9001)){
      setTutorialStep("mission1_success");
    }
  },[threats,tutorialActive,tutorialStep]);

  useEffect(()=>{
    if(!tutorialActive||tutorialStep!=="hospital")return;
    if(hospitalIds.length>0&&!t2SpawnedRef.current){
      t2SpawnedRef.current=true;
      setTutorialStep("bonding_mention");
    }
  },[hospitalIds,tutorialActive,tutorialStep]);

  useEffect(()=>{
    if(!tutorialActive||tutorialStep!=="threat2")return;
    if(t2SpawnedRef.current&&!threats.some(t=>t.id===9002)){
      setTutorialStep("final1");
    }
  },[threats,tutorialActive,tutorialStep]);

  useEffect(()=>{
    if(!tutorialActive||tutorialStep!=="yellowstone1")return;
    if(t3SpawnedRef.current&&!threats.some(t=>t.id===9003)){
      setTutorialStep("yellowstone2");
    }
  },[threats,tutorialActive,tutorialStep]);

  // Yellowstone's countdown needs to actually move for dramatic tension, even though the
  // rest of the tutorial's threat/hero systems stay frozen (see the main tick guard above).
  // This is a small, isolated ticker scoped only to this one scripted threat.
  useEffect(()=>{
    if(!tutorialActive||tutorialStep!=="yellowstone1")return;
    const iv=setInterval(()=>{
      setThreats(prev=>prev.map(th=>th.id===9003&&th.timer>0?{...th,timer:th.timer-1}:th));
    },1000);
    return()=>clearInterval(iv);
  },[tutorialActive,tutorialStep]);

  const sortedHeroes=useMemo(()=>{
    // Locked heroes (shopLocked / gameLocked, incl. Heroes of Tomorrow-locked) are hidden from the roster during gameplay.
    const active=heroes.filter(h=>!["shopLocked","gameLocked","kia"].includes(h.status));
    const kia=heroes.filter(h=>h.status==="kia");
    const sort=arr=>[...arr].sort((a,b)=>effStats(b,rom,dis).power-effStats(a,rom,dis).power);
    return[...sort(active),...kia];
  },[heroes,rom,dis]);

  const rosterSummary=useMemo(()=>{
    const shopCount=ALL_HERO_DEFS.filter(h=>h.shopLocked&&!ownedShop.includes(h.title)).length;
    const hotCount=ALL_HERO_DEFS.filter(h=>h.hotLocked&&!hotUnlocked.includes(h.title)).length;
    const gameplayCount=ALL_HERO_DEFS.filter(h=>h.gameLocked&&!h.hotLocked).length;
    return{shopCount,hotCount,gameplayCount};
  },[ownedShop,hotUnlocked]);

  const allDeployable=heroes.filter(canDeploy);
  const target=TIER_TARGETS[winTier];
  const tierLabel=TIER_LABELS[winTier];

  // Live "Projected Mission Success" readout for the deploy screen — recomputed
  // on every render as heroes are picked/unpicked, threat, romance, or disdain change.
  const projectedSuccess=useMemo(()=>{
    if(!depModal||!picked.length)return 0;
    const assigned=heroes.filter(h=>picked.includes(h.id));
    return computeMissionSuccessPercent(assigned,depModal,rom,dis,heroFavor);
  },[depModal,picked,heroes,rom,dis]);

  // ── MENU ──
  if(screen==="menu")return React.createElement("div",{className:"menu"},
    React.createElement("div",{className:"jckc-label"},"JCKC GAMING PRESENTS"),
    React.createElement("div",{className:"menu-logo"},"W.S.P.A."),
    React.createElement("div",{className:"menu-sub"},"WORLD SECURITY & PROTECTION AGENCY"),
    React.createElement("div",{className:"menu-pts"},`BANK: ${bank} PTS`),
    React.createElement("div",{style:{textAlign:"center",marginTop:4}},
      React.createElement("div",{style:{fontSize:10,color:"var(--text3)",marginBottom:4}},"ENTER YOUR NAME, DIRECTOR"),
      React.createElement("input",{className:"menu-input",value:nameInput,onChange:e=>setNameInput(e.target.value),onKeyDown:e=>e.key==="Enter"&&(nameInput.trim()||directorName)&&startGame(),placeholder:"Director Name...",autoFocus:true})
    ),
    React.createElement("button",{className:"mbtn",onClick:()=>startGame(),disabled:!(nameInput.trim()||directorName)},"▶ BEGIN COMMAND"),
    React.createElement("button",{className:"mbtn tutorial-menu-btn",onClick:()=>startTutorial()},"◈ RUN 2 MINUTE TUTORIAL"),
    React.createElement("button",{className:"mbtn purple",onClick:()=>setScreen("hq")},"🖥 HEADQUARTERS"),
    shopMsg&&React.createElement("div",{style:{fontSize:9,color:"var(--green)",textAlign:"center",maxWidth:300}},shopMsg)
  );

  // ── HEADQUARTERS HUB ──
  if(screen==="hq"){
    const hqEntries=[
      {key:"codex",label:"CODEX.SYS",desc:"Hero, villain & threat database"},
      {key:"shop",label:"SHOP.SYS",desc:"Recruit locked heroes & villains"},
      {key:"acknowledgements",label:"ACK.TXT",desc:"A note from the developer"},
      {key:"teamdev",label:"TEAMDEV.SYS",desc:"Build your named strike team"},
      {key:"franco",label:"FRANCO.MOV",desc:"The Franco Show — roster rankings & Q&A"},
      {key:"hot",label:"PROSPECTS.SYS",desc:"Heroes of Tomorrow — meet new recruits"},
      {key:"achievements",label:"ACHIEVEMENTS.SYS",desc:`Director milestones (${achievements.length}/${ACHIEVEMENT_DEFS.length})`},
      {key:"endings",label:"ENDINGS.SYS",desc:`Recorded outcomes of your command (${endings.length}/${ENDING_DEFS.length})`},
      {key:"covops_intro",label:"COVERT-OPS.SYS",desc:"Decode incoming threat reports against the clock"},
      {key:"confidential",label:"CONFIDENTIAL",desc:"⚠ RESTRICTED ACCESS"}
    ];
    return React.createElement("div",{className:"hq-screen"},
      React.createElement("div",{className:"hq-header"},
        React.createElement("div",{className:"hq-title"},"◈ W.S.P.A. HEADQUARTERS — DIRECTOR TERMINAL ◈"),
        React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>setScreen("menu")},"← BACK")
      ),
      React.createElement("div",{className:"hq-subline"},`DIR. ${(nameInput.trim()||directorName||"UNKNOWN").toUpperCase()} — AUTHENTICATED — BANK: ${bank} PTS`),
      React.createElement("div",{className:"hq-filelist"},
        hqEntries.map(e=>React.createElement("div",{key:e.key,className:"hq-file-card",onClick:()=>setScreen(e.key)},
          React.createElement("div",{className:"hq-file-icon"},"▣"),
          React.createElement("div",{className:"hq-file-info"},
            React.createElement("div",{className:"hq-file-label"},e.label),
            React.createElement("div",{className:"hq-file-desc"},e.desc)
          ),
          React.createElement("div",{className:"hq-file-arrow"},"›")
        ))
      )
    );
  }

  // ── COVERT OPERATIONS: NICHOLS HANDOFF ──
  if(screen==="covops_intro"){
    return React.createElement("div",{className:"covops-intro-screen"},
      React.createElement("button",{className:"mbtn",style:{position:"absolute",top:16,left:16},onClick:()=>setScreen("hq")},"← BACK"),
      React.createElement("div",{className:"covops-intro-box"},
        React.createElement("div",{className:"tutorial-portrait-slot",style:{width:100,height:132}},
          React.createElement("img",{src:TUTORIAL_CHARACTERS.nichols.portrait,alt:"George Nichols",onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
          React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},"GN")
        ),
        React.createElement("div",{className:"tutorial-copy"},
          React.createElement("div",{className:"tutorial-speaker-name"},"GEORGE NICHOLS"),
          React.createElement("div",{className:"tutorial-speaker-title"},"DEPUTY DIRECTOR"),
          React.createElement("div",{className:"tutorial-text"},COVOPS_NICHOLS_INTRO),
          React.createElement("div",{style:{display:"flex",gap:8,marginTop:12,flexWrap:"wrap"}},
            React.createElement("button",{className:"mbtn covops-btn",onClick:()=>{
              if(!covOps)initCovOps();
              setCovOpsTutorialStep(1);
              setScreen("covops");
            }},"◈ WALK ME THROUGH IT"),
            React.createElement("button",{className:"mbtn",onClick:()=>{
              if(!covOps)initCovOps();
              setCovOpsTutorialStep(null);
              setScreen("covops");
            }},"▶ THE WATCH IS MINE")
          )
        )
      )
    );
  }

  // ── COVERT OPERATIONS: SIGNAL DECODING ──
  if(screen==="covops"){
    const c=covOps||{};
    const gameOver=c.gameStatus==="won"||c.gameStatus==="lost";
    const round=c.round||{};

    return React.createElement("div",{className:"covops-screen"},
      React.createElement("div",{className:"covops-header"},
        React.createElement("div",{className:"covops-title"},"◈ COVERT OPERATIONS — SIGNAL DECODING ◈"),
        React.createElement("div",{className:"covops-meter"},
          React.createElement("div",{className:"covops-meter-track"},
            Array.from({length:20},(_,i)=>i+1).map(i=>
              React.createElement("div",{key:i,className:"covops-meter-tick",
                style:{background:i<=(c.meterPos||0)?sc(c.meterPos||0,20):"#1a1a1a"}})
            )
          ),
          React.createElement("div",{className:"covops-meter-label"},covopsMeterLabel(c.meterPos||0))
        ),
        React.createElement("div",{style:{display:"flex",gap:10,alignItems:"center"}},
          React.createElement("div",{className:"covops-turn-clock"},`0:${String(c.roundSecondsLeft==null?120:c.roundSecondsLeft).padStart(2,"0")}`),
          React.createElement("div",{className:"covops-intel"},`◈ POINTS: ${c.points||0}`),
          React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:covopsExitToHQ},"← EXIT (ENDS RUN)")
        )
      ),
      React.createElement("div",{className:"covops-decode-body"},
        React.createElement("div",{className:"covops-decode-puzzles"},
          round.name&&React.createElement("div",{className:"covops-puzzle-box"},
            React.createElement("div",{className:"covops-puzzle-heading"},"THREAT NAME"),
            React.createElement("div",{className:"covops-wof-display"},covopsNameDisplay(round.name)),
            React.createElement("input",{className:"covops-puzzle-input",value:covOpsNameInput,
              onChange:e=>setCovOpsNameInput(e.target.value),placeholder:"enter full name..."})
          ),
          round.location&&React.createElement("div",{className:"covops-puzzle-box"},
            React.createElement("div",{className:"covops-puzzle-heading"},"LOCATION"),
            React.createElement("div",{className:"covops-wof-display"},covopsLocationDisplay(round.location)),
            React.createElement("input",{className:"covops-puzzle-input",value:covOpsLocInput,
              onChange:e=>setCovOpsLocInput(e.target.value),placeholder:"unscramble..."})
          ),
          round.priority&&React.createElement("div",{className:"covops-puzzle-box"},
            React.createElement("div",{className:"covops-puzzle-heading"},"THREAT PRIORITY"),
            React.createElement("div",{className:"covops-wof-display"},covopsPriorityPromptText(round.priority)),
            React.createElement("input",{className:"covops-puzzle-input",value:covOpsPriorityInput,
              onChange:e=>setCovOpsPriorityInput(e.target.value),placeholder:"value..."}),
            React.createElement("div",{className:"covops-priority-live"},covopsPriorityLiveLabel(covOpsPriorityInput)||"— awaiting input —")
          ),
          covOpsMsg&&React.createElement("div",{className:"covops-msg"},covOpsMsg),
          React.createElement("button",{className:"mbtn covops-btn covops-send-btn",onClick:covopsSubmitRound},"◈ SEND TO COMMAND")
        ),
        React.createElement("div",{className:"covops-cassonik-panel"},
          React.createElement("img",{src:TUTORIAL_CHARACTERS.cassonik.portrait,className:"covops-cassonik-portrait",alt:"Cassonik",
            onError:e=>{e.target.style.visibility="hidden";}}),
          React.createElement("div",{className:"covops-hint-buttons"},
            React.createElement("div",{className:"covops-panel-title"},"CASSONIK'S DESK"),
            React.createElement("button",{className:"mbtn covops-mini-btn",disabled:!c.round||(c.hintUsesThisRound||0)>=(hotUnlocked.includes("Swirrlous")?2:1)||(c.points||0)<COVOPS_HINT_COST,onClick:()=>covopsUseHint("name")},"REVEAL LETTERS (5)"),
            React.createElement("button",{className:"mbtn covops-mini-btn",disabled:!c.round||(c.hintUsesThisRound||0)>=(hotUnlocked.includes("Swirrlous")?2:1)||(c.points||0)<COVOPS_HINT_COST,onClick:()=>covopsUseHint("location")},"UNSCRAMBLE HALF (5)"),
            React.createElement("button",{className:"mbtn covops-mini-btn",disabled:!c.round||(c.hintUsesThisRound||0)>=(hotUnlocked.includes("Swirrlous")?2:1)||(c.points||0)<COVOPS_HINT_COST,onClick:()=>covopsUseHint("priority")},"SIMPLIFY MATH (5)"),
            React.createElement("div",{className:"covops-hint-note"},`${Math.max(0,(hotUnlocked.includes("Swirrlous")?2:1)-(c.hintUsesThisRound||0))} clue(s) remaining · 5 pts each.`)
          )
        )
      ),
      covOpsTutorialStep&&React.createElement("div",{className:"tutorial-box"},
        React.createElement("div",{className:"tutorial-portrait-slot"},
          React.createElement("img",{src:TUTORIAL_CHARACTERS.nichols.portrait,alt:"George Nichols",onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
          React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},"GN")
        ),
        React.createElement("div",{className:"tutorial-copy"},
          React.createElement("div",{className:"tutorial-speaker-name"},"GEORGE NICHOLS"),
          React.createElement("div",{className:"tutorial-speaker-title"},"DEPUTY DIRECTOR"),
          React.createElement("div",{className:"tutorial-text"},covopsTutorialText(covOpsTutorialStep)),
          React.createElement("button",{className:"tutorial-btn",onClick:()=>setCovOpsTutorialStep(prev=>prev>=4?null:prev+1)},covOpsTutorialStep>=4?"GOT IT, I'LL TAKE IT FROM HERE":"NEXT")
        )
      ),
      c.nicholsBanner&&!gameOver&&React.createElement("div",{className:"covops-banner-overlay"},
        React.createElement("div",{className:"covops-banner-box"},
          React.createElement("div",{className:"tutorial-portrait-slot",style:{width:70,height:92}},
            React.createElement("img",{src:TUTORIAL_CHARACTERS.nichols.portrait,alt:"George Nichols",onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
            React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},"GN")
          ),
          React.createElement("div",{className:"tutorial-copy"},
            React.createElement("div",{className:"tutorial-speaker-name"},"GEORGE NICHOLS"),
            React.createElement("div",{className:"tutorial-text"},c.nicholsBanner),
            React.createElement("button",{className:"tutorial-btn",onClick:()=>setCovOps(prev=>prev?{...prev,nicholsBanner:null}:prev)},"COPY THAT")
          )
        )
      ),
      c.gameStatus==="won"&&React.createElement("div",{className:"covops-intro-screen"},
        React.createElement("div",{className:"covops-intro-box"},
          React.createElement("div",{className:"tutorial-portrait-slot",style:{width:100,height:132}},
            React.createElement("img",{src:TUTORIAL_CHARACTERS.nichols.portrait,alt:"George Nichols",onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
            React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},"GN")
          ),
          React.createElement("div",{className:"tutorial-copy"},
            React.createElement("div",{className:"tutorial-speaker-name"},"SIGNAL SECURED"),
            React.createElement("div",{className:"tutorial-text"},`Command's fully briefed, Director. +${c.points||0} banked to your director's fund.`),
            React.createElement("button",{className:"mbtn covops-btn",style:{marginTop:12},onClick:covopsExitToHQ},"◈ RETURN TO HQ")
          )
        )
      ),
      c.gameStatus==="lost"&&React.createElement("div",{className:"covops-intro-screen"},
        React.createElement("div",{className:"covops-intro-box"},
          React.createElement("div",{className:"tutorial-portrait-slot",style:{width:100,height:132}},
            React.createElement("img",{src:TUTORIAL_CHARACTERS.nichols.portrait,alt:"George Nichols",onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
            React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},"GN")
          ),
          React.createElement("div",{className:"tutorial-copy"},
            React.createElement("div",{className:"tutorial-speaker-name"},"SIGNAL LOST"),
            React.createElement("div",{className:"tutorial-text"},"\"That's it, Director — Command's gone dark. Let's regroup.\""),
            React.createElement("button",{className:"mbtn covops-btn",style:{marginTop:12},onClick:covopsExitToHQ},"◈ RETURN TO HQ")
          )
        )
      )
    );
  }

  // ── ACHIEVEMENTS ──
  if(screen==="achievements")return React.createElement("div",{className:"full-panel"},
    React.createElement("div",{className:"full-panel-header"},
      React.createElement("div",{className:"full-panel-title"},`◈ ACHIEVEMENTS (${achievements.length}/${ACHIEVEMENT_DEFS.length})`),
      React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>setScreen("hq")},"← BACK")
    ),
    React.createElement("div",{className:"full-panel-body"},
      React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:14}},"Once earned, a milestone is checked off for good."),
      ACHIEVEMENT_DEFS.map(a=>{
        const done=achievements.includes(a.key);
        return React.createElement("div",{key:a.key,className:"hq-file-card",style:{cursor:"default",opacity:done?1:0.55}},
          React.createElement("div",{className:"hq-file-icon",style:{color:done?"var(--green)":"var(--text3)"}},done?"✔":"▢"),
          React.createElement("div",{className:"hq-file-info"},
            React.createElement("div",{className:"hq-file-label"},a.title),
            React.createElement("div",{className:"hq-file-desc"},a.desc)
          )
        );
      })
    )
  );

  if(screen==="otherworldly")return React.createElement("div",{style:{position:"relative",minHeight:"100vh",backgroundColor:"#080a19",backgroundImage:`linear-gradient(0deg,rgba(0,0,0,.8),transparent 65%),url("${OTHERWORLDLY_IMAGES[otherImage]}")`,backgroundSize:"cover",backgroundPosition:"center",display:"flex",flexDirection:"column",justifyContent:"flex-end",padding:24,boxSizing:"border-box"}},
    otherStep<OTHERWORLDLY_DIALOGUE.length?React.createElement("div",{style:{display:"flex",gap:16,alignItems:"center",background:"rgba(0,0,0,.78)",padding:16,borderRadius:8,color:"#fff",maxWidth:850,margin:"0 auto",width:"100%",boxSizing:"border-box"}},
      React.createElement("img",{src:ALL_HERO_DEFS.find(h=>h.isJohn)?.portrait,alt:"John",style:{width:90,maxWidth:"22%",borderRadius:4}}),
      React.createElement("div",{style:{flex:1,lineHeight:1.6}},React.createElement("strong",null,"John"),React.createElement("div",null,OTHERWORLDLY_DIALOGUE[otherStep]),React.createElement("button",{className:"mbtn",onClick:()=>setOtherStep(i=>i+1)},"CONTINUE ▶"))
    ):React.createElement("button",{className:"mbtn",style:{alignSelf:"center",background:"#a51d27",color:"white"},onClick:()=>setScreen("hq")},"John, take me back")
  );

  // ── ENDINGS ──
  if(screen==="endings")return React.createElement("div",{className:"full-panel"},
    React.createElement("div",{className:"full-panel-header"},
      React.createElement("div",{className:"full-panel-title"},`◈ ENDINGS (${endings.length}/${ENDING_DEFS.length})`),
      React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>setScreen("hq")},"← BACK")
    ),
    React.createElement("div",{className:"full-panel-body"},
      React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:14}},"Each ending is locked until you actually win or lose the game under the conditions that unlock it."),
      ["loss","win"].map(kind=>React.createElement(React.Fragment,{key:kind},
        React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--text3)",letterSpacing:1,margin:"10px 0 6px"}},kind==="loss"?"DEFEAT ENDINGS":"VICTORY ENDINGS"),
        ENDING_DEFS.filter(e=>e.kind===kind).map(e=>{
          const done=endings.includes(e.key);
          return React.createElement("div",{key:e.key,className:"hq-file-card",style:{cursor:"default",alignItems:"flex-start",gap:12}},
            done?React.createElement("img",{src:e.portrait,alt:e.title,style:{width:70,borderRadius:4,border:"1px solid var(--border)",flexShrink:0},onError:ev=>{ev.target.style.display="none";}}):
              React.createElement("div",{className:"hq-file-icon",style:{color:"var(--text3)"}},"▢"),
            React.createElement("div",{className:"hq-file-info"},
              React.createElement("div",{className:"hq-file-label",style:{color:done?"var(--gold)":"var(--text2)"}},done?e.title:"??? — LOCKED"),
              React.createElement("div",{className:"hq-file-desc"},done?e.text:e.trigger),
              done&&e.key==="otherworldly"&&React.createElement("button",{className:"mbtn",style:{background:"#a51d27",color:"white",marginTop:8},onClick:()=>{setOtherStep(0);setOtherImage(0);setScreen("otherworldly");}},"🔴 ...")
            )
          );
        })
      ))
    )
  );

  // ── ACKNOWLEDGEMENTS ──
  if(screen==="acknowledgements")return React.createElement("div",{className:"full-panel"},
    React.createElement("div",{className:"full-panel-header"},
      React.createElement("div",{className:"full-panel-title"},"◈ ACKNOWLEDGEMENTS"),
      React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>setScreen("hq")},"← BACK")
    ),
    React.createElement("div",{className:"full-panel-body"},
      React.createElement("div",{style:{maxWidth:600,margin:"0 auto",padding:"20px 12px"}},
        React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:13,color:"var(--gold)",letterSpacing:2,marginBottom:16,textAlign:"center"}},"FROM THE DEVELOPER"),
        React.createElement("div",{style:{fontSize:13,color:"var(--text2)",lineHeight:2,whiteSpace:"pre-wrap",textAlign:"center"}},
          "Hello, and thank you for playing my very first videogame. WSPA was a trial run in trying to learn more about coding, AI, and a chance to create a fun superhero universe as I prepare for larger and more unique projects. I hope you enjoy the humor, the scaling, and the strategy.\n\nThis project uses AI for the coding and the art, and it certainly snuck in help on the creative side as well, but I did my best to limit this. Because of this, and more particularly because of the AI use of art, I do not feel comfortable charging anything for this work at this time. Any similarities to real people or events is coincidence.\n\nInstead, my sincere hope is that you enjoy the game, explore different strategies, and have fun with the lore. The single greatest payment I could receive is engagement, feedback, and peoples favorite and least favorite aspects of the game.\n\nThank you for playing! Go save the world!"
        ),
        React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--accent)",textAlign:"center",marginTop:24,letterSpacing:2}},"— JCKC Gaming")
      )
    )
  );

  // ── SHOP ──
  if(screen==="shop")return React.createElement("div",{className:"full-panel"},
    React.createElement("div",{className:"full-panel-header"},
      React.createElement("div",{className:"full-panel-title"},"🛒 HERO SHOP"),
      React.createElement("div",{style:{display:"flex",gap:8,alignItems:"center"}},
        React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--gold)"}},"BANK: "+bank+" PTS"),
        React.createElement("button",{className:"mbtn red",style:{padding:"4px 12px"},onClick:resetGame},"↺ RESET GAME"),
        React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>{setShopMsg("");setScreen("hq");}},"← BACK")
      )
    ),
    React.createElement("div",{className:"full-panel-body"},
      shopMsg&&React.createElement("div",{style:{fontSize:12,color:"var(--green)",marginBottom:10}},shopMsg),
      React.createElement("div",{style:{fontSize:12,color:"var(--text3)",marginBottom:12}},`Purchase locked heroes for ${SHOP_PRICE} points each. Purchased heroes are unlocked in all future games.`),
      (()=>{
        const adHeroes=getRecruitableHeroes().filter(h=>!hotUnlocked.includes(h.title));
        if(!adHeroes.length)return null;
        return React.createElement("div",{className:"ad-section"},
          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--gold)",letterSpacing:2,marginBottom:4}},"📺 UNLOCK BY WATCHING AN AD"),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:8}},`Each ad unlocks the hero for your next game only. After ${AD_WATCHES_REQUIRED} ads, they can join permanently through Heroes of Tomorrow.`),
          adHeroes.map(h=>{
            const n=adProg[h.title]||0;const pending=adPending.includes(h.title);
            return React.createElement("div",{key:h.title,className:"ad-row"},
              React.createElement("div",{style:{flex:1,fontSize:12}},h.title),
              React.createElement("div",{className:"ad-pips"},Array.from({length:AD_WATCHES_REQUIRED}).map((_,i)=>React.createElement("div",{key:i,className:"ad-pip"+(i<n?" on":"")}))),
              React.createElement("button",{className:"shop-buy-btn",style:{width:"auto",padding:"4px 10px"},disabled:pending,onClick:()=>flipAd(h.title)},pending?"✓ READY NEXT GAME":"WATCH AD")
            );
          })
        );
      })(),
      React.createElement("div",{className:"shop-grid"},
        SHOP_LOCK_TITLES.map(title=>{
          const hdef=ALL_HERO_DEFS.find(h=>h.title===title);
          if(!hdef)return null;
          const owned=ownedShop.includes(title);
          return React.createElement("div",{key:title,className:"shop-card"+(owned?" owned":"")},
            React.createElement("div",{className:"shop-card-name"},hdef.title),
            React.createElement("div",{className:"shop-card-meta"},`${hdef.cls.toUpperCase()} · PWR ${hdef.basePower} · HP ${hdef.baseHP}`),
            React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:8,lineHeight:1.5}},hdef.personality.slice(0,80)+"…"),
            React.createElement("div",{className:"shop-card-price"},owned?"✓ OWNED":bank>=SHOP_PRICE?`${SHOP_PRICE} PTS`:`${SHOP_PRICE} PTS (need ${SHOP_PRICE-bank} more)`),
            React.createElement("button",{className:"shop-buy-btn",disabled:owned||bank<SHOP_PRICE,onClick:()=>buyShopHero(title)},owned?"OWNED":"PURCHASE")
          );
        })
      ),
      React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--purple)",letterSpacing:2,margin:"18px 0 8px",borderBottom:"1px solid var(--border)",paddingBottom:4}},"◈ VILLAIN ROSTER — UNLOCK FOR 100 PTS"),
      React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:10}},"Unlocked villains may appear as threats or become redeemable heroes."),
      React.createElement("div",{className:"shop-grid"},
        SHOP_VILLAIN_TITLES.map(title=>{
          const vdef=VILLAIN_DEFS.find(v=>v.title===title);
          if(!vdef)return null;
          const owned=ownedShop.includes("v_"+title);
          return React.createElement("div",{key:title,className:"shop-card villain-shop-card"+(owned?" owned":"")},
            React.createElement("div",{className:"shop-card-name",style:{color:"var(--purple)"}},vdef.title),
            React.createElement("div",{className:"shop-card-meta"},`${vdef.cls.toUpperCase()} · PWR ${vdef.basePower} · HP ${vdef.baseHP}`),
            React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:8,lineHeight:1.5}},vdef.personality.slice(0,80)+"…"),
            React.createElement("div",{className:"shop-card-price"},owned?"✓ OWNED":bank>=SHOP_VILLAIN_PRICE?`${SHOP_VILLAIN_PRICE} PTS`:`${SHOP_VILLAIN_PRICE} PTS (need ${SHOP_VILLAIN_PRICE-bank} more)`),
            React.createElement("button",{className:"shop-buy-btn",style:{borderColor:"var(--purple)",color:"var(--purple)"},disabled:owned||bank<SHOP_VILLAIN_PRICE,onClick:()=>buyShopVillain(title)},owned?"OWNED":"PURCHASE")
          );
        })
      )
    )
  );

  // ── CODEX ──
  if(screen==="codex")return React.createElement("div",{className:"full-panel"},
    React.createElement("div",{className:"full-panel-header"},
      React.createElement("div",{className:"full-panel-title"},"📖 INFORMATION CODEX"),
      React.createElement("div",{style:{display:"flex",gap:8,alignItems:"center"}},
        React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--gold)"}},"BANK: "+bank+" PTS"),
        React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>setScreen("hq")},"← BACK")
      )
    ),
    React.createElement("div",{className:"full-panel-body"},
      React.createElement("div",{style:{fontSize:9,color:"var(--text3)",marginBottom:10}},"Unlock any entry for 1 point. Entries remain unlocked permanently."),
      React.createElement("div",{className:"tabs"},
        ["hero","villain","threat"].map(tab=>React.createElement("button",{key:tab,className:"tab"+(codexTab===tab?" active":""),onClick:()=>setCodexTab(tab)},tab==="hero"?"HEROES":tab==="villain"?"SUPERVILLAINS":"THREATS"))
      ),
      React.createElement("div",{className:"codex-grid"},
        CODEX_ENTRIES.filter(e=>e.category===codexTab).map(e=>{
          const unlocked=codexUnlocked.includes(e.id);
          return React.createElement("div",{key:e.id,className:"codex-card"+(unlocked?"":" locked-codex"),onClick:()=>!unlocked&&buyCodexEntry(e.id)},
            React.createElement("div",{className:"codex-card-title"},
              React.createElement("span",null,e.name),
              !unlocked&&React.createElement("span",{className:"codex-unlock-cost"},"1 PT")
            ),
            unlocked?React.createElement("div",{className:"codex-card-body"},
              e.category==="hero"&&React.createElement("div",null,
                e.portrait&&React.createElement("img",{src:e.portrait,alt:e.name,style:{width:"100%",maxWidth:160,height:"auto",display:"block",margin:"0 auto 10px",borderRadius:4,border:"1px solid var(--border2)",objectFit:"cover"}}),
                React.createElement("div",null,React.createElement("b",null,"Real Name: "),e.realName),
                React.createElement("div",null,React.createElement("b",null,"Class: "),e.cls?.toUpperCase()," · PWR ",e.power," · HP ",e.hp),
                React.createElement("div",null,React.createElement("b",null,"Bio: "),e.personality),
                React.createElement("div",null,React.createElement("b",null,"Abilities: "),e.abilities),
                React.createElement("div",null,React.createElement("b",null,"Weaknesses: "),e.weaknesses),
                e.special&&React.createElement("div",null,React.createElement("b",null,"Special: "),e.special),
                e.affiliates&&e.affiliates.length>0&&React.createElement("div",null,React.createElement("b",null,"Affiliates: "),e.affiliates.join(", ")),
                e.secret&&React.createElement("div",{style:{color:"#ff8844"}},React.createElement("b",null,"⚠ Secret: "),e.secret),
                e.backstory&&React.createElement("div",{style:{marginTop:10,paddingTop:8,borderTop:"1px solid var(--border)",color:"var(--text3)",fontSize:14,lineHeight:1.7,fontStyle:"italic"}},React.createElement("b",{style:{color:"var(--accent)",fontStyle:"normal",display:"block",marginBottom:4,fontSize:13,letterSpacing:1}},"◈ ANALYST FILE"),e.backstory)
              ),
              e.category==="villain"&&React.createElement("div",null,
                e.portrait&&React.createElement("img",{src:e.portrait,alt:e.name,style:{width:"100%",maxWidth:160,height:"auto",display:"block",margin:"0 auto 10px",borderRadius:4,border:"1px solid var(--purple)",objectFit:"cover",opacity:0.85}}),
                React.createElement("div",null,React.createElement("b",null,"Real Name: "),e.realName),
                React.createElement("div",null,React.createElement("b",null,"Class: "),e.cls?.toUpperCase()," · PWR ",e.power," · HP ",e.hp),
                React.createElement("div",null,React.createElement("b",null,"Bio: "),e.personality),
                React.createElement("div",null,React.createElement("b",null,"Abilities: "),e.abilities),
                React.createElement("div",null,React.createElement("b",null,"Weaknesses: "),e.weaknesses),
                e.special&&React.createElement("div",null,React.createElement("b",null,"Special: "),e.special),
                e.affiliates&&e.affiliates.length>0&&React.createElement("div",null,React.createElement("b",null,"Affiliates: "),e.affiliates.join(", ")),
                e.backstory&&React.createElement("div",{style:{marginTop:10,paddingTop:8,borderTop:"1px solid var(--border)",color:"var(--text3)",fontSize:14,lineHeight:1.7,fontStyle:"italic"}},React.createElement("b",{style:{color:"var(--purple)",fontStyle:"normal",display:"block",marginBottom:4,fontSize:13,letterSpacing:1}},"◈ ANALYST FILE"),e.backstory)
              ),
              e.category==="threat"&&React.createElement("div",null,
                React.createElement("div",null,React.createElement("b",null,"Location: "),e.loc),
                React.createElement("div",null,React.createElement("b",null,"Priority: "),P_LABELS[e.priority]||e.priority," · ",e.type?.toUpperCase()),
                React.createElement("div",null,e.desc),
                React.createElement("div",null,React.createElement("b",null,"Reward: "),e.reward+" pts")
              )
            ):React.createElement("div",{className:"codex-card-body",style:{color:"var(--text3)",fontStyle:"italic"}},"[LOCKED — click to unlock for 1 pt]")
          );
        })
      )
    )
  );

  // ── TEAM DEVELOPMENT ──
  if(screen==="teamdev")return React.createElement("div",{className:"full-panel"},
    React.createElement("div",{className:"full-panel-header"},
      React.createElement("div",{className:"full-panel-title"},"◈ TEAM DEVELOPMENT"),
      React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>setScreen("hq")},"← BACK")
    ),
    React.createElement("div",{className:"full-panel-body"},
      React.createElement("div",{style:{fontSize:12,color:"var(--text3)",marginBottom:14,maxWidth:640}},"Build one named team from any heroes on the roster. This is a roleplay feature only — team members get no combat bonus for being on the team. In the Deploy Heroes screen during a mission, a button will let you deploy your team's presently-available members in one click."),
      React.createElement("div",{style:{display:"flex",gap:8,alignItems:"center",marginBottom:16,flexWrap:"wrap"}},
        React.createElement("div",{style:{fontSize:10,color:"var(--text2)",fontFamily:"var(--font-head)"}},"TEAM NAME:"),
        React.createElement("input",{className:"menu-input",style:{width:220},value:team.name,onChange:e=>setTeamName(e.target.value),placeholder:"e.g. The A Team"})
      ),
      React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--purple)",letterSpacing:1,margin:"10px 0"}},`CURRENT ROSTER — ${team.members.length} MEMBER${team.members.length!==1?"S":""}`),
      React.createElement("div",{className:"shop-grid"},
        ALL_HERO_DEFS.map(h=>{
          const on=team.members.includes(h.title);
          return React.createElement("div",{key:h.id,className:"shop-card"+(on?" owned":""),style:{cursor:"pointer"},onClick:()=>toggleTeamMember(h.title)},
            React.createElement("div",{className:"shop-card-name"},h.title),
            React.createElement("div",{className:"shop-card-meta"},`${h.cls.toUpperCase()} · PWR ${h.basePower}`),
            React.createElement("div",{className:"shop-card-price",style:{color:on?"var(--green)":"var(--text3)"}},on?"✓ ON TEAM":"click to add"),
            React.createElement("button",{className:"shop-buy-btn",style:on?{borderColor:"var(--red)",color:"var(--red)"}:{}},on?"REMOVE":"ADD")
          );
        })
      )
    )
  );

  // ── THE FRANCO SHOW ──
  if(screen==="franco"){
    const heroRank=[...ALL_HERO_DEFS].sort((a,b)=>b.basePower-a.basePower);
    const villRank=[...VILLAIN_DEFS].sort((a,b)=>b.basePower-a.basePower);
    const questions=[
      {q:"Does Sakura have what it takes to be the GOAT?",a:"Sakura isn't even the GOAT in her own family. Her mother Kimiko was a beast."},
      {q:"Who would win in a fight between Captain Shamrock and Skull Crusher?",a:"The Audience."},
      {q:"Who are the top 5 heroes right now?",a:"John. Anything else is a cope. Pure, undiluted cope. At #2 I've got TCK. Generational talent. Absolute legend. My #3 is The Anchor. It pains me to say it, I know he lost to a shrimp but we forget how much of a menace Jordan P. Shrimperson was. My #4 is Morgana. If she's moving, everybody's moving. Seriously. Underrated player. Not able to put up the numbers of the players above her but you'll feel it if she's gone! My #5, it's gotta go with Ironside. Yeah, I said it."},
      {q:"Who is the most powerful villain right now?",a:"Maniac. Not even close. Silphana would be next, but she does not want the smoke with Maniac. Maniac lives rent free in the mind of every hero, every director."},
      {q:"Who was the GOAT of the Golden Age?",a:"Hughes Captain Shamrock. Maybe Jordan P. Shrimperson if he took on more fights. I stand by it. The Monster of Mariana, the Icon of Iberia, Sultan of the Sea was no joke."},
      {q:"Who was the GOAT of the Silver Age?",a:"Cinderman would tell you it's him. Anyone on continental Europe says Elegus. Anyone in Ireland or The Americas says Captain Shamrock. Some contrarian liar will say The Anchor or Seraph. In Asia, they argue for Kimiko's Dragon Of the Daimyo."},
      {q:"Why is being the WSPA Director so stressful?",a:"It's not."},
      {q:"Who was your favorite hero growing up?",a:"Oh? I had a crush on Lamentia when I was a boy. She wasn't winning any Goat debates except the GOAT of my grade school heart. As a teen, I was old enough to watch the Carrigan Elegus fight. Changed my life."},
      {q:"How powerful are today's heroes compared to previous generations?",a:"There's more heroes now than there were in the past. WSPA's power levels get leaked pretty often, and if The Anchor is an 8.1, Elegus would've been an 8.5. Styles and Hughes would probably be about 8.3, but that's just my guess. Personally I think The Anchor is overrated though…"},
      {q:"Who are the most underrated heroes?",a:"Now this is where I get to prove myself. I'll give you my top 3. Number one? Dinosia. Team player. Fun powers that she uses creatively. Can't tank hits like a lot of her teammates, but she's got the speed of a falcon and the bite of a Tyrannosaur. Most of all, however, she's gotta be one of the smartest heroes we've ever had. That's gotta count for something. Number 2? Gummy Bear. When that man is on a team you can rest easy, he's going to hold it down. He doesn't ask for credit. It's not flashy, but it works. You can put him on any team. Not a hero I build a team around, but usually one of the first players I'm looking to add to a team. Number 3 would have to be The Flip. I know, I know. He was a top 5 guy once upon a time. A lot of people, myself included, had made accusations that he never reached his potential. Back in the silver age, we had thought he was going to be the #1 guy after Shamrock and Elegus retired, and it just didn't happen. But the silver age and modern age are different. The Flip was a top 5 hero when there were less heroes. I was too harsh on him. I called him the prince who never became king, but he's actually a generational hero. He's putting in his best work training the next generation, and for that, I'm willing to give him his crown back."},
      {q:"Can Blink become as powerful as her father?",a:"This one gets me in trouble with the network. Elegus is the man. He and Shamrock are the reason, I believe, why there are so many heroes in the modern age. Golden age heroes didn't last very long, but Elegus and Shamrock actually showed it could be a fruitful and fulfilling career. They trained and inspired the next gen. More people with powers saw what Elegus and Shamrock were doing and felt inspired. The truth is, when I see her fight versus the film of Elegus at her age, it's not a contest. By her age, he was already in the GOAT debate of his age. She's doing okay, but she's not even in my top 20 right now. I couldn't name a year he was active and wasn't top 5."},
      {q:"What are your thoughts on El Infinite?",a:"Fraud Alert."},
      {q:"Who are the top 5 villains in your opinion?",a:"I'll give you my favorites. Number 1, Niera is not a villain. She saved the world. Don't like her methods? I don't care. Girly they could never make me hate you. Number 2 has to be Scylla. She just misses her family. So do I ma'am. The most friendly for my job is Chelikere. Him taking on those 1 on 1's has really been useful for my evaluating heroes. Thanks boss! Number 4 would have to be Golgotha for reasons I won't discuss. Lastly, probably Argos because that's probably what I'd be like with that much money."}
    ];
    const activeQ=questions[francoQIdx!=null?francoQIdx:-1];
    return React.createElement("div",{className:"scene-screen",style:{backgroundImage:"url(portraits/Franco.jpg)"}},
      React.createElement("button",{className:"mbtn scene-back-btn",onClick:()=>{setScreen("hq");setFrancoQIdx(null);}},"← BACK"),
      React.createElement("div",{className:"scene-title"},"THE FRANCO SHOW"),
      React.createElement("div",{className:"scene-columns"},
        React.createElement("div",{className:"scene-side-list"},
          React.createElement("div",{className:"scene-side-title"},"VILLAIN POWER RANKINGS"),
          villRank.map((v,i)=>React.createElement("div",{key:v.id,className:"scene-rank-row"},`#${i+1} ${v.title}`," ",React.createElement("span",{style:{color:"var(--text3)"}},v.basePower)))
        ),
        React.createElement("div",{className:"scene-questions"},
          questions.map((qq,i)=>React.createElement("button",{key:i,className:"mbtn"+(francoQIdx===i?" purple":""),style:{display:"block",width:"100%",margin:"4px 0"},onClick:()=>{setFrancoQIdx(i);if(qq.q.includes("Golden Age")||qq.q.includes("Silver Age"))unlockAchievement("do_your_history");}},qq.q))
        ),
        React.createElement("div",{className:"scene-side-list"},
          React.createElement("div",{className:"scene-side-title"},"HERO POWER RANKINGS"),
          heroRank.map((h,i)=>React.createElement("div",{key:h.id,className:"scene-rank-row"},`#${i+1} ${h.title}`," ",React.createElement("span",{style:{color:"var(--text3)"}},h.basePower)))
        )
      ),
      React.createElement("div",{className:"tutorial-box",style:{position:"absolute"}},
        React.createElement("div",{className:"tutorial-portrait-slot"},
          React.createElement("img",{src:"portraits/Franco.jpg",alt:"Franco",onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
          React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},"F")
        ),
        React.createElement("div",{className:"tutorial-copy"},
          React.createElement("div",{className:"tutorial-speaker-name"},"FRANCO"),
          React.createElement("div",{className:"tutorial-text"},activeQ?activeQ.a:"Pick a question, Director — I've got opinions on all of it.")
        )
      )
    );
  }

  // ── HEROES OF TOMORROW ──
  if(screen==="hot"){
    const SILPHANA_STEPS=[
      {speaker:"george",text:"Director, I was able to find another prospect for WSPA. I think you're going to like her."},
      {speaker:"silphana",text:"I've done a lot of damage, but you never gave up on me. It's time to set things straight. Let's go save the world. The real way. And George?"},
      {speaker:"george",text:"Yeah?"},
      {speaker:"silphana",text:"Thanks… For everything. You were right. About everything. And… do you think we could get drinks after work today?"},
      {speaker:"george",text:"Nothing would make me happier."},
      {speaker:"silphana",text:"Nice. It's a date then..."}
    ];
    const silphanaShowing=silphanaProspectReady&&!hotUnlocked.includes("Silphana");
    const candidates=[...new Set([...HOT_LOCK_TITLES,...getRecruitableHeroes().map(h=>h.title).filter(t=>(adProg[t]||0)>=AD_WATCHES_REQUIRED),...redeemedProspectReady])].map(t=>ALL_HERO_DEFS.find(h=>h.title===t)||VILLAIN_DEFS.find(h=>h.title===t)).filter(Boolean);
    const remaining=candidates.filter(h=>!hotUnlocked.includes(h.title));
    const monologues={
      "Captain Shamrock":"Hi, I'm Amos. I'm the third Captain Shamrock. I may not be as big as my mentor, but everyone gets home on my watch. I don't need to save the world to make a difference. I've got what it takes, let's do this together.",
      "Skull Crusher":"I… I'd shake your hand but I haven't quite mastered not crushing it. I'm sorry. And I'm sorry about the plane. I shake my legs when I get nervous. I know I was born with a rare ability, and I have the chance to do real good. I just need your help. We'll do this together?",
      "The Dragon of the Daimyo":"Hi! You're the new director! It's so nice to meet you! Are we friends on social media? We are now! You don't have many followers do you? That's okay! Say cheese! Oh, you weren't smiling. That's fine. Are you okay with being in my new TV show? It's about me! All my friends are going to be in it as I save the world again! My parents are going to be so proud of me! Come on! Let's go!"
    };
    const isSilphana=hotPickedHero==="Silphana";
    const picked=hotPickedHero&&!isSilphana?candidates.find(h=>h.title===hotPickedHero):null;
    const allDone=remaining.length===0&&!silphanaShowing;
    const silphanaPortraitObj=VILLAIN_DEFS.find(v=>v.title==="Silphana");
    const curStep=isSilphana?SILPHANA_STEPS[silphanaStep-1]:null;
    const dispTitle=isSilphana?(curStep?.speaker==="george"?"George Nichols":"Silphana"):picked?picked.title:"George Nichols";
    const dispPortrait=isSilphana?(curStep?.speaker==="george"?TUTORIAL_CHARACTERS.nichols.portrait:silphanaPortraitObj?.portrait):picked?picked.portrait:TUTORIAL_CHARACTERS.nichols.portrait;
    return React.createElement("div",{className:"scene-screen",style:{backgroundImage:"url(portraits/WSPAHQ.jpg)"}},
      React.createElement("button",{className:"mbtn scene-back-btn",onClick:()=>{setScreen("hq");setHotPickedHero(null);setSilphanaStep(0);}},"← BACK"),
      React.createElement("div",{className:"scene-title"},"HEROES OF TOMORROW"),
      !allDone&&React.createElement("div",{className:"scene-columns",style:{gridTemplateColumns:"1fr"}},
        React.createElement("div",{className:"scene-side-list",style:{maxWidth:320}},
          React.createElement("div",{className:"scene-side-title"},"CANDIDATES"),
          remaining.map(h=>React.createElement("div",{key:h.id,className:"scene-rank-row hq-file-card",style:{cursor:"pointer",marginBottom:6},onClick:()=>setHotPickedHero(h.title)},h.title)),
          silphanaShowing&&React.createElement("div",{key:"silphana",className:"scene-rank-row hq-file-card",style:{cursor:"pointer",marginBottom:6},onClick:()=>{setHotPickedHero("Silphana");setSilphanaStep(1);}},"Silphana")
        )
      ),
      React.createElement("div",{className:"tutorial-box",style:{position:"absolute"}},
        React.createElement("div",{className:"tutorial-portrait-slot"},
          React.createElement("img",{src:dispPortrait,alt:dispTitle,onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
          React.createElement("div",{className:"tutorial-portrait-fallback",style:{display:"none"}},dispTitle.split(" ").map(w=>w[0]).join("").slice(0,3))
        ),
        React.createElement("div",{className:"tutorial-copy"},
          React.createElement("div",{className:"tutorial-speaker-name"},dispTitle.toUpperCase()),
          React.createElement("div",{className:"tutorial-text"},
            allDone?"We're looking for more prospects, Director.":
            isSilphana?(curStep?curStep.text:""):
            picked?(monologues[picked.title]||HOT_PROSPECT_LINES[picked.title]||AD_UNLOCK_LINE):
            "Hey Director. These are the heroes that the analysts believe will inspire the next generation. Which do you want to chat with first?"
          ),
          isSilphana&&silphanaStep<SILPHANA_STEPS.length&&React.createElement("button",{className:"tutorial-btn",onClick:()=>setSilphanaStep(s=>s+1)},"CONTINUE ▶"),
          isSilphana&&silphanaStep>=SILPHANA_STEPS.length&&React.createElement("button",{className:"tutorial-btn",onClick:()=>{unlockSilphana();setHotPickedHero(null);setSilphanaStep(0);}},"◈ WELCOME THEM TO THE ROSTER"),
          picked&&React.createElement("button",{className:"tutorial-btn",onClick:()=>{unlockHotHero(picked.title);setHotPickedHero(null);}},"◈ WELCOME THEM TO THE ROSTER"),
          allDone&&React.createElement("button",{className:"tutorial-btn",onClick:()=>setScreen("hq")},"◈ RETURN TO HQ")
        )
      )
    );
  }

  // ── CONFIDENTIAL (PASSWORD-GATED BRIEFINGS: KRONOS / TYPHON / MANIAC / WSPA) ──
  if(screen==="confidential"){
    if(!confUnlocked)return React.createElement("div",{className:"confidential-lock-screen"},
      React.createElement("div",{className:"confidential-lock-box"},
        React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--red)",letterSpacing:2,marginBottom:14}},"RESTRICTED — ENTER ACCESS CODE"),
        React.createElement("input",{className:"menu-input",type:"password",value:confPassInput,onChange:e=>{setConfPassInput(e.target.value);setConfError(false);},onKeyDown:e=>{if(e.key==="Enter")tryConfPass();},placeholder:"PASSWORD",autoFocus:true}),
        React.createElement("button",{className:"mbtn red",style:{marginTop:10},onClick:()=>tryConfPass()},"▶ RUN"),
        confError&&React.createElement("div",{style:{color:"var(--red)",fontSize:11,marginTop:10}},"Incorrect Password"),
        React.createElement("button",{className:"mbtn",style:{marginTop:24,borderColor:"var(--text3)",color:"var(--text3)"},onClick:()=>{setScreen("hq");setConfPassInput("");setConfError(false);}},"← ABORT")
      )
    );

    // ── WSPA: org chart & agency directory (its own layout) ──
    if(confUnlocked==="WSPA"){
      const allHeroesList=[...ALL_HERO_DEFS].sort((a,b)=>b.basePower-a.basePower);
      const orgBox=(label,sub,note,accent)=>React.createElement("div",{style:{border:`1px solid ${accent||"var(--text3)"}`,borderRadius:4,padding:"8px 12px",background:"rgba(255,255,255,.03)",textAlign:"center",minWidth:150}},
        React.createElement("div",{style:{fontSize:12,color:accent||"var(--text)",fontFamily:"var(--font-head)"}},label),
        sub&&React.createElement("div",{style:{fontSize:11,color:"var(--text2)",marginTop:2}},sub),
        note&&React.createElement("div",{style:{fontSize:10,color:"var(--red)",marginTop:2,fontStyle:"italic"}},note)
      );
      return React.createElement("div",{className:"full-panel",style:{background:"#000"}},
        React.createElement("div",{className:"full-panel-header"},
          React.createElement("div",{className:"full-panel-title"},"⚠ CONFIDENTIAL — W.S.P.A. AGENCY DIRECTORY"),
          React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>{setScreen("hq");setConfUnlocked(null);setConfPassInput("");}},"← EXIT")
        ),
        React.createElement("div",{className:"full-panel-body"},
          React.createElement("img",{src:"portraits/WSPAHQ.jpg",alt:"WSPA HQ",style:{width:"100%",maxWidth:420,borderRadius:4,border:"1px solid var(--text3)",display:"block",marginBottom:14}}),
          React.createElement("div",{style:{fontSize:12,color:"var(--text3)",marginBottom:16}},"World Security & Protection Agency"),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",letterSpacing:1,marginBottom:6,fontFamily:"var(--font-head)"}},"KNOWN ACCESS CODES"),
          React.createElement("div",{style:{display:"flex",gap:10,flexWrap:"wrap",marginBottom:20}},
            ["KRONOS","TYPHON","MANIAC","SILPHANA","LEVIATHAN","JOHN","TCK","AEROS","LEGENDS","ALI","HOT","WSPA","1234","AJ","PASSWORD","TIME","OCEAN"].map(p=>React.createElement("div",{key:p,style:{fontSize:11,color:"var(--text2)",border:"1px solid var(--text3)",borderRadius:4,padding:"4px 10px"}},p))
          ),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",letterSpacing:1,marginBottom:10,fontFamily:"var(--font-head)"}},"CURRENT ORGANIZATIONAL CHART"),
          React.createElement("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",gap:14,marginBottom:24}},
            orgBox(WSPA_ORG_CHART.director,null,null,"var(--gold)"),
            React.createElement("div",{style:{color:"var(--text3)"}},"│"),
            React.createElement("div",{style:{display:"flex",gap:16,flexWrap:"wrap",justifyContent:"center"}},
              WSPA_ORG_CHART.reports.map((r,i)=>React.createElement(React.Fragment,{key:i},orgBox(r.title,r.name,r.note)))
            ),
            React.createElement("div",{style:{color:"var(--text3)"}},"│"),
            React.createElement("div",{style:{display:"flex",gap:16,flexWrap:"wrap",justifyContent:"center"}},
              WSPA_ORG_CHART.analysts.map((a,i)=>React.createElement(React.Fragment,{key:i},orgBox(a.title,a.name,a.note,a.note?"var(--red)":null)))
            ),
            React.createElement("div",{style:{color:"var(--text3)"}},"│"),
            React.createElement("div",{style:{display:"flex",gap:12,flexWrap:"wrap",justifyContent:"center",maxWidth:760}},
              WSPA_ORG_CHART.departments.map((d,i)=>React.createElement(React.Fragment,{key:i},orgBox(d,null,null,"var(--accent)")))
            )
          ),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",letterSpacing:1,marginBottom:6,fontFamily:"var(--font-head)"}},"HEROES"),
          React.createElement("div",{style:{marginBottom:24,columns:2,maxWidth:500}},
            allHeroesList.map(h=>React.createElement("div",{key:h.id,className:"scene-rank-row"},h.title))
          ),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",letterSpacing:1,marginBottom:10,fontFamily:"var(--font-head)"}},"DEPUTY DIRECTOR LOG"),
          React.createElement("div",{style:{display:"flex",gap:20,flexWrap:"wrap"}},
            React.createElement("img",{src:"portraits/George_Nichols.jpg",alt:"George Nichols",style:{width:180,borderRadius:4,border:"1px solid var(--text3)",display:"block"}}),
            React.createElement("div",{style:{fontSize:13,color:"var(--text2)",lineHeight:1.8,flex:"1 1 300px"}},WSPA_NICHOLS_BRIEFING)
          )
        )
      );
    }

    // ── AEROS: recovered logs, own layout with the "Forward to George" reveal ──
    if(confUnlocked==="AEROS"){
      const aeros=CONFIDENTIAL_BRIEFINGS.AEROS;
      return React.createElement("div",{className:"full-panel",style:{background:"#000"}},
        React.createElement("div",{className:"full-panel-header"},
          React.createElement("div",{className:"full-panel-title"},aeros.heading),
          React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>{setScreen("hq");setConfUnlocked(null);setConfPassInput("");}},"← EXIT")
        ),
        React.createElement("div",{className:"full-panel-body"},
          React.createElement("div",{style:{display:"flex",gap:20,flexWrap:"wrap"}},
            React.createElement("div",{style:{flex:"1 1 280px"}},
              React.createElement("img",{src:aeros.portrait,alt:"Alexandria Aeros",style:{width:"100%",maxWidth:300,borderRadius:4,border:"1px solid var(--red)",display:"block",marginBottom:12}})
            ),
            React.createElement("div",{style:{flex:"2 1 400px"}},
              aeros.logs.map((log,i)=>React.createElement("div",{key:i,style:{fontSize:12,color:"var(--text2)",lineHeight:1.7,whiteSpace:"pre-line",marginBottom:16,borderLeft:"2px solid var(--red)",paddingLeft:10}},log)),
              !aerosSent?React.createElement("button",{className:"mbtn red",onClick:forwardAerosToGeorge},"▶ FORWARD TO GEORGE"):
              React.createElement("div",{style:{marginTop:10,display:"flex",gap:14,alignItems:"flex-start"}},
                React.createElement("img",{src:"portraits/George_Nichols.jpg",alt:"George Nichols",onError:e=>{e.target.style.display="none";},style:{width:70,borderRadius:4,border:"1px solid var(--text3)"}}),
                React.createElement("div",null,
                  aeros.georgeResponse.map((line,i)=>React.createElement("div",{key:i,style:{fontSize:13,color:"var(--gold)",fontStyle:"italic",marginBottom:6}},`"${line}"`))
                )
              )
            )
          ),
          hotUnlocked.includes("Silphana")&&aeros.epilogue&&React.createElement("div",{style:{marginTop:24,paddingTop:18,borderTop:"1px solid rgba(51,255,136,.3)"}},
            React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"#33ff88",letterSpacing:2,marginBottom:12}},"⟡ ONE LAST MESSAGE"),
            React.createElement("div",{style:{display:"flex",gap:14,alignItems:"flex-start",flexWrap:"wrap"}},
              React.createElement("div",{style:{width:90,flexShrink:0}},
                React.createElement("img",{src:aeros.epilogue.portrait,alt:"Lex",style:{width:90,borderRadius:4,border:"1px solid #33ff88",display:"block"},
                  onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
                React.createElement("div",{style:{display:"none",width:90,minHeight:90,border:"1px dashed #33ff88",borderRadius:4,alignItems:"center",justifyContent:"center",textAlign:"center",fontSize:8,color:"#33ff88",padding:4}},`Image not found: ${aeros.epilogue.portrait}`)
              ),
              React.createElement("div",{style:{flex:"1 1 260px"}},
                aeros.epilogue.lines.map((line,i)=>React.createElement("div",{key:i,style:{fontSize:13,color:"#33ff88",fontStyle:"italic",lineHeight:1.6,marginBottom:8,textShadow:"0 0 10px rgba(51,255,136,.25)"}},line))
              )
            )
          )
        )
      );
    }

    // ── ALI: farewell letter from the former Director (own layout) ──
    if(confUnlocked==="ALI"||CONFIDENTIAL_BRIEFINGS[confUnlocked]?.isAliLetter){
      const ali=CONFIDENTIAL_BRIEFINGS[confUnlocked];
      return React.createElement("div",{className:"full-panel",style:{background:"#000"}},
        React.createElement("div",{className:"full-panel-header"},
          React.createElement("div",{className:"full-panel-title"},ali.heading),
          React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>{setScreen("hq");setConfUnlocked(null);setConfPassInput("");}},"← EXIT")
        ),
        React.createElement("div",{className:"full-panel-body"},
          React.createElement("div",{style:{maxWidth:640,margin:"0 auto",padding:"20px 12px"}},
            ali.portrait&&React.createElement("img",{src:ali.portrait,alt:"Letter from Abbas Ali",style:{width:"100%",maxWidth:340,borderRadius:4,border:"1px solid var(--gold)",display:"block",margin:"0 auto 20px"},onError:e=>{e.target.style.display="none";}}),
            React.createElement("div",{style:{fontSize:14,color:"var(--gold)",fontStyle:"italic",marginBottom:16,lineHeight:1.8}},ali.salutation),
            ali.paragraphs.map((p,i)=>React.createElement("div",{key:i,style:{fontSize:13,color:"var(--text2)",lineHeight:1.9,whiteSpace:"pre-line",marginBottom:16}},p)),
            ali.afterword&&React.createElement("div",{style:{borderTop:"1px solid var(--border)",paddingTop:20,marginTop:24,fontSize:13,color:"var(--text2)",lineHeight:1.9,whiteSpace:"pre-line"}},ali.afterword),
            React.createElement("div",{style:{fontSize:13,color:"var(--gold)",fontStyle:"italic",textAlign:"right",marginTop:24}},ali.signoff)
          )
        )
      );
    }

    // ── LEGENDS: retired-hero archive by era (own layout) ──
    if(confUnlocked==="LEGENDS"){
      const legends=CONFIDENTIAL_BRIEFINGS.LEGENDS;
      const eraCard=l=>React.createElement("div",{key:l.title,style:{display:"flex",gap:10,alignItems:"flex-start",border:"1px solid var(--text3)",borderRadius:4,padding:"8px 12px",marginBottom:8,background:"rgba(255,255,255,.03)"}},
        l.portrait&&React.createElement("img",{src:l.portrait,alt:l.title,style:{width:56,height:56,objectFit:"cover",borderRadius:4,border:"1px solid var(--text3)",flexShrink:0,display:"block"},onError:e=>{e.target.style.display="none";}}),
        React.createElement("div",{style:{flex:1,minWidth:0}},
          React.createElement("div",{style:{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:6}},
            React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--text)"}},l.title),
            React.createElement("div",{style:{fontSize:10,color:"var(--red)",fontStyle:"italic"}},l.status)
          ),
          l.realName&&React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginTop:2}},l.realName),
          l.basePower!=null&&React.createElement("div",{style:{fontSize:11,color:"var(--gold)",marginTop:2}},`Power Level: ${l.basePower}`),
          l.abilities&&React.createElement("div",{style:{fontSize:11,color:"var(--text2)",marginTop:4,lineHeight:1.5}},l.abilities),
          l.backstory&&React.createElement("div",{style:{fontSize:11,color:"var(--gold)",fontStyle:"italic",marginTop:8,lineHeight:1.6,borderTop:"1px solid rgba(255,255,255,.08)",paddingTop:8}},l.backstory)
        )
      );
      const simpleRow=(t,s)=>React.createElement("div",{key:t,className:"scene-rank-row",style:{display:"flex",justifyContent:"space-between",gap:10}},
        React.createElement("span",null,t),React.createElement("span",{style:{color:"var(--text3)",fontStyle:"italic",fontSize:10}},s)
      );
      const villainCard=v=>React.createElement("div",{key:v.title,style:{display:"flex",gap:10,alignItems:"flex-start",border:"1px solid var(--red)",borderRadius:4,padding:"8px 12px",marginBottom:8,background:"rgba(255,0,0,.05)"}},
        v.portrait&&React.createElement("img",{src:v.portrait,alt:v.title,style:{width:56,height:56,objectFit:"cover",borderRadius:4,border:"1px solid var(--text3)",flexShrink:0,display:"block"},onError:e=>{e.target.style.display="none";}}),
        React.createElement("div",{style:{flex:1,minWidth:0}},
          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--red)"}},v.title),
          v.realName&&React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginTop:2}},v.realName),
          v.basePower!=null&&React.createElement("div",{style:{fontSize:11,color:"var(--gold)",marginTop:2}},`Power Level: ${v.basePower}`),
          v.abilities&&React.createElement("div",{style:{fontSize:11,color:"var(--text2)",marginTop:4,lineHeight:1.5}},v.abilities)
        )
      );
      const threatRow=t=>React.createElement("div",{key:t.id,className:"scene-rank-row",style:{display:"flex",flexDirection:"column",gap:2,padding:"6px 0",borderBottom:"1px solid rgba(255,255,255,.06)"}},
        React.createElement("div",{style:{display:"flex",justifyContent:"space-between",gap:10}},
          React.createElement("span",{style:{color:"var(--text)"}},t.name),
          React.createElement("span",{style:{color:"var(--text3)",fontStyle:"italic",fontSize:10}},t.loc)
        ),
        React.createElement("div",{style:{fontSize:10,color:"var(--text3)"}},t.desc)
      );
      return React.createElement("div",{className:"full-panel",style:{background:"#000"}},
        React.createElement("div",{className:"full-panel-header"},
          React.createElement("div",{className:"full-panel-title"},legends.heading),
          React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>{setScreen("hq");setConfUnlocked(null);setConfPassInput("");}},"← EXIT")
        ),
        React.createElement("div",{className:"full-panel-body"},
          React.createElement("div",{style:{border:"1px solid var(--gold)",borderRadius:4,padding:"10px 12px",marginBottom:18,background:"rgba(255,215,0,.05)"}},
            React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--gold)",letterSpacing:1,marginBottom:6}},"DIRECTOR ERA — ACTIVE MISSION ROSTER"),
            React.createElement("div",{style:{fontSize:10,color:"var(--text3)",marginBottom:8}},"Controls which era's heroes, villains, and threats populate BEGIN COMMAND. Does not affect the tutorial or anything else in Headquarters."),
            React.createElement("div",{style:{display:"flex",gap:6}},
              [["modern","MODERN"],["golden","GOLDEN"],["silver","SILVER"]].map(([v,label])=>
                React.createElement("button",{key:v,className:"mbtn"+(ageMode===v?" purple":""),style:{padding:"5px 14px",fontSize:11},onClick:()=>chooseAgeMode(v)},label)
              )
            ),
            ageMode!=="modern"&&React.createElement("div",{style:{fontSize:9,color:"var(--gold)",marginTop:8}},
              `Your next BEGIN COMMAND run will deploy as Director of the ${ageMode==="golden"?"Golden":"Silver"} Age.`)
          ),
          React.createElement("div",{style:{fontSize:13,color:"var(--text2)",lineHeight:1.8,marginBottom:10}},legends.desc),
          React.createElement("div",{style:{fontSize:12,color:"var(--red)",fontStyle:"italic",marginBottom:20,lineHeight:1.6}},legends.quote),

          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--gold)",letterSpacing:1,marginBottom:8}},"MODERN AGE HEROES — DECEASED / RETIRED / MIA"),
          React.createElement("div",{style:{marginBottom:22}},MODERN_AGE_LEGENDS.map(l=>simpleRow(l.title,l.status))),

          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--gold)",letterSpacing:1,marginBottom:8}},"SILVER AGE"),
          React.createElement("div",{style:{marginBottom:10}},[...SILVER_AGE_DEFS,IRON_LEGEND_DEF].map(eraCard)),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:6}},`Still active heroes who also served in the Silver Age: ${SILVER_AGE_CROSSOVER.join(", ")}.`),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:16}},`Silver Age losses with few records: ${SILVER_AGE_LOST_RECORDS.join(", ")}.`),
          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--red)",letterSpacing:1,marginBottom:8}},"SILVER AGE SUPERVILLAINS"),
          React.createElement("div",{style:{marginBottom:6}},SILVER_AGE_VILLAIN_DEFS.map(villainCard)),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:22}},`Also active in this era: ${SHARED_AGE_VILLAINS.join(", ")}.`),

          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--gold)",letterSpacing:1,marginBottom:8}},"GOLDEN AGE"),
          React.createElement("div",{style:{marginBottom:10}},[...GOLDEN_AGE_DEFS,IRON_LEGEND_DEF].map(eraCard)),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:6}},`Still active heroes who also served in the Golden Age: ${GOLDEN_AGE_CROSSOVER.join(", ")}.`),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:16}},`Golden Age losses with few records: ${GOLDEN_AGE_LOST_RECORDS.join(", ")}.`),
          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--red)",letterSpacing:1,marginBottom:8}},"GOLDEN AGE SUPERVILLAINS"),
          React.createElement("div",{style:{marginBottom:6}},GOLDEN_AGE_VILLAIN_DEFS.map(villainCard)),
          React.createElement("div",{style:{fontSize:11,color:"var(--text3)",marginBottom:22}},`Also active in this era: ${SHARED_AGE_VILLAINS.join(", ")}.`),

          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--gold)",letterSpacing:1,marginBottom:8}},"SILVER AGE THREATS"),
          React.createElement("div",{style:{marginBottom:22}},SILVER_AGE_THREATS.map(threatRow)),

          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:12,color:"var(--gold)",letterSpacing:1,marginBottom:8}},"GOLDEN AGE THREATS"),
          React.createElement("div",null,GOLDEN_AGE_THREATS.map(threatRow))
        )
      );
    }

    const specialBriefing=CONFIDENTIAL_BRIEFINGS[confUnlocked];
    if(specialBriefing&&["chat","diary","message"].includes(specialBriefing.kind))return React.createElement("div",{className:"full-panel",style:{background:"#000"}},
      React.createElement("div",{className:"full-panel-header"},React.createElement("div",{className:"full-panel-title"},specialBriefing.heading),React.createElement("button",{className:"mbtn",onClick:()=>{setScreen("hq");setConfUnlocked(null);setConfPassInput("");}},"← EXIT")),
      React.createElement("div",{className:"full-panel-body"},
        specialBriefing.portrait&&React.createElement("img",{src:specialBriefing.portrait,alt:confUnlocked,style:{width:"100%",maxWidth:360,borderRadius:4,border:"1px solid var(--text3)",display:"block",marginBottom:16}}),
        specialBriefing.text&&React.createElement("div",{style:{whiteSpace:"pre-wrap",lineHeight:1.8,color:"var(--text2)"}},specialBriefing.text),
        specialBriefing.entries&&specialBriefing.entries.map((entry,i)=>React.createElement("div",{key:i,style:{display:"grid",gridTemplateColumns:"70px 1fr",gap:12,borderBottom:"1px solid #333",padding:"10px 0",lineHeight:1.6}},React.createElement("b",{style:{color:"var(--gold)"}},entry[0]),React.createElement("span",{style:{color:"var(--text2)"}},entry[1]))),
        specialBriefing.messages&&specialBriefing.messages.map((entry,i)=>React.createElement("div",{key:i,style:{display:"grid",gridTemplateColumns:"110px 1fr",gap:12,borderBottom:"1px solid #333",padding:"10px 0",lineHeight:1.6}},React.createElement("b",{style:{color:"var(--gold)"}},entry.speaker),React.createElement("span",{style:{color:"var(--text2)"}},entry.text)))));

    // ── KRONOS / TYPHON / MANIAC: shared briefing layout ──
    const briefing=CONFIDENTIAL_BRIEFINGS[confUnlocked];
    const heroList=ALL_HERO_DEFS.filter(h=>!h.isJohn&&!briefing.excludeTitles.includes(h.title)).sort((a,b)=>b.basePower-a.basePower);
    return React.createElement("div",{className:"full-panel",style:{background:"#000"}},
      React.createElement("div",{className:"full-panel-header"},
        React.createElement("div",{className:"full-panel-title"},briefing.heading),
        React.createElement("button",{className:"mbtn",style:{padding:"4px 12px"},onClick:()=>{setScreen("hq");setConfUnlocked(null);setConfPassInput("");}},"← EXIT")
      ),
      React.createElement("div",{className:"full-panel-body"},
        React.createElement("div",{style:{display:"flex",gap:20,flexWrap:"wrap"}},
          React.createElement("div",{style:{flex:"1 1 320px"}},
            React.createElement("img",{src:briefing.portrait,alt:confUnlocked,style:{width:"100%",maxWidth:340,borderRadius:4,border:"1px solid var(--red)",display:"block",marginBottom:12}}),
            briefing.extraImages&&briefing.extraImages.map((img,i)=>React.createElement("div",{key:i,style:{marginBottom:12}},
              React.createElement("img",{src:img.src,alt:img.caption||confUnlocked,style:{width:"100%",maxWidth:340,borderRadius:4,border:"1px solid var(--text3)",display:"block"}}),
              img.caption&&React.createElement("div",{style:{fontSize:10,color:"var(--text3)",fontStyle:"italic",marginTop:4,textAlign:"center"}},img.caption)
            )),
            React.createElement("div",{style:{fontSize:13,color:"var(--text2)",lineHeight:1.8}},briefing.desc)
          ),
          React.createElement("div",{style:{flex:"1 1 260px"}},
            React.createElement("div",{style:{fontSize:12,color:"var(--red)",fontStyle:"italic",marginBottom:10,lineHeight:1.6,whiteSpace:"pre-line"}},briefing.quote),
            briefing.secondQuote&&React.createElement("div",{style:{fontSize:12,color:"var(--text2)",fontStyle:"italic",marginBottom:10,lineHeight:1.6}},briefing.secondQuote),
            briefing.secretTrait&&React.createElement("div",{style:{fontSize:12,color:"#ff8844",marginBottom:14,lineHeight:1.6}},React.createElement("b",null,"⚠ Secret: "),briefing.secretTrait),
            React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"var(--text3)",letterSpacing:1,marginBottom:6}},"FULL ROSTER — SINGLE COMBAT LOSS PROJECTIONS"),
            heroList.map(h=>React.createElement("div",{key:h.id,className:"scene-rank-row"},h.title))
          )
        ),
        briefing.epilogue&&hotUnlocked.includes("Silphana")&&React.createElement("div",{style:{marginTop:24,paddingTop:18,borderTop:"1px solid rgba(51,255,136,.3)"}},
          React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:11,color:"#33ff88",letterSpacing:2,marginBottom:12}},"⟡ ONE LAST MESSAGE"),
          React.createElement("div",{style:{display:"flex",gap:14,alignItems:"flex-start",flexWrap:"wrap"}},
            React.createElement("div",{style:{width:90,flexShrink:0}},
              React.createElement("img",{src:briefing.epilogue.portrait,alt:"Lex",style:{width:90,borderRadius:4,border:"1px solid #33ff88",display:"block"},
                onError:e=>{e.target.style.display="none";e.target.nextSibling.style.display="flex";}}),
              React.createElement("div",{style:{display:"none",width:90,minHeight:90,border:"1px dashed #33ff88",borderRadius:4,alignItems:"center",justifyContent:"center",textAlign:"center",fontSize:8,color:"#33ff88",padding:4}},`Image not found: ${briefing.epilogue.portrait}`)
            ),
            React.createElement("div",{style:{flex:"1 1 260px"}},
              briefing.epilogue.lines.map((line,i)=>React.createElement("div",{key:i,style:{fontSize:13,color:"#33ff88",fontStyle:"italic",lineHeight:1.6,marginBottom:8,textShadow:"0 0 10px rgba(51,255,136,.25)"}},line))
            )
          )
        )
      )
    );
  }

  // ── GAME OVER ──
  if(screen==="gameover")return React.createElement("div",{className:"menu"},
    gameOver==="win"?React.createElement(React.Fragment,null,
      React.createElement("div",{className:"jckc-label"},"JCKC GAMING"),
      React.createElement("div",{className:"menu-logo",style:{color:"var(--gold)"}},"VICTORY"),
      React.createElement("div",{className:"menu-sub"},`DIRECTOR ${directorName.toUpperCase()} — EARTH IS SAFE`),
      React.createElement("div",{style:{fontSize:14,color:"var(--gold)",fontFamily:"var(--font-head)"}},`${tierLabel.toUpperCase()} — ${score} PTS`),
      React.createElement("div",{style:{fontSize:12,color:"var(--text2)",textAlign:"center",maxWidth:380,lineHeight:1.8}},
        winTier<2?`You reached ${TIER_TARGETS[winTier]} points. ${tierLabel} Director. Continue toward ${TIER_LABELS[winTier+1]} (${TIER_TARGETS[winTier+1]} pts) for ultimate glory, or bank your points now.`:"You reached 1000 points. Legendary Director."
      ),
      winTier<2&&React.createElement("button",{className:"mbtn green",onClick:()=>{continueToNextTier();setScreen("game");}},`▶ CONTINUE TO ${TIER_TARGETS[winTier+1]} PTS`),
      React.createElement("button",{className:"mbtn gold",onClick:()=>{const nb=bank+score;saveAndUpdateBank(nb);setNameInput(directorName);setScreen("menu");}},winTier>=2?"▶ PLAY AGAIN":`↩ BANK ${score} PTS & MAIN MENU`)
    ):React.createElement(React.Fragment,null,
      React.createElement("div",{className:"jckc-label"},"JCKC GAMING"),
      React.createElement("div",{className:"menu-logo",style:{color:"var(--red)",fontSize:"22px"}},"MISSION FAILED"),
      React.createElement("div",{className:"menu-sub",style:{color:"var(--red)"}},"YOU HAVE FAILED TO PROTECT THE PLANET."),
      React.createElement("div",{style:{fontSize:13,color:"var(--gold)",fontFamily:"var(--font-head)"}},"You scored "+score+" points. Points are kept whether you win or lose."),
      React.createElement("div",{style:{fontSize:10,color:"var(--text3)",textAlign:"center",maxWidth:360,lineHeight:1.6,margin:"0 20px"}},gameOverReason),
      React.createElement("button",{className:"mbtn red",onClick:()=>{const nb=bank+score;saveAndUpdateBank(nb);setNameInput(directorName);setScreen("menu");}},"↺ TRY AGAIN")
    )
  );

  if(screen!=="game")return null;

  // ── BOTTOM-CENTER DOCK (tabbed): PR is the default tab; tabs glow when they need attention ──
  const DOCK_TABS=[{key:"pr",label:"📣 PR"},{key:"medical",label:"🏥 MEDICAL"},{key:"runs",label:"🏆 TOP RUNS"},{key:"bonding",label:"🤝 BONDING"}];
  const tutHl=(tutorialActive&&tutorialStep)?tutorialHighlightFor(tutorialStep):"none";
  const tutHas=n=>tutHl!=="none"&&tutHl.includes(n);
  // Declared before tabGlow, which reads it.
  const tutDlg=(tutorialActive&&tutorialStep)?getTutorialDialogue():null;
  const tabGlow={
    pr:!!prEvent||!!tutDlg,             // a PR prompt (or tutorial line) is waiting
    medical:tutHas("hospital"),
    runs:tutHas("leaderboard"),
    bonding:tutHas("bonding")
  };
  // Tutorial dialogue (Nichols/Cassonik) now lives inside the PR tab instead of floating over the map.
  const prEventView=tutDlg?{type:"tutorial",speaker:tutDlg.speaker,text:tutDlg.text,showBtn:tutDlg.showBtn,finalBtn:tutDlg.finalBtn}:prEvent;
  const dockContent=dockTab==="pr"?
React.createElement(PrPanel,{
        rootClass:" dock-pr",hideTabs:!!tutDlg,tab:prTab,onTab:setPrTab,prEvent:prEventView,tick:tick.current,
        ageMode:tutorialActive?"modern":ageMode,
        francoRankPicks,augustaInput,setAugustaInput,publicFavor,heroFavor,heroes,score,
        onFrancoTop5Pick:handleFrancoTop5Pick,onFrancoTop5Submit:handleFrancoTop5Submit,onFrancoChoice:handleFrancoChoice,
        onAugustaMCChoice:handleAugustaMCChoice,onRepAnswer:handleRepAnswer,onAugustaSubmit:handleAugustaSubmit,
        onTutorialContinue:tutorialContinue,
        onDismiss:()=>setPrEvent(null),onRecruit:handleRecruit})
  :dockTab==="medical"?
        React.createElement("div",{className:"dock-medical hospital-panel"},
                    React.createElement("div",{style:{fontSize:9,color:"var(--text3)",marginBottom:5}},`${hospitalIds.length}/5 beds · 7× regen · heroes unavailable`),
          React.createElement("button",{className:"hospital-auto-btn",onClick:autoFillHospital,disabled:hospitalIds.length>=5},"⚕ AUTO-FILL WOUNDED"),
          hospitalIds.length===0&&React.createElement("div",{style:{fontSize:9,color:"var(--text3)",fontStyle:"italic",marginTop:4}},"Medical bay empty."),
          hospitalIds.map(id=>{
            const h=heroes.find(x=>x.id===id);
            if(!h)return null;
            const{maxHP}=effStats(h,rom,dis);
            const pct=Math.round((h.currentHP/maxHP)*100);
            return React.createElement("div",{key:id,className:"hospital-card"},
              React.createElement("div",{style:{display:"flex",justifyContent:"space-between",alignItems:"center"}},
                React.createElement("span",{style:{fontFamily:"var(--font-head)",fontSize:9,color:"var(--text)"}},[h.title]),
                React.createElement("button",{className:"hospital-remove-btn",onClick:()=>removeFromHospital(id),title:"Remove from hospital"},"✕")
              ),
              React.createElement("div",{style:{fontSize:8,color:"var(--text3)",marginBottom:2}},`HP: ${Math.round(h.currentHP)}/${maxHP} (${pct}%)`),
              React.createElement("div",{className:"bt",style:{marginTop:2}},React.createElement("div",{className:"bf",style:{width:`${pct}%`,background:sc(h.currentHP,maxHP)}}))
            );
          }),
          heroes.filter(h=>
            !hospitalIds.includes(h.id)&&
            !["deployed","gameLocked","shopLocked","kia","rogue","offworld"].includes(h.status)&&
            (()=>{const{maxHP}=effStats(h,rom,dis);return h.currentHP<maxHP;})()
          ).length>0&&hospitalIds.length<5&&React.createElement("div",{style:{marginTop:6}},
            React.createElement("div",{style:{fontSize:8,color:"var(--text3)",marginBottom:3}},"ADD TO MEDICAL BAY:"),
            heroes.filter(h=>
              !hospitalIds.includes(h.id)&&
              !["deployed","gameLocked","shopLocked","kia","rogue","offworld"].includes(h.status)&&
              (()=>{const{maxHP}=effStats(h,rom,dis);return h.currentHP<maxHP;})()
            ).slice(0,6).map(h=>{
              const{maxHP}=effStats(h,rom,dis);
              return React.createElement("div",{key:h.id,className:"hospital-add-row",onClick:()=>addToHospital(h.id)},
                React.createElement("span",{style:{fontSize:9,color:"var(--text2)"}},[h.title]),
                React.createElement("span",{style:{fontSize:8,color:"var(--text3)"}},`${Math.round(h.currentHP)}/${maxHP}`)
              );
            })
          )
        )
  :dockTab==="runs"?
      React.createElement("div",{className:"dock-runs"},
                React.createElement("div",{className:"highscore-list"},
          highScores.length===0?
            React.createElement("div",{className:"highscore-empty"},"No runs recorded yet.\nBe the first Director on the board."):
            highScores.map((rec,i)=>React.createElement("div",{key:i,className:"highscore-row"+(i<3?` rank-${i+1}`:"")},
              React.createElement("span",{className:"highscore-rank"},String(i+1).padStart(2,"0")),
              React.createElement("span",{className:"highscore-name"},rec.name),
              React.createElement("span",{className:"highscore-pts"},rec.points)
            ))
        )
      )
  :
      (()=>{
        const bondCandidates=heroes.filter(canDeploy);
        const mid=Math.ceil(bondCandidates.length/2);
        const leftHeroes=bondCandidates.slice(0,mid);
        const rightHeroes=bondCandidates.slice(mid);
        const seen=new Set();const pairs=[];
        heroes.forEach(h=>{
          if(h.status==="bonding"&&!seen.has(h.id)&&h.bondPartner!=null){
            const partner=heroes.find(x=>x.id===h.bondPartner);
            if(partner){seen.add(h.id);seen.add(partner.id);pairs.push([h,partner]);}
          }
        });
        const heroRow=(h)=>React.createElement("button",{key:h.id,
          className:"bonding-row"+(bondPick.includes(h.id)?" sel":""),
          onClick:()=>setBondPick(prev=>prev.includes(h.id)?prev.filter(x=>x!==h.id):prev.length<2?[...prev,h.id]:prev)
        },h.title);
        return React.createElement("div",{className:"dock-bonding"},
                    // Two independently-scrolling hero lists, side by side
          React.createElement("div",{className:"bonding-lists-row"},
            React.createElement("div",{className:"bonding-side-col"},leftHeroes.map(heroRow)),
            React.createElement("div",{className:"bonding-side-col"},rightHeroes.map(heroRow))
          ),
          // Fixed footer — status + Send button never scroll with the lists above
          React.createElement("div",{className:"bonding-footer"},
            pairs.length>0&&React.createElement("div",{className:"bonding-pairs-list"},
              pairs.map(([a,b])=>{
                const remaining=Math.max(0,BOND_DURATION-(tick.current-(a.bondStartTick||0)));
                return React.createElement("div",{key:a.id+"-"+b.id,className:"bonding-pair-card"},`${a.title} & ${b.title} — ${remaining}s`);
              })
            ),
            React.createElement("button",{className:"deploy-btn bonding-send-btn",disabled:bondPick.length!==2,onClick:()=>startBonding(bondPick[0],bondPick[1])},"🤝 SEND TO BONDING")
          )
        );
      })();

  return React.createElement("div",{className:"app"},
    React.createElement("div",{className:"topbar"},
      React.createElement("div",{className:"topbar-logo"},"W.S.P.A. · JCKC GAMING"),
      React.createElement("div",{className:"topbar-divider"}),
      React.createElement("div",{className:"topbar-director"},`DIR. ${directorName.toUpperCase()}`),
      React.createElement("div",{className:"topbar-divider"}),
      React.createElement("div",{className:"topbar-stat"},"SCORE ",React.createElement("b",null,`${score}/${target}`)),
      React.createElement("div",{className:"topbar-stat"},"THREATS ",React.createElement("b",null,threats.length)),
      React.createElement("div",{className:"topbar-stat"},"READY ",React.createElement("b",null,allDeployable.length)),
      React.createElement("div",{className:"topbar-stat"},"KIA ",React.createElement("b",{style:{color:"#ff3333"}},heroes.filter(h=>h.status==="kia").length)),
      threats.some(t=>t.priority==="red"||t.priority==="purple")&&React.createElement("div",{className:"topbar-alert"},"⚠ PRIORITY ONE"),
      tutorialActive&&React.createElement("div",{className:"topbar-alert",style:{background:"rgba(0,212,255,.12)",borderColor:"var(--accent)",color:"var(--accent)"}},"◈ TUTORIAL"),
      React.createElement("button",{className:"exit-btn",onClick:()=>{
        if(tutorialActive){if(confirm("Skip the tutorial?"))exitTutorial();return;}
        if(confirm(`Exit to menu? Your ${score} points will be added to your bank.`)){exitToMenu(true);}
      }},tutorialActive?"► SKIP TUTORIAL":"► EXIT")
    ),
    React.createElement("div",{className:"news-ticker-bar"},
      React.createElement("div",{className:"news-ticker-label"},"NEWS"),
      React.createElement("div",{className:"news-ticker-track"},
        React.createElement("div",{key:tickerMsg,className:"news-ticker-text"},tickerMsg)
      )
    ),
    React.createElement("div",{className:"main"},
      // HERO PANEL
      React.createElement("div",{className:"heroes-panel"+tSec("heroes"),style:{width:heroPanelOpen?SIDE_PANEL_W_HERO:36,minWidth:heroPanelOpen?SIDE_PANEL_W_HERO:36,paddingTop:0,transition:"width 0.2s"}},
        React.createElement("div",{style:{padding:"7px 7px 0",display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,whiteSpace:"nowrap"}},
          heroPanelOpen&&React.createElement(FitHeader,null,"◈ HERO ROSTER"),
          React.createElement("button",{className:"panel-toggle-btn",onClick:()=>setHeroPanelOpen(o=>!o),title:heroPanelOpen?"Collapse Hero Panel":"Expand Hero Panel"},heroPanelOpen?"◄":"►")
        ),
        heroPanelOpen&&sortedHeroes.map(h=>{
          const{power,maxHP}=effStats(h,rom,dis);
          const hpPct=(h.currentHP/maxHP)*100;
          const thresh=xpToLevel(h);const xpPct=Math.min(100,((h.xp||0)/thresh)*100);
          const isExp=expandedHero===h.id;
          const rk=Object.keys(rom).find(k=>k.split(",").map(Number).includes(h.id));
          const rpId=rk?Number(rk.split(",").find(x=>Number(x)!==h.id)):null;
          const rp=rpId?heroes.find(x=>x.id===rpId):null;
          const disTitles=(dis[h.id]||[]).map(id=>heroes.find(x=>x.id===id)?.title).filter(Boolean);
          const isShopL=h.status==="shopLocked";const isGameL=h.status==="gameLocked";
          const cardCls=["hero-card",`${h.cls}-card`,
            isShopL?"shop-locked":isGameL?"game-locked":"",
            h.status==="kia"?"kia-card":"",
            h.status==="rogue"?"kia-card":"",
            isExp?"expanded":"",
            h.redeemed?"villain-card":"",
            h.levelUpFlash?"level-up-flash":""
          ].filter(Boolean).join(" ");
          return React.createElement("div",{key:h.id,className:cardCls,style:{position:"relative"},onClick:()=>!isShopL&&!isGameL&&h.status!=="kia"&&h.status!=="rogue"&&setExpandedHero(isExp?null:h.id)},
            h.speechBubble&&React.createElement(HeroBubble,{key:"bubble",text:h.speechBubble}),
            React.createElement("div",{style:{display:"flex",alignItems:"flex-start",gap:0}},
              React.createElement("div",{style:{flex:1}},
                React.createElement("div",{className:"hero-row"},
                  React.createElement("span",{className:`hero-name-text${h.isJohn?" john-name":""}${h.redeemed?" villain-name":""}`},h.title),
                  React.createElement("span",{className:`hero-badge badge-${isShopL?"shop":isGameL?"locked":h.status==="offworld"?"offworld":h.status==="rogue"?"kia":hospitalIds.includes(h.id)?"hospital":h.status==="bonding"?"bonding":h.status==="resting"&&canDeploy(h)?"resting":h.status}`},
                    isShopL?"SHOP":isGameL?"LOCKED":h.status==="offworld"?"OFF-WORLD":h.status==="rogue"?"ROGUE":hospitalIds.includes(h.id)?"🏥 MED":h.status==="bonding"?"🤝 BONDING":h.status==="ready"?"READY":h.status==="deployed"?"AWAY":h.status==="resting"&&canDeploy(h)?"REST✓":h.status==="resting"?"REST":h.status==="exhausted"?"OUT":"K.I.A."
                  )
                ),
                React.createElement("div",{className:"hero-meta"},`${CAREER[h.career]?.label} · ${h.cls.toUpperCase()} · PWR ${power.toFixed(1)}`),
                !isShopL&&!isGameL&&React.createElement("div",{className:"stat-row"},
                  React.createElement("div",{className:"sl"},"HP"),
                  React.createElement("div",{className:"bt"},React.createElement("div",{className:"bf",style:{width:`${hpPct}%`,background:h.isJohn?"#ffd700":sc(h.currentHP,maxHP)}})),
                  React.createElement("span",{style:{fontSize:8,color:"var(--text3)",marginLeft:3}},`${Math.round(h.currentHP)}/${maxHP}`)
                ),
                !isShopL&&!isGameL&&h.status!=="kia"&&h.status!=="rogue"&&CAREER[h.career]?.next&&React.createElement("div",{className:"xp-row"},
                  React.createElement("div",{className:"xp-label"},"XP"),
                  React.createElement("div",{className:"xp-bar-track"},React.createElement("div",{className:"xp-bar-fill",style:{width:`${xpPct}%`}})),
                  React.createElement("span",{style:{fontSize:7,color:"var(--gold)",marginLeft:3}},`${Math.round((h.xp||0)*10)/10}/${thresh}`)
                ),
                isShopL&&React.createElement("div",{style:{fontSize:8,color:"var(--gold)",marginTop:3}},`Unlock in Shop for ${SHOP_PRICE} pts`)
              ),
              React.createElement("div",{className:"hero-pic-placeholder"},
                h.portrait?React.createElement("img",{src:h.portrait,alt:h.title}):null
              )
            ),
            isExp&&React.createElement("div",{className:"hero-detail"},
              React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Real Name: "),h.realName),
              React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Bio: "),h.personality),
              React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Abilities: "),h.abilities),
              React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Weaknesses: "),h.weaknesses),
              h.specialAbility&&React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Special: "),h.specialAbility),
              h.secretTrait&&!h.hiddenTraits&&React.createElement("div",{className:"detail-section",style:{color:"#ff8844"}},React.createElement("b",null,"⚠ Secret: "),h.secretTrait),
              h.affiliates?.length>0&&React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Affiliates: "),h.affiliates.join(", ")),
              React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Romance: "),React.createElement("span",{className:"romance-tag"},h.romanceStatus||(rp?`💕 ${rp.title}`:"Single"))),
              disTitles.length>0&&React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Disdains: "),React.createElement("span",{className:"disdain-tag"},`😤 ${disTitles.join(", ")}`)),
              React.createElement("div",{className:"detail-section"},React.createElement("b",null,"Deployable at: "),`${h.functionalAt} HP · Regen: ${h.regenSec}s/pt`),
              h.unlockCondition&&React.createElement("div",{className:"detail-section",style:{color:"var(--gold)"}},React.createElement("b",null,"Unlock: "),h.unlockCondition)
            )
          );
        }),
        heroPanelOpen&&React.createElement("div",{className:"roster-summary-card"},
          React.createElement("div",{className:"roster-summary-row"},`◈ ${rosterSummary.shopCount} heroes available for recruitment in the Shop`),
          React.createElement("div",{className:"roster-summary-row"},`◈ ${rosterSummary.hotCount} heroes are available in the Heroes of Tomorrow`),
          React.createElement("div",{className:"roster-summary-row"},`◈ ${rosterSummary.gameplayCount} heroes can be unlocked by gameplay`)
        )
      ),
      // CENTER COLUMN: map on top, tabbed dock (PR / Medical / Top Runs / Bonding) below
      React.createElement("div",{className:"center-col"},
      // MAP COLUMN
      React.createElement("div",{className:"map-column"},
        React.createElement("div",{className:"map-wrap"+tSec("map")},
          React.createElement(WorldMap,{threats,depMap,score,target,tierLabel,zoom:mapZoom,pan:mapPan,
            onZoomIn:()=>setMapZoom(z=>Math.min(4,+(z+0.25).toFixed(2))),
            onZoomOut:()=>setMapZoom(z=>Math.max(0.5,+(z-0.25).toFixed(2))),
            onResetView:()=>{setMapZoom(1);setMapPan({x:0,y:0});},
            onMarkerClick:(id)=>{setThreatPanelOpen(true);setSelThreat(id);}
          })
        )
      ),
      React.createElement("div",{className:"dock"+tSec("pr")},
        React.createElement("div",{className:"dock-tabs"},
          DOCK_TABS.map(tb=>React.createElement("button",{key:tb.key,
            className:"dock-tab"+(dockTab===tb.key?" active":"")+(tabGlow[tb.key]&&dockTab!==tb.key?" glow":""),
            onClick:()=>setDockTab(tb.key)},tb.label))
        ),
        React.createElement("div",{className:"dock-body"},dockContent)
      )
      ),
      // THREATS PANEL
      React.createElement("div",{className:"threats-panel",style:{width:threatPanelOpen?SIDE_PANEL_W_THREAT:36,minWidth:threatPanelOpen?SIDE_PANEL_W_THREAT:36,transition:"width 0.2s",overflow:"hidden",flexShrink:0}},
        React.createElement("div",{style:{padding:"7px 7px 0",display:"flex",alignItems:"center",gap:6,whiteSpace:"nowrap"}},
          React.createElement("button",{className:"panel-toggle-btn",onClick:()=>setThreatPanelOpen(o=>!o),title:threatPanelOpen?"Collapse Threats Panel":"Expand Threats Panel"},threatPanelOpen?"◄":"►"),
          threatPanelOpen&&React.createElement(FitHeader,null,"◈ ACTIVE THREATS")
        ),
        threatPanelOpen&&React.createElement("div",{className:"threat-list"+tSec("threats")},
          threats.length===0&&React.createElement("div",{style:{fontSize:9,color:"var(--text3)",padding:12,textAlign:"center"}},"No active threats."),
          [...threats].sort((a,b)=>{const pOrder={purple:0,red:1,orange:2,yellow:3};const pa=pOrder[a.priority]??4;const pb=pOrder[b.priority]??4;if(pa!==pb)return pa-pb;return a.timer-b.timer;}).map(t=>{
            const dep=depMap[t.id]&&depMap[t.id].length>0;const c=threatColor(t);
            return React.createElement("div",{key:t.id,className:`threat-card priority-${t.priority}${selThreat===t.id?" sel":""}`,onClick:()=>setSelThreat(selThreat===t.id?null:t.id)},
              React.createElement("div",{className:"threat-name"},t.name),
              React.createElement("div",{className:"threat-loc"},t.loc),
              React.createElement("div",{className:"threat-meta-row"},
                React.createElement("span",{className:"t-timer"},`T-${Math.floor(t.timer/60)}:${String(t.timer%60).padStart(2,"0")}`),
                React.createElement("span",{style:{color:c}},P_LABELS[t.priority]||t.priority),
                dep&&React.createElement("span",{style:{color:"#00d4ff"}},"● ACTIVE"),
                React.createElement("span",{style:{color:"var(--gold)"}},`+${t.reward}`)
              ),
              selThreat===t.id&&React.createElement("div",null,
                React.createElement("div",{className:"threat-desc"},t.desc),
                React.createElement("button",{className:"deploy-btn",disabled:dep||!allDeployable.length,onClick:e=>{e.stopPropagation();openDep(t);}},dep?"HEROES DEPLOYED":"▶ DEPLOY HEROES")
              )
            );
          })
        )
      ),
    ),
    React.createElement("div",{className:"mission-log"},
      React.createElement("div",{className:"log-prefix"},"INTEL //"),
      React.createElement("div",{className:"log-text"},log),
      React.createElement("div",{className:"log-time"},logTime)
    ),
    // DEPLOY MODAL
    depModal&&React.createElement("div",{className:"modal-overlay",onClick:()=>setDepModal(null)},
      React.createElement("div",{className:"modal",onClick:e=>e.stopPropagation()},
        React.createElement("div",{className:"modal-title"},`DEPLOY: ${depModal.name}`),
        React.createElement("div",{className:"modal-sub"},`${depModal.loc} · ${P_LABELS[depModal.priority]||""}`),
        suicideDisplayCount>0&&React.createElement("div",{className:"suicide-counter"},`⚠ Suicide missions this game: ${suicideDisplayCount}`),
        (()=>{if(picked.length===1){const h=heroes.find(x=>x.id===picked[0]);if(h&&isSuicide(h,heroes,picked))return React.createElement("div",{className:"suicide-warn"},"⚠ SUICIDE MISSION: Hero is low HP, alone, with healthy heroes on the bench. 50% chance of going ROGUE.");}return null;})(),
        React.createElement("div",{style:{display:"flex",gap:6,marginBottom:6}},
          React.createElement("button",{
            className:"confirm-btn",
            style:{fontSize:9,padding:"4px 10px"},
            onClick:()=>{
              const deployable=heroes.filter(h=>canDeploy(h)&&!["shopLocked","gameLocked","kia","rogue","offworld"].includes(h.status));
              setPicked(deployable.map(h=>h.id));
            }
          },"◈ SELECT ALL"),
          team.name&&team.members.length>0&&React.createElement("button",{
            className:"confirm-btn",
            style:{fontSize:9,padding:"4px 10px",borderColor:"var(--purple)",color:"var(--purple)",background:"rgba(170,68,255,.06)"},
            title:team.members.join(", "),
            onClick:()=>{
              const deployable=heroes.filter(h=>canDeploy(h)&&!["shopLocked","gameLocked","kia","rogue","offworld"].includes(h.status)&&team.members.includes(h.title));
              setPicked(deployable.map(h=>h.id));
            }
          },`◈ DEPLOY ${team.name.toUpperCase()}`),
          picked.length>0&&React.createElement("button",{
            className:"modal-close",
            style:{fontSize:9,padding:"4px 10px",marginTop:0},
            onClick:()=>setPicked([])
          },"✕ CLEAR")
        ),
        React.createElement("div",{className:"hero-select-list"},
          heroes.filter(h=>!["shopLocked","gameLocked","kia","rogue","offworld"].includes(h.status)).map(h=>{
            const{power,maxHP}=effStats(h,rom,dis);const dep=canDeploy(h);const pk=picked.includes(h.id);
            return React.createElement("div",{key:h.id,className:`hsi${pk?" picked":""}${!dep?" unavailable":""}`,onClick:()=>dep&&toggleH(h.id)},
              React.createElement("div",null,
                React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:10,color:h.isJohn?"#ffd700":clsColor(h.cls),marginBottom:2}},h.title),
                React.createElement("div",{style:{fontSize:9,color:"var(--text3)"}},`${h.cls.toUpperCase()} · PWR ${power.toFixed(1)} · HP ${Math.round(h.currentHP)}/${maxHP}`),
                h.status==="resting"&&dep&&React.createElement("div",{className:"hsi-warn"},"⚠ Not at full HP"),
                hospitalIds.includes(h.id)&&React.createElement("div",{className:"hsi-warn"},"🏥 In Medical Bay")
              ),
              React.createElement("div",{style:{display:"flex",gap:5,alignItems:"center"}},
                !dep&&React.createElement("span",{className:`hero-badge badge-${hospitalIds.includes(h.id)?"hospital":h.status}`},hospitalIds.includes(h.id)?"MED":h.status.toUpperCase()),
                pk&&React.createElement("span",{style:{color:"var(--accent)",fontSize:14}},"✓")
              )
            );
          })
        ),
        React.createElement("div",{className:"mission-calc-bar",style:{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"8px 0",padding:"6px 10px",border:"1px solid var(--border)",borderRadius:4,background:"rgba(255,255,255,.03)"}},
          React.createElement("div",{style:{fontSize:9,color:"var(--text3)",letterSpacing:1}},picked.length?`${picked.length} HERO${picked.length!==1?"ES":""} ASSIGNED`:"NO HEROES ASSIGNED"),
          React.createElement("div",{style:{textAlign:"right"}},
            React.createElement("div",{style:{fontSize:9,color:"var(--text3)",letterSpacing:1}},"PROJECTED MISSION SUCCESS"),
            React.createElement("div",{style:{fontFamily:"var(--font-head)",fontSize:18,color:sc(projectedSuccess,100)}},`${projectedSuccess}%`)
          )
        ),
        React.createElement("button",{className:"confirm-btn",disabled:!picked.length,onClick:confirmDep},`▶ DEPLOY ${picked.length} HERO${picked.length!==1?"ES":""}`),
        React.createElement("button",{className:"modal-close",onClick:()=>setDepModal(null)},"✕ CANCEL")
      )
    ),
    // RESULT MODAL
    modal&&React.createElement("div",{className:"modal-overlay",onClick:()=>setModal(null)},
      React.createElement("div",{className:"modal",onClick:e=>e.stopPropagation()},
        React.createElement("div",{className:"modal-title"},"MISSION DEBRIEF"),
        React.createElement("div",{className:"modal-sub"},`${modal.threat.name} · ${modal.threat.loc}`),
        React.createElement("div",{className:`modal-outcome outcome-${modal.outcome}`},modal.outcome==="success"?"▲ MISSION SUCCESS":"▼ MISSION FAILED"),
        React.createElement("div",{className:"modal-narration"},modal.narration),
        React.createElement("div",{className:"modal-stats"},
          modal.heroes.map(h=>{
            const u=heroes.find(x=>x.id===h.id);const d=modal.damages?.[h.id];
            const{maxHP}=effStats(h,rom,dis);const lv=modal.levelUps?.find(l=>l.title===h.title);
            return React.createElement("div",{key:h.id,className:"mstat"},
              React.createElement("div",{className:"mstat-label"},h.title),
              React.createElement("div",{className:"mstat-val",style:{color:h.isJohn?"#ffd700":u?.status==="kia"?"var(--red)":u?.status==="rogue"?"var(--yellow)":u?.status==="exhausted"?"var(--yellow)":"var(--green)"}},
                u?.status==="kia"?"K.I.A.":u?.status==="rogue"?"ROGUE":`HP ${Math.round(u?.currentHP||0)}/${maxHP}`
              ),
              d&&React.createElement("div",{style:{fontSize:8,color:"var(--text3)",marginTop:2}},`-${d.health}hp`),
              modal.xpEarned>0&&!["kia"].includes(u?.status)&&React.createElement("div",{className:"mstat-xp"},`+${modal.xpEarned} XP`),
              lv&&React.createElement("div",{style:{fontSize:8,color:"var(--gold)",marginTop:2}},`⭐ → ${CAREER[lv.to].label}`)
            );
          })
        ),
        modal.levelUps?.length>0&&React.createElement("div",{className:"modal-notice notice-gold"},`⭐ LEVEL UP: ${modal.levelUps.map(l=>`${l.title} → ${CAREER[l.to].label}`).join(" · ")}`),
        modal.newRomMsg&&React.createElement("div",{className:"modal-notice notice-pink"},modal.newRomMsg),
        modal.newDisMsg&&React.createElement("div",{className:"modal-notice notice-red"},modal.newDisMsg),
        modal.unlockMsg&&React.createElement("div",{className:"modal-notice notice-green"},`🔓 ${modal.unlockMsg}`),
        modal.favorLine&&React.createElement("div",{className:"modal-notice"},`📊 ${modal.favorLine}`),
        modal.redeemedVillains?.length>0&&React.createElement("div",{className:"modal-notice notice-purple"},`✨ JOHN redeemed: ${modal.redeemedVillains.map(v=>v.title).join(" & ")}! They join the WSPA roster.`),
        modal.turnedVillain&&React.createElement("div",{className:"modal-notice notice-orange"},`🔴 ${modal.turnedVillain.title} survived and went ROGUE. They are now a WSPA threat.`),
        modal.anyKIA&&!modal.turnedVillain&&React.createElement("div",{className:"modal-notice notice-red"},"⚠ HERO LOST IN ACTION. They will not be returning, Director."),
        React.createElement("button",{className:"modal-close",onClick:()=>setModal(null)},"◈ CLOSE DEBRIEF")
      )
    )
  );
}

ReactDOM.render(React.createElement(App),document.getElementById("root"));
