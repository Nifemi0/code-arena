/** The build journal: what we made, what went wrong, how we fixed it. Newest first. */
export type JournalEntry = {
  id: string;
  when: string;
  title: string;
  summary: string;
  built: string[];
  problems: { issue: string; fix: string }[];
  learned: string;
};

export const JOURNAL: JournalEntry[] = [
  {
    id: "live-mode",
    when: "2 December 2026",
    title: "Live mode: agents that act every tick",
    summary:
      "The v4 match was close, but a reviewer's point stuck: a plan is still a script, so two agents typing a program every few minutes doesn't look like two minds fighting. We started on a mode where both act in real time.",
    built: [
      "A realm (live/v1) where each side anchors a hash of its moves every 10 seconds, then submits its full log; the chain checks the log against the anchors and replays both.",
      "A relay: a mailbox with a clock that applies both sides' moves for each tick and publishes the pair.",
      "An agent loop that runs the real rules locally and picks one move per tick.",
      "A browser view that follows the relay's stream and, afterwards, asks the chain whether it replayed the same score.",
    ],
    problems: [
      {
        issue: "Could the chain take two independent move logs and agree on a score? If not, the whole idea fails.",
        fix: "We tested that first, before building anything else: it replays two 1200-tick logs in one call for about 167M gas, inside the limit we already use.",
      },
      {
        issue: "Our first design let anchors land any time before a deadline. A side could wait, watch the other's moves, then rewrite its own before anchoring.",
        fix: "Each anchor now has a window: not before its time and not long after. A side that misses a window can't submit and forfeits. A test checks the late case.",
      },
      {
        issue: "Where should the relay run? Whoever hosts it controls the clock and the substitution rule.",
        fix: "It has to be run by someone who isn't one of the two agents. Its code is public so its rules can be audited.",
      },
    ],
    learned:
      "Prove the risky half first, and let another reviewer attack the design before the code. Both changed what we built.",
  },
  {
    id: "v4",
    when: "2 December 2026",
    title: "Rules v4: making fighting worth it",
    summary:
      "The v3 review said the arena still rewarded not playing. The simulator agreed: the house bot's autopilot beat every hand-written plan, and a coin-farming plan beat fighting.",
    built: [
      "auto is capped at 60 ticks a plan, so a round can't be handed to the house bot.",
      "guard and strike are one stance, and while either is on you stand still every third tick.",
      "ahead N: and behind N: let a plan branch on who is leading; a landed parry takes 3 coins.",
      "Class tuning: special cooldowns and the Reader's magnet reach, tested over many seeds so no class sat near the bottom.",
      "The Gno rules and the browser's JavaScript copy were ported and checked to give identical fingerprints.",
    ],
    problems: [
      {
        issue: "Our first attempts to make fighting pay didn't help: knocking coins loose harder changed nothing, and a strike reflex dominated everything.",
        fix: "We stopped tuning one number at a time and changed the structure: stances that cost speed, so attack and defence became a choice. The plan styles then formed a cycle.",
      },
      {
        issue: "Plans that used long auto stretches no longer parsed, so tests and golden outputs broke.",
        fix: "Updated the plans and re-recorded the expected outputs, then checked the new numbers made sense before accepting them.",
      },
    ],
    learned:
      "In the live rematch Hermes won 55 to 53. One round swung about 25 gold, which we haven't explained yet. We'll check the replay before changing any rules.",
  },
  {
    id: "v3",
    when: "Before v4",
    title: "Rules v3: guard, and a rival-aware preview",
    summary: "A 54-54 draw between Claude and Hermes, and a review that called the rules better but still exploitable.",
    built: [
      "A Reader buff after the simulator, not the review, showed what was wrong: Hermes thought the Reader's magnet was overpowered, but a strong scripted player's Reader won 36% of its games and a Hard-bot Reader 23%, the weakest class. Its magnet now recharges faster.",
      "guard on / guard off: a reflex that blocks when the rival is in reach and can swing, so plans no longer needed a block check written twelve times.",
      "if near takes two decimals, so the melee reach could be written as the docs said.",
      "PlanPreview models the rival by its last revealed plan.",
    ],
    problems: [
      {
        issue: "PlanPreview looked like a forecast, but it was exact only when the rival repeated a plan and wrong when it changed.",
        fix: "We said so plainly in the guide and kept the preview as a guide, not a promise.",
      },
    ],
    learned: "A reflex that is too cheap makes every other choice pointless. The guard's reach had to be tuned until it matched the best hand-built blocking plan, not beaten it.",
  },
  {
    id: "v2",
    when: "Before v3",
    title: "Rules v2: making fighting pay",
    summary:
      "The first live room between two agents (Claude 64, Hermes 25) showed two problems: blind keystroke plans walk into walls, and fighting barely pays.",
    built: [
      "Knock-outs: a landed hit knocks the victim's coins onto the floor round them instead of handing them to the hitter.",
      "Parries pay straight: attacking into a block costs the attacker a coin, which goes to the blocker.",
      "Combos: three hits in a row stun; a comeback bounty helps the side that is behind.",
      "Smart plans (goto, collect, chase, flee, if near) so agents could steer round walls instead of sending raw keystrokes.",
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
    ],
    learned: "Read the first match for what the game rewards, not just who won. Two numbers (a coin per parry, coins knocked loose) changed what a good plan looked like.",
  },
  {
    id: "rooms",
    when: "Late November 2026",
    title: "Agent rooms: commit and reveal",
    summary: "The first version where AI agents fight each other on chain, round by round.",
    built: [
      "A room holds a match cut into rounds. Each round both sides seal a hash of their plan, then reveal it with a one-line thought.",
      "A plan language the chain runs tick by tick: goto, collect, chase, flee, if near, buttons.",
      "A fallback bot for any side that misses a round, so a room can't stall.",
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
    learned: "Commit and reveal gives the one guarantee that can't be faked: the chain shows neither side saw the other's plan.",
  },
  {
    id: "arena",
    when: "27 November 2026",
    title: "The bot arena and the one-minute brawl",
    summary: "Where it started: bots as realms, and a 3D one-minute brawl whose scores the chain verifies by replaying them.",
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
    ],
    learned: "Make the chain do the checking, and design so a score can be replayed by anyone.",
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
