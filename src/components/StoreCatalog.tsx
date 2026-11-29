import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { getFirebaseClient } from "../lib/firebase";
import FavoriteButton from "./FavoriteButton";
import TrackedLink from "./TrackedLink";
import { storeSeedApps, type StoreSeedApp } from "../data/storeSeed";

type StoreApp = StoreSeedApp & { status?: string; iconUrl?: string; versionCode?: number };

function normalizeApp(id: string, value: Record<string, unknown>): StoreApp {
  const seed = storeSeedApps.find((item) => item.id === id);
  return {
    id, slug: String(value.slug ?? seed?.slug ?? id), name: String(value.name ?? seed?.name ?? "Aplicação Nexauren"),
    summary: String(value.shortDescription ?? value.summary ?? seed?.summary ?? ""),
    description: String(value.description ?? seed?.description ?? ""),
    packageId: String(value.packageId ?? seed?.packageId ?? ""),
    category: String(value.category ?? seed?.category ?? "Android"),
    iconText: String(value.iconText ?? seed?.iconText ?? "N"),
    latestVersion: String(value.latestVersion ?? seed?.latestVersion ?? ""),
    minimumAndroid: String(value.minimumAndroid ?? seed?.minimumAndroid ?? "Android"),
    apkPureUrl: String(value.apkPureUrl ?? seed?.apkPureUrl ?? ""),
    downloadUrl: String(value.downloadUrl ?? ""),
    sortOrder: Number(value.sortOrder ?? seed?.sortOrder ?? 99),
    featured: Boolean(value.featured ?? seed?.featured ?? false),
    status: String(value.status ?? "published"),
    iconUrl: String(value.iconUrl ?? ""),
    versionCode: Number(value.latestVersionCode ?? 0)
  };
}

export default function StoreCatalog() {
  const [apps, setApps] = useState<StoreApp[]>(storeSeedApps);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("Todas");

  useEffect(() => {
    let stop: (() => void) | undefined;
    try {
      const { db } = getFirebaseClient();
      const published = query(collection(db, "storeApps"), where("status", "==", "published"));
      stop = onSnapshot(published, (snapshot) => {
        if (snapshot.empty) {
          setApps(storeSeedApps);
          setLive(false);
        } else {
          const values = snapshot.docs
            .map((item) => normalizeApp(item.id, item.data() as Record<string, unknown>))
            .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
          setApps(values);
          setLive(true);
        }
        setLoading(false);
      }, () => {
        setApps(storeSeedApps);
        setLive(false);
        setLoading(false);
      });
    } catch {
      setApps(storeSeedApps);
      setLive(false);
      setLoading(false);
    }
    return () => stop?.();
  }, []);

  const categories = useMemo(() => ["Todas", ...Array.from(new Set(apps.map((app) => app.category))).sort()], [apps]);
  const visibleApps = useMemo(() => {
    const filtered = filter === "Todas" ? apps : apps.filter((app) => app.category === filter);
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder);
  }, [apps, filter]);

  return (
    <section className="nx-store" aria-label="Catálogo de aplicações Nexauren">
      <div className="nx-store-hero">
        <div className="nx-store-hero-copy">
          <span className="nx-store-kicker"><i /> NEXAUREN / DISTRIBUIÇÃO OFICIAL</span>
          <h1>As tuas aplicações.<br /><span>Num só lugar.</span></h1>
          <p>Descobre as aplicações Android criadas pela Nexauren. Consulta os detalhes e instala a versão mais recente através de uma ligação oficial.</p>
          <div className="nx-store-hero-meta"><span><b>{apps.length.toString().padStart(2, "0")}</b> aplicações no catálogo</span><span><i /> Catálogo atualizado</span></div>
        </div>
        <div className="nx-store-orbit" aria-hidden="true">
          <div className="nx-store-orbit-ring nx-ring-one" /><div className="nx-store-orbit-ring nx-ring-two" />
          <div className="nx-store-orbit-core">N<span>.</span></div>
          <i className="nx-orbit-dot nx-dot-blue" /><i className="nx-orbit-dot nx-dot-teal" /><i className="nx-orbit-dot nx-dot-pink" />
        </div>
      </div>
      <div className="nx-store-toolbar">
        <div><span className="nx-store-eyebrow">CATÁLOGO</span><h2>Explorar aplicações</h2><p>Aplicações próprias da Nexauren, com distribuição direta e através de lojas parceiras.</p></div>
        <span className="nx-store-sync" data-live={live ? "true" : "false"}><i />{live ? "Sincronizado" : "Catálogo inicial"}</span>
      </div>
      <div className="nx-store-filters" aria-label="Filtrar por categoria">
        {categories.map((category) => <button key={category} type="button" className={filter === category ? "is-active" : ""} onClick={() => setFilter(category)} aria-pressed={filter === category}>{category}</button>)}
      </div>
      <div className="nx-store-grid">
        {visibleApps.map((app) => {
          const destination = app.downloadUrl || app.apkPureUrl;
          const direct = Boolean(app.downloadUrl);
          return (
            <article className={"nx-store-card" + (app.featured ? " is-featured" : "")} key={app.id}>
              <div className="nx-store-card-top">
                {app.iconUrl ? <img className="nx-store-icon-image" src={app.iconUrl} alt="" loading="lazy" /> : <div className={"nx-store-app-icon tone-" + (app.sortOrder % 3)}>{app.iconText}</div>}
                <div className="nx-store-status"><i />Disponível</div>
              </div>
              <div className="nx-store-card-copy">
                <span className="nx-store-category">{app.category.toUpperCase()} · ANDROID</span>
                <h3>{app.name}</h3><p>{app.summary}</p>
              </div>
              <div className="nx-store-meta">
                {app.latestVersion ? <span>Versão {app.latestVersion}</span> : <span>Android</span>}
                {app.minimumAndroid && <span>{app.minimumAndroid}</span>}
              </div>
              <div className="nx-store-card-actions">
                <FavoriteButton itemId={"app-" + app.id} title={app.name} kind="app" href={destination || "/apps"} />
                {destination ? <TrackedLink activityId={"open-store-app-" + app.id} activityTitle={"Abriu " + app.name + " na Nexauren Store"} className="nx-store-download" href={destination} aria-label={(direct ? "Baixar " : "Abrir página de ") + app.name}>{direct ? "Baixar APK" : "Obter aplicação"} <span>↗</span></TrackedLink> : <span className="nx-store-coming">A preparar</span>}
              </div>
              <details className="nx-store-details">
                <summary>Detalhes da aplicação <span>＋</span></summary>
                <p>{app.description}</p>
                {app.packageId && <small>Identificador: {app.packageId}</small>}
                {app.apkPureUrl && <a href={app.apkPureUrl} target="_blank" rel="noopener noreferrer">Ver página na APKPure ↗</a>}
              </details>
            </article>
          );
        })}
      </div>
      <div className="nx-store-footnote" role="note"><span>i</span><p><b>Antes de instalar:</b> verifica a versão, a origem do ficheiro e os requisitos Android. As ligações diretas só aparecem depois de uma versão ser publicada no catálogo.</p></div>
      <div className="nx-store-admin-link"><div><b>Uma plataforma própria, construída passo a passo.</b><span>As aplicações e respetivas versões são geridas num painel administrativo separado.</span></div><a href="/about">Conhecer a Nexauren ↗</a></div>
      {loading && <span className="nx-store-loading" aria-live="polite">A verificar atualizações do catálogo…</span>}
    </section>
  );
}
