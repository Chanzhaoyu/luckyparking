import React, { useState, useEffect, useMemo } from 'react';
import { User, Cycle, DrawRound, AppSettings, DEFAULT_BATCH_SIZE } from './types';
import { generateMockUsers, getRemainingUsers, drawUsers, generateId } from './utils/lottery';
import Visualizer3D from './components/Visualizer3D';
import HistoryPanel from './components/HistoryPanel';
import AdminPanel from './components/AdminPanel';
import ResultModal from './components/ResultModal';
import { Settings, Play, RotateCcw, AlertTriangle, Menu, X, Sun, Moon } from 'lucide-react';

const STORAGE_KEY = 'lucky_parking_v1';
const THEME_KEY = 'lucky_parking_theme';

const DEFAULT_SETTINGS: AppSettings = {
    batchSize: DEFAULT_BATCH_SIZE,
    winnerExclusionRule: 'global',
    themeColor: '#f97316' // Default Orange-500
};

// Helper to convert Hex to RGB for Tailwind opacity support
const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)} ${parseInt(result[2], 16)} ${parseInt(result[3], 16)}` : '249 115 22';
}

const App: React.FC = () => {
  // --- State ---
  const [users, setUsers] = useState<User[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [currentCycleId, setCurrentCycleId] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  
  // UI State
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [latestRound, setLatestRound] = useState<DrawRound | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [tempBatchSize, setTempBatchSize] = useState(DEFAULT_BATCH_SIZE);
  const [showSidePanel, setShowSidePanel] = useState(false);
  
  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // --- Derived State ---
  const currentCycle = useMemo(() => 
    cycles.find(c => c.id === currentCycleId) || null
  , [cycles, currentCycleId]);

  const poolUsers = useMemo(() => {
    return getRemainingUsers(users, cycles, currentCycleId, settings.winnerExclusionRule);
  }, [cycles, users, currentCycleId, settings.winnerExclusionRule]);

  // --- Effects ---
  
  // Initialize Data
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const data = JSON.parse(stored);
        setUsers(data.users || []);
        setCycles(data.cycles || []);
        setCurrentCycleId(data.currentCycleId || null);
        
        // Merge defaults to support new fields like themeColor
        setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
        setTempBatchSize(data.settings?.batchSize || DEFAULT_BATCH_SIZE);
      } catch (e) {
        console.error("Failed to load data", e);
      }
    } else {
        setUsers(generateMockUsers(100));
    }

    // Initialize Theme
    const storedTheme = localStorage.getItem(THEME_KEY) as 'dark' | 'light';
    if (storedTheme) {
        setTheme(storedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        setTheme('dark');
    }
  }, []);

  // Persist Data
  useEffect(() => {
    if (users.length > 0 || cycles.length > 0) {
        const data = { users, cycles, currentCycleId, settings };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [users, cycles, currentCycleId, settings]);

  // Sync Batch Size
  useEffect(() => {
    setTempBatchSize(settings.batchSize);
  }, [settings.batchSize]);

  // Apply Theme (Light/Dark)
  useEffect(() => {
    if (theme === 'dark') {
        document.documentElement.classList.add('dark');
    } else {
        document.documentElement.classList.remove('dark');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // Apply Primary Color Variable
  useEffect(() => {
    const rgb = hexToRgb(settings.themeColor);
    document.documentElement.style.setProperty('--color-primary', rgb);
  }, [settings.themeColor]);

  // --- Actions ---

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const startNewCycle = () => {
    if (currentCycle && !currentCycle.isComplete) {
       if(!window.confirm("当前轮次尚未结束，确定要重新开始吗？当前进度将归档。")) return;
       handleCompleteCycle();
    }

    const newCycle: Cycle = {
      id: generateId(),
      name: `第 ${cycles.length + 1} 期`,
      startDate: Date.now(),
      rounds: [],
      participantsSnapshot: [...users], 
      isComplete: false,
    };

    setCycles(prev => [...prev, newCycle]);
    setCurrentCycleId(newCycle.id);
  };

  const handleCompleteCycle = () => {
     if (!currentCycleId) return;
     setCycles(prev => prev.map(c => 
        c.id === currentCycleId ? { ...c, isComplete: true, endDate: Date.now() } : c
     ));
     setCurrentCycleId(null);
  };

  const handleDeleteCycle = (cycleId: string) => {
      setCycles(prev => prev.filter(c => c.id !== cycleId));
      if (currentCycleId === cycleId) {
          setCurrentCycleId(null);
      }
  };

  const handleDeleteRound = (cycleId: string, roundId: string) => {
      setCycles(prev => prev.map(c => {
          if (c.id !== cycleId) return c;
          return {
              ...c,
              rounds: c.rounds.filter(r => r.id !== roundId)
          };
      }));
  };

  const handleDraw = () => {
    if (isSpinning) return;
    if (!currentCycle) {
       startNewCycle();
       return; 
    }
    
    if (poolUsers.length === 0) {
        alert("抽奖池已空！请检查是否已全部抽完，或在管理后台调整排除规则。");
        return;
    }

    const count = Math.min(tempBatchSize, poolUsers.length);
    setIsSpinning(true);
    setShowSidePanel(false);

    setTimeout(() => {
      const winners = drawUsers(poolUsers, count);
      const newRound: DrawRound = {
        id: generateId(),
        timestamp: Date.now(),
        winners,
        batchSize: count
      };

      setCycles(prev => prev.map(c => {
        if (c.id === currentCycleId) {
          return { ...c, rounds: [...c.rounds, newRound] };
        }
        return c;
      }));

      setLatestRound(newRound);
      setIsSpinning(false);
      setShowResult(true);
      setShowSidePanel(true);
    }, 2500); 
  };

  const resetAll = () => {
    if(window.confirm("这将清除所有历史记录和用户数据！慎重！")) {
        localStorage.removeItem(STORAGE_KEY);
        window.location.reload();
    }
  }

  // --- Render ---

  return (
    <div className="flex h-screen w-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans transition-colors duration-300">
      
      {/* Main Stage */}
      <main className={`flex-1 relative flex flex-col transition-all duration-300 ${showSidePanel ? 'mr-96' : 'mr-0'}`}>
        
        {/* Top Bar */}
        <header className="absolute top-0 left-0 right-0 z-50 p-6 flex justify-between items-start pointer-events-none">
          <div className="pointer-events-auto">
             <h1 className="text-3xl font-black italic tracking-tighter text-zinc-900 dark:text-white drop-shadow-sm select-none flex items-center gap-1">
               LUCKY<span className="text-primary">PARKING</span>
             </h1>
             <div className="flex items-center gap-2 mt-1 pl-1">
                <span className={`w-2 h-2 rounded-full ${currentCycle ? 'bg-primary animate-pulse' : 'bg-zinc-400 dark:bg-zinc-600'}`}></span>
                <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 select-none">
                    {currentCycle ? `${currentCycle.name} 进行中` : '等待开始'}
                </span>
             </div>
          </div>

          <div className="flex gap-3 pointer-events-auto">
             <button 
                onClick={toggleTheme}
                className="bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm transition-all hover:scale-105 active:scale-95"
                title="切换主题"
             >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
             </button>

             <button 
                onClick={() => setShowAdminPanel(true)}
                className="bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm transition-all hover:bg-zinc-50 dark:hover:bg-zinc-700 flex items-center gap-2 font-bold text-sm active:scale-95"
             >
                <Settings className="w-4 h-4" /> <span className="hidden sm:inline">管理后台</span>
             </button>
             
             {!showSidePanel && (
                <button 
                    onClick={() => setShowSidePanel(true)}
                    className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 p-2.5 rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95"
                    title="展开记录"
                >
                    <Menu className="w-5 h-5" />
                </button>
             )}
          </div>
        </header>

        {/* 3D Visualizer */}
        <div className="flex-1 relative z-10">
          <Visualizer3D users={poolUsers} isSpinning={isSpinning} theme={theme} />
        </div>

        {/* Bottom Controls */}
        <div className="absolute bottom-0 left-0 right-0 z-30 p-8 flex flex-col items-center justify-end pointer-events-none pb-12">
           <div className="pointer-events-auto flex flex-col items-center gap-6">
              
              {/* Stats Pits */}
              <div className="flex gap-8 text-center bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl px-10 py-4 rounded-full border border-zinc-200 dark:border-zinc-800 shadow-xl dark:shadow-2xl">
                  <div>
                      <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">总人数</div>
                      <div className="text-xl font-black text-zinc-800 dark:text-zinc-100">{users.length}</div>
                  </div>
                  <div className="w-px bg-zinc-200 dark:bg-zinc-800"></div>
                  <div>
                      <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">待抽中</div>
                      <div className="text-xl font-black text-primary">{poolUsers.length}</div>
                  </div>
                  <div className="w-px bg-zinc-200 dark:bg-zinc-800"></div>
                  <div>
                      <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">本轮抽取</div>
                      <div className="flex items-center justify-center">
                        <input 
                            type="number" 
                            className="bg-transparent border-b-2 border-zinc-300 dark:border-zinc-600 w-12 text-center font-bold text-zinc-800 dark:text-white focus:outline-none focus:border-primary transition-colors text-lg"
                            value={tempBatchSize}
                            onChange={(e) => setTempBatchSize(Number(e.target.value))}
                            min={1}
                        />
                      </div>
                  </div>
              </div>

              {/* Main Action Button */}
              <div className="flex gap-4">
                  {!currentCycle ? (
                      <button 
                        onClick={startNewCycle}
                        disabled={users.length === 0}
                        className={`bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold py-4 px-12 rounded-full shadow-2xl transition-all hover:scale-105 active:scale-95 flex items-center gap-3 text-lg ${users.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                         <Play className="fill-current w-5 h-5" /> 开启新一期
                      </button>
                  ) : (
                      <>
                        <button 
                            onClick={handleDraw}
                            disabled={isSpinning || poolUsers.length === 0}
                            className={`
                                font-bold py-4 px-16 rounded-full shadow-xl transition-all flex items-center gap-3 text-xl tracking-wide text-white
                                ${isSpinning 
                                    ? 'bg-zinc-700 text-zinc-400 cursor-wait' 
                                    : 'bg-primary hover:opacity-90 hover:scale-105 active:scale-95 shadow-primary/30'
                                }
                                ${poolUsers.length === 0 ? 'opacity-50 grayscale cursor-not-allowed' : ''}
                            `}
                        >
                            {isSpinning ? '抽取中...' : '立即抽奖'}
                        </button>

                        <button 
                            onClick={handleCompleteCycle}
                            className="bg-white dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 p-4 rounded-full border border-zinc-200 dark:border-zinc-700 transition-all hover:text-red-500 hover:border-red-500/30 shadow-sm"
                            title="结束本期"
                        >
                            <RotateCcw className="w-6 h-6" />
                        </button>
                      </>
                  )}
              </div>
           </div>
        </div>
      </main>

      {/* Side Panel (History) */}
      <aside 
        className={`fixed right-0 top-0 bottom-0 z-40 bg-white dark:bg-zinc-900 shadow-2xl transition-transform duration-300 ease-in-out border-l border-zinc-200 dark:border-zinc-800 ${showSidePanel ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="relative h-full flex flex-col">
            {/* Close Toggle */}
            <button 
                onClick={() => setShowSidePanel(false)}
                className="absolute left-0 top-1/2 -translate-x-full bg-white dark:bg-zinc-800 text-zinc-500 p-2 rounded-l-lg border-y border-l border-zinc-200 dark:border-zinc-700 shadow-lg hover:text-primary"
            >
                <X className="w-4 h-4" />
            </button>

            <HistoryPanel 
                currentCycle={currentCycle} 
                previousCycles={cycles.filter(c => c.id !== currentCycleId)} 
            />

            {/* Reset Danger Zone */}
            <div className="absolute bottom-4 right-4 z-50">
                <button onClick={resetAll} className="opacity-30 hover:opacity-100 text-red-500 transition-opacity p-2" title="重置数据">
                    <AlertTriangle className="w-4 h-4" />
                </button>
            </div>
        </div>
      </aside>

      {/* Modals */}
      <AdminPanel 
         isOpen={showAdminPanel}
         onClose={() => setShowAdminPanel(false)}
         users={users}
         onUpdateUsers={setUsers}
         cycles={cycles}
         onDeleteCycle={handleDeleteCycle}
         onDeleteRound={handleDeleteRound}
         settings={settings}
         onUpdateSettings={setSettings}
      />

      {latestRound && (
          <ResultModal 
            isOpen={showResult} 
            onClose={() => setShowResult(false)} 
            winners={latestRound.winners} 
            roundNumber={currentCycle?.rounds.length || 0}
          />
      )}
      
    </div>
  );
};

export default App;