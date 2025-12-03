import React, { useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameStatus, LevelConfig } from './types';
import { generateLevel, getGameOverMessage } from './services/geminiService';
import { initAudio, playSound } from './services/soundService';
import { Play, RotateCcw, Heart, Snowflake, Skull } from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, BASE_KILLS_NEEDED, KILLS_INCREASE_PER_LEVEL } from './constants';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [levelConfig, setLevelConfig] = useState<LevelConfig | null>(null);
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(3);
  const [loadingText, setLoadingText] = useState("Preparing Snowballs...");
  const [gameOverMsg, setGameOverMsg] = useState("");

  const startGame = async () => {
    initAudio(); // Initialize Web Audio API on first user interaction
    setScore(0);
    setCurrentLevel(1);
    loadLevel(1);
  };

  const loadLevel = async (level: number) => {
    setStatus(GameStatus.LOADING_LEVEL);
    setLoadingText(`Scouting Level ${level}...`);
    
    try {
      const config = await generateLevel(level);
      setLevelConfig(config);
      setLoadingText("Ready!");
      setTimeout(() => setStatus(GameStatus.PLAYING), 1000);
    } catch (err) {
      console.error("Failed to load level", err);
      setLoadingText("Snowstorm interference. Retrying...");
    }
  };

  const handleGameOver = async (finalScore: number) => {
    setStatus(GameStatus.GAME_OVER);
    const msg = await getGameOverMessage(finalScore, currentLevel);
    setGameOverMsg(msg);
  };

  const handleLevelComplete = (levelScore: number) => {
    playSound('jingle_bells');
    // Keep the score, increment level
    const nextLevel = currentLevel + 1;
    setCurrentLevel(nextLevel);
    loadLevel(nextLevel);
  };

  const handleRestart = () => {
    startGame();
  };

  // Render Helpers
  const renderHeart = (index: number) => (
    <Heart 
      key={index} 
      className={`w-8 h-8 ${index < hp ? 'text-red-500 fill-red-500' : 'text-slate-300'}`} 
    />
  );
  
  const killsNeeded = BASE_KILLS_NEEDED + (currentLevel - 1) * KILLS_INCREASE_PER_LEVEL;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 to-white flex flex-col items-center justify-center font-sans select-none">
      
      {/* Header UI */}
      <div className="w-[800px] flex justify-between items-center mb-4 p-4 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-sky-100">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <Snowflake className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Snowball Showdown</h1>
            <p className="text-sm text-slate-500">Level {currentLevel}: {levelConfig?.themeName || "Unknown"}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
           {Array.from({ length: 3 }).map((_, i) => renderHeart(i))}
        </div>

        <div className="text-right">
          <div className="text-2xl font-black text-slate-800">{score.toLocaleString()}</div>
          {levelConfig?.isBossLevel ? (
             <div className="text-xs font-bold text-red-500 uppercase tracking-wider animate-pulse">DEFEAT THE BOSS</div>
          ) : (
             <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Goal: {killsNeeded} Kills</div>
          )}
        </div>
      </div>

      {/* Game Container */}
      <div className="relative" style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}>
        <GameCanvas 
          status={status}
          levelConfig={levelConfig}
          onGameOver={handleGameOver}
          onLevelComplete={handleLevelComplete}
          onScoreUpdate={setScore}
          onHealthUpdate={setHp}
        />

        {/* Menu Overlay */}
        {status === GameStatus.MENU && (
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center text-white z-10">
            <h1 className="text-6xl font-black mb-4 drop-shadow-lg text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-white">
              SNOWBALL SHOWDOWN
            </h1>
            <p className="mb-8 text-xl text-sky-100 max-w-md text-center leading-relaxed">
              Drag the kid to dodge. <br/>
              Watch out for Bad Kids and Reindeer!<br/>
              <span className="text-sm opacity-75">(Powered by Gemini AI Levels)</span>
            </p>
            <button 
              onClick={startGame}
              className="group flex items-center gap-3 bg-blue-500 hover:bg-blue-400 text-white px-8 py-4 rounded-full font-bold text-xl transition-all shadow-xl hover:scale-105 active:scale-95"
            >
              <Play className="w-6 h-6 fill-current" />
              Start Fight
            </button>
          </div>
        )}

        {/* Loading Overlay */}
        {status === GameStatus.LOADING_LEVEL && (
          <div className="absolute inset-0 bg-sky-900/80 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center text-white z-10">
             <Snowflake className="w-16 h-16 animate-spin mb-6 text-sky-300" />
             <h2 className="text-3xl font-bold mb-2">{loadingText}</h2>
             {levelConfig?.description && (
                <p className="text-sky-200 italic mt-4 max-w-lg text-center px-8">"{levelConfig.description}"</p>
             )}
             {levelConfig?.bossMessage && (
                <div className="mt-6 bg-white/10 p-4 rounded-lg border border-white/20">
                  <p className="text-yellow-300 font-mono text-sm uppercase mb-1">Incoming Transmission:</p>
                  <p className="">"{levelConfig.bossMessage}"</p>
                </div>
             )}
          </div>
        )}

        {/* Game Over Overlay */}
        {status === GameStatus.GAME_OVER && (
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md rounded-xl flex flex-col items-center justify-center text-white z-10">
            <Skull className="w-20 h-20 text-slate-400 mb-4" />
            <h2 className="text-5xl font-black mb-2 text-red-400">FROZEN!</h2>
            <p className="text-2xl mb-6">Final Score: <span className="text-white font-bold">{score}</span></p>
            
            <div className="bg-slate-800 p-6 rounded-lg max-w-md text-center mb-8 border border-slate-700 shadow-xl transform rotate-1">
              <p className="text-slate-300 italic">"{gameOverMsg || 'Generating roast...'}"</p>
            </div>

            <button 
              onClick={handleRestart}
              className="flex items-center gap-2 bg-white text-slate-900 px-6 py-3 rounded-full font-bold text-lg hover:bg-sky-50 transition-colors"
            >
              <RotateCcw className="w-5 h-5" />
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-6 text-slate-500 text-sm flex gap-8">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded bg-blue-500 text-white flex items-center justify-center text-xs font-bold">1</span>
          <span>Click & Drag Player</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded bg-green-600 text-white flex items-center justify-center text-xs font-bold">2</span>
          <span>Bad Kids shoot</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded bg-amber-800 text-white flex items-center justify-center text-xs font-bold">3</span>
          <span>Reindeer Teleport!</span>
        </div>
      </div>
    </div>
  );
};

export default App;