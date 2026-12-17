'use client';

import React from 'react';

export type AktifSekme = 'veli' | 'idare';

interface TopBarProps {
  aktifSekme: AktifSekme;
  onSekmeDegistir: (sekme: AktifSekme) => void;
}

export default function TopBar({ aktifSekme, onSekmeDegistir }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSekmeDegistir('veli')}
          className="text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Öğretmen Nerede?
        </button>

        <nav
          aria-label="Ana gezinme"
          className="hidden sm:flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onSekmeDegistir('veli')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              aktifSekme === 'veli'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Veli Sorgulama
          </button>
          <button
            type="button"
            onClick={() => onSekmeDegistir('idare')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              aktifSekme === 'idare'
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            İdare Paneli
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          {aktifSekme === 'veli' ? (
            <button
              type="button"
              onClick={() => onSekmeDegistir('idare')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Program Yükle
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSekmeDegistir('veli')}
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              Veli Ekranına Dön
            </button>
          )}
        </div>
      </div>

      {/* Mobil sekme çubuğu */}
      <div className="flex sm:hidden border-t border-slate-100 px-4">
        <button
          type="button"
          onClick={() => onSekmeDegistir('veli')}
          className={`flex-1 py-2.5 text-center text-xs font-medium border-b-2 whitespace-nowrap ${
            aktifSekme === 'veli'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-600'
          }`}
        >
          Veli Sorgulama
        </button>
        <button
          type="button"
          onClick={() => onSekmeDegistir('idare')}
          className={`flex-1 py-2.5 text-center text-xs font-medium border-b-2 whitespace-nowrap ${
            aktifSekme === 'idare'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-600'
          }`}
        >
          İdare Paneli
        </button>
      </div>
    </header>
  );
}
