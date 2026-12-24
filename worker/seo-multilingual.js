import activeTools from "../data/activeTools.json" with { type: "json" };
import es from "../public/translations/es.json" with { type: "json" };
import fr from "../public/translations/fr.json" with { type: "json" };
import de from "../public/translations/de.json" with { type: "json" };

const dictionaries={es,fr,de};
const localeWords={
 es:{online:"online",free:"gratis",tools:"herramientas online gratis",category:"herramientas",browse:"Explora herramientas para completar tareas digitales directamente en tu navegador."},
 fr:{online:"en ligne",free:"gratuit",tools:"outils en ligne gratuits",category:"outils",browse:"Découvrez des outils pour effectuer vos tâches numériques directement dans votre navigateur."},
 de:{online:"online",free:"kostenlos",tools:"kostenlose Online-Tools",category:"Tools",browse:"Nutze praktische Werkzeuge für digitale Aufgaben direkt in deinem Browser."}
};
const titleFor=(name,lang)=>{
 const suffix=" | Nexauren";
 const removeEnding={
  es:/\s+(?:online\s+gratis|gratis\s+online|gratis)$/i,
  fr:/\s+(?:en\s+ligne(?:\s+gratuit(?:e)?)?|gratuit(?:e)?\s+en\s+ligne)$/i,
  de:/\s+(?:online\s+kostenlos|kostenlos\s+online|kostenlos)$/i
 };
 let base=String(name||"").replace(removeEnding[lang]||/$^/,"").trim()||String(name||"").trim();
 const max=60-suffix.length;
 if(base.length>max){
  const segment=base.slice(0,max+1);
  const boundary=segment.lastIndexOf(" ");
  base=segment.slice(0,boundary>0?boundary:max).trim();
 }
 return base+suffix;
};
const descriptionFor=(description,lang)=>{
 const suffix={
  es:" Utiliza esta herramienta en tu navegador, sin instalar programas. Revisa el resultado antes de continuar.",
  fr:" Utilisez cet outil dans votre navigateur, sans installer de logiciel. Vérifiez le résultat avant de continuer.",
  de:" Nutze das Tool direkt im Browser, ohne Software zu installieren. Prüfe das Ergebnis vor der Verwendung."
 }[lang]||"";
 let value=String(description||"").replace(/\s+/g," ").trim();
 if(value.length<70)value=(value+suffix).trim();
 if(value.length>160){
  const segment=value.slice(0,157);
  const boundary=segment.lastIndexOf(" ");
  value=segment.slice(0,boundary>0?boundary:157).replace(/[.,;:!?]+$/,"")+".";
 }
 return value;
};
const directory={
 es:{title:"107 herramientas online gratis | Nexauren",h1:"Herramientas online gratis",description:"Usa 107 herramientas gratuitas para QR, PDF, imágenes, audio, texto, programación y cálculos. Busca por tarea o explora las categorías."},
 fr:{title:"107 outils en ligne gratuits | Nexauren",h1:"Outils en ligne gratuits",description:"Utilisez 107 outils gratuits pour PDF, images, QR codes, audio, texte, développement et calculs. Recherchez une tâche ou parcourez les catégories."},
 de:{title:"107 kostenlose Online-Tools | Nexauren",h1:"Kostenlose Online-Tools",description:"Nutze 107 kostenlose Tools für PDF, Bilder, QR-Codes, Audio, Text, Entwicklung und Berechnungen. Suche nach einer Aufgabe oder Kategorie."}
};
const priorityToolCopy={
 es:{
  "qr-code-scanner":{primary:"lector de códigos QR online",secondary:["leer código QR con cámara","escanear QR desde una imagen","lector QR gratis"],title:"Lector de códigos QR | Nexauren",h1:"Lector de códigos QR online",description:"Escanea códigos QR con la cámara o una imagen guardada. Consulta el enlace o texto detectado y copia el resultado antes de abrir el destino."},
  "qr-code-generator":{primary:"generador de códigos QR gratis",secondary:["crear código QR online","generar QR para un enlace","crear código QR para texto"],title:"Generador de códigos QR | Nexauren",h1:"Generador de códigos QR gratis",description:"Crea códigos QR para enlaces, texto, correo y teléfonos. Previsualiza el código y descarga la imagen PNG para compartirla o imprimirla."},
  "image-compressor":{primary:"compresor de imágenes online",secondary:["comprimir imágenes JPG","comprimir PNG y WebP","reducir tamaño de imagen"],title:"Compresor de imágenes | Nexauren",h1:"Compresor de imágenes online",description:"Reduce imágenes JPG, PNG, WebP, AVIF y HEIC en tu navegador. Elige el formato de salida y comprueba el resultado antes de descargar."},
  "pdf-remove-pages":{primary:"eliminar páginas de PDF",secondary:["quitar páginas de un PDF","borrar páginas PDF online","eliminar páginas seleccionadas"],title:"Eliminar páginas de PDF | Nexauren",h1:"Eliminar páginas de PDF online",description:"Elimina páginas concretas de un PDF y conserva las que necesitas. Revisa la selección y descarga un nuevo documento sin modificar el original."},
  "date-difference":{primary:"calculadora de diferencia entre fechas",secondary:["días entre dos fechas","calcular intervalo de fechas","duración entre fechas"],title:"Diferencia entre fechas | Nexauren",h1:"Calculadora de diferencia entre fechas",description:"Calcula cuántos días y semanas hay entre dos fechas. Introduce las fechas de inicio y fin para consultar el intervalo exacto."}
 },
 fr:{
  "qr-code-scanner":{primary:"lecteur de QR code en ligne",secondary:["lire un QR code avec la caméra","scanner un QR code depuis une image","lecteur QR gratuit"],title:"Lecteur de QR code | Nexauren",h1:"Lecteur de QR code en ligne",description:"Scannez un QR code avec la caméra ou une image enregistrée. Consultez le lien ou le texte détecté, puis copiez le résultat avant ouverture."},
  "qr-code-generator":{primary:"générateur de QR code gratuit",secondary:["créer un QR code en ligne","QR code pour un lien","QR code pour du texte"],title:"Générateur de QR code | Nexauren",h1:"Générateur de QR code gratuit",description:"Créez des QR codes pour des liens, du texte, des e-mails ou des numéros de téléphone. Prévisualisez le code et téléchargez l’image PNG."},
  "image-compressor":{primary:"compresseur d’images en ligne",secondary:["compresser une image JPG","compresser PNG et WebP","réduire la taille d’une image"],title:"Compresseur d’images | Nexauren",h1:"Compresseur d’images en ligne",description:"Réduisez des images JPG, PNG, WebP, AVIF et HEIC dans votre navigateur. Choisissez le format de sortie et vérifiez le résultat avant le téléchargement."},
  "pdf-remove-pages":{primary:"supprimer des pages PDF",secondary:["retirer des pages d’un PDF","effacer des pages PDF en ligne","supprimer des pages sélectionnées"],title:"Supprimer des pages PDF | Nexauren",h1:"Supprimer des pages PDF en ligne",description:"Supprimez les pages inutiles d’un PDF et gardez celles dont vous avez besoin. Vérifiez votre sélection et téléchargez un nouveau fichier."},
  "date-difference":{primary:"calculer la différence entre deux dates",secondary:["nombre de jours entre deux dates","calculer un intervalle de dates","durée entre deux dates"],title:"Différence entre deux dates | Nexauren",h1:"Calculateur de différence entre dates",description:"Calculez le nombre de jours et de semaines entre deux dates. Saisissez les dates de début et de fin pour obtenir l’intervalle exact."}
 },
 de:{
  "qr-code-scanner":{primary:"QR-Code-Scanner online",secondary:["QR-Code mit Kamera scannen","QR-Code aus einem Bild lesen","kostenloser QR-Code-Reader"],title:"QR-Code-Scanner | Nexauren",h1:"QR-Code-Scanner online",description:"Scanne QR-Codes mit der Kamera oder einem gespeicherten Bild. Prüfe den erkannten Link oder Text und kopiere das Ergebnis vor dem Öffnen."},
  "qr-code-generator":{primary:"QR-Code-Generator kostenlos",secondary:["QR-Code online erstellen","QR-Code für einen Link","QR-Code für Text erstellen"],title:"QR-Code-Generator | Nexauren",h1:"Kostenloser QR-Code-Generator",description:"Erstelle QR-Codes für Links, Text, E-Mail-Adressen und Telefonnummern. Prüfe die Vorschau und lade den Code als PNG herunter."},
  "image-compressor":{primary:"Bilder online komprimieren",secondary:["JPG-Bild komprimieren","PNG und WebP komprimieren","Bildgröße reduzieren"],title:"Bildkompressor | Nexauren",h1:"Bilder online komprimieren",description:"Verkleinere JPG-, PNG-, WebP-, AVIF- und HEIC-Bilder direkt im Browser. Wähle das Ausgabeformat und prüfe das Ergebnis vor dem Download."},
  "pdf-remove-pages":{primary:"PDF-Seiten entfernen",secondary:["Seiten aus PDF löschen","PDF-Seiten online entfernen","ausgewählte PDF-Seiten löschen"],title:"PDF-Seiten entfernen | Nexauren",h1:"PDF-Seiten online entfernen",description:"Entferne einzelne Seiten aus einer PDF-Datei und behalte den gewünschten Inhalt. Prüfe die Auswahl und lade ein neues Dokument herunter."},
  "date-difference":{primary:"Datumsdifferenz berechnen",secondary:["Tage zwischen zwei Daten","Datumsintervall berechnen","Dauer zwischen zwei Daten"],title:"Datumsdifferenz berechnen | Nexauren",h1:"Datumsdifferenz berechnen",description:"Berechne die Anzahl der Tage und Wochen zwischen zwei Daten. Gib Start- und Enddatum ein, um den genauen Zeitraum zu sehen."}
 }
};
const tools={},categories={};
for(const locale of Object.keys(dictionaries)){
 const dict=dictionaries[locale],words=localeWords[locale];
 for(const category of activeTools.categories){
  const name=dict[category.name]||category.name_en||category.name;
  const description=dict[category.description]||category.description_en||category.description;
  const base=name.toLowerCase();
  categories[category.id]??={};
  const metaDescription=descriptionFor(description,locale);
  categories[category.id][locale]={
   primary:base+" "+words.online,
   secondary:[base+" "+words.free,words.category+" "+base],
   title:titleFor(name,locale),
   h1:name,
   description:metaDescription,
   intro:metaDescription
  };
 }
 for(const tool of activeTools.tools){
  const name=dict[tool.name]||tool.name_en||tool.name;
  const description=dict[tool.description]||tool.description_en||tool.description;
  const base=name.toLowerCase();
  tools[tool.id]??={};
  const priority=priorityToolCopy[locale]?.[tool.id]||{};
  const metaDescription=descriptionFor(priority.description||description,locale);
  tools[tool.id][locale]={
   primary:priority.primary||base+" "+words.online,
   secondary:priority.secondary||[base+" "+words.free,locale==="es"?"usar "+base:locale==="fr"?"utiliser "+base:""+base+" verwenden"],
   title:priority.title||titleFor(name,locale),
   h1:priority.h1||name,
   description:metaDescription,
   intro:metaDescription
  };
 }
}
export const MULTILINGUAL_SEO={
 directories:directory,
 categories,
 tools
};
