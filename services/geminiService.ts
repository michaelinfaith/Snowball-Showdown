
import { GoogleGenAI, Type } from "@google/genai";
import { LevelConfig, Obstacle } from "../types";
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
    enemySpeedMultiplier: { type: Type.NUMBER, description: "Speed multiplier between 0.8 and 2.0" },
    bossMessage: { type: Type.STRING, description: "A taunting message from the snowmen leader." },
    enemyComposition: { type: Type.STRING, enum: ['mixed', 'rush', 'range', 'chaos'], description: "The type of enemy wave strategy." }
  },
  required: ["themeName", "description", "obstacles", "enemySpeedMultiplier", "enemyComposition"],
};

export const generateLevel = async (levelNumber: number): Promise<LevelConfig> => {
  const model = "gemini-2.5-flash";
  const isBossLevel = levelNumber % 7 === 0;
  
  let prompt = `
    Generate a layout for Level ${levelNumber} of a top-down snowball fighting game.
    The game canvas size is 800x600.
    The player starts at the center (400, 300).
    
    Rules:
    1. Generate between ${isBossLevel ? '2 and 5' : '4 and 12'} Circular Obstacles.
    2. Obstacles MUST NOT overlap with the player's start zone (keep clear radius of 150px around 400,300).
    3. Ensure obstacles stay strictly within bounds.
    4. Obstacle types must be 'tree', 'rock', or 'snow'.
    5. Provide a witty 'bossMessage'.
  `;

  if (isBossLevel) {
    prompt += `
    THIS IS A BOSS LEVEL!
    - The theme should be ominous and grand (e.g., "The Gingerbread Citadel", "Krampus's Courtyard").
    - Fewer obstacles to allow room for the boss fight.
    - Description should hype up the boss fight.
    `;
  } else {
    prompt += `
    - As the level number increases, make the layout trickier.
    - Levels > 3 should introduce 'chaos'.
    - Levels > 7 MUST start including 'Abominable Snowmen' in the enemy description implicitly by setting composition to 'chaos'.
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
    
    // Map simplified types to colors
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
    
    // Ramping difficulty for spawn rate
    // Start slow (2000ms), get faster but cap at 400ms.
    // Swarm levels might need faster spawn rates handled in GameCanvas, but here is base.
    const spawnRate = Math.max(500, 2000 - (levelNumber * 150));

    return {
      levelNumber,
      themeName: data.themeName,
      description: data.description,
      obstacles,
      enemySpawnRate: spawnRate,
      enemySpeedMultiplier: data.enemySpeedMultiplier || 1,
      bossMessage: data.bossMessage,
      enemyComposition: data.enemyComposition || 'mixed',
      isBossLevel
    };

  } catch (error) {
    console.error("Gemini Level Gen Error:", error);
    // Fallback level
    return {
      levelNumber,
      themeName: "Emergency Igloo",
      description: "The AI froze up, but the snowmen are still coming!",
      obstacles: [
        { id: 'f1', x: 150, y: 150, radius: 50, color: OBS_ROCK_COLOR },
        { id: 'f2', x: 650, y: 450, radius: 60, color: OBS_TREE_COLOR },
      ],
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
