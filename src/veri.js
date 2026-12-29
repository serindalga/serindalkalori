export const GEMINI_MODEL = 'gemini-2.5-flash';
export const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];
export const BESIN_ONBELLEK_KEY = 'besin_onbellek_v2';
export const KULLANICI_OLCU_KEY = 'kullanici_olcu_duzeltmeleri_v1';

export const trNorm = (s = '') =>
  String(s)
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const kaliciApiKeyOku = () => {
  try {
    return localStorage.getItem('gemini_api_key_persistent') || '';
  } catch {
    return '';
  }
};

export const guvenliJsonCoz = (hamMetin = '', beklenen = 'object') => {
  const temiz = String(hamMetin)
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
  const acilis = beklenen === 'array' ? '[' : '{';
  const kapanis = beklenen === 'array' ? ']' : '}';
  const bas = temiz.indexOf(acilis);
  const son = temiz.lastIndexOf(kapanis);
  if (bas === -1 || son === -1 || son < bas) {
    throw new Error('AI yanıtı okunamadı, tekrar dene.');
  }
  return JSON.parse(temiz.slice(bas, son + 1));
};

export const geminiMetinSor = async (prompt, apiKey) => {
  const models = Array.isArray(GEMINI_FALLBACK_MODELS)
    ? GEMINI_FALLBACK_MODELS
    : [GEMINI_MODEL, 'gemini-2.0-flash'];
  const key = (apiKey || kaliciApiKeyOku()).trim();
  if (!key) throw new Error('Profil sekmesinden Gemini API anahtarını girmelisin.');
  let sonHata = 'Gemini API isteği başarısız oldu.';
  for (const model of models) {
    try {
      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/' +
          model +
          ':generateContent?key=' +
          encodeURIComponent(key),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        }
      );
      const data = await res.json();
      if (res.ok) return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      sonHata = data.error?.message || `HTTP ${res.status}`;
    } catch (err) {
      sonHata = err?.message || sonHata;
    }
  }
  throw new Error(sonHata);
};

export async function yemekAnalizEt(metinOrGorsel, opts = {}) {
  const isObj = typeof metinOrGorsel === 'object' && metinOrGorsel !== null;
  const metin = isObj
    ? metinOrGorsel.metin || metinOrGorsel.prompt || ''
    : String(metinOrGorsel || '');
  const prompt =
    opts?.prompt ||
    `Şu yemeğin tahmini kalori ve makro (protein, karbonhidrat, yağ) değerlerini JSON olarak döndür: ${metin}`;
  return await geminiMetinSor(prompt, opts?.apiKey);
}

export const GUN_ISIMLERI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const AY_ISIMLERI = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const OZEL_GUNLER = {
  '01-01': 'Yılbaşı',
  '04-23': '23 Nisan Ulusal Egemenlik',
  '05-01': '1 Mayıs Emek Günü',
  '05-19': '19 Mayıs Gençlik ve Spor',
  '07-15': '15 Temmuz Demokrasi Günü',
  '08-30': '30 Ağustos Zafer Bayramı',
  '10-29': '29 Ekim Cumhuriyet Bayramı',
};

export const ozelGunGetir = (iso = '') => OZEL_GUNLER[String(iso).slice(5, 10)] || null;

export const pazarGunuMu = (iso = '') => {
  const [y, m, g] = String(iso).split('-').map(Number);
  if (!y || !m || !g) return false;
  return new Date(y, m - 1, g).getDay() === 0;
};

export const KATEGORI_OLCU_PROFILLERI = {
  sarma_dolma_borek: [
    { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 28, rawGrams: 28, varsayilan: 5 },
    { id: 'tabak_kase', etiket: 'Porsiyon / Tabak', unit: 'tabak', grams: 220, rawGrams: 220, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
  ],
  ev_yemegi: [
    { id: 'tabak_kase', etiket: 'Tabak / Porsiyon', unit: 'tabak', grams: 250, rawGrams: 250, varsayilan: 1 },
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 30, rawGrams: 30, varsayilan: 4 },
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 200, rawGrams: 200, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 200 },
  ],
  corba: [
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 250, rawGrams: 250, varsayilan: 1 },
    { id: 'kepce', etiket: 'Kepçe', unit: 'kepçe', grams: 120, rawGrams: 120, varsayilan: 2 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 250 },
  ],
  tahil_bakliyat: [
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 25, rawGrams: 15, varsayilan: 4 },
    { id: 'tabak_kase', etiket: 'Porsiyon / Tabak', unit: 'tabak', grams: 200, rawGrams: 80, varsayilan: 1 },
    { id: 'su_bardagi', etiket: 'Su Bardağı', unit: 'bardak', grams: 180, rawGrams: 160, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
  ],
  tohum_yag: [
    { id: 'tatli_kasigi', etiket: 'Tatlı Kaşığı', unit: 'tatlı kaşığı', grams: 10, rawGrams: 10, varsayilan: 1 },
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 15, rawGrams: 15, varsayilan: 1 },
    { id: 'cay_kasigi', etiket: 'Çay Kaşığı', unit: 'çay kaşığı', grams: 5, rawGrams: 5, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 15 },
  ],
  et_tavuk_balik: [
    { id: 'tabak_kase', etiket: 'Porsiyon', unit: 'porsiyon', grams: 150, rawGrams: 195, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
  ],
  kofte_parca_et: [
    { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 30, rawGrams: 38, varsayilan: 5 },
    { id: 'tabak_kase', etiket: 'Porsiyon', unit: 'porsiyon', grams: 180, rawGrams: 225, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
  ],
  sut_kahvalti: [
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 30, rawGrams: 30, varsayilan: 3 },
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 200, rawGrams: 200, varsayilan: 1 },
    { id: 'dilim', etiket: 'Dilim', unit: 'dilim', grams: 30, rawGrams: 30, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
  ],
  adet_dilim_urun: [
    { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 50, rawGrams: 50, varsayilan: 1 },
    { id: 'dilim', etiket: 'Dilim', unit: 'dilim', grams: 35, rawGrams: 35, varsayilan: 2 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
  ],
  meyve_sebze: [
    { id: 'adet', etiket: 'Orta Adet', unit: 'adet', grams: 130, rawGrams: 130, varsayilan: 1 },
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 150, rawGrams: 150, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
  ],
  kuruyemis: [
    { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 2, rawGrams: 2, varsayilan: 10 },
    { id: 'avuc', etiket: '1 Avuç', unit: 'avuç', grams: 25, rawGrams: 25, varsayilan: 1 },
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 12, rawGrams: 12, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 25 },
  ],
  icecek_sivi: [
    { id: 'su_bardagi', etiket: 'Su Bardağı (200ml)', unit: 'bardak', grams: 200, rawGrams: 200, varsayilan: 1 },
    { id: 'kupa', etiket: 'Kupa (250ml)', unit: 'kupa', grams: 250, rawGrams: 250, varsayilan: 1 },
    { id: 'fincan', etiket: 'Fincan (100ml)', unit: 'fincan', grams: 100, rawGrams: 100, varsayilan: 1 },
    { id: 'ml', etiket: 'ml', unit: 'ml', grams: 1, rawGrams: 1, varsayilan: 200 },
  ],
  sporcu_takviyesi: [
    { id: 'olcek', etiket: '1 Ölçek (30g)', unit: 'ölçek', grams: 30, rawGrams: 30, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 30 },
  ],
};

export const BESIN_VERITABANI = [
  {
    id: 'zeytinyagli_yaprak_sarmasi',
    ad: 'Zeytinyağlı Yaprak Sarması',
    tetikleyiciler: ['zeytinyagli yaprak sarmasi', 'yaprak sarmasi', 'sarma', 'yaprak sarma'],
    kategori: 'sarma_dolma_borek',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 145, p: 2.4, k: 21.5, y: 5.4 },
    cooked100: { kcal: 145, p: 2.4, k: 21.5, y: 5.4 },
    servings: [
      { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 28, rawGrams: 28, varsayilan: 5 },
      { id: 'tabak_kase', etiket: 'Porsiyon / Tabak', unit: 'tabak', grams: 220, rawGrams: 220, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 140 },
    ],
  },
  {
    id: 'etli_yaprak_sarmasi',
    ad: 'Etli Yaprak Sarması',
    tetikleyiciler: ['etli yaprak sarmasi', 'etli sarma', 'kiymali sarma'],
    kategori: 'sarma_dolma_borek',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 162, p: 6.8, k: 18.0, y: 6.9 },
    cooked100: { kcal: 162, p: 6.8, k: 18.0, y: 6.9 },
    servings: [
      { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 30, rawGrams: 30, varsayilan: 5 },
      { id: 'tabak_kase', etiket: 'Porsiyon / Tabak', unit: 'tabak', grams: 240, rawGrams: 240, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    ],
  },
  {
    id: 'biber_dolmasi',
    ad: 'Zeytinyağlı / Etli Biber Dolması',
    tetikleyiciler: ['biber dolmasi', 'dolma', 'zeytinyagli biber dolmasi'],
    kategori: 'sarma_dolma_borek',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 128, p: 3.5, k: 17.2, y: 4.8 },
    cooked100: { kcal: 128, p: 3.5, k: 17.2, y: 4.8 },
    servings: [
      { id: 'adet', etiket: 'Orta Adet', unit: 'adet', grams: 110, rawGrams: 110, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 220 },
    ],
  },
  {
    id: 'sigara_boregi',
    ad: 'Sigara Böreği (Peynirli)',
    tetikleyiciler: ['sigara boregi', 'borek', 'peynirli borek'],
    kategori: 'sarma_dolma_borek',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 295, p: 8.5, k: 29.0, y: 16.0 },
    cooked100: { kcal: 295, p: 8.5, k: 29.0, y: 16.0 },
    servings: [
      { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 25, rawGrams: 25, varsayilan: 3 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'su_boregi',
    ad: 'Su Böreği (Peynirli)',
    tetikleyiciler: ['su boregi', 'tepsi boregi'],
    kategori: 'sarma_dolma_borek',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 268, p: 9.8, k: 28.5, y: 12.6 },
    cooked100: { kcal: 268, p: 9.8, k: 28.5, y: 12.6 },
    servings: [
      { id: 'dilim', etiket: 'Dilim / Porsiyon', unit: 'dilim', grams: 140, rawGrams: 140, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 140 },
    ],
  },
  {
    id: 'lahmacun',
    ad: 'Lahmacun',
    tetikleyiciler: ['lahmacun'],
    kategori: 'adet_dilim_urun',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 215, p: 9.6, k: 29.5, y: 6.4 },
    cooked100: { kcal: 215, p: 9.6, k: 29.5, y: 6.4 },
    servings: [
      { id: 'adet', etiket: 'Adet (130g)', unit: 'adet', grams: 130, rawGrams: 130, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 130 },
    ],
  },
  {
    id: 'simit',
    ad: 'Susamlı Simit',
    tetikleyiciler: ['simit', 'sokak simidi'],
    kategori: 'adet_dilim_urun',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 278, p: 9.2, k: 49.5, y: 4.8 },
    cooked100: { kcal: 278, p: 9.2, k: 49.5, y: 4.8 },
    servings: [
      { id: 'adet', etiket: '1 Tam Simit (100g)', unit: 'adet', grams: 100, rawGrams: 100, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'pogaca',
    ad: 'Peynirli / Sade Poğaça',
    tetikleyiciler: ['pogaca', 'peynirli pogaca', 'sade pogaca'],
    kategori: 'adet_dilim_urun',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 335, p: 8.0, k: 38.0, y: 16.5 },
    cooked100: { kcal: 335, p: 8.0, k: 38.0, y: 16.5 },
    servings: [
      { id: 'adet', etiket: 'Adet (75g)', unit: 'adet', grams: 75, rawGrams: 75, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 75 },
    ],
  },
  {
    id: 'ekmek_beyaz',
    ad: 'Beyaz Ekmek',
    tetikleyiciler: ['ekmek', 'beyaz ekmek', 'somun ekmek'],
    kategori: 'adet_dilim_urun',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 265, p: 8.5, k: 52.0, y: 1.5 },
    cooked100: { kcal: 265, p: 8.5, k: 52.0, y: 1.5 },
    servings: [
      { id: 'dilim', etiket: 'İnce Dilim (25g)', unit: 'dilim', grams: 25, rawGrams: 25, varsayilan: 2 },
      { id: 'adet', etiket: '1 Tam Ekmek (200g)', unit: 'adet', grams: 200, rawGrams: 200, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 50 },
    ],
  },
  {
    id: 'tam_bugday_ekmek',
    ad: 'Tam Buğday / Çavdar Ekmeği',
    tetikleyiciler: ['tam bugday ekmegi', 'tam bugday ekmek', 'cavdar ekmegi', 'kepek ekmegi'],
    kategori: 'adet_dilim_urun',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 242, p: 9.4, k: 44.0, y: 2.2 },
    cooked100: { kcal: 242, p: 9.4, k: 44.0, y: 2.2 },
    servings: [
      { id: 'dilim', etiket: 'Dilim (30g)', unit: 'dilim', grams: 30, rawGrams: 30, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 60 },
    ],
  },
  {
    id: 'lavas',
    ad: 'Lavaş Ekmeği',
    tetikleyiciler: ['lavas', 'tortilla'],
    kategori: 'adet_dilim_urun',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 275, p: 8.2, k: 54.0, y: 2.1 },
    cooked100: { kcal: 275, p: 8.2, k: 54.0, y: 2.1 },
    servings: [
      { id: 'adet', etiket: '1 Adet Lavaş (65g)', unit: 'adet', grams: 65, rawGrams: 65, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 65 },
    ],
  },
  {
    id: 'pirinc_pilavi',
    ad: 'Pirinç Pilavı',
    tetikleyiciler: ['pirinc pilavi', 'pirinc', 'pilav', 'jasmin pirinc', 'basmati pirinc'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Pilav',
    cigEtiket: 'Çiğ / Kuru Pirinç',
    raw100: { kcal: 358, p: 7.0, k: 79.0, y: 0.7 },
    cooked100: { kcal: 145, p: 2.7, k: 28.5, y: 2.1 },
    servings: KATEGORI_OLCU_PROFILLERI.tahil_bakliyat,
  },
  {
    id: 'bulgur_pilavi',
    ad: 'Bulgur Pilavı',
    tetikleyiciler: ['bulgur pilavi', 'bulgur'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Bulgur',
    cigEtiket: 'Çiğ / Kuru Bulgur',
    raw100: { kcal: 342, p: 12.3, k: 75.9, y: 1.3 },
    cooked100: { kcal: 125, p: 3.8, k: 22.5, y: 2.0 },
    servings: KATEGORI_OLCU_PROFILLERI.tahil_bakliyat,
  },
  {
    id: 'makarna',
    ad: 'Makarna (Sade / Haşlanmış)',
    tetikleyiciler: ['makarna', 'spagetti', 'penne', 'burgu makarna'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Haşlanmış / Pişmiş',
    cigEtiket: 'Çiğ / Kuru Makarna',
    raw100: { kcal: 357, p: 12.5, k: 72.0, y: 1.5 },
    cooked100: { kcal: 148, p: 5.1, k: 29.8, y: 0.9 },
    servings: KATEGORI_OLCU_PROFILLERI.tahil_bakliyat,
  },
  {
    id: 'yulaf_ezmesi',
    ad: 'Yulaf Ezmesi',
    tetikleyiciler: ['yulaf', 'yulaf ezmesi', 'oatmeal'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 379, p: 13.2, k: 67.7, y: 6.5 },
    cooked100: { kcal: 379, p: 13.2, k: 67.7, y: 6.5 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 12, rawGrams: 12, varsayilan: 4 },
      { id: 'su_bardagi', etiket: 'Su Bardağı', unit: 'bardak', grams: 90, rawGrams: 90, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 50 },
    ],
  },
  {
    id: 'chia_tohumu',
    ad: 'Chia Tohumu',
    tetikleyiciler: ['chia', 'chia tohumu'],
    kategori: 'tohum_yag',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 486, p: 16.5, k: 42.1, y: 30.7 },
    cooked100: { kcal: 486, p: 16.5, k: 42.1, y: 30.7 },
    servings: KATEGORI_OLCU_PROFILLERI.tohum_yag,
  },
  {
    id: 'kuru_fasulye',
    ad: 'Etli / Etsiz Kuru Fasulye Yemeği',
    tetikleyiciler: ['kuru fasulye', 'fasulye yemegi'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 132, p: 7.4, k: 16.5, y: 3.9 },
    cooked100: { kcal: 132, p: 7.4, k: 16.5, y: 3.9 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'nohut_yemegi',
    ad: 'Nohut Yemeği',
    tetikleyiciler: ['nohut', 'nohut yemegi'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 145, p: 7.2, k: 19.5, y: 4.1 },
    cooked100: { kcal: 145, p: 7.2, k: 19.5, y: 4.1 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'mercimek_corbasi',
    ad: 'Mercimek Çorbası',
    tetikleyiciler: ['mercimek corbasi', 'corba', 'ezogelin corbasi'],
    kategori: 'corba',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 62, p: 3.6, k: 8.8, y: 1.4 },
    cooked100: { kcal: 62, p: 3.6, k: 8.8, y: 1.4 },
    servings: KATEGORI_OLCU_PROFILLERI.corba,
  },
  {
    id: 'tarhana_corbasi',
    ad: 'Tarhana Çorbası',
    tetikleyiciler: ['tarhana', 'tarhana corbasi'],
    kategori: 'corba',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 68, p: 2.5, k: 10.5, y: 1.7 },
    cooked100: { kcal: 68, p: 2.5, k: 10.5, y: 1.7 },
    servings: KATEGORI_OLCU_PROFILLERI.corba,
  },
  {
    id: 'manti',
    ad: 'Kayseri Mantısı (Yoğurtlu)',
    tetikleyiciler: ['manti', 'kayseri mantisi'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 178, p: 7.6, k: 24.5, y: 5.4 },
    cooked100: { kcal: 178, p: 7.6, k: 24.5, y: 5.4 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'karniyarik',
    ad: 'Karnıyarık',
    tetikleyiciler: ['karniyarik'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 138, p: 6.2, k: 6.8, y: 9.5 },
    cooked100: { kcal: 138, p: 6.2, k: 6.8, y: 9.5 },
    servings: [
      { id: 'adet', etiket: '1 Adet (180g)', unit: 'adet', grams: 180, rawGrams: 180, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 180 },
    ],
  },
  {
    id: 'menemen',
    ad: 'Menemen',
    tetikleyiciler: ['menemen'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 108, p: 5.8, k: 4.2, y: 7.5 },
    cooked100: { kcal: 108, p: 5.8, k: 4.2, y: 7.5 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'tavuk_gogsu',
    ad: 'Tavuk Göğsü (Izgara / Haşlama)',
    tetikleyiciler: ['tavuk gogsu', 'tavuk', 'izgara tavuk', 'haslanmis tavuk'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş (Izgara/Haşlama)',
    cigEtiket: 'Çiğ Tartılmış',
    raw100: { kcal: 120, p: 22.5, k: 0, y: 2.6 },
    cooked100: { kcal: 165, p: 31.0, k: 0, y: 3.6 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'tavuk_but',
    ad: 'Tavuk But / Kalça (Derisiz)',
    tetikleyiciler: ['tavuk but', 'tavuk kalca', 'tavuk baget'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş',
    cigEtiket: 'Çiğ Tartılmış',
    raw100: { kcal: 144, p: 19.5, k: 0, y: 7.0 },
    cooked100: { kcal: 195, p: 26.0, k: 0, y: 9.6 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'izgara_kofte',
    ad: 'Izgara Dana Köfte',
    tetikleyiciler: ['kofte', 'izgara kofte', 'anne koftesi', 'kasap kofte'],
    kategori: 'kofte_parca_et',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 215, p: 17.5, k: 5.5, y: 13.5 },
    cooked100: { kcal: 245, p: 21.0, k: 6.2, y: 15.0 },
    servings: [
      { id: 'adet', etiket: 'Adet (30g)', unit: 'adet', grams: 30, rawGrams: 38, varsayilan: 5 },
      { id: 'tabak_kase', etiket: 'Porsiyon (180g)', unit: 'porsiyon', grams: 180, rawGrams: 225, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    ],
  },
  {
    id: 'dana_kiyma',
    ad: 'Dana Kıyma (Orta Yağlı)',
    tetikleyiciler: ['kiyma', 'dana kiyma', 'kavrulmus kiyma'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş / Kavrulmuş',
    cigEtiket: 'Çiğ Tartılmış',
    raw100: { kcal: 215, p: 19.0, k: 0, y: 15.0 },
    cooked100: { kcal: 265, p: 25.5, k: 0, y: 17.5 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 25, rawGrams: 30, varsayilan: 3 },
      { id: 'tabak_kase', etiket: 'Porsiyon', unit: 'porsiyon', grams: 150, rawGrams: 190, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    ],
  },
  {
    id: 'dana_biftek',
    ad: 'Dana Biftek / Antrikot / Bonfile',
    tetikleyiciler: ['biftek', 'antrikot', 'bonfile', 'kirmizi et', 'dana eti'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş (Izgara)',
    cigEtiket: 'Çiğ Tartılmış',
    raw100: { kcal: 185, p: 21.0, k: 0, y: 11.0 },
    cooked100: { kcal: 242, p: 27.5, k: 0, y: 14.0 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'somon',
    ad: 'Somon Fileto',
    tetikleyiciler: ['somon', 'somon baligi'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş (Fırın/Izgara)',
    cigEtiket: 'Çiğ Tartılmış',
    raw100: { kcal: 208, p: 20.4, k: 0, y: 13.4 },
    cooked100: { kcal: 232, p: 23.5, k: 0, y: 14.8 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'ton_baligi',
    ad: 'Ton Balığı (Süzülmüş)',
    tetikleyiciler: ['ton baligi', 'dardanel', 'konserve ton'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 132, p: 25.0, k: 0, y: 3.2 },
    cooked100: { kcal: 132, p: 25.0, k: 0, y: 3.2 },
    servings: [
      { id: 'adet', etiket: '1 Küçük Kutu (80g süz.)', unit: 'kutu', grams: 80, rawGrams: 80, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 80 },
    ],
  },
  {
    id: 'tavuk_doner',
    ad: 'Tavuk Döner (Porsiyon / Dürüm İçi)',
    tetikleyiciler: ['tavuk doner', 'doner'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 198, p: 23.0, k: 2.5, y: 10.5 },
    cooked100: { kcal: 198, p: 23.0, k: 2.5, y: 10.5 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'yogurt',
    ad: 'Ev / Tam Yağlı Yoğurt',
    tetikleyiciler: ['yogurt', 'ev yogurdu', 'tam yagli yogurt'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 62, p: 3.6, k: 4.7, y: 3.3 },
    cooked100: { kcal: 62, p: 3.6, k: 4.7, y: 3.3 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 30, rawGrams: 30, varsayilan: 3 },
      { id: 'kase', etiket: '1 Kase (200g)', unit: 'kase', grams: 200, rawGrams: 200, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    ],
  },
  {
    id: 'suzme_yogurt',
    ad: 'Süzme Yoğurt',
    tetikleyiciler: ['suzme yogurt'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 115, p: 6.8, k: 4.2, y: 7.8 },
    cooked100: { kcal: 115, p: 6.8, k: 4.2, y: 7.8 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 30, rawGrams: 30, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'yumurta',
    ad: 'Haşlanmış Yumurta (Tam)',
    tetikleyiciler: ['yumurta', 'haslanmis yumurta', 'tam yumurta'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 143, p: 12.6, k: 0.7, y: 9.5 },
    cooked100: { kcal: 155, p: 12.6, k: 1.1, y: 10.6 },
    servings: [
      { id: 'adet', etiket: 'Adet (Orta 50g)', unit: 'adet', grams: 50, rawGrams: 50, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'yumurta_beyazi',
    ad: 'Yumurta Beyazı',
    tetikleyiciler: ['yumurta beyazi', 'yumurta aki'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 52, p: 10.9, k: 0.7, y: 0.2 },
    cooked100: { kcal: 52, p: 10.9, k: 0.7, y: 0.2 },
    servings: [
      { id: 'adet', etiket: '1 Yumurta Beyazı (33g)', unit: 'adet', grams: 33, rawGrams: 33, varsayilan: 3 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'beyaz_peynir',
    ad: 'Tam Yağlı Beyaz Peynir',
    tetikleyiciler: ['beyaz peynir', 'peynir', 'ezine peyniri', 'suzme peynir'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 264, p: 17.5, k: 1.8, y: 21.0 },
    cooked100: { kcal: 264, p: 17.5, k: 1.8, y: 21.0 },
    servings: [
      { id: 'dilim', etiket: '1 Kibrit Kutusu Dilim (30g)', unit: 'dilim', grams: 30, rawGrams: 30, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 60 },
    ],
  },
  {
    id: 'kasar_peyniri',
    ad: 'Kaşar Peyniri',
    tetikleyiciler: ['kasar', 'kasar peyniri', 'taze kasar'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 355, p: 25.0, k: 1.5, y: 27.5 },
    cooked100: { kcal: 355, p: 25.0, k: 1.5, y: 27.5 },
    servings: [
      { id: 'dilim', etiket: 'Dilim (20g)', unit: 'dilim', grams: 20, rawGrams: 20, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 40 },
    ],
  },
  {
    id: 'lor_peyniri',
    ad: 'Lor Peyniri',
    tetikleyiciler: ['lor', 'lor peyniri'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 98, p: 13.5, k: 3.2, y: 3.1 },
    cooked100: { kcal: 98, p: 13.5, k: 3.2, y: 3.1 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 20, rawGrams: 20, varsayilan: 3 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'zeytin',
    ad: 'Siyah / Yeşil Zeytin',
    tetikleyiciler: ['zeytin', 'siyah zeytin', 'yesil zeytin'],
    kategori: 'kuruyemis',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 145, p: 1.0, k: 3.8, y: 14.2 },
    cooked100: { kcal: 145, p: 1.0, k: 3.8, y: 14.2 },
    servings: [
      { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 4, rawGrams: 4, varsayilan: 8 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 30 },
    ],
  },
  {
    id: 'bal',
    ad: 'Süzme Çiçek / Çam Balı',
    tetikleyiciler: ['bal', 'suzme bal'],
    kategori: 'tohum_yag',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 304, p: 0.3, k: 82.4, y: 0 },
    cooked100: { kcal: 304, p: 0.3, k: 82.4, y: 0 },
    servings: KATEGORI_OLCU_PROFILLERI.tohum_yag,
  },
  {
    id: 'fistik_ezmesi',
    ad: 'Şekersiz Fıstık Ezmesi',
    tetikleyiciler: ['fistik ezmesi', 'yer fistigi ezmesi'],
    kategori: 'tohum_yag',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 595, p: 25.0, k: 16.0, y: 49.0 },
    cooked100: { kcal: 595, p: 25.0, k: 16.0, y: 49.0 },
    servings: KATEGORI_OLCU_PROFILLERI.tohum_yag,
  },
  {
    id: 'muz',
    ad: 'Muz',
    tetikleyiciler: ['muz'],
    kategori: 'meyve_sebze',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 89, p: 1.1, k: 22.8, y: 0.3 },
    cooked100: { kcal: 89, p: 1.1, k: 22.8, y: 0.3 },
    servings: [
      { id: 'adet', etiket: 'Orta Adet (120g)', unit: 'adet', grams: 120, rawGrams: 120, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 120 },
    ],
  },
  {
    id: 'elma',
    ad: 'Elma',
    tetikleyiciler: ['elma'],
    kategori: 'meyve_sebze',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 52, p: 0.3, k: 13.8, y: 0.2 },
    cooked100: { kcal: 52, p: 0.3, k: 13.8, y: 0.2 },
    servings: [
      { id: 'adet', etiket: 'Orta Adet (150g)', unit: 'adet', grams: 150, rawGrams: 150, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    ],
  },
  {
    id: 'patates_haslama',
    ad: 'Patates (Haşlanmış / Fırın)',
    tetikleyiciler: ['patates', 'haslanmis patates', 'firin patates'],
    kategori: 'meyve_sebze',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 77, p: 2.0, k: 17.5, y: 0.1 },
    cooked100: { kcal: 87, p: 1.9, k: 20.1, y: 0.1 },
    servings: [
      { id: 'adet', etiket: 'Orta Adet (150g)', unit: 'adet', grams: 150, rawGrams: 150, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    ],
  },
  {
    id: 'badem',
    ad: 'Çiğ Badem',
    tetikleyiciler: ['badem', 'cig badem'],
    kategori: 'kuruyemis',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 579, p: 21.2, k: 21.6, y: 49.9 },
    cooked100: { kcal: 579, p: 21.2, k: 21.6, y: 49.9 },
    servings: [
      { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 1.2, rawGrams: 1.2, varsayilan: 15 },
      { id: 'avuc', etiket: '1 Avuç', unit: 'avuç', grams: 25, rawGrams: 25, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 25 },
    ],
  },
  {
    id: 'ceviz',
    ad: 'Ceviz İçi',
    tetikleyiciler: ['ceviz', 'ceviz ici'],
    kategori: 'kuruyemis',
    varsayilanDurum: 'raw',
    durumSor: false,
    raw100: { kcal: 654, p: 15.2, k: 13.7, y: 65.2 },
    cooked100: { kcal: 654, p: 15.2, k: 13.7, y: 65.2 },
    servings: [
      { id: 'adet', etiket: 'Tam Ceviz İçi', unit: 'adet', grams: 5, rawGrams: 5, varsayilan: 4 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 20 },
    ],
  },
  {
    id: 'hiq_puding',
    ad: 'HIQ Protein Puding',
    tetikleyiciler: ['hiq', 'hiq puding', 'protein puding'],
    kategori: 'sporcu_takviyesi',
    varsayilanDurum: 'raw',
    durumSor: false,
    karisimSor: true,
    raw100: { kcal: 373, p: 80.0, k: 4.7, y: 3.7 },
    cooked100: { kcal: 373, p: 80.0, k: 4.7, y: 3.7 },
    servings: [
      { id: 'olcek', etiket: '1 Ölçek (30g)', unit: 'ölçek', grams: 30, rawGrams: 30, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 30 },
    ],
  },
  {
    id: 'whey_protein',
    ad: 'Whey Protein Tozu (HIQ / Proteinocean / BigJoy)',
    tetikleyiciler: ['whey', 'protein tozu', 'proteinocean', 'bigjoy', 'hardline', 'hiq whey'],
    kategori: 'sporcu_takviyesi',
    varsayilanDurum: 'raw',
    durumSor: false,
    karisimSor: true,
    raw100: { kcal: 385, p: 76.0, k: 8.5, y: 5.2 },
    cooked100: { kcal: 385, p: 76.0, k: 8.5, y: 5.2 },
    servings: [
      { id: 'olcek', etiket: '1 Ölçek (30g)', unit: 'ölçek', grams: 30, rawGrams: 30, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 30 },
    ],
  },
  {
    id: 'protein_bar',
    ad: 'Protein Bar (50g)',
    tetikleyiciler: ['protein bar', 'fellas', 'zuber'],
    kategori: 'sporcu_takviyesi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 365, p: 32.0, k: 34.0, y: 11.0 },
    cooked100: { kcal: 365, p: 32.0, k: 34.0, y: 11.0 },
    servings: [
      { id: 'adet', etiket: '1 Bar (50g)', unit: 'adet', grams: 50, rawGrams: 50, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 50 },
    ],
  },
  {
    id: 'filtre_kahve',
    ad: 'Filtre / Türk Kahvesi (Şekersiz)',
    tetikleyiciler: ['kahve', 'filtre kahve', 'turk kahvesi', 'americano'],
    kategori: 'icecek_sivi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    kafein100: 45,
    suKatsayi: 1,
    raw100: { kcal: 2, p: 0.1, k: 0.3, y: 0 },
    cooked100: { kcal: 2, p: 0.1, k: 0.3, y: 0 },
    servings: KATEGORI_OLCU_PROFILLERI.icecek_sivi,
  },
  {
    id: 'cay_sekersiz',
    ad: 'Siyah Çay (Şekersiz)',
    tetikleyiciler: ['cay', 'siyah cay'],
    kategori: 'icecek_sivi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    kafein100: 20,
    suKatsayi: 1,
    raw100: { kcal: 1, p: 0, k: 0.2, y: 0 },
    cooked100: { kcal: 1, p: 0, k: 0.2, y: 0 },
    servings: [
      { id: 'fincan', etiket: 'İnce Belli Bardak (100ml)', unit: 'bardak', grams: 100, rawGrams: 100, varsayilan: 1 },
      { id: 'kupa', etiket: 'Kupa (250ml)', unit: 'kupa', grams: 250, rawGrams: 250, varsayilan: 1 },
      { id: 'ml', etiket: 'ml', unit: 'ml', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
  },
  {
    id: 'ayran',
    ad: 'Ayran',
    tetikleyiciler: ['ayran'],
    kategori: 'icecek_sivi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    kafein100: 0,
    suKatsayi: 0.8,
    raw100: { kcal: 37, p: 2.0, k: 2.8, y: 1.9 },
    cooked100: { kcal: 37, p: 2.0, k: 2.8, y: 1.9 },
    servings: [
      { id: 'su_bardagi', etiket: 'Bardak / Kutu (200ml)', unit: 'bardak', grams: 200, rawGrams: 200, varsayilan: 1 },
      { id: 'kupa', etiket: 'Büyük Kutu (300ml)', unit: 'kutu', grams: 300, rawGrams: 300, varsayilan: 1 },
      { id: 'ml', etiket: 'ml', unit: 'ml', grams: 1, rawGrams: 1, varsayilan: 200 },
    ],
  },
  {
    id: 'sut_yarim',
    ad: 'Yarım Yağlı / Laktozsuz Süt',
    tetikleyiciler: ['sut', 'laktozsuz sut', 'yarim yagli sut'],
    kategori: 'icecek_sivi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    kafein100: 0,
    suKatsayi: 0.85,
    raw100: { kcal: 46, p: 3.2, k: 4.7, y: 1.5 },
    cooked100: { kcal: 46, p: 3.2, k: 4.7, y: 1.5 },
    servings: KATEGORI_OLCU_PROFILLERI.icecek_sivi,
  },
];

export const KARISIM_SIVILARI = [
  { id: 'su', ad: 'Su', kcal100: 0, p100: 0, k100: 0, y100: 0, suKatsayi: 1 },
  { id: 'sut_laktozsuz', ad: 'Laktozsuz Süt', kcal100: 45, p100: 3.1, k100: 4.7, y100: 1.5, suKatsayi: 0.85 },
  { id: 'sut_yarim', ad: 'Yarım Yağlı Süt', kcal100: 47, p100: 3.2, k100: 4.8, y100: 1.5, suKatsayi: 0.85 },
  { id: 'sut_tam', ad: 'Tam Yağlı Süt', kcal100: 62, p100: 3.1, k100: 4.7, y100: 3.4, suKatsayi: 0.85 },
  { id: 'sut_yagsiz', ad: 'Yağsız Süt', kcal100: 35, p100: 3.4, k100: 5.0, y100: 0.1, suKatsayi: 0.88 },
];

export const YAG_TURLERI = [
  { id: 'zeytinyagi', ad: 'Zeytinyağı', birim: 'ml', kcal100: 884, y100: 100 },
  { id: 'aycicek', ad: 'Ayçiçek Yağı', birim: 'ml', kcal100: 884, y100: 100 },
  { id: 'tereyagi', ad: 'Tereyağı', birim: 'g', kcal100: 717, y100: 81 },
];

export const YAG_OLCULERI = [
  { etiket: '1 Çay Kaşığı', miktar: 5 },
  { etiket: '1 Tatlı Kaşığı', miktar: 10 },
  { etiket: '1 Yemek Kaşığı', miktar: 12 },
];

export const AKTIVITE_KATSAYILARI = [
  { id: 'bacak', ad: 'Bacak Antrenmanı', met: 6.2 },
  { id: 'sirt_onkol', ad: 'Sırt + Ön Kol', met: 5.3 },
  { id: 'gogus_arkakol', ad: 'Göğüs + Arka Kol', met: 4.9 },
  { id: 'omuz_karin', ad: 'Omuz + Karın', met: 4.6 },
  { id: 'full_body', ad: 'Full Body Ağırlık', met: 5.5 },
  { id: 'voit_kosu', ad: 'Koşu Bandı', met: 6.5 },
  { id: 'dis_yuruyus', ad: 'Tempolu Yürüyüş', met: 4.3 },
  { id: 'bisiklet', ad: 'Bisiklet / Kardiyo', met: 6.0 },
];

export const VARSAYILAN_SABITLER = [
  BESIN_VERITABANI.find((b) => b.id === 'hiq_puding'),
  BESIN_VERITABANI.find((b) => b.id === 'yogurt'),
  BESIN_VERITABANI.find((b) => b.id === 'yumurta'),
].filter(Boolean);

export const kullaniciOlcuDuzeltmeleriniOku = () => {
  try {
    return JSON.parse(localStorage.getItem(KULLANICI_OLCU_KEY) || '{}');
  } catch {
    return {};
  }
};

export const kullaniciOlcuDuzeltmesiKaydet = (besinAdi, servingId, yeniGram) => {
  try {
    const gr = Number(yeniGram);
    if (!besinAdi || !servingId || !Number.isFinite(gr) || gr <= 0) return {};
    const mevcut = kullaniciOlcuDuzeltmeleriniOku();
    const k = trNorm(besinAdi);
    mevcut[k] = { ...(mevcut[k] || {}), [servingId]: gr };
    localStorage.setItem(KULLANICI_OLCU_KEY, JSON.stringify(mevcut));
    return mevcut;
  } catch {
    return {};
  }
};

export const servingsTemizleVeDogrula = (besin = {}) => {
  const n = trNorm(besin.ad || '');
  const hamServings =
    Array.isArray(besin.servings) && besin.servings.length > 0
      ? besin.servings
      : KATEGORI_OLCU_PROFILLERI[besin.kategori] || KATEGORI_OLCU_PROFILLERI.ev_yemegi;

  const parcaUrunMu = /(sarma|dolma|kofte|borek|pogaca|simit|lahmacun|kurabiye|biskuvi|zeytin|badem|ceviz|findik|cilek|kiraz|ekmek)/i.test(n);

  let temiz = hamServings.filter((s) => {
    if (!s || !s.id) return false;
    if (parcaUrunMu && (s.id === 'yemek_kasigi' || s.id === 'tatli_kasigi')) return false;
    return true;
  });

  if (n.includes('sarma')) {
    temiz = temiz.map((s) =>
      s.id === 'adet' && Number(s.grams) > 55
        ? { ...s, grams: 28, rawGrams: 28, varsayilan: 5 }
        : s
    );
  }

  if (!temiz.some((s) => s.id === 'gram')) {
    temiz.push({ id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 });
  }
  return temiz;
};

export const besinServingsGetir = (besin = {}) => servingsTemizleVeDogrula(besin);

export const durum100Getir = (besin, state = 'cooked') => {
  if (state === 'raw' && besin.raw100) return besin.raw100;
  if (state === 'cooked' && besin.cooked100) return besin.cooked100;
  return {
    kcal: Number(besin.kcal100 ?? besin.kcal ?? 0),
    p: Number(besin.p100 ?? besin.p ?? 0),
    k: Number(besin.k100 ?? besin.k ?? 0),
    y: Number(besin.y100 ?? besin.y ?? 0),
  };
};

export const dogrulanmisBesinHesapla = (besin, servingId, miktar, state = 'cooked', ozelBirimGram = null) => {
  const duzeltmeler = kullaniciOlcuDuzeltmeleriniOku();
  const kayitliGr = duzeltmeler[trNorm(besin.ad)]?.[servingId];
  const servings = besinServingsGetir(besin);
  const secili = servings.find((s) => s.id === servingId) || servings[0];

  const varsayilanGr =
    state === 'raw'
      ? Number(secili.rawGrams ?? secili.grams ?? 100)
      : Number(secili.grams ?? 100);

  const birimGram = Number(ozelBirimGram ?? kayitliGr ?? varsayilanGr) || 1;
  const adet = Math.max(0.05, Number(miktar) || 1);
  const toplamGram = birimGram * adet;
  const baz = durum100Getir(besin, state);
  const oran = toplamGram / 100;

  return {
    seciliServing: { ...secili, grams: birimGram },
    birimGram,
    toplamGram: Math.round(toplamGram * 10) / 10,
    baz,
    kcal: Math.round((Number(baz.kcal) || 0) * oran),
    p: Math.round((Number(baz.p) || 0) * oran * 10) / 10,
    k: Math.round((Number(baz.k) || 0) * oran * 10) / 10,
    y: Math.round((Number(baz.y) || 0) * oran * 10) / 10,
  };
};

export const metinAyristir = (ham = '') => {
  const raw = String(ham).trim();
  const stateAcik = /\b(cig|çiğ|ham|kuru|pismemis|pişmemiş)\b/i.test(raw)
    ? 'raw'
    : /\b(pismis|pişmiş|haslanmis|haşlanmış|izgara|kizartma|kızartma)\b/i.test(raw)
      ? 'cooked'
      : null;

  const kurallar = [
    { re: /(\d+(?:[.,]\d+)?)\s*(?:tabak|porsiyon)/i, servingId: 'tabak_kase' },
    { re: /(\d+(?:[.,]\d+)?)\s*kase/i, servingId: 'kase' },
    { re: /(\d+(?:[.,]\d+)?)\s*(?:kepce|kepçe)/i, servingId: 'kepce' },
    { re: /(\d+(?:[.,]\d+)?)\s*(?:yemek\s*kasigi|yemek\s*kaşığı|kasik|kaşık)/i, servingId: 'yemek_kasigi' },
    { re: /(\d+(?:[.,]\d+)?)\s*(?:tatli\s*kasigi|tatlı\s*kaşığı)/i, servingId: 'tatli_kasigi' },
    { re: /(\d+(?:[.,]\d+)?)\s*(?:olcek|ölçek|scoop)/i, servingId: 'olcek' },
    { re: /(\d+(?:[.,]\d+)?)\s*fincan/i, servingId: 'fincan' },
    { re: /(\d+(?:[.,]\d+)?)\s*(?:su\s*bardagi|su\s*bardağı|bardak)/i, servingId: 'su_bardagi' },
    { re: /(\d+(?:[.,]\d+)?)\s*dilim/i, servingId: 'dilim' },
    { re: /(\d+(?:[.,]\d+)?)\s*adet/i, servingId: 'adet' },
    { re: /(\d+(?:[.,]\d+)?)\s*(?:g|gr|gram)\b/i, servingId: 'gram' },
    { re: /(\d+(?:[.,]\d+)?)\s*ml\b/i, servingId: 'ml' },
  ];

  for (const k of kurallar) {
    const m = raw.match(k.re);
    if (m) {
      return {
        temizAd:
          raw
            .replace(m[0], '')
            .replace(/\b(cig|çiğ|ham|kuru|pismemis|pişmemiş|pismis|pişmiş|haslanmis|haşlanmış|izgara|yedim|ictim|içtim)\b/gi, '')
            .trim() || raw,
        miktar: parseFloat(m[1].replace(',', '.')),
        servingId: k.servingId,
        stateAcik,
      };
    }
  }

  const basAdet = raw.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/);
  if (basAdet) {
    return {
      temizAd: basAdet[2].replace(/\b(yedim|ictim|içtim)\b/gi, '').trim(),
      miktar: parseFloat(basAdet[1].replace(',', '.')),
      servingId: 'adet',
      stateAcik,
    };
  }

  return {
    temizAd: raw.replace(/\b(yedim|ictim|içtim)\b/gi, '').trim(),
    miktar: null,
    servingId: null,
    stateAcik,
  };
};

const NITELEYICI_KELIMELER = new Set([
  'sos', 'soslu', 'yogurtlu', 'kremali', 'acili', 'peynirli',
  'mantarli', 'kiymali', 'tavuklu', 'etli', 'firinda', 'kizarmis',
  'baharatli', 'sarimsakli', 'domatesli', 'sebzeli',
]);

export const katalogdaBesinBul = (sorgu = '', ekstra = []) => {
  const n = trNorm(sorgu);
  if (!n) return [];
  const kelimeler = n.split(/\s+/).filter(Boolean);
  const havuz = [...ekstra, ...BESIN_VERITABANI].filter((item) => item?.ad && !item.hazirOgunMu);

  const puanli = havuz
    .map((item) => {
      const adNorm = trNorm(item.ad);
      const tetikler = (item.tetikleyiciler || []).map(trNorm);
      const birlesikMetin = `${adNorm} ${tetikler.join(' ')}`;

      if (adNorm === n || tetikler.includes(n)) {
        return { item, skor: 100 };
      }

      const tumKelimelerVar = kelimeler.every(
        (k) => adNorm.includes(k) || tetikler.some((t) => t.includes(k))
      );
      if (tumKelimelerVar) {
        return { item, skor: 80 - Math.max(0, adNorm.length - n.length) * 0.1 };
      }

      // Kullanıcı özel bir niteleyici yazdıysa (örn. "soslu makarna", "yoğurtlu sos")
      // ve ürün metninde o niteleyici yoksa alakasız sade ürünü döndürme.
      const sorguNiteleyicileri = kelimeler.filter((k) => NITELEYICI_KELIMELER.has(k));
      if (sorguNiteleyicileri.length > 0) {
        const niteleyiciEslesiyor = sorguNiteleyicileri.every((k) => birlesikMetin.includes(k));
        if (!niteleyiciEslesiyor) return null;
      }

      if (kelimeler.length === 1) {
        const tek = kelimeler[0];
        if (adNorm.includes(tek) || tetikler.some((t) => t.includes(tek))) {
          return { item, skor: 50 };
        }
      }

      return null;
    })
    .filter(Boolean)
    .sort((a, b) => b.skor - a.skor);

  return puanli.map((x) => x.item);
};

export const openFoodFactsTurkiyeAra = async (sorgu = '') => {
  try {
    const q = encodeURIComponent(sorgu.trim());
    if (!q) return [];
    const res = await fetch(
      `https://tr.openfoodfacts.org/cgi/search.pl?search_terms=${q}&search_simple=1&action=process&json=1&page_size=8`
    );
    const data = await res.json();
    return (data.products || [])
      .filter((p) => p.product_name && p.nutriments && Number(p.nutriments['energy-kcal_100g']) > 0)
      .map((p, idx) => {
        const adTam = p.brands ? `${p.brands} ${p.product_name}` : p.product_name;
        const baz = {
          kcal: Math.round(Number(p.nutriments['energy-kcal_100g']) || 0),
          p: Math.round((Number(p.nutriments.proteins_100g) || 0) * 10) / 10,
          k: Math.round((Number(p.nutriments.carbohydrates_100g) || 0) * 10) / 10,
          y: Math.round((Number(p.nutriments.fat_100g) || 0) * 10) / 10,
        };
        const porsiyonGr = parseFloat(String(p.serving_quantity || '')) || 100;
        return {
          id: 'off-' + (p.code || idx),
          ad: adTam,
          kaynakEtiket: 'Paketli Ürün DB',
          kategori: 'adet_dilim_urun',
          varsayilanDurum: 'cooked',
          durumSor: false,
          raw100: baz,
          cooked100: baz,
          servings:
            porsiyonGr !== 100
              ? [
                  { id: 'adet', etiket: `1 Porsiyon (${porsiyonGr}g)`, unit: 'porsiyon', grams: porsiyonGr, rawGrams: porsiyonGr, varsayilan: 1 },
                  { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
                ]
              : [{ id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 }],
        };
      });
  } catch {
    return [];
  }
};

export const onbellegeBesinKaydet = (urun = {}) => {
  try {
    const ad = String(urun.ad || '').trim();
    if (!ad) return [];
    const mevcut = JSON.parse(localStorage.getItem(BESIN_ONBELLEK_KEY) || '[]');
    const kayit = {
      id: urun.id || 'cache-' + trNorm(ad),
      ad,
      kategori: urun.kategori || 'ev_yemegi',
      varsayilanDurum: urun.varsayilanDurum || 'cooked',
      durumSor: Boolean(urun.durumSor),
      karisimSor: Boolean(urun.karisimSor),
      pismisEtiket: urun.pismisEtiket || 'Pişmiş',
      cigEtiket: urun.cigEtiket || 'Pişmemiş / Çiğ',
      raw100: urun.raw100 || durum100Getir(urun, 'raw'),
      cooked100: urun.cooked100 || durum100Getir(urun, 'cooked'),
      servings: besinServingsGetir(urun),
    };
    const guncel = [kayit, ...mevcut.filter((x) => trNorm(x.ad) !== trNorm(ad))].slice(0, 500);
    localStorage.setItem(BESIN_ONBELLEK_KEY, JSON.stringify(guncel));
    return guncel;
  } catch {
    return [];
  }
};

export const yemekGorseliGetir = (isim = '') => {
  const s = trNorm(isim);
  if (s.includes('sarma') || s.includes('dolma')) return { emoji: '🫔' };
  if (s.includes('chia')) return { emoji: '🌱' };
  if (s.includes('patates')) return { emoji: '🥔' };
  if (s.includes('yogurt')) return { emoji: '🥣' };
  if (s.includes('puding') || s.includes('whey')) return { emoji: '🍮' };
  if (s.includes('yumurta') || s.includes('menemen')) return { emoji: '🥚' };
  if (s.includes('ekmek') || s.includes('simit') || s.includes('borek') || s.includes('lahmacun')) return { emoji: '🍞' };
  if (s.includes('peynir')) return { emoji: '🧀' };
  if (s.includes('tavuk') || s.includes('et') || s.includes('kiyma') || s.includes('kofte') || s.includes('doner')) return { emoji: '🍗' };
  if (s.includes('makarna') || s.includes('pilav') || s.includes('bulgur') || s.includes('manti')) return { emoji: '🍝' };
  if (s.includes('corba') || s.includes('mercimek') || s.includes('fasulye') || s.includes('nohut')) return { emoji: '🍲' };
  if (s.includes('kahve') || s.includes('cay')) return { emoji: '☕' };
  return { emoji: '🍽️' };
};