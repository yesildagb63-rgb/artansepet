"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { api, getUser, tl, type Bag, type Order, type User } from "@/lib/api";

const DISCOUNTS = [
  { key: "none", label: "İndirim yok" },
  { key: "fixed", label: "Sabit indirim" },
  { key: "lastHour", label: "Son saat ek indirim" },
  { key: "weekend", label: "Hafta sonu indirimi" },
];

const input =
  "mt-1 w-full rounded-xl border border-line bg-white px-4 py-2.5 outline-none transition focus:border-leaf-500 focus:ring-4 focus:ring-leaf-100";

export default function IsletmePage() {
  return <AppShell role="business">{() => <Panel />}</AppShell>;
}

function Panel() {
  const [me, setMe] = useState<User | null>(null);
  const [bags, setBags] = useState<Bag[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fail = (e: unknown) => {
    if (!getUser()) location.href = "/";
    setNotice(null);
    setError(e instanceof Error ? e.message : "Bir hata oluştu");
  };

  const load = useCallback(async () => {
    try {
      const [u, b, o] = await Promise.all([
        api<User>("/me"),
        api<Bag[]>("/my-bags"),
        api<Order[]>("/orders"),
      ]);
      setMe(u);
      setBags(b);
      setOrders(o);
    } catch (e) {
      fail(e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function success(message: string) {
    setError(null);
    setNotice(message);
    await load();
  }

  async function markReady(o: Order) {
    try {
      await api(`/orders/${o.id}/ready`, { method: "POST" });
      await success(`${o.customerName} adlı müşteriye "paketin hazır" bildirimi gitti.`);
    } catch (e) {
      fail(e);
    }
  }

  async function pickup(o: Order, code: string) {
    try {
      await api(`/orders/${o.id}/pickup`, { method: "POST", body: { code } });
      await success("Teslim tamamlandı. Bir paket daha israftan kurtuldu! 🌱");
    } catch (e) {
      fail(e);
    }
  }

  const hazirlanacak = orders.filter((o) => o.state === "Odendi");
  const teslimBekleyen = orders.filter((o) => o.state === "Teslime Hazir");
  const gecmis = orders.filter((o) => !o.open);
  const satistaki = bags.filter((b) => !b.expired && b.quantity > 0).length;
  const kurtarilan = orders.filter((o) => o.state === "Teslim Alindi").length;
  
  return (
    <>
      <h1 className="text-3xl font-extrabold">{me?.name ?? "İşletme paneli"}</h1>
      <p className="mt-1 text-muted">Gün sonu ürünlerini pakete dönüştür, siparişleri buradan yönet.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Takipçi" value={me?.followerCount ?? 0} />
        <Stat label="Satıştaki paket" value={satistaki} />
        <Stat label="Bekleyen sipariş" value={hazirlanacak.length + teslimBekleyen.length} accent />
        <Stat label="İsraftan kurtarılan" value={kurtarilan} />
      </div>

      {notice && (
        <p className="mt-6 rounded-xl border border-leaf-200 bg-leaf-50 px-4 py-3 text-sm font-medium text-leaf-700">
          {notice}
        </p>
      )}
      {error && (
        <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <PublishForm onDone={success} onError={fail} />

        <section className="space-y-6">
          <OrderGroup title="Hazırlanacak" empty="Hazırlanacak sipariş yok." orders={hazirlanacak}>
            {(o) => (
              <button
                onClick={() => markReady(o)}
                className="rounded-xl bg-leaf-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-leaf-700"
              >
                Hazır
              </button>
            )}
          </OrderGroup>

          <OrderGroup
            title="Teslim bekleyen"
            empty="Teslim bekleyen sipariş yok."
            orders={teslimBekleyen}
            hint="Müşterinin söylediği 6 haneli kodu girin."
          >
            {(o) => <PickupForm onSubmit={(code) => pickup(o, code)} />}
          </OrderGroup>

          {gecmis.length > 0 && (
            <div>
              <h2 className="text-lg font-bold">Geçmiş ({gecmis.length})</h2>
              <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {gecmis.map((o) => (
                  <div key={o.id} className="flex justify-between gap-3 p-3 text-sm">
                    <span>
                      {o.customerName} · {o.bagTitle}
                    </span>
                    <span className="text-muted">{o.state.replace("Alindi", "alındı").replace("Iptal", "İptal")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-bold">Paketlerim</h2>
        {bags.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-line bg-white p-6 text-center text-sm text-muted">
            Henüz paket yayınlamadınız.
          </p>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {bags.map((b) => (
              <MyBag key={b.id} bag={b} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ${accent ? "bg-sun-100" : "border border-line bg-white"}`}>
      <div className={`text-3xl font-extrabold ${accent ? "text-sun-700" : "text-leaf-700"}`}>{value}</div>
      <div className="text-sm text-muted">{label}</div>
    </div>
  );
}

function PublishForm({
  onDone,
  onError,
}: {
  onDone: (message: string) => Promise<void>;
  onError: (e: unknown) => void;
}) {
  const [f, setF] = useState({ price: "150", quantity: "5", hours: "3", discount: "fixed", rate: "40", extraRate: "20" });
  const [busy, setBusy] = useState(false);

  const price = Number(f.price.replace(",", ".")) || 0;
  const rate = Number(f.rate) || 0;
  const extra = Number(f.extraRate) || 0;
  const indirimli = price * (1 - rate / 100);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const bag = await api<Bag>("/bags", {
        method: "POST",
        body: {
          price,
          quantity: Number(f.quantity),
          hours: Number(f.hours),
          discount: f.discount,
          rate,
          extraRate: extra,
        },
      });
      await onDone(`"${bag.title}" yayınlandı, takipçilere bildirim gitti.`);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="h-fit rounded-3xl border border-line bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold">Yeni sürpriz paket</h2>
      <p className="text-sm text-muted">Paket başlığı ve etiketleri işletme türünüze göre otomatik eklenir.</p>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <label className="text-sm font-medium">
          Fiyat (₺)
          <input className={input} type="number" min="1" step="0.01" value={f.price}
            onChange={(e) => setF({ ...f, price: e.target.value })} required />
        </label>
        <label className="text-sm font-medium">
          Adet
          <input className={input} type="number" min="1" max="100" value={f.quantity}
            onChange={(e) => setF({ ...f, quantity: e.target.value })} required />
        </label>
        <label className="text-sm font-medium">
          Süre (saat)
          <input className={input} type="number" min="1" max="12" value={f.hours}
            onChange={(e) => setF({ ...f, hours: e.target.value })} required />
        </label>
      </div>

      <label className="mt-3 block text-sm font-medium">
        İndirim türü
        <select className={input} value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })}>
          {DISCOUNTS.map((d) => (
            <option key={d.key} value={d.key}>
              {d.label}
            </option>
          ))}
        </select>
      </label>

      {f.discount !== "none" && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">
            {f.discount === "lastHour" ? "Temel indirim (%)" : "İndirim (%)"}
            <input className={input} type="number" min="0" max="90" value={f.rate}
              onChange={(e) => setF({ ...f, rate: e.target.value })} />
          </label>
          {f.discount === "lastHour" && (
            <label className="text-sm font-medium">
              Son saatte ek (%)
              <input className={input} type="number" min="0" max="90" value={f.extraRate}
                onChange={(e) => setF({ ...f, extraRate: e.target.value })} />
            </label>
          )}
        </div>
      )}

      {/* Canli onizleme: musteri hangi fiyati gorecek? */}
      <div className="mt-4 rounded-2xl bg-leaf-50 p-4 text-sm">
        <div className="text-muted">Müşterinin göreceği fiyat</div>
        {f.discount === "none" && <div className="text-2xl font-extrabold text-leaf-700">{tl(price)}</div>}
        {f.discount === "fixed" && <div className="text-2xl font-extrabold text-leaf-700">{tl(indirimli)}</div>}
        {f.discount === "lastHour" && (
          <>
            <div className="text-2xl font-extrabold text-leaf-700">{tl(indirimli)}</div>
            <div className="text-muted">Son 1 saatte: {tl(price * (1 - (rate + extra) / 100))}</div>
          </>
        )}
        {f.discount === "weekend" && (
          <>
            <div className="text-2xl font-extrabold text-leaf-700">Hafta sonu {tl(indirimli)}</div>
            <div className="text-muted">Hafta içi: {tl(price)}</div>
          </>
        )}
      </div>

      <button
        disabled={busy}
        className="mt-5 w-full rounded-xl bg-leaf-600 py-3 font-semibold text-white shadow-lg shadow-leaf-600/20 transition hover:bg-leaf-700 disabled:opacity-60"
      >
        {busy ? "Yayınlanıyor..." : "Paketi yayınla"}
      </button>
    </form>
  );
}

function OrderGroup({
  title,
  empty,
  orders,
  hint,
  children,
}: {
  title: string;
  empty: string;
  orders: Order[];
  hint?: string;
  children: (o: Order) => React.ReactNode;
}) {
  return (
    <div>
      <h2 className="text-lg font-bold">
        {title} ({orders.length})
      </h2>
      {hint && orders.length > 0 && <p className="text-sm text-muted">{hint}</p>}
      <div className="mt-3 space-y-3">
        {orders.length === 0 ? (
          <p className="text-sm text-muted">{empty}</p>
        ) : (
          orders.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
              <div>
                <div className="font-semibold">{o.customerName}</div>
                <div className="text-sm text-muted">
                  {o.bagTitle} · {tl(o.price)} · {o.createdAt}
                </div>
              </div>
              {children(o)}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function PickupForm({ onSubmit }: { onSubmit: (code: string) => void }) {
  const [code, setCode] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(code);
        setCode("");
      }}
      className="flex gap-2"
    >
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        inputMode="numeric"
        placeholder="6 haneli kod"
        required
        minLength={6}
        className="w-32 rounded-xl border border-line px-3 py-2 text-center font-mono tracking-widest outline-none focus:border-leaf-500 focus:ring-4 focus:ring-leaf-100"
      />
      <button className="rounded-xl bg-leaf-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-leaf-700">
        Teslim et
      </button>
    </form>
  );
}

function MyBag({ bag: b }: { bag: Bag }) {
  const durum = b.expired ? "Süresi geçti" : b.quantity === 0 ? "Tükendi" : "Satışta";
  const renk = b.expired
    ? "bg-gray-100 text-gray-600"
    : b.quantity === 0
      ? "bg-sun-100 text-sun-700"
      : "bg-leaf-100 text-leaf-700";
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="font-semibold">{b.title}</div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${renk}`}>{durum}</span>
      </div>
      <div className="mt-1 text-sm text-muted">
        {tl(b.currentPrice)} <span className="line-through">{tl(b.originalPrice)}</span> · {b.pickupStart}–{b.pickupEnd}
      </div>
      <div className="mt-3 h-2 rounded-full bg-leaf-50">
        <div className="h-2 rounded-full bg-leaf-500" style={{ width: `${(b.quantity / b.initialQuantity) * 100}%` }} />
      </div>
      <div className="mt-1 text-xs text-muted">
        Kalan {b.quantity}/{b.initialQuantity}
      </div>
    </div>
  );
}