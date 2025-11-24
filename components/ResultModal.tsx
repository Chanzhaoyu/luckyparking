import React from 'react';
import { User } from '../types';
import { X, Sparkles } from 'lucide-react';

interface ResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  winners: User[];
  roundNumber: number;
}

const ResultModal: React.FC<ResultModalProps> = ({ isOpen, onClose, winners, roundNumber }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-300 scale-100 overflow-hidden">
        
        {/* Decorative header */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-zinc-500" />

        <div className="p-8 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900">
          <div className="flex items-center gap-4">
            <div className="bg-primary/20 p-3 rounded-full">
                <Sparkles className="w-6 h-6 text-primary animate-pulse" />
            </div>
            <div>
              <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tight">
                恭喜中奖
              </h2>
              <p className="text-zinc-500 dark:text-zinc-400 text-sm font-medium mt-1">第 {roundNumber} 轮 • {winners.length} 人</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-all">
            <X className="w-8 h-8" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 bg-zinc-50 dark:bg-zinc-950/50">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {winners.map((user, idx) => (
                    <div 
                        key={user.id} 
                        className="group relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-primary dark:hover:border-primary rounded-2xl p-6 flex flex-col items-center justify-center gap-3 transition-all duration-300 hover:-translate-y-1 shadow-sm hover:shadow-lg"
                        style={{ animationDelay: `${idx * 50}ms` }}
                    >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-zinc-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-primary/30">
                            {user.name.charAt(0)}
                        </div>
                        <span className="font-bold text-zinc-800 dark:text-zinc-100 text-center truncate w-full text-lg">{user.name}</span>
                        {user.department && (
                            <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wide text-center truncate w-full">{user.department}</span>
                        )}
                    </div>
                ))}
            </div>
        </div>

        <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex justify-center">
            <button 
                onClick={onClose}
                className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 px-10 py-4 rounded-full font-bold shadow-xl transition-all hover:scale-105 active:scale-95 text-lg"
            >
                确认并继续下一轮
            </button>
        </div>
      </div>
    </div>
  );
};

export default ResultModal;