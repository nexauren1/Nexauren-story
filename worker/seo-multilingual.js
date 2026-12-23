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
const titleFor=(name,lang)=>lang==="es"?name+" online gratis | Nexauren":lang==="fr"?name+" en ligne | Nexauren":name+" online kostenlos | Nexauren";
const directory={
 es:{title:"107 herramientas online gratis | Nexauren",h1:"Herramientas online gratis",description:"Encuentra herramientas gratuitas para PDF, imágenes, códigos QR, audio, texto, programación, colores, fechas y cálculos. Busca por tarea o explora las categorías."},
 fr:{title:"107 outils en ligne gratuits | Nexauren",h1:"Outils en ligne gratuits",description:"Trouvez des outils gratuits pour PDF, images, codes QR, audio, texte, programmation, couleurs, dates et calculs. Recherchez une tâche ou parcourez les catégories."},
 de:{title:"107 kostenlose Online-Tools | Nexauren",h1:"Kostenlose Online-Tools",description:"Finde kostenlose Tools für PDF, Bilder, QR-Codes, Audio, Text, Entwicklung, Farben, Datumsangaben und Berechnungen. Suche nach Aufgabe oder Kategorie."}
};
const tools={},categories={};
for(const locale of Object.keys(dictionaries)){
 const dict=dictionaries[locale],words=localeWords[locale];
 for(const category of activeTools.categories){
  const name=dict[category.name]||category.name_en||category.name;
  const description=dict[category.description]||category.description_en||category.description;
  const base=name.toLowerCase();
  categories[category.id]??={};
  categories[category.id][locale]={
   primary:base+" "+words.online,
   secondary:[base+" "+words.free,words.category+" "+base],
   title:titleFor(name,locale),
   h1:name,
   description,
   intro:description
  };
 }
 for(const tool of activeTools.tools){
  const name=dict[tool.name]||tool.name_en||tool.name;
  const description=dict[tool.description]||tool.description_en||tool.description;
  const base=name.toLowerCase();
  tools[tool.id]??={};
  tools[tool.id][locale]={
   primary:base+" "+words.online,
   secondary:[base+" "+words.free,locale==="es"?"usar "+base:locale==="fr"?"utiliser "+base:""+base+" verwenden"],
   title:titleFor(name,locale),
   h1:name,
   description,
   intro:description
  };
 }
}
export const MULTILINGUAL_SEO={
 directories:directory,
 categories,
 tools
};
