export const CONFIDENCE_PILLARS = [
  { name: "Belief", question: "Do you expect the ball to go in?" },
  { name: "Resilience", question: "How fast does confidence come back after misses?" },
  { name: "Composure", question: "Does your shot hold up when it matters?" },
  { name: "Shot freedom", question: "Do you take the shots you should take?" },
  { name: "Trust in the work", question: "Do you believe your preparation has you ready?" },
] as const;

export const SHOOTER_DIMENSIONS = [
  {
    key: "fuel",
    name: "Fuel",
    question: "Where your confidence comes from",
    first: ["I", "Inner", "Your confidence is generated inside. Crowds, hype and praise barely move the needle; you trust a private certainty."],
    second: ["E", "Electric", "Your confidence feeds on the moment: the crowd, the bench, the trash talk, the stakes. Big stages turn you up."],
  },
  {
    key: "vision",
    name: "Vision",
    question: "How you see your shot",
    first: ["F", "Feel", "You shoot from rhythm and instinct. When it’s right, your mind goes quiet and the shot just happens."],
    second: ["M", "Mechanics", "You trust what you understand. Knowing your form, cues and process is what lets you let it fly."],
  },
  {
    key: "trigger",
    name: "Trigger",
    question: "How you decide to shoot",
    first: ["G", "Green-light", "You hunt shots. The next one is going in, even after five misses, and you don’t wait for permission."],
    second: ["R", "Read", "You take what the defense gives. Confidence comes from good shots, good reads and making the right play."],
  },
  {
    key: "prep",
    name: "Prep",
    question: "How you build belief",
    first: ["S", "Structured", "Routine is your foundation: the same warmup, tracked makes, a free-throw ritual that never changes."],
    second: ["P", "Playground", "You build belief in chaos: pickup, competition, weird shots and game-like reps over perfect drills."],
  },
  {
    key: "id",
    name: "Identity",
    question: "How misses land on you",
    first: ["C", "Cold-blooded", "Short memory. Misses slide off, pressure feels normal, and your belief barely moves game to game."],
    second: ["H", "Hungry", "Misses sting and linger. You’re your own hardest critic, and that fire drives relentless improvement."],
  },
] as const;

export const SHOOTER_TYPES = {
  IFGS: { name: "The Assassin", role: "Shotmakers", tagline: "Quiet, precise and lethal when it matters." },
  IFGP: { name: "The Artist", role: "Shotmakers", tagline: "You see shots other people don’t practice." },
  EFGS: { name: "The Closer", role: "Shotmakers", tagline: "The bigger the moment, the better you get." },
  EFGP: { name: "The Flamethrower", role: "Shotmakers", tagline: "One make away from catching fire." },
  IFRS: { name: "The Anchor", role: "Conductors", tagline: "Steady, reliable, and the shot everyone trusts." },
  IFRP: { name: "The Ghost", role: "Conductors", tagline: "By the time they look up, you’re already open." },
  EFRS: { name: "The Captain", role: "Conductors", tagline: "When the team is good, you’re good." },
  EFRP: { name: "The Spark", role: "Conductors", tagline: "Momentum is one shot away." },
  IMGS: { name: "The Sniper", role: "Marksmen", tagline: "You’ve already made this shot ten thousand times." },
  IMRS: { name: "The Surgeon", role: "Marksmen", tagline: "Right shot, right time, right form." },
  EMGS: { name: "The Hitman", role: "Marksmen", tagline: "Lights on. Form locked." },
  EMRS: { name: "The General", role: "Marksmen", tagline: "Run it right and the shot takes care of itself." },
  IMGP: { name: "The Scientist", role: "Engineers", tagline: "Every miss is data." },
  IMRP: { name: "The Strategist", role: "Engineers", tagline: "You find the shot they forgot to take away." },
  EMGP: { name: "The Maverick", role: "Engineers", tagline: "Built it. Can shoot it from anywhere." },
  EMRP: { name: "The Chameleon", role: "Engineers", tagline: "Whatever this game needs, you’ve got it." },
} as const;
