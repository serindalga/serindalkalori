import React, { useState, useRef } from 'react';
import { Ruler, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { geminiMetinSor, guvenliJsonCoz } from './veri';

const PERSISTENT_KEY_STORAGE = 'gemini_api_key_persistent';

function yerelTarihToIso(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const g = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${g}`;
}

function isoToYerelTarih(isoStr) {
  const [y, m, g] = String(isoStr || '').split('-').map(Number);
  if (!y || !m || !g) return new Date();
  return new Date(y, m - 1, g);
}

export default function ProfilSekmesi({
  bugunStr, profil, setProfil, guncelHedefler,
  olcuKayitlari, setOlcuKayitlari, formatliTarihBaslik
}) {
  const [profilAiYukleniyor, setProfilAiYukleniyor] = useState(false);
  const [olcuTarihi, setOlcuTarihi] = useState(bugunStr);
  const [olcuForm, setOlcuForm] = useState({ bel: '', gogus: '', kol: '', omuz: '', kalca: '' });
  const olcuBoxRef = useRef(null);

  const apiKeyDegistir = (yeniKey) => {
    setProfil((prev) => ({ ...prev, apiKey: yeniKey }));
    try {
      const temiz = yeniKey.trim();
      if (temiz) localStorage.setItem(PERSISTENT_KEY_STORAGE, temiz);
      else localStorage.removeItem(PERSISTENT_KEY_STORAGE);
    } catch {
      // storage erişim hatalarını yoksay
    }
  };

  const hedefTipiSec = (yeniTip) => {
    const guncelKg = Math.max(35, Number(profil.kilo) || 75);
    let yeniHedefKg = Number(profil.hedefKilo) || guncelKg;
    if (yeniTip === 'verme' && yeniHedefKg >= guncelKg) yeniHedefKg = Math.max(35, guncelKg - 4);
    if (yeniTip === 'alma' && yeniHedefKg <= guncelKg) yeniHedefKg = guncelKg + 4;
    if (yeniTip === 'koruma') yeniHedefKg = guncelKg;
    setProfil((prev) => ({ ...prev, kiloHedefTipi: yeniTip, hedefKilo: yeniHedefKg, manuelHedefAktif: false }));
  };

  const manuelMakroDegistir = (alan, yeniDegerStr) => {
    const val = Math.max(0, Number(yeniDegerStr) || 0);
    const p = alan === 'hedefP' ? val : (Number(profil.hedefP) || guncelHedefler.hedefP);
    const k = alan === 'hedefK' ? val : (Number(profil.hedefK) || guncelHedefler.hedefK);
    const y = alan === 'hedefY' ? val : (Number(profil.hedefY) || guncelHedefler.hedefY);
    setProfil((prev) => ({
      ...prev,
      manuelHedefAktif: true,
      hedefP: p,
      hedefK: k,
      hedefY: y,
      hedefKcal: Math.round(p * 4 + k * 4 + y * 9),
    }));
  };

  const manuelKaloriDegistir = (yeniKcalStr) => {
    const yeniKcal = Math.max(0, Number(yeniKcalStr) || 0);
    const eskiP = Number(profil.hedefP) || guncelHedefler.hedefP || 150;
    const eskiK = Number(profil.hedefK) || guncelHedefler.hedefK || 180;
    const eskiY = Number(profil.hedefY) || guncelHedefler.hedefY || 65;
    const toplamEski = eskiP * 4 + eskiK * 4 + eskiY * 9;
    const oran = toplamEski > 0 ? yeniKcal / toplamEski : 1;
    setProfil((prev) => ({
      ...prev,
      manuelHedefAktif: true,
      hedefKcal: yeniKcal,
      hedefP: Math.round(eskiP * oran),
      hedefK: Math.round(eskiK * oran),
      hedefY: Math.round(eskiY * oran),
    }));
  };

  const olcuTarihKaydir = (fark) => {
    const baz = isoToYerelTarih(olcuTarihi || bugunStr);
    const d = new Date(baz.getFullYear(), baz.getMonth(), baz.getDate() + fark);
    const iso = yerelTarihToIso(d);
    setOlcuTarihi(iso);
    const mevcut = (olcuKayitlari || {})[iso] || {};
    setOlcuForm({
      bel: mevcut.bel || '',
      gogus: mevcut.gogus || '',
      kol: mevcut.kol || '',
      omuz: mevcut.omuz || '',
      kalca: mevcut.kalca || '',
    });
  };

  const aiIleProfilHedefHesapla = async () => {
    setProfilAiYukleniyor(true);
    try {
      const k = Math.max(35, Number(profil.kilo) || 75);
      const b = Math.max(120, Number(profil.boy) || 175);
      const y = Math.max(15, Number(profil.yas) || 25);
      const bmr = 10 * k + 6.25 * b - 5 * y + (profil.cinsiyet === 'erkek' ? 5 : -161);
      const carpan = profil.aktiviteSeviyesi === 'dusuk' ? 1.25 : profil.aktiviteSeviyesi === 'yuksek' ? 1.55 : 1.4;
      const tdee = Math.round(bmr * carpan);
      const referansKcal = profil.kiloHedefTipi === 'verme' ? tdee - 450 : profil.kiloHedefTipi === 'alma' ? tdee + 350 : tdee;

      const prompt = `Spor diyetisyeni olarak referans kalori ${referansKcal} kcal olan sporcu için makro yüzdesi öner. Cinsiyet:${profil.cinsiyet}, Kilo:${k}kg, Hedef:${profil.kiloHedefTipi}, Diyet:${profil.diyetTipi}. Sadece JSON: {"p":160,"k":190,"y":65}`;
      const yanit = await geminiMetinSor(prompt, profil.apiKey);
      const obj = guvenliJsonCoz(yanit, 'object');

      const p = Math.max(60, Math.min(320, Math.round(Number(obj.p) || Math.round(k * 1.9))));
      const yGram = Math.max(30, Math.min(180, Math.round(Number(obj.y) || Math.round(k * 0.85))));
      const kalanKcal = Math.max(200, referansKcal - (p * 4 + yGram * 9));
      const karb = Math.max(25, Math.round(kalanKcal / 4));
      const finalKcal = Math.round(p * 4 + karb * 4 + yGram * 9);

      setProfil((prev) => ({
        ...prev,
        manuelHedefAktif: true,
        hedefKcal: finalKcal,
        hedefP: p,
        hedefK: karb,
        hedefY: yGram,
      }));
    } catch (e) {
      alert(e.message);
    } finally {
      setProfilAiYukleniyor(false);
    }
  };

  const olcuListesi = Object.entries(olcuKayitlari || {})
    .map(([iso, val]) => ({ iso, ...val }))
    .sort((a, b) => b.iso.localeCompare(a.iso));

  return (
    <div className="px-4 pt-5 space-y-4">
      <h1 className="text-xl font-extrabold text-white">Profil, Ölçüler & Hedefler</h1>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold text-emerald-400">Gemini API Anahtarı</span>
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-[10px] text-sky-400 underline font-bold">
            Anahtarımı Al ↗
          </a>
        </div>
        <input
          type="password"
          placeholder="AIzaSy..."
          value={profil.apiKey || ''}
          onChange={(e) => apiKeyDegistir(e.target.value)}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white"
        />
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3">
        <div>
          <label className="text-[11px] text-zinc-400 block mb-1.5">Hedefin Nedir?</label>
          <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800">
            {[{ id: 'verme', ad: 'Kilo Verme' }, { id: 'koruma', ad: 'Kilo Koruma' }, { id: 'alma', ad: 'Kilo Alma' }].map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => hedefTipiSec(h.id)}
                className={`py-2 rounded-lg text-xs font-extrabold ${
                  profil.kiloHedefTipi === h.id ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
                }`}
              >
                {h.ad}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Cinsiyet</label>
            <select
              value={profil.cinsiyet}
              onChange={(e) => setProfil((prev) => ({ ...prev, cinsiyet: e.target.value }))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white"
            >
              <option value="erkek">Erkek</option>
              <option value="kadin">Kadın</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Aktivite</label>
            <select
              value={profil.aktiviteSeviyesi}
              onChange={(e) => setProfil((prev) => ({ ...prev, aktiviteSeviyesi: e.target.value, manuelHedefAktif: false }))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white"
            >
              <option value="dusuk">Düşük</option>
              <option value="orta">Orta</option>
              <option value="yuksek">Yüksek</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1">Beslenme</label>
            <select
              value={profil.diyetTipi}
              onChange={(e) => setProfil((prev) => ({ ...prev, diyetTipi: e.target.value, manuelHedefAktif: false }))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white"
            >
              <option value="dengeli">Dengeli</option>
              <option value="low_carb">Low Carb</option>
              <option value="keto">Ketojenik</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-zinc-400">Yaş</label>
            <input type="number" step="any" value={profil.yas} onChange={(e) => setProfil((prev) => ({ ...prev, yas: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400">Boy (cm)</label>
            <input type="number" step="any" value={profil.boy} onChange={(e) => setProfil((prev) => ({ ...prev, boy: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400">Güncel Kilo (kg)</label>
            <input type="number" step="any" value={profil.kilo} onChange={(e) => setProfil((prev) => ({ ...prev, kilo: e.target.value }))} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-zinc-400">Hedef Kilo (kg)</label>
            <input
              type="number"
              step="any"
              value={profil.hedefKilo}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                const kg = Number(profil.kilo) || 0;
                setProfil((prev) => ({
                  ...prev,
                  hedefKilo: e.target.value,
                  kiloHedefTipi: val < kg ? 'verme' : val > kg ? 'alma' : 'koruma',
                }));
              }}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-emerald-400 font-bold"
            />
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-3">
        <button
          type="button"
          disabled={profilAiYukleniyor}
          onClick={aiIleProfilHedefHesapla}
          className="w-full py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold disabled:opacity-60"
        >
          {profilAiYukleniyor ? 'AI Günlük Hedefleri Hesaplıyor...' : 'AI ile Günlük Hedef Belirle (Sabit Referans)'}
        </button>
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-200">Günlük Hedefler</span>
          <label className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-bold">
            <input
              type="checkbox"
              checked={Boolean(profil.manuelHedefAktif)}
              onChange={(e) => setProfil((prev) => ({ ...prev, manuelHedefAktif: e.target.checked }))}
            />
            Düzenle
          </label>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <span className="text-[10px] text-emerald-400 block mb-1">Kalori</span>
            <input type="number" step="any" disabled={!profil.manuelHedefAktif} value={profil.manuelHedefAktif ? profil.hedefKcal : guncelHedefler.hedefKcal} onChange={(e) => manuelKaloriDegistir(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs font-bold text-emerald-400 text-center" />
          </div>
          <div>
            <span className="text-[10px] text-sky-400 block mb-1">Protein</span>
            <input type="number" step="any" disabled={!profil.manuelHedefAktif} value={profil.manuelHedefAktif ? profil.hedefP : guncelHedefler.hedefP} onChange={(e) => manuelMakroDegistir('hedefP', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-sky-300 font-bold text-center" />
          </div>
          <div>
            <span className="text-[10px] text-amber-400 block mb-1">Karb</span>
            <input type="number" step="any" disabled={!profil.manuelHedefAktif} value={profil.manuelHedefAktif ? profil.hedefK : guncelHedefler.hedefK} onChange={(e) => manuelMakroDegistir('hedefK', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-amber-300 font-bold text-center" />
          </div>
          <div>
            <span className="text-[10px] text-purple-400 block mb-1">Yağ</span>
            <input type="number" step="any" disabled={!profil.manuelHedefAktif} value={profil.manuelHedefAktif ? profil.hedefY : guncelHedefler.hedefY} onChange={(e) => manuelMakroDegistir('hedefY', e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-purple-300 font-bold text-center" />
          </div>
        </div>
        <label className="flex items-center justify-between text-xs pt-2 border-t border-zinc-800">
          <span>BMR Yakılanlara Ekle</span>
          <input type="checkbox" checked={Boolean(profil.bmrDahilEt)} onChange={(e) => setProfil((prev) => ({ ...prev, bmrDahilEt: e.target.checked }))} />
        </label>
      </div>

      <div ref={olcuBoxRef} className="bg-zinc-900 border border-purple-500/30 rounded-3xl p-4 space-y-3">
        <span className="text-xs font-bold text-purple-400 flex items-center gap-1.5">
          <Ruler size={15} /> Vücut Ölçüleri (cm)
        </span>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => olcuTarihKaydir(-1)} className="p-2 rounded-xl bg-zinc-950 border border-zinc-800">
            <ChevronLeft size={16} />
          </button>
          <input type="date" value={olcuTarihi} onChange={(e) => setOlcuTarihi(e.target.value)} className="flex-1 bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-xs font-bold text-white [color-scheme:dark]" />
          <button type="button" onClick={() => olcuTarihKaydir(1)} className="p-2 rounded-xl bg-zinc-950 border border-zinc-800">
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[{ k: 'bel', l: 'Bel' }, { k: 'gogus', l: 'Göğüs' }, { k: 'kol', l: 'Kol' }, { k: 'omuz', l: 'Omuz' }, { k: 'kalca', l: 'Kalça' }].map((item) => (
            <div key={item.k} className="relative">
              <input
                type="number"
                step="any"
                placeholder={item.l}
                value={olcuForm[item.k]}
                onChange={(e) => setOlcuForm((prev) => ({ ...prev, [item.k]: e.target.value }))}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-2.5 pr-7 py-2 text-xs text-white"
              />
              <span className="absolute right-2 top-2 text-[10px] text-zinc-500">cm</span>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const temiz = Object.fromEntries(Object.entries(olcuForm).filter(([, v]) => v !== ''));
              if (Object.keys(temiz).length === 0) return;
              const hedefTarih = olcuTarihi || bugunStr;
              setOlcuKayitlari((prev) => ({ ...(prev || {}), [hedefTarih]: { ...((prev || {})[hedefTarih] || {}), ...temiz } }));
              setOlcuForm({ bel: '', gogus: '', kol: '', omuz: '', kalca: '' });
            }}
            className="bg-purple-500 text-zinc-950 text-xs font-extrabold rounded-xl"
          >
            Kaydet
          </button>
        </div>
        {olcuListesi.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-zinc-800">
            {olcuListesi.map((o) => (
              <div
                key={o.iso}
                onClick={() => {
                  setOlcuTarihi(o.iso);
                  setOlcuForm({ bel: o.bel || '', gogus: o.gogus || '', kol: o.kol || '', omuz: o.omuz || '', kalca: o.kalca || '' });
                  olcuBoxRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 flex items-center justify-between text-[11px] cursor-pointer"
              >
                <div>
                  <span className="font-bold text-purple-300 flex items-center gap-1">
                    <Pencil size={11} /> {formatliTarihBaslik ? formatliTarihBaslik(o.iso) : o.iso}
                  </span>
                  <span className="text-zinc-400">
                    {o.bel ? `Bel:${o.bel} ` : ''}
                    {o.gogus ? `Göğüs:${o.gogus} ` : ''}
                    {o.kol ? `Kol:${o.kol} ` : ''}
                    {o.omuz ? `Omuz:${o.omuz} ` : ''}
                    {o.kalca ? `Kalça:${o.kalca}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOlcuKayitlari((p) => {
                      const c = { ...(p || {}) };
                      delete c[o.iso];
                      return c;
                    });
                  }}
                  className="text-zinc-600 hover:text-red-400"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}