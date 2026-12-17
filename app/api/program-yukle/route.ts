import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { GEMINI_MODEL, getGeminiClient } from '@/lib/gemini';
import { ASISTAN_TALIMATI } from '@/lib/talimat';
import {
  clearActiveProgram,
  getActiveProgram,
  setActiveProgram,
} from '@/lib/programStore';
import type { DosyaTuru, ProgramPaketi, YuklenenDosyaBilgisi } from '@/lib/types';

export const runtime = 'nodejs';

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

function getFileExtension(filename: string): string {
  const parts = filename.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

function normalizeTur(value: string | null): DosyaTuru {
  if (value === 'ders_programi' || value === 'nobet_listesi') {
    return value;
  }
  return 'genel';
}

function parseSpreadsheetBuffer(buffer: Buffer, filename: string): string {
  const workbook = XLSX.read(buffer, { type: 'buffer', codepage: 65001 });
  const sections: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const csv = XLSX.utils.sheet_to_csv(sheet, {
      blankrows: false,
      FS: ' | ',
    });
    const trimmed = csv.trim();
    if (trimmed) {
      sections.push(`Sayfa: ${sheetName}\n${trimmed}`);
    }
  }

  if (sections.length === 0) {
    return `Dosya (${filename}) boş veya okunabilir tablo içermiyor.`;
  }

  return sections.join('\n\n');
}

export async function GET() {
  const active = getActiveProgram();
  return NextResponse.json({
    ok: true,
    program: active,
  });
}

export async function DELETE() {
  clearActiveProgram();
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const rawFiles = formData.getAll('files');
    const rawTypes = formData.getAll('fileTypes');

    const files: Array<{ file: File; tur: DosyaTuru }> = [];

    rawFiles.forEach((entry, index) => {
      if (entry instanceof File && entry.size > 0) {
        const typeVal =
          typeof rawTypes[index] === 'string' ? (rawTypes[index] as string) : null;
        files.push({
          file: entry,
          tur: normalizeTur(typeVal),
        });
      }
    });

    if (files.length === 0) {
      return NextResponse.json(
        { error: 'Lütfen en az bir Excel (.xlsx, .xls, .csv) veya PDF dosyası seçin.' },
        { status: 400 }
      );
    }

    const dosyaBilgileri: YuklenenDosyaBilgisi[] = [];
    const spreadsheetTexts: string[] = [];
    const pdfBlocks: Array<{
      type: 'document';
      mime_type: 'application/pdf';
      data: string;
      filename: string;
      tur: DosyaTuru;
    }> = [];

    for (const { file, tur } of files) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          {
            error: `"${file.name}" dosyası 15 MB sınırını aşıyor. Lütfen daha küçük bir dosya yükleyin.`,
          },
          { status: 400 }
        );
      }

      const ext = getFileExtension(file.name);
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const turLabel =
        tur === 'ders_programi'
          ? 'Haftalık Ders Programı'
          : tur === 'nobet_listesi'
          ? 'Nöbet Listesi'
          : 'Okul Programı / Belge';

      if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
        const parsedTable = parseSpreadsheetBuffer(buffer, file.name);
        spreadsheetTexts.push(
          `=== DOSYA: ${file.name} (${turLabel}) ===\n${parsedTable}`
        );
        dosyaBilgileri.push({
          ad: file.name,
          tur,
          boyut: file.size,
          format: ext.toUpperCase(),
        });
      } else if (ext === 'pdf') {
        const base64 = buffer.toString('base64');
        pdfBlocks.push({
          type: 'document',
          mime_type: 'application/pdf',
          data: base64,
          filename: file.name,
          tur,
        });
        dosyaBilgileri.push({
          ad: file.name,
          tur,
          boyut: file.size,
          format: 'PDF',
        });
      } else {
        return NextResponse.json(
          {
            error: `Desteklenmeyen dosya formatı (${file.name}). Yalnızca .xlsx, .xls, .csv veya .pdf yükleyebilirsiniz.`,
          },
          { status: 400 }
        );
      }
    }

    const ai = getGeminiClient();

    const promptInstruction = `İdare tarafından yüklenen okul ders programı ve/veya nöbet listesi dosyalarını analiz et.
Görevlerin:
1. Dosyalarda geçen tüm öğretmenlerin ad ve soyadlarını tekil (tekrarsız) ve alfabetik sıralı bir liste olarak çıkar ("ogretmenler").
2. Eğer PDF belgesi varsa, PDF içindeki tüm ders programı ve nöbet listesi satırlarını hiçbir ders, gün, saat, sınıf, kat veya öğretmen bilgisini atlamadan okunaklı yapılandırılmış metin tablosuna dönüştür ("pdfCikarilanMetin"). PDF yoksa boş string döndür.
3. Toplam işlenen program/nöbet satırı sayısını tahmin et ("kayitSayisi").
4. İdareye gösterilecek kısa, net bir Türkçe onay özeti yaz ("ozetNotu", örn: "18 öğretmen için haftalık ders programı ve nöbet kayıtları başarıyla işlendi.").

ÖNEMLİ GÜVENLİK KURALI:
- Telefon numarası, ev adresi, T.C. kimlik no veya e-posta gibi kişisel verileri KESİNLİKLE çıktıya dahil etme. Yalnızca öğretmen adı soyadı, gün, saat aralığı, ders/sınıf ve nöbet yeri bilgilerini kullan.

${
  spreadsheetTexts.length > 0
    ? `Aşağıda yüklenen Excel/CSV tablolarının metin dökümü bulunmaktadır:\n\n${spreadsheetTexts.join('\n\n')}`
    : 'Tüm veriler ekli PDF belgelerindedir.'
}
${
  pdfBlocks.length > 0
    ? `\nEkli PDF belgeleri: ${pdfBlocks.map((p) => p.filename).join(', ')}`
    : ''
}`;

    const inputContent = [
      ...pdfBlocks.map((p) => ({
        type: 'document' as const,
        mime_type: p.mime_type,
        data: p.data,
      })),
      {
        type: 'text' as const,
        text: promptInstruction,
      },
    ];

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: ASISTAN_TALIMATI,
      input: inputContent,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ogretmenler: {
              type: 'array',
              items: { type: 'string' },
              description: 'Dosyalarda bulunan tüm öğretmenlerin ad soyad listesi.',
            },
            pdfCikarilanMetin: {
              type: 'string',
              description:
                'PDF belgelerinden çıkarılan tüm ders ve nöbet satırlarının eksiksiz metin tablosu. PDF yoksa boş string.',
            },
            kayitSayisi: {
              type: 'integer',
              description: 'Çıkarılan toplam ders ve nöbet satırı sayısı.',
            },
            ozetNotu: {
              type: 'string',
              description: 'İdare onay durumu için kısa Türkçe özet mesajı.',
            },
          },
          required: [
            'ogretmenler',
            'pdfCikarilanMetin',
            'kayitSayisi',
            'ozetNotu',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'Dosyalar yapay zeka servisi tarafından işlenemedi. Lütfen dosya içeriğini kontrol edip tekrar deneyin.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as {
      ogretmenler?: string[];
      pdfCikarilanMetin?: string;
      kayitSayisi?: number;
      ozetNotu?: string;
    };

    const uniqueTeachers = Array.from(
      new Set(
        (parsed.ogretmenler ?? [])
          .map((t) => t.trim())
          .filter((t) => t.length > 1)
      )
    ).sort((a, b) => a.localeCompare(b, 'tr'));

    const combinedDataParts: string[] = [];
    if (spreadsheetTexts.length > 0) {
      combinedDataParts.push(spreadsheetTexts.join('\n\n'));
    }
    if (parsed.pdfCikarilanMetin && parsed.pdfCikarilanMetin.trim().length > 0) {
      combinedDataParts.push(
        `=== PDF BELGELERİNDEN ÇIKARILAN PROGRAM VE NÖBET VERİLERİ ===\n${parsed.pdfCikarilanMetin.trim()}`
      );
    }

    const programPaketi: ProgramPaketi = {
      guncellenmeTarihi: new Date().toISOString(),
      dosyalar: dosyaBilgileri,
      ogretmenler: uniqueTeachers,
      kaynakVeriMetni: combinedDataParts.join('\n\n'),
      kayitSayisi: typeof parsed.kayitSayisi === 'number' ? parsed.kayitSayisi : 0,
      ozetNotu:
        parsed.ozetNotu?.trim() ||
        `${uniqueTeachers.length} öğretmen için program verileri sisteme kaydedildi.`,
    };

    setActiveProgram(programPaketi);

    return NextResponse.json({
      ok: true,
      program: programPaketi,
    });
  } catch (err) {
    console.error('Program yükleme hatası:', err);
    const message =
      err instanceof Error ? err.message : 'Dosya işlenirken beklenmeyen bir hata oluştu.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
