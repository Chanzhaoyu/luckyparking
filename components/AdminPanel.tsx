import React, { useState, useRef, useEffect } from 'react';
import { User, Cycle, AppSettings } from '../types';
import { X, Trash2, Plus, Users, Download, FileSpreadsheet, Settings, Search, Edit2, Check, AlertCircle, Palette, History, UserMinus, RotateCcw } from 'lucide-react';
import { generateId } from '../utils/lottery';
import { importUsersFromExcel, exportHistoryToExcel, downloadUserTemplate, exportUsersToExcel } from '../utils/excel';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  users: User[];
  onUpdateUsers: (users: User[]) => void;
  cycles: Cycle[];
  onDeleteCycle: (id: string) => void;
  onDeleteRound: (cycleId: string, roundId: string) => void;
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
}

const PRESET_COLORS = [
    { name: '活力橙', value: '#f97316' },
    { name: '科技蓝', value: '#3b82f6' },
    { name: '极客紫', value: '#8b5cf6' },
    { name: '清新绿', value: '#10b981' },
    { name: '玫瑰红', value: '#f43f5e' },
    { name: '高级黑', value: '#52525b' },
];

const AdminPanel: React.FC<AdminPanelProps> = ({ 
    isOpen, onClose, users, onUpdateUsers, cycles, onDeleteCycle, onDeleteRound, settings, onUpdateSettings 
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'history' | 'settings'>('users');
  const [searchTerm, setSearchTerm] = useState('');
  
  // User Form State
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');

  // Local settings state
  const [localBatchSize, setLocalBatchSize] = useState(settings.batchSize);

  useEffect(() => {
    if(isOpen) {
        setLocalBatchSize(settings.batchSize);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  // --- Handlers ---

  const handleAddUser = () => {
    if (!newName.trim()) return;
    const newUser: User = {
      id: generateId(),
      name: newName.trim(),
      department: newDept.trim() || undefined
    };
    onUpdateUsers([...users, newUser]);
    setNewName('');
    setNewDept('');
  };

  const startEditing = (user: User) => {
    setEditingId(user.id);
    setEditName(user.name);
    setEditDept(user.department || '');
  };

  const saveEditing = () => {
    if (!editName.trim()) return;
    onUpdateUsers(users.map(u => u.id === editingId ? { ...u, name: editName, department: editDept || undefined } : u));
    setEditingId(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
  };

  const handleDeleteUser = (id: string) => {
    if(window.confirm('确定删除该用户吗？')) {
        onUpdateUsers(users.filter(u => u.id !== id));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const importedUsers = await importUsersFromExcel(file);
        
        // Custom Duplicate Logic
        const existingNames = new Set(users.map(u => u.name));
        const duplicates = importedUsers.filter(u => existingNames.has(u.name));
        const newUniqueUsers = importedUsers.filter(u => !existingNames.has(u.name));

        const msg = `解析成功！发现 ${importedUsers.length} 名用户。`;
        
        // Mode Selection
        // Simple approach: Use confirm to ask "Overwrite" or "Append"
        // Since confirm is binary, we can try to guide via text.
        // Actually, let's just ask "Overwrite All?" first.
        
        if (window.confirm(`${msg}\n\n是否【覆盖】所有现有数据？\n点击“确定”将清空现有列表并使用新数据。\n点击“取消”将进入【追加】模式。`)) {
            onUpdateUsers(importedUsers);
        } else {
            // Append Mode
            if (duplicates.length > 0) {
                const proceed = window.confirm(`在追加模式下发现 ${duplicates.length} 个重复姓名（如：${duplicates[0].name}...）。\n\n点击“确定”导入所有数据（允许重复）。\n点击“取消”仅导入 ${newUniqueUsers.length} 个不重复的新用户。`);
                if (proceed) {
                    onUpdateUsers([...users, ...importedUsers]);
                } else {
                    onUpdateUsers([...users, ...newUniqueUsers]);
                }
            } else {
                onUpdateUsers([...users, ...importedUsers]);
            }
        }

      } catch (err) {
        alert('导入失败，请检查文件格式。');
        console.error(err);
      }
      if(fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClearAllUsers = () => {
    if(window.confirm('高危操作：确定清空所有用户数据吗？')) {
      onUpdateUsers([]);
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (u.department && u.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-950/20 dark:bg-zinc-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-900">
          <div className="flex items-center gap-3">
            <div className="bg-primary/20 p-2 rounded-lg">
                <Settings className="w-6 h-6 text-primary" />
            </div>
            <div>
                <h2 className="text-xl font-bold text-zinc-900 dark:text-white">管理后台</h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">配置人员、管理抽奖历史与数据导出</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-full text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
            {/* Sidebar */}
            <div className="w-48 bg-zinc-50 dark:bg-zinc-950/50 border-r border-zinc-200 dark:border-zinc-800 flex flex-col p-2 gap-1">
                {[
                  { id: 'users', label: '人员管理', icon: Users },
                  { id: 'history', label: '历史与导出', icon: History },
                  { id: 'settings', label: '参数设置', icon: Settings }
                ].map(tab => (
                  <button 
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                      activeTab === tab.id 
                      ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                      <tab.icon className="w-4 h-4" /> {tab.label}
                  </button>
                ))}
            </div>

            {/* Main Content Area */}
            <div className="flex-1 bg-white dark:bg-zinc-900 p-6 overflow-y-auto">
                
                {/* --- USERS TAB --- */}
                {activeTab === 'users' && (
                    <div className="space-y-6">
                        {/* Add User Bar */}
                        <div className="flex flex-wrap items-end gap-4 bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700">
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs text-zinc-500 mb-1">新增姓名</label>
                                <input 
                                    value={newName} onChange={e => setNewName(e.target.value)}
                                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-600 rounded px-3 py-2 text-sm focus:border-primary focus:outline-none dark:text-white"
                                    placeholder="输入姓名"
                                />
                            </div>
                            <div className="flex-1 min-w-[200px]">
                                <label className="block text-xs text-zinc-500 mb-1">部门 (选填)</label>
                                <input 
                                    value={newDept} onChange={e => setNewDept(e.target.value)}
                                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-600 rounded px-3 py-2 text-sm focus:border-primary focus:outline-none dark:text-white"
                                    placeholder="输入部门"
                                    onKeyDown={e => e.key === 'Enter' && handleAddUser()}
                                />
                            </div>
                            <button onClick={handleAddUser} className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90 px-4 py-2 rounded flex items-center gap-2 text-sm font-bold transition-colors">
                                <Plus className="w-4 h-4" /> 添加
                            </button>
                        </div>

                        {/* Search & Actions */}
                        <div className="flex justify-between items-center">
                            <div className="relative w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                                <input 
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    placeholder="搜索人员..." 
                                    className="w-full bg-zinc-100 dark:bg-zinc-800 border-none rounded-full py-2 pl-10 pr-4 text-sm text-zinc-900 dark:text-zinc-200 focus:ring-1 focus:ring-primary"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => exportUsersToExcel(users)} className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3 py-2 text-sm rounded flex items-center gap-2 border border-zinc-200 dark:border-zinc-700">
                                    <Download className="w-3 h-3" /> 导出名单
                                </button>
                                <button onClick={downloadUserTemplate} className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white px-3 py-2 text-xs flex items-center gap-1">
                                    <FileSpreadsheet className="w-3 h-3" /> 模板
                                </button>
                                <button onClick={() => fileInputRef.current?.click()} className="bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600 hover:text-white dark:text-emerald-400 px-4 py-2 rounded text-sm flex items-center gap-2 transition-colors border border-emerald-600/20">
                                    <FileSpreadsheet className="w-4 h-4" /> Excel 导入
                                </button>
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="hidden" 
                                    accept=".xlsx, .xls"
                                    onChange={handleFileUpload}
                                />
                                <button onClick={handleClearAllUsers} className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white dark:bg-red-500/10 dark:text-red-400 px-4 py-2 rounded text-sm flex items-center gap-2 transition-colors border border-red-200 dark:border-red-500/20">
                                    <Trash2 className="w-4 h-4" /> 清空
                                </button>
                            </div>
                        </div>

                        {/* User Table */}
                        <div className="border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-zinc-50 dark:bg-zinc-900 text-zinc-500 font-medium">
                                    <tr>
                                        <th className="p-3">姓名</th>
                                        <th className="p-3">部门</th>
                                        <th className="p-3 text-right">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 bg-white dark:bg-zinc-950">
                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan={3} className="p-8 text-center text-zinc-400">暂无数据</td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map(u => (
                                            <tr key={u.id} className="group hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">
                                                {editingId === u.id ? (
                                                    <>
                                                        <td className="p-3">
                                                            <input 
                                                                value={editName}
                                                                onChange={e => setEditName(e.target.value)}
                                                                className="bg-zinc-100 dark:bg-zinc-800 border border-primary rounded px-2 py-1 text-zinc-900 dark:text-white w-full"
                                                                autoFocus
                                                            />
                                                        </td>
                                                        <td className="p-3">
                                                            <input 
                                                                value={editDept}
                                                                onChange={e => setEditDept(e.target.value)}
                                                                className="bg-zinc-100 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-600 rounded px-2 py-1 text-zinc-900 dark:text-white w-full"
                                                            />
                                                        </td>
                                                        <td className="p-3 text-right">
                                                            <div className="flex justify-end gap-2">
                                                                <button onClick={saveEditing} className="text-green-600 hover:bg-green-100 p-1 rounded">
                                                                    <Check className="w-4 h-4" />
                                                                </button>
                                                                <button onClick={cancelEditing} className="text-red-500 hover:bg-red-100 p-1 rounded">
                                                                    <X className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </>
                                                ) : (
                                                    <>
                                                        <td className="p-3 text-zinc-900 dark:text-zinc-200">{u.name}</td>
                                                        <td className="p-3 text-zinc-500 dark:text-zinc-400">{u.department || '-'}</td>
                                                        <td className="p-3 text-right">
                                                            <div className="flex justify-end gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                                                                <button onClick={() => startEditing(u)} className="text-zinc-400 hover:text-primary p-1">
                                                                    <Edit2 className="w-4 h-4" />
                                                                </button>
                                                                <button onClick={() => handleDeleteUser(u.id)} className="text-zinc-400 hover:text-red-500 p-1">
                                                                    <Trash2 className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </>
                                                )}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* --- HISTORY TAB --- */}
                {activeTab === 'history' && (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-800/40 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700">
                            <div>
                                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">历史数据导出</h3>
                                <p className="text-sm text-zinc-500">导出所有历史周期、轮次及中奖名单为 Excel 文件。</p>
                            </div>
                            <button 
                                onClick={() => exportHistoryToExcel(cycles)}
                                className="bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-6 py-3 rounded-lg flex items-center gap-2 font-bold shadow-lg transition-transform hover:scale-105"
                            >
                                <Download className="w-5 h-5" /> 导出 Excel
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">周期与轮次管理</h4>
                                <span className="text-xs text-zinc-500">提示：撤销轮次后，中奖人员将根据排除规则回归奖池。</span>
                            </div>
                            
                            {cycles.length === 0 ? (
                                <div className="text-center py-10 text-zinc-400 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg border border-zinc-200 dark:border-zinc-800 border-dashed">
                                    暂无历史记录
                                </div>
                            ) : (
                                <div className="grid gap-6">
                                    {[...cycles].reverse().map(cycle => (
                                        <div key={cycle.id} className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-sm overflow-hidden">
                                            {/* Cycle Header */}
                                            <div className="bg-zinc-50 dark:bg-zinc-900/50 p-4 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-zinc-900 dark:text-zinc-200 text-lg">{cycle.name}</span>
                                                        {cycle.isComplete ? (
                                                            <span className="text-[10px] bg-zinc-200 dark:bg-zinc-800 text-zinc-500 px-2 py-0.5 rounded">已结束</span>
                                                        ) : (
                                                            <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded">进行中</span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-zinc-500 mt-1 space-x-2">
                                                        <span>开始: {new Date(cycle.startDate).toLocaleString()}</span>
                                                        {cycle.endDate && <span>• 结束: {new Date(cycle.endDate).toLocaleString()}</span>}
                                                    </div>
                                                </div>
                                                <button 
                                                    onClick={() => {
                                                        if(window.confirm('确定要删除整个周期吗？所有该周期的轮次记录将丢失，中奖者将恢复未中奖状态。')) {
                                                            onDeleteCycle(cycle.id);
                                                        }
                                                    }}
                                                    className="text-zinc-400 hover:text-red-500 p-2 transition-colors text-xs flex items-center gap-1"
                                                >
                                                    <Trash2 className="w-4 h-4" /> 删除周期
                                                </button>
                                            </div>
                                            
                                            {/* Rounds List */}
                                            <div className="p-4 space-y-2">
                                                {cycle.rounds.length === 0 ? (
                                                    <div className="text-zinc-400 text-xs italic">暂无轮次数据</div>
                                                ) : (
                                                    cycle.rounds.map((r, idx) => (
                                                        <div key={r.id} className="flex justify-between items-center bg-zinc-50/50 dark:bg-zinc-900/30 p-3 rounded border border-zinc-100 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors group">
                                                            <div className="flex items-center gap-4">
                                                                <span className="text-sm font-bold text-zinc-600 dark:text-zinc-400 w-16">第 {idx + 1} 轮</span>
                                                                <span className="text-xs text-zinc-400 font-mono">{new Date(r.timestamp).toLocaleString()}</span>
                                                                <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded font-bold">{r.winners.length} 人</span>
                                                            </div>
                                                            <button 
                                                                onClick={() => {
                                                                    if(window.confirm(`确定要撤销第 ${idx + 1} 轮吗？\n${r.winners.length} 名中奖者将重新回到奖池（取决于排除规则）。`)) {
                                                                        onDeleteRound(cycle.id, r.id);
                                                                    }
                                                                }}
                                                                className="text-zinc-300 group-hover:text-red-500 transition-colors p-1"
                                                                title="撤销/删除此轮"
                                                            >
                                                                <UserMinus className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                 {/* --- SETTINGS TAB --- */}
                 {activeTab === 'settings' && (
                    <div className="space-y-6 max-w-xl">
                         <div className="bg-white dark:bg-zinc-950 p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 space-y-8">
                            
                            {/* Color Theme */}
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2 flex items-center gap-2">
                                    <Palette className="w-4 h-4 text-primary" />
                                    主题配色
                                </label>
                                <div className="flex flex-wrap gap-3">
                                    {PRESET_COLORS.map(color => (
                                        <button
                                            key={color.value}
                                            onClick={() => onUpdateSettings({ ...settings, themeColor: color.value })}
                                            className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${settings.themeColor === color.value ? 'border-zinc-900 dark:border-white scale-110' : 'border-transparent'}`}
                                            style={{ backgroundColor: color.value }}
                                            title={color.name}
                                        />
                                    ))}
                                    <div className="relative">
                                        <input 
                                            type="color" 
                                            value={settings.themeColor}
                                            onChange={e => onUpdateSettings({ ...settings, themeColor: e.target.value })}
                                            className="w-8 h-8 rounded-full overflow-hidden p-0 border-none cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </div>

                            <hr className="border-zinc-200 dark:border-zinc-800" />

                            {/* Batch Size */}
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">默认每轮抽取人数 (最大 1000)</label>
                                <div className="flex items-center gap-4">
                                    <input 
                                        type="range" min="1" max="1000" 
                                        value={localBatchSize} 
                                        onChange={e => {
                                            const val = Number(e.target.value);
                                            setLocalBatchSize(val);
                                            onUpdateSettings({...settings, batchSize: val});
                                        }}
                                        className="flex-1 accent-primary h-2 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer"
                                    />
                                    <input 
                                        type="number" 
                                        value={localBatchSize} 
                                        onChange={e => {
                                             const val = Number(e.target.value);
                                             setLocalBatchSize(val);
                                             onUpdateSettings({...settings, batchSize: val});
                                        }}
                                        className="w-20 bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded px-2 py-1 text-center font-mono font-bold text-zinc-900 dark:text-white"
                                    />
                                </div>
                            </div>

                            <hr className="border-zinc-200 dark:border-zinc-800" />

                            {/* Exclusion Rule */}
                            <div>
                                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3 flex items-center gap-2">
                                    <Settings className="w-4 h-4 text-primary" />
                                    中奖排除规则
                                </label>
                                <div className="grid grid-cols-1 gap-4">
                                    <label className={`
                                        flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all
                                        ${settings.winnerExclusionRule === 'global' ? 'bg-primary/10 border-primary' : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'}
                                    `}>
                                        <input 
                                            type="radio" 
                                            name="exclusion"
                                            checked={settings.winnerExclusionRule === 'global'}
                                            onChange={() => onUpdateSettings({...settings, winnerExclusionRule: 'global'})}
                                            className="mt-1 accent-primary"
                                        />
                                        <div>
                                            <div className="font-bold text-zinc-900 dark:text-zinc-200">全局排除 (默认)</div>
                                            <p className="text-xs text-zinc-500 mt-1">
                                                一旦用户在<strong className="text-primary">任何历史周期</strong>中中奖，将永久不再参与后续抽奖。
                                            </p>
                                        </div>
                                    </label>

                                    <label className={`
                                        flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-all
                                        ${settings.winnerExclusionRule === 'cycle' ? 'bg-primary/10 border-primary' : 'bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'}
                                    `}>
                                        <input 
                                            type="radio" 
                                            name="exclusion"
                                            checked={settings.winnerExclusionRule === 'cycle'}
                                            onChange={() => onUpdateSettings({...settings, winnerExclusionRule: 'cycle'})}
                                            className="mt-1 accent-primary"
                                        />
                                        <div>
                                            <div className="font-bold text-zinc-900 dark:text-zinc-200">仅当前周期排除</div>
                                            <p className="text-xs text-zinc-500 mt-1">
                                                开启新周期时，所有历史中奖者将<strong className="text-emerald-600 dark:text-emerald-400">自动回归奖池</strong>。
                                            </p>
                                        </div>
                                    </label>
                                </div>
                                <div className="mt-4 flex items-start gap-2 text-amber-600 dark:text-amber-500 text-xs bg-amber-50 dark:bg-amber-900/20 p-3 rounded">
                                    <AlertCircle className="w-4 h-4 shrink-0" />
                                    <p>如果您希望第一周期的中奖者在第二周期继续参与（自动补充），请选择 "仅当前周期排除"。</p>
                                </div>
                            </div>
                         </div>
                    </div>
                 )}
            </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;