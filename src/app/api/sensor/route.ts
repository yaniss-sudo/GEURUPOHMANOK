import { NextResponse } from 'next/server';

export interface SensorData {
  suhu: number;
  kelembapan: number;
  kipasMenyala: boolean;
  kondisi: string;
  timestamp: string;
  updatedAt: number;
}

export interface AlertItem {
  id: string;
  type: 'danger' | 'info' | 'success';
  title: string;
  message: string;
  createdAt: number;
}

export interface ControlConfig {
  mode: 'auto' | 'manual';
  manualFan: boolean;
  suhuOn: number;
  suhuOff: number;
  lembabOn: number;
  lembabOff: number;
}

interface PoultryStore {
  latest: SensorData | null;
  history: SensorData[];
  alerts: AlertItem[];
  control: ControlConfig;
  uptimeSec: number;
}

const globalForPoultry = globalThis as unknown as {
  poultryStore?: PoultryStore;
};

const store: PoultryStore = globalForPoultry.poultryStore ?? {
  latest: null,
  history: [],
  alerts: [],
  control: {
    mode: 'auto',
    manualFan: false,
    suhuOn: 31.0,
    suhuOff: 30.0,
    lembabOn: 75.0,
    lembabOff: 70.0,
  },
  uptimeSec: 0,
};

if (process.env.NODE_ENV !== 'production') {
  globalForPoultry.poultryStore = store;
}

function pushAlert(
  type: AlertItem['type'],
  title: string,
  message: string,
  now: number
) {
  const alert: AlertItem = {
    id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    message,
    createdAt: now,
  };
  store.alerts = [alert, ...store.alerts].slice(0, 25);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const suhu = Number(body.suhu);
    const kelembapan = Number(body.kelembapan);
    const kipasMenyala = Boolean(body.kipasMenyala);
    const kondisi = String(
      body.kondisi || (kipasMenyala ? 'PANAS / LEMBAP' : 'NORMAL')
    );

    if (typeof body.uptimeSec === 'number') {
      store.uptimeSec = body.uptimeSec;
    }

    if (Number.isNaN(suhu) || Number.isNaN(kelembapan)) {
      return NextResponse.json(
        { error: 'Nilai suhu atau kelembapan tidak valid' },
        { status: 400 }
      );
    }

    const now = Date.now();
    const timeStr = new Date(now).toLocaleTimeString('id-ID', {
      hour12: false,
    });

    const prev = store.latest;

    if (
      suhu >= store.control.suhuOn &&
      (!prev || prev.suhu < store.control.suhuOn)
    ) {
      pushAlert(
        'danger',
        'Suhu Tinggi!',
        `Suhu mencapai ${suhu.toFixed(1)} °C pada ${timeStr}`,
        now
      );
    }

    if (kipasMenyala && (!prev || !prev.kipasMenyala)) {
      const sebab =
        store.control.mode === 'manual'
          ? 'Diaktifkan secara Manual dari dasbor'
          : `Otomatis karena suhu ≥ ${store.control.suhuOn}°C / lembap ≥ ${store.control.lembabOn}%`;
      pushAlert('info', 'Kipas Menyala', sebab, now);
    }

    if (
      !kipasMenyala &&
      prev &&
      prev.kipasMenyala &&
      suhu <= store.control.suhuOff
    ) {
      pushAlert(
        'success',
        'Suhu Normal',
        `Suhu kembali normal (${suhu.toFixed(1)} °C)`,
        now
      );
    }

    const entry: SensorData = {
      suhu,
      kelembapan,
      kipasMenyala,
      kondisi,
      timestamp: timeStr,
      updatedAt: now,
    };

    store.latest = entry;
    store.history = [entry, ...store.history].slice(0, 60);

    return NextResponse.json(
      {
        status: 'ok',
        data: entry,
        control: store.control,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Format payload JSON tidak valid' },
      { status: 400 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();

    if (body.mode === 'auto' || body.mode === 'manual') {
      store.control.mode = body.mode;
    }
    if (typeof body.manualFan === 'boolean') {
      store.control.manualFan = body.manualFan;
    }
    if (typeof body.suhuOn === 'number' && !Number.isNaN(body.suhuOn)) {
      store.control.suhuOn = Number(body.suhuOn.toFixed(1));
      store.control.suhuOff = Number((body.suhuOn - 1.0).toFixed(1));
    }
    if (typeof body.lembabOn === 'number' && !Number.isNaN(body.lembabOn)) {
      store.control.lembabOn = Number(body.lembabOn.toFixed(1));
      store.control.lembabOff = Number((body.lembabOn - 5.0).toFixed(1));
    }

    return NextResponse.json({ status: 'ok', control: store.control });
  } catch {
    return NextResponse.json(
      { error: 'Gagal memperbarui kontrol' },
      { status: 400 }
    );
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  void searchParams;

  return NextResponse.json(
    {
      latest: store.latest,
      history: store.history,
      alerts: store.alerts,
      control: store.control,
      uptimeSec: store.uptimeSec,
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}