export type DosyaTuru = 'ders_programi' | 'nobet_listesi' | 'genel';

export interface YuklenenDosyaBilgisi {
  ad: string;
  tur: DosyaTuru;
  boyut: number;
  format: string;
}

export interface ProgramPaketi {
  guncellenmeTarihi: string;
  dosyalar: YuklenenDosyaBilgisi[];
  ogretmenler: string[];
  kaynakVeriMetni: string;
  kayitSayisi: number;
  ozetNotu: string;
}

export type AnlikDurum = 'Derste' | 'Nöbetçi' | 'Ders Dışı / Boş' | 'Bulunamadı';

export interface GunlukAkisSatiri {
  saatAraligi: string;
  tur: 'Ders' | 'Nöbet';
  yer: string;
  aciklama: string;
}

export interface KonumSorguSonucu {
  ogretmenAdi: string;
  sorguGunu: string;
  sorguSaati: string;
  anlikDurum: AnlikDurum;
  konumBilgisi: string;
  zamanBilgisi: string;
  gunlukOzet: string;
  aciklama: string;
  idareTeyitNotu: string | null;
  gunlukProgram: GunlukAkisSatiri[];
}
