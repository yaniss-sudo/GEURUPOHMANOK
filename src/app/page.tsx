'use client';

import { useEffect, useState } from 'react';
import type {
  AlertItem,
  ControlConfig,
  SensorData,
} from './api/sensor/route';

type TabMenu = 'dashboard' | 'history' | 'settings';

function formatRelativeTime(createdAt: number, now: number): string {
  if (!now) return '';
  const diffSec = Math.max(0, Math.floor((now - createdAt) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  return `${diffHour}h ago`;
}

function formatUptime(totalSec: number): string {
  if (!totalSec || totalSec <= 0) return '0m 0s';
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${secs}s`;
}

export default function SmartPoultryDashboard() {
  const [activeTab, setActiveTab] = useState<TabMenu>('dashboard');
  const [latest, setLatest] = useState<SensorData | null>(null);
  const [history, setHistory] = useState<SensorData[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [control, setControl] = useState<ControlConfig>({
    mode: 'auto',
    manualFan: false,
    suhuOn: 31.0,
    suhuOff: 30.0,
    lembabOn: 75.0,
    lembabOff: 70.0,
  });
  const [uptimeSec, setUptimeSec] = useState<number>(0);
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [chartLimit, setChartLimit] = useState<number>(20);

  useEffect(() => {
    setNowMs(Date.now());
    const clockTimer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/sensor?t=${Date.now()}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();

        setLatest(data.latest ?? null);
        setHistory(data.history ?? []);
        setAlerts(data.alerts ?? []);
        if (data.control) setControl(data.control);
        if (typeof data.uptimeSec === 'number') setUptimeSec(data.uptimeSec);

        if (data.latest?.updatedAt) {
          setIsOnline((Date.now() - data.latest.updatedAt) / 1000 <= 10);
        } else {
          setIsOnline(false);
        }
      } catch {
        setIsOnline(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 2000);
    return () => clearInterval(interval);
  }, []);

  const updateControl = async (patch: Partial<ControlConfig>) => {
    const optimistic = { ...control, ...patch };
    setControl(optimistic);

    try {
      const res = await fetch('/api/sensor', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.control) setControl(data.control);
      }
    } catch {
      // Abaikan jika gagal sementara
    }
  };

  const prevReading = history.length > 1 ? history[1] : null;
  const deltaSuhu =
    latest && prevReading ? latest.suhu - prevReading.suhu : 0;
  const deltaLembap =
    latest && prevReading ? latest.kelembapan - prevReading.kelembapan : 0;

  const chartData = [...history].slice(0, chartLimit).reverse();

  const currentTimeText =
    nowMs > 0
      ? new Date(nowMs).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '--:--';
  const currentDateText =
    nowMs > 0
      ? new Date(nowMs).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : '-- --- ----';

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex flex-col lg:flex-row font-sans">
      {/* Sidebar */}
      <aside className="w-full lg:w-60 bg-[#0b1324] border-b lg:border-b-0 lg:border-r border-slate-800/90 p-4 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo Header */}
          <div className="flex items-center gap-3 px-2 py-3 mb-5 border-b border-slate-800/80">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 font-bold text-lg">
              SP
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-white">
                Smart Poultry
              </div>
              <div className="text-xs text-slate-400">IoT Monitoring</div>
            </div>
          </div>

          {/* Menu Navigasi */}
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium text-left transition ${
                activeTab === 'dashboard'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium text-left transition ${
                activeTab === 'history'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              History Log ({history.length})
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`px-3.5 py-2.5 rounded-lg text-sm font-medium text-left transition ${
                activeTab === 'settings'
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              Threshold Settings
            </button>
          </nav>
        </div>

        {/* Status Node ESP32 */}
        <div className="hidden lg:block mt-6 bg-[#0f1a30] border border-slate-800 rounded-xl p-3.5">
          <div className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
              }`}
            />
            <span
              className={`text-sm font-semibold ${
                isOnline ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isOnline ? 'ESP32 Online' : 'ESP32 Offline'}
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-end justify-between text-xs text-slate-400">
            <div>
              <div>Last Update</div>
              <div className="font-mono text-slate-200 mt-0.5">
                {latest?.timestamp ?? '--:--:--'}
              </div>
            </div>
            <div className="flex items-end gap-0.5 h-4">
              <span
                className={`w-1 h-1.5 rounded-sm ${
                  isOnline ? 'bg-emerald-400' : 'bg-slate-700'
                }`}
              />
              <span
                className={`w-1 h-2.5 rounded-sm ${
                  isOnline ? 'bg-emerald-400' : 'bg-slate-700'
                }`}
              />
              <span
                className={`w-1 h-3.5 rounded-sm ${
                  isOnline ? 'bg-emerald-400' : 'bg-slate-700'
                }`}
              />
              <span
                className={`w-1 h-4 rounded-sm ${
                  isOnline ? 'bg-emerald-400' : 'bg-slate-700'
                }`}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 space-y-5 overflow-y-auto">
        {/* Top Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-800/80">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Smart Poultry{' '}
              <span className="text-cyan-400">Dashboard</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Chicken Coop Monitoring & Environmental Control • Umur Ayam 1–7 Hari
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-[#0f1a30] border border-slate-700/80 px-3 py-1.5 rounded-full text-xs font-medium">
              <span
                className={`h-2 w-2 rounded-full ${
                  isOnline ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span className="text-slate-200">
                {isOnline ? 'Live Monitoring' : 'Waiting Node'}
              </span>
            </div>

            <div className="text-right">
              <div className="text-sm font-bold text-white font-mono">
                {currentTimeText}
              </div>
              <div className="text-[11px] text-slate-400">
                {currentDateText}
              </div>
            </div>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <>
            {/* 4 Kartu Metrik Utama */}
            <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Temperature */}
              <div className="bg-gradient-to-br from-[#1f1c18] to-[#0f172a] border border-amber-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-200/80 uppercase tracking-wider">
                    Temperature
                  </span>
                  <span className="text-[11px] font-mono text-amber-400/90 bg-amber-500/10 px-2 py-0.5 rounded">
                    DHT11
                  </span>
                </div>
                <div className="mt-2 text-3xl font-bold font-mono text-amber-400">
                  {latest ? `${latest.suhu.toFixed(1)} °C` : '--.- °C'}
                </div>
                <div className="mt-2 text-xs font-mono text-amber-300/80">
                  {latest
                    ? `${deltaSuhu >= 0 ? '▲ +' : '▼ '}${deltaSuhu.toFixed(
                        1
                      )} °C (prev)`
                    : 'Menunggu sensor...'}
                </div>
              </div>

              {/* Humidity */}
              <div className="bg-gradient-to-br from-[#0e2233] to-[#0f172a] border border-cyan-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-cyan-200/80 uppercase tracking-wider">
                    Humidity
                  </span>
                  <span className="text-[11px] font-mono text-cyan-400/90 bg-cyan-500/10 px-2 py-0.5 rounded">
                    RH %
                  </span>
                </div>
                <div className="mt-2 text-3xl font-bold font-mono text-cyan-400">
                  {latest ? `${latest.kelembapan.toFixed(0)}%` : '--%'}
                </div>
                <div className="mt-2 text-xs font-mono text-cyan-300/80">
                  {latest
                    ? `${deltaLembap >= 0 ? '▲ +' : '▼ '}${deltaLembap.toFixed(
                        0
                      )}% (prev)`
                    : 'Menunggu sensor...'}
                </div>
              </div>

              {/* Ventilation */}
              <div className="bg-gradient-to-br from-[#0d2622] to-[#0f172a] border border-emerald-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-200/80 uppercase tracking-wider">
                    Ventilation
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    GPIO 21
                  </span>
                </div>
                <div
                  className={`mt-2 text-3xl font-bold font-mono ${
                    latest?.kipasMenyala ? 'text-emerald-400' : 'text-slate-400'
                  }`}
                >
                  {latest ? (latest.kipasMenyala ? 'ON' : 'OFF') : 'N/A'}
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      latest?.kipasMenyala ? 'bg-emerald-400' : 'bg-slate-600'
                    }`}
                  />
                  <span>
                    {latest?.kipasMenyala ? 'Relay Active' : 'Relay Standby'}
                  </span>
                </div>
              </div>

              {/* System Status */}
              <div className="bg-gradient-to-br from-[#10251e] to-[#0f172a] border border-teal-500/30 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-teal-200/80 uppercase tracking-wider">
                    System Status
                  </span>
                  <span className="text-[11px] font-mono uppercase text-cyan-300">
                    {control.mode}
                  </span>
                </div>
                <div
                  className={`mt-2 text-3xl font-bold ${
                    latest?.kondisi === 'PANAS / LEMBAP'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {latest
                    ? latest.kondisi === 'PANAS / LEMBAP'
                      ? 'Warning'
                      : 'Normal'
                    : 'Standby'}
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-300">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      latest?.kondisi === 'PANAS / LEMBAP'
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  <span>
                    {latest?.kondisi === 'PANAS / LEMBAP'
                      ? 'Suhu / Lembap Tinggi'
                      : 'All systems OK'}
                  </span>
                </div>
              </div>
            </section>

            {/* Tengah: Environment History Chart + Ventilation Control */}
            <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              {/* Grafik Dual-Line (8 Kolom) */}
              <div className="xl:col-span-8 bg-[#0c1527] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-4">
                    <h2 className="text-base font-bold text-white">
                      Environment History
                    </h2>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="flex items-center gap-1.5 text-amber-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        Temperature (°C)
                      </span>
                      <span className="flex items-center gap-1.5 text-cyan-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                        Humidity (%)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 bg-[#080f1e] p-1 rounded-lg border border-slate-800 text-xs">
                    {[10, 20, 40, 60].map((num) => (
                      <button
                        key={num}
                        onClick={() => setChartLimit(num)}
                        className={`px-2.5 py-1 rounded-md font-mono transition ${
                          chartLimit === num
                            ? 'bg-sky-600 text-white font-semibold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {num}pt
                      </button>
                    ))}
                  </div>
                </div>

                {/* SVG Dual-Axis Chart */}
                <EnvironmentSvgChart data={chartData} />
              </div>

              {/* Ventilation Control (4 Kolom) */}
              <div className="xl:col-span-4 bg-[#0c1527] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white">
                    Ventilation Control
                  </h2>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      control.mode === 'auto'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {control.mode === 'auto' ? 'Auto Mode' : 'Manual Mode'}
                  </span>
                </div>

                {/* Toggle Auto / Manual */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => updateControl({ mode: 'auto' })}
                    className={`py-2.5 px-3 rounded-lg text-sm font-semibold border transition ${
                      control.mode === 'auto'
                        ? 'bg-sky-600/30 border-sky-400 text-white'
                        : 'bg-[#080f1e] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Auto
                  </button>
                  <button
                    onClick={() => updateControl({ mode: 'manual' })}
                    className={`py-2.5 px-3 rounded-lg text-sm font-semibold border transition ${
                      control.mode === 'manual'
                        ? 'bg-sky-600/30 border-sky-400 text-white'
                        : 'bg-[#080f1e] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Manual
                  </button>
                </div>

                {/* Pengaturan Temperature Threshold */}
                <div className="bg-[#080f1e] border border-slate-800/90 rounded-lg p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">
                      Temperature Threshold
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Kipas menyala jika suhu ≥ {control.suhuOn.toFixed(1)}°C
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#0f1a30] border border-slate-700 rounded-lg px-2 py-1">
                    <button
                      onClick={() =>
                        updateControl({
                          suhuOn: Math.max(20, control.suhuOn - 0.5),
                        })
                      }
                      className="px-2 py-0.5 text-slate-300 hover:text-white font-bold"
                    >
                      -
                    </button>
                    <span className="font-mono text-sm font-bold text-amber-400 min-w-[46px] text-center">
                      {control.suhuOn.toFixed(1)}°C
                    </span>
                    <button
                      onClick={() =>
                        updateControl({
                          suhuOn: Math.min(45, control.suhuOn + 0.5),
                        })
                      }
                      className="px-2 py-0.5 text-slate-300 hover:text-white font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Tombol Force ON / Force OFF */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() =>
                      updateControl({ mode: 'manual', manualFan: true })
                    }
                    className={`py-2.5 px-3 rounded-lg text-sm font-bold border transition ${
                      control.mode === 'manual' && control.manualFan
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-sky-950/50 border-sky-700/60 text-sky-300 hover:bg-sky-900/60'
                    }`}
                  >
                    Force ON
                  </button>
                  <button
                    onClick={() =>
                      updateControl({ mode: 'manual', manualFan: false })
                    }
                    className={`py-2.5 px-3 rounded-lg text-sm font-bold border transition ${
                      control.mode === 'manual' && !control.manualFan
                        ? 'bg-slate-200 text-slate-950 border-white'
                        : 'bg-[#080f1e] border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    Force OFF
                  </button>
                </div>
              </div>
            </section>

            {/* Bawah (2 Kolom Tanpa Kamera): Recent Alerts & Coop Information */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Recent Alerts */}
              <div className="bg-[#0c1527] border border-slate-800 rounded-xl p-5">
                <div className="flex items-center justify-between mb-3.5">
                  <h2 className="text-base font-bold text-white">
                    Recent Alerts
                  </h2>
                  <span className="text-xs text-slate-400">
                    {alerts.length} event
                  </span>
                </div>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {alerts.length === 0 ? (
                    <div className="text-xs text-slate-400 bg-[#080f1e] border border-slate-800 rounded-lg p-4 text-center">
                      Belum ada peringatan. Sistem berjalan normal.
                    </div>
                  ) : (
                    alerts.slice(0, 6).map((item) => {
                      const badgeStyle =
                        item.type === 'danger'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : item.type === 'info'
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';

                      return (
                        <div
                          key={item.id}
                          className="bg-[#080f1e] border border-slate-800/90 rounded-lg p-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-slate-100">
                              {item.title}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {item.message}
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded text-[11px] font-mono border shrink-0 ${badgeStyle}`}
                          >
                            {formatRelativeTime(item.createdAt, nowMs)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Coop Information */}
              <div className="bg-[#0c1527] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <h2 className="text-base font-bold text-white mb-3.5">
                    Coop Information
                  </h2>

                  <div className="divide-y divide-slate-800/80 text-sm">
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-400">
                        Temperature Threshold (ON / OFF)
                      </span>
                      <span className="font-mono font-semibold text-amber-400">
                        {control.suhuOn.toFixed(1)} °C /{' '}
                        {control.suhuOff.toFixed(1)} °C
                      </span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-400">
                        Humidity Threshold (ON / OFF)
                      </span>
                      <span className="font-mono font-semibold text-cyan-400">
                        {control.lembabOn.toFixed(0)}% /{' '}
                        {control.lembabOff.toFixed(0)}%
                      </span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-400">Indikator LED (GPIO 18)</span>
                      <span className="font-mono font-semibold text-slate-200">
                        {latest
                          ? latest.kipasMenyala
                            ? 'HIGH (MENYALA)'
                            : 'LOW (MATI)'
                          : '-'}
                      </span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-400">Last Sensor Update</span>
                      <span className="font-mono text-slate-200">
                        {latest?.timestamp ?? '-'}
                      </span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-400">Uptime Device</span>
                      <span className="font-mono text-emerald-400">
                        {formatUptime(uptimeSec)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs text-cyan-300/80 italic text-right">
                  Brooding Phase (1–7 Days) • Cloudflare Tunnel / LAN Node
                </div>
              </div>
            </section>
          </>
        )}

        {/* Tab History Log */}
        {activeTab === 'history' && (
          <section className="bg-[#0c1527] border border-slate-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Riwayat Pembacaan Sensor (60 Terakhir)
              </h2>
              <span className="text-xs font-mono text-slate-400">
                Interval: 2s
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#080f1e] border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-3 px-4">Waktu</th>
                    <th className="py-3 px-4">Suhu (°C)</th>
                    <th className="py-3 px-4">Kelembapan (%)</th>
                    <th className="py-3 px-4">Kipas</th>
                    <th className="py-3 px-4">Kondisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono text-xs">
                  {history.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-6 px-4 text-center font-sans text-slate-400"
                      >
                        Belum ada data masuk.
                      </td>
                    </tr>
                  ) : (
                    history.map((row, idx) => (
                      <tr
                        key={`${row.updatedAt}-${idx}`}
                        className="hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 px-4">{row.timestamp}</td>
                        <td className="py-2.5 px-4 text-amber-400 font-semibold">
                          {row.suhu.toFixed(1)} °C
                        </td>
                        <td className="py-2.5 px-4 text-cyan-400">
                          {row.kelembapan.toFixed(1)} %
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded font-sans font-semibold ${
                              row.kipasMenyala
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {row.kipasMenyala ? 'MENYALA' : 'MATI'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-sans text-slate-300">
                          {row.kondisi}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tab Threshold Settings */}
        {activeTab === 'settings' && (
          <section className="max-w-xl bg-[#0c1527] border border-slate-800 rounded-xl p-5 space-y-5">
            <h2 className="text-base font-bold text-white">
              Pengaturan Batas Otomatis (Histeresis)
            </h2>

            <div className="space-y-4">
              <div className="bg-[#080f1e] border border-slate-800 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-amber-400">
                    Batas Suhu Kipas ON (SUHU_ON)
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    SUHU_OFF otomatis diatur ke {(control.suhuOn - 1).toFixed(1)}{' '}
                    °C
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      updateControl({
                        suhuOn: Math.max(20, control.suhuOn - 0.5),
                      })
                    }
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-bold"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-amber-400 w-16 text-center">
                    {control.suhuOn.toFixed(1)}°C
                  </span>
                  <button
                    onClick={() =>
                      updateControl({
                        suhuOn: Math.min(45, control.suhuOn + 0.5),
                      })
                    }
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="bg-[#080f1e] border border-slate-800 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-cyan-400">
                    Batas Kelembapan Kipas ON (LEMBAB_ON)
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    LEMBAB_OFF otomatis diatur ke{' '}
                    {(control.lembabOn - 5).toFixed(0)}%
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      updateControl({
                        lembabOn: Math.max(40, control.lembabOn - 1),
                      })
                    }
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-bold"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-cyan-400 w-16 text-center">
                    {control.lembabOn.toFixed(0)}%
                  </span>
                  <button
                    onClick={() =>
                      updateControl({
                        lembabOn: Math.min(95, control.lembabOn + 1),
                      })
                    }
                    className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function EnvironmentSvgChart({ data }: { data: SensorData[] }) {
  const width = 640;
  const height = 210;
  const padL = 36;
  const padR = 38;
  const padT = 16;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const tempMin = 20;
  const tempMax = 40;
  const humMin = 40;
  const humMax = 100;

  const getX = (idx: number) => {
    if (data.length <= 1) return padL + plotW / 2;
    return padL + (idx / (data.length - 1)) * plotW;
  };

  const getTempY = (val: number) => {
    const clamped = Math.max(tempMin, Math.min(tempMax, val));
    return padT + plotH - ((clamped - tempMin) / (tempMax - tempMin)) * plotH;
  };

  const getHumY = (val: number) => {
    const clamped = Math.max(humMin, Math.min(humMax, val));
    return padT + plotH - ((clamped - humMin) / (humMax - humMin)) * plotH;
  };

  const tempPoints = data
    .map((d, i) => `${getX(i).toFixed(1)},${getTempY(d.suhu).toFixed(1)}`)
    .join(' ');

  const humPoints = data
    .map((d, i) => `${getX(i).toFixed(1)},${getHumY(d.kelembapan).toFixed(1)}`)
    .join(' ');

  const yGridSteps = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-52 select-none"
      >
        {yGridSteps.map((step, i) => {
          const y = padT + plotH - step * plotH;
          const tempLabel = Math.round(tempMin + step * (tempMax - tempMin));
          const humLabel = Math.round(humMin + step * (humMax - humMin));

          return (
            <g key={i}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#1e293b"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-amber-400/80 text-[11px] font-mono"
              >
                {tempLabel}
              </text>
              <text
                x={width - padR + 8}
                y={y + 4}
                textAnchor="start"
                className="fill-cyan-400/80 text-[11px] font-mono"
              >
                {humLabel}
              </text>
            </g>
          );
        })}

        {data.length === 0 ? (
          <text
            x={width / 2}
            y={height / 2}
            textAnchor="middle"
            className="fill-slate-500 text-xs"
          >
            Menunggu data grafik dari ESP32...
          </text>
        ) : (
          <>
            {data.length > 1 && (
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.2"
                points={humPoints}
              />
            )}

            {data.length > 1 && (
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.5"
                points={tempPoints}
              />
            )}

            {data.map((d, i) => {
              const x = getX(i);
              const showLabel =
                i === 0 ||
                i === data.length - 1 ||
                i === Math.floor(data.length / 2);

              return (
                <g key={`${d.updatedAt}-${i}`}>
                  <circle
                    cx={x}
                    cy={getHumY(d.kelembapan)}
                    r="3"
                    fill="#22d3ee"
                  />
                  <circle
                    cx={x}
                    cy={getTempY(d.suhu)}
                    r="3.2"
                    fill="#f59e0b"
                  />
                  {showLabel && (
                    <text
                      x={x}
                      y={height - 6}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {d.timestamp.slice(0, 5)}
                    </text>
                  )}
                </g>
              );
            })}
          </>
        )}
      </svg>
    </div>
  );
}