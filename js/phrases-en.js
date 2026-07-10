const PHRASES = [
  "The stars are listening in their own quiet way.",
  "Every orbit begins as a small act of gravity.",
  "You are made of old light and patient matter.",
  "Let the dark make room for the signal.",
  "A small glow is still enough to cross a night.",
  "The universe does not hurry, yet everything moves.",
  "Silence can be a telescope for the mind.",
  "Some answers arrive as distance.",
  "The horizon is only a question drawn in light.",
  "Stay curious; wonder is a form of navigation.",
  "Even drifting worlds keep a hidden rhythm.",
  "There is music in the mathematics of space.",
  "Look longer and the darkness becomes detailed.",
  "The unknown is not empty; it is waiting.",
  "A planet is a memory held together by gravity.",
  "Let your thoughts widen like a nebula.",
  "Every shadow is proof that something is shining.",
  "The smallest spark can redraw the map.",
  "You are not lost; you are in transit.",
  "The night sky is an archive of beginnings.",
  "Light takes its time and still arrives.",
  "Where silence gathers, meaning often forms.",
  "The cosmos speaks in scale, motion, and patience.",
  "A quiet mind can hear a distant orbit.",
  "The farthest worlds are still part of the same story.",
  "Wonder is the gravity that pulls us forward.",
  "Every star is a door that never fully closes.",
  "The void is not an ending; it is a field.",
  "Let the particles scatter, then return.",
  "There is no map without darkness around it.",
  "The universe keeps its oldest promises in light.",
  "You are a temporary pattern in an ancient sea.",
  "A single point of light can hold a whole direction.",
  "The sky is not above you; it surrounds you.",
  "Distance can make things sacred.",
  "There is a calm beyond the noise of arrival.",
  "Every orbit is a balance between leaving and returning.",
  "The dark is full of unfinished messages.",
  "Let awe slow the pulse of the world.",
  "A galaxy is a thought too large to finish.",
  "The quietest places can hold the deepest motion.",
  "You are standing inside a story billions of years long.",
  "The stars do not explain themselves, and still they guide.",
  "Keep moving; even planets are never still.",
  "The edge of knowing is a beautiful place to stand.",
  "A cold blue light can still feel like home.",
  "In the dark, attention becomes a kind of lantern.",
  "The sky remembers every question we send upward.",
  "Let gravity gather what the noise has scattered.",
  "There is tenderness in a distant sun.",
  "The cosmos is vast, but presence is precise.",
  "The smallest world can cast an enormous shadow.",
  "A horizon glows because something is about to begin.",
  "Some journeys happen without a sound.",
  "The universe is not empty; it is spacious.",
  "Stars are ancient fires with modern consequences.",
  "The more we learn, the larger the silence becomes.",
  "Each planet is a different way to be alone.",
  "A ring of ice can become a cathedral of light.",
  "The solar system is a family of strange weather.",
  "Your breath is local; your atoms are cosmic.",
  "The dark gives shape to every constellation.",
  "A slow orbit can still change everything.",
  "Space is not stillness; it is motion without walls.",
  "Let the field open and show what it remembers.",
  "Every particle is a vote for existence.",
  "The stars are old, but wonder is always new.",
  "There are worlds that turn without witnesses.",
  "The mind expands where the sky refuses to end.",
  "A distant storm can become a beautiful pattern.",
  "Even silence has a horizon.",
  "The night is a lens, not a curtain.",
  "Some light survives by becoming patient.",
  "A planet is a poem written in pressure and time.",
  "The universe turns slowly enough for us to notice.",
  "Curiosity is the engine; awe is the fuel.",
  "A cold world can still hold a warm question.",
  "When the particles break apart, watch the pattern remain.",
  "The sky is full of ancient experiments.",
  "Nothing vast is ever truly simple.",
  "The far light is also here, touching your eyes.",
  "A moonlit silence can be louder than thunder.",
  "Every frontier begins as a line no one has crossed.",
  "The unknown is a room with the lights turned low.",
  "Let your attention orbit what matters.",
  "The universe rewards the patient observer.",
  "A black sky can hold silver thought.",
  "There is dignity in smallness beneath the stars.",
  "The planets do not speak, but they keep time.",
  "A quiet glow can outlast a loud flame.",
  "The map is never as large as the mystery.",
  "Every return is different after distance.",
  "A lonely world is still held by invisible forces.",
  "The deep sky asks better questions than it answers.",
  "Look closely; even darkness has texture.",
  "The orbit continues, whether or not we understand it.",
  "Where the light thins, imagination begins.",
  "The universe is an old silence learning new shapes.",
  "Let the stars make the room larger.",
  "You are here, and here is already cosmic."
];

const PhraseManager = {
  _used: [],
  _lastPhrase: "",

  getRandom() {
    const available = PHRASES.filter((phrase) => !this._used.includes(phrase));
    if (available.length === 0) {
      this._used = this._used.slice(-50);
      return this._getFromAll();
    }

    const pick = available[Math.floor(Math.random() * available.length)];
    this._used.push(pick);
    if (this._used.length > 80) this._used = this._used.slice(-50);
    this._lastPhrase = pick;
    return pick;
  },

  _getFromAll() {
    let pick;
    do {
      pick = PHRASES[Math.floor(Math.random() * PHRASES.length)];
    } while (pick === this._lastPhrase && PHRASES.length > 1);

    this._lastPhrase = pick;
    return pick;
  }
};

window.PhraseManager = PhraseManager;
