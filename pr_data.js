// ─── PUBLIC RELATIONS DATA ─────────────────────────────────────────────────
// Headlines, Cassonik tips, Augusta/Franco content, reputation tables, recruiting, era swaps.
// Plain globals — load after data.js, before pr_logic.js.

// ─── NEWS SOURCES ──────────────────────────────────────────────────────────────
const NEWS_SOURCES=["The Guardians","Heroes Weekly","Villain Watch","Life and Death Magazine","The Heartthrob Weekly","Gust the Facts","The Franco Show","Golden Age","On the Field"];

// ─── NEWS HEADLINES ───────────────────────────────────────────────────────────
const HEADLINES={
  villainDefeatsHeroes:[
    "Y defeats Earth's strongest heroes!",
    "Y thwarts our beloved protectors!",
    "Defenders stalled by ruthless and cunning Y!",
    "Y comes out on top!",
    "Can anyone stop Y?",
    "Y is mere moments from conquering the world!",
    "'Why Y conquering the world isn't such a bad thing.' — Written by Definitely Not Y",
    "Top 10 'Hear Me Out's' — #1 is Y",
    "Y just embarrassed the best we have to offer!",
    "Who is managing these heroes?",
    "Generational fumble!",
  ],
  threatDefeatsHeroes:[
    "Natural Disaster bodies superheroes!",
    "Z eeks out victory over beloved heroes!",
    "Does Z have a point?",
    "Why Z is overrated…",
    "I for one welcome my new Z overlords",
    "Our heroes can't even defeat Z?",
  ],
  heroDies:[
    "Rest in Peace X, You will be remembered.",
    "X saved me, now they're gone… A biopic.",
    "A funeral ceremony for X.",
    "The President of the United States honors X at memorial.",
    "Why X was my favorite hero. — A young boy's story.",
    "Why X was my favorite hero. — A young girl's story.",
    "Why X was my favorite hero. — An old man's story.",
    "Why X was my favorite hero. — An old woman's story.",
    "The President of North Korea Calls US President to offer Condolences over X.",
    "The President of Russia Calls US President to offer Condolences over X.",
    "The President of China Calls US President to offer Condolences over X.",
    "The President of India Calls Pakistani President to mourn X.",
  ],
  heroesWinNoRel:[
    "X and X team up to stop Y!",
    "X and X save the day!",
    "Who did more work, X or X?",
  ],
  heroesWinDisdain:[
    "Who needs enemies when X and X have each other?",
    "Why X is really better than X, an opinion.",
    "Can we normalize X being better than X?",
    "We all know X carried X.",
    "Someone fire X from the team before they get X killed!",
    "I stan X, not X.",
    "Why those damn teens need to stop whining about X being better than X. Get over it.",
  ],
  heroesWinRomantic:[
    "The Power couple, X and X, save the world!",
    "X and X show us the power of love!",
    "Why shipping X and X is giving hopecore!",
    "Love, power, and heroism. What more could X and X want?",
  ],
  heroesDevelopRelationship:[
    "Super spice? X and X seen holding hands after battle.",
    "Naughty hero work? The secret life of X and X.",
    "The secret lives of our Heroes — X and X.",
  ],
  johnRedeemsVillain:[
    "John shows us no one is beyond saving.",
    "Can we trust Y to do good?",
    "Hopecore MadLad!",
  ],
  johnStopsVillainOrThreat:[
    "John might be that guy.",
    "This guy better never go evil…",
    "Why The Crimson Knight and John's relationship is saving the world.",
    "Is this the hero of the future?",
    "The Golden Boy from far away…",
    "We just learned that there's levels to this hero work.",
    "Who is John?",
    "I swear John is overrated… Even after this.",
  ],
  johnLeavesToOtherPlanets:[
    "Who will step up to protect us?",
    "Who could beat John in a fight?",
    "Will any villains start something with John gone?",
    "Top five team ups that could give John a run for his money.",
    "Why literally no team up could match John and The Crimson Knight.",
    "Crimson Knight not worried about John after months of disappearance.",
    "The Crimson Knight is more okay with John being gone than I am! An Opinion Piece.",
    "The best ability is availability. Why John can never be the GOAT",
    "Poll demanding for John's citizenship to be withdrawn increases.",
    "NSFW Fanfiction community more devastated than Crimson Knight over John's departure.",
  ],
  heroWinsSolo:[
    "X triumphs again!",
    "Can X be stopped?",
    "Forget teams, X has got our backs!",
    "X showed the world what heroism looks like.",
    "Honestly, who else do we need beside X?",
    "X kinda embarrassed their teammates today…",
    "Former Hero Elegus says X is the type of hero the world needs more of.",
    "WSPA who? X is talking.",
    "Right Person for the mission.",
    "X got lucky!",
    "X, the brave and the bold.",
  ],
  generic:[
    "X vs Y, who would win?",
    "We asked our audience their favorite ships, the top answer? X and X.",
    "Which heroes could beat X?",
    "Survey says this one supervillain could only be beaten by X.",
    "Is X overrated? Our answer… It depends…",
    "X or X? Why it's not close.",
    "My teenagers won't stop raving about X.",
    "Is X a psyop to convince young men to distrust society?",
    "Is X a psyop to convince young women to distrust society?",
    "Why liking X makes you a psychopath and liking X makes me cool.",
    "Why Y is kinda hot, and I'm tired of pretending they're not.",
    "Stop shipping Y with X! I can't keep liking all of this fanfiction!",
    "We asked 30k die hard fans who the hottest hero was. Their answer? X.",
    "Burning Love: The fanfiction of X and X that has tens of thousands of views.",
    "Enemies to lovers: Why millions ship X and Y.",
    "My child just told me they want to be like X when they grow up.",
    "Small Earthquake in the North Pacific.",
    "Hero X caught listening to their own biopic on audiobook.",
    "Discovering X: A hero's journey to finding themself.",
    "X isn't in my top 5. I'm tired of pretending otherwise.",
    "The Top 3 conversation is John, X, then X, and ya'll aren't ready for that conversation.",
    "I think we all know X is carrying the team.",
    "X is a diva. There I said it.",
    "Franco's Top 5 starts with X, and he has a point.",
    "Former Hero Weighs in on current top 5, his list starts with X.",
    "Second Captain Shamrock says X is the hero to watch right now.",
    "Second Captain Shamrock explains why Kimiko's Dragon Of the Daimyo was an honorary Silver age hero, and a pleasure to work with.",
    "The rookie to watch? X",
    "Fight breaks out on Hero Podcast as classic X vs X debate continues.",
    "The Franco Show lists top underrated heroes. X leads the list.",
    "If I were in charge I'd cut X today. Not a leader to the team.",
    "If my life is on the line, I need the top 5 to save the planet. I'm taking John, X, X, X, and X. I said it.",
    "Five heroes to beat Y, who are you taking? Why my team isn't complete without X.",
  ],
};

// Generic idle headlines — fire when no event-driven headline has populated for 10+ seconds
const GENERIC_IDLE_HEADLINES=[
  "WSPA HQ confirms no comment on recent hero drama.",
  "Poll: Which hero would you most want to have coffee with?",
  "Civilians report seeing a very fast blur near downtown. Probably fine.",
  "Local man insists he could have handled it himself.",
  "WSPA Director rated #1 most stressful job on Earth for the 4th consecutive year.",
  "Op-ed: Why we should all be nicer to supervillains.",
  "Dinosaur Researchers paper accidentally identifies fraud in colleagues research. Why she's unapologetic about defending the integrity of Academia.",
  "Scientists baffled by uptick in cryptid sightings globally.",
  "Hero merch sales at all-time high — economists baffled.",
  "Are our heroes weaker than they used to be? From Hughes to Elegus to TCK",
  "Heroes aren't weaker now. They're just not dying on rookie solo missions like they did in the Golden Age.",
  "Lizard People offer new tourist destination underground. Why it's not much to see...",
  "How Mentorship has changed the WSPA culture.",
  "The Legacy Of Abbas Ali. The man who held together the Silver Age.",
  "Astronomers admit they just witnessed the most legendary space battle of all time outside of solar system. Quote: 'You wouldn't even believe it bro.'",
  "Wealthy, happily married, successful pillar of his community explains why he now needs to take up underwater cave diving in cave labelled 'guaranteed death of cave divers' cave.",
  "Beloved hero brings back strange Ice Cream From Other Galaxy",
  "WSPA confirms: no, you cannot intern here. Stop asking.",
  "WSPA employee caught releasing confidential information to Video game company, their reason? To make it more realistic",
  "Hero caught using superpowers to win video game contests.",
   "Sentient Horse Shoe Crab People identified off the coast of New England. Sentience came surprisingly recently. They're very sweet...",
  "WSPA releases footage of drunken man trying to lift Hammer of 1000 Moons.",
  "Hero Couple caught making out on Mars by Rover and 500 scientists...",
  "Support group for civilians caught in hero battles gains record membership.",
  "New documentary on WSPA field operations greenlit by major studio.",
  "Indie Documentary crew in hot water for not stopping villain they were making documentary about.",
  "Anchors Aweigh, how one man withstood centuries.",
  "Alien Race called Tolicians offers gratitude to Earth after hero saves their Mother Spawn",
  "Franco says Anchor is not legendary -- 'He lost to Troxis, Daximous, even Jordan P. For a career this long I should be able to list some wins. Stop calling that man legendary.'",
  "Franco visibly winces as guest calls Seraph The GOAT",
  "Reminder: if you see a glowing crater, do not go near it.",
  "Geologists note unusual seismic activity. WSPA says it's 'being handled'.",
  "Franco explains why villain GOAT debate is more interesting than Hero GOAT Debate",
  "Fan site ranking every WSPA hero by 'huggability' goes viral.",
  "New Dragon TV Show debuts season to fantastic acclaim. How an alien made even the doubters see her heart.",
  "Dragon merch sells out in minutes.",
  "Dragon TV Show wins Emmy after protagonist and friends save Emmy Awards show.",
   "'Sakura's not even the most powerful hero in her family' -- Franco explains why Sakura is nowhere near GOAT debate",
  "Anonymous tip suggests at least one WSPA hero has a podcast.",
  "Civilian shoots their shot with rescuing hero...",
  "Dragon TV Show episode airing John TCK kiss overloads networks.",
  "John explains game from home on Sakura's stream. 'Like your soccer. Except you can use your hands. You can't hold the gem. And there's no field because we put the goals on opposite sides of any given galaxy.'",
  "Why WSPA has difficulty operating in the Balkans",
  "Supervillain guild groupchats leaked. They were debating Superhero GOAT debate.",
  "Former Captain Shamrock says hero work starts with getting your vegetables, ends with getting good rest.",
  "Elegus, the Man, the Myth, The Hero who defeated Cariggan. A biopic",
  "The Lineage of the Shamrock. The complexity of the inheritance. Why Styles says it's not easy to be the man in green.",
  "Styles seen at WSPA headquarters training Morris",
  "Styles and Mikonos seen training new batch of heroes.",
  "Earthquake attributed to hero training. Heroes say they will practice elsewhere.",
  "Elegus and Former Captain Shamrock seen at World Cup Event together sharing a beer.",
  "Superhero commentator Franco invites Styles Captain Shamrock to discuss GOAT debate",
  "Elegus explains why it's so hard to answer Silver Age GOAT Debate, but easy with Golden Age",
  "The Shrindex, the shrimp stock market, rises 6% as global dentistry increases.",
  "Shrumpply and Demand. Why the Shrimperson Wealth is so undesirable to the surface world.",
  "Frigid Waters. Why the largest battle in history was fought between mermaids and shrimp underwater.",
  "New Study reveals Shrimp Dynasty is oldest civilization on earth, starting in the Jurassic Era when Shrimp people developed intelligence to hone underwater cleaning and dental practices.",
  "The Shrimp that struck back. How Jordan P. Shrimperson managed the legendary feat of knocking out the Anchor.",
  "Cinderman, Styles Captain Shamrock, and Elegus reminisce on top saves over the past forty years.",
  "Golden Age Versus Silver Age? What's the difference?",
  "Trekken, Wildcard, Magnetrix, Jordan P. Shrimperson, Lamentia. The Biopic on the Golden age heroes who fought alongside Hughes Captain Shamrock, The Anchor, and Seraph.",
  "Elegus and Styles Captain Shamrock. THe men who defined the silver age of heroes.",
  "Silver Age Versus Golden Age. Who would win? Where does the Anchor Fit in?",
  "Silver Age Heroes reunion at Elegus Manor in Greece. Attended by The Anchor, Seraph, Styles Captain Shamrock, Cinderman, Luminia, Corouson, and James P. Shrimperson. The Flip",
  "Strange loves, how a Knight and an Alien fell in love.",
  "Heroes caught at Football game holding hands...",
  "Former Hero Cinderman admits beef with Styles Captain Shamrock. Says two fought three times, one of which came to blows outside of Irish pub.",
  "Hero found at residence of famous Actress. Two say they are just friends...",
  "Hero found at residence of famous Actor. Two say they are just friends...",
  "I'm Sick of Alien Invasions. Yes even the benevolent ones.",
  "Silver Meadows HOA threatens to steal Russian Millitary Technology to defend neighborhood.",
  "Rumors of Mysterious AI Execution Robot designed to murder heroes abound.",
  "Property insurance premiums rise for the 12th straight quarter.",
];

function pickHeadline(type,heroes,villainName,threatName){
  const pool=HEADLINES[type];
  if(!pool||!pool.length)return null;
  let h=pool[Math.floor(Math.random()*pool.length)];
  const heroNames=heroes.filter(x=>x&&x.title).map(x=>x.title);
  const src=NEWS_SOURCES[Math.floor(Math.random()*NEWS_SOURCES.length)];
  // Replace X placeholders with hero names
  let i=0;
  h=h.replace(/\bX\b/g,()=>heroNames[i++%heroNames.length]||"our heroes");
  // Replace Y with villain name
  if(villainName)h=h.replace(/\bY\b/g,villainName);
  // Replace Z with threat name
  if(threatName)h=h.replace(/\bZ\b/g,threatName);
  return `[${src}] ${h}`;
}
// ─── PUBLIC RELATIONS PANEL ────────────────────────────────────────────────
const CASSONIK_TIPS=[
  "Pro tip: Deploy in teams of four, that way you don't get blindsided if a mission goes south.",
  "Make sure to heal up resting heroes.",
  "Leveling up heroes to veteran unlocks critical abilities.",
  "Heroes that disdain each other are less likely to succeed.",
  "Different threats require different deployments.",
  "Stack heroes that have synergy.",
  "I asked out the Deputy Director once. He turned me down. I don't know why I told you that.",
  "Focus on the highest priority threats first.",
  "The Password to the Confidential section is \"WSPA\". It's a security issue I know. Hide in plain sight I guess.",
];
const CASSONIK_SUICIDE_QUOTES=[
  "Heroes don't love being sent out alone and hurting, Director. Keep an eye on morale.",
  "Sending someone out like that, alone and low on health? They notice, Director.",
];
// {text} = the 100-character line the Director typed. {name} = Director's name.
const AUGUSTA_LOSS_TEMPLATES=[
  (text,name)=>`"${text}" — "Yeah, yeah. Keep talking." —Franco`,
  (text,name)=>`"${text}" — Why this director understands marketing after a loss.`,
  (text,name)=>`I'm sorry but "${text}" is not good enough.`,
  (text,name)=>`We almost died, but that's okay because WSPA Director ${name} says "${text}"`,
  (text,name)=>`Let's all agree this director shouldn't be allowed to say things like "${text}" after that performance.`,
];
const AUGUSTA_WIN_TEMPLATES=[
  (text,name)=>`Director ${name} is right. "${text}"`,
  (text,name)=>`Look, I get it. You're feeling it because of that win. But saying "${text}"? Really?`,
  (text,name)=>`"${text}". Legendary words from a legendary Director of the modern age.`,
  (text,name)=>`WSPA needs to pay this director more. Saying things like "${text}".`,
  (text,name)=>`"${text}". I felt that. We all need to think about that.`,
];
const AUGUSTA_NO_COMMENT_HEADLINE="[Augusta Spin] WSPA Director decided not to comment.";



// ═══════════════════════════════════════════════════════════════════════════
// DIRECTOR REPUTATION, RECRUITING & ERA SWAPS
// ═══════════════════════════════════════════════════════════════════════════

// Favor change per mission by threat priority. Added on a win, subtracted on a loss.
// yellow = Low, orange = Medium, red = Priority One, purple = Critical.
const MISSION_FAVOR_DELTAS={yellow:0.5,orange:2,red:5,purple:5};
const FAVOR_START=50;
const AUGUSTA_REP_SECONDS=60;   // time to answer a reputation question
const AUGUSTA_PRESS_SECONDS=120; // time to answer classic Face the Press
const NO_COMMENT_PENALTY=2;      // each meter, when "No Comment" or timeout

// Tiers: [min,max,label,scoreMult,priceMult]. Public favor changes mission POINTS;
// hero favor changes mission SUCCESS (see pr_logic) and recruit PRICE.
const PUBLIC_FAVOR_TIERS=[
  {min:0,max:20,label:"Abysmal",pointsMult:0.5,color:"#ff3333"},
  {min:21,max:40,label:"Subpar",pointsMult:0.75,color:"#ff7722"},
  {min:41,max:60,label:"Average",pointsMult:1,color:"#ffaa00"},
  {min:61,max:80,label:"Competent",pointsMult:1.1,color:"#88dd44"},
  {min:81,max:100,label:"Phenomenal",pointsMult:1.2,color:"#33ff88"},
];
const HERO_FAVOR_TIERS=[
  {min:0,max:10,label:"Abysmal",pointsMult:0.8,priceMult:1.5,color:"#ff3333"},
  {min:11,max:30,label:"Subpar",pointsMult:0.9,priceMult:1.3,color:"#ff7722"},
  {min:31,max:60,label:"Average",pointsMult:1,priceMult:1,color:"#ffaa00"},
  {min:61,max:90,label:"Competent",pointsMult:1.05,priceMult:0.9,color:"#88dd44"},
  {min:91,max:100,label:"Phenomenal",pointsMult:1.1,priceMult:0.8,color:"#33ff88"},
];

// Augusta's question pool. favor:"rep" prompts change the meters (pub/hero = change to
// General Public / Heroes). The free-text "Face the Press" prompt is in the same pool
// but never touches the meters. {X} / {X2} are filled with random roster heroes.
// heroSlots: how many roster heroes to pick. preferBench: prefer heroes not deployed.
const AUGUSTA_PROMPT_POOL=[
  {id:"cause",favor:"rep",lossOnly:true,text:"Director, what caused the loss today?",answers:[
    {label:"This is my fault.",pub:-5,hero:5},
    {label:"Wrong team for the job.",pub:5,hero:-5}]},
  {id:"safe",favor:"rep",lossOnly:true,text:"Are we safe after this loss?",answers:[
    {label:"Of course. We have everything under control.",pub:5,hero:-5},
    {label:"It's a little dicey, but we're doing our best. I trust my team.",pub:-5,hero:5}]},
  {id:"southern",favor:"rep",lossOnly:true,heroSlots:1,text:"Where did this mission go south?",answers:[
    {label:"{X} choked.",pub:5,hero:-5},
    {label:"Missions go south. I need to train up my team. This is on me.",pub:-5,hero:5}]},
  {id:"incorporate",favor:"rep",lossOnly:true,heroSlots:1,preferBench:true,text:"People are saying you lost because you didn't incorporate {X} enough. Is this true?",answers:[
    {label:"I think they're great, I just had different mission parameters in mind.",pub:-5,hero:5},
    {label:"I will manage my team as I please. I know what I'm doing.",pub:5,hero:-5}]},
  {id:"feud",favor:"rep",lossOnly:true,text:"Gossip says you've been feuding with your deputy director and Cassonik over how you run WSPA. What's your comment?",answers:[
    {label:"Cassonik and George do a great job. I need to listen to them more.",pub:-5,hero:5},
    {label:"They need to shut up and let me do my job.",pub:5,hero:-5}]},
  {id:"important",favor:"rep",lossOnly:true,heroSlots:2,text:"Which of your heroes is most important to the team right now?",answers:[
    {label:"Each hero has a part to play in this organization.",pub:-5,hero:5},
    {label:"It's gotta be {X} or {X2} if I'm being honest. They're on a tear right now.",pub:5,hero:-5}]},
  {id:"press",favor:"none",kind:"press",text:null}, // classic Face the Press: free text, +20 pts, no favor change
];

// Headlines pulled when PUBLIC favor falls into these tiers. "X" = a random hero.
const SUBPAR_HEADLINES=[
  "WSPA Director underperforming versus expectations.",
  "Why the world isn't going in the right direction.",
  "10 ways the new director can improve. #3 will shock you.",
  "Talk Show host pleads WSPA director to start unleashing X.",
  "Why I'm worried my children won't know a safer world.",
  "Bring back Ali!",
  "At what point will we admit the new director is a failure?",
];
const ABYSMAL_HEADLINES=[
  "Fire the new WSPA director! Now!",
  "This Director stinks! Get someone else in the chair!",
  "Petition to appoint George Nichols as new Senior Director receives millions of signatures.",
  "Every day I wake up hoping the new director has stepped down.",
  "We can't live like this. Get someone competent in charge!",
  "Protests at WSPA Headquarters number in the tens of thousands.",
  "Supervillain goes viral gloating he thinks he's more popular than the current director of WSPA. He might be right!",
  "Dear Director. I was wrong about you. You're not qualified.",
];

// Recruiting: base price in score points (hero favor then modifies it).
const RECRUIT_BASE_PRICE=50;
const RECRUIT_PRICES={"John":150};
const AD_WATCHES_REQUIRED=3;
const AD_UNLOCK_LINE="I think I can help you do a lot of good.";
// Per-character Heroes of Tomorrow dialogue overrides for manually tuned prospect lines.
const HOT_PROSPECT_LINES={};

// One-time veteran PR inbox cards. speaker keys resolve to these portraits;
// dialogue arrays are queued one line at a time for multi-speaker scenes.
const VETERAN_PR_SPEAKERS={
  "The Crimson Knight":{name:"The Crimson Knight",portrait:"portraits/The_Crimson_Knight.jpg",lines:[["The Crimson Knight","Director, I’d like to introduce you to someone very special to me…"]]},
  Dinosia:{name:"Dinosia",portrait:"portraits/Dinosia.jpg",lines:[["Dinosia","Thanks for all your help! I got published! With the help of my new advisor! It’s Dr. Elken now! Well, it would be if I cared about titles! I’m thinking about setting up a training program for the other new recruits."]]},
  "El Infinite":{name:"El Infinite",portrait:"portraits/El_Infinite.jpg",lines:[["El Infinite","Oh… It’s you. My paper was tagged for plagiarism. That’s four years of school down the drain. I need to rethink some things. I don’t think people really like me…"]]},
  "Captain Shamrock":{name:"Captain Shamrock",portrait:"portraits/Captain_Shamrock.jpg",lines:[["Captain Shamrock","I am Captain Shamrock! Get behind my shield. I’ll lead the way!"]]},
  "The Dragon of the Daimyo":{name:"The Dragon Of The Daimyo",portrait:"portraits/The_Dragon_Of_The_Daimyo.png",lines:[["The Dragon of the Daimyo","For too long, I’ve put myself first. Let’s take this on together! Show no fear!"]]},
  "Skull Crusher":{name:"SkullCrusher",portrait:"portraits/Skull_Crusher.jpg",lines:[["SkullCrusher","It is a matter of discipline, dedication, resilience, and love. I learned from good mentors. Now it’s my turn to demonstrate them for all."]]},
  Aurora:{name:"Aurora",portrait:"portraits/Aurora.jpg",lines:[["Aurora","Director. Can you understand me? This is amazing! I can talk again! I can hear you! I’m so happy! This is the greatest day of my life!"]]},
  Artemis:{name:"Artemis",portrait:"portraits/Artemis.jpg",lines:[["Artemis","I got to hug someone today. And it felt like actually being touched. I’m not looking to test it out too much, but I think I can live a somewhat normal life. This is amazing."]]},
  Titanaboa:{name:"Titanaboa",portrait:"portraits/Titanaboa.jpg",lines:[["Titanaboa","I’m human again. For the first time, I get to walk on human feet. I’m gonna go order a massive cheeseburger. Real food. Human foods. And chocolate! I can eat chocolate again!"]]},
  Ariadus:{name:"Ariadus",portrait:"portraits/Ariadus.jpg",lines:[["Ariadus","I… I can control it now. It’s getting easier. I can start to live again…"]]},
  Chupacabra:{name:"Chupacabra",portrait:"portraits/Chupacabra.jpg",lines:[["Chupacabra","I held myself responsible for some things that happened a while back. Perhaps I always will to some degree, but the venom is gone. I’m ready to try and rebuild a semblance of a life, but much slower this time…"]]},
  Swirrlous:{name:"Swirrlous",portrait:"portraits/Swirrlous.jpg",lines:[["Swirrlous","Director, you were so right. This is the real way to do good. While working here, I found some things. If we redeem a villain and get them to veteran, they can join our roster as a new prospect under the Heroes of Tomorrow section. Think about how much good we can do! I’m going to help the deputy director with covert ops!"]]},
  "Mrs. Peanut":{name:"Mrs Peanut",portrait:"portraits/Mrs._Peanut.jpg",lines:[["Mrs Peanut","It’s a complex thing. Sentience, interspecies dynamics. I consume sunlight, but you cannot. What does that make us? Am I cursed to be your eternal prey? I think not. Humanity has a tenderness and fraternity in sentience, and just as you eat shrimp, you are respectful to the shrimpersons. I’m leaving this life. I’ve met someone, and I intend to charter a new path. Thank you for everything."]]},
  "The Vicountess":{name:"The Viscountess",portrait:"portraits/The_Vicountess.jpg",lines:[["The Viscountess","I’m done being an engineer. I’m gonna move to ranching. I’ll still be around to help as needed. I think Ostrich farming might be fun? My husband eats a lot of eggs."]]},
  "Professor Cyanide":{name:"Professor Cyanide",portrait:"portraits/Professor_Cyanide.jpg",lines:[["Professor Cyanide","Greg… This is my boss, the director of WSPA."],["Greg","Hello Director. And before this, you were a supervillain?"],["Professor Cyanide","Yes. I was."],["Greg","Hua, You never needed to hide this from me. Any of it. I love you for who you are, and I’m deeply saddened that you felt you couldn’t share the burdens of your life with me. For better and for worse is in our vows for a reason. But I also know you were afraid and ashamed for a reason, and I want you to know that I still love you. Director, thank you for giving her the opportunity to turn things around. Hua, is it okay if I speak with the director alone?"],["Professor Cyanide","Of course."],["Greg","What you’re doing here, it's remarkable. My wife is an incredible woman, but an evidently dangerous one. I want to ask, without her present, what the scope of her damage is. Has she made up for her past? … She has? Wonderful. I know you’re a busy man, so we’ll get out of your way, but thank you again for everything."]]}
  ,Bathsheba:{name:"Bathsheba",portrait:"portraits/Bathsheba.jpg",lines:[["Bathsheba","My magick called from dark places. I sought it when I was powerless, but that’s not the case anymore. I’ve been working with Ironside and AJ to start using tech instead, and it’s been going great. I’m much happier now that I’m not channeling the darkest corners of the aether through my veins."]]}
  ,"Tōyu":{name:"Toyu",portrait:"portraits/Toyu.jpg",lines:[["Toyu","I believed the seven virtues were not aligned. How could I exhibit righteousness and benevolence simultaneously when my enemy does not. Is respect wasted on he who cannot reciprocate? I dedicated myself to the one I trusted most as a boy, the virtue of honor. Now I see that it is through sincerity that each virtue flows."]]}
};

// ─── ERA SWAPS ──────────────────────────────────────────────────────────────
// Same dialogue, different face. Keys are the Modern-age speakers used by the PR panel.
// headlineTag is the "[Source]" text that replaces the Modern one inside headlines.
const ERA_SWAPS={
  modern:{
    cassonik:{name:"Cassonik",portrait:"portraits/Cassonik.jpg"},
    nichols:{name:"George Nichols",portrait:"portraits/George_Nichols.jpg"},
    franco:{name:"Franco",portrait:"portraits/Franco.jpg"},
    augusta:{name:"Augusta Spin",portrait:"portraits/Augusta.jpg"},
    francoTag:"The Franco Show",augustaTag:"Augusta Spin",
    cassonikRef:"Cassonik",nicholsRef:"George"
  },
  silver:{
    cassonik:{name:"Hughes Captain Shamrock",portrait:"portraits/Hughes.jpg"},
    nichols:{name:"The Iron Legend",portrait:"portraits/Mason.jpg"},
    franco:{name:"Valo Franco",portrait:"portraits/Valo_Franco.jpg"},
    augusta:{name:"Walter Bronchite",portrait:"portraits/Walter_Bronchite.jpg"},
    francoTag:"The Valo Franco Show",augustaTag:"Walter Bronchite",
    cassonikRef:"Hughes Captain Shamrock",nicholsRef:"The Iron Legend"
  },
  golden:{
    cassonik:{name:"Hughes Captain Shamrock",portrait:"portraits/Hughes.jpg"},
    nichols:{name:"The Iron Legend",portrait:"portraits/Mason.jpg"},
    franco:{name:"Valo Franco",portrait:"portraits/Valo_Franco.jpg"},
    augusta:{name:"Walter Bronchite",portrait:"portraits/Walter_Bronchite.jpg"},
    francoTag:"The Valo Franco Show",augustaTag:"Walter Bronchite",
    cassonikRef:"Hughes Captain Shamrock",nicholsRef:"The Iron Legend"
  },
};
