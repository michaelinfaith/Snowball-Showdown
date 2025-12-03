import React, { useRef, useEffect, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  PLAYER_RADIUS, 
  PLAYER_COLOR, 
  ENEMY_RADIUS, 
  ENEMY_COLOR, 
  SNOWBALL_RADIUS, 
  SNOWBALL_COLOR, 
  SNOWBALL_SPEED,
  SNOWBALL_COOLDOWN,
  ENEMY_BASE_SPEED,
  BAD_KID_COLOR,
  BAD_KID_SPEED,
  BAD_KID_RANGE,
  BAD_KID_COOLDOWN,
  REINDEER_COLOR,
  REINDEER_SPEED,
  REINDEER_TELEPORT_COOLDOWN,
  REINDEER_LASER_COOLDOWN,
  REINDEER_LASER_SPEED,
  SCORE_PER_KILL,
  BASE_KILLS_NEEDED,
  KILLS_INCREASE_PER_LEVEL,
  BOSS_RADIUS,
  BOSS_COLOR,
  BOSS_HP_BASE,
  BOSS_SPEED,
  BOSS_ATTACK_COOLDOWN,
  BELL_RADIUS,
  BELL_SPEED,
  BELL_COLOR,
  BELL_DURATION,
  OBS_TREE_COLOR,
  OBS_ROCK_COLOR,
  OBS_SNOW_COLOR,
  SCORE_BOSS_KILL
} from '../constants';
import { Player, Enemy, Projectile, GameStatus, LevelConfig } from '../types';
import { playSound } from '../services/soundService';

interface GameCanvasProps {
  status: GameStatus;
  levelConfig: LevelConfig | null;
  onGameOver: (finalScore: number) => void;
  onLevelComplete: (score: number) => void;
  onScoreUpdate: (score: number) => void;
  onHealthUpdate: (hp: number) => void;
}

// Utility: Distance
function dist(x1: number, y1: number, x2: number, y2: number) {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
}

// Utility: Circle-Circle Collision
function circleCircle(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) {
  return dist(x1, y1, x2, y2) < (r1 + r2);
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  status, 
  levelConfig, 
  onGameOver, 
  onLevelComplete,
  onScoreUpdate,
  onHealthUpdate
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game State Refs
  const playerRef = useRef<Player>({
    id: 'player',
    pos: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
    radius: PLAYER_RADIUS,
    color: PLAYER_COLOR,
    velocity: { x: 0, y: 0 },
    hp: 3,
    maxHp: 3,
    isDragging: false
  });
  
  const enemiesRef = useRef<Enemy[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const scoreRef = useRef(0);
  const killsThisLevelRef = useRef(0);
  const lastShotTimeRef = useRef(0);
  const lastSpawnTimeRef = useRef(0);
  const animationFrameRef = useRef<number>(0);
  
  // Boss State Refs
  const bossRef = useRef<Enemy | null>(null);

  // Mouse state
  const mouseRef = useRef({ x: 0, y: 0, isDown: false });

  // Initialize/Reset Game
  const initGame = useCallback(() => {
    playerRef.current = {
      id: 'player',
      pos: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
      radius: PLAYER_RADIUS,
      color: PLAYER_COLOR,
      velocity: { x: 0, y: 0 },
      hp: 3,
      maxHp: 3,
      isDragging: false
    };
    enemiesRef.current = [];
    projectilesRef.current = [];
    bossRef.current = null;
    lastShotTimeRef.current = performance.now();
    lastSpawnTimeRef.current = performance.now();
    onHealthUpdate(3);
    killsThisLevelRef.current = 0;
  }, [onHealthUpdate]);

  // Effect to handle Game Status changes
  useEffect(() => {
    if (status === GameStatus.PLAYING) {
      if (enemiesRef.current.length === 0 && projectilesRef.current.length === 0 && playerRef.current.hp === 3 && !bossRef.current) {
         playerRef.current.pos = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
      }
      killsThisLevelRef.current = 0;
      bossRef.current = null; // Reset boss ref for new level
      startLoop();
    } else {
      stopLoop();
      if (status === GameStatus.LOADING_LEVEL) {
          enemiesRef.current = [];
          projectilesRef.current = [];
          bossRef.current = null;
          playerRef.current.pos = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
          playerRef.current.hp = 3; 
          onHealthUpdate(3);
      } else if (status === GameStatus.MENU) {
          scoreRef.current = 0;
      }
    }
    return () => stopLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const startLoop = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    const loop = (timestamp: number) => {
      update(timestamp);
      draw();
      animationFrameRef.current = requestAnimationFrame(loop);
    };
    animationFrameRef.current = requestAnimationFrame(loop);
  };

  const stopLoop = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
  };

  const update = (timestamp: number) => {
    if (!levelConfig) return;

    // 1. Boss Spawning (Only once per boss level)
    if (levelConfig.isBossLevel && !bossRef.current && killsThisLevelRef.current === 0) {
      // Spawn Boss
      const boss: Enemy = {
        id: 'boss',
        pos: { x: CANVAS_WIDTH / 2, y: -BOSS_RADIUS * 2 }, // Drop in from top
        velocity: { x: 0, y: 0 },
        radius: BOSS_RADIUS,
        color: BOSS_COLOR,
        hp: BOSS_HP_BASE, // Fixed 30 HP as requested
        maxHp: BOSS_HP_BASE,
        speed: BOSS_SPEED,
        type: 'boss_bells',
        lastShotTime: timestamp,
        attackRange: 1000
      };
      enemiesRef.current.push(boss);
      bossRef.current = boss;
      playSound('spawn');
    }

    // 2. Player Movement
    if (playerRef.current.isDragging) {
      const targetX = mouseRef.current.x;
      const targetY = mouseRef.current.y;
      
      let nextX = targetX;
      let nextY = targetY;

      nextX = Math.max(PLAYER_RADIUS, Math.min(CANVAS_WIDTH - PLAYER_RADIUS, nextX));
      nextY = Math.max(PLAYER_RADIUS, Math.min(CANVAS_HEIGHT - PLAYER_RADIUS, nextY));

      // Obstacle Collision
      for (const obs of levelConfig.obstacles) {
        if (circleCircle(nextX, nextY, PLAYER_RADIUS, obs.x, obs.y, obs.radius)) {
          const angle = Math.atan2(nextY - obs.y, nextX - obs.x);
          nextX = obs.x + Math.cos(angle) * (obs.radius + PLAYER_RADIUS + 1);
          nextY = obs.y + Math.sin(angle) * (obs.radius + PLAYER_RADIUS + 1);
        }
      }

      playerRef.current.pos.x = nextX;
      playerRef.current.pos.y = nextY;
    }

    // 3. Player Auto-Throw
    if (timestamp - lastShotTimeRef.current > SNOWBALL_COOLDOWN) {
      // Find nearest enemy (Prioritize Boss)
      let target: Enemy | null = null;
      if (bossRef.current) {
        target = bossRef.current;
      } else {
        let nearestDist = Infinity;
        enemiesRef.current.forEach(enemy => {
          const d = dist(playerRef.current.pos.x, playerRef.current.pos.y, enemy.pos.x, enemy.pos.y);
          if (d < nearestDist) {
            nearestDist = d;
            target = enemy;
          }
        });
      }

      if (target) {
        const t = target as Enemy;
        const angle = Math.atan2(t.pos.y - playerRef.current.pos.y, t.pos.x - playerRef.current.pos.x);
        const spread = (Math.random() - 0.5) * 0.1;
        const velX = Math.cos(angle + spread) * SNOWBALL_SPEED;
        const velY = Math.sin(angle + spread) * SNOWBALL_SPEED;

        projectilesRef.current.push({
          id: `proj-p-${timestamp}`,
          pos: { x: playerRef.current.pos.x, y: playerRef.current.pos.y },
          velocity: { x: velX, y: velY },
          radius: SNOWBALL_RADIUS,
          color: SNOWBALL_COLOR,
          damage: 1,
          fromPlayer: true,
          createdAt: timestamp
        });
        playSound('throw');
        lastShotTimeRef.current = timestamp;
      }
    }

    // 4. Spawn Minions (Disable on Boss Levels for now, or slow down)
    if (!levelConfig.isBossLevel && timestamp - lastSpawnTimeRef.current > levelConfig.enemySpawnRate) {
      const edge = Math.floor(Math.random() * 4);
      let ex = 0, ey = 0;
      switch(edge) {
        case 0: ex = Math.random() * CANVAS_WIDTH; ey = -ENEMY_RADIUS; break;
        case 1: ex = CANVAS_WIDTH + ENEMY_RADIUS; ey = Math.random() * CANVAS_HEIGHT; break;
        case 2: ex = Math.random() * CANVAS_WIDTH; ey = CANVAS_HEIGHT + ENEMY_RADIUS; break;
        case 3: ex = -ENEMY_RADIUS; ey = Math.random() * CANVAS_HEIGHT; break;
      }

      const rand = Math.random();
      let type: 'snowman' | 'bad_kid' | 'reindeer' = 'snowman';
      
      const comp = levelConfig.enemyComposition;
      
      if (comp === 'chaos') {
         if (rand > 0.8) type = 'reindeer';
         else if (rand > 0.5) type = 'bad_kid';
      } else if (comp === 'range') {
        type = rand > 0.3 ? 'bad_kid' : 'snowman';
      } else if (comp === 'mixed') {
        type = rand > 0.7 ? 'bad_kid' : 'snowman';
      }

      let speed = ENEMY_BASE_SPEED;
      let color = ENEMY_COLOR;
      if (type === 'bad_kid') { speed = BAD_KID_SPEED; color = BAD_KID_COLOR; }
      if (type === 'reindeer') { speed = REINDEER_SPEED; color = REINDEER_COLOR; }

      enemiesRef.current.push({
        id: `enemy-${timestamp}`,
        pos: { x: ex, y: ey },
        velocity: { x: 0, y: 0 },
        radius: ENEMY_RADIUS,
        color: color,
        hp: type === 'reindeer' ? 2 : 1,
        maxHp: type === 'reindeer' ? 2 : 1,
        speed: speed * levelConfig.enemySpeedMultiplier,
        type: type,
        lastShotTime: timestamp,
        lastTeleportTime: timestamp,
        attackRange: BAD_KID_RANGE
      });
      playSound('spawn');
      lastSpawnTimeRef.current = timestamp;
    }

    // 5. Update Projectiles
    for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
      const p = projectilesRef.current[i];
      
      // Update Position
      p.pos.x += p.velocity.x;
      p.pos.y += p.velocity.y;

      // Bell Bouncing Logic (for Boss Projectiles)
      if (p.bounces) {
        let bounced = false;
        // Wall Bounce
        if (p.pos.x < p.radius || p.pos.x > CANVAS_WIDTH - p.radius) {
          p.velocity.x *= -1;
          p.pos.x = Math.max(p.radius, Math.min(CANVAS_WIDTH - p.radius, p.pos.x));
          bounced = true;
        }
        if (p.pos.y < p.radius || p.pos.y > CANVAS_HEIGHT - p.radius) {
          p.velocity.y *= -1;
          p.pos.y = Math.max(p.radius, Math.min(CANVAS_HEIGHT - p.radius, p.pos.y));
          bounced = true;
        }
        
        // Duration Check
        if (timestamp - p.createdAt > BELL_DURATION) {
          projectilesRef.current.splice(i, 1);
          continue;
        }

        if (bounced) playSound('bounce');
      } else {
        // Normal Projectile Bounds Check
        if (p.pos.x < 0 || p.pos.x > CANVAS_WIDTH || p.pos.y < 0 || p.pos.y > CANVAS_HEIGHT) {
          projectilesRef.current.splice(i, 1);
          continue;
        }
      }

      // Obstacle Collision
      let hitObs = false;
      for (const obs of levelConfig.obstacles) {
        if (circleCircle(p.pos.x, p.pos.y, p.radius, obs.x, obs.y, obs.radius)) {
          if (p.bounces) {
            // Reflect off obstacle
            const normalAngle = Math.atan2(p.pos.y - obs.y, p.pos.x - obs.x);
            // Simple reflection: reverse velocity based on normal approximately? 
            // Better: just reverse fully for simplicity or reflect vector
            // Let's just bounce away from center
            const speed = Math.sqrt(p.velocity.x ** 2 + p.velocity.y ** 2);
            p.velocity.x = Math.cos(normalAngle) * speed;
            p.velocity.y = Math.sin(normalAngle) * speed;
            p.pos.x += p.velocity.x; // nudge out
            p.pos.y += p.velocity.y;
            playSound('bounce');
          } else {
            projectilesRef.current.splice(i, 1);
          }
          hitObs = true;
          break;
        }
      }
      if (hitObs && !p.bounces) continue;

      // Entity Collision
      if (p.fromPlayer) {
        let hitEnemy = false;
        for (let j = enemiesRef.current.length - 1; j >= 0; j--) {
          const e = enemiesRef.current[j];
          if (dist(p.pos.x, p.pos.y, e.pos.x, e.pos.y) < p.radius + e.radius) {
            projectilesRef.current.splice(i, 1);
            e.hp -= 1;
            
            if (e.hp <= 0) {
              enemiesRef.current.splice(j, 1);
              if (e.type === 'boss_bells') {
                 scoreRef.current += SCORE_BOSS_KILL;
                 bossRef.current = null;
              } else {
                 scoreRef.current += SCORE_PER_KILL;
                 killsThisLevelRef.current += 1;
              }
              onScoreUpdate(scoreRef.current);
            }
            playSound('hit_enemy');
            hitEnemy = true;
            break;
          }
        }
        if (hitEnemy) continue;
      } else {
        // Enemy Projectile hits Player
        if (dist(p.pos.x, p.pos.y, playerRef.current.pos.x, playerRef.current.pos.y) < p.radius + playerRef.current.radius) {
          if (!p.bounces) projectilesRef.current.splice(i, 1); // Bells go through player (or maybe not? "widthstand damage") - let's keep bouncing but deal damage once per hit frame (too harsh). Remove bell on hit? User said "bounce for 3 seconds". Usually this means they persist.
          // To prevent instakill from persistent projectile, we need invincibility frames or remove it. 
          // Let's remove the bell on hit to be fair to the kid.
          if (p.bounces) projectilesRef.current.splice(i, 1); 
          else projectilesRef.current.splice(i, 1);

          playerRef.current.hp -= 1;
          onHealthUpdate(playerRef.current.hp);
          playSound('hit_player');
          
          if (playerRef.current.hp <= 0) {
            playSound('game_over');
            onGameOver(scoreRef.current);
            return;
          }
        }
      }
    }

    // 6. Update Enemies
    for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
      const e = enemiesRef.current[i];
      const dToPlayer = dist(e.pos.x, e.pos.y, playerRef.current.pos.x, playerRef.current.pos.y);

      // --- Boss Behavior ---
      if (e.type === 'boss_bells') {
         // Move towards center-ish or player slowly
         const targetPos = playerRef.current.pos;
         const angle = Math.atan2(targetPos.y - e.pos.y, targetPos.x - e.pos.x);
         e.pos.x += Math.cos(angle) * e.speed;
         e.pos.y += Math.sin(angle) * e.speed;

         // Attack
         if (timestamp - e.lastShotTime > BOSS_ATTACK_COOLDOWN) {
            // Spread of 3 bells
            const baseAngle = Math.atan2(playerRef.current.pos.y - e.pos.y, playerRef.current.pos.x - e.pos.x);
            for (let k = -1; k <= 1; k++) {
               const fireAngle = baseAngle + (k * 0.3);
               projectilesRef.current.push({
                 id: `bell-${timestamp}-${k}`,
                 pos: { x: e.pos.x, y: e.pos.y },
                 velocity: { x: Math.cos(fireAngle) * BELL_SPEED, y: Math.sin(fireAngle) * BELL_SPEED },
                 radius: BELL_RADIUS,
                 color: BELL_COLOR,
                 damage: 1,
                 fromPlayer: false,
                 bounces: true,
                 createdAt: timestamp
               });
            }
            playSound('throw');
            e.lastShotTime = timestamp;
         }
      } 
      // --- Reindeer Logic ---
      else if (e.type === 'reindeer') {
        if (timestamp - (e.lastTeleportTime || 0) > REINDEER_TELEPORT_COOLDOWN) {
          // Teleport logic...
           let attempts = 0;
           while (attempts < 10) {
            const tx = Math.random() * (CANVAS_WIDTH - 100) + 50;
            const ty = Math.random() * (CANVAS_HEIGHT - 100) + 50;
            let valid = true;
            if (dist(tx, ty, playerRef.current.pos.x, playerRef.current.pos.y) < 200) valid = false;
            for (const obs of levelConfig.obstacles) {
              if (circleCircle(tx, ty, e.radius, obs.x, obs.y, obs.radius)) valid = false;
            }
            if (valid) {
              e.pos.x = tx; e.pos.y = ty;
              playSound('teleport');
              e.lastTeleportTime = timestamp;
              break;
            }
            attempts++;
           }
        }
        if (timestamp - e.lastShotTime > REINDEER_LASER_COOLDOWN) {
            const shotAngle = Math.atan2(playerRef.current.pos.y - e.pos.y, playerRef.current.pos.x - e.pos.x);
            projectilesRef.current.push({
              id: `laser-${e.id}-${timestamp}`,
              pos: { x: e.pos.x, y: e.pos.y },
              velocity: { x: Math.cos(shotAngle) * REINDEER_LASER_SPEED, y: Math.sin(shotAngle) * REINDEER_LASER_SPEED },
              radius: 3,
              color: '#ef4444',
              damage: 1,
              fromPlayer: false,
              isLaser: true,
              createdAt: timestamp
            });
            playSound('laser');
            e.lastShotTime = timestamp;
        }
      }

      // --- Movement Steering (Common) ---
      if (e.type !== 'boss_bells') {
          // Basic movement (Seek, Strafe) - Reusing existing logic slightly modified
          let moveX = 0, moveY = 0;
          const angle = Math.atan2(playerRef.current.pos.y - e.pos.y, playerRef.current.pos.x - e.pos.x);
          
          if (e.type === 'bad_kid' && dToPlayer < e.attackRange) {
            moveX = Math.cos(angle + Math.PI/2) * e.speed * 0.5;
            moveY = Math.sin(angle + Math.PI/2) * e.speed * 0.5;
          } else if (e.type !== 'reindeer') { // Reindeer moves differently or same? Assuming seek for now if not teleporting
             moveX = Math.cos(angle) * e.speed;
             moveY = Math.sin(angle) * e.speed;
          } else {
             moveX = Math.cos(angle) * e.speed;
             moveY = Math.sin(angle) * e.speed;
          }

          // Obstacle Avoidance
          for (const obs of levelConfig.obstacles) {
            const d = dist(e.pos.x, e.pos.y, obs.x, obs.y);
            const avoidDist = obs.radius + e.radius + 40;
            if (d < avoidDist) {
               const force = (avoidDist - d) / avoidDist;
               moveX += (e.pos.x - obs.x)/d * force * 3;
               moveY += (e.pos.y - obs.y)/d * force * 3;
            }
          }
          // Separation
          enemiesRef.current.forEach((other, idx) => {
            if (i !== idx && other.type !== 'boss_bells') {
              const d = dist(e.pos.x, e.pos.y, other.pos.x, other.pos.y);
              if (d < e.radius * 2) {
                 moveX += (e.pos.x - other.pos.x) * 0.05;
                 moveY += (e.pos.y - other.pos.y) * 0.05;
              }
            }
          });

          // Apply velocity limit
          const ts = Math.sqrt(moveX*moveX + moveY*moveY);
          if (ts > e.speed) { moveX = (moveX/ts)*e.speed; moveY = (moveY/ts)*e.speed; }
          
          let nextX = e.pos.x + moveX;
          let nextY = e.pos.y + moveY;
          
          // Obstacle Slide
          for (const obs of levelConfig.obstacles) {
            if (circleCircle(nextX, nextY, e.radius, obs.x, obs.y, obs.radius)) {
               const d = dist(nextX, nextY, obs.x, obs.y);
               const overlap = (e.radius + obs.radius) - d;
               if (d > 0) {
                 nextX += ((nextX - obs.x)/d) * overlap;
                 nextY += ((nextY - obs.y)/d) * overlap;
               }
            }
          }
          e.pos.x = nextX; e.pos.y = nextY;

          // Bad Kid Shoot
          if (e.type === 'bad_kid') {
            if (dToPlayer < e.attackRange + 50 && timestamp - e.lastShotTime > BAD_KID_COOLDOWN) {
                const shotAngle = Math.atan2(playerRef.current.pos.y - e.pos.y, playerRef.current.pos.x - e.pos.x);
                projectilesRef.current.push({
                  id: `proj-e-${e.id}-${timestamp}`,
                  pos: { x: e.pos.x, y: e.pos.y },
                  velocity: { x: Math.cos(shotAngle) * SNOWBALL_SPEED * 0.8, y: Math.sin(shotAngle) * SNOWBALL_SPEED * 0.8 },
                  radius: SNOWBALL_RADIUS,
                  color: '#fecaca',
                  damage: 1,
                  fromPlayer: false,
                  createdAt: timestamp
                });
                playSound('throw');
                e.lastShotTime = timestamp;
            }
          }
      }

      // Player Collision (Melee)
      if (dist(e.pos.x, e.pos.y, playerRef.current.pos.x, playerRef.current.pos.y) < e.radius + playerRef.current.radius) {
        if (e.type !== 'boss_bells') {
           enemiesRef.current.splice(i, 1);
        }
        playerRef.current.hp -= 1;
        onHealthUpdate(playerRef.current.hp);
        playSound('hit_player');
        
        if (playerRef.current.hp <= 0) {
          playSound('game_over');
          onGameOver(scoreRef.current);
          return;
        }
      }
    }

    // Check Win Condition
    if (levelConfig.isBossLevel) {
       // Win if boss is defeated (bossRef becomes null and removed from array)
       // We check enemies array just to be sure
       const hasBoss = enemiesRef.current.some(e => e.type === 'boss_bells');
       if (!hasBoss && bossRef.current === null && enemiesRef.current.length === 0) { // Clean sweep
           onLevelComplete(scoreRef.current);
       }
    } else {
        // Normal Win
        const killsNeeded = BASE_KILLS_NEEDED + (levelConfig.levelNumber - 1) * KILLS_INCREASE_PER_LEVEL;
        if (killsThisLevelRef.current >= killsNeeded) {
            onLevelComplete(scoreRef.current);
        }
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !levelConfig) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw Safe Zone / Arena Center
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.05)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 150, 0, Math.PI * 2);
    ctx.stroke();

    // Draw Obstacles (Trees, Snow, Rocks)
    levelConfig.obstacles.forEach(obs => {
      // Shadow for all
      ctx.beginPath();
      ctx.ellipse(obs.x, obs.y + obs.radius * 0.8, obs.radius, obs.radius * 0.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      ctx.fill();

      if (obs.color === OBS_TREE_COLOR) {
        // Draw Pine Tree (Triangle-ish)
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y - obs.radius);
        ctx.lineTo(obs.x + obs.radius, obs.y + obs.radius);
        ctx.lineTo(obs.x - obs.radius, obs.y + obs.radius);
        ctx.fill();
        // Inner detail
        ctx.beginPath();
        ctx.moveTo(obs.x, obs.y - obs.radius * 0.5);
        ctx.lineTo(obs.x + obs.radius * 0.8, obs.y + obs.radius * 0.8);
        ctx.lineTo(obs.x - obs.radius * 0.8, obs.y + obs.radius * 0.8);
        ctx.fillStyle = '#14532d'; // darker
        ctx.fill();
      } else if (obs.color === OBS_SNOW_COLOR) {
        // Draw Snow Mound (Lumpy)
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI*2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0'; // slight shadow
        ctx.beginPath();
        ctx.arc(obs.x - 10, obs.y - 10, obs.radius * 0.5, 0, Math.PI*2);
        ctx.fill();
      } else {
        // Rock (Default Circle with texture)
        ctx.fillStyle = obs.color;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI*2);
        ctx.fill();
        // Shine
        ctx.beginPath();
        ctx.arc(obs.x - obs.radius*0.3, obs.y - obs.radius*0.3, obs.radius * 0.2, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fill();
      }
    });

    // Draw Projectiles
    projectilesRef.current.forEach(p => {
      ctx.beginPath();
      if (p.isLaser) {
         ctx.strokeStyle = p.color;
         ctx.lineWidth = 3;
         ctx.moveTo(p.pos.x, p.pos.y);
         ctx.lineTo(p.pos.x - p.velocity.x * 2, p.pos.y - p.velocity.y * 2); 
         ctx.stroke();
      } else {
         ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
         ctx.fillStyle = p.color;
         ctx.fill();
         if (p.bounces) {
            // Shiny Brass Bell Look
            ctx.strokeStyle = '#b45309';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(p.pos.x - 3, p.pos.y - 3, 2, 0, Math.PI*2);
            ctx.fill();
         }
      }
    });

    // Draw Enemies
    enemiesRef.current.forEach(e => {
      if (e.type === 'boss_bells') {
         // BOSS RENDER
         // Body
         ctx.beginPath();
         ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI*2);
         ctx.fillStyle = e.color; // Red coat
         ctx.fill();
         // Beard
         ctx.fillStyle = 'white';
         ctx.beginPath();
         ctx.arc(e.pos.x, e.pos.y + 10, e.radius * 0.6, 0, Math.PI);
         ctx.fill();
         // Belt
         ctx.fillStyle = 'black';
         ctx.fillRect(e.pos.x - e.radius, e.pos.y, e.radius * 2, 10);
         // Gold buckle
         ctx.fillStyle = 'gold';
         ctx.fillRect(e.pos.x - 8, e.pos.y, 16, 10);

         // Boss HP Bar (Above Head)
         const hpPct = e.hp / e.maxHp;
         ctx.fillStyle = 'black';
         ctx.fillRect(e.pos.x - 30, e.pos.y - e.radius - 20, 60, 8);
         ctx.fillStyle = '#ef4444';
         ctx.fillRect(e.pos.x - 29, e.pos.y - e.radius - 19, 58 * hpPct, 6);

      } else if (e.type === 'reindeer') {
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = e.color;
        ctx.fill();
        // Antlers
        ctx.strokeStyle = '#5d4037';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(e.pos.x - 5, e.pos.y - 10);
        ctx.lineTo(e.pos.x - 12, e.pos.y - 20);
        ctx.moveTo(e.pos.x + 5, e.pos.y - 10);
        ctx.lineTo(e.pos.x + 12, e.pos.y - 20);
        ctx.stroke();
        // Red nose
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y + 2, 3, 0, Math.PI * 2);
        ctx.fill();

      } else if (e.type === 'snowman') {
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = e.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y - e.radius * 0.8, e.radius * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = e.color;
        ctx.fill();
        ctx.fillStyle = '#f97316'; // Carrot
        ctx.beginPath();
        ctx.moveTo(e.pos.x, e.pos.y - e.radius * 0.8 + 2);
        ctx.lineTo(e.pos.x + 8, e.pos.y - e.radius * 0.8 + 4);
        ctx.lineTo(e.pos.x, e.pos.y - e.radius * 0.8 + 6);
        ctx.fill();

      } else {
        // Bad Kid
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y, e.radius, 0, Math.PI * 2);
        ctx.fillStyle = e.color; 
        ctx.fill();
        ctx.strokeStyle = '#ef4444'; // Scarf
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(e.pos.x - 5, e.pos.y + 5);
        ctx.lineTo(e.pos.x + 5, e.pos.y + 5);
        ctx.stroke();
        ctx.fillStyle = '#1e293b'; // Hat
        ctx.beginPath();
        ctx.arc(e.pos.x, e.pos.y - 5, e.radius * 0.8, Math.PI, 0);
        ctx.fill();
      }
    });

    // Draw Player
    const p = playerRef.current;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(p.pos.x, p.pos.y + p.radius, p.radius, p.radius * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    
    ctx.fillStyle = '#ef4444'; // Hat
    ctx.beginPath();
    ctx.arc(p.pos.x, p.pos.y - 5, p.radius, Math.PI, 0);
    ctx.fill();
    ctx.beginPath(); // Pom pom
    ctx.arc(p.pos.x, p.pos.y - p.radius - 2, 4, 0, Math.PI*2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    if (p.isDragging) {
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(p.pos.x, p.pos.y);
      ctx.lineTo(mouseRef.current.x, mouseRef.current.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Top UI for Boss Level
    if (levelConfig.isBossLevel && bossRef.current) {
        ctx.font = 'bold 24px sans-serif';
        ctx.fillStyle = '#ef4444';
        ctx.textAlign = 'center';
        ctx.fillText("BOSS FIGHT!", CANVAS_WIDTH / 2, 40);
        
        // Big Health Bar
        const barWidth = 400;
        const barHeight = 20;
        const x = CANVAS_WIDTH / 2 - barWidth / 2;
        const y = 50;
        
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x, y, barWidth, barHeight);
        
        const hpPct = Math.max(0, bossRef.current.hp / bossRef.current.maxHp);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(x + 2, y + 2, (barWidth - 4) * hpPct, barHeight - 4);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    if (dist(x, y, playerRef.current.pos.x, playerRef.current.pos.y) < PLAYER_RADIUS * 3) {
      playerRef.current.isDragging = true;
      mouseRef.current = { x, y, isDown: true };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    mouseRef.current = { x, y, isDown: mouseRef.current.isDown };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    playerRef.current.isDragging = false;
    mouseRef.current.isDown = false;
  };

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="rounded-xl shadow-2xl bg-slate-100 cursor-crosshair border-4 border-slate-200 touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    />
  );
};

export default GameCanvas;