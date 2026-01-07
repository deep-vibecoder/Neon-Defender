import { useEffect, useRef, useState } from 'react';
import { GameEngine } from './engine/GameEngine';
import type { GameState } from './engine/GameEngine';

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    lives: 3,
    isGameOver: false,
    finalScore: 0
  });
  const [isStarted, setIsStarted] = useState(false);

  useEffect(() => {
    if (canvasRef.current && !engineRef.current) {
      engineRef.current = new GameEngine(canvasRef.current, (state) => {
        setGameState({ ...state });
        if (state.lives <= 0 && state.isGameOver) {
          setIsStarted(false); 
        } else if (!state.isGameOver) {
            setIsStarted(true);
        }
      });
      engineRef.current.init();
    }

    return () => {
      if (engineRef.current) {
        engineRef.current.cleanup();
      }
    };
  }, []);

  return (
    <div className="h-screen w-screen flex justify-center items-center relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 bg-deep-space -z-20"></div>
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-cyber-blue/10 blur-[100px] rounded-full animate-pulse-slow"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-neon-purple/10 blur-[100px] rounded-full animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>

      <div id="game-container" className="relative glass-panel rounded-2xl p-1 animate-float">
        
        <canvas 
          ref={canvasRef} 
          width={800} 
          height={600} 
          className="block rounded-xl pixel-art border border-white/5 shadow-inner"
        />

        {/* UI Overlay */}
        <div id="ui-layer" className="absolute top-0 left-0 w-full h-full pointer-events-none p-6 flex justify-between items-start z-10">
            {/* Scoreboard */}
            <div className="glass-panel px-6 py-3 rounded-full flex flex-col items-center min-w-[140px]">
                <div className="text-[10px] tracking-[0.2em] text-cyber-blue font-orbitron mb-1">SCORE</div>
                <div className="text-2xl text-white font-rajdhani font-bold text-glow">{gameState.score.toString().padStart(5, '0')}</div>
            </div>
            
            {/* Lives */}
            <div className="glass-panel px-6 py-3 rounded-full flex flex-col items-center min-w-[120px]">
                <div className="text-[10px] tracking-[0.2em] text-neon-purple font-orbitron mb-1">SYSTEM</div>
                <div className="flex gap-2">
                    {Array.from({ length: Math.max(0, 3) }).map((_, i) => (
                        <span key={i} className={`text-xl transition-all duration-300 ${i < gameState.lives ? 'text-neon-purple opacity-100' : 'text-gray-600 opacity-30 grayscale'}`}>
                            ❤
                        </span>
                    ))}
                </div>
            </div>
        </div>

        {/* Start Screen */}
        {!isStarted && !gameState.isGameOver && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col justify-center items-center z-20 rounded-xl transition-all duration-500">
            <h1 className="text-7xl font-orbitron font-bold text-transparent bg-clip-text bg-gradient-to-b from-white to-white/50 mb-4 tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
              NEON<span className="text-cyber-blue">DEFENDER</span>
            </h1>
            <p className="text-gray-400 text-sm tracking-[0.3em] mb-12 uppercase">Tactical Defense System v2.0</p>
            
            <button 
                className="group relative px-8 py-4 bg-transparent border border-cyber-blue/30 hover:border-cyber-blue text-cyber-blue hover:text-white hover:bg-cyber-blue/10 rounded-none transition-all duration-300 overflow-hidden"
                onClick={() => {
                    engineRef.current?.start();
                }}
            >
                <span className="relative z-10 font-orbitron tracking-widest text-lg">INITIALIZE SYSTEM</span>
                <div className="absolute inset-0 bg-cyber-blue/20 transform -skew-x-12 translate-x-[-120%] group-hover:translate-x-[120%] transition-transform duration-700"></div>
            </button>
            <p className="mt-6 text-xs text-white/30 animate-pulse">PRESS ENTER TO START</p>
          </div>
        )}

        {/* Game Over Screen */}
        {gameState.isGameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col justify-center items-center z-20 rounded-xl">
            <h1 className="text-6xl font-orbitron text-neon-purple mb-2 text-glow">CRITICAL FAILURE</h1>
            <div className="h-[1px] w-32 bg-neon-purple/50 mb-8"></div>
            
            <div className="flex flex-col items-center gap-2 mb-10">
                <span className="text-gray-400 text-sm tracking-widest">FINAL SCORE</span>
                <span className="text-5xl font-rajdhani font-bold text-white">{gameState.finalScore}</span>
            </div>

            <div className="animate-pulse text-cyber-blue font-orbitron tracking-wider text-sm border border-cyber-blue/30 px-6 py-3 rounded hover:bg-cyber-blue/5 cursor-pointer">
                PRESS ENTER TO REBOOT
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
