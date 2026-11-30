/**
 * Shooter Types assessment content and scoring, ported from the supplied
 * Shooter Types Test. Keep question and profile copy unchanged.
 */
import { z } from "zod";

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

export const SHOOTER_ROLES = {
  Shotmakers: { label: "FG", description: "Instinct with a green light. You don’t wait for shots. You make them happen.", codes: "IFGS · IFGP · EFGS · EFGP", color: "#f26a1b" },
  Conductors: { label: "FR", description: "Feel for the game, not just the shot. Your confidence lives in rhythm, timing and reads.", codes: "IFRS · IFRP · EFRS · EFRP", color: "#16899c" },
  Marksmen: { label: "MS", description: "Built, not born. Your confidence is earned rep by rep and stored in your routine.", codes: "IMGS · IMRS · EMGS · EMRS", color: "#5b4bd6" },
  Engineers: { label: "MP", description: "Problem-solvers who know their shot well enough to rebuild it on the fly.", codes: "IMGP · IMRP · EMGP · EMRP", color: "#d1376b" },
} as const;

export const SHOOTER_STRATEGIES = {
  IC: { name: "Silent Assassins", description: "Inner + Cold-blooded. Quiet certainty that doesn’t depend on anyone. You recover from misses fast and rarely need reassurance. Watch for: brushing off feedback you actually need." },
  EC: { name: "Showtime", description: "Electric + Cold-blooded. You love the stage and the stage doesn’t scare you. Pressure is fun. Watch for: confidence turning into carelessness when the moment feels small." },
  IH: { name: "Relentless", description: "Inner + Hungry. A private, demanding drive. You feel every miss and answer it in the gym. Watch for: carrying yesterday’s misses into today’s shots." },
  EH: { name: "Moment Chasers", description: "Electric + Hungry. You want the big moment and you feel it deeply. Your highs are electric and your lows are loud. Watch for: letting one bad stretch define the whole night." },
} as const;

export const SHOOTER_TYPES = {
  IFGS: {
    name: "The Assassin", role: "Shotmakers", tagline: "Quiet, precise and lethal when it matters.",
    introduction: ["You don’t announce yourself. You don’t need the crowd, the hype video or a teammate yelling “you’re good.” Your confidence was built somewhere nobody was watching, and it still lives there. It’s a private certainty that the next shot is going in. Defenders usually figure out who you are around the third straight make.", "Your shooting is instinctive, but it isn’t random. Under the feel sits a routine you rarely break: the same warmup, the same free-throw rhythm, the same small habits. That structure is what lets you stop thinking when the game starts. You hunt your shots and you’re at peace with it. You don’t ask anyone for the green light."],
    strengths: [["Unbothered under pressure", "Crowd noise, stakes and score barely reach you. The last possession feels like any other rep."], ["Shoots through misses", "Two misses don’t change your plan. You keep firing because your belief was never based on the last shot."], ["Ritual-powered rhythm", "Your routine is a switch. Once it’s done, your body knows what to do and your mind gets out of the way."], ["Cold focus", "When you lock in, you see one thing: the rim. Everything else fades."]],
    weaknesses: [["Hard to read", "Coaches and teammates can mistake your calm for not caring, and you rarely correct them."], ["Tunnel vision", "When you’re hunting, you can miss the teammate who’s more open."], ["Rigid when the routine breaks", "A rushed warmup or a strange gym can rattle you more than you’ll admit."], ["Fights alone", "When something’s wrong, you’d rather grind it out quietly than ask for help."]],
    pressure: "The final possession gets quieter for you, not louder. Your heart rate barely moves, your eyes settle on the rim early, and you want the ball because you’ve already rehearsed this moment a hundred times alone. Your one risk is the moment you didn’t prepare for: a broken play, a rushed catch. That’s why your routine has to include some chaos.",
    cold: "When shots stop falling you don’t panic. You get more private. Your danger is isolation: you keep firing on belief alone and won’t let anyone in on what’s wrong. Your fix is your routine. Go back to the exact pre-shot rhythm, simplify to catch-and-shoot looks, and let one clean make reset everything.",
    practice: ["End every workout with ten “last shot” reps alone, with a consequence you set for every miss.", "Treat your pre-shot routine like a play you run: same breath, same dribble, every rep.", "Once a week, add chaos (fatigue, a hand in your face, someone talking) so a broken routine never breaks you."],
    coach: "Don’t mistake quiet for passive. Give them a clear role and real trust. They respond to responsibility, not speeches. Public hype does little. A private “keep shooting” does a lot.",
    nextLevel: "Your next level is connection. The best assassins draw two defenders and still find the open teammate. Making the pass doesn’t cost you the green light. It makes defenses fear you more.",
    motto: "Nobody has to know until it’s already in.",
  },
  IFGP: {
    name: "The Artist", role: "Shotmakers", tagline: "You see shots other people don’t practice.",
    introduction: ["You have a feel for the ball that’s hard to teach and harder to explain. The step-back, the one-legged fade, the floater that shouldn’t go in: these are your shots. You trust your hands and your eyes more than any diagram, and when you’re in rhythm, the game feels like something you’re making up as you go.", "Your confidence is quiet but stubborn. You don’t need anyone to approve of your shot selection, because you already know what you can make. Drills bore you. Games, creativity and the freedom to try things are where your belief grows. When you’re on, you’re one of the most dangerous shooters in the gym. Nobody can scout something you haven’t invented yet."],
    strengths: [["Shot creation", "You can get a shot off from anywhere, at any angle, against anyone."], ["Unscoutable", "Defenders can’t sit on one move because you don’t have just one."], ["Deep self-trust", "Your belief doesn’t depend on anyone’s opinion, including your coach’s."], ["Flow access", "When the game slows down for you, few players can stop you."]],
    weaknesses: [["Streaky", "Your highs are art and your lows can look like chaos. Consistency is the hardest part for you."], ["Shot selection questions", "What feels creative to you can look like forcing it to everyone else."], ["Allergic to structure", "You skip the boring reps that would make your spectacular reps repeatable."], ["Hard to coach", "When someone tries to fix your form, you feel like they’re trying to change who you are."]],
    pressure: "In big moments you want space and freedom. A set play with five reads feels like a cage, but an isolation with a clear floor feels like home. You’re at your best when the moment feels like a backyard game with higher stakes. Your risk is reaching for something spectacular when something simple was there.",
    cold: "In a slump, your instinct is to create your way out by hitting a ridiculous shot to prove you’re back. That usually digs the hole deeper. The fix is to get boring for a few possessions: a layup, a free throw, a wide-open catch. Watch the ball go in, then go back to being an artist.",
    practice: ["Keep your creative shots, but track them. Log makes from your favorite three moves so you know which ones are real weapons.", "Do one structured block per workout (100 form makes), then reward yourself with free creative time.", "Play constraint games: one dribble max, or only your weak hand, to stretch your creativity on purpose."],
    coach: "Don’t over-coach their form. Give freedom inside a framework: here’s the shot quality bar, now be creative within it. Show them the data on their best shots and they’ll start choosing them on their own.",
    nextLevel: "Your next level is making your art repeatable. The difference between a streaky shotmaker and a great one is two or three signature shots practiced until they’re automatic.",
    motto: "If I can see it, I can make it.",
  },
  EFGS: {
    name: "The Closer", role: "Shotmakers", tagline: "The bigger the moment, the better you get.",
    introduction: ["Some players shrink when the lights come on. You grow. Close game, loud gym, final minute: that’s when you feel most like yourself. The pressure that makes others tight gives you energy, and you want the ball in your hands when everybody in the building knows it’s coming to you.", "But your swagger isn’t empty. Behind it is a routine you trust: the same warmup, the same free-throw ritual, the same preparation, so when the moment arrives your body is ready even while your heart is racing. You run on feel and adrenaline, anchored by habit. That combination is rare."],
    strengths: [["Clutch gene", "High stakes sharpen you. Your focus and effort rise when it matters most."], ["Contagious belief", "Your teammates feel calmer because you clearly want the moment."], ["Prepared confidence", "Your routine means the big moment is familiar, not frightening."], ["Fearless shot-taking", "Missing a big shot doesn’t scare you as much as not taking it."]],
    weaknesses: [["Needs stakes", "In low-energy games or practices you can coast, and your shot gets sloppy."], ["Over-hunting late", "You may chase the hero shot when the right play was a pass."], ["Emotional dependence", "If the crowd is dead or the game is a blowout, you can lose your edge."], ["Ego exposure", "A missed big shot hits your identity hard, even if you hide it well."]],
    pressure: "This is your habitat. You slow your breathing, run your routine, and actually enjoy the noise. Your gift is wanting it, and your discipline is keeping your normal shot instead of a bigger, more dramatic version of it. The best closers take the same shot at 0:03 that they took at 8:00 in the first quarter.",
    cold: "Slumps usually start for you in low-stakes stretches. You’re waiting for the moment to wake you up. Don’t wait. Create stakes yourself: give each shot a meaning, compete against your own numbers, and treat the first quarter like the fourth.",
    practice: ["Finish every workout with game-winner simulations: a clock, a score and something real on the line.", "Shoot in front of people on purpose (teammates, a camera) to stay comfortable with an audience.", "Run your full game routine before practice shooting too, so it stays automatic."],
    coach: "Give them the big moment and hold them accountable for it. They rise with responsibility. Push them hardest in practice, where their energy dips, not in games.",
    nextLevel: "Your next level is bringing closer energy to the first quarter. If every possession feels like the last one, you stop being a clutch player and become a great one.",
    motto: "Give me the ball.",
  },
  EFGP: {
    name: "The Flamethrower", role: "Shotmakers", tagline: "One make away from catching fire.",
    introduction: ["When you get hot, the whole gym knows it. Two in a row and you can feel it happening: the rim gets bigger, the crowd gets louder, your range gets longer. You live for momentum. Heat checks aren’t a risk to you. They’re the reward for being hot.", "You learned to shoot in games, not drills: pickup runs, h-o-r-s-e, shooting contests with friends. Your confidence comes from energy, competition and freedom. On your best nights you can single-handedly swing a game in three minutes, and you’re the most fun player in the building to watch."],
    strengths: [["Momentum creator", "You can flip a game’s energy with a single run of makes."], ["Fearless volume", "You never stop shooting, and your teammates never stop believing you’ll hit."], ["Game-born skill", "Your shot works in chaos because chaos is where you built it."], ["Fun under pressure", "You enjoy the big moment instead of fearing it."]],
    weaknesses: [["Heat-check trap", "Research on NBA players found that after a make, shooters tend to take their next shot from farther away and hit it less often. That’s your exact blind spot."], ["Streaky", "Your cold nights can be as dramatic as your hot ones."], ["Shot selection", "Feeling hot isn’t the same as being open, and in the moment you can’t always tell."], ["Routine resistance", "You skip structure, so your shot can wander when you’re not playing a lot."]],
    pressure: "You want the last shot and you want the crowd to see it. Your energy is a weapon, but your challenge is taking a good shot, not the most dramatic one. When you slow down for one breath before you rise, you’re lethal.",
    cold: "When you’re cold, you try to shoot your way back into heat with longer, harder shots. Do the opposite. Shrink the distance: a layup, a free throw, a corner three. Heat comes from makes, not attempts.",
    practice: ["Earn your heat check: you only get a deep three after two straight makes from normal range.", "Play competitive shooting games with a partner and keep score every time.", "Track shot quality, not just makes. Mark each shot open, contested or forced."],
    coach: "Love their energy and channel it. Give a simple shot-quality rule instead of a red light. They respond to freedom with boundaries, not control.",
    nextLevel: "Your next level is knowing the difference between hot and hopeful. Keep the fire, add one more read, and you go from a streaky scorer to a feared one.",
    motto: "One more and they can’t stop me.",
  },
  IFRS: {
    name: "The Anchor", role: "Conductors", tagline: "Steady, reliable, and the shot everyone trusts.",
    introduction: ["You’re the shooter coaches build lineups around. You don’t need the ball much and you don’t need the spotlight. You need to be open, in rhythm and in your spot, and then the ball goes in. Your confidence is quiet, steady and built on knowing your role and doing it well every night.", "You shoot by feel, but you choose by reading the game. You understand spacing, where help is coming from, and when the defense has left you alone. Your routine gives you a floor that rarely drops. Your teammates may not say it, but when the ball swings to you in the corner, they already expect it to go in."],
    strengths: [["Consistency", "Your floor is higher than almost anyone’s. Bad nights are rare and mild."], ["Elite shot selection", "You take good shots, which makes your percentages look great."], ["Spacing IQ", "You always seem to be in the right spot at the right time."], ["Low maintenance", "You don’t need plays, touches or praise to stay confident."]],
    weaknesses: [["Passes up good shots", "You sometimes swing an open look because it felt rushed or not quite right."], ["Role-dependent", "If your role gets unclear, your confidence gets unclear with it."], ["Under-aggressive", "You rarely hunt, so defenses can relax on you."], ["Quiet doubts", "You keep your concerns to yourself, which can make small slumps last longer."]],
    pressure: "Under pressure you trust the system. You aren’t scared of the big shot, but you won’t chase it. If the ball finds you, you catch, you rise, and it’s the same shot you’ve made all year. Your risk is passing up the open look because someone else “should” take it.",
    cold: "When you miss, you shoot less, and that’s the trap. Fewer attempts means fewer chances to find rhythm, and defenses notice. The fix is a simple rule: open is open. Take every open catch, no matter what the last one did.",
    practice: ["High-volume catch-and-shoot from five spots, tracking makes out of 25 at each.", "Closeout reads: a partner runs at you and you shoot, pump-and-drive, or swing.", "Play “must-shoot” scrimmages where every open catch has to be taken."],
    coach: "Tell them out loud and in plain words: when you’re open, shoot. They need explicit permission more than motivation. Consistency in their role builds their belief.",
    nextLevel: "Your next level is occasional aggression. Hunt one or two shots a game. When the defense has to respect your attack, your catch-and-shoot gets even better.",
    motto: "Open is open.",
  },
  IFRP: {
    name: "The Ghost", role: "Conductors", tagline: "By the time they look up, you’re already open.",
    introduction: ["You don’t need the ball to be dangerous, because you play the game between the dribbles. You read where defenders are looking, drift to the space they forget, and appear at the exact moment the passer needs you. Most of your best shots happen before anyone realizes you were there.", "Your confidence is quiet and instinctive. It comes from reading the game more than repeating a drill. You’re comfortable improvising, adjusting your spot, timing your cut, and shooting off movement. You’d rather outthink a defender than overpower one."],
    strengths: [["Off-ball genius", "Relocation, cuts and timing make you open more than your skill set suggests."], ["Shooting on the move", "Your shot works off movement because you built it in real games."], ["Defensive blind spots", "You live where scouting reports fall short."], ["Calm reader", "You make good decisions without forcing anything."]],
    weaknesses: [["Disappears", "If the offense stalls, you can go invisible for long stretches."], ["Low volume", "You may not take enough shots to break out of a cold night."], ["Depends on passers", "If nobody finds you, your confidence has nothing to work with."], ["Inconsistent prep", "Without structure, your shot can drift between seasons."]],
    pressure: "In big moments you won’t demand the ball, but you’ll find the gap. Your gift is being open when the play breaks down. Your risk is staying too hidden. Clutch shots require the passer to see you, so let them.",
    cold: "When it’s not falling, you fade away from the action. Do the opposite: move more. Sprint to spots, set screens and cut hard. Shooters who move get easier looks, and easy looks bring rhythm back.",
    practice: ["Relocation reps: pass, sprint to a new spot, catch and shoot. Ten rounds from each side.", "Partner read drills where the passer drives and you find the open window.", "Build a conditioning base. Your game is movement, and tired legs kill it."],
    coach: "Run actions for them. They’re great at reading what’s there, so give them screens and movement. Point out when they disappear, gently and privately.",
    nextLevel: "Your next level is demanding the ball. Call for it, clap for it. When you add voice to your movement, you become impossible to forget.",
    motto: "They’ll look up and I’ll already be open.",
  },
  EFRS: {
    name: "The Captain", role: "Conductors", tagline: "When the team is good, you’re good.",
    introduction: ["Your confidence is wired to your team. When the huddle is loud, the ball is moving and everyone’s locked in, your shot feels effortless. You’re the one organizing the floor, talking on defense and lifting the guy who just missed. For you, a great shooting night and a great team night are almost the same thing.", "You shoot in rhythm, inside the flow of the offense, and you lean on structure: the warmup, the set plays, the pregame routine you lead. You read the game well and take what it gives. People trust you, and your shot carries that trust."],
    strengths: [["Leadership energy", "You make everyone around you more confident, including yourself."], ["Team-flow shooting", "You shoot best in rhythm with ball movement."], ["Reliable habits", "Your routine keeps your shot steady even when the vibe is off."], ["Smart shot-taker", "Your shots fit the team’s plan, so coaches trust you."]],
    weaknesses: [["Team-mood dependent", "When the team is flat, your shot can get flat too."], ["Self-sacrificing", "You pass up shots you should take so others can get going."], ["Carries too much", "You absorb everyone’s stress and it can tighten your stroke."], ["Approval sensitive", "A coach’s frustration with the team can land on you personally."]],
    pressure: "Under pressure you settle everyone else first. That calming role steadies you too. Your risk is being so focused on the group that you forget you’re one of the best shooters on the floor. Sometimes the best leadership is asking for the ball.",
    cold: "In a slump you talk more and shoot less. Flip it. Let your teammates lead you for once: ask for screens, ask for the ball in rhythm, and let the team’s energy pull your shot back.",
    practice: ["Team shooting games where you compete in groups, track totals and lead the energy.", "Game-speed set plays: shoot out of the actions you actually run.", "A personal routine you do alone before the team warmup, so your shot doesn’t depend only on the group."],
    coach: "Give them a voice and responsibility, and they’ll carry it. Remind them that taking their shots is part of leading. Avoid criticizing them for the team’s mistakes.",
    nextLevel: "Your next level is owning your shot as part of your leadership. The best captains don’t just lift others. They make the shot that lifts everyone.",
    motto: "When we’re good, I’m good.",
  },
  EFRP: {
    name: "The Spark", role: "Conductors", tagline: "Momentum is one shot away.",
    introduction: ["You change the energy of a game. Off the bench or in transition, you bring pace, noise and joy, and your shot rides that wave. A transition three, a steal-and-score, a loud and-one: you feel the gym move and you move with it.", "You shoot by feel and read the game on the fly. You love variety, chaos and competition, and you’d take a scrappy scrimmage over a quiet shooting drill every time. Your confidence runs on energy, and on good nights it’s contagious."],
    strengths: [["Energy shift", "You can wake up a flat team in two possessions."], ["Transition shooting", "You’re dangerous in the open floor before defenses get set."], ["Adaptable", "You read situations quickly and fit what the game needs."], ["Fun to play with", "Teammates feed off your joy."]],
    weaknesses: [["Vibe dependent", "Slow, half-court games can drain your confidence."], ["Inconsistent focus", "You can drift between bursts of brilliance."], ["Low structure", "Without a routine, your shot can vary night to night."], ["Emotional swings", "A dead gym or a bad call can knock you out of rhythm."]],
    pressure: "Big moments energize you, and you love the noise. Your gift is playing free. Your risk is playing too fast: rushing the catch, flying through the shot. One breath before you rise is your superpower.",
    cold: "When you’re cold, your energy drops and your shot follows. Create energy that doesn’t depend on shooting: a deflection, a hustle play, a loud defensive possession. Then the easy shots come, and the fire comes back.",
    practice: ["Transition shooting: sprint the floor and shoot on the run, five spots, both directions.", "Workouts with music, a partner and competition. Make practice feel like a game.", "A short, fixed pre-shot breath you use every time to slow your fastest moments."],
    coach: "Let them play free and feed their energy. Praise effort plays loudly. Give them simple, clear roles in the half-court so they don’t drift.",
    nextLevel: "Your next level is bringing your own energy on bad nights. The best sparks don’t wait for the moment to light them up. They light the moment.",
    motto: "Momentum is a shot away.",
  },
  IMGS: {
    name: "The Sniper", role: "Marksmen", tagline: "You’ve already made this shot ten thousand times.",
    introduction: ["Your confidence was built one rep at a time. You know your shot the way a craftsman knows a tool: your foot alignment, your set point, your release, your follow-through. When you rise, you aren’t hoping. You’re running a program you’ve tested more than anyone in the gym.", "You’re quiet about it. You don’t need a crowd or the hype. Your routine is almost sacred: the same warmup, the same makes, the same free-throw ritual. You shoot a lot and you shoot with intent, because you know the work is in the bank."],
    strengths: [["Bulletproof mechanics", "Your shot is repeatable under fatigue and pressure."], ["Self-diagnosis", "After a miss you usually know exactly why, and you correct it."], ["Work-based belief", "Your confidence rests on the reps, not on yesterday’s result."], ["Range", "Mechanics plus volume means you can extend farther than most."]],
    weaknesses: [["Overthinking", "In games, too many cues can tighten your stroke."], ["Rigid", "A broken routine or a rushed shot can throw you off."], ["Practice-to-game gap", "If your practice is too clean, game chaos can feel foreign."], ["Frustrated by off days", "A bad shooting night can feel like a personal insult."]],
    pressure: "Under pressure you lean on the work. You think one cue, maybe two, and then you let it go. Your risk is thinking too much in a moment that needs trust. The best snipers do the thinking in practice so they can just shoot in the game.",
    cold: "In a slump, remember what the data says: you’re a shooter. Trust your averages, not your last ten minutes. Pick one cue, not five, then get up shots at game speed and let your mechanics catch up.",
    practice: ["Track every workout: makes per spot, per distance, per week. Your confidence lives in the numbers.", "Pressure reps: you must make five in a row before you move spots.", "Contested and off-movement reps so your clean mechanics survive chaos."],
    coach: "Respect their process and give them data. Avoid changing their mechanics mid-season. Give feedback with specifics, not vibes.",
    nextLevel: "Your next level is letting go. In games, trust your body to remember. Shoot without thinking and let all those reps work for you.",
    motto: "I’ve already made this shot ten thousand times.",
  },
  IMRS: {
    name: "The Surgeon", role: "Marksmen", tagline: "Right shot, right time, right form.",
    introduction: ["You’re the most efficient shooter in the room, and you know it. You don’t waste shots. You understand your mechanics, you know your hot spots, and you only take the looks that fit. Your percentages are a reflection of your discipline, not just your talent.", "Your confidence is quiet, structured and earned. You plan your workouts, track your numbers, and study where the defense is weak. To you, a great shooting night isn’t 30 points. It’s taking the right shots and making them at a high rate."],
    strengths: [["Efficiency", "You rarely take a bad shot, so your percentages are elite."], ["Precision", "Your form is clean and consistent."], ["Game intelligence", "You read defenses and pick their weak spots."], ["Stable belief", "Your confidence is tied to process, so it doesn’t swing much."]],
    weaknesses: [["Too selective", "You pass up good-enough shots waiting for perfect ones."], ["Perfectionism", "A small flaw in your form can bother you more than a miss."], ["Passive", "Defenses can relax because they know you won’t force it."], ["Low improvisation", "Broken plays and late-clock shots can feel uncomfortable."]],
    pressure: "In big moments you stay disciplined. You’ll take the shot that’s there, not the shot the crowd wants. Your risk is passing it off when the clock says someone has to shoot. Sometimes the right shot is just the one that’s available.",
    cold: "In a slump you tighten your selection even more, and you can disappear. Instead, keep your volume and accept a few lower-quality shots to find rhythm. Efficiency comes back faster when you keep shooting.",
    practice: ["Shot-quality logging: track your percentage by type (open, contested, off the dribble).", "Late-clock reps: one or two dribbles, a hand up, shoot with five seconds left.", "Planned weekly workouts with goals, then one “chaos day” with no plan."],
    coach: "Show them numbers. They respond to evidence. Encourage them to take more shots, and explain why their efficiency gives them that right.",
    nextLevel: "Your next level is accepting imperfection. Shooting a few tough shots keeps defenses honest and opens up the clean looks you love.",
    motto: "Right shot, right time, right form.",
  },
  EMGS: {
    name: "The Hitman", role: "Marksmen", tagline: "Lights on. Form locked.",
    introduction: ["You want the spotlight and you’ve prepared for it. Shooting contests, packed gyms, the camera rolling: you love the chance to show what your work built. Your swagger is real, but it’s backed by mechanics you know inside and out.", "Your routine is precise and your shot is technical, but you aren’t a quiet worker. You shoot best with something on the line and someone watching. You hunt shots, take the big ones, and expect them to go in, because you’ve practiced exactly this."],
    strengths: [["Prepared for the stage", "Big moments are what you train for."], ["Technical clarity", "Your form holds up when adrenaline spikes."], ["Shot hunter", "You never hesitate when you’re open, or even when you aren’t."], ["Competitive fuel", "Contests and rivals bring out your best."]],
    weaknesses: [["Performs for the crowd", "You can reach for spectacular shots because people are watching."], ["Mechanical spirals", "When your form feels off, your confidence can drop fast."], ["Stats-linked ego", "Your numbers can start to define how you feel about yourself."], ["Flat without stakes", "Quiet practices can feel pointless to you."]],
    pressure: "Pressure turns you up. You run your routine, lock your form and enjoy the moment. Your risk is the extra layer: the bigger step-back, the deeper range, the celebration before the ball lands. Keep the shot you practiced.",
    cold: "When you’re cold, go back to your routine, but keep your swagger. Mechanics without belief won’t help you. Reset your form with a few close shots, then expand your range back out.",
    practice: ["Compete: shooting contests against teammates, against the clock, on camera.", "Filmed form checks once a week, not every day.", "Pressure stakes in practice, such as a public scoreboard or something real for misses."],
    coach: "Use competition. Give them rivals, numbers and stakes. Keep form feedback technical, short and private.",
    nextLevel: "Your next level is shooting for the result, not the show. Once you stop performing, you become even more dangerous.",
    motto: "Lights on. Form locked.",
  },
  EMRS: {
    name: "The General", role: "Marksmen", tagline: "Run it right and the shot takes care of itself.",
    introduction: ["You see the game like a coach. You know the plays, the spacing and everyone’s spots. You talk constantly, organize the floor, and trust the system to create your shot. When it does, your mechanics are clean and your rhythm is ready.", "Your confidence comes from structure and understanding: the right action, the right read, the right form. You lead out loud, and you love when the team executes. A beautiful possession that ends in your open shot is the best feeling there is."],
    strengths: [["Floor general", "You organize and lead, and that leadership fuels your belief."], ["System shooter", "You thrive inside well-run offense."], ["Technical reliability", "Your form is solid and repeatable."], ["Trusted", "Coaches see you as an extension of themselves."]],
    weaknesses: [["Rigid", "When the play breaks, you can hesitate."], ["Over-coaching", "You can focus on fixing others and forget your own shot."], ["Needs structure", "Chaotic games can make you uneasy."], ["Controlling", "You can get frustrated when teammates don’t execute."]],
    pressure: "In pressure moments you call the play and trust it. Your risk is the broken play. If the action falls apart, you need the freedom to just go get a shot.",
    cold: "In a slump you focus on running the team and stop looking for your own shot. Ask your teammates to run your actions for a few possessions. Leadership includes asking for help.",
    practice: ["Game-speed set execution: shoot only out of your real plays.", "Broken-play scenarios: a coach yells “live,” and you have three seconds to create.", "Mechanics checklists in warmup, then no thinking in scrimmage."],
    coach: "Treat them as a partner. Give them responsibility and information. Give them freedom drills for chaos situations.",
    nextLevel: "Your next level is adaptability. Learning to shoot well when nothing goes to plan makes you a complete leader.",
    motto: "Run it right and the shot takes care of itself.",
  },
  IMGP: {
    name: "The Scientist", role: "Engineers", tagline: "Every miss is data.",
    introduction: ["You love understanding your shot. You film it, study it, tweak it and test it. You’re always experimenting with a new release point, a deeper range or a different dip. You treat your jumper like a project you’ll never finish.", "Your confidence is quiet and intellectual. You trust what you understand. Unlike a pure routine shooter, you love variety and invention, and you’re always testing new shots in new spots. You shoot a lot, because every attempt is information."],
    strengths: [["Deep self-knowledge", "You understand your shot better than almost anyone."], ["Innovation", "You develop shots and range others never try."], ["Fast learner", "You absorb coaching and make adjustments quickly."], ["Volume courage", "Misses don’t scare you. They’re feedback."]],
    weaknesses: [["Over-tinkering", "You change your shot too often, and consistency suffers."], ["Analysis paralysis", "In games, thinking can slow your release."], ["Never satisfied", "There’s always something to fix, even when you’re hot."], ["Inconsistent base", "Constant experiments can leave you without a stable foundation."]],
    pressure: "Under pressure you need to stop experimenting. The game isn’t the lab. Your risk is thinking about your shot while you take it. Trust the version you’ve tested most.",
    cold: "When you’re cold, your instinct is to rebuild your shot from scratch. That’s the danger. Freeze your mechanics in season, use one cue only, and save experiments for the offseason.",
    practice: ["Offseason experiment blocks: change one variable at a time and track results for two weeks.", "In season, freeze your form and get only game-speed reps.", "Film once a week, not every session. Don’t let data replace feel."],
    coach: "Feed their curiosity, but set limits. Protect their mechanics during the season. Talk in specifics, and give them problems to solve.",
    nextLevel: "Your next level is committing. Lock a version of your shot and give it a season. Mastery comes from depth, not constant new ideas.",
    motto: "Every miss is data.",
  },
  IMRP: {
    name: "The Strategist", role: "Engineers", tagline: "You find the shot they forgot to take away.",
    introduction: ["You think the game before you play it. You read defenses, study their habits and find the counter. Your shot is technically sound, but your real weapon is your mind: you know when to shoot, where the gap is and what the defense will give you next.", "Your confidence is quiet and adaptable. You don’t need a perfect routine. You need to understand the situation. You shoot when it makes sense, and you love solving problems in real time."],
    strengths: [["Defensive reading", "You see what the defense is giving before others do."], ["Adaptability", "You adjust your game to any opponent or role."], ["Clean mechanics", "Your form is sound and you can diagnose it."], ["Composed", "You rarely force and rarely panic."]],
    weaknesses: [["Hesitation", "Thinking can delay your release by a fatal half-second."], ["Under-shooting", "You can find the right read and still not take the shot."], ["Passive streaks", "If the game doesn’t make sense to you, you can withdraw."], ["Low routine", "Without structure, your shot can drift between games."]],
    pressure: "Under pressure you look for the gap. Your gift is calm problem-solving. Your risk is overanalyzing. When the window opens, it closes fast, so commit the moment you see it.",
    cold: "In a slump, you analyze more and shoot less. Decide in advance: if I’m open, I shoot. Let the analysis happen during timeouts, not mid-possession.",
    practice: ["Decision drills: a coach shows a defensive look, and you shoot, drive or pass within one second.", "Quick-release reps to shrink the time between reading and shooting.", "A short fixed warmup so you start each game with a stable base."],
    coach: "Talk strategy with them. They love to understand. Encourage decisiveness, and praise shots taken, not just made.",
    nextLevel: "Your next level is speed. Trust your read and release. A good shot taken fast beats a perfect shot taken late.",
    motto: "I’ll find the shot they forgot to take away.",
  },
  EMGP: {
    name: "The Maverick", role: "Engineers", tagline: "Built it. Can shoot it from anywhere.",
    introduction: ["You’re bold and you know your shot inside and out. You love deep range, hard shots and the crowd’s reaction. Unlike pure feel shooters, you know exactly how your shot works, and that knowledge lets you take it anywhere.", "You learned by experimenting in front of people: pickup, shooting challenges, the camera. You love variety and freedom. You hunt shots, take risks and expect them to work, because you’ve built a shot that can handle them."],
    strengths: [["Range and creativity", "You can take shots nobody else has the mechanics for."], ["Fearless", "Big moments and crowds fuel you."], ["Technical confidence", "You understand your shot well enough to adapt it."], ["Entertainer", "You make the game exciting."]],
    weaknesses: [["Shot selection", "Bold can turn reckless when you’re chasing the crowd."], ["Resists coaching", "You trust your own system over anyone else’s."], ["Inconsistent structure", "Variety without a base can make your shot streaky."], ["Attention dependent", "Without an audience, your edge can fade."]],
    pressure: "Big moments are your playground. Your gift is fearless creativity backed by mechanics. Your risk is choosing the most exciting shot over the best one.",
    cold: "When you’re cold, you’ll try a harder shot. Instead, simplify. Get your mechanics right on easy looks, and earn your range back.",
    practice: ["Deep-range work with tracked makes so your bold shots are backed by real numbers.", "Constraint workouts with only rhythm threes, to build a consistent base.", "Shoot on camera, but review the misses as much as the makes."],
    coach: "Give them freedom with data. Show them which bold shots work. Challenge them instead of controlling them.",
    nextLevel: "Your next level is discipline. Pick your boldness. When you choose your moments, you become unguardable.",
    motto: "If I built it, I can shoot it from anywhere.",
  },
  EMRP: {
    name: "The Chameleon", role: "Engineers", tagline: "Whatever this game needs, you’ve got it.",
    introduction: ["You adapt. Some nights you’re the shooter, some nights the facilitator, some nights the energy. You read the crowd, the defense and your team, then become what the game needs. Your shot is technically sound and flexible enough to work in any role.", "Your confidence comes from versatility. You understand the game and your shot, you love variety, and you feed off people and energy. You can play with anyone, in any system, against any defense."],
    strengths: [["Versatility", "You fit any role or lineup."], ["Reading the room", "You sense what the team and game need."], ["Adaptable mechanics", "Your shot works off the catch, off the dribble or on the move."], ["Social energy", "You connect with teammates and lift the environment."]],
    weaknesses: [["Identity drift", "Being everything can mean you don’t have a go-to shot."], ["Low routine", "Your shot can vary game to game."], ["Defers", "You may adapt to others’ needs instead of your own aggression."], ["Hard to measure", "Your value doesn’t always show up in shooting stats."]],
    pressure: "In big moments you adapt. You’ll take the shot or make the pass, whatever’s right. Your risk is not having a signature shot to fall back on when everything gets tight.",
    cold: "When you’re cold, you shift to another role. That’s useful, but don’t abandon your shot. Find one go-to look and get it up early.",
    practice: ["Build one signature shot and get 200 reps a week on it.", "Mixed workouts: catch-and-shoot, off the dribble and off movement in one session.", "A short personal routine that stays the same no matter the role."],
    coach: "Value their versatility out loud. Help them find a signature role or shot. Give them variety in practice so they stay engaged.",
    nextLevel: "Your next level is a signature. Keep your versatility, but have one shot everyone knows you’ll hit.",
    motto: "Whatever this game needs, I’ve got it.",
  },
} as const;

export type ShooterTypeCode = keyof typeof SHOOTER_TYPES;
export type ShooterRole = keyof typeof SHOOTER_ROLES;
export type ShooterTypeProfile = (typeof SHOOTER_TYPES)[ShooterTypeCode];

export type ShooterTypeQuestion = {
  text: string;
  dimension: number;
  sign: 1 | -1;
};

export const SHOOTER_TYPE_QUESTIONS: ShooterTypeQuestion[] = [
  ["When I’m shooting well, I’m not thinking about anything at all.", 1, 1],
  ["A loud, hostile crowd makes me want to shoot more, not less.", 0, -1],
  ["If I miss five in a row, I’m still taking the sixth.", 2, 1],
  ["I have a warmup routine I do the same way almost every time.", 3, 1],
  ["I forget about a missed shot almost immediately.", 4, 1],
  ["I play noticeably better when people I care about are watching.", 0, -1],
  ["I can describe exactly what my elbow, wrist and feet do on my shot.", 1, -1],
  ["I’d rather pass to an open teammate than take a contested shot, even when I’m feeling it.", 2, -1],
  ["I get bored doing the same shooting drill for too long.", 3, -1],
  ["I replay my bad misses in my head after the game.", 4, -1],
  ["My best shooting days feel quiet inside my head, like the gym is empty.", 0, 1],
  ["After a miss, I can usually tell you what went wrong mechanically.", 1, -1],
  ["I believe I’m the best shooting option on almost any possession.", 2, 1],
  ["I track my makes and attempts in practice.", 3, 1],
  ["My confidence stays about the same whether I shot well last game or not.", 4, 1],
  ["I don’t need anyone to tell me I’m a shooter. I already know.", 0, 1],
  ["If my shot feels right in warmups, I trust it, no matter what my form looks like on film.", 1, 1],
  ["A good shot to me means an open, in-rhythm look, not a heat check.", 2, -1],
  ["I learn more from pickup games than from shooting drills.", 3, -1],
  ["I often feel like I have to prove I belong on the court.", 4, -1],
  ["Trash talk from a defender gets me locked in.", 0, -1],
  ["Watching film of my shot gives me confidence.", 1, -1],
  ["I keep shooting to find my rhythm, even if a couple go off the rim first.", 2, 1],
  ["I have a free-throw routine I never change.", 3, 1],
  ["Pressure moments feel like normal possessions to me.", 4, 1],
  ["After a big make, I stay calm on the outside and get back on defense.", 0, 1],
  ["Rhythm matters more to me than perfect form.", 1, 1],
  ["My shooting percentage matters more to me than how many shots I make.", 2, -1],
  ["I like inventing new shots or moves just to see if I can make them.", 3, -1],
  ["I’m harder on my own shooting than any coach has ever been.", 4, -1],
  ["I feel a jolt of energy when the bench stands up after I hit one.", 0, -1],
  ["I like having one or two technical cues to think about before I shoot.", 1, -1],
  ["Contested shots don’t scare me. I practice them.", 2, 1],
  ["If I skip my normal routine before a game, I feel off.", 3, 1],
  ["A coach’s criticism rolls off me pretty easily.", 4, 1],
  ["Compliments about my shot feel nice, but they don’t change how confident I am.", 0, 1],
  ["Thinking about my form during a game makes me shoot worse.", 1, 1],
  ["I feel more confident when the offense creates the shot for me.", 2, -1],
  ["My best workouts are competitive games against someone, not solo reps.", 3, -1],
  ["One bad shooting game can make me question my shot for days.", 4, -1],
  ["Practicing with nobody watching feels flat to me.", 0, -1],
  ["I trust my shot most when I know it’s been built the right way.", 1, -1],
  ["In a close game, I want the ball on the final possession.", 2, 1],
  ["I plan my shooting workouts before I get to the gym.", 3, 1],
  ["I rarely feel nervous before games.", 4, 1],
  ["Before big games, I go quiet and turn inward.", 0, 1],
  ["I sometimes make shots I couldn’t explain how I took.", 1, 1],
  ["I’m careful not to force shots that hurt the team.", 2, -1],
  ["I can step into a game cold and still feel ready to shoot.", 3, -1],
  ["Even after a great game, I mostly think about the shots I missed.", 4, -1],
  ["I’d honestly enjoy having my shooting workouts filmed and posted.", 0, -1],
  ["When I’m in a slump, my first instinct is to break down my mechanics.", 1, -1],
  ["If I hit one, I’m already looking for the next one.", 2, 1],
  ["Getting a set number of makes in practice is what lets me trust my shot.", 3, 1],
  ["I’m confident in my shot even when it’s not going in.", 4, 1],
  ["When everyone is hyped, I’m usually the calmest person on the floor.", 0, 1],
  ["I know a shot is going in the moment it leaves my hand.", 1, 1],
  ["I study where the defense is weak before I decide to shoot.", 2, -1],
  ["Weird, game-like shots in practice help me more than perfect catch-and-shoot reps.", 3, -1],
  ["The fear of missing is one of the things that pushes me to work harder.", 4, -1],
].map(([text, dimension, sign]) => ({ text, dimension, sign } as ShooterTypeQuestion));

export const CONFIDENCE_PILLARS = [
  { name: "Belief", question: "Do you expect the ball to go in?", dimension: 3 },
  { name: "Resilience", question: "How fast does confidence come back after misses?", dimension: 1 },
  { name: "Composure", question: "Does your shot hold up when it matters?", dimension: 0 },
  { name: "Shot freedom", question: "Do you take the shots you should take?", dimension: 2 },
  { name: "Trust in the work", question: "Do you believe your preparation has you ready?", dimension: 3 },
] as const;

export type ConfidenceQuestion = {
  text: string;
  pillar: number;
  sign: 1 | -1;
};

export const CONFIDENCE_QUESTIONS: ConfidenceQuestion[] = [
  ["When I catch an open shot, I expect it to go in.", 0, 1],
  ["I see myself as a shooter, not just someone who can shoot.", 0, 1],
  ["Before I shoot, part of me is already bracing for a miss.", 0, -1],
  ["Deep down, I’m not sure I’m actually a good shooter.", 0, -1],
  ["After a miss, my next shot feels just as good as the one before.", 1, 1],
  ["A cold first half doesn’t change how I shoot in the second half.", 1, 1],
  ["After two or three misses, I start to hesitate.", 1, -1],
  ["A bad shooting game carries into my next practice.", 1, -1],
  ["I shoot the same way in a close game as I do in practice.", 2, 1],
  ["I want to be at the free-throw line when the game is on the line.", 2, 1],
  ["When people are watching closely, my shot gets tight.", 2, -1],
  ["In big moments, I’m more worried about missing than focused on making.", 2, -1],
  ["I take every open shot I’m supposed to take.", 3, 1],
  ["I’m comfortable being the one who takes the big shot.", 3, 1],
  ["I sometimes pass up open shots because I don’t feel ready.", 3, -1],
  ["I worry about what my coach or teammates will think if I miss.", 3, -1],
  ["I trust the work I’ve put into my shot.", 4, 1],
  ["When I step on the court, I feel prepared to shoot.", 4, 1],
  ["I go into games unsure whether my shot will be there.", 4, -1],
  ["I feel like I haven’t done enough work to deserve to be confident.", 4, -1],
].map(([text, pillar, sign]) => ({ text, pillar, sign } as ConfidenceQuestion));

export const CONFIDENCE_BANDS = [
  { minimum: 90, name: "Unshakable", description: "Elite, robust confidence. Your job now is protecting it and passing it on." },
  { minimum: 75, name: "Strong", description: "Your confidence is a real asset. Your biggest gains are in your lowest pillar." },
  { minimum: 60, name: "Solid", description: "Your confidence mostly holds, but one or two pillars are leaving makes on the table." },
  { minimum: 40, name: "Building", description: "Your confidence shows up, but not reliably. It’s probably costing you shots you can make." },
  { minimum: 0, name: "Fragile", description: "Confidence is likely your bottleneck right now. Your shot is probably better than your belief in it." },
] as const;

export const PILLAR_FIXES = [
  {
    why: "Belief is your expectation of a make. It’s built mostly from evidence of past success.",
    S: "Build a make bank. Log every make in your cohort workouts and look at the running total before games. You trust evidence, so give yourself a pile of it.",
    P: "Build a win bank. Keep score in every shooting game and 1-on-1, and write down the wins. You believe in what you’ve already beaten.",
    drill: "End every session with 10 shots from your best spot so you always walk off on makes.",
    watch: "Catch-and-shoot 3%",
  },
  {
    why: "Resilience is how quickly your belief recovers after a miss. Robust confidence is what separates elite shooters from practice shooters.",
    F: "Use a rhythm reset. After a miss: one breath, one bounce, and picture the next make. Feel shooters recover through rhythm, not analysis.",
    M: "Use a one-cue reset. After a miss, name a single fix (“legs” or “hold the follow-through”) and drop everything else. Five cues turn a miss into a spiral.",
    drill: "Answer the miss: a partner calls “miss” and you miss on purpose, then you have to make the next one. Do this ten times. You’re training the bounce-back.",
    watch: "Makes on the shot right after a miss",
  },
  {
    why: "Composure is how well your shot holds up when stakes and attention go up. Anxiety shortens your final focus on the rim, and that costs makes.",
    I: "Put pressure into private reps. Set a consequence for every miss in your last 10 free throws. You steady yourself from within, so rehearse that alone first.",
    E: "Shoot in front of people on purpose. Free throws with teammates watching and talking. You feed on energy, so practice turning nerves into fuel.",
    drill: "Pressure free throws: make two in a row to end practice, or the group runs.",
    watch: "Free-throw % under pressure vs normal",
  },
  {
    why: "Shot freedom is whether your belief actually turns into attempts. Hesitating on open shots is often the first sign that confidence is low.",
    G: "Your green-light instinct is in there, but something is muting it, usually worry about others’ reactions. Agree on a clear shooting role with your coach so every shot comes with permission.",
    R: "Use one rule: open is open. Set a weekly target for open catch-and-shoot attempts in scrimmages, and count every open look you pass up as a miss.",
    drill: "Must-shoot scrimmages: every open catch has to be shot.",
    watch: "Attempts per session, not just %",
  },
  {
    why: "Trust in the work is belief rooted in preparation. Studies of world-class athletes rank preparation as their #1 source of confidence.",
    S: "Lock in a routine you can point to: a fixed weekly plan and the same pregame warmup. When the plan is done, you’ve earned the right to feel ready.",
    P: "Make your reps game-like so they carry over: contested, on the move, tired. You trust what has happened in games, so practice in game conditions.",
    drill: "Game-speed session: every shot comes off a cut, a relocation or a closeout.",
    watch: "On-the-move 3%",
  },
] as const;

export const FULL_QUESTIONNAIRE = (() => {
  const interleaveOrder = Array.from({ length: 4 }, (_, k) =>
    Array.from({ length: 5 }, (_, pillar) => pillar * 4 + k),
  ).flat();
  const items: Array<
    | { text: string; kind: "type"; dimension: number; sign: 1 | -1 }
    | { text: string; kind: "confidence"; pillar: number; sign: 1 | -1 }
  > = [];
  let confidenceIndex = 0;
  SHOOTER_TYPE_QUESTIONS.forEach((question, index) => {
    items.push({ ...question, kind: "type" });
    if (index % 3 === 2 && confidenceIndex < 20) {
      const selected = CONFIDENCE_QUESTIONS[interleaveOrder[confidenceIndex]];
      items.push({ ...selected, kind: "confidence" });
      confidenceIndex += 1;
    }
  });
  return items;
})();

export type LikertAnswer = -3 | -2 | -1 | 0 | 1 | 2 | 3;
export type ConfidenceScore = { overall: number; pillars: [number, number, number, number, number] };
export type FullAssessmentScore = ConfidenceScore & {
  typeCode: string;
  dimensionPercentages: [number, number, number, number, number];
};

export function scoreConfidence(
  questions: readonly ConfidenceQuestion[],
  answers: readonly LikertAnswer[],
): ConfidenceScore {
  const totals = [0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0];
  questions.forEach((question, index) => {
    const answer = answers[index];
    if (answer === undefined) return;
    totals[question.pillar] += answer * question.sign;
    counts[question.pillar] += 1;
  });
  const pillars = totals.map((total, index) =>
    Math.round(((total / (counts[index] || 1) + 3) / 6) * 100),
  ) as ConfidenceScore["pillars"];
  return {
    overall: Math.round(pillars.reduce((total, score) => total + score, 0) / 5),
    pillars,
  };
}

export function scoreFullAssessment(answers: readonly LikertAnswer[]): FullAssessmentScore {
  if (answers.length !== FULL_QUESTIONNAIRE.length) {
    throw new Error(`Shooter Types assessment requires ${FULL_QUESTIONNAIRE.length} answers.`);
  }

  const totals = [0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0];
  FULL_QUESTIONNAIRE.forEach((question, index) => {
    if (question.kind !== "type") return;
    totals[question.dimension] += answers[index] * question.sign;
    counts[question.dimension] += 1;
  });
  const dimensionPercentages = totals.map((total, index) => {
    let percentage = Math.round(50 + (50 * total) / (3 * (counts[index] || 1)));
    if (percentage === 50) percentage = 51;
    return percentage;
  }) as FullAssessmentScore["dimensionPercentages"];
  const letters = dimensionPercentages.slice(0, 4).map((percentage, index) =>
    percentage > 50
      ? SHOOTER_DIMENSIONS[index].first[0]
      : SHOOTER_DIMENSIONS[index].second[0],
  );
  const identity = dimensionPercentages[4] > 50 ? "C" : "H";
  return {
    ...scoreConfidence(
      FULL_QUESTIONNAIRE.filter((question): question is typeof question & { kind: "confidence" } => question.kind === "confidence")
        .map((question) => ({ text: question.text, pillar: question.pillar, sign: question.sign })),
      FULL_QUESTIONNAIRE.flatMap((question, index) => question.kind === "confidence" ? [answers[index]] : []),
    ),
    dimensionPercentages,
    typeCode: `${letters.join("")}-${identity}`,
  };
}

export function getConfidenceBand(score: number) {
  return CONFIDENCE_BANDS.find((band) => score >= band.minimum) ?? CONFIDENCE_BANDS[CONFIDENCE_BANDS.length - 1];
}

export const SHOOTER_TYPE_CODES = Object.keys(SHOOTER_TYPES) as ShooterTypeCode[];
export const LIKERT_ANSWERS: LikertAnswer[] = [3, 2, 1, 0, -1, -2, -3];
export const LIKERT_LABELS = ["Strongly agree", "Agree", "Slightly agree", "Neutral", "Slightly disagree", "Disagree", "Strongly disagree"] as const;

export const SHOOTING_CONFIDENCE_CHECKPOINT_DAYS = [1, 28, 56] as const;

export function getShootingConfidenceCohortDayNumber(
  cohortStartDate: string | Date,
  at: string | Date = new Date(),
): number | null {
  const start = cohortStartDate instanceof Date ? cohortStartDate : new Date(cohortStartDate);
  const current = at instanceof Date ? at : new Date(at);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(current.getTime()) || current < start) return null;
  return (current.getTime() - start.getTime()) / 86_400_000 + 1;
}

export type ShootingConfidenceCheckpointRecord = {
  createdAt: string | Date;
};

export function assignShootingConfidenceRecordsToCheckpoints<T extends ShootingConfidenceCheckpointRecord>(
  cohortStartDate: string | Date,
  records: readonly T[],
): Array<{ record: T; checkpointDay: (typeof SHOOTING_CONFIDENCE_CHECKPOINT_DAYS)[number] | null }> {
  const completedDays = new Set<number>();
  const chronologicalRecords = [...records].sort((left, right) =>
    new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());

  return chronologicalRecords.map((record) => {
    const dayNumber = getShootingConfidenceCohortDayNumber(cohortStartDate, record.createdAt);
    const elapsedDay = dayNumber === null ? null : Math.floor(dayNumber);
    const checkpointDay = elapsedDay === null
      ? null
      : SHOOTING_CONFIDENCE_CHECKPOINT_DAYS.find((day) => day <= elapsedDay && !completedDays.has(day)) ?? null;
    if (checkpointDay !== null) completedDays.add(checkpointDay);
    return { record, checkpointDay };
  });
}

export function getNextShootingConfidenceCheckpointDay(
  cohortStartDate: string | Date,
  at: string | Date = new Date(),
  completedDays: readonly number[] = [],
): (typeof SHOOTING_CONFIDENCE_CHECKPOINT_DAYS)[number] | null {
  const dayNumber = getShootingConfidenceCohortDayNumber(cohortStartDate, at);
  if (dayNumber === null) return null;
  const completed = new Set(completedDays);
  const elapsedDay = Math.floor(dayNumber);
  return SHOOTING_CONFIDENCE_CHECKPOINT_DAYS.find((day) => day <= elapsedDay && !completed.has(day)) ?? null;
}

const SHOT_CHART_ZONES = {
  lc: [26, 30], rc: [174, 30], lw: [42, 92], rw: [158, 92], top: [100, 128], le: [74, 84],
  re: [126, 84], ft: [100, 84], paint: [100, 44], deep: [100, 156], dl: [30, 140], dr: [170, 140],
} as const;

export function getShotChartHeat(typeCode: string) {
  const heat = Object.fromEntries(Object.keys(SHOT_CHART_ZONES).map((key) => [key, 0.18])) as Record<keyof typeof SHOT_CHART_ZONES, number>;
  const add = (keys: (keyof typeof SHOT_CHART_ZONES)[], value: number) => {
    keys.forEach((key) => { heat[key] = Math.min(1, heat[key] + value); });
  };
  const [fuel, vision, trigger, prep] = typeCode;
  if (trigger === "G") { add(["deep", "dl", "dr"], 0.55); add(["top"], 0.35); add(["le", "re"], 0.15); }
  else { add(["lc", "rc"], 0.6); add(["paint"], 0.35); add(["lw", "rw"], 0.15); }
  if (vision === "F") { add(["le", "re"], 0.45); add(["top"], 0.15); }
  else { add(["lw", "rw"], 0.45); add(["lc", "rc"], 0.15); }
  if (prep === "S") { add(["ft"], 0.7); add(["lw", "rw"], 0.25); heat.dl *= 0.5; heat.dr *= 0.5; }
  else { add(["dl", "dr", "paint"], 0.35); add(["le", "re"], 0.2); heat.ft *= 0.5; }
  if (fuel === "E") { add(["top", "deep"], 0.35); heat.lc *= 0.6; heat.rc *= 0.6; }
  else { add(["lc", "rc", "paint"], 0.3); heat.deep *= 0.6; }
  return { zones: SHOT_CHART_ZONES, heat };
}

export const SHOOTER_TYPE_COPY = {
  introTitle: "Find out who you are when the ball leaves your hands.",
  introLead: "A 5-minute test that maps where your shooting confidence comes from, how it breaks, and how to make it unshakable. You get one of 16 shooter types and a confidence score out of 100 to track at cohort checkpoints.",
  steps: [
    ["1. Answer honestly", "There are no right answers. Answer as you actually are on the court, not how you wish you were. Pick the middle only when you truly can’t lean."],
    ["2. Meet your type", "You’ll get one of 16 shooter types, a five-letter code and your exact position on each of the five confidence scales."],
    ["3. Track your score", "Get a confidence score across 5 pillars, your biggest bottleneck, and a fix built for your type. Retake the full test at cohort checkpoints to track your progress."],
  ],
  scaleIntro: "Built from sport-confidence research (Bandura’s self-efficacy, Vealey’s sources of sport confidence, robust-confidence studies of elite athletes, quiet-eye and choking research) and the habits of the game’s great shooters. Each scale is a spectrum. Most people lean one way, and how far they lean matters.",
  roleIntro: "Your Vision and how you shoot or prepare put you in one of four families. Your Fuel and Identity put you in one of four strategies.",
  fullConfidenceIntro: "Your type is how your confidence works. This score is how strong it is right now. It comes from 20 separate statements, so no type scores higher just because of its type.",
  historyBaseline: "Full-test results are collected at cohort Days 1, 28, and 56 so you can compare each checkpoint.",
  scoreMethod: "The test includes 20 confidence statements, 4 for each of 5 pillars. Two of each four are reversed, so agreeing means less confidence; that keeps people from inflating the score by agreeing with everything. Each pillar averages its answers onto a 0–100 scale, and your score is the average of the five pillars. The 5 pillars come from sport-confidence research: self-efficacy (Bandura), sources of sport confidence (Vealey), robust confidence under adversity, and pressure and choking studies.",
} as const;

export const likertAnswerSchema = z.union([
  z.literal(-3), z.literal(-2), z.literal(-1), z.literal(0),
  z.literal(1), z.literal(2), z.literal(3),
]);

export const shootingConfidenceSubmissionSchema = z.object({
  kind: z.literal("full_test"),
  answers: z.array(likertAnswerSchema).length(FULL_QUESTIONNAIRE.length),
}).strict();

export type ShootingConfidenceSubmission = z.infer<typeof shootingConfidenceSubmissionSchema>;

