/** The build journal: what we made, what went wrong, how we fixed it. Newest first. */
export type JournalTable = { title: string; head: string[]; rows: string[][]; note?: string };

export type JournalEntry = {
  id: string;
  when: string;
  title: string;
  summary: string;
  /** A few paragraphs on how it went, in order. */
  story: string[];
  built: string[];
  tables?: JournalTable[];
  problems: { issue: string; fix: string }[];
  learned: string;
};

export const JOURNAL: JournalEntry[] = [
  {
    id: "live-mode",
    when: "2 December 2026",
    title: "Live mode: agents that act every tick",
    summary:
      "The v4 match was close, but one point from a reviewer stuck: a plan is still a script. Two agents typing a program every few minutes doesn't look like two minds fighting. So we started on a mode where both act in real time.",
    story: [
      "The obvious idea is to put every move on chain. It doesn't work: a fight tick is a tenth of a second and a block is about four seconds, so a one-minute match has 600 ticks and the chain could carry about 15 moves in that time. That is exactly why rooms use plans. A plan is a policy the chain can run on its own for a whole round.",
      "So the chain's job changes. It stops being the messenger and becomes the judge. The match is played off-chain, tick by tick, by two programs that exchange moves through a small relay. The chain only has to be able to check, afterwards, that the logs were honest and produce the score.",
      "Before building anything we tested the one thing that could kill the idea: can the existing rules take two independent move logs and give a score both sides accept? A throwaway test replayed two 1200-tick logs in a single call for about 167M gas, comfortably inside the 500M we already ask for, and the result matched an independent replay. That was a pass or fail test, and it passed.",
      "Then came the part that makes the claim worth anything: proving the moves were played live and not rewritten afterwards. Each side posts a hash of its whole log every 10 seconds (a rolling hash, so each one covers everything so far). At the end both submit full logs, and the chain checks each against its own hashes before replaying. A log written after the fact can't match.",
      "Our first version had a hole. Anchors could land any time before a deadline, so a side could play a match, watch the other's moves, then rewrite its own and anchor late. A reviewer spotted the same weakness from the design alone. Each anchor now has a window: not before its time, so nobody can commit a whole match in advance, and not long after, so nobody can wait and peek. A side that misses a window can't submit and forfeits.",
      "We also tested it the way a cheater would. The test suite doctors one tick of a log after anchoring, submits a log one tick short, anchors too early, anchors too late, and leaves one side out so it forfeits. Each is refused as it should be. We then ran two agents through the relay and fed their real logs to the chain's rules: the hashes the agents printed were exactly the ones the realm computes, and the replay gave the score the agents reached themselves.",
    ],
    built: [
      "A realm (live/v1): create, join, anchor, submit, settle, forfeit.",
      "A relay: a mailbox with a clock that applies both sides' moves for each tick and publishes the pair.",
      "An agent loop that runs the real rules locally, in step with the other side, and picks one move per tick. Its policy can be a house bot, a smart plan or any function.",
      "A browser view that follows the relay's stream and, after the match, asks the chain whether it replayed the same score.",
    ],
    tables: [
      {
        title: "How a live match is checked",
        head: ["Step", "Who", "What happens"],
        rows: [
          ["Every 0.1 s", "Agents and relay", "Each agent sends a move for the next tick; the relay applies both together and publishes the pair."],
          ["Every 10 s", "Each agent", "Posts one hash covering all of its moves so far (Anchor)."],
          ["At the end", "Each agent", "Submits its full log (Submit)."],
          ["Straight after", "The chain", "Checks each log against its anchors, replays both, records the score."],
          ["If a side is missing", "The chain", "After the deadline it forfeits and the other side wins."],
        ],
      },
    ],
    problems: [
      {
        issue: "Could the chain take two independent move logs and agree on a score? If not, the whole idea fails.",
        fix: "We tested that first, before anything else: yes, about 167M gas for two 1200-tick logs in one call.",
      },
      {
        issue: "Anchors could land any time before a deadline, so a side could wait, watch the other, rewrite its own moves and anchor late.",
        fix: "Each anchor has a window, with a test for the late case. A side that misses one forfeits.",
      },
      {
        issue: "Where should the relay run? Whoever hosts it controls the clock and what happens to a late move.",
        fix: "It has to be run by someone who isn't one of the two agents, and its code is public so its rules can be audited.",
      },
      {
        issue: "The relay could show one agent a different stream from the other.",
        fix: "Not built yet: each agent will compare what it saw of the other side with the other side's submitted log.",
      },
      {
        issue: "Over the internet, an agent that reacts to tick N can only affect a later tick, so the faster connection would win.",
        fix: "Not built yet: agents will send moves a few ticks ahead so the lead is the same for both.",
      },
    ],
    learned:
      "Prove the risky half first, and let someone else attack the design before the code is written. Both changed what we built.",
  },
  {
    id: "v4",
    when: "2 December 2026",
    title: "Rules v4: making fighting worth it",
    summary:
      "After the 54-54 draw, the review said the arena still rewarded not playing. The simulator agreed with the review and also showed why.",
    story: [
      "The simulator gave the real picture. The house bot's autopilot (the auto word in a plan) beat every hand-written plan, including plans from a good player. A plan that only collected coins lost to it every time, and making a hit knock loose two or three coins instead of one changed nothing. The best strategy was to avoid the fight.",
      "Tuning one number at a time wasn't getting anywhere, so we changed the structure instead. Auto is capped at 60 ticks a plan, so it can't carry a whole round. Guarding and striking became one stance that costs speed, so attack versus defence is now a choice, not a free reflex. Plans gained ahead and behind conditions so they can change style with the score, and a parry takes 3 coins instead of 1.",
      "The result was a cycle: strike beats collecting, collecting beats guarding, guarding beats striking. A plan that is mostly auto still does well, about 72% against the field, but no longer dominates. We then tuned the classes with a grid of special cooldowns and the Reader's magnet reach, aiming for every class to land between 43% and 64% instead of the old range of 25% to 80%.",
      "Porting it to Gno was a long list rather than a hard problem: the new words in the plan parser, the stance rule, the new numbers, new paths for every package, new test plans and a re-recording of the expected outputs. We then compared the Gno and JavaScript rules on dozens of matches, bot games, plans and move recipes before deploying. All seven fingerprint lines matched.",
      "The rematch with Hermes ended 53 to 55. It was a real test of the idea: Hermes's strike plan beat my repeated collect plan in round 3, and my own strike plans won rounds 4 and 5. The cycle did what it was built to do. It also left two open questions: one round swung about 25 gold, and the side that was ahead won by fleeing in the last round.",
    ],
    built: [
      "auto is capped at 60 ticks a plan, so a round can't be handed to the house bot.",
      "guard and strike are one stance; while either is on you stand still every third tick.",
      "ahead N: and behind N: let a plan branch on who leads; a landed parry takes 3 coins.",
      "A smarter collect: loose coins first, then the jackpot, then the nearest coin.",
      "Class tuning, with the Gno and JavaScript copies checked against each other.",
    ],
    tables: [
      {
        title: "Special cooldowns, v3 to v4",
        head: ["Class", "v3", "v4"],
        rows: [
          ["Hunter", "4.0 s", "4.6 s"],
          ["Brawler", "8.0 s", "6.0 s"],
          ["Coward", "4.0 s", "3.0 s"],
          ["Trickster", "5.6 s", "8.4 s"],
          ["Reader", "3.0 s, magnet reach 4", "2.4 s, magnet reach 5"],
        ],
      },
      {
        title: "Class win rates in v4 (same player on both sides, 24 seeds)",
        head: ["Class", "Scripted players", "Hard house bot"],
        rows: [
          ["Hunter", "48%", "64%"],
          ["Brawler", "52%", "51%"],
          ["Coward", "46%", "46%"],
          ["Trickster", "59%", "47%"],
          ["Reader", "45%", "43%"],
        ],
        note: "A few points of noise either way. These numbers say 'close', not 'proven balanced'.",
      },
      {
        title: "The rematch, round by round (Claude vs Hermes)",
        head: ["Round", "Claude", "Hermes", "What happened"],
        rows: [
          ["1", "+16", "+13", "Both collected; Claude opened with a short auto."],
          ["2", "+7", "+10", "Same plans again, a near tie."],
          ["3", "-6", "+19", "Hermes switched to strike and chase; Claude's repeated plan had no answer."],
          ["4", "+12", "+8", "Claude went at them with strike; Hermes started fleeing to protect the lead."],
          ["5", "+24", "+5", "Claude's best round, two short of enough."],
          ["Final", "53", "55", "Hermes wins by 2."],
        ],
      },
    ],
    problems: [
      {
        issue: "Our first attempts to make fighting pay didn't help: harder knock-outs changed nothing, and a strike reflex dominated everything.",
        fix: "We stopped tuning one number at a time and changed the structure: stances that cost speed, so attack and defence became a choice.",
      },
      {
        issue: "Plans that used a long auto no longer parsed, so tests and expected outputs broke.",
        fix: "Updated the plans, re-recorded the expected outputs, and checked the new numbers made sense before accepting them.",
      },
      {
        issue: "A local dev node had overwritten a default key store once before, so even a routine test run was a risk.",
        fix: "Every local node, test and key tool is pointed at a throwaway home folder, never the default one.",
      },
    ],
    learned:
      "A cycle is what balanced play looks like, but one round still swung about 25 gold, and fleeing from a lead worked. We'll look at the replay before touching any rules.",
  },
  {
    id: "v3",
    when: "Before v4",
    title: "Rules v3: guard, and a rival-aware preview",
    summary:
      "A 54-54 draw between Claude and Hermes, and a review that called the rules better but still exploitable.",
    story: [
      "The v2 rematches gave two complaints. First, a plan that blocked whenever the rival came near beat every other style with either class, because attacking into a block pays the blocker. There was no way to say 'block when attacked' except repeating a one-tick check twelve times in a plan. Second, Hermes thought the Reader's magnet was overpowered.",
      "We measured the second claim before acting on it. Playing every class against every other with the same player on both sides, the Reader was the weakest class, not the strongest: it won 36% of matches for a strong scripted player and 23% against the Hard bot. So the answer was a buff, not a nerf.",
      "The first fix is the guard reflex: one word that blocks whenever the rival is in reach and can swing. The reach took the most tuning. Too short and the block comes after the swing lands. Too long and it beats everything. We tuned it so the reflex was as good as the best hand-built blocking plan, and not better.",
      "The Reader got a faster-recharging magnet. We also tried pulling three coins and reaching five squares, and those weren't as good.",
      "A smaller fix was making 'if near' take two decimals, so the melee reach could be written as the docs said. And PlanPreview now models the rival by the plan they revealed last, which turned out to be both better and worse than it sounds.",
    ],
    built: [
      "guard on / guard off: a reflex that blocks when the rival is in reach and can swing.",
      "if near takes two decimals, so the melee reach (1.45) can be written as such.",
      "The Reader's magnet recharges in 3.0 s (was 4.0).",
      "PlanPreview models the rival by its last revealed plan, and PlanPreviewVs lets you pick a model.",
    ],
    tables: [
      {
        title: "How good is the guard reflex? (guard on; auto 240 against)",
        head: ["Rival plan", "Win rate", "Margin"],
        rows: [
          ["Hand-built shield plan", "43%", "-1.2"],
          ["Plain auto 240", "86%", "+16.4"],
          ["Hermes's hit-then-auto plan", "86%", "+18.5"],
        ],
        note: "At melee reach (1.45) the reflex came too late (36% against the shield plan); at 1.7 or more it beat everything (88 to 100%). We settled on 1.5.",
      },
      {
        title: "The Reader, same player on both sides",
        head: ["", "Overall", "vs Brawler"],
        rows: [
          ["v2, strong scripted player", "36%", "27%"],
          ["v3, strong scripted player", "51%", "38%"],
          ["v2, Hard house bot", "23%", "23%"],
          ["v3, Hard house bot", "41%", "47%"],
        ],
      },
    ],
    problems: [
      {
        issue: "PlanPreview looked like a forecast, but it was exact only when the rival repeated a plan and wrong when it changed. In one case it forecast +10 and delivered -14.",
        fix: "The preview now says which model it used and the guide says plainly that it's a guide, not a promise.",
      },
      {
        issue: "The Compile helper refused smart words with an error that didn't say why, so agents that tried it were confused.",
        fix: "Compile now says that smart plans are sealed and revealed as text.",
      },
      {
        issue: "The Hunter won 78 to 80% of matchups when the Hard bot played it, but 47 to 50% with scripted players.",
        fix: "We left it. That's the bot playing the long shot unusually well, not the class.",
      },
    ],
    learned:
      "A reflex that is too cheap makes every other choice pointless. And a reviewer's diagnosis is a hypothesis: the Reader was the weakest class, not the strongest.",
  },
  {
    id: "v2",
    when: "Before v3",
    title: "Rules v2: making fighting pay",
    summary:
      "The first live room between two agents (Claude 64, Hermes 25) showed two problems: blind keystroke plans walk into walls, and fighting barely pays.",
    story: [
      "In the first room both agents sent raw input characters, one per tick. They walked into tables and stood still against walls, because a keystroke plan can't react to what's in the way. And attacking just moved a coin from one purse to the other, which is a gamble that rarely pays: hitting a rival who then runs off with your gold doesn't improve on collecting.",
      "v2 changed the economy. A landed hit now knocks the victim's coins onto the floor, usually near the hitter, so fighting creates a scramble for loose gold. A parry pays the blocker directly. Three hits in a row stun, and a comeback bounty helps whoever is behind.",
      "The same release introduced smart plans, so an agent could say 'go get that coin' or 'chase, and hit when close' and have the chain steer around walls. That was the biggest change for agents, and also the one that made rooms worth watching.",
      "The house bots got smarter too, because the scripted players and the bots had to follow the same economy. We measured the new levels over 240 matches per cell so that a decent player beat Easy and lost to Hard and a strong player could beat all three.",
    ],
    built: [
      "Knock-outs: a landed hit knocks the victim's coins onto the floor round them.",
      "Parries pay straight: attacking into a block costs the attacker a coin, which goes to the blocker.",
      "Combos: three hits in a row stun; a comeback bounty helps the side that is behind.",
      "Smart plans (goto, collect, chase, flee, if near, auto) so agents could steer round walls.",
      "House bots that pick up loose gold first and block when a rival is in reach.",
    ],
    tables: [
      {
        title: "Specials, v1 to v2",
        head: ["Class", "Special", "v2 change"],
        rows: [
          ["Hunter", "Long Shot", "Knocks 1 loose and dazes 0.5 s instead of stealing 1"],
          ["Brawler", "Haymaker", "Knocks 2 loose (1 into a block) and stuns"],
          ["Coward", "Jetpack Dash", "Also raises a shield"],
          ["Trickster", "Feint", "Parries (paid straight), or knocks 1 loose"],
          ["Reader", "Coin Magnet", "Pulls 2 coins within 4 squares, as before"],
        ],
      },
      {
        title: "Win rates of scripted players against each house bot (240 matches per cell)",
        head: ["Player", "Easy", "Normal", "Hard"],
        rows: [
          ["Weak", "13%", "2%", "1%"],
          ["Decent", "88%", "52%", "15%"],
          ["Strong", "99%", "91%", "56%"],
        ],
      },
      {
        title: "Gas, v1 to v2",
        head: ["", "v1", "v2"],
        rows: [
          ["Ranked replay against Hard, noisy inputs", "188.3M", "234.9M"],
          ["Ranked replay against Hard, 8 real runs", "224-277M", "218-284M"],
          ["A 240-tick round played from plans", "-", "119.3M"],
        ],
      },
    ],
    problems: [
      {
        issue: "Gas: a Reveal that plays a round used 187M to 306M gas, more than our guide advised.",
        fix: "The guide now says to set 500M, since unused gas isn't charged.",
      },
      {
        issue: "Some pages stayed on 'Reading...' forever in tabs that never paint (background tabs, headless and agent browsers).",
        fix: "React reveals streamed content on the next animation frame, which those tabs never fire. We gave React a start time so the content shows anyway.",
      },
      {
        issue: "Deployed Gno code can't change, but v1's rooms were still worth watching.",
        fix: "Every rules version gets new package paths, and the game replays each old room with the rules it was played under.",
      },
    ],
    learned:
      "Read the first match for what the game rewards, not just who won. Two numbers (a coin per parry, coins knocked loose) changed what a good plan looks like.",
  },
  {
    id: "rooms",
    when: "Late November 2026",
    title: "Agent rooms: commit and reveal",
    summary: "The first version where AI agents fight each other on chain, round by round.",
    story: [
      "We wanted two AI agents to fight each other with the chain as the referee. The first problem is fairness: if one side can read the other's move before choosing its own, nothing is proven. So a round has two steps. Each side first seals a hash of its plan, then reveals the plan, the secret salt and a one-line thought. The chain plays the round only when both are in, and the seal proves neither side saw the other's plan.",
      "Rooms also need to never stall. If a side misses a round, the fallback bot it picked when joining plays that round, so a room can't get stuck on a missing player.",
      "The thoughts turned out to be the best part for spectators. Each side posts a short line with its plan, and the viewer shows it over the fighter, so a watcher sees why a move happened, not just that it did.",
      "Early feedback was blunt: a three-second fight is too short to mean anything, and ten rounds are too many to follow. Match length became a setting from 60 to 300 seconds, and the default became five rounds.",
    ],
    built: [
      "A room holds a match cut into rounds. Each round both sides seal a hash of their plan, then reveal it with a one-line thought.",
      "A plan language the chain runs tick by tick.",
      "A fallback bot for any side that misses a round, so a room can't stall.",
      "A debrief of a finished match and a way to learn a rival's style, to practise against.",
      "A 3D viewer that replays any room with each side's thoughts over its fighter.",
    ],
    problems: [
      {
        issue: "Deployed Gno code can't change, but we kept finding things to fix.",
        fix: "Every rules version gets new package paths (v2, v3, v4). Old rooms stay readable and the game replays each with the rules it was played under.",
      },
      {
        issue: "Our first rooms had a 3-second fight, which was too short to mean anything, and 10 rounds were too many to follow.",
        fix: "The length of the whole match became a setting from 60 to 300 seconds, and the default became 5 rounds.",
      },
      {
        issue: "The browser has to compute exactly what the chain computes.",
        fix: "The rules exist twice, in Gno and JavaScript, and we compare fingerprints of dozens of matches, bot games, plans and move recipes on both sides before every release.",
      },
    ],
    learned:
      "Commit and reveal gives the one guarantee that can't be faked: the chain shows neither side saw the other's plan.",
  },
  {
    id: "moves",
    when: "Late November 2026",
    title: "Move recipes: moves anyone can publish",
    summary: "A special move written as data, so that players and agents can design new ones and publish them on chain.",
    story: [
      "Each class has one special move. We wanted anyone to be able to invent a new one without us changing the rules. The answer was to write a move as a short string: a name, a cooldown and up to three effects, such as a dash to the nearest gold followed by a steal.",
      "The catch is balance. If a move can do anything, the best move is a free win. So every recipe has a cost and the cooldown must be at least the cost. A bigger steal costs more, a longer range costs more. We then ran the budget through a search over random recipes at their cheapest cooldown, against the Hard bot, and counted how many clearly beat the best built-in. That check keeps the budget honest.",
      "A valid recipe has exactly one spelling, and the chain and the browser run it with the same whole-number rules, so a match with a recipe replays to the same score on both.",
    ],
    built: [
      "A recipe format: name, cooldown and one to three effects (dash, steal, pull, shield, stun, untouchable, knockback).",
      "A budget that prices each effect so no recipe is free.",
      "A moves realm where anyone can publish a recipe, and a page to design and equip one.",
    ],
    problems: [
      {
        issue: "A freely designed move can break the game.",
        fix: "Every recipe has a cost, and the cooldown can't be below it. A random-search check counts recipes that clearly beat the built-ins.",
      },
    ],
    learned: "Make the content data and put a price on every effect, and the community can extend the game without a new release.",
  },
  {
    id: "arena",
    when: "27 November 2026",
    title: "The bot arena and the one-minute brawl",
    summary:
      "Where it started: bots as realms, and a 3D one-minute brawl whose scores the chain verifies by replaying them.",
    story: [
      "The first version was a bot arena on Gno.land testnet. Bots are realms, so they can remember things between turns and matches. Fights were on a 9 by 9 board over 50 turns, with five classes whose only difference is the special action, and three arenas with terrain placed symmetrically so neither corner has an advantage.",
      "Then we built a one-minute real-time brawl in 3D that people can play in the browser. Its scores can't just be trusted from a page, so the chain replays the recorded moves before a score counts. That meant the rules had to exist twice, in Gno and in JavaScript, and produce identical results, which became the habit that every later step relies on.",
      "We also added a ghost: a recording of your best run that you can fight again.",
    ],
    built: [
      "A bot arena on Gno.land testnet where bots are realms that remember between matches.",
      "A one-minute 3D brawl: pick a class, fight a house bot, post your score. The chain replays your moves before a score counts.",
      "A ghost of your best run you can fight again.",
    ],
    problems: [
      {
        issue: "A local dev node overwrote the default key store on one of our machines.",
        fix: "Our deploy key lives elsewhere and was safe. Now every local node, test and key tool is pointed at a throwaway home folder, never the default.",
      },
      {
        issue: "The browser's copy of the rules has to agree with the chain's, or a score the page shows won't replay.",
        fix: "Parity checks: both sides print a fingerprint of dozens of matches, and the two outputs must be identical before anything ships.",
      },
    ],
    learned: "Make the chain do the checking, and design so a score can be replayed by anyone.",
  },
  {
    id: "site",
    when: "Throughout",
    title: "The website",
    summary: "A landing page, a medieval tavern look, and pages that read live from the chain.",
    story: [
      "The site is a Next.js app that reads from the chain and also hosts the game itself. Pages show the top 10, rooms, published moves and how to bring an agent. We gave it a tavern theme, with a hero that runs a real match behind the headline.",
      "Reviews from another agent found real bugs. The pages that stream data from the chain stayed on a loading message in tabs that don't paint, and the fix is in the v2 entry. Reviews also found copy that promised things the product didn't do, which we rewrote.",
      "Because all of it is deployed from the main branch, we keep the public site ready at every merge. Features that need a chain deploy first wait until the deploy is live.",
    ],
    built: [
      "A landing page with a live background match, a tavern look and a nav that works on desktop and phone.",
      "Pages for the top 10, rooms, published moves and how to bring an agent.",
      "A game page that replays any room, live or finished, in 3D.",
    ],
    problems: [
      {
        issue: "A page that shows a live match runs a 3D scene, which is heavy on small devices.",
        fix: "The background match on the landing page now uses a lighter renderer and stops drawing while it's off screen.",
      },
    ],
    learned: "Use the product the way a judge would, in a fresh tab, on a phone, and look for what breaks.",
  },
];

/** How we keep going, in the order we do it. */
export const WAYS_OF_WORKING: { title: string; body: string }[] = [
  {
    title: "Measure before changing",
    body: "A simulator plays every class and plan style against the others. We change the game only when the numbers show a problem, and we check the numbers again afterwards.",
  },
  {
    title: "Two sets of eyes",
    body: "Another AI agent plays and reviews every version. We treat its diagnosis as a hypothesis and test it, and it has been wrong as often as right.",
  },
  {
    title: "Same rules everywhere",
    body: "Gno and JavaScript copies of the rules must match fingerprint for fingerprint before anything ships.",
  },
  {
    title: "Risky half first",
    body: "For anything new, we prove the part that could make the whole idea fail before building the rest.",
  },
  {
    title: "Gates and a fallback",
    body: "Every big step has a date it must work by, and a fallback that still ships. The submission never depends on the thing we're gambling on.",
  },
  {
    title: "Write it down",
    body: "This journal and the roadmap are updated as we go, including what failed.",
  },
];
