// Missions you can take in any order, at real places all over Bohol. The people and the gang are made up.
const LINA = { t: 'talk', who: 'Inspector Lina', f: 1, skin: 'cop' };
export const JOBS = [
  { id: 'karera', title: 'Karera', at: 'alona', pay: 300, kind: 'Race', blurb: 'Beat three riders on real roads. They cut corners, they kick up dust, and they hate to lose.', steps: [
    { t: 'talk', who: 'Racer Jun', f: 0, o: 0, lines: ['You are {me}? People say you ride like the wind. My boys say you ride like a tricycle.', 'One race, real roads, real traffic. First to the flags takes the money.', 'Lean early, brake before the corner, and do not hit the bus. I left a motorcycle for you at the line.'] },
    { t: 'circuit', len: 2300, riders: 3, task: 'Finish first' },
    { t: 'fight', here: 1, n: 3, task: 'They are sore losers!' }] },
  { id: 'dice', title: 'Rigged dice', at: 'capitol', pay: 450, kind: 'Heist', blurb: 'Crooked gambling machines are eating the farmers\' harvest money. Steal the ledger, crack the safe, then smash them all.', steps: [
    { ...LINA, lines: ['{me}, good timing. A gang called the Night Tide is cheating farmers out of their harvest money.', 'Every machine is rigged, and the proof is in their ledger. Guards walk around it day and night.', 'Stay out of the red light. If they see you, it becomes a gunfight. You can knock a guard out from behind.'] },
    { t: 'sneak', n: 4, task: 'Take the ledger without being seen', item: 'Ledger' },
    { t: 'code', task: 'Find the four notes and open the safe' },
    { t: 'den', at: 'sagbayan', n: 4, men: 7, task: 'Smash the gambling machines' }] },
  { id: 'van', title: 'Runaway van', at: 'loon', pay: 450, kind: 'Chase', blurb: 'Follow a smuggler\'s van to its hiding place without being noticed. Then everything goes wrong.', steps: [
    { ...LINA, lines: ['A Night Tide van is leaving town with smuggled goods. I need to know where it goes.', 'Follow it. Not too close, or the driver gets nervous. Not too far, or you lose it.', 'When it stops, be ready.'] },
    { t: 'chase', tail: 900, task: 'Follow the van and stay unnoticed' }, { t: 'fight', here: 1, n: 5, guns: 2, skin: 'gang', task: 'It was a trap! Beat the crew' },
    { t: 'chase', fast: 1, task: 'The driver is escaping! Stop the car' }] },
  { id: 'kings', title: 'Street kings', at: 'alona', pay: 500, kind: 'Race', blurb: 'The sports car, fourteen gates and a clock that never waits. Then the police join in.', steps: [
    { t: 'talk', who: 'Racer Jun', f: 0, o: 0, lines: ['Fine, you can ride. But can you drive?', 'Take the sports car. Every gate gives you a few more seconds. Miss the pace and you start again.', 'Oh, and somebody called the police. After the last gate, do not stop. Handa na?'] },
    { t: 'dash', n: 14, task: 'Reach every gate' }, { t: 'escape', stars: 3, task: 'Lose the police' }] },
  { id: 'agila', title: 'Eagle eye', at: 'choc', pay: 500, kind: 'Sniper', blurb: 'One rifle, one high place, and a crew that will scatter after your first shot.', steps: [
    { ...LINA, lines: ['Night Tide lookouts are watching every road below us. My officers cannot get close.', 'You can reach them from here. Take the rifle. {scope} to look through the scope.', 'Breathe, aim, then shoot. After the first shot they have half a minute before they run.'] },
    { t: 'snipe', n: 5, left: 32, task: 'Take out the lookouts' },
    { t: 'fight', here: 1, n: 6, guns: 3, skin: 'gang', task: 'They found you! Hold the hill' }] },
  { id: 'bus', title: 'Last trip home', at: 'loay', pay: 450, kind: 'Protect', blurb: 'The gang robs passengers on the coast road. Ride along, fight them off, and run down the one who gets away.', steps: [
    { t: 'talk', who: 'Manang Belen', f: 1, o: 2, lines: ['Three times this month they stopped our bus and took everything.', 'Ride with us, please. Wait by the road for a bus or a jeepney and get on.', 'My daughter\'s school money is on that bus. Do not let them have it.'] },
    { t: 'ride', time: 28, task: 'Ride a bus or jeepney' }, { t: 'fight', here: 1, n: 6, guns: 3, skin: 'gang', task: 'Ambush! Protect the passengers' }, { t: 'chase', task: 'Their van has the money. Stop it!' }] },
  { id: 'boats', title: 'Eyes in the sky', at: 'airport', pay: 500, kind: 'Helicopter', blurb: 'Photograph three smuggling boats from the air, then hit the beach where they unload.', steps: [
    { t: 'talk', who: 'Captain Ramon', f: 0, skin: 'cop', lines: ['Three Night Tide boats are waiting off the coast. We need pictures the judge can use.', 'The helicopter is on the pad. Climb with {up}, come down with {down}, and steer like a car.', 'Fly low over each boat and hold steady until you hear the camera.'] },
    { t: 'boats', at: 'doljo', n: 3, task: 'Photograph the boats' }, { t: 'den', at: 'doljo', n: 3, men: 6, task: 'Shut down their beach camp' }] },
  { id: 'ahas', title: 'Ahas!', at: 'forest', pay: 400, kind: 'Rescue', blurb: 'Somebody is selling wild snakes. Save the animals, then find who set the traps.', steps: [
    { t: 'talk', who: 'Ranger Ben', f: 0, o: 4, hat: 1, lines: ['Ahas! Three of them got out of a poacher\'s sack, right beside the path.', 'Snakes are shy. Walk slowly and they will let you pick them up. Run, and they are gone.', 'The poachers are still in the trees. Their list of buyers is worth more to me than ten snakes.'] },
    { t: 'snakes', n: 3, task: 'Catch the snakes' }, { t: 'sneak', n: 5, task: 'Steal the poachers\' list', item: 'Buyers list' }, { t: 'fight', here: 1, n: 4, guns: 1, skin: 'gang', task: 'Stop the poachers' }] },
  { id: 'framed', title: 'Framed', at: 'cathedral', pay: 600, kind: 'Escape', blurb: 'The gang told the police you did it. Outrun them, then find out who lied.', steps: [
    { ...LINA, lines: ['{me}, listen. Somebody sent my officers a fake video of you robbing a store.', 'I know it is a lie, but half the city force is on its way here.', 'Lose them while I prove it. No flying, they will only shoot down your alibi. Go!'] },
    { t: 'escape', stars: 4, task: 'Escape the police' },
    { ...LINA, at: 'cathedral', lines: ['You made it. The video came from a phone the Night Tide keeps locked away close to here.', 'The lock takes four numbers. The fool who set it wrote riddles so he would not forget.', 'Find his notes and think. Three wrong tries and the alarm goes off.'] },
    { t: 'code', task: 'Solve the riddles and open the lock' }, { t: 'fight', here: 1, n: 6, guns: 3, skin: 'gang', task: 'The owners are back!' }] },
  { id: 'sabog', title: 'Boom town', at: 'anda', pay: 550, kind: 'Demolition', blurb: 'Four stacks of smuggled goods, one bag of grenades. Blow them up and get out before the police arrive.', steps: [
    { ...LINA, lines: ['The Night Tide keeps its smuggled goods close to this beach. By tonight it will all be gone.', 'So let us make it gone now. Take these grenades. Hold to aim, let go to throw, then run.', 'Walls protect you from a blast. The red drums do not. And my colleagues do not know about this, so leave quickly.'] },
    { t: 'blast', n: 4, men: 6, guns: 3, task: 'Blow up the smuggled goods' }, { t: 'escape', stars: 3, task: 'Get away from the police' }] },
  { id: 'kubkob', title: 'Hold the tower', at: 'punta', pay: 600, kind: 'Defense', blurb: 'The gang wants the old watchtower as a lookout. Four waves are coming, and they brought grenades.', steps: [
    { t: 'talk', who: 'Kagawad Nena', f: 1, o: 3, lines: ['They want our watchtower, {me}. From up there you can see every boat and every patrol.', 'They are coming tonight, and not all at once. Use the walls, and watch your back.', 'If something lands at your feet, do not look at it. Run!'] },
    { t: 'waves', n: 4, men: 4, guns: 2, task: 'Hold the watchtower' }] },
  { id: 'ibon', title: 'Iron bird', at: 'sagbayan', pay: 650, kind: 'Boss', blurb: 'The gang has a black helicopter and a machine gun. You have a rifle and very little cover.', steps: [
    { t: 'talk', who: 'Captain Ramon', f: 0, skin: 'cop', lines: ['That black helicopter follows our patrols and warns the gang. We cannot catch it.', 'It comes when it smells trouble. When you see a red flash under its nose, move. It is about to shoot.', 'The carbine is good, the sniper rifle is better. Aim for the body and keep hitting it.'] },
    { t: 'bird', hp: 46, task: 'Shoot down the helicopter' }, { t: 'chase', fast: 1, task: 'The pilot got away in a car! Stop it' }] },
  { id: 'dado', title: 'The Night Tide', at: 'danao', pay: 1000, kind: 'Finale', blurb: 'Boss Dado is hiding in Danao with his best fighters. Eyes first, then fists, then wheels.', steps: [
    { ...LINA, lines: ['We found Boss Dado. He is in a camp near here with the last of his crew.', 'Take out his lookouts from far away first, or he will hear us coming.', 'He will not come quietly, and he will try to drive away. After tonight, no more rigged games and no more robbed buses. Good luck, {me}.'] },
    { t: 'snipe', n: 4, left: 28, task: 'Take out Dado\'s lookouts' },
    { t: 'den', n: 3, men: 9, big: 1, task: 'Shut down the last camp' }, { t: 'chase', fast: 1, task: 'Boss Dado is getting away!' }, { t: 'fight', here: 1, n: 5, guns: 3, boss: 1, skin: 'gang', bname: 'Boss Dado', task: 'Beat Boss Dado' }] },
];
/** Riddles for the locks: every answer is one digit. */
export const RIDDLES = [
  ['How many strips make Lola\'s great banig?', 7], ['The legs of two kalabaw, take away the wheels of a jeepney.', 4], ['How many wheels touch the road under a tricycle?', 3], ['Count the letters in LOBOC.', 5], ['Hours from nine in the morning until three in the afternoon.', 6], ['Two hens and one goat cross the road. Count their legs.', 8], ['Three rows of rice, three plants in each row.', 9],
  ['Count the vowels in TAGBILARAN.', 4], ['Half a dozen eggs, but you dropped one.', 5], ['A bicycle and a motorcycle, side by side. Count the wheels.', 4], ['Eyes on three tarsiers, plus the one who is winking at you.', 7], ['The letters in BOHOL, minus the letters in SEA.', 2], ['Ten puto on the plate. You ate three and your lola ate six.', 1], ['Days in a week, plus the wheels on a bicycle.', 9]];
