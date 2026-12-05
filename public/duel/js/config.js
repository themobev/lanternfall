// Every tunable number lives here so feel can be adjusted in one place.
export const CFG = {
  ROUNDS_TO_WIN: 5,
  HITS_TO_KILL: 2,
  END_SECONDS: 3,          // loser spectates the winner's emote this long
  COUNTDOWN_SECONDS: 2,    // look-only pause before each round
  SPAWN_PROTECT: 1,        // seconds after a round starts during which hits do not count

  PLAYER_RADIUS: 0.38,     // movement collision
  PLAYER_HEIGHT: 1.8,
  HIT_RADIUS: 0.42,        // bullet hit cylinder
  EYE_HEIGHT: 1.5,         // camera pivot height above the feet
  WALK_SPEED: 5.2,
  DASH_SPEED: 17,
  DASH_TIME: 0.16,
  DASH_COOLDOWN: 1.6,

  FIRE_COOLDOWN: 1.0,
  BULLET_SPEED: 110,
  BULLET_RANGE: 90,
  RECOIL_PITCH: 0.11,      // radians of upward camera kick per shot
  RECOIL_YAW: 0.03,

  NET_HZ: 20,
  TINTS: [0xb5412f, 0x2f6fb5], // bandana colour for the 'offer' and 'answer' player
};
