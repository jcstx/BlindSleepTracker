import React, { useState, useEffect, useMemo } from 'react';
import { 
  Moon, 
  Sun, 
  Calendar, 
  BarChart3, 
  Plus, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  RotateCcw,
  Info,
  Smile,
  Meh,
  Frown,
  SmilePlus,
  FrownIcon,
  Trash2
} from 'lucide-react';
import { 
  format, 
  addDays, 
  isSameDay, 
  parseISO, 
  differenceInDays, 
  startOfDay 
} from 'date-fns';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  Cell,
  Legend,
  ComposedChart
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---

type SessionStatus = 'tracking' | 'revealing' | 'completed';

interface SleepEntry {
  date: string; // ISO string
  feeling: number; // 1-5 scale
  ahi?: number; // Optional until revealed
  comment?: string; // Optional user comment
}

interface TrackingSession {
  id: string;
  startDate: string;
  periodDays: number;
  entries: SleepEntry[];
  status: SessionStatus;
}

// --- Constants ---

const FEELINGS = [
  { value: 1, icon: FrownIcon, color: 'text-red-500', bg: 'bg-red-50', label: 'Exhausted' },
  { value: 2, icon: Frown, color: 'text-orange-500', bg: 'bg-orange-50', label: 'Tired' },
  { value: 3, icon: Meh, color: 'text-yellow-500', bg: 'bg-yellow-50', label: 'Okay' },
  { value: 4, icon: Smile, color: 'text-lime-500', bg: 'bg-lime-50', label: 'Rested' },
  { value: 5, icon: SmilePlus, color: 'text-green-500', bg: 'bg-green-50', label: 'Refreshed' },
];

// --- Components ---

export default function App() {
  const [session, setSession] = useState<TrackingSession | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [periodDays, setPeriodDays] = useState(5);
  const [history, setHistory] = useState<TrackingSession[]>([]);
  
  // Custom confirmation states
  const [confirmReveal, setConfirmReveal] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Load data
  useEffect(() => {
    const savedSession = localStorage.getItem('sleep_tracker_session');
    const savedHistory = localStorage.getItem('sleep_tracker_history');
    
    if (savedSession) setSession(JSON.parse(savedSession));
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  // Save data
  useEffect(() => {
    if (session) {
      localStorage.setItem('sleep_tracker_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('sleep_tracker_session');
    }
    localStorage.setItem('sleep_tracker_history', JSON.stringify(history));
  }, [session, history]);

  const startNewSession = () => {
    const newSession: TrackingSession = {
      id: crypto.randomUUID(),
      startDate: startOfDay(new Date()).toISOString(),
      periodDays: periodDays,
      entries: [],
      status: 'tracking',
    };
    setSession(newSession);
    setShowSetup(false);
  };

  const logFeeling = (feeling: number, comment?: string) => {
    if (!session) return;
    
    const today = startOfDay(new Date()).toISOString();
    const existingEntryIndex = session.entries.findIndex(e => isSameDay(parseISO(e.date), parseISO(today)));
    
    let newEntries = [...session.entries];
    if (existingEntryIndex >= 0) {
      newEntries[existingEntryIndex] = { 
        ...newEntries[existingEntryIndex], 
        feeling,
        comment: comment !== undefined ? comment : newEntries[existingEntryIndex].comment 
      };
    } else {
      newEntries.push({ date: today, feeling, comment });
    }

    const updatedSession: TrackingSession = {
      ...session,
      entries: newEntries,
    };

    // Check if period is over
    const daysElapsed = differenceInDays(startOfDay(new Date()), parseISO(session.startDate)) + 1;
    if (daysElapsed >= session.periodDays) {
      updatedSession.status = 'revealing';
    }

    setSession(updatedSession);
  };

  const saveAHI = (dateStr: string, ahi: number) => {
    if (!session) return;
    
    let newEntries = [...session.entries];
    const existingEntryIndex = newEntries.findIndex(e => isSameDay(parseISO(e.date), parseISO(dateStr)));
    
    if (existingEntryIndex >= 0) {
      newEntries[existingEntryIndex] = { ...newEntries[existingEntryIndex], ahi };
    } else {
      newEntries.push({ date: dateStr, feeling: 0, ahi });
    }

    const daysToEnter = Array.from({ length: session.periodDays })
      .map((_, i) => addDays(parseISO(session.startDate), i))
      .filter(d => differenceInDays(startOfDay(new Date()), d) >= 0);
    
    const allAhiEntered = daysToEnter.every(d => 
      newEntries.some(e => isSameDay(parseISO(e.date), d) && e.ahi !== undefined)
    );
    
    const updatedSession: TrackingSession = {
      ...session,
      entries: newEntries,
      status: allAhiEntered ? 'completed' : 'revealing',
    };

    if (allAhiEntered) {
      setHistory(prev => {
        const index = prev.findIndex(h => h.id === updatedSession.id);
        if (index >= 0) {
          const newHistory = [...prev];
          newHistory[index] = updatedSession;
          return newHistory;
        }
        return [updatedSession, ...prev];
      });
    }
    setSession(updatedSession);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Delete this assessment permanently?")) {
      setHistory(prev => prev.filter(h => h.id !== id));
      if (session?.id === id) setSession(null);
    }
  };

  const revealEarly = () => {
    if (session) {
      setSession({ ...session, status: 'revealing' });
      setConfirmReveal(false);
    }
  };

  const resetSession = () => {
    setSession(null);
    setConfirmReset(false);
  };

  const todayEntry = useMemo(() => {
    if (!session) return null;
    return session.entries.find(e => isSameDay(parseISO(e.date), new Date()));
  }, [session]);

  const daysRemaining = useMemo(() => {
    if (!session) return 0;
    const elapsed = differenceInDays(startOfDay(new Date()), parseISO(session.startDate));
    return Math.max(0, session.periodDays - elapsed);
  }, [session]);

  return (
    <div className="min-h-screen max-w-2xl mx-auto px-4 py-8 md:py-12">
      {/* Header */}
      <header className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight">Blind Sleep</h1>
          <p className="text-stone-500 text-sm mt-1">Focus on feeling, then the numbers.</p>
        </div>
        <div className="bg-stone-100 p-2 rounded-2xl">
          <Moon className="w-6 h-6 text-stone-600" />
        </div>
      </header>

      <main className="space-y-6">
        {!session && !showSetup && (
          <div className="card text-center py-12 space-y-6">
            <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mx-auto">
              <Plus className="w-10 h-10 text-stone-400" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-display font-semibold">Start a New Assessment</h2>
              <p className="text-stone-500 max-w-xs mx-auto">
                Set a period where you'll track your sleep quality without looking at your AHI.
              </p>
            </div>
            <button 
              onClick={() => setShowSetup(true)}
              className="btn-primary w-full sm:w-auto"
            >
              Begin Tracking
            </button>
          </div>
        )}

        {showSetup && (
          <div className="card space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-stone-400" />
              <h2 className="text-xl font-display font-semibold">Assessment Period</h2>
            </div>
            
            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-stone-700">Number of days</span>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[3, 5, 7, 10].map(d => (
                    <button
                      key={d}
                      onClick={() => setPeriodDays(d)}
                      className={cn(
                        "py-3 rounded-xl border transition-all font-medium",
                        periodDays === d 
                          ? "bg-stone-900 text-white border-stone-900" 
                          : "bg-white text-stone-600 border-stone-200 hover:border-stone-300"
                      )}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </label>

              <div className="bg-blue-50 p-4 rounded-2xl flex gap-3">
                <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                <p className="text-sm text-blue-700 leading-relaxed">
                  During these <strong>{periodDays} days</strong>, you should record how you feel each morning <strong>without checking your AHI</strong>. 
                  This prevents bias in your assessment.
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowSetup(false)} className="btn-secondary flex-1">Cancel</button>
              <button onClick={startNewSession} className="btn-primary flex-1">Start Session</button>
            </div>
          </div>
        )}

        {session && session.status === 'tracking' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            {/* Session Calendar Grid */}
            <div className="card bg-white border-stone-200 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-widest text-stone-400">Assessment Calendar</h3>
                <span className="text-[10px] font-medium text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">
                  Ends {format(addDays(parseISO(session.startDate), session.periodDays - 1), 'MMM d')}
                </span>
              </div>
              
              <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                {Array.from({ length: session.periodDays }).map((_, i) => {
                  const date = addDays(parseISO(session.startDate), i);
                  const entry = session.entries.find(e => isSameDay(parseISO(e.date), date));
                  const isToday = isSameDay(new Date(), date);
                  const feeling = entry ? FEELINGS.find(f => f.value === entry.feeling) : null;
                  
                  return (
                    <div 
                      key={i}
                      className={cn(
                        "aspect-square rounded-xl flex flex-col items-center justify-center border transition-all relative overflow-hidden",
                        entry 
                          ? cn(feeling?.bg, feeling?.color, "border-transparent") 
                          : isToday
                            ? "border-stone-900 bg-stone-50"
                            : "border-stone-100 bg-stone-50/50 text-stone-300"
                      )}
                    >
                      <span className={cn(
                        "text-[10px] font-bold mb-1",
                        entry ? "opacity-70" : isToday ? "text-stone-900" : "text-stone-400"
                      )}>
                        {format(date, 'd')}
                      </span>
                      {entry ? (
                        <feeling.icon className="w-4 h-4" />
                      ) : isToday ? (
                        <div className="w-1.5 h-1.5 bg-stone-900 rounded-full animate-pulse" />
                      ) : null}
                      
                      {isToday && !entry && (
                        <div className="absolute top-0 right-0 p-1">
                          <div className="w-1 h-1 bg-red-500 rounded-full" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              
              <div className="flex justify-between items-center pt-2">
                <p className="text-[10px] text-stone-400 font-medium">
                  {session.entries.length} of {session.periodDays} days logged
                </p>
                <div className="flex gap-1">
                  {FEELINGS.map(f => (
                    <div key={f.value} className={cn("w-2 h-2 rounded-full", f.bg.replace('bg-', 'bg-').replace('-50', '-400'))} title={f.label} />
                  ))}
                </div>
              </div>
            </div>

            {/* Daily Log Card */}
            <div className="card space-y-8">
              <div className="text-center space-y-2">
                <h2 className="text-2xl font-display font-semibold">How well rested do you feel?</h2>
                <p className="text-stone-500">Rate your morning feeling before checking any data.</p>
              </div>

              <div className="flex justify-between items-center max-w-sm mx-auto">
                {FEELINGS.map((f) => {
                  const Icon = f.icon;
                  const isSelected = todayEntry?.feeling === f.value;
                  return (
                    <button
                      key={f.value}
                      onClick={() => logFeeling(f.value)}
                      className="group flex flex-col items-center gap-2"
                    >
                      <div className={cn(
                        "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300",
                        isSelected 
                          ? cn(f.bg, f.color, "scale-110 shadow-lg shadow-stone-200") 
                          : "bg-stone-50 text-stone-300 group-hover:bg-stone-100 group-hover:text-stone-400"
                      )}>
                        <Icon className={cn("w-8 h-8", isSelected && "animate-in zoom-in duration-300")} />
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold uppercase tracking-tighter transition-opacity",
                        isSelected ? "opacity-100 text-stone-900" : "opacity-0"
                      )}>
                        {f.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-stone-400 px-1">Notes (Optional)</label>
                <textarea
                  placeholder="Any specific symptoms, dreams, or disturbances?"
                  value={todayEntry?.comment || ''}
                  onChange={(e) => {
                    if (todayEntry) {
                      logFeeling(todayEntry.feeling, e.target.value);
                    } else {
                      // If no feeling selected yet, we can't really log a comment easily without a feeling
                      // but we can allow them to type and then save it when they click a feeling
                    }
                  }}
                  className="w-full bg-stone-50 border-none rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-stone-900 outline-none min-h-[80px] resize-none"
                />
              </div>

              {todayEntry && (
                <div className="bg-green-50 p-4 rounded-2xl flex items-center justify-center gap-2 text-green-700 animate-in slide-in-from-top-2 duration-300">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-medium">Logged for today! See you tomorrow.</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 items-center">
              {!confirmReveal ? (
                <button 
                  onClick={() => setConfirmReveal(true)}
                  className="btn-secondary w-full border-amber-200 text-amber-700 hover:bg-amber-50"
                >
                  Reveal AHI Early
                </button>
              ) : (
                <div className="card bg-amber-50 border-amber-200 w-full space-y-4 animate-in zoom-in-95 duration-200">
                  <p className="text-sm text-amber-800 font-medium text-center">Reveal AHI and end blind period?</p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmReveal(false)} className="btn-secondary flex-1 py-2 text-sm">Cancel</button>
                    <button onClick={revealEarly} className="btn-primary bg-amber-600 hover:bg-amber-700 flex-1 py-2 text-sm">Yes, Reveal</button>
                  </div>
                </div>
              )}
              
              {!confirmReset ? (
                <button 
                  onClick={() => setConfirmReset(true)}
                  className="flex items-center gap-2 text-stone-400 hover:text-stone-600 text-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset Session
                </button>
              ) : (
                <div className="card bg-red-50 border-red-100 w-full space-y-4 animate-in zoom-in-95 duration-200">
                  <p className="text-sm text-red-800 font-medium text-center">Reset everything? Progress will be lost.</p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmReset(false)} className="btn-secondary flex-1 py-2 text-sm">Cancel</button>
                    <button onClick={resetSession} className="btn-primary bg-red-600 hover:bg-red-700 flex-1 py-2 text-sm">Reset</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {session && session.status === 'revealing' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="card border-amber-200 bg-amber-50/30">
              <div className="flex gap-4">
                <div className="bg-amber-100 p-3 rounded-2xl shrink-0">
                  <BarChart3 className="w-6 h-6 text-amber-600" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-xl font-display font-semibold">Correlation Phase</h2>
                  <p className="text-stone-600 text-sm leading-relaxed">
                    Great job! You've completed your blind assessment. Now it's time to enter your AHI numbers for each day to see the correlation.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {Array.from({ length: session.periodDays }).map((_, i) => {
                const date = addDays(parseISO(session.startDate), i);
                const entry = session.entries.find(e => isSameDay(parseISO(e.date), date));
                const feeling = entry ? FEELINGS.find(f => f.value === entry.feeling) : null;
                const Icon = feeling?.icon || Meh;
                
                // Only show entry fields for days that have passed or are today
                const isPastOrToday = differenceInDays(startOfDay(new Date()), date) >= 0;
                if (!isPastOrToday && !entry) return null;

                return (
                  <div key={date.toISOString()} className="card space-y-4 py-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center", 
                          feeling ? feeling.bg : "bg-stone-100", 
                          feeling ? feeling.color : "text-stone-300"
                        )}>
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{format(date, 'EEEE, MMM do')}</p>
                          <p className="text-xs text-stone-500">{feeling ? `${feeling.label} Feeling` : "No feeling logged"}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-stone-400 uppercase">AHI:</span>
                        <input 
                          type="number"
                          step="0.1"
                          placeholder="0.0"
                          defaultValue={entry?.ahi}
                          onBlur={(e) => {
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val)) saveAHI(date.toISOString(), val);
                          }}
                          className="w-20 bg-stone-100 border-none rounded-xl px-3 py-2 text-right font-mono focus:ring-2 focus:ring-stone-900 outline-none"
                        />
                      </div>
                    </div>
                    {entry?.comment && (
                      <div className="bg-stone-50 p-3 rounded-xl text-xs text-stone-600 italic">
                        "{entry.comment}"
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {session && session.status === 'completed' && (
          <div className="space-y-6 animate-in fade-in duration-700">
            <div className="card space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-display font-semibold">Correlation Results</h2>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setSession({ ...session, status: 'revealing' })}
                    className="p-2 text-stone-400 hover:text-stone-900 transition-colors"
                    title="Edit Data"
                  >
                    <BarChart3 className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => setSession(null)}
                    className="p-2 text-stone-400 hover:text-stone-900 transition-colors"
                    title="Close"
                  >
                    <Plus className="w-6 h-6 rotate-45" />
                  </button>
                </div>
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={session.entries}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(str) => format(parseISO(str), 'MMM d')}
                      tick={{ fontSize: 10, fill: '#a8a29e' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      yAxisId="left"
                      domain={[0, 5]}
                      tick={{ fontSize: 10, fill: '#a8a29e' }}
                      axisLine={false}
                      tickLine={false}
                      label={{ value: 'Feeling', angle: -90, position: 'insideLeft', style: { fontSize: 10, fill: '#a8a29e' } }}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 10, fill: '#a8a29e' }}
                      axisLine={false}
                      tickLine={false}
                      label={{ value: 'AHI', angle: 90, position: 'insideRight', style: { fontSize: 10, fill: '#a8a29e' } }}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      labelFormatter={(str) => format(parseISO(str as string), 'EEEE, MMM do')}
                    />
                    <Legend verticalAlign="top" height={36} iconType="circle" />
                    <Bar 
                      yAxisId="left" 
                      dataKey="feeling" 
                      name="Subjective Feeling" 
                      radius={[4, 4, 0, 0]}
                      barSize={32}
                    >
                      {session.entries.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={FEELINGS.find(f => f.value === entry.feeling)?.color.replace('text-', '') || '#ccc'} fillOpacity={0.6} />
                      ))}
                    </Bar>
                    <Line 
                      yAxisId="right" 
                      type="monotone" 
                      dataKey="ahi" 
                      name="Objective AHI" 
                      stroke="#1c1917" 
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#1c1917', strokeWidth: 2, stroke: '#fff' }}
                      activeDot={{ r: 6 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-stone-50 p-4 rounded-2xl space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400">Insights</h4>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {session.entries.length > 0 && (
                    <>
                      Your average feeling was <strong>{FEELINGS.find(f => f.value === Math.round(session.entries.reduce((acc, curr) => acc + curr.feeling, 0) / session.entries.length))?.label}</strong>, 
                      while your average AHI was <strong>{(session.entries.reduce((acc, curr) => acc + (curr.ahi || 0), 0) / session.entries.length).toFixed(1)}</strong>.
                    </>
                  )}
                </p>
              </div>

              <div className="card bg-stone-50 border-none space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400">Feeling vs AHI Correlation</h4>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={FEELINGS.map(f => ({
                      name: f.label,
                      avgAhi: session.entries.filter(e => e.feeling === f.value).length > 0
                        ? (session.entries.filter(e => e.feeling === f.value).reduce((acc, curr) => acc + (curr.ahi || 0), 0) / session.entries.filter(e => e.feeling === f.value).length).toFixed(1)
                        : 0,
                      count: session.entries.filter(e => e.feeling === f.value).length
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} label={{ value: 'Avg AHI', angle: -90, position: 'insideLeft', style: { fontSize: 10, fill: '#a8a29e' } }} />
                      <Tooltip 
                        cursor={{ fill: '#f3f4f6' }}
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                      />
                      <Bar dataKey="avgAhi" name="Average AHI" radius={[4, 4, 0, 0]}>
                        {FEELINGS.map((f, index) => (
                          <Cell key={`cell-${index}`} fill={f.color.replace('text-', '')} fillOpacity={0.8} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-stone-400 text-center italic">Lower AHI usually correlates with better feelings. Does your data match?</p>
              </div>

              {session.entries.some(e => e.comment) && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400 px-1">Daily Notes</h4>
                  <div className="space-y-3">
                    {session.entries.filter(e => e.comment).map(e => (
                      <div key={e.date} className="bg-stone-50 p-4 rounded-2xl">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-stone-500">{format(parseISO(e.date), 'MMM d')}</span>
                          <span className={cn("text-[10px] font-bold uppercase px-2 py-0.5 rounded-full", FEELINGS.find(f => f.value === e.feeling)?.bg, FEELINGS.find(f => f.value === e.feeling)?.color)}>
                            {FEELINGS.find(f => f.value === e.feeling)?.label}
                          </span>
                        </div>
                        <p className="text-sm text-stone-600 italic leading-relaxed">"{e.comment}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setSession(null)} className="btn-primary flex-1">Start New Assessment</button>
            </div>
          </div>
        )}

        {/* History Section */}
        {history.length > 0 && !session && !showSetup && (
          <div className="space-y-4 animate-in fade-in duration-1000 delay-300">
            <h3 className="text-sm font-bold uppercase tracking-widest text-stone-400 px-2">Previous Assessments</h3>
            <div className="space-y-3">
              {history.map((h) => (
                <div 
                  key={h.id}
                  onClick={() => setSession(h)}
                  className="card w-full flex items-center justify-between py-4 hover:border-stone-400 transition-colors text-left group"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-stone-100 p-2 rounded-xl">
                      <Calendar className="w-5 h-5 text-stone-500" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{format(parseISO(h.startDate), 'MMM d')} - {format(addDays(parseISO(h.startDate), h.periodDays - 1), 'MMM d, yyyy')}</p>
                      <p className="text-xs text-stone-500">{h.periodDays} days tracked</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => deleteHistoryItem(h.id, e)}
                      className="p-2 text-stone-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronRight className="w-5 h-5 text-stone-300" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="mt-20 text-center text-stone-400 text-xs">
        <p>© {new Date().getFullYear()} Blind Sleep Tracker</p>
        <p className="mt-1 italic">"The numbers don't feel, you do."</p>
      </footer>
    </div>
  );
}
