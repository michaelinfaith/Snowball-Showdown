
export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const PLAYER_RADIUS = 15;
export const PLAYER_COLOR = '#3b82f6'; // Blue 500
export const PLAYER_SPEED = 0; // Controlled by drag
export const PLAYER_KEYBOARD_SPEED = 5; // Fixed speed for WASD

export const ENEMY_RADIUS = 18;
export const ENEMY_COLOR = '#ffffff'; // White
export const ENEMY_BASE_SPEED = 1.5;

export const BAD_KID_COLOR = '#16a34a'; // Green 600
export const BAD_KID_SPEED = 1.2;
export const BAD_KID_RANGE = 250;
export const BAD_KID_COOLDOWN = 2000; // ms

export const REINDEER_COLOR = '#92400e'; // Amber 800 (Brown)
export const REINDEER_SPEED = 0.8; // Slow walker
export const REINDEER_TELEPORT_COOLDOWN = 4000;
export const REINDEER_LASER_COOLDOWN = 2500;
export const REINDEER_AIM_DELAY = 1500; // Time after spawning/teleporting before they can shoot
export const REINDEER_LASER_SPEED = 15;

export const YETI_COLOR = '#e2e8f0'; // Slate 200 (Furry White)
export const YETI_RADIUS = 28;
export const YETI_SPEED = 1.0;
export const YETI_HP = 5;
export const YETI_POOP_COOLDOWN = 3000;
export const YETI_DODGE_COOLDOWN = 2000; // Can only dodge once every 2s

export const BOSS_RADIUS = 40;
export const BOSS_COLOR = '#ef4444'; // Red 500
export const BOSS_HP_BASE = 30;
export const BOSS_SPEED = 0.8;
export const BOSS_ATTACK_COOLDOWN = 2500;
export const BOSS_VOICE_COOLDOWN = 5000; // Min time between ho ho hos

export const BELL_RADIUS = 12;
export const BELL_SPEED = 6;
export const BELL_COLOR = '#eab308'; // Yellow 500 (Brass)
export const BELL_DURATION = 3000; // 3 seconds

export const SNOWBALL_RADIUS = 5;
export const SNOWBALL_COLOR = '#e2e8f0'; // Slate 200
export const SNOWBALL_SPEED = 7;
export const SNOWBALL_COOLDOWN = 400; // ms

export const HAZARD_RADIUS = 10;
export const HAZARD_COLOR = '#78350f'; // Amber 900 (Poop)
export const HAZARD_DAMAGE = 1;

export const SCORE_PER_KILL = 100;
export const SCORE_BOSS_KILL = 5000;

// Base kills needed for Level 1. Increases by 5 each level.
export const BASE_KILLS_NEEDED = 10; 
export const KILLS_INCREASE_PER_LEVEL = 5;

// Obstacle Colors for identification
export const OBS_TREE_COLOR = '#166534'; // Green 800
export const OBS_ROCK_COLOR = '#64748b'; // Slate 500
export const OBS_SNOW_COLOR = '#f8fafc'; // Slate 50

// Powerups & Helpers
export const POWERUP_SIZE = 20;
export const POWERUP_SPAWN_CHANCE = 0.001; // Per frame approx
export const HELPER_RADIUS = 10;
export const HELPER_HP = 3;
export const HELPER_SPEED = 2.0;
export const HELPER_RANGE_COOLDOWN = 800;
export const HELPER_MELEE_COOLDOWN = 1000;
export const HELPER_MELEE_RANGE = 60;
export const HELPER_DETECT_RANGE = 400; // Distance to detach from player and hunt