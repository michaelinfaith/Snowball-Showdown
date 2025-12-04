
import { GoogleGenAI, Type } from "@google/genai";
import { LevelConfig, Obstacle, IcePatch } from "../types";
import { OBS_TREE_COLOR, OBS_ROCK_COLOR, OBS_SNOW_COLOR } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Schema for structured JSON output
const levelSchema = {
  type: Type.OBJECT,
  properties: {
    themeName: { type: Type.STRING, description: "A creative winter-themed name for the level." },
    description: { type: Type.STRING, description: "A short, funny description of the battlefield." },
    obstacles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.NUMBER, description: "X center coordinate (0-800)" },
          y: { type: Type.NUMBER, description: "Y center coordinate (0-600)" },
          radius: { type: Type.NUMBER, description: "Radius of the circular obstacle (20-80)" },
          type: { type: Type.STRING, enum: ['tree', 'rock', 'snow'], description: "Type of obstacle" }
        },
        required: ["x", "y", "radius", "type"],
      },
    },
    icePatches: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          radiusX: { type: Type.NUMBER, description: "Width radius of ice patch" },
          radiusY: { type: Type.NUMBER, description: "Height radius of ice patch" },
          rotation: { type: Type.NUMBER, description: "Rotation in radians" }
        },
        required: ["x", "y", "radiusX", "radiusY", "rotation"]
      }
    },
    enemySpeedMultiplier: { type: Type.NUMBER, description: "Speed multiplier between 0.8 and 2.0" },
    bossMessage: { type: Type.STRING, description: "A taunting message from the snowmen leader." },
    enemyComposition: { type: Type.STRING, enum: ['mixed', 'rush', 'range', 'chaos'], description: "The type of enemy wave strategy." }
  },
  required: ["themeName", "description", "obstacles", "enemySpeedMultiplier", "enemyComposition"],
};

export const generateLevel = async (levelNumber: number, offensivePowerupCount: number = 0): Promise<LevelConfig> => {
  const model = "gemini-2.5-flash";
  const isBossLevel = levelNumber % 7 === 0;
  
  // Difficulty dampening
  let difficultyContext = "";
  if (levelNumber === 8 || levelNumber === 9 || levelNumber === 10) {
      difficultyContext = "RESET DIFFICULTY! This is the start of a new act. Enemies should be slower and fewer.";
  } else if (levelNumber === 15 || levelNumber === 16) {
      difficultyContext = "RESET DIFFICULTY! New act began. Reset speed multiplier to 1.0.";
  }

  let prompt = `
    Generate a layout for Level ${levelNumber} of a top-down snowball fighting game.
    The game canvas size is 800x600.
    The player starts at the center (400, 300).
    ${difficultyContext}
    
    Rules:
    1. Generate between ${isBossLevel ? '2 and 5' : '6 and 14'} Circular Obstacles.
    2. Generate between 1 and 4 Ice Patches (slippery zones).
    3. Obstacles MUST NOT overlap with the player's start zone (keep clear radius of 150px around 400,300).
    4. Ensure obstacles stay strictly within bounds.
    5. Obstacle types must be 'tree', 'rock', or 'snow'.
    6. Provide a witty 'bossMessage'.
  `;

  if (isBossLevel) {
    if (levelNumber === 14) {
       prompt += `
       THIS IS A LEVEL 14 BOSS LEVEL!
       - The theme is "Santa's Workshop Gone Wrong".
       - The Boss is an EVIL ELF.
       - Description: "The Elf Foreman is here to cancel your Christmas."
       `;
    } else if (levelNumber === 21) {
        prompt += `
        THIS IS A LEVEL 21 BOSS LEVEL!
        - The theme is "Candy Kingdom".
        - The Boss is a GIANT MUTANT CHEWING GUM.
        - Description: "It sticks to everything!"
        `;
    } else if (levelNumber === 28) {
        prompt += `
        THIS IS A LEVEL 28 BOSS LEVEL!
        - The theme is "Silent Night".
        - The Boss is EVIL SANTA on a Sleigh.
        - Description: "He sees you when you're sleeping..."
        `;
    } else {
       prompt += `
       THIS IS A BOSS LEVEL!
       - The theme should be ominous and grand.
       - Fewer obstacles to allow room for the boss fight.
       `;
    }
  } else {
    prompt += `
    - As the level number increases, make the layout trickier.
    - Levels > 3 should introduce 'chaos'.
    - Levels > 7 MUST start including 'Yetis' (instead of Abominable Snowmen).
    - Levels > 10 MUST start including 'Evil Narwhals'.
    - Increase enemy aggression and density.
    `;
  }

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: levelSchema,
        systemInstruction: "You are a mischievous Game Master AI for a winter snowball game.",
      },
    });

    const data = JSON.parse(response.text);
    
    const obstacles: Obstacle[] = data.obstacles.map((obs: any, index: number) => {
      let color = OBS_ROCK_COLOR;
      if (obs.type === 'tree') color = OBS_TREE_COLOR;
      if (obs.type === 'snow') color = OBS_SNOW_COLOR;
      
      return {
        x: obs.x,
        y: obs.y,
        radius: obs.radius,
        color: color,
        id: `obs-${index}`
      };
    });

    const icePatches: IcePatch[] = (data.icePatches || []).map((ice: any, index: number) => ({
        id: `ice-${index}`,
        x: ice.x,
        y: ice.y,
        radiusX: ice.radiusX,
        radiusY: ice.radiusY,
        rotation: ice.rotation
    }));
    
    // Ramping difficulty logic
    let adjustedLevel = levelNumber;
    // Reset counters for difficulty formula after bosses
    if (levelNumber > 7) adjustedLevel = levelNumber - 4;
    if (levelNumber > 14) adjustedLevel = levelNumber - 8;

    // Spawn rate decreases (gets faster) as level increases.
    // Base decrease
    let spawnRate = Math.max(400, 1800 - (adjustedLevel * 120));
    
    // Ramping up significantly after level 10 (faster spawns)
    if (levelNumber > 10) {
        spawnRate = Math.max(250, spawnRate * 0.6); // Reduced interval for more mobs
    }
    
    // Difficulty Scaling based on Powerups
    // If player has > 5 offensive/utility powerups, increase spawn rate
    const extraPowerups = Math.max(0, offensivePowerupCount - 5);
    if (extraPowerups > 0) {
        // e.g. 2 extra powerups (7 total) => 0.9^2 = 0.81 multiplier to interval
        const powerupMult = Math.pow(0.9, extraPowerups);
        spawnRate = Math.max(150, spawnRate * powerupMult);
    }

    let speedMult = data.enemySpeedMultiplier || 1;
    if (levelNumber === 8 || levelNumber === 9 || levelNumber === 15) {
        speedMult = Math.min(speedMult, 1.1);
    }

    return {
      levelNumber,
      themeName: data.themeName,
      description: data.description,
      obstacles,
      icePatches,
      enemySpawnRate: spawnRate,
      enemySpeedMultiplier: speedMult,
      bossMessage: data.bossMessage,
      enemyComposition: data.enemyComposition || 'mixed',
      isBossLevel
    };

  } catch (error) {
    console.error("Gemini Level Gen Error:", error);
    return {
      levelNumber,
      themeName: "Emergency Igloo",
      description: "The AI froze up, but the snowmen are still coming!",
      obstacles: [
        { id: 'f1', x: 150, y: 150, radius: 50, color: OBS_ROCK_COLOR },
        { id: 'f2', x: 650, y: 450, radius: 60, color: OBS_TREE_COLOR },
      ],
      icePatches: [],
      enemySpawnRate: 1500,
      enemySpeedMultiplier: 1,
      bossMessage: "404 Snowman Found.",
      enemyComposition: 'mixed',
      isBossLevel: false
    };
  }
};

export const getGameOverMessage = async (score: number, level: number): Promise<string> => {
   try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `The player died on Level ${level} with a score of ${score}. Give a short, funny, 1-sentence roast or encouragement.`,
    });
    return response.text;
  } catch (e) {
    return "You got iced! Try again.";
  }
}
