// ─── PUBLIC RELATIONS LOGIC (pure functions, no React) ─────────────────────
// Depends on pr_data.js constants. Safe to reuse unchanged on the iOS build.

function clampFavor(v){return Math.max(0,Math.min(100,v));}
function favorDisplay(v){return Math.round(v/10)*10;} // meters show in rounded 10s; real value is kept underneath

function _favorTier(tiers,v){
  const n=Math.round(clampFavor(v));
  return tiers.find(t=>n>=t.min&&n<=t.max)||tiers[2];
}
function publicFavorTier(v){return _favorTier(PUBLIC_FAVOR_TIERS,v);}
function heroFavorTier(v){return _favorTier(HERO_FAVOR_TIERS,v);}

// Combined multiplier applied to mission points: public × hero (they stack multiplicatively).
function favorPointsMultiplier(publicFavor,heroFavor){
  return publicFavorTier(publicFavor).pointsMult;
}
// Signed favor change for finishing a mission: + on success, − on failure.
function missionFavorDelta(priority,outcome){
  const base=MISSION_FAVOR_DELTAS[priority]||0;
  return outcome==="failure"?-base:base;
}

function recruitBasePrice(title){return RECRUIT_PRICES[title]||RECRUIT_BASE_PRICE;}
function recruitPrice(title,heroFavor){
  return Math.round(recruitBasePrice(title)*heroFavorTier(heroFavor).priceMult);
}

// Heroes unlocked through gameplay (excludes Heroes-of-Tomorrow-locked heroes). Derived, not hardcoded.
function getRecruitableHeroes(){
  return ALL_HERO_DEFS.filter(h=>h.gameLocked&&!h.hotLocked&&!h.isJohn);
}

// Name + portrait for a Modern-age PR speaker in the given era.
function eraSwap(speakerKey,ageMode){
  const era=ERA_SWAPS[ageMode]||ERA_SWAPS.modern;
  return era[speakerKey]||ERA_SWAPS.modern[speakerKey];
}
// Rewrites the Modern headline source tags to the current era's names.
function applyEraTags(headline,ageMode){
  if(!headline||!ageMode||ageMode==="modern")return headline;
  const era=ERA_SWAPS[ageMode];
  return headline
    .split("[The Franco Show]").join("["+era.francoTag+"]")
    .split("[Augusta Spin]").join("["+era.augustaTag+"]");
}
// Dialogue that names Cassonik / George (Feud prompt) should name the era's stand-ins.
function eraText(text,ageMode){
  if(!text||ageMode==="modern")return text;
  const era=ERA_SWAPS[ageMode];
  return text.split("Cassonik").join(era.cassonikRef).split("George").join(era.nicholsRef);
}

function _pickN(arr,n){return [...arr].sort(()=>Math.random()-0.5).slice(0,n);}

// Chooses Augusta's next question. Reputation questions are written about losses, so they only
// enter the pool after a loss to a Critical (red/purple) threat. Everything else → Face the Press.
// rosterHeroes: heroes currently usable as "X"; deployedIds: heroes sent on the mission just ended.
function pickAugustaPrompt(outcome,threat,rosterHeroes,deployedIds,ageMode){
  const press=AUGUSTA_PROMPT_POOL.find(p=>p.kind==="press");
  const critical=threat&&(threat.priority==="red"||threat.priority==="purple");
  const eligible=(outcome==="loss"&&critical)?AUGUSTA_PROMPT_POOL:[press];
  const p=eligible[Math.floor(Math.random()*eligible.length)];
  if(p.kind==="press")return{id:"press",kind:"press",favor:"none"};

  const pool=(rosterHeroes||[]).filter(h=>!["kia","gameLocked","shopLocked","rogue","offworld"].includes(h.status));
  let candidates=pool;
  if(p.preferBench){
    const bench=pool.filter(h=>!(deployedIds||[]).includes(h.id));
    if(bench.length)candidates=bench;
  }
  const names=_pickN(candidates,p.heroSlots||0).map(h=>h.title);
  const fill=s=>s.split("{X2}").join(names[1]||names[0]||"my heroes").split("{X}").join(names[0]||"my heroes");
  return{
    id:p.id,kind:"rep",favor:"rep",
    text:eraText(fill(p.text),ageMode),
    answers:p.answers.map(a=>({label:eraText(fill(a.label),ageMode),pub:a.pub,hero:a.hero}))
  };
}

// One favor-driven headline when public favor sits in Subpar/Abysmal, else null.
function pickFavorHeadline(publicFavor,heroTitles){
  const label=publicFavorTier(publicFavor).label;
  const pool=label==="Abysmal"?ABYSMAL_HEADLINES:label==="Subpar"?SUBPAR_HEADLINES:null;
  if(!pool)return null;
  const h=pool[Math.floor(Math.random()*pool.length)];
  const who=(heroTitles&&heroTitles.length)?heroTitles[Math.floor(Math.random()*heroTitles.length)]:"our heroes";
  const src=NEWS_SOURCES[Math.floor(Math.random()*NEWS_SOURCES.length)];
  return "["+src+"] "+h.replace(/\bX\b/g,who);
}
