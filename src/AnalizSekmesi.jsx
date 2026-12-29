import React, { useState } from 'react';
import { BarChart3, Scale, TrendingUp, Trash2, Sparkles } from 'lucide-react';
import { geminiMetinSor, ozelGunGetir } from './veri';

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

export default function AnalizSekmesi({
  bugunStr, seciliTarih, setSeciliTarih, setAktifSekme, profil, setProfil,
  guncelHedefler, aktifBmr, tumKayitlar, adimKayitlari, kiloKayitlari, setKiloKayitlari, formatliTarihBaslik,
}) {
  const [kiloTarihi, setKiloTarihi] = useState(seciliTarih || bugunStr);
  const [yeniKilo, setYeniKilo] = useState('');
  const [yeniYag, setYeniYag] = useState('');
  const [aralikGun, setAralikGun] = useState(7);
  const [aiYorum, setAiYorum] = useState('');
  const [yukleniyor, setYukleniyor] = useState(false);

  const bazTarih = isoToYerelTarih(seciliTarih || bugunStr);

  const gunler = Array.from({ length: aralikGun }, (_, i) => {
    const d = new Date(bazTarih.getFullYear(), bazTarih.getMonth(), bazTarih.getDate() - (aralikGun - 1 - i));
    const iso = yerelTarihToIso(d);
    const liste = tumKayitlar?.[iso] || [];
    const alinan = liste
      .filter((x) => ['yemek', 'aperatif', 'icecek'].includes(x.tur))
      .reduce((a, b) => a + (Number(b.kcal) || 0), 0);
    const protein = liste
      .filter((x) => ['yemek', 'aperatif', 'icecek'].includes(x.tur))
      .reduce((a, b) => a + (Number(b.protein ?? b.p) || 0), 0);
    const spor = liste
      .filter((x) => x.tur === 'aktivite')
      .reduce((a, b) => a + (Number(b.kcal) || 0), 0);
    const adim = Number(adimKayitlari?.[iso] || 0);
    const harcanan = (Number(aktifBmr) || 0) + spor + Math.round(adim * 0.032 * ((Number(profil?.kilo) || 75) / 75));
    return { iso, alinan, protein: Math.round(protein), harcanan, net: alinan - harcanan, ozel: ozelGunGetir(iso) };
  });

  const kiloGecmisi = Object.entries(kiloKayitlari || {})
    .map(([tarih, v]) => (typeof v === 'object' ? { tarih, ...v } : { tarih, kilo: Number(v), yagOrani: null }))
    .filter((k) => Number(k.kilo) > 0)
    .sort((a, b) => b.tarih.localeCompare(a.tarih));

  const sonYag = kiloGecmisi.find((k) => k.yagOrani !== null && k.yagOrani !== undefined)?.yagOrani ?? null;
  const ortAlinan = Math.round(gunler.reduce((a, b) => a + b.alinan, 0) / Math.max(1, gunler.length));
  const ortNet = Math.round(gunler.reduce((a, b) => a + b.net, 0) / Math.max(1, gunler.length));
  const maxKcal = Math.max(1, Number(guncelHedefler?.hedefKcal) || 2000, ...gunler.map((g) => g.alinan));

  const kaydet = (e) => {
    e.preventDefault();
    const k = parseFloat(String(yeniKilo).replace(',', '.'));
    if (!Number.isFinite(k) || k <= 0) return;
    const yHam = parseFloat(String(yeniYag).replace(',', '.'));
    const y = Number.isFinite(yHam) && yHam > 0 && yHam < 80 ? yHam : null;
    const hedefTarih = kiloTarihi || bugunStr;
    setKiloKayitlari((prev) => ({ ...(prev || {}), [hedefTarih]: { kilo: k, yagOrani: y } }));
    setProfil((prev) => ({ ...prev, kilo: k }));
    setYeniKilo('');
    setYeniYag('');
  };

  const yorumla = async () => {
    setYukleniyor(true);
    try {
      const ozet = gunler
        .map((g) => `${g.iso}: ${g.alinan} kcal (${g.protein}g P, net ${g.net >= 0 ? '+' : ''}${g.net})`)
        .join(', ');
      const r = await geminiMetinSor(
        `Son ${aralikGun} gün: ${ozet}. Hedef: ${guncelHedefler?.hedefKcal || 2000} kcal, ort. net: ${ortNet >= 0 ? '+' : ''}${ortNet} kcal, son kilo: ${kiloGecmisi[0]?.kilo ?? profil?.kilo ?? '?'} kg. Kısa 3 maddelik Türkçe koç yorumu yaz.`,
        profil?.apiKey
      );
      setAiYorum(r.trim());
    } catch (e) {
      setAiYorum(e.message);
    } finally {
      setYukleniyor(false);
    }
  };

  return (
    <div className="px-4 pt-3 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <BarChart3 className="text-emerald-400" /> Analiz
        </h1>
        <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-xl p-1">
          {[7, 14, 30].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setAralikGun(g)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                aralikGun === g ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400'
              }`}
            >
              {g}G
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-center">
          <span className="text-[10px] text-zinc-500 block">Ort. Alınan</span>
          <span className="text-sm font-black text-emerald-400">{ortAlinan} kcal</span>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 text-center">
          <span className="text-[10px] text-zinc-500 block">Son Yağ %</span>
          <span className="text-sm font-black text-purple-300">{sonYag !== null ? `%${sonYag}` : '—'}</span>
        </div>
      </div>

      <div className="bg-zinc-900 border border-emerald-500/30 rounded-3xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-emerald-400 flex items-center gap-1.5">
            <Sparkles size={15} /> AI Koç
          </span>
          <button
            type="button"
            disabled={yukleniyor}
            onClick={yorumla}
            className="px-3 py-1 rounded-xl bg-emerald-500 text-zinc-950 text-[11px] font-extrabold disabled:opacity-60"
          >
            {yukleniyor ? '...' : 'Yorumla'}
          </button>
        </div>
        <p className="text-xs text-zinc-300 whitespace-pre-line">{aiYorum || 'Yorumla butonuna bas.'}</p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-2">
        <span className="text-xs font-extrabold text-zinc-300 flex items-center gap-1.5">
          <TrendingUp size={15} className="text-emerald-400" /> Trend
        </span>
        {gunler.map((g) => (
          <button
            key={g.iso}
            type="button"
            onClick={() => {
              setSeciliTarih(g.iso);
              setAktifSekme('ozet');
            }}
            className="w-full text-left rounded-2xl p-2.5 bg-zinc-950 border border-zinc-800"
          >
            <div className="flex justify-between text-[11px] mb-1">
              <span>
                {formatliTarihBaslik ? formatliTarihBaslik(g.iso) : g.iso}
                {g.ozel ? ` • ${g.ozel}` : ''}
              </span>
              <span className="text-emerald-400 font-extrabold">{g.alinan} kcal</span>
            </div>
            <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400"
                style={{ width: `${Math.min(100, Math.round((g.alinan / maxKcal) * 100))}%` }}
              />
            </div>
          </button>
        ))}
      </div>

      <form onSubmit={kaydet} className="bg-zinc-900 border border-zinc-800 rounded-3xl p-4 space-y-2.5">
        <span className="text-xs font-extrabold text-sky-400 flex items-center gap-1.5">
          <Scale size={15} /> Tartı (Yağ % Opsiyonel)
        </span>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="date"
            value={kiloTarihi}
            onChange={(e) => setKiloTarihi(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs text-white [color-scheme:dark]"
          />
          <input
            type="number"
            step="any"
            placeholder="Kilo"
            value={yeniKilo}
            onChange={(e) => setYeniKilo(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
          />
          <input
            type="number"
            step="any"
            placeholder="Yağ % (ops.)"
            value={yeniYag}
            onChange={(e) => setYeniYag(e.target.value)}
            className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-purple-300"
          />
        </div>
        <button type="submit" className="w-full py-2 rounded-xl bg-sky-500 text-zinc-950 text-xs font-extrabold">
          Kaydet
        </button>
      </form>

      <div className="space-y-1.5">
        {kiloGecmisi.map((k) => (
          <div key={k.tarih} className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-2xl px-3.5 py-2.5">
            <span className="text-xs font-bold">{k.tarih}</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-sky-400">{k.kilo} kg</span>
              {k.yagOrani !== null && k.yagOrani !== undefined && (
                <span className="text-[11px] text-purple-300 bg-purple-500/15 px-2 py-0.5 rounded-full">
                  %{k.yagOrani}
                </span>
              )}
              <button
                type="button"
                aria-label={`${k.tarih} tartı kaydını sil`}
                onClick={() =>
                  setKiloKayitlari((p) => {
                    const c = { ...(p || {}) };
                    delete c[k.tarih];
                    return c;
                  })
                }
                className="text-zinc-600 hover:text-red-400"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}