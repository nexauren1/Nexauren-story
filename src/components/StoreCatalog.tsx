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
    id,
    slug: String(value.slug ?? seed?.slug ?? id),
    name: String(value.name ?? seed?.name ?? "Aplicação Nexauren"),
    summary: String(value.shortDescription ?? value.summary ?? seed?.summary ?? ""),
    description: String(value.description ?? seed?.description ?? ""),
    packageId: String(value.packageId ?? seed?.packageId ?? ""),
    category: String(value.category ?? seed?.category ?? "Android"),
    iconText: String(value.iconText ?? seed?.iconText ?? "N"),
    latestVersion: String(value.latestVersion ?? seed?.latestVersion ?? ""),
    minimumAndroid: String(value.minimumAndroid ?? seed?.minimumAndroid ?? "Android"),
    downloadUrl: String(value.downloadUrl ?? ""),
    sortOrder: Number(value.sortOrder ?? seed?.sortOrder ?? 99),
    featured: Boolean(value.featured ?? seed?.featured ?? false),
    status: String(value.status ?? "published"),
    iconUrl: String(value.iconUrl ?? ""),
    versionCode: Number(value.latestVersionCode ?? 0)
  };
}

/**
 * Only accept direct APK files controlled by Nexauren's own domain,
 * the Nexauren GitHub account's release assets, or Firebase Storage.
 * Store cards never fall back to third-party app-store pages.
 */
function getNexaurenDownloadUrl(rawUrl: string): string {
  if (!rawUrl.trim()) return "";
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.toLowerCase();
    const path = url.pathname.toLowerCase();
    const ownDomain = host === "nexaurenstory.com" || host === "www.nexaurenstory.com";
    const githubRelease = host === "github.com"
      && url.pathname.split("/").filter(Boolean)[0]?.toLowerCase() === "nexauren1"
      && path.includes("/releases/download/");
    const firebaseStorage = host === "firebasestorage.googleapis.com"
      || host.endsWith(".firebasestorage.app")
      || host.endsWith(".appspot.com");
    const blockedStore = host === "apkpure.com" || host.endsWith(".apkpure.com");
    if (url.protocol !== "https:" || blockedStore || !(ownDomain || githubRelease || firebaseStorage)) return "";
    if (!path.endsWith(".apk")) return "";
    return url.toString();
  } catch {
    return "";
  }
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

  const categories = useMemo(
    () => ["Todas", ...Array.from(new Set(apps.map((app) => app.category))).sort()],
    [apps]
  );
  const visibleApps = useMemo(() => {
    const filtered = filter === "Todas" ? apps : apps.filter((app) => app.category === filter);
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured) || a.sortOrder - b.sortOrder);
  }, [apps, filter]);

  const availableCount = apps.filter((app) => getNexaurenDownloadUrl(app.downloadUrl)).length;

  return (
    <section className="nx-store" aria-label="Nexauren Store — loja oficial de aplicações">
      <section className="nx-store-hero">
        <div className="nx-store-hero-copy">
          <span className="nx-store-kicker"><i /> LOJA OFICIAL NEXAUREN</span>
          <h1>As nossas aplicações.<br /><span>Na nossa própria loja.</span></h1>
          <p>
            Descobre aplicações criadas pela Nexauren, consulta as suas informações
            e instala atualizações diretamente a partir desta plataforma.
          </p>
          <div className="nx-store-hero-meta">
            <span><b>{apps.length.toString().padStart(2, "0")}</b> aplicações no catálogo</span>
            <span><b>{availableCount.toString().padStart(2, "0")}</b> com APK direto disponível</span>
          </div>
        </div>
        <div className="nx-store-hero-art" aria-hidden="true">
          <div className="nx-store-art-glow" />
          <div className="nx-store-art-window">
            <div className="nx-store-art-top"><i /><i /><i /><span>NEXAUREN STORE</span></div>
            <div className="nx-store-art-apps">
              <b className="nx-art-app nx-art-blue">N</b>
              <b className="nx-art-app nx-art-teal">PDF</b>
              <b className="nx-art-app nx-art-pink">QR</b>
            </div>
            <div className="nx-store-art-line nx-store-art-line-wide" />
            <div className="nx-store-art-line" />
            <div className="nx-store-art-download"><span>Distribuição própria</span><b>✓</b></div>
          </div>
          <span className="nx-store-art-spark nx-spark-one">✦</span>
          <span className="nx-store-art-spark nx-spark-two">✧</span>
        </div>
      </section>

      <div className="nx-store-toolbar">
        <div>
          <span className="nx-store-eyebrow">CATÁLOGO OFICIAL</span>
          <h2>Explorar aplicações</h2>
          <p>Aplicações Android desenvolvidas e distribuídas pela Nexauren.</p>
        </div>
        <span className="nx-store-sync" data-live={live ? "true" : "false"}>
          <i />{live ? "Catálogo sincronizado" : "Catálogo da Nexauren"}
        </span>
      </div>

      <div className="nx-store-filters" aria-label="Filtrar aplicações por categoria">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            className={filter === category ? "is-active" : ""}
            onClick={() => setFilter(category)}
            aria-pressed={filter === category}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="nx-store-grid">
        {visibleApps.map((app) => {
          const downloadUrl = getNexaurenDownloadUrl(app.downloadUrl);
          const available = Boolean(downloadUrl);
          return (
            <article className={"nx-store-card" + (app.featured ? " is-featured" : "")} id={app.slug} key={app.id}>
              <div className="nx-store-card-top">
                {app.iconUrl
                  ? <img className="nx-store-icon-image" src={app.iconUrl} alt="" loading="lazy" />
                  : <div className={"nx-store-app-icon nx-store-icon-" + (app.sortOrder % 3)}>{app.iconText}</div>}
                <span className={"nx-store-status" + (available ? " is-available" : " is-preparing")}>
                  <i />{available ? "Disponível nesta loja" : "Em preparação"}
                </span>
              </div>

              <div className="nx-store-card-copy">
                <span className="nx-store-category">{app.category.toUpperCase()} <i /> ANDROID</span>
                <h3><a className="nx-store-product-link" href={"/apps/" + app.slug}>{app.name}</a></h3>
                <p>{app.summary}</p>
                <a className="nx-store-detail-link" href={"/apps/" + app.slug}>Ver página da aplicação <span>↗</span></a>
              </div>

              <div className="nx-store-meta">
                {app.latestVersion && <span>Versão {app.latestVersion}</span>}
                {app.minimumAndroid && app.minimumAndroid !== "Android" && <span>{app.minimumAndroid}</span>}
                {!app.latestVersion && <span>Versão a anunciar</span>}
              </div>

              <div className="nx-store-card-actions">
                <FavoriteButton itemId={"app-" + app.id} title={app.name} kind="app" href={"/apps/" + app.slug} />
                {available
                  ? <TrackedLink
                      activityId={"download-store-app-" + app.id}
                      activityTitle={"Descarregou " + app.name + " da Nexauren Store"}
                      className="nx-store-download"
                      href={downloadUrl}
                      aria-label={"Descarregar " + app.name + " da Nexauren Store"}
                    >Descarregar APK <span>↓</span></TrackedLink>
                  : <span className="nx-store-coming" aria-label="O APK ainda não está publicado nesta loja">Em breve</span>}
              </div>

              <details className="nx-store-details">
                <summary>Informações da aplicação <span>＋</span></summary>
                <p>{app.description}</p>
                {app.packageId && <small>Identificador Android: {app.packageId}</small>}
                {available && <small className="nx-store-source-note">Ficheiro publicado para distribuição direta pela Nexauren.</small>}
              </details>
            </article>
          );
        })}
      </div>

      <div className="nx-store-footnote" role="note">
        <span>i</span>
        <p>
          <b>Instalação segura:</b> os botões de download só aparecem quando existe um ficheiro APK
          direto publicado para esta loja. Não encaminhamos para páginas de outras lojas.
        </p>
      </div>

      <div className="nx-store-admin-link">
        <div>
          <b>Uma loja, controlada pela Nexauren.</b>
          <span>O catálogo, as versões e a publicação são geridos no Nexauren Admin, um aplicativo próprio em Flutter.</span>
        </div>
        <span className="nx-store-admin-mark">N</span>
      </div>

      {loading && <span className="nx-store-loading" aria-live="polite">A sincronizar o catálogo…</span>}
    </section>
  );
}
