'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, RotateCcw, Search, UserCheck } from 'lucide-react';
import SonucPaneli from './SonucPaneli';
import type { KonumSorguSonucu, ProgramPaketi } from '@/lib/types';

const TURKCE_GUNLER = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

const HAFTA_GUNLERI = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
  'Pazar',
];

function getSimdikiGunVeSaat() {
  const simdi = new Date();
  const gun = TURKCE_GUNLER[simdi.getDay()] ?? 'Pazartesi';
  const saat = String(simdi.getHours()).padStart(2, '0');
  const dakika = String(simdi.getMinutes()).padStart(2, '0');
  return {
    gun,
    saat: `${saat}:${dakika}`,
  };
}

interface VeliSorgulamaProps {
  program: ProgramPaketi | null;
  onIdareyeGit: () => void;
}

export default function VeliSorgulama({
  program,
  onIdareyeGit,
}: VeliSorgulamaProps) {
  const [otomatikZaman, setOtomatikZaman] = useState(true);
  const [seciliGun, setSeciliGun] = useState<string>('Pazartesi');
  const [seciliSaat, setSeciliSaat] = useState<string>('09:00');
  const [zamanHazir, setZamanHazir] = useState(false);

  const [ogretmenArama, setOgretmenArama] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<KonumSorguSonucu | null>(null);

  useEffect(() => {
    if (!otomatikZaman) return;

    const guncelle = () => {
      const { gun, saat } = getSimdikiGunVeSaat();
      setSeciliGun(gun);
      setSeciliSaat(saat);
      setZamanHazir(true);
    };

    guncelle();
    const interval = window.setInterval(guncelle, 30000);
    return () => window.clearInterval(interval);
  }, [otomatikZaman]);

  const filtrelenmisOgretmenler = useMemo(() => {
    const liste = program?.ogretmenler ?? [];
    const aranan = ogretmenArama.trim().toLocaleLowerCase('tr');
    if (!aranan) return liste;
    return liste.filter((ad) => ad.toLocaleLowerCase('tr').includes(aranan));
  }, [program, ogretmenArama]);

  async function sorgula(hedefOgretmen?: string) {
    const sorgulanacakAd = (hedefOgretmen ?? ogretmenArama).trim();
    if (!sorgulanacakAd) {
      setHata('Lütfen bir öğretmen adı girin veya listeden seçin.');
      return;
    }

    if (!program?.kaynakVeriMetni) {
      setHata(
        'Henüz ders programı veya nöbet listesi yüklenmemiş. İdare Paneli üzerinden program yükleyebilirsiniz.'
      );
      return;
    }

    setYukleniyor(true);
    setHata(null);

    try {
      const response = await fetch('/api/sorgula', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ogretmenAdi: sorgulanacakAd,
          gun: seciliGun,
          saat: seciliSaat,
          kaynakVeriMetni: program.kaynakVeriMetni,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        sonuc?: KonumSorguSonucu;
        error?: string;
      };

      if (!response.ok || !data.sonuc) {
        throw new Error(data.error || 'Sorgulama sırasında bir hata oluştu.');
      }

      setSonuc(data.sonuc);
    } catch (err) {
      setSonuc(null);
      setHata(
        err instanceof Error
          ? err.message
          : 'Konum bilgisi alınırken bir sorun oluştu.'
      );
    } finally {
      setYukleniyor(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sorgula();
  }

  function handleSimdiyeSifirla() {
    setOtomatikZaman(true);
    const { gun, saat } = getSimdikiGunVeSaat();
    setSeciliGun(gun);
    setSeciliSaat(saat);
  }

  return (
    <div className="space-y-8">
      {/* Başlık ve Veli Bilgilendirme Girişi */}
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
            Öğretmeninizin okul içindeki anlık yerini öğrenin
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Görüşmek istediğiniz öğretmeni seçerek o gün ve saatte hangi derslikte
            veya nöbet bölgesinde olduğunu hızlıca görüntüleyebilirsiniz.
          </p>
        </div>

        {program && (
          <div className="text-xs text-slate-500 shrink-0 tabular-nums">
            <span>Aktif program: {program.ogretmenler.length} öğretmen</span>
            <span aria-hidden="true"> · </span>
            <span>
              {new Date(program.guncellenmeTarihi).toLocaleDateString('tr-TR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
              })}
            </span>
          </div>
        )}
      </section>

      {/* Üst Bilgi Çubuğu: Gün ve Saat (Otomatik veya İsteğe Bağlı Seçim) */}
      <section
        aria-label="Gün ve saat bilgisi"
        className="rounded-xl border border-slate-200 bg-white p-4 sm:px-6 sm:py-4"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <div className="flex items-center gap-2.5 text-slate-900">
              <Calendar className="h-4 w-4 text-blue-700 shrink-0" />
              <span className="text-sm font-semibold">
                {zamanHazir ? seciliGun : 'Yükleniyor...'}
              </span>
            </div>

            <div className="flex items-center gap-2.5 text-slate-900">
              <Clock className="h-4 w-4 text-blue-700 shrink-0" />
              <span className="font-mono text-sm font-semibold tabular-nums">
                {zamanHazir ? seciliSaat : '--:--'}
              </span>
            </div>

            <span className="text-xs text-slate-500">
              {otomatikZaman
                ? 'Otomatik güncel gün ve saat'
                : 'Özel seçilen gün ve saat'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="gun-secimi" className="sr-only">
                Gün Seçimi
              </label>
              <select
                id="gun-secimi"
                value={seciliGun}
                onChange={(e) => {
                  setOtomatikZaman(false);
                  setSeciliGun(e.target.value);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                {HAFTA_GUNLERI.map((gun) => (
                  <option key={gun} value={gun}>
                    {gun}
                  </option>
                ))}
              </select>

              <label htmlFor="saat-secimi" className="sr-only">
                Saat Seçimi
              </label>
              <input
                id="saat-secimi"
                type="time"
                value={seciliSaat}
                onChange={(e) => {
                  setOtomatikZaman(false);
                  setSeciliSaat(e.target.value);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-medium text-slate-800 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            {!otomatikZaman && (
              <button
                type="button"
                onClick={handleSimdiyeSifirla}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Şimdiye Sıfırla</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Ana 2 Kolonlu Sorgulama ve Sonuç Alanı */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Sol Kolon: Öğretmen Arama ve Liste Seçimi */}
        <section
          aria-label="Öğretmen arama"
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="ogretmen-adi"
                className="block text-sm font-semibold text-slate-900"
              >
                Öğretmen Adı Soyadı
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="ogretmen-adi"
                  type="text"
                  value={ogretmenArama}
                  onChange={(e) => setOgretmenArama(e.target.value)}
                  placeholder="Örn: Ayşe Yılmaz"
                  autoComplete="off"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={yukleniyor || !ogretmenArama.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 whitespace-nowrap"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span>{yukleniyor ? 'Sorgulanıyor...' : 'Konumunu Göster'}</span>
            </button>
          </form>

          {/* Listeden Öğretmen Seçme Alanı */}
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-700">
                Listeden Öğretmen Seçin
              </h2>
              {program && (
                <span className="text-xs text-slate-500 tabular-nums">
                  {filtrelenmisOgretmenler.length} kişi
                </span>
              )}
            </div>

            {!program ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center space-y-2.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Kayıtlı öğretmen listesi henüz oluşturulmamış. İdare Paneli&apos;nden
                  ders programı veya nöbet listesi yükleyerek listeyi oluşturabilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={onIdareyeGit}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
                >
                  Program Yükle
                </button>
              </div>
            ) : filtrelenmisOgretmenler.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Aramanızla eşleşen öğretmen listede bulunamadı. Yine de yukarıdaki
                düğme ile sorgulayabilirsiniz.
              </p>
            ) : (
              <div
                role="listbox"
                aria-label="Kayıtlı öğretmenler"
                className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200"
              >
                {filtrelenmisOgretmenler.map((ad) => {
                  const secili =
                    ogretmenArama.trim().toLocaleLowerCase('tr') ===
                    ad.toLocaleLowerCase('tr');

                  return (
                    <button
                      key={ad}
                      type="button"
                      role="option"
                      aria-selected={secili}
                      onClick={() => {
                        setOgretmenArama(ad);
                        void sorgula(ad);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                        secili
                          ? 'bg-blue-50 text-blue-900 font-semibold'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{ad}</span>
                      {secili && (
                        <UserCheck className="h-4 w-4 text-blue-700 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Sağ Kolon: Sonuç Paneli */}
        <section aria-label="Konum sonucu" className="lg:col-span-7">
          <SonucPaneli
            sonuc={sonuc}
            yukleniyor={yukleniyor}
            hata={hata}
            programVarMi={Boolean(program)}
            onIdareyeGit={onIdareyeGit}
          />
        </section>
      </div>
    </div>
  );
}
