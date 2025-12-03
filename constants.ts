export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const PLAYER_RADIUS = 15;
export const PLAYER_COLOR = '#3b82f6'; // Blue 500
export const PLAYER_SPEED = 0; // Controlled by drag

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
export const REINDEER_LASER_SPEED = 15;

export const BOSS_RADIUS = 40;
export const BOSS_COLOR = '#ef4444'; // Red 500
export const BOSS_HP_BASE = 30;
export const BOSS_SPEED = 0.8;
export const BOSS_ATTACK_COOLDOWN = 2500;

export const BELL_RADIUS = 12;
export const BELL_SPEED = 6;
export const BELL_COLOR = '#eab308'; // Yellow 500 (Brass)
export const BELL_DURATION = 3000; // 3 seconds

export const SNOWBALL_RADIUS = 5;
export const SNOWBALL_COLOR = '#e2e8f0'; // Slate 200
export const SNOWBALL_SPEED = 7;
export const SNOWBALL_COOLDOWN = 400; // ms

export const SCORE_PER_KILL = 100;
export const SCORE_BOSS_KILL = 5000;

// Base kills needed for Level 1. Increases by 5 each level.
export const BASE_KILLS_NEEDED = 10; 
export const KILLS_INCREASE_PER_LEVEL = 5;

// Obstacle Colors for identification
export const OBS_TREE_COLOR = '#166534'; // Green 800
export const OBS_ROCK_COLOR = '#64748b'; // Slate 500
export const OBS_SNOW_COLOR = '#f8fafc'; // Slate 50