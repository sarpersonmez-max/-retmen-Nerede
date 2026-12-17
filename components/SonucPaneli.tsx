'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  Clock,
  Coffee,
  Info,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { AnlikDurum, KonumSorguSonucu } from '@/lib/types';

interface SonucPaneliProps {
  sonuc: KonumSorguSonucu | null;
  yukleniyor: boolean;
  hata: string | null;
  programVarMi: boolean;
  onIdareyeGit: () => void;
}

function getDurumStili(durum: AnlikDurum) {
  switch (durum) {
    case 'Derste':
      return {
        kapsayici: 'border-emerald-200 bg-emerald-50/50',
        baslikRenk: 'text-emerald-800',
        etiket: 'Derste',
        Ikon: BookOpen,
        ikonRenk: 'text-emerald-700',
      };
    case 'Nöbetçi':
      return {
        kapsayici: 'border-amber-200 bg-amber-50/50',
        baslikRenk: 'text-amber-800',
        etiket: 'Nöbetçi',
        Ikon: ShieldCheck,
        ikonRenk: 'text-amber-700',
      };
    case 'Ders Dışı / Boş':
      return {
        kapsayici: 'border-slate-200 bg-slate-50',
        baslikRenk: 'text-slate-800',
        etiket: 'Ders Dışı / Boş',
        Ikon: Coffee,
        ikonRenk: 'text-slate-600',
      };
    case 'Bulunamadı':
    default:
      return {
        kapsayici: 'border-rose-200 bg-rose-50/50',
        baslikRenk: 'text-rose-800',
        etiket: 'Programda Bu Bilgi Bulunamadı',
        Ikon: AlertCircle,
        ikonRenk: 'text-rose-700',
      };
  }
}

export default function SonucPaneli({
  sonuc,
  yukleniyor,
  hata,
  programVarMi,
  onIdareyeGit,
}: SonucPaneliProps) {
  if (yukleniyor) {
    return (
      <div
        aria-busy="true"
        aria-label="Konum bilgisi sorgulanıyor"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
      >
        <div className="space-y-2.5">
          <div className="h-4 w-28 rounded bg-slate-200 animate-pulse" />
          <div className="h-7 w-56 rounded bg-slate-200 animate-pulse" />
          <div className="h-4 w-full max-w-md rounded bg-slate-100 animate-pulse" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3 pt-2">
          <div className="h-24 rounded-lg border border-slate-100 bg-slate-50 animate-pulse" />
          <div className="h-24 rounded-lg border border-slate-100 bg-slate-50 animate-pulse" />
          <div className="h-24 rounded-lg border border-slate-100 bg-slate-50 animate-pulse" />
        </div>
      </div>
    );
  }

  if (hata) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-200 bg-rose-50/60 p-6 space-y-2"
      >
        <div className="flex items-center gap-2 text-rose-800 font-semibold text-base">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>Sorgu Tamamlanamadı</span>
        </div>
        <p className="text-sm text-rose-900/90 leading-relaxed">{hata}</p>
      </div>
    );
  }

  if (!sonuc) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 flex flex-col justify-between min-h-[340px]">
        <div className="space-y-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
            <Search className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-slate-900">
              Anlık Konum Sonucu
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
              Sol taraftaki arama alanından öğretmen adını yazın veya listeden seçim
              yaparak &ldquo;Konumunu Göster&rdquo; düğmesine tıklayın. Öğretmenin
              derste mi, nöbetçi mi yoksa boş mu olduğu burada kartlar hâlinde
              gösterilir.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5">
          {programVarMi ? (
            <div className="grid gap-4 sm:grid-cols-3 text-xs text-slate-600">
              <div className="space-y-1">
                <p className="font-semibold text-slate-800">Derste</p>
                <p>Sınıf / derslik adı ve ders bilgisi paylaşılır.</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-800">Nöbetçi</p>
                <p>Görevli olduğu kat veya okul bölgesi gösterilir.</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-800">Günlük Özet</p>
                <p>Aynı gün içindeki bir sonraki ders veya nöbet saati listelenir.</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-600">
                Henüz okul programı yüklenmemiş görünüyor. İdare panelinden Excel
                veya PDF dosyası yükleyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={onIdareyeGit}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 transition-colors"
              >
                İdare Paneline Git
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const stil = getDurumStili(sonuc.anlikDurum);
  const DurumIkon = stil.Ikon;

  return (
    <motion.div
      key={`${sonuc.ogretmenAdi}-${sonuc.sorguGunu}-${sonuc.sorguSaati}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Ana Durum Kartı */}
      <div className={`rounded-xl border p-6 ${stil.kapsayici}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600 tabular-nums">
              <span>{sonuc.sorguGunu}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{sonuc.sorguSaati}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {sonuc.ogretmenAdi}
            </h2>
          </div>

          <div className="flex items-center gap-2 self-start rounded-lg border border-black/10 bg-white px-3.5 py-2">
            <DurumIkon className={`h-4 w-4 shrink-0 ${stil.ikonRenk}`} />
            <span className={`text-sm font-semibold whitespace-nowrap ${stil.baslikRenk}`}>
              {stil.etiket}
            </span>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-700 leading-relaxed">
          {sonuc.aciklama}
        </p>

        {sonuc.idareTeyitNotu && (
          <div className="mt-4 flex items-start gap-2 border-t border-black/10 pt-3 text-xs text-slate-700">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-slate-600" />
            <span>{sonuc.idareTeyitNotu}</span>
          </div>
        )}
      </div>

      {/* 3 Detay Kartı (Konum, Zaman, Günlük Özet) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Konum Bilgisi</span>
          </div>
          <p className="text-base font-semibold text-slate-900 leading-snug">
            {sonuc.konumBilgisi}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Clock className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Zaman Bilgisi</span>
          </div>
          <p className="font-mono text-base font-semibold text-slate-900 tabular-nums leading-snug">
            {sonuc.zamanBilgisi}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <CalendarClock className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Günlük Özet</span>
          </div>
          <p className="text-sm font-medium text-slate-900 leading-relaxed">
            {sonuc.gunlukOzet}
          </p>
        </div>
      </div>

      {/* Günün Ders ve Nöbet Akışı Tablosu */}
      {sonuc.gunlukProgram.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-slate-900">
              {sonuc.sorguGunu} Günü Program Akışı
            </h3>
            <span className="text-xs text-slate-500 tabular-nums">
              {sonuc.gunlukProgram.length} kayıt
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {sonuc.gunlukProgram.map((satir, idx) => (
              <div
                key={`${satir.saatAraligi}-${idx}`}
                className="grid grid-cols-12 items-center gap-3 px-5 py-3 text-sm hover:bg-slate-50/70 transition-colors"
              >
                <div className="col-span-4 sm:col-span-3 font-mono text-xs font-medium text-slate-700 tabular-nums">
                  {satir.saatAraligi}
                </div>
                <div className="col-span-3 sm:col-span-2 text-xs font-medium text-slate-600">
                  {satir.tur}
                </div>
                <div className="col-span-5 sm:col-span-3 font-medium text-slate-900 truncate">
                  {satir.yer}
                </div>
                <div className="col-span-12 sm:col-span-4 text-xs text-slate-600 sm:text-right truncate">
                  {satir.aciklama}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
