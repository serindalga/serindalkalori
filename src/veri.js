export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const BESIN_ONBELLEK_KEY = 'ai_besin_onbellegi_v4';
export const KULLANICI_OLCU_KEY = 'kullanici_olcu_duzeltmeleri_v2';

export const GUN_ISIMLERI = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const AY_ISIMLERI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

const OZEL_GUNLER_MM_DD = {
  '01-01': 'Yılbaşı Tatili',
  '04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '05-01': 'Emek ve Dayanışma Günü',
  '05-19': 'Atatürk’ü Anma, Gençlik ve Spor Bayramı',
  '07-15': 'Demokrasi ve Millî Birlik Günü',
  '08-30': 'Zafer Bayramı',
  '10-29': 'Cumhuriyet Bayramı',
};

export const ozelGunGetir = (iso = '') => OZEL_GUNLER_MM_DD[String(iso).slice(5, 10)] || null;
export const pazarGunuMu = (iso = '') => {
  if (!iso) return false;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getDay() === 0;
};

export const trNorm = (s = '') =>
  String(s)
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();

export const kaliciApiKeyOku = () => {
  try {
    const envKey = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GEMINI_API_KEY : '';
    return (
      localStorage.getItem('gemini_api_key_persistent') ||
      JSON.parse(localStorage.getItem('user_profil_v2') || '{}')?.apiKey ||
      sessionStorage.getItem('gemini_api_key_persistent') ||
      envKey ||
      ''
    );
  } catch {
    return '';
  }
};

export const guvenliJsonCoz = (hamMetin, beklenenTip = 'object') => {
  const temiz = String(hamMetin || '').replace(/```json|```/gi, '').trim();
  try {
    return JSON.parse(temiz);
  } catch {
    const ac = beklenenTip === 'array' ? '[' : '{';
    const ka = beklenenTip === 'array' ? ']' : '}';
    const i = temiz.indexOf(ac);
    const j = temiz.lastIndexOf(ka);
    if (i !== -1 && j !== -1 && j > i) return JSON.parse(temiz.slice(i, j + 1));
    throw new Error('AI yanıtı okunamadı, tekrar dene.');
  }
};

export const geminiMetinSor = async (promptMetni, apiKeyOverride = '') => {
  const key = (apiKeyOverride || kaliciApiKeyOku()).trim();
  if (!key) throw new Error('Önce Profil sekmesinden Gemini API anahtarını gir.');
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: promptMetni }] }] }),
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Gemini API hatası.');
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
};

// Kategori bazlı ölçü profilleri (1 tabak kahve != 1 tabak makarna)
export const KATEGORI_OLCU_PROFILLERI = {
  ev_yemegi: [
    { id: 'tabak_kase', etiket: 'Tabak', unit: 'tabak', grams: 250, rawGrams: 120, varsayilan: 1 },
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 220, rawGrams: 100, varsayilan: 1 },
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 20, rawGrams: 15, varsayilan: 4 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 200 },
  ],
  tahil_bakliyat: [
    { id: 'tabak_kase', etiket: 'Tabak', unit: 'tabak', grams: 220, rawGrams: 85, varsayilan: 1 },
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 16, rawGrams: 12, varsayilan: 4 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
  ],
  tohum_yag: [
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 15, rawGrams: 12, varsayilan: 1 },
    { id: 'tatli_kasigi', etiket: 'Tatlı Kaşığı', unit: 'kaşık', grams: 6, rawGrams: 5, varsayilan: 1 },
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 180, rawGrams: 100, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 12 },
  ],
  et_tavuk_balik: [
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 150 },
    { id: 'adet', etiket: 'Parça / Adet', unit: 'adet', grams: 140, rawGrams: 180, varsayilan: 1 },
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 20, rawGrams: 20, varsayilan: 3 },
  ],
  sut_kahvalti: [
    { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 18, rawGrams: 18, varsayilan: 2 },
    { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 220, rawGrams: 220, varsayilan: 1 },
    { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 60, rawGrams: 60, varsayilan: 2 },
    { id: 'dilim', etiket: 'Dilim', unit: 'dilim', grams: 35, rawGrams: 35, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
  ],
  icecek_sivi: [
    { id: 'fincan', etiket: 'Fincan', unit: 'fincan', grams: 150, rawGrams: 150, varsayilan: 1 },
    { id: 'su_bardagi', etiket: 'Su Bardağı', unit: 'bardak', grams: 200, rawGrams: 200, varsayilan: 1 },
    { id: 'kupa', etiket: 'Kupa', unit: 'kupa', grams: 250, rawGrams: 250, varsayilan: 1 },
    { id: 'ml', etiket: 'ml', unit: 'ml', grams: 1, rawGrams: 1, varsayilan: 200 },
  ],
  sporcu_takviyesi: [
    { id: 'olcek', etiket: 'Ölçek (Toz)', unit: 'ölçek', grams: 30, rawGrams: 30, varsayilan: 1 },
    { id: 'adet', etiket: 'Hazır Kase / Paket', unit: 'adet', grams: 230, rawGrams: 230, varsayilan: 1 },
    { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 30 },
  ],
};

// Türk mutfağı + temel ürünler + çiğ/pişmiş ayrı yoğunluk veritabanı
export const BESIN_VERITABANI = [
  {
    id: 'chia_tohumu',
    ad: 'Chia Tohumu',
    kategori: 'tohum_yag',
    varsayilanDurum: 'raw',
    durumSor: true,
    pismisEtiket: 'Pişmiş / Şişmiş Jel',
    cigEtiket: 'Pişmemiş / Kuru',
    karisimSor: true,
    raw100: { kcal: 486, p: 16.5, k: 42.1, y: 30.7 },
    cooked100: { kcal: 138, p: 4.7, k: 12.0, y: 8.7 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 15, rawGrams: 12, varsayilan: 1 },
      { id: 'tatli_kasigi', etiket: 'Tatlı Kaşığı', unit: 'kaşık', grams: 6, rawGrams: 5, varsayilan: 1 },
      { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 180, rawGrams: 80, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 12 },
    ],
  },
  {
    id: 'patates_yemegi',
    ad: 'Patates Yemeği (Sulu / Salçalı)',
    tetikleyiciler: ['patates', 'patates yemegi', 'sulu patates'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Yemek',
    cigEtiket: 'Çiğ Patates',
    raw100: { kcal: 77, p: 2.0, k: 17.5, y: 0.1 },
    cooked100: { kcal: 86, p: 1.8, k: 11.2, y: 3.6 },
    servings: [
      { id: 'tabak_kase', etiket: 'Tabak', unit: 'tabak', grams: 250, rawGrams: 160, varsayilan: 1 },
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 22, rawGrams: 15, varsayilan: 5 },
      { id: 'adet', etiket: 'Orta Patates', unit: 'adet', grams: 160, rawGrams: 160, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 250 },
    ],
    alternatifler: [
      { id: 'alt-pat-has', ad: 'Haşlanmış Patates', durum: 'cooked', servingId: 'adet', miktar: 1, gram: 160, kcal100: 86, p100: 1.9, k100: 20.1, y100: 0.1 },
      { id: 'alt-pat-kiz', ad: 'Patates Kızartması', durum: 'cooked', servingId: 'tabak_kase', miktar: 1, gram: 150, kcal100: 312, p100: 3.4, k100: 41.0, y100: 15.0 },
      { id: 'alt-pat-cig', ad: 'Çiğ Patates', durum: 'raw', servingId: 'adet', miktar: 1, gram: 160, kcal100: 77, p100: 2.0, k100: 17.5, y100: 0.1 },
    ],
  },
  {
    id: 'makarna',
    ad: 'Makarna',
    tetikleyiciler: ['makarna', 'spagetti', 'eriste'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş (Haşlanmış)',
    cigEtiket: 'Pişmemiş / Kuru',
    raw100: { kcal: 357, p: 13.0, k: 71.0, y: 1.8 },
    cooked100: { kcal: 131, p: 5.0, k: 25.0, y: 1.1 },
    servings: KATEGORI_OLCU_PROFILLERI.tahil_bakliyat,
    alternatifler: [
      { id: 'alt-mak-salca', ad: 'Salçalı Makarna (Pişmiş)', durum: 'cooked', servingId: 'tabak_kase', miktar: 1, gram: 240, kcal100: 152, p100: 5.2, k100: 26.5, y100: 2.8 },
      { id: 'alt-mak-krema', ad: 'Kremalı Makarna (Pişmiş)', durum: 'cooked', servingId: 'tabak_kase', miktar: 1, gram: 250, kcal100: 215, p100: 6.4, k100: 24.0, y100: 10.2 },
    ],
  },
  {
    id: 'pirinc_pilavi',
    ad: 'Pirinç Pilavı',
    tetikleyiciler: ['pirinc', 'pilav', 'pirinc pilavi'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Pilav',
    cigEtiket: 'Pişmemiş / Çiğ Pirinç',
    raw100: { kcal: 360, p: 6.7, k: 79.0, y: 0.6 },
    cooked100: { kcal: 155, p: 2.8, k: 31.0, y: 2.0 },
    servings: KATEGORI_OLCU_PROFILLERI.tahil_bakliyat,
  },
  {
    id: 'bulgur_pilavi',
    ad: 'Bulgur Pilavı',
    tetikleyiciler: ['bulgur', 'bulgur pilavi'],
    kategori: 'tahil_bakliyat',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Bulgur',
    cigEtiket: 'Pişmemiş / Kuru Bulgur',
    raw100: { kcal: 342, p: 12.3, k: 75.9, y: 1.3 },
    cooked100: { kcal: 115, p: 3.5, k: 21.0, y: 1.8 },
    servings: KATEGORI_OLCU_PROFILLERI.tahil_bakliyat,
  },
  {
    id: 'yulaf_ezmesi',
    ad: 'Yulaf Ezmesi',
    tetikleyiciler: ['yulaf', 'yulaf ezmesi'],
    kategori: 'tohum_yag',
    varsayilanDurum: 'raw',
    durumSor: true,
    pismisEtiket: 'Pişmiş (Lapa)',
    cigEtiket: 'Pişmemiş / Kuru',
    karisimSor: true,
    raw100: { kcal: 379, p: 13.5, k: 66.0, y: 7.0 },
    cooked100: { kcal: 85, p: 3.0, k: 14.8, y: 1.6 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 18, rawGrams: 10, varsayilan: 4 },
      { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 220, rawGrams: 50, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 40 },
    ],
  },
  {
    id: 'tavuk_gogsu',
    ad: 'Tavuk Göğsü',
    tetikleyiciler: ['tavuk', 'tavuk gogsu', 'gogus'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş / Izgara',
    cigEtiket: 'Pişmemiş / Çiğ',
    raw100: { kcal: 120, p: 22.5, k: 0, y: 2.6 },
    cooked100: { kcal: 165, p: 31.0, k: 0, y: 3.6 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'dana_kiyma',
    ad: 'Dana Kıyma / Et',
    tetikleyiciler: ['kiyma', 'dana et', 'et'],
    kategori: 'et_tavuk_balik',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş',
    cigEtiket: 'Pişmemiş / Çiğ',
    raw100: { kcal: 195, p: 20.0, k: 0, y: 12.5 },
    cooked100: { kcal: 250, p: 26.0, k: 0, y: 15.5 },
    servings: KATEGORI_OLCU_PROFILLERI.et_tavuk_balik,
  },
  {
    id: 'mercimek_yemegi',
    ad: 'Mercimek Yemeği / Çorbası',
    tetikleyiciler: ['mercimek', 'mercimek corbasi', 'yesil mercimek'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Yemek/Çorba',
    cigEtiket: 'Pişmemiş / Kuru Mercimek',
    raw100: { kcal: 352, p: 24.6, k: 63.4, y: 1.1 },
    cooked100: { kcal: 76, p: 4.5, k: 11.5, y: 1.4 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'kuru_fasulye',
    ad: 'Kuru Fasulye Yemeği',
    tetikleyiciler: ['fasulye', 'kuru fasulye'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Yemek',
    cigEtiket: 'Pişmemiş / Kuru Fasulye',
    raw100: { kcal: 333, p: 21.6, k: 60.0, y: 1.4 },
    cooked100: { kcal: 118, p: 6.8, k: 16.5, y: 2.8 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'nohut_yemegi',
    ad: 'Nohut Yemeği',
    tetikleyiciler: ['nohut', 'nohut yemegi'],
    kategori: 'ev_yemegi',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş Yemek',
    cigEtiket: 'Pişmemiş / Kuru Nohut',
    raw100: { kcal: 364, p: 19.3, k: 60.7, y: 6.0 },
    cooked100: { kcal: 132, p: 6.5, k: 18.0, y: 3.6 },
    servings: KATEGORI_OLCU_PROFILLERI.ev_yemegi,
  },
  {
    id: 'yogurt',
    ad: 'Yoğurt (Tam Yağlı)',
    tetikleyiciler: ['yogurt'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 61, p: 3.5, k: 4.7, y: 3.3 },
    cooked100: { kcal: 61, p: 3.5, k: 4.7, y: 3.3 },
    servings: [
      { id: 'yemek_kasigi', etiket: 'Yemek Kaşığı', unit: 'kaşık', grams: 18, rawGrams: 18, varsayilan: 2 },
      { id: 'tatli_kasigi', etiket: 'Tatlı Kaşığı', unit: 'kaşık', grams: 9, rawGrams: 9, varsayilan: 2 },
      { id: 'kase', etiket: 'Kase', unit: 'kase', grams: 220, rawGrams: 220, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 100 },
    ],
    alternatifler: [
      { id: 'alt-yog-suzme', ad: 'Süzme Yoğurt', durum: 'cooked', servingId: 'yemek_kasigi', miktar: 2, gram: 20, kcal100: 120, p100: 7.5, k100: 4.0, y100: 8.2 },
    ],
  },
  {
    id: 'yumurta',
    ad: 'Yumurta',
    tetikleyiciler: ['yumurta'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: true,
    pismisEtiket: 'Pişmiş (Haşlanmış)',
    cigEtiket: 'Çiğ',
    raw100: { kcal: 143, p: 12.6, k: 0.7, y: 9.5 },
    cooked100: { kcal: 155, p: 13.0, k: 1.1, y: 10.6 },
    servings: [
      { id: 'adet', etiket: 'Adet', unit: 'adet', grams: 60, rawGrams: 60, varsayilan: 2 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 120 },
    ],
  },
  {
    id: 'ekmek',
    ad: 'Ekmek',
    tetikleyiciler: ['ekmek'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 247, p: 13.0, k: 41.3, y: 4.2 },
    cooked100: { kcal: 247, p: 13.0, k: 41.3, y: 4.2 },
    servings: [
      { id: 'dilim', etiket: 'Dilim', unit: 'dilim', grams: 35, rawGrams: 35, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 70 },
    ],
  },
  {
    id: 'beyaz_peynir',
    ad: 'Beyaz Peynir',
    tetikleyiciler: ['peynir', 'beyaz peynir'],
    kategori: 'sut_kahvalti',
    varsayilanDurum: 'cooked',
    durumSor: false,
    raw100: { kcal: 264, p: 14.2, k: 4.1, y: 21.3 },
    cooked100: { kcal: 264, p: 14.2, k: 4.1, y: 21.3 },
    servings: [
      { id: 'dilim', etiket: 'Dilim', unit: 'dilim', grams: 30, rawGrams: 30, varsayilan: 1 },
      { id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: 30 },
    ],
  },
  {
    id: 'hiq_puding',
    ad: 'HIQ Protein Puding',
    tetikleyiciler: ['hiq', 'protein puding', 'hiq puding'],
    kategori: 'sporcu_takviyesi',
    varsayilanDurum: 'raw',
    durumSor: true,
    pismisEtiket: 'Hazır Kıvam (230g)',
    cigEtiket: 'Toz Ölçek (30g)',
    karisimSor: true,
    raw100: { kcal: 373, p: 80.0, k: 4.7, y: 3.7 },
    cooked100: { kcal: 82, p: 13.3, k: 5.2, y: 1.0 },
    servings: KATEGORI_OLCU_PROFILLERI.sporcu_takviyesi,
  },
  {
    id: 'filtre_kahve',
    ad: 'Filtre / Türk Kahvesi',
    tetikleyiciler: ['kahve', 'filtre kahve', 'turk kahvesi'],
    kategori: 'icecek_sivi',
    varsayilanDurum: 'cooked',
    durumSor: false,
    kafein100: 45,
    raw100: { kcal: 2, p: 0.1, k: 0.3, y: 0 },
    cooked100: { kcal: 2, p: 0.1, k: 0.3, y: 0 },
    servings: KATEGORI_OLCU_PROFILLERI.icecek_sivi,
  },
];

export const KARISIM_SIVILARI = [
  { id: 'su', ad: 'Su', kcal100: 0, p100: 0, k100: 0, y100: 0, suKatsayi: 1 },
  { id: 'sut_laktozsuz', ad: 'Laktozsuz Süt', kcal100: 45, p100: 3.1, k100: 4.7, y100: 1.5, suKatsayi: 0.85 },
  { id: 'sut_yarim', ad: 'Yarım Yağlı Süt', kcal100: 47, p100: 3.2, k100: 4.8, y100: 1.5, suKatsayi: 0.85 },
  { id: 'sut_tam', ad: 'Tam Yağlı Süt', kcal100: 62, p100: 3.1, k100: 4.7, y100: 3.4, suKatsayi: 0.85 },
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
  { id: 'voit_kosu', ad: 'Koşu Bandı', met: 4.5 },
  { id: 'dis_yuruyus', ad: 'Tempolu Yürüyüş', met: 4.3 },
];

export const VARSAYILAN_SABITLER = [
  BESIN_VERITABANI.find((b) => b.id === 'hiq_puding'),
  BESIN_VERITABANI.find((b) => b.id === 'yogurt'),
  BESIN_VERITABANI.find((b) => b.id === 'yumurta'),
].filter(Boolean);

export const kullaniciOlcuDuzeltmeleriniOku = () => {
  try { return JSON.parse(localStorage.getItem(KULLANICI_OLCU_KEY) || '{}'); } catch { return {}; }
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
  } catch { return {}; }
};

export const besinServingsGetir = (besin = {}) => {
  if (Array.isArray(besin.servings) && besin.servings.length > 0) return besin.servings;
  return KATEGORI_OLCU_PROFILLERI[besin.kategori] || KATEGORI_OLCU_PROFILLERI.ev_yemegi;
};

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

// Hem Pişmiş hem Pişmemiş değerlerini ayrı yoğunluk gramajlarıyla hesaplar
export const dogrulanmisBesinHesapla = (besin, servingId, miktar, state = 'cooked', ozelBirimGram = null) => {
  const duzeltmeler = kullaniciOlcuDuzeltmeleriniOku();
  const kayitliGr = duzeltmeler[trNorm(besin.ad)]?.[servingId];
  const servings = besinServingsGetir(besin);
  const secili = servings.find((s) => s.id === servingId) || servings[0];

  const varsayilanGr = state === 'raw'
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
        temizAd: raw.replace(m[0], '').replace(/\b(cig|çiğ|ham|kuru|pismemis|pişmemiş|pismis|pişmiş|haslanmis|haşlanmış|izgara|yedim|ictim|içtim)\b/gi, '').trim() || raw,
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

export const katalogdaBesinBul = (sorgu = '', ekstra = []) => {
  const n = trNorm(sorgu);
  if (!n) return [];
  const havuz = [...ekstra, ...BESIN_VERITABANI];
  return havuz.filter((item) => {
    if (!item?.ad || item.hazirOgunMu) return false;
    const tetikler = (item.tetikleyiciler || []).map(trNorm);
    if (tetikler.some((t) => t === n || n.includes(t))) return true;
    const adNorm = trNorm(item.ad);
    return adNorm.includes(n) || n.split(/\s+/).every((k) => k && adNorm.includes(k));
  });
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
      durumSor: urun.durumSor !== false,
      pismisEtiket: urun.pismisEtiket || 'Pişmiş',
      cigEtiket: urun.cigEtiket || 'Pişmemiş / Çiğ',
      raw100: urun.raw100 || durum100Getir(urun, 'raw'),
      cooked100: urun.cooked100 || durum100Getir(urun, 'cooked'),
      servings: besinServingsGetir(urun),
    };
    const guncel = [kayit, ...mevcut.filter((x) => trNorm(x.ad) !== trNorm(ad))].slice(0, 200);
    localStorage.setItem(BESIN_ONBELLEK_KEY, JSON.stringify(guncel));
    return guncel;
  } catch {
    return [];
  }
};

export const yemekGorseliGetir = (isim = '') => {
  const s = trNorm(isim);
  if (s.includes('chia')) return { emoji: '🌱' };
  if (s.includes('patates')) return { emoji: '🥔' };
  if (s.includes('yogurt')) return { emoji: '🥣' };
  if (s.includes('puding')) return { emoji: '🍮' };
  if (s.includes('yumurta')) return { emoji: '🥚' };
  if (s.includes('ekmek')) return { emoji: '🍞' };
  if (s.includes('peynir')) return { emoji: '🧀' };
  if (s.includes('tavuk') || s.includes('et') || s.includes('kiyma')) return { emoji: '🍗' };
  if (s.includes('makarna') || s.includes('pilav') || s.includes('bulgur')) return { emoji: '🍝' };
  if (s.includes('mercimek') || s.includes('fasulye') || s.includes('nohut')) return { emoji: '🍲' };
  if (s.includes('kahve') || s.includes('cay')) return { emoji: '☕' };
  return { emoji: '🍽️' };
};