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
}

export type EnemyType = 'snowman' | 'bad_kid' | 'reindeer' | 'boss_bells';

export interface Enemy extends Entity {
  hp: number;
  maxHp: number;
  speed: number;
  type: EnemyType;
  lastShotTime: number; 
  lastTeleportTime?: number; // For Reindeer
  attackRange: number;
}

export interface Projectile extends Entity {
  damage: number;
  fromPlayer: boolean;
  isLaser?: boolean; // Fast, glowing projectile
  bounces?: boolean; // For boss bells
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

export enum GameStatus {
  MENU = 'MENU',
  LOADING_LEVEL = 'LOADING_LEVEL',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}