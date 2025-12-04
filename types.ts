
export interface Vector2D {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  pos: Vector2D;
  radius: number;
  color: string;
  velocity: Vector2D;
}

export interface Player extends Entity {
  hp: number;
  maxHp: number;
  isDragging: boolean;
  lastHitTime?: number; // For invulnerability frames and damage flash
}

export type EnemyType = 'snowman' | 'bad_kid' | 'reindeer' | 'boss_bells' | 'abominable';

export interface Enemy extends Entity {
  hp: number;
  maxHp: number;
  speed: number;
  type: EnemyType;
  lastShotTime: number; 
  lastTeleportTime?: number; // For Reindeer
  lastActionTime?: number; // For generic actions (e.g., Poop)
  lastDodgeTime?: number; // For Yeti dodge cooldown
  lastVoiceLineTime?: number; // For Boss Ho Ho Ho
  attackRange: number;
  movementOffset?: Vector2D; // For Bad Kid jitter
}

export interface Projectile extends Entity {
  damage: number;
  fromPlayer: boolean;
  isLaser?: boolean; // Fast, glowing projectile
  bounces?: boolean; // For boss bells
  isHazard?: boolean; // Stationary hazard (Poop)
  createdAt: number; // For tracking duration
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
}

export interface LevelConfig {
  levelNumber: number;
  themeName: string;
  description: string;
  obstacles: Obstacle[];
  enemySpawnRate: number; // ms between spawns
  enemySpeedMultiplier: number;
  bossMessage?: string;
  enemyComposition: 'mixed' | 'rush' | 'range' | 'chaos';
  isBossLevel: boolean;
}

export type PowerUpType = 'RAPID_FIRE' | 'TRIPLE_SHOT' | 'VITALITY' | 'HELPER_RANGE' | 'HELPER_MELEE';

export interface PowerUpItem {
  id: string;
  x: number;
  y: number;
  type: PowerUpType;
  createdAt: number;
}

export interface Helper extends Entity {
  type: 'RANGE' | 'MELEE';
  hp: number;
  maxHp: number;
  lastActionTime: number;
  targetId?: string;
}

export enum GameStatus {
  MENU = 'MENU',
  LOADING_LEVEL = 'LOADING_LEVEL',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  level: number;
  date: string;
}
