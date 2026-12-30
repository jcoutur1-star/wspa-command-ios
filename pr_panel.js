// ─── PUBLIC RELATIONS PANEL (React, no JSX) ────────────────────────────────
// Three tabs: Inbox (all existing PR events), Reputation (favor meters), Recruiting.
// App() owns all state and timers; this component only renders and calls back.
const e_=React.createElement;

// Text that shrinks to fit its box (re-fits on text change and on resize/rotation).
// Uses an inline !important size so it also wins over the stylesheet's trimmed PR font sizes.
function AutoFitText({text,className,minPx=9,maxPx=16}){
  const ref=React.useRef(null);
  const fit=React.useCallback(()=>{const el=ref.current;if(!el)return;let size=maxPx;el.style.setProperty("font-size",size+"px","important");while(size>minPx&&el.scrollHeight>el.clientHeight+1){size-=1;el.style.setProperty("font-size",size+"px","important");}},[maxPx,minPx]);
  React.useLayoutEffect(()=>{fit();},[text,fit]);
  React.useEffect(()=>{const el=ref.current;if(!el)return;let ro=null;if(typeof ResizeObserver!=="undefined"){ro=new ResizeObserver(()=>fit());ro.observe(el);}window.addEventListener("resize",fit);return()=>{if(ro)ro.disconnect();window.removeEventListener("resize",fit);};},[fit]);
  return e_("div",{ref,className},text);
}

function FavorMeter({label,value,tiers,effectText}){
  const t=_favorTier(tiers,value);
  const shown=favorDisplay(value);
  return e_("div",{className:"rep-meter"},
    e_("div",{className:"rep-meter-head"},
      e_("span",{className:"rep-meter-label"},label),
      e_("span",{className:"rep-meter-tier",style:{color:t.color}},`${t.label.toUpperCase()} · ${shown}`)
    ),
    e_("div",{className:"rep-meter-track"},
      e_("div",{className:"rep-meter-fill",style:{width:`${clampFavor(value)}%`,background:t.color}}),
      [10,20,30,40,50,60,70,80,90].map(n=>e_("div",{key:n,className:"rep-meter-notch",style:{left:`${n}%`}}))
    ),
    e_("div",{className:"rep-meter-scale"},e_("span",null,"0"),e_("span",null,"50"),e_("span",null,"100")),
    e_("div",{className:"rep-meter-effect"},effectText(t))
  );
}

function PrInbox(p){
  const ev=p.prEvent;
  if(!ev)return e_("div",{className:"pr-idle"},"◈ PUBLIC RELATIONS — awaiting updates from the field.");
  const veteranSpeaker=ev.type==="veteran_pr"&&VETERAN_PR_SPEAKERS[ev.character];
  const spk=veteranSpeaker?{name:ev.speaker,portrait:ev.portrait||veteranSpeaker.portrait}:
    ev.speaker==="john"?{name:"John",portrait:"portraits/John.jpg"}:
    (eraSwap(ev.speaker,p.ageMode)||TUTORIAL_CHARACTERS[ev.speaker]||{name:"WSPA",portrait:""});
  const secsLeft=ev.deadlineTick!=null?Math.max(0,ev.deadlineTick-p.tick):null;
  let controls;
  if(ev.type==="tutorial"){
    controls=ev.showBtn?e_("button",{className:"pr-option-btn",onClick:p.onTutorialContinue},ev.finalBtn?"◈ FINISH TUTORIAL":"CONTINUE ▶")
      :e_(WaitingDirectorNote);
  }else if(ev.type==="franco"&&ev.francoType==="top5"){
    controls=e_(React.Fragment,null,
      e_("div",{className:"pr-timer-note"},p.francoRankPicks.length?`Picked: ${p.francoRankPicks.map((x,i)=>`${i+1}. ${x}`).join(" · ")}`:"Pick your top 5, in order."),
      ev.options.filter(o=>!p.francoRankPicks.includes(o)).map((o,i)=>e_("button",{key:i,className:"pr-option-btn",onClick:()=>p.onFrancoTop5Pick(o)},o)),
      p.francoRankPicks.length>=5?e_("button",{className:"pr-option-btn",onClick:p.onFrancoTop5Submit},"SUBMIT ▶"):null);
  }else if(ev.type==="franco"){
    controls=ev.options.map((o,i)=>e_("button",{key:i,className:"pr-option-btn",onClick:()=>p.onFrancoChoice(o)},o));
  }else if(ev.type==="augusta_mc"){
    controls=ev.options.map((o,i)=>e_("button",{key:i,className:"pr-option-btn",onClick:()=>p.onAugustaMCChoice(o)},o));
  }else if(ev.type==="augusta"&&ev.promptKind==="rep"){
    controls=e_(React.Fragment,null,
      ev.answers.map((a,i)=>e_("button",{key:i,className:"pr-option-btn",onClick:()=>p.onRepAnswer(i)},a.label)),
      e_("button",{className:"pr-option-btn pr-no-comment",onClick:()=>p.onRepAnswer(-1)},"No Comment"),
      e_("div",{className:"pr-timer-note"},`${secsLeft}s to respond · your answer affects Director Reputation`));
  }else if(ev.type==="augusta"){
    controls=e_(React.Fragment,null,
      e_("input",{className:"pr-text-input",maxLength:100,placeholder:"Type your response... (100 chars)",value:p.augustaInput,
        onChange:x=>p.setAugustaInput(x.target.value),onKeyDown:x=>{if(x.key==="Enter")p.onAugustaSubmit();}}),
      e_("button",{className:"pr-option-btn",disabled:!p.augustaInput.trim(),onClick:p.onAugustaSubmit},"SUBMIT ▶"),
      e_("div",{className:"pr-timer-note"},`${secsLeft}s to respond · +20 pts`));
  }else{
    controls=e_("button",{className:"pr-option-btn",onClick:p.onDismiss},"COPY THAT");
  }
  return e_(React.Fragment,null,
    e_("div",{className:"pr-portrait"},e_("img",{src:spk.portrait,alt:spk.name,onError:x=>{x.target.style.display="none";}})),
    e_("div",{className:"pr-content"},
      e_("div",{className:"pr-speaker-name"},spk.name),
      e_(AutoFitText,{className:"pr-commentary",text:ev.text}),
      e_("div",{className:"pr-controls"},controls)
    )
  );
}

function PrReputation(p){
  return e_("div",{className:"rep-body"},
    e_(FavorMeter,{label:"GENERAL PUBLIC",value:p.publicFavor,tiers:PUBLIC_FAVOR_TIERS,
      effectText:t=>t.pointsMult===1?"No effect on mission points.":`Mission points ${t.pointsMult>1?"+":""}${Math.round((t.pointsMult-1)*100)}%`}),
    e_(FavorMeter,{label:"THE HEROES",value:p.heroFavor,tiers:HERO_FAVOR_TIERS,
      effectText:t=>`Mission success ${t.min<=10?"−10%":t.min<=30?"−4%":t.min<=60?"±0%":t.min<=90?"+4%":"+10%"}`+
        (t.priceMult===1?"":` · Recruit prices ${t.priceMult>1?"+":""}${Math.round((t.priceMult-1)*100)}%`)}),
    e_("div",{className:"rep-total"},`Public favor mission points modifier: ×${favorPointsMultiplier(p.publicFavor,p.heroFavor).toFixed(2)}`)
  );
}

function PrRecruiting(p){
  if(p.ageMode!=="modern")return e_("div",{className:"pr-idle"},"◈ No recruits are available in this era.");
  const list=p.heroes.filter(h=>h.status==="gameLocked"&&!h.hotLocked);
  if(!list.length)return e_("div",{className:"pr-idle"},"◈ Every recruitable hero is already on your roster this run.");
  return e_("div",{className:"recruit-list"},
    list.map(h=>{
      const price=recruitPrice(h.title,p.heroFavor);
      const base=recruitBasePrice(h.title);
      const can=p.score>=price;
      return e_("div",{key:h.id,className:"recruit-card"},
        e_("div",{className:"recruit-pic"},h.portrait?e_("img",{src:h.portrait,alt:h.title}):null),
        e_("div",{className:"recruit-info"},
          e_("div",{className:"recruit-name"},h.title),
          e_("div",{className:"recruit-cond"},h.unlockCondition||"Unlocked through gameplay.")
        ),
        e_("div",{className:"recruit-buy"},
          e_("div",{className:"recruit-price"},price!==base?e_(React.Fragment,null,e_("s",null,base)," ",price," PTS"):`${price} PTS`),
          e_("button",{className:"pr-option-btn",disabled:!can,onClick:()=>p.onRecruit(h.title)},can?"RECRUIT":"NEED "+(price-p.score))
        )
      );
    })
  );
}

function PrPanel(p){
  const tabs=[["inbox","INBOX"],["reputation","REPUTATION"],["recruiting","RECRUITING"]];
  return e_("div",{className:"pr-section pr-tabbed"+(p.rootClass||"")+(p.spotlightClass||"")},
    p.hideTabs?null:e_("div",{className:"pr-tabs"},
      tabs.map(([k,label])=>e_("button",{key:k,
        className:"pr-tab"+(p.tab===k?" active":"")+(k==="inbox"&&p.prEvent&&p.tab!=="inbox"?" alert":""),
        onClick:()=>p.onTab(k)},label))
    ),
    e_("div",{className:"pr-tab-body"},
      p.hideTabs?e_(PrInbox,p):
      p.tab==="reputation"?e_(PrReputation,p):
      p.tab==="recruiting"?e_(PrRecruiting,p):
      e_(PrInbox,p)
    )
  );
}

// Adapt the tutorial waiting message to its available width.
function WaitingDirectorNote(){
  const ref=React.useRef(null);
  const [width,setWidth]=React.useState(220);
  React.useLayoutEffect(()=>{
    const el=ref.current;if(!el)return;
    const update=()=>setWidth(el.getBoundingClientRect().width);
    update();
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(update):null;
    if(observer)observer.observe(el);
    window.addEventListener("resize",update);
    return()=>{if(observer)observer.disconnect();window.removeEventListener("resize",update);};
  },[]);
  return React.createElement("div",{ref,className:"pr-timer-note",style:{minWidth:0}},width>=170?"◈ Waiting on you, Director...":width>=100?"◈ Waiting, Director...":"◈ Waiting...");
}
