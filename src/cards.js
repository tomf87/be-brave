// Row-major positions in the print sheets are the unique physical card IDs.
// The face key also points to the artwork for every copy of that title.
const GLYPHS = ['Planar Crest', 'Myndraeth', 'Zagovor', 'Sombra', 'Lycaon'];
const COLOURS = ['#52daff','#ffcf4a','#c695ff','#ff706e','#57e69b','#faf4df'];
const INVOCATIONS = [
  'Steal one card of your choice from each player. Each other player may not draw cards this round.',
  'After a player plays a card you may repeat that card’s effect as if you played it. After a player chooses to Be Brave, you may play one of their cards.',
  'Your player token acts as a second Ghoul this round. Draw 4 cards.',
  'Each player with more lives than you loses 2 lives. Each other player loses 1 life.',
  'Regain your missing lives. You are immune to the Ghoul this round.'
];
const EFFECTS = ['Awaiting the roll','Discard two','Within two spaces','Perimeter','Same column','Same row','No extra effect'];
const EXPLAIN = [
  'The Ghoul always threatens the eight surrounding spaces.',
  'Everyone immediately discards two cards. The surrounding spaces remain dangerous.',
  'All spaces within two of a Ghoul are dangerous, including diagonals.',
  'The entire outer edge of the crypt is dangerous as well as the surrounding spaces.',
  'The whole column of each Ghoul is dangerous as well as its surrounding spaces.',
  'The whole row of each Ghoul is dangerous as well as its surrounding spaces.',
  'Only the spaces immediately surrounding a Ghoul are dangerous, including diagonals.'
];
const FACES = [
  [0,5,0,'Wild Magic','This card counts as 2 of any Glyph.'],
  [2,2,0,'One With the Crypt','Choose a new Ghoul effect.'],
  [3,2,0,'Ghoulish Whispers','For the rest of the round, after a player plays a card, you may move the Ghoul 2 spaces.'],
  [6,2,0,'Ghoul’s Hunger','Roll both dice. Move the Ghoul up to that many spaces.'],
  [8,2,0,'Lure of Death','Move another player’s piece adjacent to the Ghoul. That player must guess the result of a dice roll. If they guess correctly, they can move that many spaces.'],
  [9,2,4,'Ghoul Step','Make any player swap positions with the Ghoul.'],
  [12,1,0,'Puppet Grip','For the rest of the round, each player rolls a dice at the start of their turn. If they roll a 1, they lose a life.'],
  [15,1,0,'Dark Echoes','Copy the last card played by any player.'],
  [16,1,0,'Thought Steal','Each player other than you must give you one of their cards. Choose one to keep, give one to another player, and discard the rest.'],
  [18,1,0,'Ritual Bind','Choose a player. They give you a card of their choice for you to play immediately.'],
  [21,1,0,'Stolen Intent','Choose a player. They must play a card at random, move up to 6 spaces and then Be Brave.'],
  [22,0,0,'Rummage Around','Declare a glyph, then draw a card. If the card matches the glyph you chose, you may play another card.'],
  [25,0,4,'Eye of Control','Choose a player. Look at their hand and choose a card to discard.'],
  [27,0,0,'Muddle Memory','Choose a player to guess the result of a dice roll. If they are correct, they draw a card. If they are incorrect, they discard a card.'],
  [29,0,0,'Palm Trick','Discard a card, then draw 2.'],
  [31,0,0,'Crypt’s Blessing','All players draw a card and reveal it. You draw an extra card for each glyph that matches your card.'],
  [32,3,0,'Reaper’s Toll','All players choose a card in their hand and reveal them at the same time. Those who have matching glyphs discard the card and lose a life.'],
  [34,3,6,'Crypt Stalker','Choose a player to roll a dice. If they roll a 1, they lose a life. 2–6 they move that many spaces.'],
  [37,3,0,'Blood Pact','Choose a player. If you lose a life at any point this round, so do they.'],
  [39,3,0,'Crimson Roulette','Roll a dice. The player to your left must call higher or lower and then reroll. If they are wrong, they lose a life. Repeat for each player other than you.'],
  [40,3,2,'Ghoul’s Bargain','All other players roll a dice. 1–2 they must discard that many cards, if they cannot then they lose a life.'],
  [42,4,3,'Portal Walls','Whenever you move this round, you may pass through the crypt wall to appear on the opposite side of the row or column.'],
  [44,4,8,'Scurry Scurry',''],
  [46,4,2,'Dashing Chances','Choose a player. You each select one card in your hand and reveal them at the same time. If both cards have the same Glyph, you gain a life.'],
  [49,4,0,'Safety Net','When anything other than the Ghoul would cause you to lose a life this round, play this card to prevent that life loss.'],
  [50,4,0,'Fate’s Gambit','Roll a dice. 1–3 you lose a life. 4–6 you gain a life.']
];
const DECK = Array.from({length:52},(_,id)=>id);
const CARDS = DECK.map(id=>{
  const [face,g,m,name,desc]=FACES.filter(f=>f[0]<=id).pop();
  return {id,face,g,m,name,desc,glyph:GLYPHS[g]||'All glyphs'};
});
const card=id=>CARDS[id];
const title=id=>card(id).name;
const isWild=id=>card(id).g===5;
const matches=(a,b)=>isWild(a)||isWild(b)||card(a).g===card(b).g;
const tokens=['Gold','Orange','Blue','Pink','Green'];
const inks=['#ffd214','#ff803e','#4bd4fa','#ff65b4','#7fff4a'];
const names=['Pip','Ember','Wisp','Hex','Moss'];
const range=n=>Array.from({length:n},(_,i)=>i);
const DICE=[1,2,3,4,5,6], TILES=range(36), SUITS=range(5);
function invocations(hand){
  const options=[];
  for(const glyph of SUITS) {
    const suited=hand.filter(c=>card(c).g===glyph||isWild(c));
    function visit(start,cards,left) {
      if(!left){options.push({glyph,cards});return}
      for(let j=start;j<suited.length;j++){
        const id=suited[j], n=isWild(id)?2:1;
        if(n<=left) visit(j+1,[...cards,id],left-n);
      }
    }
    visit(0,[],4);
  }
  return options;
}
