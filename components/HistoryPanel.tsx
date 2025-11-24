import React from 'react';
import { Cycle, DrawRound } from '../types';
import { Clock, Calendar } from 'lucide-react';

interface HistoryPanelProps {
  currentCycle: Cycle | null;
  previousCycles: Cycle[];
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ currentCycle, previousCycles }) => {
  
  const formatDate = (ts: number) => new Date(ts).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute:'2-digit' });

  return (
    <div className="h-full flex flex-col w-96">
      <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 backdrop-blur-sm">
        <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          抽奖记录
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">记录包含具体日期与时间</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8 scroll-smooth">
        {/* Current Active Cycle */}
        {currentCycle && (
          <div className="space-y-3 relative">
            <div className="sticky top-0 bg-white/95 dark:bg-zinc-900/95 backdrop-blur z-10 py-2 border-b border-primary/20 mb-2">
                 <h3 className="text-sm font-bold uppercase tracking-wider text-primary flex justify-between items-center">
                    <span>当前: {currentCycle.name}</span>
                    <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded border border-primary/20">进行中</span>
                </h3>
                <div className="text-[10px] text-zinc-500 mt-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    开始于: {formatDate(currentCycle.startDate)}
                </div>
            </div>

            {currentCycle.rounds.length === 0 ? (
               <div className="text-sm text-zinc-400 italic p-4 text-center border border-dashed border-zinc-300 dark:border-zinc-700 rounded-lg">暂无抽奖记录</div>
            ) : (
              [...currentCycle.rounds].reverse().map((round, idx) => (
                <RoundCard 
                  key={round.id} 
                  round={round} 
                  roundNumber={currentCycle.rounds.length - idx} 
                  isCurrent={true}
                  formatDate={formatDate}
                />
              ))
            )}
          </div>
        )}

        {/* Previous Cycles */}
        {previousCycles.length > 0 && (
            <div>
                 <div className="flex items-center gap-2 mb-4">
                    <div className="h-px bg-zinc-200 dark:bg-zinc-800 flex-1"></div>
                    <span className="text-xs text-zinc-400 font-medium">历史归档</span>
                    <div className="h-px bg-zinc-200 dark:bg-zinc-800 flex-1"></div>
                 </div>
                 
                <div className="space-y-6">
                    {[...previousCycles].reverse().map((cycle) => (
                    <div key={cycle.id} className="group">
                        <div className="mb-2">
                            <h3 className="text-sm font-bold text-zinc-500 dark:text-zinc-400 flex justify-between items-center">
                                <span className="group-hover:text-zinc-800 dark:group-hover:text-zinc-200 transition-colors">{cycle.name}</span>
                                <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded text-zinc-500">已结束</span>
                            </h3>
                            <div className="text-[10px] text-zinc-400 mt-1 flex justify-between">
                                <span>{formatDate(cycle.startDate)}</span>
                                {cycle.endDate && <span>至 {formatDate(cycle.endDate)}</span>}
                            </div>
                        </div>
                        
                        <div className="space-y-2 pl-3 border-l-2 border-zinc-200 dark:border-zinc-800 group-hover:border-zinc-300 dark:group-hover:border-zinc-700 transition-colors">
                            {cycle.rounds.map((round, i) => (
                                <div key={round.id} className="bg-zinc-100/50 dark:bg-zinc-800/30 p-2 rounded text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-zinc-500 text-xs">第 {i + 1} 轮</span>
                                        <span className="text-xs text-zinc-500 font-mono">{formatDate(round.timestamp)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                         <div className="flex -space-x-1 overflow-hidden max-w-[150px]">
                                            {round.winners.slice(0, 5).map(u => (
                                                <div key={u.id} className="w-5 h-5 rounded-full bg-primary/10 border border-white dark:border-zinc-800 flex items-center justify-center text-[8px] text-primary font-bold" title={u.name}>
                                                    {u.name.charAt(0)}
                                                </div>
                                            ))}
                                            {round.winners.length > 5 && (
                                                <div className="w-5 h-5 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-white dark:border-zinc-700 flex items-center justify-center text-[8px] text-zinc-400">
                                                    +
                                                </div>
                                            )}
                                         </div>
                                         <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs">{round.winners.length} 人</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

interface RoundCardProps {
  round: DrawRound;
  roundNumber: number;
  isCurrent: boolean;
  formatDate: (ts: number) => string;
}

const RoundCard: React.FC<RoundCardProps> = ({ round, roundNumber, isCurrent, formatDate }) => (
  <div className={`
    relative overflow-hidden rounded-xl border p-4 shadow-sm transition-all
    ${isCurrent 
        ? 'bg-white dark:bg-zinc-800/50 border-primary/30' 
        : 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700'}
  `}>
    <div className="flex justify-between items-start mb-3">
      <div>
          <span className="block font-bold text-zinc-800 dark:text-zinc-200 text-sm">第 {roundNumber} 轮</span>
          <span className="text-[10px] text-zinc-500 font-mono">{formatDate(round.timestamp)}</span>
      </div>
      <div className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-2 py-1 rounded text-xs font-bold">
         共 {round.winners.length} 人
      </div>
    </div>
    
    <div className="flex flex-wrap gap-1.5">
      {round.winners.map(u => (
        <span key={u.id} className="inline-flex items-center px-2 py-1 rounded text-[11px] font-medium bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors cursor-default" title={u.department}>
          {u.name}
        </span>
      ))}
    </div>
  </div>
);

export default HistoryPanel;