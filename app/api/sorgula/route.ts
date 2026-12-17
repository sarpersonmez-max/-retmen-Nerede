import { NextRequest, NextResponse } from 'next/server';
import { GEMINI_MODEL, getGeminiClient } from '@/lib/gemini';
import { ASISTAN_TALIMATI } from '@/lib/talimat';
import { getActiveProgram } from '@/lib/programStore';
import type { KonumSorguSonucu } from '@/lib/types';

export const runtime = 'nodejs';

interface SorguIstegi {
  ogretmenAdi?: string;
  gun?: string;
  saat?: string;
  kaynakVeriMetni?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SorguIstegi;
    const ogretmenAdi = body.ogretmenAdi?.trim() ?? '';
    const gun = body.gun?.trim() ?? '';
    const saat = body.saat?.trim() ?? '';

    if (!ogretmenAdi) {
      return NextResponse.json(
        { error: 'Lütfen sorgulamak istediğiniz öğretmenin adını girin veya listeden seçin.' },
        { status: 400 }
      );
    }

    if (!gun || !saat) {
      return NextResponse.json(
        { error: 'Lütfen geçerli bir gün ve saat bilgisi belirtin.' },
        { status: 400 }
      );
    }

    const activeProgram = getActiveProgram();
    const kaynakVeriMetni =
      body.kaynakVeriMetni?.trim() || activeProgram?.kaynakVeriMetni?.trim() || '';

    if (!kaynakVeriMetni) {
      return NextResponse.json(
        {
          error:
            'Sisteme henüz ders programı veya nöbet listesi yüklenmemiştir. İdare panelinden program yükleyebilirsiniz.',
        },
        { status: 400 }
      );
    }

    const ai = getGeminiClient();

    const queryPrompt = `Aşağıda okul idaresi tarafından yüklenen haftalık ders programı ve nöbet listesi verileri bulunmaktadır.

VELİ SORGUSU:
- Aranan Öğretmen: ${ogretmenAdi}
- Sorgulanan Gün: ${gun}
- Sorgulanan Saat: ${saat}

GÖREVİN:
Yalnızca aşağıdaki yüklenmiş verilere dayanarak öğretmenin "${gun}" günü saat "${saat}" itibarıyla anlık durumunu ve konumunu belirle.
- Eğer öğretmen o gün ve saatte dersteyse "anlikDurum" değerini "Derste" yap; "konumBilgisi" alanına sınıf/derslik adı ve dersin adını yaz; "zamanBilgisi" alanına dersin başlangıç-bitiş saatlerini yaz.
- Eğer öğretmen o gün ve saatte nöbetçiyse "anlikDurum" değerini "Nöbetçi" yap; "konumBilgisi" alanına bulunduğu kat/bölge bilgisini yaz (örn: "2. Kat", "Bahçe", "Zemin Kat"); "zamanBilgisi" alanına nöbetin başlangıç-bitiş saatlerini yaz.
- Eğer öğretmen programda kayıtlı olduğu hâlde o gün ve saatte aktif dersi veya nöbeti yoksa "anlikDurum" değerini "Ders Dışı / Boş" yap; "konumBilgisi" alanına "Belirtilen saatte aktif ders veya nöbet kaydı bulunmuyor" yaz; "zamanBilgisi" alanına bir sonraki uygun aralığı veya "Ders dışı zaman" bilgisini yaz.
- Eğer aranan öğretmen yüklenen verilerde hiç bulunmuyorsa veya veri yetersizse tahmin yürütme: "anlikDurum" değerini "Bulunamadı" yap ve "konumBilgisi", "zamanBilgisi", "gunlukOzet" alanlarına "Programda bu bilgi bulunamadı" yaz.
- "gunlukOzet" alanına öğretmenin o günkü bir sonraki ders veya nöbet saati ile yerini yaz (varsa; yoksa o gün için kalan başka ders/nöbet bulunmadığını belirt).
- "gunlukProgram" dizisine öğretmenin sorgulanan "${gun}" günündeki tüm ders ve nöbet kayıtlarını saat sırasıyla ekle (kişisel veri ekleme).
- Telefon numarası, ev adresi gibi kişisel verileri KESİNLİKLE paylaşma.
- Eğer dosyalarda saat aralığı veya sınıf çakışması varsa çakışmadan bahsetmeden en güncel/son satırı baz al ve "idareTeyitNotu" alanına idareye teyit edilmesi gerektiğini nazikçe yaz; çakışma yoksa "idareTeyitNotu" alanını boş string "" bırak.

YÜKLENEN PROGRAM VE NÖBET VERİLERİ:
${kaynakVeriMetni}`;

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: ASISTAN_TALIMATI,
      input: queryPrompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ogretmenAdi: {
              type: 'string',
              description: 'Bulunan öğretmenin tam adı soyadı veya aranan ad.',
            },
            anlikDurum: {
              type: 'string',
              enum: ['Derste', 'Nöbetçi', 'Ders Dışı / Boş', 'Bulunamadı'],
              description: 'Öğretmenin sorgulanan gün ve saatteki anlık durumu.',
            },
            konumBilgisi: {
              type: 'string',
              description:
                'Dersteyse sınıf/derslik ve ders adı; nöbetçiyse kat/bölge; yoksa uygun durum veya Programda bu bilgi bulunamadı.',
            },
            zamanBilgisi: {
              type: 'string',
              description: 'İlgili dersin veya nöbetin başlangıç-bitiş saat aralığı.',
            },
            gunlukOzet: {
              type: 'string',
              description:
                'Öğretmenin o günkü bir sonraki ders/nöbet saati ve yeri (varsa).',
            },
            aciklama: {
              type: 'string',
              description:
                'Veliye yönelik nazik, resmi, kısa ve net bilgilendirme cümlesi.',
            },
            idareTeyitNotu: {
              type: 'string',
              description:
                'Çakışma varsa idareye teyit notu, yoksa boş string.',
            },
            gunlukProgram: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  saatAraligi: { type: 'string' },
                  tur: { type: 'string', enum: ['Ders', 'Nöbet'] },
                  yer: { type: 'string' },
                  aciklama: { type: 'string' },
                },
                required: ['saatAraligi', 'tur', 'yer', 'aciklama'],
              },
              description: 'Öğretmenin sorgulanan gündeki tüm ders ve nöbet akışı.',
            },
          },
          required: [
            'ogretmenAdi',
            'anlikDurum',
            'konumBilgisi',
            'zamanBilgisi',
            'gunlukOzet',
            'aciklama',
            'idareTeyitNotu',
            'gunlukProgram',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return NextResponse.json(
        { error: 'Sorgu yanıtı oluşturulamadı. Lütfen tekrar deneyin.' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText) as Omit<
      KonumSorguSonucu,
      'sorguGunu' | 'sorguSaati'
    > & { idareTeyitNotu?: string };

    const sonuc: KonumSorguSonucu = {
      ogretmenAdi: parsed.ogretmenAdi || ogretmenAdi,
      sorguGunu: gun,
      sorguSaati: saat,
      anlikDurum: parsed.anlikDurum,
      konumBilgisi: parsed.konumBilgisi,
      zamanBilgisi: parsed.zamanBilgisi,
      gunlukOzet: parsed.gunlukOzet,
      aciklama: parsed.aciklama,
      idareTeyitNotu:
        parsed.idareTeyitNotu && parsed.idareTeyitNotu.trim().length > 0
          ? parsed.idareTeyitNotu.trim()
          : null,
      gunlukProgram: Array.isArray(parsed.gunlukProgram)
        ? parsed.gunlukProgram
        : [],
    };

    return NextResponse.json({
      ok: true,
      sonuc,
    });
  } catch (err) {
    console.error('Öğretmen sorgulama hatası:', err);
    const message =
      err instanceof Error ? err.message : 'Sorgu sırasında beklenmeyen bir hata oluştu.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
