'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { MotionConfig } from 'motion/react';
import TopBar, { type AktifSekme } from './TopBar';
import VeliSorgulama from './VeliSorgulama';
import IdarePaneli from './IdarePaneli';
import type { ProgramPaketi } from '@/lib/types';

const STORAGE_KEY = 'ogretmen_nerede_program_v1';
const STORAGE_EVENT = 'ogretmen-program-degisti';

function subscribeProgramStorage(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getProgramSnapshot(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getProgramServerSnapshot(): string | null {
  return null;
}

interface OgretmenNeredeAppProps {
  initialProgram: ProgramPaketi | null;
}

export default function OgretmenNeredeApp({
  initialProgram,
}: OgretmenNeredeAppProps) {
  const [aktifSekme, setAktifSekme] = useState<AktifSekme>('veli');
  const [temizlendi, setTemizlendi] = useState(false);

  const rawStored = useSyncExternalStore(
    subscribeProgramStorage,
    getProgramSnapshot,
    getProgramServerSnapshot
  );

  const storedProgram = useMemo<ProgramPaketi | null>(() => {
    if (!rawStored) return null;
    try {
      const parsed = JSON.parse(rawStored) as ProgramPaketi;
      return parsed && parsed.kaynakVeriMetni ? parsed : null;
    } catch {
      return null;
    }
  }, [rawStored]);

  const program = temizlendi ? null : storedProgram ?? initialProgram;

  function handleProgramGuncellendi(yeniProgram: ProgramPaketi) {
    setTemizlendi(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(yeniProgram));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Depolama kotası doluysa sessizce yoksay
    }
  }

  function handleProgramTemizlendi() {
    setTemizlendi(true);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Sessizce yoksay
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <TopBar aktifSekme={aktifSekme} onSekmeDegistir={setAktifSekme} />

        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {aktifSekme === 'veli' ? (
            <VeliSorgulama
              program={program}
              onIdareyeGit={() => setAktifSekme('idare')}
            />
          ) : (
            <IdarePaneli
              program={program}
              onProgramGuncellendi={handleProgramGuncellendi}
              onProgramTemizlendi={handleProgramTemizlendi}
              onVeliEkraninaDon={() => setAktifSekme('veli')}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>Öğretmen Nerede? · Okul Veli Bilgilendirme Sistemi</span>
            <span>
              Gizlilik ilkesi gereği yalnızca okul içi ders ve nöbet konumları
              paylaşılır.
            </span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
