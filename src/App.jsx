import React, { useState, useEffect, useRef } from 'react';
import {
  Home, BarChart3, User, Utensils, Flame, Trash2, Calendar as CalendarIcon,
  Mic, MicOff, ImagePlus, Star, PlusCircle, Droplets, Cookie, Footprints,
  Sparkle, Sparkles, Pencil, BookmarkCheck, Check, ChevronLeft, ChevronRight, Coffee,
} from 'lucide-react';
import AnalizSekmesi from './AnalizSekmesi';
import {
  GEMINI_MODEL, BESIN_ONBELLEK_KEY, kaliciApiKeyOku, guvenliJsonCoz, geminiMetinSor,
  GUN_ISIMLERI, AY_ISIMLERI, ozelGunGetir, pazarGunuMu, KARISIM_SIVILARI,
  AKTIVITE_KATSAYILARI, YAG_TURLERI, YAG_OLCULERI, VARSAYILAN_SABITLER,
  BESIN_VERITABANI, besinServingsGetir, durum100Getir, dogrulanmisBesinHesapla,
  kullaniciOlcuDuzeltmesiKaydet, metinAyristir, katalogdaBesinBul,
  openFoodFactsTurkiyeAra, onbellegeBesinKaydet, yemekGorseliGetir,
} from './veri';

const oku = (k, y) => {
  try { const r = localStorage.getItem(k); return r ? (JSON.parse(r) ?? y) : y; } catch { return y; }
};

function ProfilSekmesi({ bugunStr, profil, setProfil, guncelHedefler, hesaplaBmr, olcuKayitlari, setOlcuKayitlari, formatTarih }) {
  const [olcuTarihi, setOlcuTarihi] = useState(bugunStr);
  const [olcuForm, setOlcuForm] = useState({ bel: '', kalca: '', gogus: '', kol: '', bacak: '', boyun: '' });
  const [aiHedefYukleniyor, setAiHedefYukleniyor] = useState(false);
  const [aiHedefNotu, setAiHedefNotu] = useState('');
  const bmr = hesaplaBmr(profil);

  const makroGuncelle = (alan, hamDeger) => {
    const val = Math.max(0, Number(hamDeger) || 0);
    setProfil((p) => {
      const mevcutP = p.manuelHedefAktif && p.hedefP !== '' ? Number(p.hedefP) : guncelHedefler.hedefP;
      const mevcutK = p.manuelHedefAktif && p.hedefK !== '' ? Number(p.hedefK) : guncelHedefler.hedefK;
      const mevcutY = p.manuelHedefAktif && p.hedefY !== '' ? Number(p.hedefY) : guncelHedefler.hedefY;
      const mevcutKcal = p.manuelHedefAktif && p.hedefKcal !== '' ? Number(p.hedefKcal) : guncelHedefler.hedefKcal;

      if (alan === 'hedefKcal') {
        const kalanKcal = Math.max(0, val - (mevcutP * 4 + mevcutY * 9));
        return {
          ...p,
          manuelHedefAktif: true,
          hedefKcal: val,
          hedefP: mevcutP,
          hedefY: mevcutY,
          hedefK: Math.round(kalanKcal / 4),
        };
      }

      const yeniP = alan === 'hedefP' ? val : mevcutP;
      const yeniK = alan === 'hedefK' ? val : mevcutK;
      const yeniY = alan === 'hedefY' ? val : mevcutY;
      const hesaplananKcal = Math.round(yeniP * 4 + yeniK * 4 + yeniY * 9);

      return {
        ...p,
        manuelHedefAktif: true,
        hedefP: yeniP,
        hedefK: yeniK,
        hedefY: yeniY,
        hedefKcal: hesaplananKcal > 0 ? hesaplananKcal : mevcutKcal,
      };
    });
  };

  const aiIleHedefHesapla = async () => {
    setAiHedefYukleniyor(true); setAiHedefNotu('');
    try {
      const prompt = `Sen uzman bir spor diyetisyenisin. Kullanıcı bilgileri:
Cinsiyet: ${profil.cinsiyet === 'kadin' ? 'Kadın' : 'Erkek'}, Yaş: ${profil.yas || 26}, Boy: ${profil.boy || 175} cm, Mevcut Kilo: ${profil.kilo || 75} kg, Hedef Kilo: ${profil.hedefKilo || profil.kilo || 75} kg, Aktivite: ${profil.aktiviteSeviyesi}, Hedef: ${profil.kiloHedefTipi}, Diyet Tipi: ${profil.diyetTipi}.
Bu kişi için günlük ideal kalori, protein, karbonhidrat, yağ ve su hedefini hesapla. Sadece JSON döndür:
{"hedefKcal":2200,"hedefP":150,"hedefK":210,"hedefY":65,"suHedefMl":2800,"aciklama":"Kısa 2 cümlelik gerekçe"}`;
      const yanit = await geminiMetinSor(prompt, profil.apiKey || kaliciApiKeyOku());
      const o = guvenliJsonCoz(yanit, 'object');
      const yeniP = Number(o.hedefP) || guncelHedefler.hedefP;
      const yeniK = Number(o.hedefK) || guncelHedefler.hedefK;
      const yeniY = Number(o.hedefY) || guncelHedefler.hedefY;
      const yeniKcal = Number(o.hedefKcal) || Math.round(yeniP * 4 + yeniK * 4 + yeniY * 9);
      setProfil((p) => ({
        ...p,
        manuelHedefAktif: true,
        hedefKcal: yeniKcal,
        hedefP: yeniP,
        hedefK: yeniK,
        hedefY: yeniY,
        suHedefMl: Number(o.suHedefMl) || p.suHedefMl || 2500,
      }));
      setAiHedefNotu(o.aciklama || 'AI hedeflerin güncellendi.');
    } catch (e) {
      setAiHedefNotu(e.message);
    } finally {
      setAiHedefYukleniyor(false);
    }
  };

  const olcuGecmisi = Object.entries(olcuKayitlari || {}).sort((a, b) => b[0].localeCompare(a[0]));

  return (
    <div className="px-4 pt-3 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2"><User className="text-emerald-400" /> Profil & Hedefler</h1>
        {bmr > 0 && <span className="text-[11px] font-bold bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full text-orange-300">BMR: {bmr}</span>}
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3">
        <div>
          <label className="text-xs font-bold text-zinc-400 block mb-1">Gemini API Anahtarı</label>
          <input type="password" value={profil.apiKey || ''} onChange={(e) => { const v = e.target.value; setProfil((p) => ({ ...p, apiKey: v })); try { localStorage.setItem('gemini_api_key_persistent', v); } catch {} }} placeholder="AIza..." className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-zinc-500 block">Cinsiyet</span>
            <select value={profil.cinsiyet} onChange={(e) => setProfil((p) => ({ ...p, cinsiyet: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white">
              <option value="erkek">Erkek</option>
              <option value="kadin">Kadın</option>
            </select>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block">Aktivite Seviyesi</span>
            <select value={profil.aktiviteSeviyesi} onChange={(e) => setProfil((p) => ({ ...p, aktiviteSeviyesi: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white">
              <option value="dusuk">Düşük (Masa Başı)</option>
              <option value="orta">Orta (Haftada 3-4 Spor)</option>
              <option value="yuksek">Yüksek (Haftada 5-6 Spor)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div><span className="text-[10px] text-zinc-500 block">Kilo (kg)</span><input type="number" step="any" placeholder="75" value={profil.kilo} onChange={(e) => setProfil((p) => ({ ...p, kilo: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white" /></div>
          <div><span className="text-[10px] text-zinc-500 block">Hedef kg</span><input type="number" step="any" placeholder="72" value={profil.hedefKilo} onChange={(e) => setProfil((p) => ({ ...p, hedefKilo: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white" /></div>
          <div><span className="text-[10px] text-zinc-500 block">Boy (cm)</span><input type="number" placeholder="178" value={profil.boy} onChange={(e) => setProfil((p) => ({ ...p, boy: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white" /></div>
          <div><span className="text-[10px] text-zinc-500 block">Yaş</span><input type="number" placeholder="25" value={profil.yas} onChange={(e) => setProfil((p) => ({ ...p, yas: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white" /></div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-zinc-500 block">Hedef Tipi</span>
            <select value={profil.kiloHedefTipi} onChange={(e) => setProfil((p) => ({ ...p, kiloHedefTipi: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white">
              <option value="verme">Kilo Verme</option>
              <option value="koruma">Kilo Koruma</option>
              <option value="alma">Kilo Alma (Bulk)</option>
            </select>
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 block">Diyet Tipi</span>
            <select value={profil.diyetTipi} onChange={(e) => setProfil((p) => ({ ...p, diyetTipi: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white">
              <option value="dengeli">Dengeli</option>
              <option value="yuksek_protein">Yüksek Protein</option>
              <option value="low_carb">Düşük Karb</option>
              <option value="keto">Keto</option>
            </select>
          </div>
        </div>

        <button type="button" disabled={aiHedefYukleniyor} onClick={aiIleHedefHesapla} className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 text-zinc-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/15">
          <Sparkles size={15} /> {aiHedefYukleniyor ? 'AI Hedeflerini Hesaplıyor...' : 'AI ile Günlük Kcal & Makro Hedefimi Hesapla'}
        </button>
        {aiHedefNotu && <p className="text-[11px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl p-2.5">{aiHedefNotu}</p>}

        <div className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2">
          <span className="text-xs text-zinc-300">BMR Yakıma Dahil Olsun</span>
          <input type="checkbox" checked={Boolean(profil.bmrDahilEt)} onChange={(e) => setProfil((p) => ({ ...p, bmrDahilEt: e.target.checked }))} />
        </div>

        <div className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-2xl px-3 py-2">
          <span className="text-xs text-zinc-300">Manuel Hedef Kullan</span>
          <input type="checkbox" checked={Boolean(profil.manuelHedefAktif)} onChange={(e) => setProfil((p) => ({ ...p, manuelHedefAktif: e.target.checked }))} />
        </div>

        <div className="space-y-1">
          <div className="grid grid-cols-4 gap-1.5">
            <div><span className="text-[10px] text-zinc-500 block">Kcal</span><input type="number" value={profil.manuelHedefAktif ? profil.hedefKcal : guncelHedefler.hedefKcal} onChange={(e) => makroGuncelle('hedefKcal', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-emerald-400 font-bold" /></div>
            <div><span className="text-[10px] text-zinc-500 block">P (g)</span><input type="number" value={profil.manuelHedefAktif ? profil.hedefP : guncelHedefler.hedefP} onChange={(e) => makroGuncelle('hedefP', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-sky-400 font-bold" /></div>
            <div><span className="text-[10px] text-zinc-500 block">K (g)</span><input type="number" value={profil.manuelHedefAktif ? profil.hedefK : guncelHedefler.hedefK} onChange={(e) => makroGuncelle('hedefK', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-amber-400 font-bold" /></div>
            <div><span className="text-[10px] text-zinc-500 block">Y (g)</span><input type="number" value={profil.manuelHedefAktif ? profil.hedefY : guncelHedefler.hedefY} onChange={(e) => makroGuncelle('hedefY', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-purple-400 font-bold" /></div>
          </div>
          <p className="text-[10px] text-zinc-500">Makrolar (P×4 + K×4 + Y×9) değiştikçe günlük Kcal otomatik senkronlanır.</p>
        </div>

        <div><span className="text-[10px] text-zinc-500 block">Günlük Sıvı / Su Hedefi (ml)</span><input type="number" value={profil.suHedefMl} onChange={(e) => setProfil((p) => ({ ...p, suHedefMl: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-sky-400 font-bold" /></div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setOlcuKayitlari((p) => ({ ...(p || {}), [olcuTarihi || bugunStr]: { ...olcuForm } })); setOlcuForm({ bel: '', kalca: '', gogus: '', kol: '', bacak: '', boyun: '' }); }} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
        <span className="text-xs font-extrabold text-purple-300 block">Vücut Ölçüleri ({formatTarih(olcuTarihi)})</span>
        <input type="date" value={olcuTarihi} onChange={(e) => setOlcuTarihi(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white [color-scheme:dark]" />
        <div className="grid grid-cols-3 gap-2">
          {['bel', 'kalca', 'gogus', 'kol', 'bacak', 'boyun'].map((alan) => (
            <input key={alan} type="number" step="any" placeholder={`${alan} cm`} value={olcuForm[alan]} onChange={(e) => setOlcuForm((f) => ({ ...f, [alan]: e.target.value }))} className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white" />
          ))}
        </div>
        <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold">Ölçüyü Kaydet</button>
      </form>

      {olcuGecmisi.length > 0 && (
        <div className="space-y-1.5">
          {olcuGecmisi.map(([t, v]) => (
            <div key={t} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 flex items-center justify-between text-xs">
              <div><p className="font-bold text-white">{t}</p><p className="text-[10px] text-zinc-400">Bel:{v.bel || '-'} • Kalça:{v.kalca || '-'} • Göğüs:{v.gogus || '-'} • Kol:{v.kol || '-'}</p></div>
              <button type="button" onClick={() => setOlcuKayitlari((p) => { const c = { ...p }; delete c[t]; return c; })} className="text-zinc-600"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const bugunStr = new Date().toISOString().split('T')[0];
  const [aktifSekme, setAktifSekme] = useState('ozet');
  const [seciliTarih, setSeciliTarih] = useState(bugunStr);
  const [takvimAcik, setTakvimAcik] = useState(false);

  const [tumKayitlar, setTumKayitlar] = useState(() => oku('tum_kayitlar_v2', {}));
  const [suKayitlari, setSuKayitlari] = useState(() => oku('su_kayitlari_v2', {}));
  const [adimKayitlari, setAdimKayitlari] = useState(() => oku('adim_kayitlari_v2', {}));
  const [kiloKayitlari, setKiloKayitlari] = useState(() => oku('kilo_kayitlari_v2', {}));
  const [olcuKayitlari, setOlcuKayitlari] = useState(() => oku('olcu_kayitlari_v1', {}));
  const [sabitUrunler, setSabitUrunler] = useState(() => oku('sabit_urunler_v2', VARSAYILAN_SABITLER));
  const [aiOnbellek, setAiOnbellek] = useState(() => oku(BESIN_ONBELLEK_KEY, []));

  const [profil, setProfil] = useState(() => ({
    apiKey: kaliciApiKeyOku(), cinsiyet: 'erkek', yas: '', boy: '', kilo: '', hedefKilo: '',
    aktiviteSeviyesi: 'orta', kiloHedefTipi: 'koruma', diyetTipi: 'dengeli',
    bmrDahilEt: true, manuelHedefAktif: false, hedefKcal: '', hedefP: '', hedefK: '', hedefY: '',
    suHedefMl: 2500, ...oku('user_profil_v2', {}),
  }));

  // Öğün Ekle & Akıllı Onay State'leri
  const [modalTur, setModalTur] = useState(null);
  const [duzenlenenId, setDuzenlenenId] = useState(null);
  const [ogunBaslik, setOgunBaslik] = useState('');
  const [ogunKalemleri, setOgunKalemleri] = useState([]);
  const [aiNotu, setAiNotu] = useState('');
  const [aiYukleniyor, setAiYukleniyor] = useState(false);
  const [aiHata, setAiHata] = useState('');
  const [dinliyorMu, setDinliyorMu] = useState(false);
  const recRef = useRef(null);
  const dinlemeAktifRef = useRef(false);

  const [onayAdaylari, setOnayAdaylari] = useState([]);
  const [markaSonuclari, setMarkaSonuclari] = useState([]);

  // Porsiyon Düzenleme Modalı
  const [porsiyonModal, setPorsiyonModal] = useState(null);
  const [seciliServingId, setSeciliServingId] = useState('gram');
  const [miktarInput, setMiktarInput] = useState('1');
  const [birimGramInput, setBirimGramInput] = useState('100');
  const [adInput, setAdInput] = useState('');
  const [stateInput, setStateInput] = useState('cooked');
  const [karisimId, setKarisimId] = useState('none');
  const [karisimMl, setKarisimMl] = useState('200');
  const [aktif100Form, setAktif100Form] = useState({ kcal: '0', p: '0', k: '0', y: '0' });

  // Kompakt Pişirme Yağı (İsteğe bağlı açılır)
  const [yagPanelAcik, setYagPanelAcik] = useState(false);
  const [seciliYagId, setSeciliYagId] = useState('zeytinyagi');
  const [hedefKalemId, setHedefKalemId] = useState(null);

  // Antrenman Bölümü State'leri
  const [seciliSpor, setSeciliSpor] = useState(AKTIVITE_KATSAYILARI[0]);
  const [sureDk, setSureDk] = useState('45');
  const [sporYogunluk, setSporYogunluk] = useState('orta');
  const [manuelSporKcal, setManuelSporKcal] = useState('');
  const [sporAiNotu, setSporAiNotu] = useState('');
  const [sporAiYukleniyor, setSporAiYukleniyor] = useState(false);

  // Sıvı & Sabitler State'leri
  const [sabitArama, setSabitArama] = useState('');
  const [sabitAiYukleniyor, setSabitAiYukleniyor] = useState(false);
  const [suInput, setSuInput] = useState('');
  const [suBirim, setSuBirim] = useState('ml');
  const [icecekNotu, setIcecekNotu] = useState('');
  const [icecekYukleniyor, setIcecekYukleniyor] = useState(false);
  const [manuelIcecekAcik, setManuelIcecekAcik] = useState(false);
  const [manuelIcecek, setManuelIcecek] = useState({ ad: '', ml: '200', kcal: '0', kafeinMg: '0' });

  // Tüm sıvı listesi (veri.js içinde laktozsuz yoksa bile burada garanti olsun)
  const tumKarisimSivilari = React.useMemo(() => {
    const baz = Array.isArray(KARISIM_SIVILARI) ? [...KARISIM_SIVILARI] : [];
    const ekstra = [
      { id: 'su', ad: 'Su', kcal100: 0, p100: 0, k100: 0, y100: 0, suKatsayi: 1 },
      { id: 'sut_yarim', ad: 'Yarım Yağlı Süt', kcal100: 47, p100: 3.3, k100: 4.8, y100: 1.5, suKatsayi: 0.87 },
      { id: 'sut_laktozsuz', ad: 'Laktozsuz Süt', kcal100: 48, p100: 3.3, k100: 4.8, y100: 1.5, suKatsayi: 0.87 },
      { id: 'sut_tam', ad: 'Tam Yağlı Süt', kcal100: 62, p100: 3.2, k100: 4.7, y100: 3.3, suKatsayi: 0.87 },
      { id: 'sut_yagsiz', ad: 'Yağsız Süt', kcal100: 35, p100: 3.4, k100: 5.0, y100: 0.1, suKatsayi: 0.88 },
    ];
    ekstra.forEach((e) => {
      if (!baz.some((b) => b.id === e.id || b.ad?.toLowerCase() === e.ad.toLowerCase())) baz.push(e);
    });
    return baz;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('tum_kayitlar_v2', JSON.stringify(tumKayitlar));
      localStorage.setItem('su_kayitlari_v2', JSON.stringify(suKayitlari));
      localStorage.setItem('adim_kayitlari_v2', JSON.stringify(adimKayitlari));
      localStorage.setItem('kilo_kayitlari_v2', JSON.stringify(kiloKayitlari));
      localStorage.setItem('olcu_kayitlari_v1', JSON.stringify(olcuKayitlari));
      localStorage.setItem('sabit_urunler_v2', JSON.stringify(sabitUrunler));
      localStorage.setItem('user_profil_v2', JSON.stringify(profil));
      if (profil.apiKey) localStorage.setItem('gemini_api_key_persistent', profil.apiKey);
    } catch {}
  }, [tumKayitlar, suKayitlari, adimKayitlari, kiloKayitlari, olcuKayitlari, sabitUrunler, profil]);

  const hesaplaBmr = (p) => {
    const k = Number(p.kilo) || 0; const b = Number(p.boy) || 0; const y = Number(p.yas) || 0;
    if (!k || !b || !y) return 0;
    return Math.round(10 * k + 6.25 * b - 5 * y + (p.cinsiyet === 'erkek' ? 5 : -161));
  };
  const aktifBmr = profil.bmrDahilEt ? hesaplaBmr(profil) : 0;

  const otomatikHedef = (p) => {
    const bmr = hesaplaBmr(p) || 1700;
    const tdee = Math.round(bmr * (p.aktiviteSeviyesi === 'dusuk' ? 1.25 : p.aktiviteSeviyesi === 'yuksek' ? 1.55 : 1.4));
    const kilo = Number(p.kilo) || 75;
    const hedefKcal = p.kiloHedefTipi === 'verme' ? Math.max(1200, tdee - 450) : p.kiloHedefTipi === 'alma' ? tdee + 350 : tdee;
    const hedefP = Math.round(kilo * 1.8);
    const hedefY = Math.round(kilo * 0.85);
    const hedefK = Math.max(40, Math.round((hedefKcal - (hedefP * 4 + hedefY * 9)) / 4));
    return { hedefKcal, hedefP, hedefK, hedefY };
  };
  const guncelHedefler = profil.manuelHedefAktif && Number(profil.hedefKcal) > 0
    ? { hedefKcal: Number(profil.hedefKcal), hedefP: Number(profil.hedefP) || 140, hedefK: Number(profil.hedefK) || 160, hedefY: Number(profil.hedefY) || 60 }
    : otomatikHedef(profil);

  const sesliToggle = (hedefSetter) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Tarayıcında sesli tanıma desteklenmiyor.'); return; }
    if (dinlemeAktifRef.current) {
      dinlemeAktifRef.current = false; setDinliyorMu(false);
      try { recRef.current?.stop(); } catch {}
      return;
    }
    dinlemeAktifRef.current = true; setDinliyorMu(true);
    let kesin = '';
    const baslat = () => {
      if (!dinlemeAktifRef.current) return;
      const rec = new SR();
      rec.lang = 'tr-TR'; rec.continuous = true; rec.interimResults = true;
      rec.onresult = (e) => {
        let ara = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) kesin += (kesin ? ' ' : '') + t.trim();
          else ara += t;
        }
        hedefSetter((kesin + (ara ? ' ' + ara : '')).trim());
      };
      rec.onend = () => { if (dinlemeAktifRef.current) setTimeout(baslat, 180); else setDinliyorMu(false); };
      rec.onerror = () => { if (!dinlemeAktifRef.current) setDinliyorMu(false); };
      recRef.current = rec;
      try { rec.start(); } catch { dinlemeAktifRef.current = false; setDinliyorMu(false); }
    };
    baslat();
  };

  // Günlük Hesaplar & Sıvı Ayrımı
  const gunlukListe = tumKayitlar[seciliTarih] || [];
  const ogunIciSivilar = gunlukListe
    .filter((i) => i.tur !== 'icecek' && i.tur !== 'aktivite')
    .flatMap((i) => (i.kalemListesi || []).filter((k) => k.ekSivi?.ml > 0).map((k) => ({
      id: 'sync-' + k.id,
      baslik: `${k.ekSivi.ad} (${k.ekSivi.ml}ml)`,
      ml: k.ekSivi.ml,
      efektifSuMl: Math.round(k.ekSivi.ml * (k.ekSivi.suKatsayi ?? 0.85)),
      kcal: k.ekSivi.kcal || 0,
      kafeinMg: 0,
      kaynakOgun: true,
    })));
  const gunlukIcecekler = [
    ...gunlukListe.filter((i) => i.tur === 'icecek').map((i) => ({ ...i, efektifSuMl: Math.round((Number(i.ml) || 0) * (i.suKatsayi ?? 0.9)) })),
    ...ogunIciSivilar,
  ];
  const safSu = suKayitlari[seciliTarih] || 0;
  const iceceklerdenGelenSivi = gunlukIcecekler.reduce((a, b) => a + (b.efektifSuMl || b.ml || 0), 0);
  const toplamSivi = safSu + iceceklerdenGelenSivi;
  const kafeinToplam = Math.round(gunlukIcecekler.reduce((a, b) => a + (b.kafeinMg || 0), 0));
  const suHedef = Number(profil.suHedefMl) || 2500;

  const alinanKcal = gunlukListe.filter((i) => ['yemek', 'aperatif', 'icecek'].includes(i.tur)).reduce((a, b) => a + b.kcal, 0);
  const sporKcal = gunlukListe.filter((i) => i.tur === 'aktivite').reduce((a, b) => a + b.kcal, 0);
  const adim = Number(adimKayitlari[seciliTarih] || 0);
  const adimKcal = Math.round(adim * 0.032 * ((Number(profil.kilo) || 75) / 75));
  const toplamYakilan = aktifBmr + sporKcal + adimKcal;
  const toplamP = Math.round(gunlukListe.reduce((a, b) => a + (b.p || 0), 0));
  const toplamK = Math.round(gunlukListe.reduce((a, b) => a + (b.k || 0), 0));
  const toplamY = Math.round(gunlukListe.reduce((a, b) => a + (b.y || 0), 0));

  const tarihKaydir = (gunFarki) => {
    const [y, m, g] = seciliTarih.split('-').map(Number);
    const d = new Date(y, (m || 1) - 1, (g || 1) + gunFarki);
    setSeciliTarih(d.toISOString().split('T')[0]);
  };

  const formatTarih = (iso) => {
    const [y, m, g] = String(iso || bugunStr).split('-').map(Number);
    const fark = Math.round((new Date(y, (m || 1) - 1, g || 1) - new Date(bugunStr)) / 86400000);
    if (fark === 0) return 'Bugün';
    if (fark === -1) return 'Dün';
    if (fark === 1) return 'Yarın';
    return `${g} ${AY_ISIMLERI[(m || 1) - 1]}`;
  };

  // Ortak AI Besin Çözümleyici (Öğün Ekle + Sabitler Sekmesi Ortak Kullanır)
  const aiBesinBilgisiGetir = async (soruMetni) => {
    const prompt = `Sen Türk mutfağına ve Türkiye paketli ürünlerine hakim uzman bir diyetisyensin.
Kullanıcı girdisi: "${soruMetni}"
ÇOK ÖNEMLİ KURALLAR:
1) Her besinin "servings" dizisine SADECE o besine gerçek hayatta yakışan ölçüleri koy!
- Sarma, dolma, köfte, börek, simit, ekmek, kuruyemiş, meyve gibi parça/adet ürünlerine ASLA "yemek_kasigi" koyma!
- Tek bir adedin gerçek gramajını yaz (örn: 1 adet yaprak sarma = 28g, 1 adet ızgara köfte = 30g, 1 adet sigara böreği = 25g, 1 adet badem = 1.2g, 1 adet ceviz = 5g, 1 dilim ekmek = 35g).
- Hazır kase puding / yoğurt paketleri 100g-150g civarıdır; asla gereksiz yere 230g koyma!
2) "durumSor": Yoğurt, peynir, ekmek, zeytinyağlı sarma, hazır yemek, çorba, meyve, kuruyemiş, puding gibi ürünlerde KESİNLİKLE false yap. Sadece çiğ ve pişmiş ağırlığı/kalorisi değişen ham malzemelerde (makarna, pirinç, bulgur, yulaf, chia, çiğ/pişmiş et-tavuk, bakliyat) true yap.
3) Sadece JSON dizi döndür:
[{"ad":"Ürün Adı","kategori":"sarma_dolma_borek|ev_yemegi|corba|tahil_bakliyat|tohum_yag|et_tavuk_balik|kofte_parca_et|sut_kahvalti|adet_dilim_urun|meyve_sebze|kuruyemis|icecek_sivi|sporcu_takviyesi","varsayilanDurum":"cooked","durumSor":false,"karisimSor":false,"pismisEtiket":"Pişmiş","cigEtiket":"Pişmemiş / Çiğ","miktar":1,"raw100":{"kcal":145,"p":2.4,"k":21.5,"y":5.4},"cooked100":{"kcal":145,"p":2.4,"k":21.5,"y":5.4},"servings":[{"id":"adet","etiket":"Adet","unit":"adet","grams":28,"rawGrams":28,"varsayilan":5},{"id":"tabak_kase","etiket":"Tabak","unit":"tabak","grams":200,"rawGrams":200,"varsayilan":1},{"id":"gram","etiket":"Gram","unit":"g","grams":1,"rawGrams":1,"varsayilan":100}]}]`;

    const yanit = await geminiMetinSor(prompt, profil.apiKey || kaliciApiKeyOku());
    const dizi = guvenliJsonCoz(yanit, 'array');
    return dizi.map((o, idx) => {
      const besinObj = {
        id: 'ai-smart-' + Date.now() + '-' + idx,
        ad: o.ad || soruMetni || 'Besin',
        kategori: o.kategori || 'ev_yemegi',
        varsayilanDurum: o.varsayilanDurum === 'raw' ? 'raw' : 'cooked',
        durumSor: Boolean(o.durumSor),
        karisimSor: Boolean(o.karisimSor),
        pismisEtiket: o.pismisEtiket || 'Pişmiş',
        cigEtiket: o.cigEtiket || 'Pişmemiş / Çiğ',
        raw100: o.raw100 || o.cooked100 || { kcal: 100, p: 5, k: 15, y: 2 },
        cooked100: o.cooked100 || o.raw100 || { kcal: 100, p: 5, k: 15, y: 2 },
        servings: besinServingsGetir(o),
      };
      setAiOnbellek(onbellegeBesinKaydet(besinObj));
      return { besin: besinObj, miktar: Number(o.miktar) || besinObj.servings[0]?.varsayilan || 1 };
    });
  };

  // 1. Önce Yerel Veritabanı, 2. Yoksa AI Akıllı Ayrıştırma
  const akilliYemekAnalizEt = async (metin) => {
    const temiz = String(metin || '').trim();
    if (!temiz) return;
    const parcalar = temiz.split(/,|(?:\s+ve\s+)/i).map((s) => s.trim()).filter(Boolean);
    const hazirAdaylar = [];
    const aiSorulacaklar = [];

    for (const parca of parcalar) {
      const ayr = metinAyristir(parca);
      const esles = katalogdaBesinBul(ayr.temizAd, [...BESIN_VERITABANI, ...sabitUrunler, ...aiOnbellek])[0];
      if (esles) {
        const srv = besinServingsGetir(esles);
        const secSrvId = ayr.servingId && srv.some((s) => s.id === ayr.servingId) ? ayr.servingId : srv[0].id;
        const secSrv = srv.find((s) => s.id === secSrvId) || srv[0];
        const mkt = ayr.miktar ?? secSrv.varsayilan ?? 1;
        const seciliDurum = ayr.stateAcik || esles.varsayilanDurum || 'cooked';
        hazirAdaylar.push({
          uid: 'aday-' + Date.now() + Math.random(),
          besin: esles,
          servingId: secSrv.id,
          miktar: mkt,
          durum: seciliDurum,
          karisimId: 'none',
          karisimMl: 200,
        });
      } else {
        aiSorulacaklar.push(parca);
      }
    }

    if (aiSorulacaklar.length > 0) {
      setAiYukleniyor(true); setAiHata('');
      try {
        const aiSonuclar = await aiBesinBilgisiGetir(aiSorulacaklar.join(' | '));
        aiSonuclar.forEach(({ besin, miktar }, idx) => {
          const ilkSrv = besin.servings[0];
          hazirAdaylar.push({
            uid: 'ai-aday-' + Date.now() + '-' + idx,
            besin,
            servingId: ilkSrv.id,
            miktar: miktar || ilkSrv.varsayilan || 1,
            durum: besin.varsayilanDurum,
            karisimId: 'none',
            karisimMl: 200,
          });
        });
      } catch (e) {
        setAiHata(e.message);
      } finally {
        setAiYukleniyor(false);
      }
    }

    if (hazirAdaylar.length > 0) {
      setOnayAdaylari((prev) => [...prev, ...hazirAdaylar]);
      setAiNotu('');
      setMarkaSonuclari([]);
    }
  };

  const adaySepeteEkle = (aday) => {
    const h = dogrulanmisBesinHesapla(aday.besin, aday.servingId, aday.miktar, aday.durum);
    const sivi = tumKarisimSivilari.find((s) => s.id === aday.karisimId && s.id !== 'none');
    const siviMl = sivi ? Math.max(0, Number(aday.karisimMl) || 0) : 0;
    const ekSivi = sivi && siviMl > 0
      ? { id: sivi.id, ad: sivi.ad, ml: siviMl, kcal: Math.round((sivi.kcal100 * siviMl) / 100), suKatsayi: sivi.suKatsayi }
      : null;

    if (ekSivi?.suKatsayi > 0) {
      setSuKayitlari((p) => ({ ...p, [seciliTarih]: (p[seciliTarih] || 0) + Math.round(ekSivi.ml * ekSivi.suKatsayi) }));
    }

    const durumEtiket = aday.besin.durumSor
      ? (aday.durum === 'raw' ? (aday.besin.cigEtiket || 'Pişmemiş') : (aday.besin.pismisEtiket || 'Pişmiş'))
      : '';

    const yeniId = 'k-' + Date.now() + Math.random();
    const kalem = {
      id: yeniId,
      temelAd: aday.besin.ad,
      ad: `${aday.besin.ad} (${aday.miktar} ${h.seciliServing.etiket}, ${h.toplamGram}g${durumEtiket ? ` • ${durumEtiket}` : ''}${ekSivi ? ` + ${ekSivi.ml}ml ${ekSivi.ad}` : ''})`,
      ekSivi,
      pisirmeYaglari: [],
      kcal: h.kcal + (ekSivi?.kcal || 0),
      p: Math.round((h.p + (sivi ? (sivi.p100 * siviMl) / 100 : 0)) * 10) / 10,
      k: Math.round((h.k + (sivi ? (sivi.k100 * siviMl) / 100 : 0)) * 10) / 10,
      y: Math.round((h.y + (sivi ? (sivi.y100 * siviMl) / 100 : 0)) * 10) / 10,
      kaynakUrun: aday.besin,
      seciliServingId: aday.servingId,
      seciliMiktar: aday.miktar,
      seciliDurum: aday.durum,
    };

    setOgunKalemleri((p) => [...p, kalem]);
    setHedefKalemId(yeniId);
    setOnayAdaylari((p) => p.filter((x) => x.uid !== aday.uid));
  };

  // Pişirme yağı seçilen yemeğin İÇİNE otomatik eklenir
  const yemeginIcineYagEkle = (olcu) => {
    if (!ogunKalemleri.length) {
      alert('Önce yukarıdan yemeği ekle, seçtiğin pişirme yağı otomatik o yemeğin içine eklenecek.');
      return;
    }
    const yag = YAG_TURLERI.find((x) => x.id === seciliYagId) || YAG_TURLERI[0];
    const ekKcal = Math.round((yag.kcal100 * olcu.miktar) / 100);
    const ekY = Math.round(((yag.y100 * olcu.miktar) / 100) * 10) / 10;
    const aktifId = ogunKalemleri.some((k) => k.id === hedefKalemId) ? hedefKalemId : ogunKalemleri[ogunKalemleri.length - 1].id;

    setOgunKalemleri((prev) =>
      prev.map((k) => {
        if (k.id !== aktifId) return k;
        const yagKaydi = { id: 'oil-' + Date.now() + Math.random(), ad: `${olcu.etiket} ${yag.ad} (${olcu.miktar}${yag.birim})`, kcal: ekKcal, y: ekY };
        return {
          ...k,
          kcal: k.kcal + ekKcal,
          y: Math.round((k.y + ekY) * 10) / 10,
          pisirmeYaglari: [...(k.pisirmeYaglari || []), yagKaydi],
        };
      })
    );
  };

  const yemeginIcindenYagSil = (kalemId, yagId) => {
    setOgunKalemleri((prev) =>
      prev.map((k) => {
        if (k.id !== kalemId) return k;
        const silinen = (k.pisirmeYaglari || []).find((y) => y.id === yagId);
        if (!silinen) return k;
        return {
          ...k,
          kcal: Math.max(0, k.kcal - silinen.kcal),
          y: Math.max(0, Math.round((k.y - silinen.y) * 10) / 10),
          pisirmeYaglari: (k.pisirmeYaglari || []).filter((y) => y.id !== yagId),
        };
      })
    );
  };

  const fotoAnaliz = async (dataUrl) => {
    setAiYukleniyor(true); setAiHata('');
    try {
      const [meta, base64] = dataUrl.split(',');
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${profil.apiKey || kaliciApiKeyOku()}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [
          { text: 'Fotoğraftaki besinleri JSON dizi döndür: [{"ad":"Ürün","tahminiGram":150,"kcal100":120,"p100":10,"k100":15,"y100":4}]' },
          { inlineData: { mimeType: meta.match(/:(.*?);/)?.[1] || 'image/jpeg', data: base64 } },
        ] }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Foto analiz hatası');
      const dizi = guvenliJsonCoz(data.candidates?.[0]?.content?.parts?.[0]?.text || '[]', 'array');
      const yeni = dizi.map((o, i) => {
        const gr = Math.max(10, Number(o.tahminiGram) || 100);
        const baz = { kcal: Number(o.kcal100) || 0, p: Number(o.p100) || 0, k: Number(o.k100) || 0, y: Number(o.y100) || 0 };
        const besin = { id: 'f-' + Date.now() + i, ad: o.ad, kategori: 'ev_yemegi', varsayilanDurum: 'cooked', durumSor: false, raw100: baz, cooked100: baz, servings: [{ id: 'gram', etiket: 'Gram', unit: 'g', grams: 1, rawGrams: 1, varsayilan: gr }] };
        const h = dogrulanmisBesinHesapla(besin, 'gram', gr, 'cooked');
        return { id: 'fk-' + Date.now() + i, temelAd: besin.ad, ad: `${besin.ad} (${gr}g)`, pisirmeYaglari: [], kcal: h.kcal, p: h.p, k: h.k, y: h.y, kaynakUrun: besin, seciliServingId: 'gram', seciliMiktar: gr, seciliDurum: 'cooked' };
      });
      setOgunKalemleri((p) => [...p, ...yeni]);
      if (yeni.length) setHedefKalemId(yeni[yeni.length - 1].id);
    } catch (e) { setAiHata(e.message); } finally { setAiYukleniyor(false); }
  };

  const modalAc = (besin, hedefMod = 'modal', duzenleId = null, override = {}) => {
    const servings = besinServingsGetir(besin);
    const secId = override.servingId && servings.some((s) => s.id === override.servingId) ? override.servingId : servings[0].id;
    const secObj = servings.find((s) => s.id === secId) || servings[0];
    const st = override.state || besin.varsayilanDurum || 'cooked';
    const baz = durum100Getir(besin, st);
    setPorsiyonModal({ ...besin, hedefMod, duzenleId, kaynakAdayUid: override.kaynakAdayUid || null });
    setAdInput(besin.ad || '');
    setStateInput(st);
    setSeciliServingId(secId);
    setMiktarInput(String(override.miktar ?? secObj.varsayilan ?? 1));
    setBirimGramInput(String(st === 'raw' ? (secObj.rawGrams ?? secObj.grams) : secObj.grams));
    setKarisimId(override.karisimId || 'none');
    setKarisimMl(String(override.karisimMl || 200));
    setAktif100Form({ kcal: String(baz.kcal || 0), p: String(baz.p || 0), k: String(baz.k || 0), y: String(baz.y || 0) });
  };

  const sepetKcal = Math.round(ogunKalemleri.reduce((a, b) => a + b.kcal, 0));
  const sepetP = Math.round(ogunKalemleri.reduce((a, b) => a + b.p, 0) * 10) / 10;
  const sepetK = Math.round(ogunKalemleri.reduce((a, b) => a + b.k, 0) * 10) / 10;
  const sepetY = Math.round(ogunKalemleri.reduce((a, b) => a + b.y, 0) * 10) / 10;

  const yogunlukCarpan = sporYogunluk === 'dusuk' ? 0.85 : sporYogunluk === 'yuksek' ? 1.2 : 1;
  const dkNum = Math.max(1, Number(sureDk) || 45);
  const hesaplananSporKcal = manuelSporKcal !== '' && Number(manuelSporKcal) > 0
    ? Math.round(Number(manuelSporKcal))
    : Math.round((seciliSpor.met * yogunlukCarpan * 3.5 * (Number(profil.kilo) || 75) / 200) * dkNum);

  const kayitKaydet = (e) => {
    e.preventDefault();
    if (modalTur === 'aktivite') {
      const baslik = sporAiNotu.trim() ? `${sporAiNotu.trim()} (${dkNum} dk)` : `${seciliSpor.ad} (${dkNum} dk)`;
      setTumKayitlar((p) => ({ ...p, [seciliTarih]: [{ id: Date.now(), tur: 'aktivite', baslik, kcal: hesaplananSporKcal }, ...(p[seciliTarih] || [])] }));
      setManuelSporKcal(''); setSporAiNotu('');
    } else {
      if (!ogunKalemleri.length) return;
      const item = { id: duzenlenenId || Date.now(), tur: modalTur === 'aperatif' ? 'aperatif' : 'yemek', baslik: ogunBaslik.trim() || ogunKalemleri.map((k) => k.temelAd).join(', '), kalemListesi: ogunKalemleri, kcal: sepetKcal, p: sepetP, k: sepetK, y: sepetY };
      setTumKayitlar((p) => ({ ...p, [seciliTarih]: duzenlenenId ? (p[seciliTarih] || []).map((x) => (x.id === duzenlenenId ? item : x)) : [item, ...(p[seciliTarih] || [])] }));
    }
    setDuzenlenenId(null); setModalTur(null); setOgunKalemleri([]); setOnayAdaylari([]); setYagPanelAcik(false);
  };

  const sabitUrunlerListe = sabitUrunler.filter((s) => !s.hazirOgunMu);
  const hazirOgunlerListe = sabitUrunler.filter((s) => s.hazirOgunMu);
  const oneriler = aiNotu.trim().length >= 2 ? katalogdaBesinBul(metinAyristir(aiNotu).temizAd, [...BESIN_VERITABANI, ...sabitUrunler, ...aiOnbellek]).slice(0, 6) : [];

  const kcalYuzde = guncelHedefler.hedefKcal > 0 ? Math.min(100, Math.round((alinanKcal / guncelHedefler.hedefKcal) * 100)) : 0;
  const kalanKcal = guncelHedefler.hedefKcal - alinanKcal;

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 max-w-md mx-auto font-sans" style={{ paddingTop: 'max(14px, env(safe-area-inset-top))', paddingBottom: 'calc(84px + env(safe-area-inset-bottom))' }}>
      {/* ==================== BUGÜN MENÜSÜ ==================== */}
      {aktifSekme === 'ozet' && (
        <div className="px-4 space-y-4">
          <div className="flex items-center justify-between bg-zinc-900/90 border border-zinc-800 rounded-2xl px-2.5 py-2">
            <button type="button" onClick={() => tarihKaydir(-1)} className="p-1.5 rounded-xl bg-zinc-950 text-zinc-400 hover:text-white"><ChevronLeft size={16} /></button>
            <button type="button" onClick={() => setTakvimAcik((v) => !v)} className="flex items-center gap-2 text-center">
              <CalendarIcon size={15} className="text-emerald-400" />
              <div>
                <span className="text-sm font-extrabold text-white block leading-tight">{formatTarih(seciliTarih)}</span>
                <span className="text-[10px] text-zinc-500">{seciliTarih}{ozelGunGetir(seciliTarih) ? ` • ${ozelGunGetir(seciliTarih)}` : ''}</span>
              </div>
            </button>
            <button type="button" onClick={() => tarihKaydir(1)} className="p-1.5 rounded-xl bg-zinc-950 text-zinc-400 hover:text-white"><ChevronRight size={16} /></button>
          </div>
          {takvimAcik && <input type="date" value={seciliTarih} onChange={(e) => { setSeciliTarih(e.target.value); setTakvimAcik(false); }} className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-3 py-2 text-xs text-white [color-scheme:dark]" />}

          <div className="grid grid-cols-7 gap-1 bg-zinc-900/60 p-1.5 rounded-2xl border border-zinc-800/80">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(seciliTarih); d.setDate(d.getDate() + i - 3);
              const iso = d.toISOString().split('T')[0];
              const secili = iso === seciliTarih;
              return (
                <button key={iso} onClick={() => setSeciliTarih(iso)} className={`flex flex-col items-center py-1.5 rounded-xl transition ${secili ? 'bg-emerald-500 text-zinc-950 font-black shadow-lg shadow-emerald-500/20' : pazarGunuMu(iso) ? 'text-rose-300' : 'text-zinc-400'}`}>
                  <span className="text-[9px] uppercase">{GUN_ISIMLERI[d.getDay()]}</span>
                  <span className="text-xs font-extrabold">{d.getDate()}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 rounded-3xl p-4 space-y-3.5 shadow-xl">
            <div className="flex items-end justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider font-bold text-zinc-500 flex items-center gap-1"><Sparkle size={12} className="text-emerald-400" /> Günlük Kalori</span>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-2xl font-black text-white">{alinanKcal}</span>
                  <span className="text-xs font-semibold text-zinc-500">/ {guncelHedefler.hedefKcal} kcal</span>
                </div>
              </div>
              <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${kalanKcal >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                {kalanKcal >= 0 ? `${kalanKcal} kcal kaldı` : `${Math.abs(kalanKcal)} kcal aşıldı`}
              </span>
            </div>

            <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800/80">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all" style={{ width: `${kcalYuzde}%` }} />
            </div>

            <div className="grid grid-cols-3 gap-2 bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-2 text-center">
              <div><span className="text-[9px] text-zinc-500 block">Alınan</span><span className="text-xs font-black text-white">+{alinanKcal}</span></div>
              <div className="border-x border-zinc-800"><span className="text-[9px] text-zinc-500 block">Yakılan</span><span className="text-xs font-black text-orange-400">-{toplamYakilan}</span></div>
              <div><span className="text-[9px] text-zinc-500 block">Net Denge</span><span className="text-xs font-black text-emerald-400">{alinanKcal - toplamYakilan}</span></div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { ad: 'Protein', val: toplamP, hedef: guncelHedefler.hedefP, renk: 'text-sky-400', bar: 'bg-sky-400' },
                { ad: 'Karb', val: toplamK, hedef: guncelHedefler.hedefK, renk: 'text-amber-400', bar: 'bg-amber-400' },
                { ad: 'Yağ', val: toplamY, hedef: guncelHedefler.hedefY, renk: 'text-purple-400', bar: 'bg-purple-400' },
              ].map((m) => (
                <div key={m.ad} className="bg-zinc-950/80 border border-zinc-800/70 rounded-2xl p-2 space-y-1">
                  <div className="flex justify-between text-[10px]"><span className="text-zinc-400">{m.ad}</span><span className={`font-extrabold ${m.renk}`}>{m.val}/{m.hedef}g</span></div>
                  <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden"><div className={`h-full ${m.bar} rounded-full`} style={{ width: `${Math.min(100, Math.round((m.val / Math.max(1, m.hedef)) * 100))}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button onClick={() => { setDuzenlenenId(null); setModalTur('ogun'); setOgunBaslik(''); setOgunKalemleri([]); setOnayAdaylari([]); setAiHata(''); setYagPanelAcik(false); }} className="flex flex-col items-center justify-center gap-1 bg-emerald-500 text-zinc-950 font-black py-3 rounded-2xl shadow-lg shadow-emerald-500/15">
              <Utensils size={18} /><span className="text-xs">Öğün Ekle</span>
            </button>
            <button onClick={() => { setDuzenlenenId(null); setModalTur('aperatif'); setOgunBaslik('Aperatif'); setOgunKalemleri([]); setOnayAdaylari([]); setAiHata(''); setYagPanelAcik(false); }} className="flex flex-col items-center justify-center gap-1 bg-purple-500/15 border border-purple-500/40 text-purple-300 font-bold py-3 rounded-2xl">
              <Cookie size={18} /><span className="text-xs">Aperatif</span>
            </button>
            <button onClick={() => { setDuzenlenenId(null); setModalTur('aktivite'); setManuelSporKcal(''); setSporAiNotu(''); }} className="flex flex-col items-center justify-center gap-1 bg-zinc-900 border border-orange-500/40 text-orange-400 font-bold py-3 rounded-2xl">
              <Flame size={18} /><span className="text-xs">Antrenman</span>
            </button>
          </div>

          <div className="bg-zinc-900/90 border border-amber-500/20 rounded-2xl p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1"><Star size={12} className="fill-amber-400" /> Sabit Ürünler</span>
              <button onClick={() => setAktifSekme('sabitler')} className="text-[10px] text-zinc-400">Tümünü Yönet →</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {sabitUrunlerListe.slice(0, 6).map((sab) => (
                <button key={sab.id} onClick={() => modalAc(sab, 'direkt_gun')} className="bg-zinc-950 border border-zinc-800 hover:border-amber-500/40 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                  <span className="text-sm">{yemekGorseliGetir(sab.ad).emoji}</span>
                  <span className="text-[11px] font-bold text-zinc-200">{sab.ad}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-zinc-900/90 border border-orange-500/20 rounded-2xl p-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5"><Footprints size={16} className="text-orange-400 shrink-0" /><div><p className="text-[11px] font-bold">Adım</p><p className="text-[9px] text-orange-400">+{adimKcal} kcal</p></div></div>
              <input type="number" placeholder="8500" value={adimKayitlari[seciliTarih] || ''} onChange={(e) => setAdimKayitlari((p) => ({ ...p, [seciliTarih]: e.target.value }))} className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs font-extrabold text-orange-300 text-right" />
            </div>
            <button type="button" onClick={() => setSuKayitlari((p) => ({ ...p, [seciliTarih]: (p[seciliTarih] || 0) + 200 }))} className="bg-zinc-900/90 border border-sky-500/25 rounded-2xl p-2.5 flex items-center justify-between text-left">
              <div className="flex items-center gap-1.5"><Droplets size={16} className="text-sky-400 shrink-0" /><div><p className="text-[11px] font-bold">Sıvı ({toplamSivi}ml)</p><p className="text-[9px] text-sky-400">Su:{safSu} • İçecek:{iceceklerdenGelenSivi}</p></div></div>
              <span className="text-[10px] font-black bg-sky-500/20 text-sky-300 px-2 py-1 rounded-lg">+200</span>
            </button>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs uppercase font-bold text-zinc-500">Günün Kayıtları ({gunlukListe.length})</h2>
            {gunlukListe.length === 0 && (
              <div className="bg-zinc-900/50 border border-dashed border-zinc-800 rounded-2xl p-6 text-center text-xs text-zinc-500">
                Bugün henüz kayıt yok. Yukarıdan <span className="text-emerald-400 font-bold">Öğün Ekle</span> ile başla.
              </div>
            )}
            {gunlukListe.map((item) => (
              <div key={item.id} className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl">{item.tur === 'aktivite' ? '🔥' : yemekGorseliGetir(item.baslik).emoji}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-white truncate">{item.baslik}</p>
                      {item.tur !== 'aktivite' && <p className="text-[11px] text-zinc-400">P: {item.p}g • K: {item.k}g • Y: {item.y}g</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className={`font-black text-sm ${item.tur === 'aktivite' ? 'text-orange-400' : 'text-emerald-400'}`}>{item.tur === 'aktivite' ? `-${item.kcal}` : `+${item.kcal}`} kcal</span>
                    {item.kalemListesi && (
                      <button onClick={() => { setDuzenlenenId(item.id); setModalTur(item.tur === 'aperatif' ? 'aperatif' : 'ogun'); setOgunBaslik(item.baslik); setOgunKalemleri(item.kalemListesi); setOnayAdaylari([]); setYagPanelAcik(false); }} className="p-1.5 rounded-lg bg-zinc-950 text-zinc-400 hover:text-white"><Pencil size={13} /></button>
                    )}
                    <button onClick={() => setTumKayitlar((p) => ({ ...p, [seciliTarih]: p[seciliTarih].filter((x) => x.id !== item.id) }))} className="p-1.5 text-zinc-600 hover:text-rose-400"><Trash2 size={14} /></button>
                  </div>
                </div>
                {Array.isArray(item.kalemListesi) && item.kalemListesi.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1 border-t border-zinc-800/70">
                    {item.kalemListesi.map((k) => (
                      <span key={k.id} className="text-[10px] bg-zinc-950 border border-zinc-800 text-zinc-300 px-2 py-0.5 rounded-full">
                        {k.ad}
                        {Array.isArray(k.pisirmeYaglari) && k.pisirmeYaglari.length > 0 && (
                          <span className="text-lime-300"> + 🍳 {k.pisirmeYaglari.map((y) => y.ad).join(', ')}</span>
                        )}
                        {' • '}<strong className="text-emerald-400">{k.kcal} kcal</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== SIVI SEKMESİ ==================== */}
      {aktifSekme === 'sivi' && (
        <div className="px-4 pt-3 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-extrabold text-white flex items-center gap-2"><Droplets className="text-sky-400" /> Sıvı & Kafein</h1>
            <span className="text-xs font-extrabold bg-amber-500/15 border border-amber-500/30 text-amber-300 px-3 py-1 rounded-full">☕ {kafeinToplam} mg Kafein</span>
          </div>

          <div className="bg-zinc-900 border border-sky-500/30 rounded-3xl p-4 space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-extrabold text-sky-400">Toplam Sıvı Alımı</span>
              <span className="text-sm font-black text-white">{toplamSivi} <span className="text-xs text-zinc-400">/ {suHedef} ml</span></span>
            </div>

            <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden flex border border-zinc-800">
              <div className="h-full bg-sky-400" style={{ width: `${Math.min(100, Math.round((safSu / Math.max(1, suHedef)) * 100))}%` }} />
              <div className="h-full bg-teal-400" style={{ width: `${Math.min(100, Math.round((iceceklerdenGelenSivi / Math.max(1, suHedef)) * 100))}%` }} />
            </div>

            <div className="grid grid-cols-2 gap-2 bg-zinc-950 border border-zinc-800 rounded-2xl p-2.5 text-center">
              <div><span className="text-[10px] text-sky-400 block font-bold">💧 Saf Su</span><span className="text-sm font-black text-white">{safSu} ml</span></div>
              <div className="border-l border-zinc-800"><span className="text-[10px] text-teal-400 block font-bold">🥤 İçeceklerden Gelen</span><span className="text-sm font-black text-white">{iceceklerdenGelenSivi} ml</span></div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">{[150, 200, 250, 500].map((m) => <button key={m} onClick={() => setSuKayitlari((p) => ({ ...p, [seciliTarih]: (p[seciliTarih] || 0) + m }))} className="py-2 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-extrabold">+{m}ml</button>)}</div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="flex bg-zinc-950 rounded-xl p-0.5 border border-zinc-800">
                <button type="button" onClick={() => setSuBirim('ml')} className={`px-2 py-1 rounded-lg text-[11px] font-bold ${suBirim === 'ml' ? 'bg-sky-500 text-zinc-950' : 'text-zinc-400'}`}>ml</button>
                <button type="button" onClick={() => setSuBirim('lt')} className={`px-2 py-1 rounded-lg text-[11px] font-bold ${suBirim === 'lt' ? 'bg-sky-500 text-zinc-950' : 'text-zinc-400'}`}>lt</button>
              </div>
              <input type="number" placeholder="330" value={suInput} onChange={(e) => setSuInput(e.target.value)} className="flex-1 min-w-[70px] bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white" />
              <button onClick={() => { const ml = (parseFloat(suInput) || 0) * (suBirim === 'lt' ? 1000 : 1); if (ml > 0) { setSuKayitlari((p) => ({ ...p, [seciliTarih]: (p[seciliTarih] || 0) + ml })); setSuInput(''); } }} className="px-2.5 py-1.5 rounded-xl bg-sky-500 text-zinc-950 text-xs font-extrabold">+Su Ekle</button>
              <button onClick={() => { const ml = (parseFloat(suInput) || 0) * (suBirim === 'lt' ? 1000 : 1); if (ml > 0) { setSuKayitlari((p) => ({ ...p, [seciliTarih]: Math.max(0, (p[seciliTarih] || 0) - ml) })); setSuInput(''); } }} className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-bold">-Çıkar</button>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-3.5 space-y-2">
            <span className="text-xs font-extrabold text-zinc-300 flex items-center gap-1.5"><Coffee size={14} className="text-amber-400" /> Hızlı İçecek Ekle</span>
            <div className="flex flex-wrap gap-1.5">
              {BESIN_VERITABANI.filter((b) => b.kategori === 'icecek_sivi').map((ic) => (
                <button key={ic.id} type="button" onClick={() => modalAc(ic, 'icecek_gun')} className="bg-zinc-950 border border-zinc-800 hover:border-sky-400 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-200">
                  {yemekGorseliGetir(ic.ad).emoji} {ic.ad}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900 border border-emerald-500/30 rounded-3xl p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-extrabold text-emerald-400 flex items-center gap-1"><Sparkles size={14} /> AI ile İçecek Bul</span>
              <button type="button" onClick={() => setManuelIcecekAcik((v) => !v)} className="text-[11px] font-bold text-amber-300">+ Manuel İçecek</button>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => sesliToggle(setIcecekNotu)} className={`p-2 rounded-xl border ${dinliyorMu ? 'bg-rose-500 text-white' : 'bg-zinc-950 border-zinc-800 text-emerald-400'}`}>{dinliyorMu ? <MicOff size={15} /> : <Mic size={15} />}</button>
              <input type="text" placeholder="Örn: 1 orta boy şekersiz iced latte, 1 kutu ayran..." value={icecekNotu} onChange={(e) => setIcecekNotu(e.target.value)} className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
              <button type="button" disabled={icecekYukleniyor} onClick={async () => {
                if (!icecekNotu.trim()) return;
                setIcecekYukleniyor(true);
                try {
                  const y = await geminiMetinSor(`"${icecekNotu}" içeceğinin değerlerini JSON döndür: {"ad":"İçecek","ml":250,"kcal":60,"p":3,"k":5,"y":2,"kafeinMg":75,"suKatsayi":0.9}`, profil.apiKey || kaliciApiKeyOku());
                  const o = guvenliJsonCoz(y, 'object');
                  const ml = Number(o.ml) || 200;
                  setTumKayitlar((p) => ({ ...p, [seciliTarih]: [{ id: Date.now(), tur: 'icecek', ml, suKatsayi: Number(o.suKatsayi) || 0.9, baslik: `${o.ad || icecekNotu} (${ml}ml)`, kcal: Number(o.kcal) || 0, kafeinMg: Number(o.kafeinMg) || 0, p: Number(o.p) || 0, k: Number(o.k) || 0, y: Number(o.y) || 0 }, ...(p[seciliTarih] || [])] }));
                  setIcecekNotu('');
                } catch (e) { alert(e.message); } finally { setIcecekYukleniyor(false); }
              }} className="px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold">{icecekYukleniyor ? '...' : 'AI Bul'}</button>
            </div>
            {manuelIcecekAcik && (
              <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl p-2.5 space-y-2">
                <div className="grid grid-cols-2 gap-1.5">
                  <input type="text" placeholder="İçecek adı" value={manuelIcecek.ad} onChange={(e) => setManuelIcecek((f) => ({ ...f, ad: e.target.value }))} className="bg-zinc-900 rounded-lg px-2 py-1.5 text-xs text-white" />
                  <input type="number" placeholder="ml" value={manuelIcecek.ml} onChange={(e) => setManuelIcecek((f) => ({ ...f, ml: e.target.value }))} className="bg-zinc-900 rounded-lg px-2 py-1.5 text-xs text-white" />
                  <input type="number" placeholder="kcal" value={manuelIcecek.kcal} onChange={(e) => setManuelIcecek((f) => ({ ...f, kcal: e.target.value }))} className="bg-zinc-900 rounded-lg px-2 py-1.5 text-xs text-emerald-400" />
                  <input type="number" placeholder="Kafein mg" value={manuelIcecek.kafeinMg} onChange={(e) => setManuelIcecek((f) => ({ ...f, kafeinMg: e.target.value }))} className="bg-zinc-900 rounded-lg px-2 py-1.5 text-xs text-amber-300" />
                </div>
                <button type="button" onClick={() => {
                  if (!manuelIcecek.ad.trim()) return;
                  const ml = Number(manuelIcecek.ml) || 200;
                  setTumKayitlar((p) => ({ ...p, [seciliTarih]: [{ id: Date.now(), tur: 'icecek', ml, suKatsayi: 0.9, baslik: `${manuelIcecek.ad.trim()} (${ml}ml)`, kcal: Number(manuelIcecek.kcal) || 0, kafeinMg: Number(manuelIcecek.kafeinMg) || 0, p: 0, k: 0, y: 0 }, ...(p[seciliTarih] || [])] }));
                  setManuelIcecek({ ad: '', ml: '200', kcal: '0', kafeinMg: '0' }); setManuelIcecekAcik(false);
                }} className="w-full py-1.5 rounded-lg bg-amber-400 text-zinc-950 text-xs font-extrabold">İçeceği Ekle</button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <h2 className="text-xs uppercase font-bold text-zinc-500">Bugünkü İçecekler ({gunlukIcecekler.length})</h2>
            {gunlukIcecekler.map((ic) => (
              <div key={ic.id} className="flex justify-between items-center bg-zinc-900 border border-zinc-800 p-3 rounded-2xl text-xs">
                <div><p className="font-bold text-white">{ic.baslik}</p><p className="text-[10px] text-teal-400">+{ic.efektifSuMl || ic.ml} ml sıvı katkısı{ic.kafeinMg > 0 ? ` • ☕ ${ic.kafeinMg} mg` : ''}</p></div>
                <div className="flex items-center gap-2">
                  <span className="text-sky-400 font-extrabold">{ic.kcal} kcal</span>
                  {!ic.kaynakOgun && <button type="button" onClick={() => setTumKayitlar((p) => ({ ...p, [seciliTarih]: p[seciliTarih].filter((x) => x.id !== ic.id) }))} className="text-zinc-600"><Trash2 size={14} /></button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== SABİTLER SEKMESİ (KATALOG + AI ENTEGRE) ==================== */}
      {aktifSekme === 'sabitler' && (
        <div className="px-4 pt-3 space-y-4">
          <h1 className="text-xl font-extrabold text-white flex items-center gap-2"><PlusCircle className="text-amber-400" /> Sabit Ürünler & Hazır Öğünler</h1>
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-3 space-y-2">
            <div className="flex gap-1.5">
              <input type="text" placeholder="Ürün adı yaz (Örn: HIQ Protein Puding, Yulaf...)" value={sabitArama} onChange={(e) => setSabitArama(e.target.value)} className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
              <button type="button" disabled={sabitAiYukleniyor} onClick={async () => {
                const aranan = sabitArama.trim();
                const esles = aranan ? katalogdaBesinBul(aranan, [...BESIN_VERITABANI, ...sabitUrunler, ...aiOnbellek])[0] : null;
                if (esles) {
                  modalAc(esles, 'sabit_yeni');
                  setSabitArama('');
                  return;
                }
                if (!aranan) {
                  modalAc({ ad: 'Yeni Sabit Ürün', kategori: 'ev_yemegi', varsayilanDurum: 'cooked', durumSor: false, cooked100: { kcal: 0, p: 0, k: 0, y: 0 }, raw100: { kcal: 0, p: 0, k: 0, y: 0 } }, 'sabit_yeni');
                  return;
                }
                setSabitAiYukleniyor(true);
                try {
                  const res = await aiBesinBilgisiGetir(aranan);
                  if (res[0]?.besin) modalAc(res[0].besin, 'sabit_yeni', null, { miktar: res[0].miktar });
                  else modalAc({ ad: aranan, kategori: 'ev_yemegi', varsayilanDurum: 'cooked', durumSor: false, cooked100: { kcal: 0, p: 0, k: 0, y: 0 }, raw100: { kcal: 0, p: 0, k: 0, y: 0 } }, 'sabit_yeni');
                  setSabitArama('');
                } catch (e) {
                  alert(e.message);
                  modalAc({ ad: aranan, kategori: 'ev_yemegi', varsayilanDurum: 'cooked', durumSor: false, cooked100: { kcal: 0, p: 0, k: 0, y: 0 }, raw100: { kcal: 0, p: 0, k: 0, y: 0 } }, 'sabit_yeni');
                } finally {
                  setSabitAiYukleniyor(false);
                }
              }} className="px-3 py-2 rounded-xl bg-amber-400 text-zinc-950 text-xs font-extrabold">{sabitAiYukleniyor ? 'AI...' : 'Ekle'}</button>
            </div>
            {sabitArama.trim().length >= 2 && (
              <div className="space-y-1">
                {katalogdaBesinBul(sabitArama, [...BESIN_VERITABANI, ...aiOnbellek]).slice(0, 4).map((b) => (
                  <button key={b.id} type="button" onClick={() => { modalAc(b, 'sabit_yeni'); setSabitArama(''); }} className="w-full text-left bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs flex justify-between">
                    <span>{yemekGorseliGetir(b.ad).emoji} {b.ad}</span>
                    <span className="text-amber-400 font-bold">Sabite Ekle →</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <h2 className="text-xs uppercase font-bold text-amber-400">Sabit Ürünler ({sabitUrunlerListe.length})</h2>
            {sabitUrunlerListe.map((s) => {
              const baz = durum100Getir(s, s.varsayilanDurum || 'cooked');
              return (
                <div key={s.id} className="bg-zinc-900 border border-zinc-800 p-3 rounded-2xl flex items-center justify-between">
                  <div><p className="text-xs font-bold">{s.ad}</p><p className="text-[10px] text-zinc-400">{baz.kcal} kcal/100g • P:{baz.p}g</p></div>
                  <div className="flex gap-1.5">
                    <button onClick={() => modalAc(s, 'direkt_gun')} className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-[10px] font-extrabold">Bugüne Ekle</button>
                    <button onClick={() => modalAc(s, 'sabit_duzenle')} className="p-1.5 rounded-lg bg-zinc-950 text-amber-300"><Pencil size={13} /></button>
                    <button onClick={() => setSabitUrunler((p) => p.filter((x) => x.id !== s.id))} className="text-zinc-600"><Trash2 size={14} /></button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="space-y-2">
            <h2 className="text-xs uppercase font-bold text-purple-300">Hazır Öğünler ({hazirOgunlerListe.length})</h2>
            {hazirOgunlerListe.map((s) => (
              <div key={s.id} className="bg-zinc-900 border border-purple-500/30 p-3 rounded-2xl flex items-center justify-between">
                <div><p className="text-xs font-bold">{s.ad}</p><p className="text-[10px] text-zinc-400">{s.kcal} kcal</p></div>
                <div className="flex gap-1.5">
                  <button onClick={() => setTumKayitlar((p) => ({ ...p, [seciliTarih]: [{ id: Date.now(), tur: 'yemek', baslik: s.ad, kalemListesi: s.kalemListesi, kcal: s.kcal, p: s.p, k: s.k, y: s.y }, ...(p[seciliTarih] || [])] }))} className="px-2.5 py-1.5 rounded-lg bg-purple-500 text-white text-[10px] font-extrabold">Bugüne Ekle</button>
                  <button onClick={() => setSabitUrunler((p) => p.filter((x) => x.id !== s.id))} className="text-zinc-600"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {aktifSekme === 'gecmis' && <AnalizSekmesi bugunStr={bugunStr} seciliTarih={seciliTarih} setSeciliTarih={setSeciliTarih} setAktifSekme={setAktifSekme} profil={profil} setProfil={setProfil} guncelHedefler={guncelHedefler} aktifBmr={aktifBmr} tumKayitlar={tumKayitlar} adimKayitlari={adimKayitlari} kiloKayitlari={kiloKayitlari} setKiloKayitlari={setKiloKayitlari} formatliTarihBaslik={formatTarih} />}

      {aktifSekme === 'profil' && <ProfilSekmesi bugunStr={bugunStr} profil={profil} setProfil={setProfil} guncelHedefler={guncelHedefler} hesaplaBmr={hesaplaBmr} olcuKayitlari={olcuKayitlari} setOlcuKayitlari={setOlcuKayitlari} formatTarih={formatTarih} />}

      {/* Alt Navigasyon */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-t border-zinc-800" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="max-w-md mx-auto flex justify-around py-2">
          {[{ id: 'ozet', ad: 'Bugün', ikon: Home }, { id: 'sivi', ad: 'Sıvı', ikon: Droplets }, { id: 'sabitler', ad: 'Sabitler', ikon: Star }, { id: 'gecmis', ad: 'Analiz', ikon: BarChart3 }, { id: 'profil', ad: 'Profil', ikon: User }].map((s) => {
            const Icon = s.ikon;
            return <button key={s.id} onClick={() => setAktifSekme(s.id)} className={`flex flex-col items-center gap-1 px-3 py-1 ${aktifSekme === s.id ? 'text-emerald-400' : 'text-zinc-500'}`}><Icon size={19} /><span className="text-[10px] font-semibold">{s.ad}</span></button>;
          })}
        </div>
      </div>

      {/* ==================== PORSİYON DÜZENLEME MODALI ==================== */}
      {porsiyonModal && (() => {
        const servings = besinServingsGetir(porsiyonModal);
        const baz = { kcal: Number(aktif100Form.kcal) || 0, p: Number(aktif100Form.p) || 0, k: Number(aktif100Form.k) || 0, y: Number(aktif100Form.y) || 0 };
        const aktifBesin = { ...porsiyonModal, ad: adInput, [stateInput === 'raw' ? 'raw100' : 'cooked100']: baz };
        const h = dogrulanmisBesinHesapla(aktifBesin, seciliServingId, miktarInput, stateInput, birimGramInput);
        const sivi = tumKarisimSivilari.find((x) => x.id === karisimId && x.id !== 'none');
        const siviMl = sivi ? Math.max(0, Number(karisimMl) || 0) : 0;
        const siviKcal = sivi ? Math.round((sivi.kcal100 * siviMl) / 100) : 0;
        const siviP = sivi ? Math.round(((sivi.p100 * siviMl) / 100) * 10) / 10 : 0;
        const topKcal = Math.round(h.kcal + siviKcal);
        const topP = Math.round((h.p + siviP) * 10) / 10;
        const topK = Math.round((h.k + (sivi ? (sivi.k100 * siviMl) / 100 : 0)) * 10) / 10;
        const topY = Math.round((h.y + (sivi ? (sivi.y100 * siviMl) / 100 : 0)) * 10) / 10;

        return (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[75] p-4">
            <div className="bg-zinc-900 border border-zinc-700 w-full max-w-sm rounded-3xl p-5 space-y-3 max-h-[90vh] overflow-y-auto">
              <input type="text" value={adInput} onChange={(e) => setAdInput(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-sm font-extrabold text-white" />

              {porsiyonModal.durumSor && (
                <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  <button type="button" onClick={() => {
                    setStateInput('cooked');
                    const b = durum100Getir(porsiyonModal, 'cooked');
                    setAktif100Form({ kcal: String(b.kcal), p: String(b.p), k: String(b.k), y: String(b.y) });
                    const srv = servings.find((s) => s.id === seciliServingId) || servings[0];
                    setBirimGramInput(String(srv.grams));
                  }} className={`py-1.5 rounded-lg text-xs font-extrabold ${stateInput === 'cooked' ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'}`}>{porsiyonModal.pismisEtiket || 'Pişmiş'}</button>
                  <button type="button" onClick={() => {
                    setStateInput('raw');
                    const b = durum100Getir(porsiyonModal, 'raw');
                    setAktif100Form({ kcal: String(b.kcal), p: String(b.p), k: String(b.k), y: String(b.y) });
                    const srv = servings.find((s) => s.id === seciliServingId) || servings[0];
                    setBirimGramInput(String(srv.rawGrams ?? srv.grams));
                  }} className={`py-1.5 rounded-lg text-xs font-extrabold ${stateInput === 'raw' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400'}`}>{porsiyonModal.cigEtiket || 'Pişmemiş / Çiğ'}</button>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {servings.map((s) => {
                  const gr = stateInput === 'raw' ? (s.rawGrams ?? s.grams) : s.grams;
                  return (
                    <button key={s.id} type="button" onClick={() => { setSeciliServingId(s.id); setBirimGramInput(String(gr)); setMiktarInput(String(s.varsayilan || 1)); }} className={`px-2.5 py-1.5 rounded-xl border text-[10px] font-bold ${seciliServingId === s.id ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-400'}`}>{s.etiket} ({gr}g)</button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div><span className="text-[10px] text-zinc-400 block">Miktar</span><input type="number" step="any" value={miktarInput} onChange={(e) => setMiktarInput(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white" /></div>
                <div><span className="text-[10px] text-zinc-400 block">1 Birim Gramı</span><input type="number" step="any" value={birimGramInput} onChange={(e) => setBirimGramInput(e.target.value)} className="w-full bg-zinc-950 border border-amber-500/40 rounded-xl px-3 py-2 text-xs font-bold text-amber-300" /></div>
              </div>

              <div className="grid grid-cols-4 gap-1 bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                <div><span className="text-[9px] text-zinc-500 block">100g kcal</span><input type="number" value={aktif100Form.kcal} onChange={(e) => setAktif100Form((f) => ({ ...f, kcal: e.target.value }))} className="w-full bg-zinc-900 rounded px-1.5 py-1 text-[10px] text-emerald-400" /></div>
                <div><span className="text-[9px] text-zinc-500 block">P</span><input type="number" value={aktif100Form.p} onChange={(e) => setAktif100Form((f) => ({ ...f, p: e.target.value }))} className="w-full bg-zinc-900 rounded px-1.5 py-1 text-[10px] text-sky-400" /></div>
                <div><span className="text-[9px] text-zinc-500 block">K</span><input type="number" value={aktif100Form.k} onChange={(e) => setAktif100Form((f) => ({ ...f, k: e.target.value }))} className="w-full bg-zinc-900 rounded px-1.5 py-1 text-[10px] text-amber-400" /></div>
                <div><span className="text-[9px] text-zinc-500 block">Y</span><input type="number" value={aktif100Form.y} onChange={(e) => setAktif100Form((f) => ({ ...f, y: e.target.value }))} className="w-full bg-zinc-900 rounded px-1.5 py-1 text-[10px] text-purple-400" /></div>
              </div>

              {(porsiyonModal.karisimSor || porsiyonModal.kategori === 'sporcu_takviyesi' || /protein|toz|whey|yulaf|kahve|shak/i.test(adInput)) && (
                <div className="bg-zinc-950 border border-sky-500/30 rounded-2xl p-2.5 space-y-2">
                  <span className="text-[10px] text-sky-300 font-bold block">Süt / Su ile karıştırdın mı?</span>
                  <div className="flex flex-wrap gap-1">
                    <button type="button" onClick={() => setKarisimId('none')} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${karisimId === 'none' ? 'bg-zinc-700 text-white' : 'bg-zinc-900 text-zinc-400'}`}>Sade (0 kcal)</button>
                    {tumKarisimSivilari.filter((x) => x.id !== 'none').map((s) => (
                      <button key={s.id} type="button" onClick={() => setKarisimId(s.id)} className={`px-2 py-1 rounded-lg text-[10px] font-bold ${karisimId === s.id ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'}`}>
                        {s.ad} ({s.kcal100} kcal/100ml)
                      </button>
                    ))}
                  </div>
                  {karisimId !== 'none' && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input type="number" min="0" step="10" value={karisimMl} onChange={(e) => setKarisimMl(e.target.value)} className="w-24 bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-1 text-xs font-bold text-white" />
                        <span className="text-xs text-zinc-400">ml</span>
                        {[100, 150, 200, 250, 300].map((m) => (
                          <button key={m} type="button" onClick={() => setKarisimMl(String(m))} className={`px-1.5 py-1 rounded text-[10px] font-bold ${Number(karisimMl) === m ? 'bg-sky-500/30 text-sky-200 border border-sky-400' : 'bg-zinc-900 text-zinc-400'}`}>{m}</button>
                        ))}
                      </div>
                      <p className="text-[11px] font-bold text-sky-300">
                        Sıvı katkısı: +{siviKcal} kcal • +{siviP}g Protein
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 text-center">
                <span className="text-[10px] text-zinc-300 block">{h.toplamGram}g{porsiyonModal.durumSor ? ` • ${stateInput === 'raw' ? 'Pişmemiş / Çiğ' : 'Pişmiş'}` : ''}{sivi && siviMl > 0 ? ` + ${siviMl}ml ${sivi.ad} (+${siviKcal} kcal)` : ''}</span>
                <span className="text-lg font-black text-emerald-400">{topKcal} kcal</span>
                <span className="text-[11px] text-zinc-300 block">P:{topP}g • K:{topK}g • Y:{topY}g</span>
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setPorsiyonModal(null)} className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-xs font-bold">İptal</button>
                <button type="button" onClick={() => {
                  kullaniciOlcuDuzeltmesiKaydet(adInput, seciliServingId, birimGramInput);
                  const ekSivi = sivi && siviMl > 0 ? { id: sivi.id, ad: sivi.ad, ml: siviMl, kcal: siviKcal, suKatsayi: sivi.suKatsayi } : null;
                  if (ekSivi?.suKatsayi > 0) setSuKayitlari((p) => ({ ...p, [seciliTarih]: (p[seciliTarih] || 0) + Math.round(ekSivi.ml * ekSivi.suKatsayi) }));
                  const etiket = `${adInput} (${miktarInput} ${h.seciliServing.etiket}, ${h.toplamGram}g${porsiyonModal.durumSor ? ` • ${stateInput === 'raw' ? 'Pişmemiş' : 'Pişmiş'}` : ''}${ekSivi ? ` + ${ekSivi.ml}ml ${ekSivi.ad} (+${ekSivi.kcal} kcal)` : ''})`;
                  const guncelUrun = { ...aktifBesin, varsayilanDurum: stateInput, [stateInput === 'raw' ? 'raw100' : 'cooked100']: baz };

                  if (porsiyonModal.hedefMod === 'sabit_yeni') {
                    setSabitUrunler((p) => [{ id: 'sab-' + Date.now(), ...guncelUrun }, ...p]);
                  } else if (porsiyonModal.hedefMod === 'sabit_duzenle') {
                    setSabitUrunler((p) => p.map((s) => (s.id === porsiyonModal.id ? { ...s, ...guncelUrun } : s)));
                  } else if (porsiyonModal.hedefMod === 'icecek_gun') {
                    setTumKayitlar((p) => ({ ...p, [seciliTarih]: [{ id: Date.now(), tur: 'icecek', ml: h.toplamGram, suKatsayi: porsiyonModal.suKatsayi ?? 0.9, baslik: etiket, kcal: topKcal, kafeinMg: Math.round(((porsiyonModal.kafein100 || 0) * h.toplamGram) / 100), p: topP, k: topK, y: topY }, ...(p[seciliTarih] || [])] }));
                  } else if (porsiyonModal.hedefMod === 'direkt_gun') {
                    setTumKayitlar((p) => ({ ...p, [seciliTarih]: [{ id: Date.now(), tur: 'aperatif', temelAd: adInput, ekSivi, baslik: etiket, kcal: topKcal, p: topP, k: topK, y: topY }, ...(p[seciliTarih] || [])] }));
                  } else {
                    const kalem = { id: porsiyonModal.duzenleId || ('k-' + Date.now() + Math.random()), temelAd: adInput, ad: etiket, ekSivi, pisirmeYaglari: [], kcal: topKcal, p: topP, k: topK, y: topY, kaynakUrun: guncelUrun, seciliServingId, seciliMiktar: miktarInput, seciliDurum: stateInput };
                    setOgunKalemleri((p) => porsiyonModal.duzenleId ? p.map((x) => (x.id === porsiyonModal.duzenleId ? kalem : x)) : [...p, kalem]);
                    setHedefKalemId(kalem.id);
                    if (porsiyonModal.kaynakAdayUid) {
                      setOnayAdaylari((p) => p.filter((x) => x.uid !== porsiyonModal.kaynakAdayUid));
                    }
                  }
                  setPorsiyonModal(null);
                }} className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold">Uygula</button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==================== ÖĞÜN / APERATİF / ANTRENMAN MODALI ==================== */}
      {modalTur && (
        <div className="fixed inset-0 bg-black/85 flex items-end sm:items-center justify-center z-50 p-3">
          <form onSubmit={kayitKaydet} className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-3xl p-5 space-y-3 max-h-[92vh] overflow-y-auto">
            <h3 className="text-base font-extrabold text-white">{modalTur === 'aktivite' ? 'Antrenman & Egzersiz Ekle' : modalTur === 'aperatif' ? 'Aperatif Ekle' : 'Öğün Ekle'}</h3>

            {modalTur === 'aktivite' ? (
              <div className="space-y-3">
                <div className="bg-zinc-950 border border-orange-500/30 rounded-2xl p-3 space-y-2">
                  <span className="text-xs font-extrabold text-orange-400 flex items-center gap-1.5"><Sparkles size={14} /> AI ile Antrenman Kalorisi Hesapla</span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => sesliToggle(setSporAiNotu)} className={`p-2 rounded-xl border ${dinliyorMu ? 'bg-rose-500 text-white' : 'bg-zinc-900 border-zinc-800 text-orange-400'}`}>{dinliyorMu ? <MicOff size={15} /> : <Mic size={15} />}</button>
                    <input type="text" placeholder="Örn: 50 dk göğüs-arka kol + 15 dk eğimli yürüyüş" value={sporAiNotu} onChange={(e) => setSporAiNotu(e.target.value)} className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
                    <button type="button" disabled={sporAiYukleniyor} onClick={async () => {
                      if (!sporAiNotu.trim()) return;
                      setSporAiYukleniyor(true);
                      try {
                        const y = await geminiMetinSor(`Kilo: ${profil.kilo || 75} kg. Egzersiz: "${sporAiNotu}". Yakılan kaloriyi JSON döndür: {"kcal":340,"sureDk":50}`, profil.apiKey || kaliciApiKeyOku());
                        const o = guvenliJsonCoz(y, 'object');
                        if (o.kcal) setManuelSporKcal(String(Math.round(Number(o.kcal))));
                        if (o.sureDk) setSureDk(String(Math.round(Number(o.sureDk))));
                      } catch (e) { alert(e.message); } finally { setSporAiYukleniyor(false); }
                    }} className="px-3 py-2 rounded-xl bg-orange-500 text-zinc-950 text-xs font-extrabold">{sporAiYukleniyor ? '...' : 'Hesapla'}</button>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-zinc-400 block mb-1">Antrenman Türü</span>
                  <select value={seciliSpor.id} onChange={(e) => { setSeciliSpor(AKTIVITE_KATSAYILARI.find((s) => s.id === e.target.value)); setManuelSporKcal(''); }} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white">
                    {AKTIVITE_KATSAYILARI.map((s) => <option key={s.id} value={s.id}>{s.ad}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-zinc-400 block mb-1">Süre (Dakika)</span>
                    <input type="number" value={sureDk} onChange={(e) => { setSureDk(e.target.value); setManuelSporKcal(''); }} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white font-bold" />
                  </div>
                  <div>
                    <span className="text-[10px] text-zinc-400 block mb-1">Manuel Yakılan Kcal (Ops.)</span>
                    <input type="number" placeholder={String(hesaplananSporKcal)} value={manuelSporKcal} onChange={(e) => setManuelSporKcal(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-orange-300 font-bold" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
                  {[{ id: 'dusuk', ad: 'Düşük Tempo' }, { id: 'orta', ad: 'Orta Tempo' }, { id: 'yuksek', ad: 'Yüksek Tempo' }].map((y) => (
                    <button key={y.id} type="button" onClick={() => { setSporYogunluk(y.id); setManuelSporKcal(''); }} className={`py-1.5 rounded-lg text-[11px] font-bold ${sporYogunluk === y.id ? 'bg-orange-500 text-zinc-950' : 'text-zinc-400'}`}>{y.ad}</button>
                  ))}
                </div>

                <div className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-3 text-center">
                  <span className="text-[11px] text-zinc-300 block">Tahmini Yakılan Enerji</span>
                  <span className="text-xl font-black text-orange-400">-{hesaplananSporKcal} kcal</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <input type="text" value={ogunBaslik} onChange={(e) => setOgunBaslik(e.target.value)} placeholder="Öğün adı (Örn: Kahvaltı, Akşam Yemeği)" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-white" />

                <div className="flex gap-1.5">
                  <button type="button" onClick={() => sesliToggle(setAiNotu)} className={`p-2.5 rounded-xl border ${dinliyorMu ? 'bg-rose-500 text-white animate-pulse' : 'bg-zinc-950 border-zinc-700 text-emerald-400'}`}>{dinliyorMu ? <MicOff size={16} /> : <Mic size={16} />}</button>
                  <input type="text" placeholder="Örn: zeytinyağlı yaprak sarması, 2 kaşık yoğurt..." value={aiNotu} onChange={(e) => setAiNotu(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); akilliYemekAnalizEt(aiNotu); } }} className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
                  <button type="button" disabled={aiYukleniyor} onClick={() => akilliYemekAnalizEt(aiNotu)} className="px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-extrabold text-xs">{aiYukleniyor ? '...' : 'Bul'}</button>
                  <label className="cursor-pointer bg-emerald-500/15 text-emerald-300 px-2.5 rounded-xl flex items-center"><ImagePlus size={16} /><input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const r = new FileReader(); r.onload = () => fotoAnaliz(r.result); r.readAsDataURL(f); }} className="hidden" /></label>
                </div>

                {aiNotu.trim().length >= 2 && (
                  <div className="space-y-1">
                    {oneriler.map((o) => (
                      <button key={o.id} type="button" onClick={() => akilliYemekAnalizEt(o.ad)} className="w-full text-left bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs flex justify-between">
                        <span>{yemekGorseliGetir(o.ad).emoji} {o.ad}</span>
                        <span className="text-emerald-400 font-bold">Seç →</span>
                      </button>
                    ))}
                    <button type="button" onClick={async () => { const liste = await openFoodFactsTurkiyeAra(aiNotu); setMarkaSonuclari(liste); }} className="w-full text-left bg-zinc-950/70 border border-dashed border-zinc-700 rounded-xl px-3 py-1.5 text-[11px] text-sky-300">
                      🔍 Paketli Marka Veritabanında Ara (Eti, Pınar, Sütaş, HIQ vb.)
                    </button>
                    {markaSonuclari.map((m) => (
                      <button key={m.id} type="button" onClick={() => { setOnayAdaylari((p) => [...p, { uid: 'off-' + Date.now() + Math.random(), besin: m, servingId: m.servings[0].id, miktar: 1, durum: 'cooked', karisimId: 'none', karisimMl: 200 }]); setMarkaSonuclari([]); setAiNotu(''); }} className="w-full text-left bg-zinc-950 border border-sky-500/30 rounded-xl px-3 py-1.5 text-xs flex justify-between">
                        <span className="truncate">{m.ad}</span>
                        <span className="text-sky-400 shrink-0 ml-2">{m.cooked100.kcal} kcal/100g</span>
                      </button>
                    ))}
                  </div>
                )}
                {aiHata && <p className="text-[11px] text-rose-400">{aiHata}</p>}

                {/* AKILLI DOĞRULAMA KARTLARI */}
                {onayAdaylari.map((aday) => {
                  const servings = besinServingsGetir(aday.besin);
                  const pismisHesap = dogrulanmisBesinHesapla(aday.besin, aday.servingId, aday.miktar, 'cooked');
                  const cigHesap = dogrulanmisBesinHesapla(aday.besin, aday.servingId, aday.miktar, 'raw');
                  const aktifHesap = aday.durum === 'raw' ? cigHesap : pismisHesap;
                  const durumEtiket = aday.besin.durumSor
                    ? (aday.durum === 'raw' ? (aday.besin.cigEtiket || 'Pişmemiş') : (aday.besin.pismisEtiket || 'Pişmiş'))
                    : '';
                  const seciliSiviObj = tumKarisimSivilari.find((k) => k.id === aday.karisimId && k.id !== 'none');
                  const siviMlVal = seciliSiviObj ? Math.max(0, Number(aday.karisimMl) || 0) : 0;
                  const ekSiviKcal = seciliSiviObj ? Math.round((seciliSiviObj.kcal100 * siviMlVal) / 100) : 0;
                  const toplamAdayKcal = aktifHesap.kcal + ekSiviKcal;
                  const karisimGoster = aday.besin.karisimSor || aday.besin.kategori === 'sporcu_takviyesi' || /protein|toz|whey|yulaf|kahve|shak/i.test(aday.besin.ad);

                  return (
                    <div key={aday.uid} className="bg-zinc-950 border-2 border-emerald-500/50 rounded-2xl p-3 space-y-2.5 shadow-lg">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-emerald-400 block">Yemek & Ölçü Onayı</span>
                          <p className="text-sm font-black text-white">{aday.besin.ad}</p>
                        </div>
                        <button type="button" onClick={() => setOnayAdaylari((p) => p.filter((x) => x.uid !== aday.uid))} className="text-zinc-500 text-xs">✕</button>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap gap-1">
                          {servings.map((s) => (
                            <button key={s.id} type="button" onClick={() => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, servingId: s.id, miktar: s.varsayilan || 1 } : x)))} className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${aday.servingId === s.id ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}>
                              {s.etiket} ({aday.durum === 'raw' ? (s.rawGrams ?? s.grams) : s.grams}g)
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-zinc-400">Miktar ({aktifHesap.seciliServing.etiket}):</span>
                          <input type="number" step="any" value={aday.miktar} onChange={(e) => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, miktar: e.target.value } : x)))} className="w-20 bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-xs font-extrabold text-white" />
                          <span className="text-[11px] text-zinc-400 ml-auto">= <strong className="text-white">{aktifHesap.toplamGram}g</strong></span>
                        </div>
                      </div>

                      {aday.besin.durumSor && (
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-zinc-400 block">Pişmiş mi, Pişmemiş mi?</span>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button type="button" onClick={() => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, durum: 'cooked' } : x)))} className={`p-2 rounded-xl border text-left ${aday.durum === 'cooked' ? 'bg-emerald-500/20 border-emerald-400 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}>
                              <span className="text-[10px] font-bold block">{aday.besin.pismisEtiket || 'Pişmiş'}</span>
                              <span className="text-xs font-black text-emerald-400">{pismisHesap.kcal} kcal</span>
                              <span className="text-[9px] text-zinc-400 block">({pismisHesap.toplamGram}g)</span>
                            </button>
                            <button type="button" onClick={() => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, durum: 'raw' } : x)))} className={`p-2 rounded-xl border text-left ${aday.durum === 'raw' ? 'bg-amber-400/20 border-amber-400 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}>
                              <span className="text-[10px] font-bold block">{aday.besin.cigEtiket || 'Pişmemiş / Çiğ'}</span>
                              <span className="text-xs font-black text-amber-300">{cigHesap.kcal} kcal</span>
                              <span className="text-[9px] text-zinc-400 block">({cigHesap.toplamGram}g)</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {Array.isArray(aday.besin.alternatifler) && aday.besin.alternatifler.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {aday.besin.alternatifler.map((alt) => (
                            <button key={alt.id || alt.ad} type="button" onClick={() => {
                              const yeniBesin = { id: alt.id || 'alt-' + Date.now(), ad: alt.ad, kategori: aday.besin.kategori, varsayilanDurum: 'cooked', durumSor: false, cooked100: { kcal: alt.kcal100, p: alt.p100, k: alt.k100, y: alt.y100 }, raw100: { kcal: alt.kcal100, p: alt.p100, k: alt.k100, y: alt.y100 }, servings: [{ id: alt.servingId || 'tabak_kase', etiket: alt.servingId === 'adet' ? 'Adet' : 'Porsiyon', grams: alt.gram || 150, rawGrams: alt.gram || 150, varsayilan: alt.miktar || 1 }, { id: 'gram', etiket: 'Gram', grams: 1, rawGrams: 1, varsayilan: 100 }] };
                              setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, besin: yeniBesin, servingId: yeniBesin.servings[0].id, miktar: alt.miktar || 1, durum: 'cooked' } : x)));
                            }} className="text-[10px] bg-zinc-900 border border-zinc-700 text-zinc-300 px-2 py-1 rounded-lg">
                              {alt.ad} ({Math.round((alt.kcal100 * (alt.gram || 150)) / 100)} kcal)
                            </button>
                          ))}
                        </div>
                      )}

                      {karisimGoster && (
                        <div className="bg-zinc-900/90 border border-sky-500/30 rounded-xl p-2 space-y-1.5">
                          <span className="text-[10px] text-sky-300 font-bold block">Sıvı Karışımı (Süt / Su):</span>
                          <div className="flex items-center gap-1 flex-wrap">
                            <button type="button" onClick={() => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, karisimId: 'none' } : x)))} className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${aday.karisimId === 'none' ? 'bg-zinc-700 text-white' : 'bg-zinc-950 text-zinc-400'}`}>Sade</button>
                            {tumKarisimSivilari.filter((k) => k.id !== 'none').map((sObj) => (
                              <button key={sObj.id} type="button" onClick={() => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, karisimId: sObj.id } : x)))} className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${aday.karisimId === sObj.id ? 'bg-sky-500 text-zinc-950' : 'bg-zinc-950 text-zinc-300'}`}>
                                {sObj.ad} ({sObj.kcal100}kcal/100ml)
                              </button>
                            ))}
                          </div>
                          {aday.karisimId !== 'none' && seciliSiviObj && (
                            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                              <input
                                type="number"
                                min="0"
                                step="10"
                                value={aday.karisimMl}
                                onChange={(e) => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, karisimMl: e.target.value } : x)))}
                                className="w-16 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-0.5 text-[11px] font-bold text-white"
                              />
                              <span className="text-[10px] text-zinc-400">ml</span>
                              {[100, 200, 250, 300].map((m) => (
                                <button key={m} type="button" onClick={() => setOnayAdaylari((p) => p.map((x) => (x.uid === aday.uid ? { ...x, karisimMl: m } : x)))} className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${Number(aday.karisimMl) === m ? 'bg-sky-500/30 text-sky-200 border border-sky-400' : 'bg-zinc-950 text-zinc-400'}`}>{m}ml</button>
                              ))}
                              <span className="text-[10px] font-extrabold text-sky-300 ml-auto">+{ekSiviKcal} kcal</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => modalAc(aday.besin, 'modal', null, { servingId: aday.servingId, miktar: aday.miktar, state: aday.durum, karisimId: aday.karisimId, karisimMl: aday.karisimMl, kaynakAdayUid: aday.uid })} className="px-3 py-2 rounded-xl bg-zinc-800 text-[11px] font-bold text-zinc-300">Detay</button>
                        <button type="button" onClick={() => adaySepeteEkle(aday)} className="flex-1 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-black flex items-center justify-center gap-1">
                          <Check size={15} /> Evet, {aday.miktar} {aktifHesap.seciliServing.etiket}{durumEtiket ? ` ${durumEtiket}` : ''}{seciliSiviObj ? ` + ${siviMlVal}ml ${seciliSiviObj.ad}` : ''} ({toplamAdayKcal} kcal)
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* EKLENEN ÖĞÜN KALEMLERİ */}
                {ogunKalemleri.map((k) => (
                  <div key={k.id} onClick={() => setHedefKalemId(k.id)} className={`p-2.5 rounded-2xl bg-zinc-950 border ${hedefKalemId === k.id ? 'border-lime-500/50' : 'border-zinc-800'} space-y-1.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0"><p className="text-xs font-bold truncate">{k.ad}</p><p className="text-[10px] text-zinc-400">P:{k.p}g • K:{k.k}g • Y:{k.y}g</p></div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs font-extrabold text-emerald-400">{k.kcal} kcal</span>
                        {k.kaynakUrun && <button type="button" onClick={(e) => { e.stopPropagation(); modalAc(k.kaynakUrun, 'modal', k.id, { servingId: k.seciliServingId, miktar: k.seciliMiktar, state: k.seciliDurum }); }} className="px-2 py-1 rounded-lg bg-zinc-900 text-[10px] text-amber-300 font-bold">Düzenle</button>}
                        <button type="button" onClick={(e) => { e.stopPropagation(); setOgunKalemleri((p) => p.filter((x) => x.id !== k.id)); }} className="text-zinc-600"><Trash2 size={13} /></button>
                      </div>
                    </div>
                    {Array.isArray(k.pisirmeYaglari) && k.pisirmeYaglari.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1 border-t border-zinc-900">
                        {k.pisirmeYaglari.map((y) => (
                          <span key={y.id} className="inline-flex items-center gap-1 text-[10px] bg-lime-500/15 border border-lime-500/30 text-lime-300 px-2 py-0.5 rounded-full">
                            🍳 {y.ad} (+{y.kcal} kcal)
                            <button type="button" onClick={(e) => { e.stopPropagation(); yemeginIcindenYagSil(k.id, y.id); }} className="text-lime-200 hover:text-rose-400 ml-0.5">✕</button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {/* KOMPAKT PİŞİRME / SOS YAĞI BUTONU & AÇILIR PANELİ */}
                <div>
                  <button
                    type="button"
                    onClick={() => setYagPanelAcik((v) => !v)}
                    className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-lime-500/30 hover:border-lime-400/60 flex items-center justify-between text-xs"
                  >
                    <span className="font-bold text-lime-300">🍳 Pişirme / Sos Yağı Ekle</span>
                    <span className="text-[10px] text-zinc-400">{yagPanelAcik ? 'Gizle ▲' : 'Aç ▼'}</span>
                  </button>

                  {yagPanelAcik && (
                    <div className="mt-1.5 bg-zinc-950 border border-lime-500/30 rounded-2xl p-2.5 space-y-2">
                      <span className="text-[10px] text-zinc-400 block">
                        {ogunKalemleri.length > 0
                          ? `Seçtiğin yağ "${(ogunKalemleri.find((x) => x.id === hedefKalemId) || ogunKalemleri[ogunKalemleri.length - 1]).temelAd}" yemeğinin içine eklenir.`
                          : 'Önce yukarıdan yemeğini ekle, sonra kullandığın yağı seç.'}
                      </span>
                      <div className="flex items-center gap-1 flex-wrap">
                        {YAG_TURLERI.map((y) => (
                          <button key={y.id} type="button" onClick={() => setSeciliYagId(y.id)} className={`px-2 py-1 rounded-lg text-[10px] font-extrabold ${seciliYagId === y.id ? 'bg-lime-400 text-zinc-950' : 'bg-zinc-900 text-zinc-300'}`}>{y.ad}</button>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {YAG_OLCULERI.map((o) => {
                          const aktifYag = YAG_TURLERI.find((x) => x.id === seciliYagId) || YAG_TURLERI[0];
                          const kcal = Math.round((aktifYag.kcal100 * o.miktar) / 100);
                          return (
                            <button key={o.etiket} type="button" onClick={() => yemeginIcineYagEkle(o)} className="py-1.5 px-1 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-lime-400 text-center">
                              <span className="text-[10px] font-bold text-lime-300 block">{o.etiket}</span>
                              <span className="text-[9px] text-zinc-400">+{kcal} kcal</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-2.5 flex justify-between items-center">
                  <span className="text-xs">P:{sepetP}g • K:{sepetK}g • Y:{sepetY}g</span>
                  <span className="text-base font-black text-emerald-400">{sepetKcal} kcal</span>
                </div>

                {ogunKalemleri.length > 0 && (
                  <button type="button" onClick={() => { setSabitUrunler((p) => [{ id: 'ho-' + Date.now(), hazirOgunMu: true, ad: ogunBaslik.trim() || 'Hazır Öğün', kalemListesi: ogunKalemleri, kcal: sepetKcal, p: sepetP, k: sepetK, y: sepetY }, ...p]); alert('Hazır Öğün Sabitler sekmesine kaydedildi.'); }} className="w-full py-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5"><BookmarkCheck size={15} /> Hazır Öğün Olarak Kaydet</button>
                )}
              </div>
            )}

            <div className="flex gap-2">
              <button type="button" onClick={() => { dinlemeAktifRef.current = false; setModalTur(null); setOgunKalemleri([]); setOnayAdaylari([]); setYagPanelAcik(false); }} className="flex-1 py-3 rounded-2xl bg-zinc-800 text-xs font-bold">Vazgeç</button>
              <button type="submit" className="flex-1 py-3 rounded-2xl bg-emerald-500 text-zinc-950 text-xs font-black">{modalTur === 'aktivite' ? 'Antrenmanı Kaydet' : 'Öğünü Kaydet'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}