
import React, { useState, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameStatus, LevelConfig, PowerUpType, LeaderboardEntry } from './types';
import { generateLevel, getGameOverMessage } from './services/geminiService';
import { initAudio, playSound, startMusic, stopMusic } from './services/soundService';
import { Play, RotateCcw, Heart, Snowflake, Skull, FastForward, Music, VolumeX, Zap, Trophy } from 'lucide-react';
import { CANVAS_HEIGHT, CANVAS_WIDTH, BASE_KILLS_NEEDED, KILLS_INCREASE_PER_LEVEL } from './constants';

const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.MENU);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [levelConfig, setLevelConfig] = useState<LevelConfig | null>(null);
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(3);
  const [maxHp, setMaxHp] = useState(3);
  const [loadingText, setLoadingText] = useState("Preparing Snowballs...");
  const [gameOverMsg, setGameOverMsg] = useState("");
  const [scale, setScale] = useState(1);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [powerups, setPowerups] = useState<PowerUpType[]>([]);
  
  // Leaderboard State
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [playerName, setPlayerName] = useState("");
  const [showLeaderboardInput, setShowLeaderboardInput] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const maxWidth = window.innerWidth - 32;
      const maxHeight = window.innerHeight - 100;
      
      const scaleX = maxWidth / CANVAS_WIDTH;
      const scaleY = maxHeight / CANVAS_HEIGHT;
      
      const newScale = Math.min(scaleX, scaleY, 1);
      setScale(Math.max(newScale, 0.4));
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    
    // Load Leaderboard
    const saved = localStorage.getItem('snowball_leaderboard');
    if (saved) {
      setLeaderboard(JSON.parse(saved));
    }

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (status === GameStatus.PLAYING && musicEnabled) {
      startMusic();
    } else {
      stopMusic();
    }
  }, [status, musicEnabled]);

  const startGame = async () => {
    initAudio();
    setScore(0);
    setCurrentLevel(1);
    setPowerups([]);
    setMaxHp(3);
    setMusicEnabled(true);
    setShowLeaderboardInput(false);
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
    
    // Check if high score
    const lowestTopScore = leaderboard.length < 5 ? 0 : leaderboard[leaderboard.length - 1].score;
    if (finalScore > lowestTopScore) {
       setShowLeaderboardInput(true);
    }

    const msg = await getGameOverMessage(finalScore, currentLevel);
    setGameOverMsg(msg);
  };

  const submitScore = () => {
    if (!playerName.trim()) return;
    
    const newEntry: LeaderboardEntry = {
      name: playerName.trim().substring(0, 10),
      score: score,
      level: currentLevel,
      date: new Date().toISOString()
    };
    
    const newBoard = [...leaderboard, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
      
    setLeaderboard(newBoard);
    localStorage.setItem('snowball_leaderboard', JSON.stringify(newBoard));
    setShowLeaderboardInput(false);
  };

  const handleLevelComplete = (levelScore: number) => {
    playSound('jingle_bells');
    
    // Check for powerup grant
    if (currentLevel % 7 === 0) {
       // Boss beaten
       let newPower: PowerUpType | null = null;
       if (!powerups.includes('RAPID_FIRE')) newPower = 'RAPID_FIRE';
       else if (!powerups.includes('TRIPLE_SHOT')) newPower = 'TRIPLE_SHOT';
       else newPower = 'VITALITY';

       if (newPower) {
         setPowerups(prev => [...prev, newPower!]);
         // If vitality, increase HP now for display
         if (newPower === 'VITALITY') {
             setMaxHp(m => m + 1);
         }
       }
    }

    const nextLevel = currentLevel + 1;
    setCurrentLevel(nextLevel);
    loadLevel(nextLevel);
  };

  const handleRestart = () => {
    startGame();
  };
  
  const handleSkipLevel = () => {
    setCurrentLevel(l => l + 1);
    loadLevel(currentLevel + 1);
  };
  
  const toggleMusic = () => {
     setMusicEnabled(!musicEnabled);
  };

  // Render Helpers
  const renderHeart = (index: number) => (
    <Heart 
      key={index} 
      className={`w-6 h-6 sm:w-8 sm:h-8 ${index < hp ? 'text-red-500 fill-red-500' : 'text-slate-300'}`} 
    />
  );
  
  const killsNeeded = BASE_KILLS_NEEDED + (currentLevel - 1) * KILLS_INCREASE_PER_LEVEL;

  // Generate CSS for falling snowflakes
  const snowflakes = Array.from({ length: 50 }).map((_, i) => ({
    left: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 5}s`,
    opacity: Math.random() * 0.5 + 0.3,
    size: Math.random() * 10 + 5
  }));

  return (
    <div className="relative min-h-screen bg-slate-900 font-sans select-none overflow-hidden">
      
      {/* Background Snowflakes */}
      <div className="absolute inset-0 pointer-events-none z-0">
         {snowflakes.map((flake, i) => (
           <div 
             key={i}
             className="absolute bg-white rounded-full animate-fall"
             style={{
               left: flake.left,
               top: -20,
               width: flake.size,
               height: flake.size,
               opacity: flake.opacity,
               animation: `fall ${5 + Math.random()*5}s linear infinite`,
               animationDelay: flake.animationDelay
             }}
           />
         ))}
      </div>
      <style>{`
        @keyframes fall {
          0% { transform: translateY(-20px); }
          100% { transform: translateY(105vh); }
        }
      `}</style>

      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen">
        
        {/* Header UI */}
        <div 
          className="flex justify-between items-center mb-4 p-4 bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg border border-sky-100 transition-all duration-300"
          style={{ width: Math.min(800, window.innerWidth - 32) }}
        >
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 text-white p-2 rounded-lg hidden sm:block">
              <Snowflake className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">Snowball Showdown</h1>
              <p className="text-sm text-slate-500 hidden sm:block">Level {currentLevel}: {levelConfig?.themeName || "Unknown"}</p>
            </div>
          </div>
          
          <div className="flex flex-col items-end">
             <div className="flex items-center gap-1 sm:gap-2 mb-1">
                {Array.from({ length: maxHp }).map((_, i) => renderHeart(i))}
             </div>
             <div className="flex gap-1">
               {powerups.map(p => (
                 <span key={p} className="text-[10px] bg-yellow-400 text-yellow-900 px-1 rounded font-bold">{p.replace('_',' ')}</span>
               ))}
             </div>
          </div>

          <div className="text-right flex flex-col items-end">
            <div className="text-2xl font-black text-slate-800">{score.toLocaleString()}</div>
            {levelConfig?.isBossLevel ? (
               <div className="text-xs font-bold text-red-500 uppercase tracking-wider animate-pulse">BOSS</div>
            ) : (
               <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Goal: {killsNeeded}</div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="absolute top-4 right-4 flex gap-2 z-50">
           <button onClick={toggleMusic} className="bg-white/20 p-2 rounded-full hover:bg-white/40 text-white">
              {musicEnabled ? <Music className="w-5 h-5"/> : <VolumeX className="w-5 h-5"/>}
           </button>
           {status === GameStatus.PLAYING && (
              <button onClick={handleSkipLevel} className="bg-white/20 p-2 rounded-full hover:bg-white/40 text-white flex items-center gap-1 text-xs font-bold px-3">
                 <FastForward className="w-4 h-4" /> Skip
              </button>
           )}
        </div>

        {/* Game Wrapper with Scale */}
        <div 
          className="relative shadow-2xl rounded-xl transition-transform duration-300 origin-center"
          style={{ 
            width: CANVAS_WIDTH, 
            height: CANVAS_HEIGHT,
            transform: `scale(${scale})`
          }}
        >
          <GameCanvas 
            status={status}
            levelConfig={levelConfig}
            activePowerups={powerups}
            onGameOver={handleGameOver}
            onLevelComplete={handleLevelComplete}
            onScoreUpdate={setScore}
            onHealthUpdate={setHp}
          />

          {/* Menu Overlay */}
          {status === GameStatus.MENU && (
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center text-white z-10">
              <h1 className="text-6xl font-black mb-4 drop-shadow-lg text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-white text-center">
                SNOWBALL<br/>SHOWDOWN
              </h1>
              <p className="mb-8 text-xl text-sky-100 max-w-md text-center leading-relaxed">
                Drag to Move • Auto-Throw<br/>
                <span className="text-sm opacity-75">(Gemini AI Generated Levels)</span>
              </p>
              
              <button 
                onClick={startGame}
                className="group flex items-center gap-3 bg-blue-500 hover:bg-blue-400 text-white px-8 py-4 rounded-full font-bold text-xl transition-all shadow-xl hover:scale-105 active:scale-95 mb-8"
              >
                <Play className="w-6 h-6 fill-current" />
                Start Fight
              </button>

              {leaderboard.length > 0 && (
                <div className="bg-slate-800/80 p-6 rounded-lg w-64 border border-slate-700">
                  <div className="flex items-center justify-center gap-2 mb-4 text-yellow-400">
                    <Trophy className="w-5 h-5" />
                    <h3 className="font-bold text-lg">Top Snow Fighters</h3>
                  </div>
                  {leaderboard.map((entry, i) => (
                    <div key={i} className="flex justify-between text-sm mb-1 text-slate-300">
                      <span>{i+1}. {entry.name}</span>
                      <span className="font-mono text-white">{entry.score}</span>
                    </div>
                  ))}
                </div>
              )}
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
                  <div className="mt-6 bg-white/10 p-4 rounded-lg border border-white/20 mx-8">
                    <p className="text-yellow-300 font-mono text-sm uppercase mb-1">Incoming Transmission:</p>
                    <p className="">"{levelConfig.bossMessage}"</p>
                  </div>
               )}
               {/* Display Earned Powerups on load */}
               {powerups.length > 0 && (
                   <div className="mt-8 flex gap-4">
                      {powerups.map(p => (
                        <div key={p} className="flex flex-col items-center gap-1 text-yellow-300">
                           <Zap className="w-6 h-6" />
                           <span className="text-xs font-bold">{p.replace('_', ' ')}</span>
                        </div>
                      ))}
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
              
              {showLeaderboardInput ? (
                <div className="mb-6 bg-yellow-500/20 p-6 rounded-lg border border-yellow-500/50 flex flex-col items-center">
                   <h3 className="text-yellow-300 font-bold text-xl mb-2">New High Score!</h3>
                   <input 
                     type="text" 
                     maxLength={10}
                     placeholder="Enter Name"
                     value={playerName}
                     onChange={(e) => setPlayerName(e.target.value)}
                     className="bg-slate-800 text-white px-4 py-2 rounded mb-3 text-center uppercase tracking-widest outline-none border border-slate-600 focus:border-blue-500"
                   />
                   <button onClick={submitScore} className="bg-yellow-500 hover:bg-yellow-400 text-yellow-900 font-bold px-4 py-1 rounded">
                     Submit
                   </button>
                </div>
              ) : (
                <div className="bg-slate-800 p-6 rounded-lg max-w-md text-center mb-8 border border-slate-700 shadow-xl transform rotate-1 mx-4">
                  <p className="text-slate-300 italic">"{gameOverMsg || 'Generating roast...'}"</p>
                </div>
              )}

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

        {/* Instructions Footer */}
        <div className="mt-6 text-slate-400 text-sm flex flex-wrap justify-center gap-4 sm:gap-8 px-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-blue-500 text-white flex items-center justify-center text-xs font-bold">1</span>
            <span>Click & Drag Player</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-slate-200 text-slate-900 border border-slate-400 flex items-center justify-center text-xs font-bold">2</span>
            <span>Yeti Dodges!</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded bg-amber-800 text-white flex items-center justify-center text-xs font-bold">3</span>
            <span>Watch for Poop!</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
