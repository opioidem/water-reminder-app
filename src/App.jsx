import React, { useState, useEffect, useCallback } from 'react'
import { Capacitor } from '@capacitor/core'

// ─── Storage Helpers ───────────────────────────────────────────
const STORAGE_KEY = 'hydrate_data'

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return {
    dailyGoal: 2000,
    history: {},
    reminders: { enabled: false, intervalMinutes: 30 },
    lastReminder: null,
    sleepMode: { enabled: false, bedtime: '22:00', wakeTime: '07:00' },
    fasting: { active: false, startedAt: null, sessions: [] },
    paused: false,
  }
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10)
}

function getDayTotal(history, dayKey) {
  return history[dayKey] || 0
}

// ─── Sleep Mode Helpers ───────────────────────────────────────
function isSleepTime(data) {
  if (!data.sleepMode.enabled) return false
  const now = new Date()
  const curMin = now.getHours() * 60 + now.getMinutes()
  const [bh, bm] = data.sleepMode.bedtime.split(':').map(Number)
  const [wh, wm] = data.sleepMode.wakeTime.split(':').map(Number)
  const bedMin = bh * 60 + bm
  const wakeMin = wh * 60 + wm
  if (bedMin > wakeMin) {
    return curMin >= bedMin || curMin < wakeMin
  }
  return curMin >= bedMin && curMin < wakeMin
}

// ─── Icons (inline SVG) ────────────────────────────────────────
const GlassIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2h8l-1 18H9L8 2z" />
    <path d="M7 6h10" />
  </svg>
)

const BottleIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 2h6v4l3 3v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l3-3V2z" />
    <path d="M9 2h6" />
    <path d="M7 14h10" />
  </svg>
)

const CupIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 3H7a2 2 0 0 0-2 2v2a8 8 0 0 0 8 8 8 8 0 0 0 8-8V5a2 2 0 0 0-2-2z" />
    <path d="M17 13v4a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-4" />
  </svg>
)

const BellIcon = ({ active }) => (
  <svg viewBox="0 0 24 24" fill={active ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
)

const ChartIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" />
  </svg>
)

const SettingsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
)

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
)

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6L9 17l-5-5" />
  </svg>
)

// ─── Progress Ring ─────────────────────────────────────────────
function ProgressRing({ progress, size = 200, strokeWidth = 12 }) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (progress / 100) * circumference

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        <linearGradient id="waterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#06b6d4" />
          <stop offset="100%" stopColor="#3b82f6" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none"
        stroke="#1e3a5f"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2} cy={size / 2} r={radius}
        fill="none"
        stroke="url(#waterGrad)"
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        filter="url(#glow)"
        style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4,0,0.2,1)' }}
      />
    </svg>
  )
}

// ─── Water Drop Animation ──────────────────────────────────────
function WaterDrops({ count }) {
  return (
    <div style={{ position: 'relative', width: 200, height: 200 }}>
      <ProgressRing progress={count.progress} />
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ fontSize: 42, lineHeight: 1, fontWeight: 700, color: '#f0f9ff' }}>
          {count.current}
        </div>
        <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          / {count.goal} ml
        </div>
        <div style={{
          fontSize: 13, color: 'var(--accent-cyan)', marginTop: 8,
          background: 'rgba(6,182,212,0.15)', padding: '3px 12px',
          borderRadius: 20, fontWeight: 500,
        }}>
          {Math.round(count.progress)}%
        </div>
      </div>
    </div>
  )
}

// ─── Quick Add Button ──────────────────────────────────────────
function QuickAddButton({ ml, label, icon, onClick, color }) {
  const [pressed, setPressed] = useState(false)
  return (
    <button
      onClick={() => { setPressed(true); onClick(ml); setTimeout(() => setPressed(false), 200) }}
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
        background: pressed ? color : 'var(--bg-card)',
        border: `1px solid ${color}44`,
        borderRadius: 16, padding: '16px 12px',
        cursor: 'pointer', color: 'var(--text-primary)',
        transition: 'all 0.15s ease',
        minWidth: 80, flex: 1,
        boxShadow: pressed ? `0 0 20px ${color}66` : 'none',
      }}
    >
      <span style={{ fontSize: 28, filter: 'drop-shadow(0 0 6px ' + color + ')' }}>
        {icon}
      </span>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ml}ml</span>
    </button>
  )
}

// ─── Reminder Toggle ───────────────────────────────────────────
function ReminderSection({ reminders, onToggle, onIntervalChange }) {
  const intervals = [15, 30, 45, 60, 90, 120]
  return (
    <div style={{ background: 'var(--bg-card)', borderRadius: 20, padding: 20, marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22 }}>{reminders.enabled ? '🔔' : '🔕'}</span>
          <span style={{ fontWeight: 600, fontSize: 16 }}>Reminders</span>
        </div>
        <button
          onClick={() => onToggle(!reminders.enabled)}
          style={{
            width: 52, height: 28, borderRadius: 14, border: 'none', cursor: 'pointer',
            background: reminders.enabled ? 'var(--accent-blue)' : '#374151',
            position: 'relative', transition: 'background 0.3s',
          }}
        >
          <div style={{
            width: 22, height: 22, borderRadius: '50%', background: 'white',
            position: 'absolute', top: 3,
            left: reminders.enabled ? 27 : 3,
            transition: 'left 0.3s',
          }} />
        </button>
      </div>
      {reminders.enabled && (
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>
            Remind me every
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {intervals.map(min => (
              <button
                key={min}
                onClick={() => onIntervalChange(min)}
                style={{
                  padding: '6px 14px', borderRadius: 12, border: 'none',
                  cursor: 'pointer', fontSize: 13, fontWeight: 500,
                  background: reminders.intervalMinutes === min ? 'var(--accent-blue)' : '#1e3a5f',
                  color: 'white', transition: 'all 0.2s',
                }}
              >
                {min < 60 ? `${min}m` : `${min / 60}h`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── History View ──────────────────────────────────────────────
function HistoryView({ history, dailyGoal }) {
  const days = []
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    const dayName = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.toLocaleDateString('en', { weekday: 'short' })
    const total = getDayTotal(history, key)
    const pct = Math.min(100, Math.round((total / dailyGoal) * 100))
    days.push({ dayName, total, pct, key })
  }

  return (
    <div style={{ padding: '0 20px' }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Last 7 Days</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {days.map((day, i) => (
          <div key={day.key} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            background: 'var(--bg-card)', borderRadius: 14, padding: '12px 16px',
          }}>
            <span style={{ width: 70, fontSize: 14, fontWeight: 500, color: i === 0 ? 'var(--accent-cyan)' : 'var(--text-primary)' }}>
              {day.dayName}
            </span>
            <div style={{ flex: 1, height: 8, background: '#1e3a5f', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{
                width: `${day.pct}%`, height: '100%',
                background: day.pct >= 100 ? 'var(--success)' : 'var(--accent-blue)',
                borderRadius: 4, transition: 'width 0.5s',
              }} />
            </div>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', width: 60, textAlign: 'right' }}>
              {day.total}ml
            </span>
            <span style={{ fontSize: 12, color: day.pct >= 100 ? 'var(--success)' : 'var(--text-muted)', width: 36 }}>
              {day.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Settings View ─────────────────────────────────────────────
function SettingsView({ dailyGoal, onGoalChange, onReset }) {
  const presets = [1500, 2000, 2500, 3000]
  return (
    <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700 }}>Settings</h2>

      <div style={{ background: 'var(--bg-card)', borderRadius: 20, padding: 20 }}>
        <label style={{ fontSize: 14, color: 'var(--text-secondary)', display: 'block', marginBottom: 12 }}>
          Daily Goal (ml)
        </label>
        <input
          type="number"
          value={dailyGoal}
          onChange={e => onGoalChange(Math.max(500, Math.min(5000, Number(e.target.value))))}
          style={{
            width: '100%', padding: '12px 16px', borderRadius: 12,
            border: '1px solid #1e3a5f', background: '#0a1628',
            color: 'white', fontSize: 24, fontWeight: 700, textAlign: 'center',
            outline: 'none',
          }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {presets.map(p => (
            <button key={p} onClick={() => onGoalChange(p)} style={{
              flex: 1, padding: '8px 0', borderRadius: 10, border: 'none',
              background: dailyGoal === p ? 'var(--accent-blue)' : '#1e3a5f',
              color: 'white', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}>{p}ml</button>
          ))}
        </div>
      </div>

      <div style={{ background: 'var(--bg-card)', borderRadius: 20, padding: 20 }}>
        <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>
          Streak
        </div>
        <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--accent-cyan)' }}>
          3 days 🔥
        </div>
      </div>

      <button
        onClick={onReset}
        style={{
          background: 'transparent', border: '1px solid var(--danger)',
          color: 'var(--danger)', borderRadius: 14, padding: '14px 24px',
          fontSize: 14, fontWeight: 600, cursor: 'pointer', marginTop: 8,
        }}
      >
        Reset Today's Progress
      </button>
    </div>
  )
}

// ─── Custom Amount Modal ───────────────────────────────────────
function CustomModal({ onClose, onAdd }) {
  const [amount, setAmount] = useState('')
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100, backdropFilter: 'blur(4px)',
    }} onClick={onClose}>
      <div style={{
        background: 'var(--bg-card)', borderRadius: 24, padding: 28,
        width: '85%', maxWidth: 320, textAlign: 'center',
      }} onClick={e => e.stopPropagation()}>
        <h3 style={{ marginBottom: 8, fontSize: 18 }}>Custom Amount</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 20 }}>
          Enter ml to add
        </p>
        <input
          type="number"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          placeholder="e.g. 350"
          autoFocus
          style={{
            width: '100%', padding: '14px 16px', borderRadius: 12,
            border: '1px solid #1e3a5f', background: '#0a1628',
            color: 'white', fontSize: 28, fontWeight: 700, textAlign: 'center',
            outline: 'none', marginBottom: 20,
          }}
        />
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '12px', borderRadius: 12, border: 'none',
            background: '#1e3a5f', color: 'white', fontSize: 15, fontWeight: 600, cursor: 'pointer',
          }}>Cancel</button>
          <button onClick={() => {
            const ml = parseInt(amount)
            if (ml > 0) onAdd(ml)
            onClose()
          }} style={{
            flex: 1, padding: '12px', borderRadius: 12, border: 'none',
            background: 'var(--accent-blue)', color: 'white', fontSize: 15, fontWeight: 600, cursor: 'pointer',
          }}>Add</button>
        </div>
      </div>
    </div>
  )
}

// ─── Achievement Toast ─────────────────────────────────────────
function AchievementToast({ message, onClose }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000)
    return () => clearTimeout(t)
  }, [onClose])
  return (
    <div style={{
      position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
      background: 'linear-gradient(135deg, #22c55e, #14b8a6)',
      color: 'white', padding: '12px 24px', borderRadius: 16,
      fontSize: 15, fontWeight: 700, zIndex: 200,
      boxShadow: '0 8px 32px rgba(34,197,94,0.4)',
      animation: 'slideDown 0.3s ease',
    }}>
      {message}
    </div>
  )
}

// ─── Main App ──────────────────────────────────────────────────
function App() {
  const [data, setData] = useState(loadData)
  const [view, setView] = useState('home') // home | history | settings
  const [showCustom, setShowCustom] = useState(false)
  const [toast, setToast] = useState(null)
  const [justAdded, setJustAdded] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  const todayKey = getTodayKey()
  const current = getDayTotal(data.history, todayKey)
  const progress = Math.min(100, (current / data.dailyGoal) * 100)

  useEffect(() => {
    saveData(data)
  }, [data])

  const prevDailyGoal = () => data.dailyGoal

  const addWater = useCallback((ml) => {
    setData(prev => {
      const history = { ...prev.history }
      history[todayKey] = (history[todayKey] || 0) + ml
      return { ...prev, history }
    })
    setJustAdded(ml)
    setTimeout(() => setJustAdded(0), 1500)

    // Check achievements
    const newTotal = current + ml
    if (newTotal >= prevDailyGoal() && newTotal - ml < prevDailyGoal()) {
      setToast('🎉 Goal reached! Amazing!')
    } else if (newTotal >= 1000 && newTotal - ml < 1000) {
      setToast('💪 1L down! Keep it up!')
    } else if (newTotal >= 2000 && newTotal - ml < 2000) {
      setToast('🏆 2L champion!')
    }
  }, [todayKey, current])

  // Reminder interval — respects sleep mode and pause
  useEffect(() => {
    if (!data.reminders.enabled) return
    if (isSleepTime(data)) return
    if (data.paused) return
    const ms = data.reminders.intervalMinutes * 60 * 1000
    const timer = setInterval(() => {
      if (isSleepTime(data) || data.paused) return
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('💧 Time to hydrate!', { body: 'Drink a glass of water now!' })
      }
      if (navigator.vibrate) navigator.vibrate([200, 100, 200])
    }, ms)
    return () => clearInterval(timer)
  }, [data.reminders.enabled, data.reminders.intervalMinutes, data.paused, data.sleepMode])

  // Fasting timer — updates elapsed time every second
  useEffect(() => {
    if (!data.fasting.active || !data.fasting.startedAt) return
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - data.fasting.startedAt) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [data.fasting.active, data.fasting.startedAt])

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  const updateReminders = (newReminders) => {
    setData(prev => ({ ...prev, reminders: newReminders }))
  }

  const togglePause = () => {
    setData(prev => ({ ...prev, paused: !prev.paused }))
  }

  const startFasting = () => {
    setData(prev => ({
      ...prev,
      fasting: { active: true, startedAt: Date.now(), sessions: prev.fasting.sessions || [] },
    }))
    setElapsed(0)
    setToast('🌙 Fasting started — no water reminders tonight')
  }

  const stopFasting = () => {
    const session = {
      startedAt: data.fasting.startedAt,
      endedAt: Date.now(),
      duration: Math.floor((Date.now() - data.fasting.startedAt) / 1000),
    }
    setData(prev => ({
      ...prev,
      fasting: { active: false, startedAt: null, sessions: [session, ...(prev.fasting.sessions || [])] },
    }))
    setElapsed(0)
    setToast('✅ Fasting ended — ' + formatDuration(session.duration))
  }

  const formatDuration = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  const formatElapsed = (totalSeconds) => {
    const h = Math.floor(totalSeconds / 3600)
    const m = Math.floor((totalSeconds % 3600) / 60)
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}` : `0:${String(m).padStart(2, '0')}`
  }

  const toggleSleepMode = (enabled) => {
    setData(prev => ({ ...prev, sleepMode: { ...prev.sleepMode, enabled } }))
  }

  const updateSleepTimes = (field, value) => {
    setData(prev => ({ ...prev, sleepMode: { ...prev.sleepMode, [field]: value } }))
  }

  const resetToday = () => {
    setData(prev => {
      const history = { ...prev.history }
      delete history[todayKey]
      return { ...prev, history }
    })
    setToast('✅ Progress reset')
  }

  return (
    <div style={{
      maxWidth: 480, margin: '0 auto', minHeight: '100vh',
      background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column',
      position: 'relative',
    }}>
      <style>{`
        @keyframes slideDown { from { transform: translate(-50%, -100%); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
        @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.05); } }
        @keyframes ripple { 0% { box-shadow: 0 0 0 0 rgba(59,130,246,0.4); } 100% { box-shadow: 0 0 0 30px rgba(59,130,246,0); } }
      `}</style>

      {/* Header */}
      <div style={{
        padding: '20px 20px 0', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, background: 'linear-gradient(135deg, #06b6d4, #3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            💧 Hydrate
          </h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            {new Date().toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' })}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => setView('settings')} style={{
            width: 40, height: 40, borderRadius: 12, border: 'none',
            background: 'var(--bg-card)', color: 'var(--text-secondary)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}><SettingsIcon /></button>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, padding: '20px 20px 100px' }}>
        {view === 'home' && (
          <>
            {/* Progress Ring */}
            <div style={{
              display: 'flex', justifyContent: 'center', padding: '20px 0',
              animation: justAdded > 0 ? 'pulse 0.3s ease' : 'none',
            }}>
              <WaterDrops count={{ current, goal: data.dailyGoal, progress }} />
            </div>

            {/* Quick Add */}
            <div style={{ display: 'flex', gap: 10, padding: '0 4px' }}>
              <QuickAddButton ml={150} label="Small" icon="🥤" onClick={addWater} color="#06b6d4" />
              <QuickAddButton ml={250} label="Glass" icon="🥛" onClick={addWater} color="#3b82f6" />
              <QuickAddButton ml={500} label="Bottle" icon="🍶" onClick={addWater} color="#8b5cf6" />
              <QuickAddButton ml={750} label="Large" icon="🫗" onClick={addWater} color="#14b8a6" />
            </div>

            {/* Custom Button */}
            <button
              onClick={() => setShowCustom(true)}
              style={{
                width: '100%', marginTop: 12, padding: '14px', borderRadius: 16,
                border: '2px dashed #1e3a5f', background: 'transparent',
                color: 'var(--text-muted)', fontSize: 15, fontWeight: 600,
                cursor: 'pointer', display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: 8,
              }}
            >
              <PlusIcon /> Custom Amount
            </button>

            {/* Sleep Mode + Pause Card */}
            <div style={{
              background: 'var(--bg-card)', borderRadius: 20, padding: 20, marginTop: 20,
              border: data.sleepMode.enabled ? '1px solid #8b5cf644' : '1px solid transparent',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 22 }}>{data.sleepMode.enabled ? '🌙' : '☀️'}</span>
                  <span style={{ fontWeight: 600, fontSize: 16 }}>Sleep Mode</span>
                </div>
                <button
                  onClick={() => toggleSleepMode(!data.sleepMode.enabled)}
                  style={{
                    width: 52, height: 28, borderRadius: 14, border: 'none', cursor: 'pointer',
                    background: data.sleepMode.enabled ? '#8b5cf6' : '#374151',
                    position: 'relative', transition: 'background 0.3s',
                  }}
                >
                  <div style={{
                    width: 22, height: 22, borderRadius: '50%', background: 'white',
                    position: 'absolute', top: 3,
                    left: data.sleepMode.enabled ? 27 : 3,
                    transition: 'left 0.3s',
                  }} />
                </button>
              </div>

              {data.sleepMode.enabled && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>
                    You'll be reminded from {data.sleepMode.wakeTime} to {data.sleepMode.bedtime}
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Bedtime</label>
                      <input
                        type="time"
                        value={data.sleepMode.bedtime}
                        onChange={e => updateSleepTimes('bedtime', e.target.value)}
                        style={{
                          width: '100%', padding: '8px 12px', borderRadius: 10,
                          border: '1px solid #1e3a5f', background: '#0a1628',
                          color: 'white', fontSize: 15, outline: 'none',
                        }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Wake Time</label>
                      <input
                        type="time"
                        value={data.sleepMode.wakeTime}
                        onChange={e => updateSleepTimes('wakeTime', e.target.value)}
                        style={{
                          width: '100%', padding: '8px 12px', borderRadius: 10,
                          border: '1px solid #1e3a5f', background: '#0a1628',
                          color: 'white', fontSize: 15, outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Pause Button */}
              <button
                onClick={togglePause}
                style={{
                  width: '100%', padding: '14px', borderRadius: 14,
                  border: 'none',
                  background: data.paused ? 'linear-gradient(135deg, #22c55e, #14b8a6)' : 'linear-gradient(135deg, #ef4444, #f97316)',
                  color: 'white', fontSize: 15, fontWeight: 700,
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 8,
                }}
              >
                {data.paused ? '▶ Resume Reminders' : '⏸ Pause Reminders'}
              </button>
            </div>

            {/* Fasting Timer Card */}
            <div style={{
              background: 'var(--bg-card)', borderRadius: 20, padding: 20, marginTop: 16,
              border: data.fasting.active ? '1px solid #f59e0b44' : '1px solid transparent',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 22 }}>🍽️</span>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 16, display: 'block' }}>Fasting Timer</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {data.fasting.active ? 'Started ' + formatElapsed(elapsed) + ' ago' : 'Not fasting'}
                    </span>
                  </div>
                </div>
                {data.fasting.active && (
                  <div style={{
                    fontSize: 28, fontWeight: 800, color: '#f59e0b',
                    fontVariantNumeric: 'tabular-nums',
                  }}>
                    {formatElapsed(elapsed)}
                  </div>
                )}
              </div>

              {/* Fasting Sessions History */}
              {data.fasting.sessions && data.fasting.sessions.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                    Recent Sessions
                  </div>
                  {data.fasting.sessions.slice(0, 3).map((session, i) => (
                    <div key={i} style={{
                      display: 'flex', justifyContent: 'space-between',
                      padding: '8px 12px', background: '#0a1628',
                      borderRadius: 10, marginBottom: 6, fontSize: 13,
                    }}>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {new Date(session.startedAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
                        {' → '}
                        {new Date(session.endedAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                        {formatDuration(session.duration)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Fasting Action Button */}
              <button
                onClick={data.fasting.active ? stopFasting : startFasting}
                style={{
                  width: '100%', padding: '14px', borderRadius: 14,
                  border: 'none',
                  background: data.fasting.active
                    ? 'linear-gradient(135deg, #22c55e, #14b8a6)'
                    : 'linear-gradient(135deg, #f59e0b, #f97316)',
                  color: 'white', fontSize: 15, fontWeight: 700,
                  cursor: 'pointer', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 8,
                }}
              >
                {data.fasting.active ? '✅ End Fast' : '🌙 Start Fasting'}
              </button>

              <p style={{
                fontSize: 12, color: 'var(--text-muted)', marginTop: 10,
                textAlign: 'center', lineHeight: 1.5,
              }}>
                {data.fasting.active
                  ? 'You can drink water, but no solid food during your fast.'
                  : 'Start fasting and water reminders will pause automatically.'}
              </p>
            </div>

            {/* Reminder Section */}
            <ReminderSection
              reminders={data.reminders}
              onToggle={enabled => updateReminders({ ...data.reminders, enabled })}
              onIntervalChange={min => updateReminders({ ...data.reminders, intervalMinutes: min })}
            />
          </>
        )}

        {view === 'history' && (
          <HistoryView history={data.history} dailyGoal={data.dailyGoal} />
        )}

        {view === 'settings' && (
          <SettingsView
            dailyGoal={data.dailyGoal}
            onGoalChange={g => setData(prev => ({ ...prev, dailyGoal: g }))}
            onReset={resetToday}
          />
        )}
      </div>

      {/* Bottom Nav */}
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 480,
        background: 'rgba(17,29,53,0.95)', backdropFilter: 'blur(20px)',
        borderTop: '1px solid #1e3a5f',
        display: 'flex', justifyContent: 'space-around', padding: '10px 0 20px',
      }}>
        {[
          { key: 'home', label: 'Home', icon: '💧' },
          { key: 'history', label: 'History', icon: '📊' },
          { key: 'settings', label: 'Settings', icon: '⚙️' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setView(tab.key)} style={{
            background: 'none', border: 'none', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
            color: view === tab.key ? 'var(--accent-blue)' : 'var(--text-muted)',
            transition: 'color 0.2s',
          }}>
            <span style={{ fontSize: 22 }}>{tab.icon}</span>
            <span style={{ fontSize: 11, fontWeight: view === tab.key ? 700 : 500 }}>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Modals */}
      {showCustom && <CustomModal onClose={() => setShowCustom(false)} onAdd={addWater} />}
      {toast && <AchievementToast message={toast} onClose={() => setToast(null)} />}
    </div>
  )
}

export default App
