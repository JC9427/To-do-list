import { useState, useEffect, useMemo, FormEvent } from 'react';
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Circle, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  StickyNote,
  AlertCircle,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  UploadCloud
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

enum TaskStatus {
  PENDING = 'Pending',
  IN_PROGRESS = 'In Progress',
  COMPLETED = 'Completed'
}

interface Task {
  id: string;
  title: string;
  deadline: string;
  status: TaskStatus;
  notes: string;
  createdAt: number;
}

const SHEETS_WEB_APP_URL = import.meta.env.VITE_GOOGLE_SHEETS_WEB_APP_URL || '';

// --- Components ---

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('jesstask-items');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'All'>('All');
  
  // Form State
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<TaskStatus>(TaskStatus.PENDING);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sheetSyncStatus, setSheetSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');

  // Persist tasks
  useEffect(() => {
    localStorage.setItem('jesstask-items', JSON.stringify(tasks));
  }, [tasks]);

  const syncTasksToSheet = async (nextTasks: Task[]) => {
    if (!SHEETS_WEB_APP_URL) {
      setSheetSyncStatus('idle');
      return;
    }

    setSheetSyncStatus('syncing');

    try {
      await fetch(SHEETS_WEB_APP_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'replace_all',
          tasks: nextTasks,
        }),
      });
      setSheetSyncStatus('synced');
    } catch (error) {
      console.error('Failed to sync tasks to Google Sheets', error);
      setSheetSyncStatus('error');
    }
  };

  // Sync the whole current task list so edits and deletes are reflected.
  useEffect(() => {
    syncTasksToSheet(tasks);
  }, [tasks]);

  // Derived State
  const filteredAndSortedTasks = useMemo(() => {
    return tasks
      .filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'All' || task.status === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        // Sort by deadline ascending
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
  }, [tasks, searchTerm, statusFilter]);

  const stats = useMemo(() => {
    return {
      total: tasks.length,
      completed: tasks.filter(t => t.status === TaskStatus.COMPLETED).length,
      pending: tasks.filter(t => t.status !== TaskStatus.COMPLETED).length
    };
  }, [tasks]);

  const syncLabel = !SHEETS_WEB_APP_URL
    ? '尚未設定試算表同步'
    : sheetSyncStatus === 'syncing'
      ? '同步中...'
      : sheetSyncStatus === 'synced'
        ? '已同步到試算表'
        : sheetSyncStatus === 'error'
          ? '試算表同步失敗'
          : '同步到試算表';

  // Actions
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingId) {
      setTasks(prev => prev.map(t => t.id === editingId ? {
        ...t,
        title,
        deadline,
        status,
        notes
      } : t));
      setEditingId(null);
    } else {
      const newTask: Task = {
        id: crypto.randomUUID(),
        title,
        deadline,
        status,
        notes,
        createdAt: Date.now()
      };
      setTasks(prev => [newTask, ...prev]);
    }

    // Reset Form
    setTitle('');
    setDeadline('');
    setStatus(TaskStatus.PENDING);
    setNotes('');
    setIsFormOpen(false);
  };

  const handleEdit = (task: Task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setDeadline(task.deadline);
    setStatus(task.status);
    setNotes(task.notes);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('確定要刪除此任務嗎？')) {
      setTasks(prev => prev.filter(t => t.id !== id));
    }
  };

  const toggleStatus = (id: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id === id) {
        const nextStatus = t.status === TaskStatus.COMPLETED 
          ? TaskStatus.PENDING 
          : TaskStatus.COMPLETED;
        return { ...t, status: nextStatus };
      }
      return t;
    }));
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 mb-1">
              JessTask
            </h1>
            <p className="text-slate-500 font-medium">整理思緒，專注當下</p>
          </div>
          
          <div className="flex items-center gap-3 bg-white p-1 rounded-2xl shadow-sm border border-slate-100">
            <div className="px-4 py-2 text-center">
              <span className="block text-xl font-bold text-slate-800">{stats.total}</span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">總數</span>
            </div>
            <div className="w-px h-8 bg-slate-100"></div>
            <div className="px-4 py-2 text-center">
              <span className="block text-xl font-bold text-emerald-600">{stats.completed}</span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">已完成</span>
            </div>
            <div className="w-px h-8 bg-slate-100"></div>
            <div className="px-4 py-2 text-center">
              <span className="block text-xl font-bold text-amber-500">{stats.pending}</span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">待辦</span>
            </div>
          </div>
        </header>

        {/* Controls */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="搜尋任務..."
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400 transition-all shadow-sm rtl:pr-10 rtl:pl-4"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select 
              className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 appearance-none focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400 transition-all shadow-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="All">所有狀態</option>
              <option value={TaskStatus.PENDING}>待處理</option>
              <option value={TaskStatus.IN_PROGRESS}>進行中</option>
              <option value={TaskStatus.COMPLETED}>已完成</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
          </div>

          <button 
            onClick={() => {
              setEditingId(null);
              setTitle('');
              setDeadline('');
              setNotes('');
              setStatus(TaskStatus.PENDING);
              setIsFormOpen(true);
            }}
            className="bg-slate-950 text-white rounded-xl py-2.5 px-6 flex items-center justify-center gap-2 hover:bg-slate-800 transition-all shadow-lg shadow-slate-200 font-medium active:scale-95"
          >
            <Plus className="w-5 h-5" />
            新任務
          </button>
        </div>

        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={() => syncTasksToSheet(tasks)}
            disabled={!SHEETS_WEB_APP_URL || sheetSyncStatus === 'syncing'}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition-all hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            title={SHEETS_WEB_APP_URL ? 'Sync all tasks to Google Sheets' : 'Set VITE_GOOGLE_SHEETS_WEB_APP_URL first'}
          >
            <UploadCloud className="h-4 w-4" />
            {syncLabel}
          </button>
        </div>

        {/* Task Form Modal */}
        <AnimatePresence>
          {isFormOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsFormOpen(false)}
                className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="fixed inset-0 m-auto w-full max-w-lg h-fit bg-white rounded-3xl shadow-2xl z-50 p-6 md:p-8"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {editingId ? '編輯任務' : '新增新任務'}
                  </h2>
                  <button 
                    onClick={() => setIsFormOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
                  >
                    <Plus className="w-6 h-6 rotate-45" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400">任務名稱</label>
                    <input 
                      autoFocus
                      required
                      type="text" 
                      placeholder="例如：準備專案簡報"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400 transition-all"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">截止時間</label>
                      <input 
                        type="datetime-local" 
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400 transition-all font-mono text-sm"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400">目前狀態</label>
                      <div className="relative">
                        <select 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 appearance-none focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400 transition-all"
                          value={status}
                          onChange={(e) => setStatus(e.target.value as TaskStatus)}
                        >
                          <option value={TaskStatus.PENDING}>待處理</option>
                          <option value={TaskStatus.IN_PROGRESS}>進行中</option>
                          <option value={TaskStatus.COMPLETED}>已完成</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400">備註</label>
                    <textarea 
                      rows={4}
                      placeholder="記錄細節或重要資訊..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-slate-900/5 focus:border-slate-400 transition-all resize-none"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    ></textarea>
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-slate-950 text-white rounded-xl py-4 font-bold tracking-tight hover:bg-slate-800 transition-all shadow-xl shadow-slate-100 active:scale-95"
                  >
                    {editingId ? '儲存變更' : '建立任務'}
                  </button>
                </form>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Task List */}
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredAndSortedTasks.length > 0 ? (
              filteredAndSortedTasks.map((task) => (
                <motion.div
                  layout
                  key={task.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="group bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-start gap-4"
                >
                  <button 
                    onClick={() => toggleStatus(task.id)}
                    className={`shrink-0 mt-1 md:mt-0 pt-0.5 transition-colors ${
                      task.status === TaskStatus.COMPLETED ? 'text-emerald-500' : 'text-slate-300 group-hover:text-slate-400'
                    }`}
                  >
                    {task.status === TaskStatus.COMPLETED ? (
                      <CheckCircle2 className="w-7 h-7" />
                    ) : (
                      <Circle className="w-7 h-7" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="min-w-0">
                        <h3 className={`text-lg font-bold truncate transition-all ${
                          task.status === TaskStatus.COMPLETED ? 'text-slate-400 line-through' : 'text-slate-800'
                        }`}>
                          {task.title}
                        </h3>
                        {task.deadline && (
                          <div className={`flex items-center gap-1.5 text-xs font-medium mt-1 ${
                            new Date(task.deadline).getTime() < Date.now() && task.status !== TaskStatus.COMPLETED
                              ? 'text-rose-500' 
                              : 'text-slate-500'
                          }`}>
                            <Clock className="w-3.5 h-3.5" />
                            <span>截止：{new Date(task.deadline).toLocaleString('zh-TW', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</span>
                            {new Date(task.deadline).getTime() < Date.now() && task.status !== TaskStatus.COMPLETED && (
                              <span className="bg-rose-50 px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold">已逾期</span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleEdit(task)}
                          className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-600 transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDelete(task.id)}
                          className="p-2 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {task.notes && (
                      <div className="flex items-start gap-2 text-sm text-slate-500 bg-slate-50 rounded-xl p-3 border border-slate-100 mt-3 italic leading-relaxed">
                        <StickyNote className="w-4 h-4 shrink-0 mt-0.5 text-slate-300" />
                        <p className="whitespace-pre-wrap">{task.notes}</p>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                       <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                         task.status === TaskStatus.COMPLETED ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                         task.status === TaskStatus.IN_PROGRESS ? 'bg-blue-50 text-blue-700 border-blue-100' :
                         'bg-slate-100 text-slate-600 border-slate-200'
                       }`}>
                         {task.status === TaskStatus.COMPLETED ? '已完成' :
                          task.status === TaskStatus.IN_PROGRESS ? '進行中' : '待處理'}
                       </span>
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white border border-dashed border-slate-200 rounded-[32px]"
                >
                  <div className="bg-slate-50 p-6 rounded-full mb-4">
                    <AlertCircle className="w-12 h-12 text-slate-300" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 mb-1">尚無任務</h3>
                  <p className="text-slate-500 max-w-xs mx-auto">
                    看來你現在很輕鬆！點擊「新任務」按鈕開始規劃你的一天。
                  </p>
                </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* Footer */}
        <footer className="mt-12 pt-8 border-t border-slate-100 text-center">
          <p className="text-slate-400 text-xs font-medium tracking-widest uppercase">
            Designed for Clarity & Focus
          </p>
        </footer>
      </div>
    </div>
  );
}
