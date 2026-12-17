'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DosyaTuru, ProgramPaketi } from '@/lib/types';

interface SeciliDosya {
  id: string;
  file: File;
  tur: DosyaTuru;
}

interface IdarePaneliProps {
  program: ProgramPaketi | null;
  onProgramGuncellendi: (program: ProgramPaketi) => void;
  onProgramTemizlendi: () => void;
  onVeliEkraninaDon: () => void;
}

function formatBoyut(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

const ORNEK_CSV_ICERIK = `Öğretmen Adı Soyadı,Tür,Gün,Başlangıç Saati,Bitiş Saati,Sınıf / Bölge,Ders / Görev Açıklaması
Ayşe Yılmaz,Ders,Pazartesi,08:30,09:10,9-A Sınıfı,Matematik
Ayşe Yılmaz,Ders,Pazartesi,09:20,10:00,10-B Sınıfı,Matematik
Ayşe Yılmaz,Nöbet,Pazartesi,10:00,10:15,2. Kat Koridor,Teneffüs Nöbeti
Ayşe Yılmaz,Ders,Pazartesi,10:15,10:55,11-A Sınıfı,Geometri
Ayşe Yılmaz,Ders,Salı,09:20,10:00,9-A Sınıfı,Matematik
Ayşe Yılmaz,Nöbet,Çarşamba,12:15,13:00,Bahçe,Öğle Arası Nöbeti
Mehmet Demir,Ders,Pazartesi,08:30,09:10,10-A Sınıfı,Fizik
Mehmet Demir,Nöbet,Pazartesi,09:10,09:20,Zemin Kat Giriş,Teneffüs Nöbeti
Mehmet Demir,Ders,Pazartesi,09:20,10:00,11-C Sınıfı,Fizik
Mehmet Demir,Ders,Salı,10:15,10:55,12-A Sınıfı,Fizik Laboratuvarı
Zeynep Kaya,Ders,Pazartesi,08:30,09:10,11-B Sınıfı,Türk Dili ve Edebiyatı
Zeynep Kaya,Ders,Pazartesi,10:15,10:55,9-C Sınıfı,Türk Dili ve Edebiyatı
Zeynep Kaya,Nöbet,Pazartesi,12:15,13:00,1. Kat Koridor,Öğle Arası Nöbeti
Caner Öztürk,Nöbet,Pazartesi,08:15,08:30,Bahçe Kapısı,Sabah Karşılama Nöbeti
Caner Öztürk,Ders,Pazartesi,09:20,10:00,12-B Sınıfı,Tarih
Caner Öztürk,Ders,Pazartesi,11:05,11:45,10-A Sınıfı,T.C. İnkılap Tarihi
`;

export default function IdarePaneli({
  program,
  onProgramGuncellendi,
  onProgramTemizlendi,
  onVeliEkraninaDon,
}: IdarePaneliProps) {
  const dersInputRef = useRef<HTMLInputElement | null>(null);
  const nobetInputRef = useRef<HTMLInputElement | null>(null);

  const [seciliDosyalar, setSeciliDosyalar] = useState<SeciliDosya[]>([]);
  const [surukleAktif, setSurukleAktif] = useState<DosyaTuru | null>(null);
  const [isleniyor, setIsleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [basariMesaji, setBasariMesaji] = useState<string | null>(null);
  const [temizlemeOnayi, setTemizlemeOnayi] = useState(false);

  function dosyaEkle(fileList: FileList | null, tur: DosyaTuru) {
    if (!fileList || fileList.length === 0) return;
    setHata(null);
    setBasariMesaji(null);

    const kabulEdilen = ['xlsx', 'xls', 'csv', 'pdf'];
    const yeniListe: SeciliDosya[] = [];

    Array.from(fileList).forEach((file) => {
      const ext = file.name.toLowerCase().split('.').pop() ?? '';
      if (!kabulEdilen.includes(ext)) {
        setHata(
          `"${file.name}" desteklenmeyen bir dosya türü. Lütfen .xlsx, .xls, .csv veya .pdf dosyası seçin.`
        );
        return;
      }

      yeniListe.push({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        tur,
      });
    });

    if (yeniListe.length > 0) {
      setSeciliDosyalar((onceki) => [...onceki, ...yeniListe]);
    }
  }

  function dosyaKaldir(id: string) {
    setSeciliDosyalar((onceki) => onceki.filter((item) => item.id !== id));
  }

  function ornekCsvIndir() {
    const blob = new Blob(['\uFEFF' + ORNEK_CSV_ICERIK], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ornek_okul_programi_ve_nobet.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleProgramiGuncelle() {
    if (seciliDosyalar.length === 0) {
      setHata('Lütfen yüklemek için en az bir Excel (.xlsx, .csv) veya PDF dosyası seçin.');
      return;
    }

    setIsleniyor(true);
    setHata(null);
    setBasariMesaji(null);

    try {
      const formData = new FormData();
      seciliDosyalar.forEach(({ file, tur }) => {
        formData.append('files', file);
        formData.append('fileTypes', tur);
      });

      const response = await fetch('/api/program-yukle', {
        method: 'POST',
        body: formData,
      });

      const data = (await response.json()) as {
        ok?: boolean;
        program?: ProgramPaketi;
        error?: string;
      };

      if (!response.ok || !data.program) {
        throw new Error(
          data.error || 'Program dosyaları işlenirken bir hata oluştu.'
        );
      }

      onProgramGuncellendi(data.program);
      setSeciliDosyalar([]);
      setBasariMesaji(
        data.program.ozetNotu ||
          'Yüklenen dosyalar işlendi ve sisteme başarıyla kaydedildi.'
      );
    } catch (err) {
      setHata(
        err instanceof Error
          ? err.message
          : 'Program güncellenirken beklenmeyen bir sorun oluştu.'
      );
    } finally {
      setIsleniyor(false);
    }
  }

  async function handleProgramiTemizle() {
    try {
      await fetch('/api/program-yukle', { method: 'DELETE' });
    } catch {
      // Yerel temizleme yine devam eder
    }
    onProgramTemizlendi();
    setTemizlemeOnayi(false);
    setBasariMesaji(null);
  }

  const dersDosyalari = seciliDosyalar.filter((d) => d.tur === 'ders_programi');
  const nobetDosyalari = seciliDosyalar.filter((d) => d.tur === 'nobet_listesi');

  return (
    <div className="space-y-8">
      {/* Başlık */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Veri Yükleme Paneli
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Okulun haftalık ders programını ve nöbet listesini Excel (.xlsx, .csv)
            veya PDF olarak yükleyin. Yüklenen veriler veli sorgulama ekranında
            anında kullanıma açılır.
          </p>
        </div>

        <button
          type="button"
          onClick={ornekCsvIndir}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Örnek Şablon İndir (.csv)</span>
        </button>
      </section>

      {/* Yükleme Alanı */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Slot 1: Haftalık Ders Programı */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setSurukleAktif('ders_programi');
            }}
            onDragLeave={() => setSurukleAktif(null)}
            onDrop={(e) => {
              e.preventDefault();
              setSurukleAktif(null);
              dosyaEkle(e.dataTransfer.files, 'ders_programi');
            }}
            className={`rounded-xl border-2 border-dashed p-6 transition-colors flex flex-col justify-between gap-4 ${
              surukleAktif === 'ders_programi'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
            }`}
          >
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Haftalık Ders Programı
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Excel (.xlsx, .xls, .csv) veya PDF dosyasını buraya sürükleyin ya
                  da cihazınızdan seçin.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <input
                ref={dersInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  dosyaEkle(e.target.files, 'ders_programi');
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => dersInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Ders Programı Seç</span>
              </button>

              {dersDosyalari.length > 0 && (
                <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                  {dersDosyalari.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {item.file.name}
                        </p>
                        <p className="text-slate-500 tabular-nums">
                          {formatBoyut(item.file.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => dosyaKaldir(item.id)}
                        aria-label={`${item.file.name} dosyasını kaldır`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Slot 2: Nöbet Listesi */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setSurukleAktif('nobet_listesi');
            }}
            onDragLeave={() => setSurukleAktif(null)}
            onDrop={(e) => {
              e.preventDefault();
              setSurukleAktif(null);
              dosyaEkle(e.dataTransfer.files, 'nobet_listesi');
            }}
            className={`rounded-xl border-2 border-dashed p-6 transition-colors flex flex-col justify-between gap-4 ${
              surukleAktif === 'nobet_listesi'
                ? 'border-blue-600 bg-blue-50/50'
                : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
            }`}
          >
            <div className="space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-amber-700">
                <FileText className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Nöbet Listesi
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Öğretmenlerin kat ve bahçe nöbet çizelgesini Excel (.xlsx, .csv)
                  veya PDF olarak ekleyin.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <input
                ref={nobetInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  dosyaEkle(e.target.files, 'nobet_listesi');
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => nobetInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Nöbet Listesi Seç</span>
              </button>

              {nobetDosyalari.length > 0 && (
                <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                  {nobetDosyalari.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {item.file.name}
                        </p>
                        <p className="text-slate-500 tabular-nums">
                          {formatBoyut(item.file.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => dosyaKaldir(item.id)}
                        aria-label={`${item.file.name} dosyasını kaldır`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Hata / Başarı Bildirimleri */}
        {hata && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{hata}</span>
          </div>
        )}

        {basariMesaji && (
          <div
            role="status"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
              <span>{basariMesaji}</span>
            </div>
            <button
              type="button"
              onClick={onVeliEkraninaDon}
              className="rounded-lg border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap shrink-0 transition-colors"
            >
              Veli Ekranında Test Et
            </button>
          </div>
        )}

        {/* Programı Güncelle Eylem Çubuğu */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            {seciliDosyalar.length > 0
              ? `${seciliDosyalar.length} dosya yüklemeye hazır. İşlemek için düğmeye tıklayın.`
              : 'Tek dosya içinde hem ders hem nöbet listesi varsa herhangi bir alandan yükleyebilirsiniz.'}
          </p>

          <button
            type="button"
            disabled={isleniyor || seciliDosyalar.length === 0}
            onClick={handleProgramiGuncelle}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${isleniyor ? 'animate-spin' : ''}`}
            />
            <span>
              {isleniyor ? 'Dosyalar İşleniyor...' : 'Programı Güncelle'}
            </span>
          </button>
        </div>
      </section>

      {/* Kayıtlı Sistem Onay Durumu */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Sistemdeki Aktif Program Durumu
            </h2>
            {program ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>İşlendi ve Kaydedildi</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Son güncelleme:{' '}
                  {new Date(program.guncellenmeTarihi).toLocaleString('tr-TR', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span aria-hidden="true">·</span>
                <span>{program.ogretmenler.length} Öğretmen</span>
                {program.kayitSayisi > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{program.kayitSayisi} Satır</span>
                  </>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Henüz sisteme işlenmiş bir program dosyası bulunmuyor.
              </p>
            )}
          </div>

          {program && (
            <div className="shrink-0">
              {!temizlemeOnayi ? (
                <button
                  type="button"
                  onClick={() => setTemizlemeOnayi(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-rose-700 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Programı Temizle</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleProgramiTemizle}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    Evet, Sil
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemizlemeOnayi(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Vazgeç
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {program && (
          <div className="grid gap-6 border-t border-slate-100 pt-5 md:grid-cols-2">
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-700">
                Yüklenen Dosyalar
              </h3>
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {program.dosyalar.map((dosya, i) => (
                  <li
                    key={`${dosya.ad}-${i}`}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <span className="font-medium text-slate-900 truncate">
                      {dosya.ad}
                    </span>
                    <span className="text-slate-500 whitespace-nowrap tabular-nums">
                      {dosya.format} · {formatBoyut(dosya.boyut)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-700">
                Tanımlanan Öğretmenler ({program.ogretmenler.length})
              </h3>
              {program.ogretmenler.length > 0 ? (
                <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed">
                  {program.ogretmenler.join(' · ')}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Öğretmen adı çıkarılamadı.
                </p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
