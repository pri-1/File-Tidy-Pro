
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  FolderIcon, 
  FileIcon, 
  PlayIcon, 
  PlusIcon, 
  CheckCircleIcon, 
  LayoutDashboardIcon,
  Trash2Icon,
  TerminalIcon,
  AlertCircleIcon,
  Loader2Icon,
  ChevronRightIcon,
  DownloadIcon,
  GithubIcon,
  ShieldCheckIcon,
  FolderOpenIcon,
  // Added InfoIcon to resolve "Cannot find name 'InfoIcon'" error
  InfoIcon
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { FileObject } from './types';
import { CATEGORY_MAP, COLORS } from './constants';

interface LogEntry {
  id: string;
  msg: string;
  type: 'info' | 'error' | 'success' | 'process';
  timestamp: string;
}

const App: React.FC = () => {
  const [files, setFiles] = useState<FileObject[]>([]);
  const [isOrganizing, setIsOrganizing] = useState(false);
  const [activeTab, setActiveTab] = useState<'setup' | 'workspace'>('setup');
  const [progress, setProgress] = useState(0);
  const [currentAction, setCurrentAction] = useState<string | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  
  const logEndRef = useRef<HTMLDivElement>(null);

  const addLog = (msg: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [{
      id: Math.random().toString(36).substr(2, 9),
      msg,
      type,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    }, ...prev]);
  };

  useEffect(() => {
    if (logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  const connectToFolder = async () => {
    try {
      // @ts-ignore - showDirectoryPicker is a modern API
      const handle = await window.showDirectoryPicker({
        mode: 'readwrite'
      });
      setDirectoryHandle(handle);
      addLog(`Connected to: ${handle.name}`, 'success');
      setActiveTab('workspace');
      await scanDirectory(handle);
    } catch (err: any) {
      addLog(`Connection failed: ${err.message}`, 'error');
    }
  };

  const scanDirectory = async (handle: FileSystemDirectoryHandle) => {
    const foundFiles: FileObject[] = [];
    addLog('Scanning directory contents...', 'process');
    
    // @ts-ignore
    for await (const entry of handle.values()) {
      if (entry.kind === 'file') {
        // Cast entry to FileSystemFileHandle to access getFile() because it is not available on base FileSystemHandle
        const file = await (entry as FileSystemFileHandle).getFile();
        const ext = '.' + file.name.split('.').pop()?.toLowerCase();
        foundFiles.push({
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          extension: ext,
          size: Math.floor(file.size / 1024),
          type: file.type || ext.substring(1).toUpperCase(),
          status: 'pending'
        });
      }
    }
    setFiles(foundFiles);
    addLog(`Found ${foundFiles.length} files to organize`, 'info');
  };

  const executeRealSorter = async () => {
    if (!directoryHandle || files.length === 0) return;
    
    setIsOrganizing(true);
    setProgress(0);
    setShowLogs(true);
    addLog('CRITICAL: Modifying local file system...', 'info');

    let processedCount = 0;
    let errorCount = 0;

    for (let i = 0; i < files.length; i++) {
      const fileObj = files[i];
      const targetFolderName = CATEGORY_MAP[fileObj.extension] || 'Other files';
      
      setCurrentAction(`Moving: ${fileObj.name}`);
      
      try {
        // 1. Get or Create the sub-folder
        const subFolderHandle = await directoryHandle.getDirectoryHandle(targetFolderName, { create: true });
        
        // 2. Get the file handle from original location
        const fileHandle = await directoryHandle.getFileHandle(fileObj.name);
        
        // 3. Move the file (The Browser Move API)
        // @ts-ignore
        await fileHandle.move(subFolderHandle);
        
        addLog(`REAL MOVE: ${fileObj.name} -> ${targetFolderName}/`, 'success');
        processedCount++;
        
        setFiles(prev => prev.map((f, idx) => {
          if (idx === i) return { ...f, status: 'organized', targetFolder: targetFolderName };
          return f;
        }));
      } catch (err: any) {
        errorCount++;
        addLog(`PERMISSION ERROR: Could not move ${fileObj.name}. ${err.message}`, 'error');
      }
      
      setProgress(Math.round(((i + 1) / files.length) * 100));
      await new Promise(r => setTimeout(r, 200)); // Small delay for visual feedback
    }

    setIsOrganizing(false);
    setCurrentAction('Done');
    addLog(`Organization Complete. Success: ${processedCount}, Failed: ${errorCount}`, 'info');
  };

  const groupedFolders = useMemo(() => {
    const groups: Record<string, FileObject[]> = {};
    files.forEach(f => {
      if (f.status === 'organized' && f.targetFolder) {
        if (!groups[f.targetFolder]) groups[f.targetFolder] = [];
        groups[f.targetFolder].push(f);
      }
    });
    return Object.entries(groups).map(([name, files]) => ({ name, files }));
  }, [files]);

  return (
    <div className="min-h-screen bg-[#FDFDFD] flex flex-col h-screen overflow-hidden text-slate-900">
      {/* Top Navigation */}
      <nav className="border-b border-slate-100 px-6 py-4 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-600 p-2 rounded-xl shadow-lg shadow-blue-100">
            <LayoutDashboardIcon className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="font-black text-lg tracking-tight">FileTidy Pro</h1>
            <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              <ShieldCheckIcon size={12} className="text-emerald-500" />
              <span>Real File System Access</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => window.open('https://github.com', '_blank')}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all border border-slate-100"
          >
            <GithubIcon size={16} />
            <span>View on GitHub</span>
          </button>
          {!directoryHandle ? (
            <button 
              onClick={connectToFolder}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-xs font-black shadow-xl shadow-blue-100 hover:bg-blue-700 active:scale-95 transition-all flex items-center space-x-2"
            >
              <FolderOpenIcon size={16} />
              <span>Connect Folder</span>
            </button>
          ) : (
            <button 
              onClick={executeRealSorter}
              disabled={isOrganizing || files.length === 0}
              className="bg-emerald-600 text-white px-5 py-2.5 rounded-xl text-xs font-black shadow-xl shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {isOrganizing ? <Loader2Icon className="animate-spin" size={16} /> : <PlayIcon size={16} fill="currentColor" />}
              <span>{isOrganizing ? 'MOVING...' : 'RUN REAL SORTER'}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Workspace Area */}
        <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
          {activeTab === 'setup' && !directoryHandle ? (
            <div className="max-w-3xl mx-auto space-y-12 py-10">
              <div className="text-center space-y-4">
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Turn Mess into Order.</h2>
                <p className="text-slate-500 font-medium max-w-lg mx-auto leading-relaxed">
                  This tool uses the native Python logic to categorize your real files. No data leaves your computer—everything happens locally in your browser.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <DownloadIcon size={24} />
                  </div>
                  <h4 className="font-black text-lg mb-3">1. Select Downloads</h4>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">Click "Connect Folder" and choose your browser's Downloads folder or your Desktop.</p>
                </div>
                <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
                  <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <ShieldCheckIcon size={24} />
                  </div>
                  <h4 className="font-black text-lg mb-3">2. Grant Edit Rights</h4>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">Browsers require explicit permission to move files. Click "Allow" on the system prompt.</p>
                </div>
              </div>

              <div className="bg-slate-900 text-white p-10 rounded-[40px] shadow-2xl relative overflow-hidden">
                <div className="relative z-10">
                  <h4 className="text-xl font-black mb-6 flex items-center">
                    <GithubIcon className="mr-3" /> GitHub Installation
                  </h4>
                  <div className="space-y-4 font-mono text-sm text-blue-300">
                    <p className="flex items-start">
                      <ChevronRightIcon className="text-blue-500 mr-2 mt-1 shrink-0" size={14} />
                      <span>git clone https://github.com/user/filetidy.git</span>
                    </p>
                    <p className="flex items-start">
                      <ChevronRightIcon className="text-blue-500 mr-2 mt-1 shrink-0" size={14} />
                      <span>cd filetidy && npm install</span>
                    </p>
                    <p className="flex items-start">
                      <ChevronRightIcon className="text-blue-500 mr-2 mt-1 shrink-0" size={14} />
                      <span>npm start</span>
                    </p>
                  </div>
                  <button 
                    onClick={connectToFolder}
                    className="mt-10 bg-white text-slate-900 px-8 py-4 rounded-2xl font-black text-sm hover:bg-blue-50 transition-all flex items-center space-x-2 shadow-xl shadow-black/20"
                  >
                    <PlayIcon size={16} fill="currentColor" />
                    <span>Get Started Now</span>
                  </button>
                </div>
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl"></div>
              </div>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">Active Directory</h3>
                  <p className="text-sm font-medium text-slate-400">Path: /Root/{directoryHandle?.name}</p>
                </div>
                <button onClick={() => scanDirectory(directoryHandle!)} className="text-blue-600 text-xs font-black uppercase hover:underline">Refresh Scan</button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {files.map(file => (
                  <div key={file.id} className={`p-5 rounded-3xl border-2 transition-all bg-white flex items-center space-x-4 ${file.status === 'organized' ? 'border-emerald-100 opacity-60' : 'border-slate-50 shadow-sm'}`}>
                    <div className={`p-3 rounded-2xl ${file.status === 'organized' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                      <FileIcon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate text-slate-800">{file.name}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">{file.extension}</span>
                        {file.status === 'organized' && (
                          <span className="text-[9px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Sorted into {file.targetFolder}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Script Log Panel */}
        <div className={`w-96 bg-slate-950 border-l border-white/5 flex flex-col transition-all duration-300 ${showLogs ? 'mr-0' : '-mr-96'}`}>
          <div className="p-6 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <TerminalIcon className="text-blue-400" size={16} />
              <span className="text-[10px] font-black text-white uppercase tracking-widest">Script Execution Log</span>
            </div>
            <button onClick={() => setLogs([])} className="text-white/30 hover:text-white transition-colors">
              <Trash2Icon size={14} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-3 font-mono text-[11px] leading-relaxed">
            {logs.map(log => (
              <div key={log.id} className="flex space-x-2 animate-in fade-in slide-in-from-right-2">
                <span className="text-white/20 shrink-0">[{log.timestamp}]</span>
                <span className={`
                  ${log.type === 'success' ? 'text-emerald-400' : ''}
                  ${log.type === 'error' ? 'text-rose-400' : ''}
                  ${log.type === 'process' ? 'text-blue-400' : ''}
                  ${log.type === 'info' ? 'text-white/60' : ''}
                `}>
                  {log.msg}
                </span>
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
          <div className="p-4 bg-slate-900 border-t border-white/5">
            {isOrganizing && (
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-black text-blue-400">
                  <span className="truncate max-w-[150px]">{currentAction}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating Log Toggle */}
      <button 
        onClick={() => setShowLogs(!showLogs)}
        className="fixed bottom-6 right-6 p-4 rounded-2xl bg-slate-900 text-white shadow-2xl hover:scale-110 active:scale-95 transition-all z-[60]"
      >
        <TerminalIcon size={20} />
      </button>

      {/* Status Bar */}
      <footer className="bg-white border-t border-slate-100 px-6 py-2 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2">
            <div className={`w-1.5 h-1.5 rounded-full ${directoryHandle ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            <span>{directoryHandle ? `Connected to ${directoryHandle.name}` : 'No Active Directory'}</span>
          </div>
          <div className="flex items-center space-x-2">
            <InfoIcon size={12} />
            <span>Engine: Python 3.x Optimized Node Simulation</span>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <span>License: MIT</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
