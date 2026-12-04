import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider,
  sendEmailVerification, reload, signOut, getIdToken
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
  apiKey:"AIzaSyAU6DuEDfUhXXIZCtpGXdlO1k_SGi1KkJw",
  authDomain:"nexaurenstory.com",
  projectId:"nexauren-story-e8327",
  storageBucket:"nexauren-story-e8327.firebasestorage.app",
  messagingSenderId:"311732324848",
  appId:"1:311732324848:web:3f8e90385d7381f8df3535"
};
const firebaseApp=getApps().length?getApp():initializeApp(firebaseConfig);
const auth=getAuth(firebaseApp);
const googleProvider=new GoogleAuthProvider();

const DISCOVER_LANGUAGES = {
  en:"English",pt:"Português",es:"Español",fr:"Français",de:"Deutsch",
  sw:"Kiswahili",ar:"العربية",hi:"हिन्दी",zh:"中文",ja:"日本語"
};
const DISCOVER_LOCALES = {
  en:"en-US",pt:"pt-PT",es:"es-ES",fr:"fr-FR",de:"de-DE",
  sw:"sw-KE",ar:"ar-SA",hi:"hi-IN",zh:"zh-CN",ja:"ja-JP"
};
const DISCOVER_UI = {
  es:{
    "Home":"Inicio","Explore":"Explorar","Create":"Crear","Discover":"Descubrir",
    "Popular":"Populares","Recent":"Recientes","Featured":"Destacados","Creators":"Creadores",
    "Join the community!":"¡Únete a la comunidad!","Follow creators, discuss projects and discover more.":"Sigue a creadores, comenta proyectos y descubre más.","Join":"Unirse",
    "Search projects, creators, categories…":"Buscar proyectos, creadores y categorías…","Search Discover":"Buscar en Discover",
    "Creator Studio":"Estudio del creador","Manage your public presence and discoveries.":"Gestiona tu presencia pública y tus proyectos.","View public profile":"Ver perfil público","Sign out":"Cerrar sesión",
    "Overview":"Resumen","Public profile":"Perfil público","+ Create discovery":"+ Crear proyecto","Welcome, ":"Te damos la bienvenida, ",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"Tu perfil está listo. Publica un producto, proyecto, servicio o trabajo creativo.",
    "Total discoveries":"Proyectos totales","Published":"Publicados","In review":"En revisión","Total views":"Visualizaciones","Outbound clicks":"Clics externos","Favorites":"Favoritos","Comments":"Comentarios",
    "Last 30 days":"Últimos 30 días","Top performing discoveries":"Proyectos destacados","Your creator toolbox":"Herramientas del creador",
    "Image quality and format":"Calidad y formato de imagen","No performance data yet":"Aún no hay datos de rendimiento",
    "The performance data will appear after visitors open your projects.":"Los datos aparecerán cuando las personas visiten tus proyectos.",
    "Share profile":"Compartir perfil","Copy profile link":"Copiar enlace del perfil","Profile link copied":"Enlace del perfil copiado",
    "Creator profile":"Perfil del creador","No published discoveries yet":"Aún no hay proyectos publicados"
  },
  fr:{
    "Home":"Accueil","Explore":"Explorer","Create":"Créer","Discover":"Découvrir",
    "Popular":"Populaires","Recent":"Récents","Featured":"À la une","Creators":"Créateurs",
    "Join the community!":"Rejoignez la communauté !","Follow creators, discuss projects and discover more.":"Suivez des créateurs, échangez sur les projets et découvrez davantage.","Join":"Rejoindre",
    "Search projects, creators, categories…":"Rechercher des projets, créateurs et catégories…","Search Discover":"Rechercher dans Discover",
    "Creator Studio":"Espace créateur","Manage your public presence and discoveries.":"Gérez votre présence publique et vos découvertes.","View public profile":"Voir le profil public","Sign out":"Se déconnecter",
    "Overview":"Vue d’ensemble","Public profile":"Profil public","+ Create discovery":"+ Créer une découverte","Welcome, ":"Bienvenue, ",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"Votre profil est prêt. Présentez un produit, un projet, un service ou une création.",
    "Total discoveries":"Total des découvertes","Published":"Publiés","In review":"En vérification","Total views":"Vues","Outbound clicks":"Clics sortants","Favorites":"Favoris","Comments":"Commentaires",
    "Last 30 days":"30 derniers jours","Top performing discoveries":"Découvertes les plus performantes","Your creator toolbox":"Boîte à outils du créateur",
    "Image quality and format":"Qualité et format de l’image","No performance data yet":"Pas encore de données de performance",
    "The performance data will appear after visitors open your projects.":"Les données apparaîtront lorsque les visiteurs consulteront vos projets.",
    "Share profile":"Partager le profil","Copy profile link":"Copier le lien du profil","Profile link copied":"Lien du profil copié",
    "Creator profile":"Profil créateur","No published discoveries yet":"Aucune découverte publiée pour le moment"
  },
  de:{
    "Home":"Startseite","Explore":"Entdecken","Create":"Erstellen","Discover":"Entdecken",
    "Popular":"Beliebt","Recent":"Neu","Featured":"Empfohlen","Creators":"Kreative",
    "Join the community!":"Werde Teil der Community!","Follow creators, discuss projects and discover more.":"Folge Kreativen, diskutiere Projekte und entdecke mehr.","Join":"Beitreten",
    "Search projects, creators, categories…":"Projekte, Kreative und Kategorien suchen…","Search Discover":"Discover durchsuchen",
    "Creator Studio":"Creator-Studio","Manage your public presence and discoveries.":"Verwalte dein öffentliches Profil und deine Entdeckungen.","View public profile":"Öffentliches Profil ansehen","Sign out":"Abmelden",
    "Overview":"Übersicht","Public profile":"Öffentliches Profil","+ Create discovery":"+ Entdeckung erstellen","Welcome, ":"Willkommen, ",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"Dein Creator-Profil ist bereit. Stelle ein Produkt, Projekt, einen Dienst oder ein kreatives Werk vor.",
    "Total discoveries":"Entdeckungen gesamt","Published":"Veröffentlicht","In review":"In Prüfung","Total views":"Aufrufe","Outbound clicks":"Externe Klicks","Favorites":"Favoriten","Comments":"Kommentare",
    "Last 30 days":"Letzte 30 Tage","Top performing discoveries":"Erfolgreiche Entdeckungen","Your creator toolbox":"Deine Creator-Werkzeuge",
    "Image quality and format":"Bildqualität und Format","No performance data yet":"Noch keine Leistungsdaten",
    "The performance data will appear after visitors open your projects.":"Leistungsdaten erscheinen, sobald Besucher deine Projekte öffnen.",
    "Share profile":"Profil teilen","Copy profile link":"Profillink kopieren","Profile link copied":"Profillink kopiert",
    "Creator profile":"Creator-Profil","No published discoveries yet":"Noch keine veröffentlichten Entdeckungen"
  },
  sw:{
    "Home":"Mwanzo","Explore":"Gundua","Create":"Unda","Discover":"Gundua",
    "Popular":"Maarufu","Recent":"Vipya","Featured":"Vilivyoangaziwa","Creators":"Wabunifu",
    "Join the community!":"Jiunge na jumuiya!","Follow creators, discuss projects and discover more.":"Wafuate wabunifu, jadili miradi na ugundue zaidi.","Join":"Jiunge",
    "Search projects, creators, categories…":"Tafuta miradi, wabunifu na makundi…","Search Discover":"Tafuta Discover",
    "Creator Studio":"Studio ya Mbunifu","Manage your public presence and discoveries.":"Dhibiti wasifu wako wa umma na machapisho yako.","View public profile":"Tazama wasifu wa umma","Sign out":"Ondoka",
    "Overview":"Muhtasari","Public profile":"Wasifu wa umma","+ Create discovery":"+ Unda chapisho","Welcome, ":"Karibu, ",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"Wasifu wako uko tayari. Onyesha bidhaa, mradi, huduma au kazi ya ubunifu.",
    "Total discoveries":"Machapisho yote","Published":"Yaliyochapishwa","In review":"Yanakaguliwa","Total views":"Mionekano","Outbound clicks":"Mibofyo ya nje","Favorites":"Vipendwa","Comments":"Maoni",
    "Last 30 days":"Siku 30 zilizopita","Top performing discoveries":"Machapisho bora","Your creator toolbox":"Zana za mbunifu",
    "Image quality and format":"Ubora na umbizo la picha","No performance data yet":"Hakuna takwimu bado",
    "The performance data will appear after visitors open your projects.":"Takwimu zitaonekana watu wanapotembelea miradi yako.",
    "Share profile":"Shiriki wasifu","Copy profile link":"Nakili kiungo cha wasifu","Profile link copied":"Kiungo cha wasifu kimenakiliwa",
    "Creator profile":"Wasifu wa mbunifu","No published discoveries yet":"Bado hakuna machapisho"
  },
  ar:{
    "Home":"الرئيسية","Explore":"استكشاف","Create":"إنشاء","Discover":"اكتشف",
    "Popular":"الأكثر شيوعًا","Recent":"الأحدث","Featured":"مميز","Creators":"المبدعون",
    "Join the community!":"انضم إلى المجتمع!","Follow creators, discuss projects and discover more.":"تابع المبدعين وناقش المشاريع واكتشف المزيد.","Join":"انضم",
    "Search projects, creators, categories…":"ابحث عن المشاريع والمبدعين والفئات…","Search Discover":"ابحث في Discover",
    "Creator Studio":"استوديو المبدع","Manage your public presence and discoveries.":"أدر حضورك العام ومشاريعك.","View public profile":"عرض الملف العام","Sign out":"تسجيل الخروج",
    "Overview":"نظرة عامة","Public profile":"الملف العام","+ Create discovery":"+ إنشاء مشروع","Welcome, ":"مرحبًا، ",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"ملفك جاهز. أنشئ منشورًا لعرض منتج أو مشروع أو خدمة أو عمل إبداعي.",
    "Total discoveries":"إجمالي المشاريع","Published":"منشور","In review":"قيد المراجعة","Total views":"المشاهدات","Outbound clicks":"النقرات الخارجية","Favorites":"المفضلة","Comments":"التعليقات",
    "Last 30 days":"آخر 30 يومًا","Top performing discoveries":"أفضل المشاريع أداءً","Your creator toolbox":"أدوات المبدع",
    "Image quality and format":"جودة الصورة وتنسيقها","No performance data yet":"لا توجد بيانات أداء بعد",
    "The performance data will appear after visitors open your projects.":"ستظهر البيانات عندما يزور الأشخاص مشاريعك.",
    "Share profile":"مشاركة الملف","Copy profile link":"نسخ رابط الملف","Profile link copied":"تم نسخ رابط الملف",
    "Creator profile":"ملف المبدع","No published discoveries yet":"لا توجد مشاريع منشورة بعد"
  },
  hi:{
    "Home":"होम","Explore":"खोजें","Create":"बनाएँ","Discover":"डिस्कवर",
    "Popular":"लोकप्रिय","Recent":"नए","Featured":"विशेष","Creators":"निर्माता",
    "Join the community!":"समुदाय से जुड़ें!","Follow creators, discuss projects and discover more.":"क्रिएटर्स को फ़ॉलो करें, प्रोजेक्ट पर चर्चा करें और और खोजें।","Join":"जुड़ें",
    "Search projects, creators, categories…":"प्रोजेक्ट, क्रिएटर और श्रेणियाँ खोजें…","Search Discover":"Discover खोजें",
    "Creator Studio":"क्रिएटर स्टूडियो","Manage your public presence and discoveries.":"अपनी सार्वजनिक प्रोफ़ाइल और खोजों को प्रबंधित करें।","View public profile":"सार्वजनिक प्रोफ़ाइल देखें","Sign out":"साइन आउट",
    "Overview":"अवलोकन","Public profile":"सार्वजनिक प्रोफ़ाइल","+ Create discovery":"+ खोज बनाएँ","Welcome, ":"स्वागत है, ",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"आपकी क्रिएटर प्रोफ़ाइल तैयार है। उत्पाद, प्रोजेक्ट, सेवा या रचनात्मक काम साझा करें।",
    "Total discoveries":"कुल खोजें","Published":"प्रकाशित","In review":"समीक्षा में","Total views":"कुल दृश्य","Outbound clicks":"बाहरी क्लिक","Favorites":"पसंदीदा","Comments":"टिप्पणियाँ",
    "Last 30 days":"पिछले 30 दिन","Top performing discoveries":"बेहतर प्रदर्शन वाले प्रोजेक्ट","Your creator toolbox":"क्रिएटर टूलबॉक्स",
    "Image quality and format":"छवि की गुणवत्ता और प्रारूप","No performance data yet":"अभी प्रदर्शन डेटा नहीं है",
    "The performance data will appear after visitors open your projects.":"लोग आपके प्रोजेक्ट खोलेंगे तो डेटा दिखाई देगा।",
    "Share profile":"प्रोफ़ाइल साझा करें","Copy profile link":"प्रोफ़ाइल लिंक कॉपी करें","Profile link copied":"प्रोफ़ाइल लिंक कॉपी हो गया",
    "Creator profile":"क्रिएटर प्रोफ़ाइल","No published discoveries yet":"अभी कोई प्रोजेक्ट प्रकाशित नहीं है"
  },
  zh:{
    "Home":"首页","Explore":"探索","Create":"创建","Discover":"发现",
    "Popular":"热门","Recent":"最新","Featured":"精选","Creators":"创作者",
    "Join the community!":"加入社区！","Follow creators, discuss projects and discover more.":"关注创作者、讨论项目并发现更多内容。","Join":"加入",
    "Search projects, creators, categories…":"搜索项目、创作者和类别…","Search Discover":"搜索发现",
    "Creator Studio":"创作者工作室","Manage your public presence and discoveries.":"管理你的公开主页和作品。","View public profile":"查看公开主页","Sign out":"退出",
    "Overview":"概览","Public profile":"公开主页","+ Create discovery":"+ 创建作品","Welcome, ":"欢迎，",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"创作者资料已准备就绪。发布产品、项目、服务或创意作品。",
    "Total discoveries":"作品总数","Published":"已发布","In review":"审核中","Total views":"浏览量","Outbound clicks":"外部点击","Favorites":"收藏","Comments":"评论",
    "Last 30 days":"最近30天","Top performing discoveries":"热门作品","Your creator toolbox":"创作者工具箱",
    "Image quality and format":"图片质量与格式","No performance data yet":"暂无表现数据",
    "The performance data will appear after visitors open your projects.":"访客打开你的项目后，这里将显示数据。",
    "Share profile":"分享主页","Copy profile link":"复制主页链接","Profile link copied":"主页链接已复制",
    "Creator profile":"创作者主页","No published discoveries yet":"尚未发布作品"
  },
  ja:{
    "Home":"ホーム","Explore":"探す","Create":"作成","Discover":"発見",
    "Popular":"人気","Recent":"新着","Featured":"注目","Creators":"クリエイター",
    "Join the community!":"コミュニティに参加！","Follow creators, discuss projects and discover more.":"クリエイターをフォローし、プロジェクトについて話し、もっと発見しましょう。","Join":"参加",
    "Search projects, creators, categories…":"プロジェクト、クリエイター、カテゴリを検索…","Search Discover":"Discoverを検索",
    "Creator Studio":"クリエイタースタジオ","Manage your public presence and discoveries.":"公開プロフィールと作品を管理します。","View public profile":"公開プロフィールを見る","Sign out":"ログアウト",
    "Overview":"概要","Public profile":"公開プロフィール","+ Create discovery":"+ 作品を作成","Welcome, ":"ようこそ、",
    "Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.":"プロフィールの準備ができました。製品、プロジェクト、サービス、作品を紹介しましょう。",
    "Total discoveries":"作品数","Published":"公開済み","In review":"審査中","Total views":"閲覧数","Outbound clicks":"外部クリック","Favorites":"お気に入り","Comments":"コメント",
    "Last 30 days":"過去30日","Top performing discoveries":"人気の作品","Your creator toolbox":"クリエイターツール",
    "Image quality and format":"画像の品質と形式","No performance data yet":"パフォーマンスデータはまだありません",
    "The performance data will appear after visitors open your projects.":"訪問者が作品を閲覧するとデータが表示されます。",
    "Share profile":"プロフィールを共有","Copy profile link":"プロフィールリンクをコピー","Profile link copied":"プロフィールリンクをコピーしました",
    "Creator profile":"クリエイタープロフィール","No published discoveries yet":"公開済みの作品はまだありません"
  }
};

const DISCOVER_UI_EXTRA={
  es:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"Descubre. <span>Crea.</span> Comparte.<br>Todo en un solo lugar.",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"Explora proyectos increíbles, sigue a tus creadores favoritos y encuentra tu próxima gran idea.",
    "Explore now":"Explorar ahora","Featured projects":"Proyectos destacados","Recent discoveries":"Descubrimientos recientes","Trending now":"Tendencias ahora","See all":"Ver todo","All":"Todo",
    "Image assistant":"Asistente de imagen","Compress this image":"Comprimir esta imagen","The selected file is above the upload limit. Reduce its size before trying again.":"El archivo supera el límite. Reduce su tamaño antes de volver a intentarlo.",
    "Convert the image format":"Convertir el formato de imagen","Use a supported JPG, PNG, WebP or AVIF format.":"Usa un formato JPG, PNG, WebP o AVIF compatible.",
    "Crop this cover to a landscape shape":"Recortar la portada en formato horizontal","Choose a higher-resolution original":"Elegir una imagen original de mayor resolución","Open tool":"Abrir herramienta",
    "Image looks ready to upload":"La imagen está lista para subir","Views over time":"Visualizaciones a lo largo del tiempo","Daily views":"Visualizaciones diarias","Live metrics":"Métricas actualizadas"
  },
  fr:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"Découvrir. <span>Créer.</span> Partager.<br>Tout au même endroit.",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"Explorez des projets remarquables, suivez vos créateurs préférés et trouvez votre prochaine idée.",
    "Explore now":"Explorer","Featured projects":"Projets à la une","Recent discoveries":"Découvertes récentes","Trending now":"Tendances","See all":"Tout voir","All":"Tout",
    "Image assistant":"Assistant image","Compress this image":"Compresser cette image","The selected file is above the upload limit. Reduce its size before trying again.":"Le fichier dépasse la limite. Réduisez sa taille avant de réessayer.",
    "Convert the image format":"Convertir le format de l’image","Use a supported JPG, PNG, WebP or AVIF format.":"Utilisez un format JPG, PNG, WebP ou AVIF compatible.",
    "Crop this cover to a landscape shape":"Recadrer cette couverture au format paysage","Choose a higher-resolution original":"Choisir une image originale de meilleure résolution","Open tool":"Ouvrir l’outil",
    "Image looks ready to upload":"L’image semble prête à être envoyée","Views over time":"Vues au fil du temps","Daily views":"Vues quotidiennes","Live metrics":"Mesures actualisées"
  },
  de:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"Entdecken. <span>Erstellen.</span> Teilen.<br>Alles an einem Ort.",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"Entdecke besondere Projekte, folge deinen Lieblings-Creators und finde deine nächste gute Idee.",
    "Explore now":"Jetzt entdecken","Featured projects":"Ausgewählte Projekte","Recent discoveries":"Neueste Entdeckungen","Trending now":"Im Trend","See all":"Alle ansehen","All":"Alle",
    "Image assistant":"Bild-Assistent","Compress this image":"Dieses Bild komprimieren","The selected file is above the upload limit. Reduce its size before trying again.":"Die Datei überschreitet das Upload-Limit. Verkleinere sie und versuche es erneut.",
    "Convert the image format":"Bildformat umwandeln","Use a supported JPG, PNG, WebP or AVIF format.":"Verwende ein unterstütztes JPG-, PNG-, WebP- oder AVIF-Format.",
    "Crop this cover to a landscape shape":"Titelbild ins Querformat zuschneiden","Choose a higher-resolution original":"Ein Original mit höherer Auflösung wählen","Open tool":"Tool öffnen",
    "Image looks ready to upload":"Das Bild ist bereit zum Hochladen","Views over time":"Aufrufe im Zeitverlauf","Daily views":"Tägliche Aufrufe","Live metrics":"Aktuelle Kennzahlen"
  },
  sw:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"Gundua. <span>Unda.</span> Shiriki.<br>Kila kitu sehemu moja.",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"Gundua miradi mizuri, wafuate wabunifu unaowapenda na upate wazo lako linalofuata.",
    "Explore now":"Gundua sasa","Featured projects":"Miradi iliyoangaziwa","Recent discoveries":"Vilivyogunduliwa hivi karibuni","Trending now":"Vinavyopewa kipaumbele","See all":"Ona vyote","All":"Vyote",
    "Image assistant":"Msaidizi wa picha","Compress this image":"Punguza ukubwa wa picha","The selected file is above the upload limit. Reduce its size before trying again.":"Faili limezidi kikomo cha kupakia. Punguza ukubwa wake kisha ujaribu tena.",
    "Convert the image format":"Badilisha umbizo la picha","Use a supported JPG, PNG, WebP or AVIF format.":"Tumia umbizo linalokubaliwa la JPG, PNG, WebP au AVIF.",
    "Crop this cover to a landscape shape":"Punguza picha ya jalada iwe ya mlalo","Choose a higher-resolution original":"Chagua picha asili yenye ubora wa juu","Open tool":"Fungua zana",
    "Image looks ready to upload":"Picha iko tayari kupakiwa","Views over time":"Mionekano kwa muda","Daily views":"Mionekano ya kila siku","Live metrics":"Takwimu za sasa"
  },
  ar:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"اكتشف. <span>أنشئ.</span> شارك.<br>كل شيء في مكان واحد.",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"اكتشف مشاريع مميزة، وتابع المبدعين المفضلين لديك، واعثر على فكرتك التالية.",
    "Explore now":"استكشف الآن","Featured projects":"مشاريع مميزة","Recent discoveries":"أحدث الاكتشافات","Trending now":"الرائج الآن","See all":"عرض الكل","All":"الكل",
    "Image assistant":"مساعد الصور","Compress this image":"ضغط هذه الصورة","The selected file is above the upload limit. Reduce its size before trying again.":"حجم الملف يتجاوز حد الرفع. قلّل حجمه ثم حاول مجددًا.",
    "Convert the image format":"تحويل تنسيق الصورة","Use a supported JPG, PNG, WebP or AVIF format.":"استخدم تنسيق JPG أو PNG أو WebP أو AVIF مدعومًا.",
    "Crop this cover to a landscape shape":"قص الغلاف ليصبح أفقيًا","Choose a higher-resolution original":"اختر صورة أصلية بدقة أعلى","Open tool":"فتح الأداة",
    "Image looks ready to upload":"الصورة جاهزة للرفع","Views over time":"المشاهدات بمرور الوقت","Daily views":"المشاهدات اليومية","Live metrics":"إحصاءات محدثة"
  },
  hi:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"खोजें। <span>बनाएँ।</span> साझा करें।<br>सब कुछ एक जगह।",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"बेहतरीन प्रोजेक्ट खोजें, पसंदीदा क्रिएटर्स को फ़ॉलो करें और अपना अगला विचार पाएँ।",
    "Explore now":"अभी खोजें","Featured projects":"विशेष प्रोजेक्ट","Recent discoveries":"हाल की खोजें","Trending now":"ट्रेंडिंग","See all":"सभी देखें","All":"सभी",
    "Image assistant":"इमेज सहायक","Compress this image":"इस छवि को संपीड़ित करें","The selected file is above the upload limit. Reduce its size before trying again.":"चुनी गई फ़ाइल अपलोड सीमा से बड़ी है। फिर से प्रयास करने से पहले इसका आकार कम करें।",
    "Convert the image format":"छवि प्रारूप बदलें","Use a supported JPG, PNG, WebP or AVIF format.":"समर्थित JPG, PNG, WebP या AVIF प्रारूप इस्तेमाल करें।",
    "Crop this cover to a landscape shape":"कवर को लैंडस्केप आकार में क्रॉप करें","Choose a higher-resolution original":"अधिक रिज़ॉल्यूशन वाली मूल छवि चुनें","Open tool":"टूल खोलें",
    "Image looks ready to upload":"छवि अपलोड के लिए तैयार लगती है","Views over time":"समय के साथ व्यू","Daily views":"दैनिक व्यू","Live metrics":"लाइव आँकड़े"
  },
  zh:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"发现。<span>创作。</span>分享。<br>一切尽在一处。",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"探索精彩项目，关注喜爱的创作者，寻找下一个灵感。",
    "Explore now":"立即探索","Featured projects":"精选项目","Recent discoveries":"最新发现","Trending now":"热门趋势","See all":"查看全部","All":"全部",
    "Image assistant":"图片助手","Compress this image":"压缩此图片","The selected file is above the upload limit. Reduce its size before trying again.":"所选文件超过上传大小限制，请压缩后重试。",
    "Convert the image format":"转换图片格式","Use a supported JPG, PNG, WebP or AVIF format.":"请使用支持的 JPG、PNG、WebP 或 AVIF 格式。",
    "Crop this cover to a landscape shape":"将封面裁剪为横向比例","Choose a higher-resolution original":"选择分辨率更高的原图","Open tool":"打开工具",
    "Image looks ready to upload":"图片已准备好上传","Views over time":"浏览量趋势","Daily views":"每日浏览量","Live metrics":"实时数据"
  },
  ja:{
    "Discover. <span>Create.</span> Share.<br>Everything in one place.":"発見。<span>創作。</span>共有。<br>すべてをひとつの場所に。",
    "Explore remarkable projects, follow your favourite creators and find your next great idea.":"魅力的なプロジェクトを見つけ、お気に入りのクリエイターをフォローし、次のアイデアを見つけましょう。",
    "Explore now":"今すぐ探す","Featured projects":"注目のプロジェクト","Recent discoveries":"最近の発見","Trending now":"トレンド","See all":"すべて見る","All":"すべて",
    "Image assistant":"画像アシスタント","Compress this image":"画像を圧縮","The selected file is above the upload limit. Reduce its size before trying again.":"選択したファイルはアップロード上限を超えています。サイズを小さくして再試行してください。",
    "Convert the image format":"画像形式を変換","Use a supported JPG, PNG, WebP or AVIF format.":"対応しているJPG、PNG、WebP、AVIF形式を使用してください。",
    "Crop this cover to a landscape shape":"カバーを横長にトリミング","Choose a higher-resolution original":"より高解像度の元画像を選択","Open tool":"ツールを開く",
    "Image looks ready to upload":"画像をアップロードする準備ができました","Views over time":"閲覧数の推移","Daily views":"日別閲覧数","Live metrics":"最新の指標"
  }
};
for(const [code,entries] of Object.entries(DISCOVER_UI_EXTRA))Object.assign(DISCOVER_UI[code],entries);
const localizedAllText={es:"Todo",fr:"Tout",de:"Alle",sw:"Vyote",ar:"الكل",hi:"सभी",zh:"全部",ja:"すべて"};

const savedDiscoverLanguage=localStorage.getItem("nexauren-discover-language");
const supportedDiscoverLanguages=Object.keys(DISCOVER_LANGUAGES);
const browserLanguageCandidates=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||"en"])
  .map(value=>String(value).toLowerCase().split("-")[0]);
const detectedDiscoverLanguage=browserLanguageCandidates.find(value=>supportedDiscoverLanguages.includes(value))||"en";
const language=supportedDiscoverLanguages.includes(savedDiscoverLanguage)?savedDiscoverLanguage:detectedDiscoverLanguage;
const isPT=language==="pt";
const prefix=language==="pt"?"/pt/discover":"/discover";
document.documentElement.lang=language;
document.documentElement.dir=language==="ar"?"rtl":"ltr";
const t=(en,pt)=>language==="pt"?pt:language==="en"?en:(DISCOVER_UI[language]?.[en]||en);
const localizedCategoryNames={
  "technology-apps":{es:"Tecnología y aplicaciones",fr:"Technologie et applications",de:"Technologie & Apps",sw:"Teknolojia na programu",ar:"التقنية والتطبيقات",hi:"प्रौद्योगिकी और ऐप्स",zh:"科技与应用",ja:"テクノロジーとアプリ"},
  "music-audio":{es:"Música y audio",fr:"Musique et audio",de:"Musik & Audio",sw:"Muziki na sauti",ar:"الموسيقى والصوت",hi:"संगीत और ऑडियो",zh:"音乐与音频",ja:"音楽とオーディオ"},
  "art-design":{es:"Arte y diseño",fr:"Art et design",de:"Kunst & Design",sw:"Sanaa na usanifu",ar:"الفن والتصميم",hi:"कला और डिज़ाइन",zh:"艺术与设计",ja:"アートとデザイン"},
  "books-writing":{es:"Libros y escritura",fr:"Livres et écriture",de:"Bücher & Schreiben",sw:"Vitabu na uandishi",ar:"الكتب والكتابة",hi:"पुस्तकें और लेखन",zh:"书籍与写作",ja:"本と執筆"},
  "video-film":{es:"Vídeo y cine",fr:"Vidéo et cinéma",de:"Video & Film",sw:"Video na filamu",ar:"الفيديو والأفلام",hi:"वीडियो और फ़िल्म",zh:"视频与电影",ja:"動画と映画"},
  "products-businesses":{es:"Productos y negocios",fr:"Produits et entreprises",de:"Produkte & Unternehmen",sw:"Bidhaa na biashara",ar:"المنتجات والأعمال",hi:"उत्पाद और व्यवसाय",zh:"产品与企业",ja:"製品とビジネス"},
  "education-projects":{es:"Educación y proyectos",fr:"Éducation et projets",de:"Bildung & Projekte",sw:"Elimu na miradi",ar:"التعليم والمشاريع",hi:"शिक्षा और परियोजनाएँ",zh:"教育与项目",ja:"教育とプロジェクト"},
  "games-entertainment":{es:"Juegos y entretenimiento",fr:"Jeux et divertissement",de:"Spiele & Unterhaltung",sw:"Michezo na burudani",ar:"الألعاب والترفيه",hi:"खेल और मनोरंजन",zh:"游戏与娱乐",ja:"ゲームとエンタメ"}
};
function localizedCategoryName(category){
  return language==="pt"?category.name_pt:language==="en"?category.name_en:(localizedCategoryNames[category.id]?.[language]||category.name_en);
}
const localeForNumbers=DISCOVER_LOCALES[language]||"en-US";
const formatCount=value=>new Intl.NumberFormat(localeForNumbers,{notation:"compact",maximumFractionDigits:1}).format(Number(value||0));

const API="/api/v1/discover";
const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
document.addEventListener("error",event=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement))return;
  image.classList.add("discover-image-failed");
  const frame=image.closest(".discover-card-media,.discover-store-icon,.discover-store-shot,.discover-creator-mini>a,.discover-store-creator-line>a:first-child,.discover-comment-author,.discover-creator-identity")||image.parentElement;
  if(frame)frame.classList.add("discover-image-fallback");
},true);
const pick=value=>typeof value==="object"&&value!==null?(value[language]||value.en||value.pt||""):String(value??"");
const currencyLabel=(amount,currency)=>amount==null?"":new Intl.NumberFormat(localeForNumbers,{style:"currency",currency:currency||"USD"}).format(Number(amount)/100);
let welcomeCheckUser=null;
const optimizedImage=(value,width=800)=>{
  if(!value)return "";
  try{
    const url=new URL(String(value));
    if(url.hostname.endsWith("imagekit.io")){
      const current=url.searchParams.get("tr");
      const tokens=current?current.split(",").filter(token=>!/^w-\d+$/.test(token)&&!/^q-\d+$/.test(token)&&token!=="f-auto"):[];
      url.searchParams.set("tr",[`w-${width}`,"q-80","f-auto",...tokens].join(","));
    }
    return url.toString();
  }catch{return String(value);}
};
function followButtonMarkup(handle,isFollowing=false){
  return '<button type="button" class="discover-follow-button '+(isFollowing?"is-following":"")+'" data-follow-creator="'+esc(handle)+'" data-following="'+String(Boolean(isFollowing))+'" aria-pressed="'+String(Boolean(isFollowing))+'">'+(isFollowing?t("Following","A seguir"):t("Follow","Seguir"))+'</button>';
}
async function toggleCreatorFollow(button,handle){
  if(!currentUser){location.href=prefix+"/studio/";return;}
  const following=button.dataset.following==="true";
  button.disabled=true;
  try{
    const result=await api("/public/creators/"+encodeURIComponent(handle)+"/follow",{
      method:following?"DELETE":"POST",authenticated:true
    });
    button.dataset.following=String(result.following);
    button.setAttribute("aria-pressed",String(result.following));
    button.classList.toggle("is-following",result.following);
    button.textContent=result.following?t("Following","A seguir"):t("Follow","Seguir");
    const count=button.parentElement?.querySelector("[data-follower-count]");
    if(count)count.textContent=String(result.follower_count);
  }catch(error){
    button.title=friendlyError(error);
    button.textContent=t("Try again","Tentar novamente");
  }finally{button.disabled=false;}
}
function bindFollowButtons(container=document){
  container.querySelectorAll("[data-follow-creator]").forEach(button=>{
    if(button.dataset.bound==="true")return;
    button.dataset.bound="true";
    button.addEventListener("click",event=>{
      event.preventDefault();event.stopPropagation();
      toggleCreatorFollow(button,button.dataset.followCreator);
    });
  });
}
function showTransientMessage(message){
  let banner=document.querySelector("#discover-network-status");
  if(!banner){
    banner=document.createElement("div");
    banner.id="discover-network-status";
    banner.className="discover-network-status";
    banner.setAttribute("role","status");
    document.body.appendChild(banner);
  }
  banner.textContent=message;
  banner.classList.remove("is-offline");
  banner.hidden=false;
  setTimeout(()=>{banner.hidden=true;},2600);
}
function showNetworkMessage(offline){
  let banner=document.querySelector("#discover-network-status");
  if(!banner){
    banner=document.createElement("div");
    banner.id="discover-network-status";
    banner.className="discover-network-status";
    banner.setAttribute("role","status");
    document.body.appendChild(banner);
  }
  banner.textContent=offline?t("You are offline. Check your connection and try again.","Sem internet. Verifica a ligação e tenta novamente."):t("Connection restored.","Ligação restabelecida.");
  banner.classList.toggle("is-offline",offline);
  banner.hidden=false;
  if(!offline)setTimeout(()=>{banner.hidden=true;},2600);
}
function renderWelcomeInterests(categoryList){
  const choices=(categoryList||[]).map(category=>({id:category.id,label:localizedCategoryName(category)}));
  root.innerHTML='<section class="discover-welcome"><span class="discover-eyebrow"><i></i>NEXAUREN DISCOVER</span><h1>'+t("Welcome to Nexauren","Bem-vindo à Nexauren")+'</h1><p>'+t("Choose what you enjoy. We will use this to organise the discoveries you see.","Escolhe os temas de que gostas. Vamos usá-los para organizar as descobertas que aparecem.")+'</p><div class="discover-interest-grid">'+choices.map(item=>'<label class="discover-interest-option"><input type="checkbox" value="'+esc(item.id)+'"><span>'+esc(item.label)+'</span></label>').join("")+'</div><div id="welcome-message"></div><button class="discover-button" id="save-interests" type="button">'+t("Continue","Continuar")+' →</button></section>';
  document.querySelector("#save-interests").addEventListener("click",async()=>{
    const interests=[...document.querySelectorAll(".discover-interest-option input:checked")].map(input=>input.value);
    const message=document.querySelector("#welcome-message");
    if(!interests.length){message.innerHTML=messageHtml(t("Choose at least one interest.","Escolhe pelo menos um tema."));return;}
    try{
      await api("/me/preferences",{method:"PUT",body:{interests},authenticated:true});
      route();
    }catch(error){message.innerHTML=messageHtml(friendlyError(error));}
  });
}
async function checkWelcomeInterests(user){
  if(!user||!user.emailVerified||welcomeCheckUser===user.uid)return;
  welcomeCheckUser=user.uid;
  try{
    const result=await api("/me/preferences",{authenticated:true});
    if(result.completed)return;
    const {categories:categoryList}=await api("/public/categories");
    renderWelcomeInterests(categoryList||[]);
  }catch(error){welcomeCheckUser=null;}
}

let currentUser=null;
let categories=[];
let formSchemas=null;
let currentDiscovery=null;
let originalCoverUrl="";
let originalGalleryUrls="";
let authMode="signin";

async function api(path,{method="GET",body=null,authenticated=false}={}) {
  const headers={"accept":"application/json"};
  if(body!==null)headers["content-type"]="application/json";
  if(authenticated){
    if(!currentUser)throw new Error(t("Please sign in first.","Inicia sessão primeiro."));
    headers.authorization="Bearer "+await getIdToken(currentUser);
  }
  let response;
  try{
    response=await fetch(API+path,{method,headers,body:body===null?undefined:JSON.stringify(body),credentials:"same-origin"});
  }catch(error){
    showNetworkMessage(true);
    throw error;
  }
  let data={};
  try{data=await response.json();}catch{}
  if(!response.ok){
    const error=new Error(data.error||"request_failed");
    error.status=response.status;
    error.details=data.details;
    throw error;
  }
  return data;
}

function messageHtml(text,type="error"){
  return text?'<div class="discover-message '+type+'" role="status">'+esc(text)+'</div>':"";
}
function cardHtml(item){
  const image=item.cover_url?'<img loading="lazy" decoding="async" src="'+esc(optimizedImage(item.cover_url))+'" alt="">':'<div class="discover-card-placeholder">'+esc((item.title||"N").slice(0,1).toUpperCase())+'</div>';
  const slug=encodeURIComponent(item.slug);
  const favoriteCount=Number(item.favorites_count||0);
  const isFavorited=Boolean(item.is_favorited);
  return '<article class="discover-card">'+
    '<a class="discover-card-link" href="'+prefix+'/'+slug+'/">'+
      '<div class="discover-card-media">'+image+
        '<div class="discover-card-media-stats"><span>🔥 '+formatCount(item.recent_views)+'</span><span>↗ '+formatCount(item.recent_clicks)+'</span></div>'+
      '</div>'+
      '<div class="discover-card-body"><div class="discover-card-meta"><span class="discover-chip">'+esc(item.item_type.replaceAll("_"," "))+'</span><span>'+esc(item.language_code||"")+'</span></div>'+
      '<h3>'+esc(item.title)+'</h3><p>'+esc(item.short_description)+'</p></div>'+
    '</a>'+
    '<div class="discover-card-foot"><a class="discover-card-creator" href="'+prefix+'/creators/'+encodeURIComponent(item.creator_handle||"")+'/">'+esc(item.creator_name||"Creator")+'</a>'+
      '<button type="button" class="discover-favorite-button" data-discovery-favorite="'+esc(item.slug)+'" data-favorited="'+String(isFavorited)+'" aria-pressed="'+String(isFavorited)+'" aria-label="'+t("Add to favorites","Adicionar aos favoritos")+'">'+(isFavorited?"♥":"♡")+' <span>'+formatCount(favoriteCount)+'</span></button>'+
      (item.is_recommended?'<button type="button" class="discover-dismiss-recommendation" data-dismiss-recommendation="'+esc(item.slug)+'" aria-label="'+t("Not interested","Não me interessa")+'" title="'+t("Not interested","Não me interessa")+'">×</button>':"")+'</div>'+
    '</article>';
}
const categoryIcons={"technology-apps":"⌘","music-audio":"♫","art-design":"✳","books-writing":"▤","video-film":"▶","products-businesses":"◇","education-projects":"✦","games-entertainment":"✧"};
function categoryHtml(category){
  return '<a class="discover-category-chip" href="'+prefix+'/categories/'+encodeURIComponent(category.slug)+'/">'+
    '<span>'+ (categoryIcons[category.id]||"✧") +'</span>'+esc(localizedCategoryName(category))+'</a>';
}
function cardGrid(items){
  return items.length?'<div class="discover-card-grid">'+items.map(cardHtml).join("")+'</div>':
    '<div class="discover-empty"><strong>'+t("Nothing published here yet","Ainda não há publicações aqui")+'</strong>'+t("New discoveries will appear here after review.","As novas descobertas aparecerão aqui depois da revisão.")+'</div>';
}
function cardRail(items){
  return items.length?'<div class="discover-card-rail">'+items.map(cardHtml).join("")+'</div>':
    '<div class="discover-review-empty">'+t("New discoveries will appear here after review.","As novas descobertas aparecerão aqui depois da revisão.")+'</div>';
}
function pageHeading(title,description){
  return '<section class="discover-page-heading"><h1>'+esc(title)+'</h1><p>'+esc(description)+'</p></section>';
}
function baseHome(){
  root.innerHTML=
  '<div class="discover-home-layout">'+
    '<div class="discover-home-main">'+
      '<section class="discover-hero-banner">'+
        '<div class="discover-hero-copy">'+
          '<span class="discover-hero-kicker"><i></i>NEXAUREN DISCOVER</span>'+
          '<h1>'+t('Discover. <span>Create.</span> Share.<br>Everything in one place.','Descobre. <span>Cria.</span> Partilha.<br>Tudo num só lugar.')+'</h1>'+
          '<p>'+t("Explore remarkable projects, follow your favourite creators and find your next great idea.","Explora projectos incríveis, segue os teus criadores favoritos e encontra a tua próxima grande ideia.")+'</p>'+
          '<a class="discover-hero-cta" href="'+prefix+'/explore/">'+t("Explore now","Explorar agora")+' <span>→</span></a>'+
        '</div>'+
        '<div class="discover-hero-art"><img src="/discover/hero-creator.svg" alt="" fetchpriority="high" decoding="async"></div>'+
      '</section>'+
      '<nav class="discover-home-categories" id="home-categories" aria-label="'+t("Discover categories","Categorias de descoberta")+'"><span class="discover-empty">…</span></nav>'+
      '<section class="discover-market-section discover-recommended-section" id="home-recommended-section" hidden>'+
        '<div class="discover-section-head"><div><h2><span class="discover-section-flame">✦</span>'+t("Recommended for you","Recomendado para ti")+'</h2><p>'+t("Based on the topics you chose","Com base nos temas que escolheste")+'</p></div><a class="discover-text-link" href="'+prefix+'/studio/">'+t("Edit interests","Alterar interesses")+' →</a></div>'+
        '<div id="home-recommended"></div>'+
      '</section>'+
      '<section class="discover-market-section">'+
        '<div class="discover-section-head"><div><h2><span class="discover-section-flame">🔥</span>'+t("Featured projects","Projectos em destaque")+'</h2></div><a class="discover-text-link" href="'+prefix+'/explore/?sort=featured">'+t("See all","Ver todos")+' →</a></div>'+
        '<div id="home-featured"><div class="discover-empty">…</div></div>'+
      '</section>'+
      '<section class="discover-market-section">'+
        '<div class="discover-section-head"><div><h2><span class="discover-section-flame">◷</span>'+t("Recent discoveries","Descobertas recentes")+'</h2></div><a class="discover-text-link" href="'+prefix+'/explore/?sort=newest">'+t("See all","Ver todos")+' →</a></div>'+
        '<div id="home-latest"><div class="discover-empty">…</div></div>'+
      '</section>'+
      '<section class="discover-market-section">'+
        '<div class="discover-section-head"><div><h2><span class="discover-section-flame">↗</span>'+t("Trending now","Em alta agora")+'</h2></div><a class="discover-text-link" href="'+prefix+'/explore/?sort=popular">'+t("See all","Ver todos")+' →</a></div>'+
        '<div id="home-popular"><div class="discover-empty">…</div></div>'+
      '</section>'+
      '<div class="discover-home-lower">'+
        '<section class="discover-market-section"><div class="discover-section-head"><div><h2>'+t("Technology & apps","Tecnologia e aplicações")+'</h2></div><a class="discover-text-link" href="'+prefix+'/categories/technology-apps/">'+t("Explore","Explorar")+' →</a></div><div id="home-technology"><div class="discover-empty">…</div></div></section>'+
        '<section class="discover-market-section"><div class="discover-section-head"><div><h2>'+t("Games & entertainment","Jogos e entretenimento")+'</h2></div><a class="discover-text-link" href="'+prefix+'/categories/games-entertainment/">'+t("Explore","Explorar")+' →</a></div><div id="home-games"><div class="discover-empty">…</div></div></section>'+
      '</div>'+
    '</div>'+
    '<aside class="discover-home-aside">'+
      '<section class="discover-aside-panel"><div class="discover-aside-panel-head"><h3>👥 '+t("Creators to follow","Criadores para seguir")+'</h3><a href="'+prefix+'/creators/">'+t("See all","Ver todos")+' →</a></div><div id="home-creators"><div class="discover-empty">…</div></div></section>'+
      '<section class="discover-aside-feature"><small>'+t("CREATOR SPOTLIGHT","DESTAQUE PARA CRIADORES")+'</small><strong>'+t("Make every image stand out.","Dá destaque a cada imagem.")+'</strong><p>'+t("Discover creative tools made to help you do more.","Descobre ferramentas criativas para fazeres mais.")+'</p><a href="/apps/image-tools/">'+t("Explore Image Tools","Explorar Image Tools")+' →</a></section>'+
      '<section class="discover-aside-community"><span class="community-star">⭐</span><h3>'+t("Share your talent!","Partilha o teu talento!")+'</h3><p>'+t("Create, inspire and grow with the Nexauren community.","Cria, inspira e cresce com a comunidade Nexauren.")+'</p><a class="discover-button" href="'+prefix+'/studio/">'+t("Create now","Criar agora")+' →</a></section>'+
    '</aside>'+
  '</div>';
  loadHome();
}
async function loadHome(){
  try{
    const [catData,featured,popular,latest,technology,games,creators]=await Promise.all([
      api("/public/categories"),
      api("/public/discoveries?sort=featured&limit=8"),
      api("/public/discoveries?sort=popular&limit=8"),
      api("/public/discoveries?sort=newest&limit=8"),
      api("/public/discoveries?category=technology-apps&sort=popular&limit=8"),
      api("/public/discoveries?category=games-entertainment&sort=popular&limit=8"),
      api("/public/creators?limit=10")
    ]);
    const recommendedSection=document.querySelector("#home-recommended-section");
    const recommendedTarget=document.querySelector("#home-recommended");
    if(recommendedSection&&recommendedTarget&&currentUser){
      try{
        const prefData=await api("/me/preferences",{authenticated:true});
        const interests=(prefData.preferences?.interests||[]).slice(0,4);
        const mutedSlugs=new Set(prefData.preferences?.not_interested_slugs||[]);
        const matchingCategories=(catData.categories||[]).filter(category=>interests.includes(category.id));
        if(matchingCategories.length){
          const recommendationLists=await Promise.all(matchingCategories.map(category=>
            api("/public/discoveries?category="+encodeURIComponent(category.slug)+"&sort=popular&limit=10")
          ));
          const uniqueItems=[...new Map(recommendationLists.flatMap(result=>result.items||[]).map(item=>[item.slug,item])).values()]
            .filter(item=>!mutedSlugs.has(item.slug))
            .sort((a,b)=>Number(b.popularity_score||0)-Number(a.popularity_score||0)).slice(0,8)
            .map(item=>({...item,is_recommended:true}));
          if(uniqueItems.length){recommendedTarget.innerHTML=cardRail(uniqueItems);recommendedSection.hidden=false;}
          else recommendedSection.hidden=true;
        }else recommendedSection.hidden=true;
      }catch{recommendedSection.hidden=true;}
    }else if(recommendedSection)recommendedSection.hidden=true;
    categories=catData.categories||[];
    document.querySelector("#home-categories").innerHTML='<a class="discover-category-chip is-all" href="'+prefix+'/explore/"><span>▦</span>'+esc(language==="pt"?"Todos":language==="en"?"All":localizedAllText[language]||"All")+'</a>'+categories.map(categoryHtml).join("");
    document.querySelector("#home-featured").innerHTML=cardRail(featured.items||[]);
    document.querySelector("#home-popular").innerHTML=cardRail(popular.items||[]);
    document.querySelector("#home-latest").innerHTML=cardRail(latest.items||[]);
    document.querySelector("#home-creators").innerHTML=(creators.creators||[]).map(c=>'<article class="discover-creator-mini"><a href="'+prefix+'/creators/'+encodeURIComponent(c.handle)+'/"><img loading="lazy" src="'+esc(optimizedImage(c.avatar_url||""))+'" alt=""><strong>'+esc(c.public_name)+'</strong><small>@'+esc(c.handle)+' · '+Number(c.follower_count||0)+' '+t("followers","seguidores")+'</small></a>'+followButtonMarkup(c.handle,c.is_following)+'</article>').join("");
    bindFollowButtons(document.querySelector("#home-creators"));
    document.querySelector("#home-technology").innerHTML=cardRail(technology.items||[]);
    document.querySelector("#home-games").innerHTML=cardRail(games.items||[]);
  }catch(error){
    ["home-categories","home-featured","home-popular","home-latest","home-creators","home-technology","home-games"].forEach(id=>{
      const element=document.getElementById(id);
      if(element)element.innerHTML=messageHtml(t("Discoveries could not be loaded.","Não foi possível carregar as descobertas."));
    });
  }
}
async function explorePage(){
  const url=new URL(location.href);
  const query=url.searchParams.get("q")||"";
  root.innerHTML=pageHeading(t("Explore discoveries","Explorar descobertas"),t("Search by name or description, then narrow the results by category and creation type.","Pesquisa por nome ou descrição e depois filtra por categoria e tipo de criação."))+
    '<div class="discover-filter-row"><input id="explore-query" placeholder="'+t("Search discoveries…","Pesquisar descobertas…")+'" value="'+esc(query)+'">'+
    '<select id="explore-category"><option value="">'+t("All categories","Todas as categorias")+'</option></select>'+
    '<select id="explore-type"><option value="">'+t("All types","Todos os tipos")+'</option>'+
    ['software','website','physical_product','digital_product','music_audio','book_writing','video_film','business_service','education_project','game','art_design','other'].map(type=>'<option value="'+type+'">'+esc(type.replaceAll("_"," "))+'</option>').join("")+'</select>'+
    '<select id="explore-sort"><option value="newest">'+t("Newest","Mais recentes")+'</option><option value="popular">'+t("Popular","Popular")+'</option><option value="featured">'+t("Featured","Em destaque")+'</option></select></div>'+
    '<div id="explore-results"><div class="discover-empty">…</div></div><div id="explore-more" class="discover-more-wrap"></div>';
  try{
    const catData=await api("/public/categories");categories=catData.categories||[];
    document.querySelector("#explore-category").innerHTML+=[...categories].map(c=>'<option value="'+esc(c.slug)+'">'+esc(localizedCategoryName(c))+'</option>').join("");
    document.querySelector("#explore-category").value=url.searchParams.get("category")||"";
    document.querySelector("#explore-type").value=url.searchParams.get("type")||"";
    document.querySelector("#explore-sort").value=url.searchParams.get("sort")||"newest";
    let searchTimer=null;
    document.getElementById("explore-query").addEventListener("input",()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>loadExploreResults(true),260);});
    ["explore-category","explore-type","explore-sort"].forEach(id=>document.getElementById(id).addEventListener("change",()=>loadExploreResults(true)));
    await loadExploreResults(true);
  }catch(error){document.querySelector("#explore-results").innerHTML=messageHtml(t("Could not load filters.","Não foi possível carregar os filtros."));}
}
let explorePageNumber=1,exploreHasMore=false,exploreLoading=false;
async function loadExploreResults(reset=false){
  if(exploreLoading)return;
  exploreLoading=true;
  const result=document.querySelector("#explore-results");
  const more=document.querySelector("#explore-more");
  if(!result){exploreLoading=false;return;}
  if(reset){explorePageNumber=1;result.innerHTML='<div class="discover-loading"><span class="discover-spinner"></span></div>';}
  else if(!exploreHasMore){exploreLoading=false;return;}
  const params=new URLSearchParams();
  const q=document.querySelector("#explore-query").value.trim();
  const category=document.querySelector("#explore-category").value;
  const type=document.querySelector("#explore-type").value;
  const sort=document.querySelector("#explore-sort").value;
  const creator=new URL(location.href).searchParams.get("creator")||"";
  if(q)params.set("q",q);if(category)params.set("category",category);if(type)params.set("type",type);if(sort)params.set("sort",sort);if(creator)params.set("creator",creator);
  params.set("page",String(explorePageNumber));params.set("limit","20");
  try{
    const data=await api("/public/discoveries?"+params.toString());
    const html=(data.items||[]).map(cardHtml).join("");
    if(reset)result.innerHTML=html||'<div class="discover-empty">'+t("No discoveries match your search.","Não encontrámos projectos para esta pesquisa.")+'</div>';
    else if(html)result.insertAdjacentHTML("beforeend",html);
    exploreHasMore=Boolean(data.hasMore);explorePageNumber++;
    more.innerHTML=exploreHasMore?'<button class="discover-button discover-button-secondary" id="explore-load-more" type="button">'+t("Load more","Carregar mais")+'</button>':"";
    more.querySelector("#explore-load-more")?.addEventListener("click",()=>loadExploreResults(false));
    if(exploreHasMore&&"IntersectionObserver" in window){
      const button=more.querySelector("#explore-load-more");
      const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();loadExploreResults(false);}});
      if(button)observer.observe(button);
    }
  }catch(error){
    if(reset)result.innerHTML=messageHtml(t("Could not load discoveries. Check your connection and try again.","Não foi possível carregar os projectos. Verifica a ligação e tenta novamente."));
    more.innerHTML='<button class="discover-button discover-button-secondary" id="explore-retry" type="button">'+t("Try again","Tentar novamente")+'</button>';
    more.querySelector("#explore-retry")?.addEventListener("click",()=>loadExploreResults(reset));
  }finally{exploreLoading=false;}
}
async function categoryPage(slug){
  root.innerHTML='<div class="discover-loading"><span class="discover-spinner"></span></div>';
  try{
    const [catData,listData]=await Promise.all([
      api("/public/categories"),
      api("/public/discoveries?category="+encodeURIComponent(slug)+"&sort=featured&limit=40")
    ]);
    const category=(catData.categories||[]).find(item=>item.slug===slug);
    if(!category)throw new Error("category_not_found");
    const name=localizedCategoryName(category);
    const description=isPT?category.description_pt:category.description_en;
    root.innerHTML='<section class="discover-category-page"><a class="discover-text-link" href="'+prefix+'/">← '+t("All categories","Todas as categorias")+'</a>'+
      '<header class="discover-category-hero"><span class="discover-category-icon">'+(categoryIcons[category.id]||"✧")+'</span><div><span class="discover-eyebrow">'+t("Category","Categoria")+'</span><h1>'+esc(name)+'</h1><p>'+esc(description)+'</p></div></header>'+
      '<section class="discover-section"><div class="discover-section-head"><div><h2>'+t("Discoveries in this category","Descobertas nesta categoria")+'</h2><p>'+Number((listData.items||[]).length)+' '+t("results","resultados")+'</p></div></div>'+
      cardGrid(listData.items||[])+'</section></section>';
  }catch(error){
    root.innerHTML='<div class="discover-empty"><strong>'+t("Category not found","Categoria não encontrada")+'</strong>'+t("This category may no longer be available.","Esta categoria pode já não estar disponível.")+'</div>';
  }
}
async function discoveryPage(slug){
  root.innerHTML='<div class="discover-loading"><span class="discover-spinner"></span></div>';
  try{
    const [{discovery:d},commentsData]=await Promise.all([
      api("/public/discoveries/"+encodeURIComponent(slug)),
      api("/public/discoveries/"+encodeURIComponent(slug)+"/comments?page=1&limit=10").catch(()=>({comments:[]}))
    ]);
    const categoryNames=(d.categories||[]).map(c=>'<a class="discover-detail-category" href="'+prefix+'/categories/'+encodeURIComponent(c.slug)+'/">'+esc(isPT?c.name_pt:c.name_en)+'</a>').join("");
    const actionLabel=String(d.details?.primary_action_label||t("Open link","Abrir link")).trim();
    const gallery=(d.media||[]).filter(m=>m.media_role==="gallery");
    const galleryHtml=gallery.map(m=>'<figure class="discover-store-shot"><img loading="lazy" decoding="async" src="'+esc(optimizedImage(m.asset_url))+'" alt="'+esc(m.alt_text||d.title)+'"></figure>').join("");
    const labels={
      platforms:t("Platforms","Plataformas"),
      application_category:t("App category","Categoria da aplicação"),
      version:t("Version","Versão"),
      minimum_requirements:t("Minimum requirements","Requisitos mínimos"),
      tool_purpose:t("Purpose","Finalidade"),
      supported_devices:t("Supported devices","Dispositivos compatíveis"),
      access_model:t("Access","Acesso"),
      artist_name:t("Artist","Artista"),
      release_type:t("Release type","Tipo de lançamento"),
      genre:t("Genre","Género"),
      author:t("Author","Autor"),
      publisher:t("Publisher","Editora"),
      product_kind:t("Product type","Tipo de produto"),
      brand:t("Brand","Marca"),
      model:t("Model","Modelo"),
      project_type:t("Project type","Tipo de projeto"),
      target_audience:t("Target audience","Público-alvo"),
      learning_objectives:t("Learning objectives","Objetivos de aprendizagem"),
      player_mode:t("Player mode","Modo de jogo"),
      age_rating:t("Age rating","Classificação etária"),
      art_form:t("Art form","Forma artística"),
      artist:t("Artist","Artista"),
      medium_style:t("Medium or style","Técnica ou estilo")
    };
    const detailItems=Object.entries(d.details||{}).filter(([key,value])=>
      key!=="primary_action_label"&&value!==null&&value!==""&&
      !(Array.isArray(value)&&!value.length)
    ).map(([key,value])=>{
      const label=labels[key]||key.replaceAll("_"," ").replace(/\b\w/g,char=>char.toUpperCase());
      const text=Array.isArray(value)?value.join(", "):typeof value==="boolean"?(value?t("Yes","Sim"):t("No","Não")):String(value);
      return '<div class="discover-store-detail"><dt>'+esc(label)+'</dt><dd>'+esc(text)+'</dd></div>';
    }).join("");
    const description=String(d.description_markdown||"").split(/\n{2,}/)
      .filter(Boolean).map(paragraph=>'<p>'+esc(paragraph).replace(/\n/g,"<br>")+'</p>').join("");
    const cover=d.cover_url
      ?'<div class="discover-store-icon"><img decoding="async" src="'+esc(optimizedImage(d.cover_url,512))+'" alt="'+esc(d.title)+'"></div>'
      :'<div class="discover-store-icon discover-store-icon-placeholder">'+esc((d.title||"N").slice(0,1).toUpperCase())+'</div>';
    const priceLabel=d.pricing_model==="free"?t("Free","Gratuito"):
      d.pricing_model==="freemium"?t("Free · optional purchases","Gratuito · compras opcionais"):
      d.pricing_model==="not_applicable"?"":String(d.pricing_model||"").replaceAll("_"," ");
    const primary=d.primary_url
      ?'<a class="discover-store-primary" href="'+esc(d.primary_url)+'" target="_blank" rel="noopener noreferrer">'+esc(actionLabel)+' <span>↗</span></a>'
      :"";
    const linkSymbols={website:"↗",demo:"▶",download:"↓",video:"▶",store:"▣",source:"⌘",social:"◎",portfolio:"✦"};
    const otherLinks=(d.links||[]).map(link=>{
      let host="";
      try{host=new URL(link.url).hostname.replace(/^www\./,"");}catch{}
      const kind=String(link.link_type||"link").toLowerCase();
      const symbol=linkSymbols[kind]||"↗";
      const thumbnail=d.cover_url
        ?'<img loading="lazy" decoding="async" src="'+esc(optimizedImage(d.cover_url,256))+'" alt="">'
        :'<span aria-hidden="true">'+symbol+'</span>';
      return '<a class="discover-link-preview" href="'+esc(link.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(link.label)+' — '+esc(host)+'">'+
        '<span class="discover-link-thumb">'+thumbnail+'</span>'+
        '<span class="discover-link-copy"><small>'+esc(kind.replaceAll("_"," "))+'</small><strong>'+esc(link.label)+'</strong><span>'+esc(host)+'</span></span>'+
        '<span class="discover-link-arrow" aria-hidden="true">↗</span></a>';
    }).join("");
    const sharePreview='<section class="discover-share-preview" aria-label="'+t("Share preview","Pré-visualização da partilha")+'">'+
      '<div class="discover-share-art"><img loading="lazy" decoding="async" src="'+esc(optimizedImage(d.cover_url||"/discover-social.svg",640))+'" alt="'+esc(d.title)+'"></div>'+
      '<div class="discover-share-copy"><span class="discover-share-kicker">NEXAUREN DISCOVER</span>'+
      '<strong>'+esc(d.seo?.title||d.title)+'</strong><p>'+esc(d.seo?.description||d.tagline||d.short_description||"")+'</p>'+
      '<div class="discover-share-footer"><span>nexaurenstory.com</span><button class="discover-button discover-button-small" id="share-discovery" type="button">'+t("Share link","Partilhar link")+' ↗</button></div>'+
      '<div id="share-message" aria-live="polite"></div></div></section>';
    const detailsHtml=detailItems
      ?'<section class="discover-store-section"><div class="discover-section-head"><div><h2>'+t("Information and features","Informações e características")+'</h2></div></div><dl class="discover-store-details">'+detailItems+'</dl></section>'
      :"";
    const ratings=d.ratings||{count:0,average:null,distribution:[]};
    const ratingCount=Number(ratings.count||0);
    const ratingAverage=ratings.average==null?null:Number(ratings.average);
    const distribution=ratings.distribution||[5,4,3,2,1].map(rating=>({rating,count:0}));
    const ratingStars=score=>"★".repeat(score)+"☆".repeat(5-score);
    const ratingBars=distribution.map(item=>{
      const count=Number(item.count||0);
      const percent=ratingCount?Math.round(count/ratingCount*100):0;
      return '<div class="discover-rating-row"><span>'+Number(item.rating)+'</span><div class="discover-rating-track"><i style="width:'+percent+'%"></i></div><small>'+count+'</small></div>';
    }).join("");
    const reviewsHtml=(d.reviews||[]).map(review=>{
      const date=new Date(String(review.created_at||"").replace(" ","T")+"Z");
      const dateText=Number.isNaN(date.getTime())?String(review.created_at||""):date.toLocaleDateString(localeForNumbers,{year:"numeric",month:"short",day:"numeric"});
      return '<article class="discover-review-card"><div class="discover-review-head"><strong>'+esc(review.reviewer_name||t("Nex Creator","Nex Creator"))+'</strong><time>'+esc(dateText)+'</time></div><div class="discover-review-stars" aria-label="'+Number(review.rating)+' / 5">'+ratingStars(Number(review.rating))+'</div><p>'+esc(review.review_text)+'</p></article>';
    }).join("");
    const reviewAction=currentUser
      ?(currentUser.emailVerified?'<button class="discover-button discover-button-small" id="show-review-form" type="button">'+t("Write a review","Escrever uma crítica")+'</button>':'<p class="discover-small-note">'+t("Verify your email before rating this discovery.","Confirma o teu e-mail antes de classificar esta descoberta.")+' <a class="discover-text-link" href="'+prefix+'/studio/">'+t("Continue","Continuar")+'</a></p>')
      :'<a class="discover-button discover-button-small" href="'+prefix+'/studio/">'+t("Sign in to rate","Inicia sessão para classificar")+'</a>';
    const commentCards=(commentsData.comments||[]).map(comment=>'<article class="discover-comment-card"><div class="discover-comment-author">'+(comment.author_avatar?'<img src="'+esc(optimizedImage(comment.author_avatar,128))+'" alt="">':'<span>'+esc((comment.author_name||"N").slice(0,1))+'</span>')+'<div><strong>'+esc(comment.author_name||"Nex Creator")+'</strong><small>'+esc(String(comment.created_at||"").slice(0,16))+'</small></div></div><p>'+esc(comment.comment_text)+'</p></article>').join("");
    const commentsSection='<section class="discover-store-section discover-comments-section"><div class="discover-section-head"><div><h2>'+t("Community conversation","Conversa da comunidade")+'</h2><p>'+Number(d.comments_count||commentsData.comments?.length||0)+' '+t("comments","comentários")+'</p></div></div>'+
      (currentUser?'<form id="discovery-comment-form" class="discover-comment-form"><textarea name="comment_text" maxlength="1200" placeholder="'+t("Share a useful thought or ask a question…","Partilha uma opinião útil ou faz uma pergunta…")+'" required></textarea><div id="comment-message"></div><button class="discover-button discover-button-small" type="submit">'+t("Post comment","Publicar comentário")+'</button></form>':'<a class="discover-button discover-button-secondary" href="'+prefix+'/studio/">'+t("Sign in to join the conversation","Inicia sessão para participar")+'</a>')+
      '<div class="discover-comment-list">'+(commentCards||'<div class="discover-review-empty">'+t("No comments yet. Start a respectful conversation.","Ainda não há comentários. Começa uma conversa respeitosa.")+'</div>')+'</div></section>';
    const ratingsSection='<section class="discover-store-section discover-ratings-section"><div class="discover-section-head"><div><h2>'+t("Ratings and reviews","Classificações e críticas")+'</h2><p>'+t("Feedback from people who have explored this discovery.","Opiniões de pessoas que conheceram esta descoberta.")+'</p></div></div>'+
      '<div class="discover-rating-overview"><div class="discover-rating-score"><strong>'+(ratingAverage==null?"—":ratingAverage.toFixed(1).replace(".",language==="pt"?",":"."))+'</strong><span>'+ (ratingAverage==null?t("No ratings yet","Sem classificações"):ratingStars(Math.round(ratingAverage)))+'</span><small>'+ratingCount+' '+t("ratings","classificações")+'</small></div><div class="discover-rating-bars">'+ratingBars+'</div></div>'+
      '<div id="review-confirmation"></div><div class="discover-review-action">'+reviewAction+'</div>'+
      '<form class="discover-review-form" id="discovery-review-form" hidden><div class="discover-field"><label>'+t("Your rating","A tua classificação")+'</label><input type="hidden" name="rating" value=""><div class="discover-star-picker" role="group" aria-label="'+t("Choose a rating from one to five stars","Escolhe uma classificação de uma a cinco estrelas")+'">'+[1,2,3,4,5].map(value=>'<button type="button" class="discover-star-choice" data-rating="'+value+'" aria-label="'+value+' / 5" aria-pressed="false">★</button>').join("")+'</div></div><div class="discover-field"><label>'+t("Your review (optional)","A tua crítica (opcional)")+'</label><textarea name="review_text" maxlength="1600" placeholder="'+t("Share what you liked or what could be better…","Partilha o que gostaste ou o que pode melhorar…")+'"></textarea></div><div id="review-message"></div><button class="discover-button discover-button-small" type="submit">'+t("Publish review","Publicar crítica")+'</button></form>'+
      '<div class="discover-review-list">'+(reviewsHtml||'<div class="discover-review-empty">'+t("No written reviews yet. Be the first to share useful feedback.","Ainda não há críticas escritas. Sê a primeira pessoa a partilhar uma opinião útil.")+'</div>')+'</div></section>';
    root.innerHTML='<article class="discover-store-page"><header class="discover-store-hero">'+cover+
      '<div class="discover-store-heading"><div class="discover-card-meta"><span class="discover-chip">'+esc(d.item_type.replaceAll("_"," "))+'</span>'+categoryNames+'</div>'+
      '<h1 class="discover-detail-title">'+esc(d.title)+'</h1><p class="discover-store-tagline">'+esc(d.tagline)+'</p>'+
      '<div class="discover-store-creator-line"><a href="'+prefix+'/creators/'+encodeURIComponent(d.creator_handle)+'/"><img class="discover-store-creator-avatar" src="'+esc(optimizedImage(d.creator_avatar||"",128))+'" alt=""><span><small>'+t("Created by","Criado por")+'</small><strong>'+esc(d.creator_name)+'</strong></span></a><a class="discover-text-link" href="'+prefix+'/creators/'+encodeURIComponent(d.creator_handle)+'/">'+t("More work","Mais trabalhos")+' →</a></div>'+
      '<div class="discover-store-meta">'+(priceLabel?'<span>'+esc(priceLabel)+'</span>':"")+(d.language_code?'<span>'+esc(d.language_code.toUpperCase())+'</span>':"")+'</div></div></header>'+
      '<div class="discover-store-actions">'+primary+otherLinks+'</div>'+
      sharePreview+
      (galleryHtml?'<section class="discover-store-section"><div class="discover-section-head"><div><h2>'+t("Screenshots and gallery","Capturas de ecrã e galeria")+'</h2><p>'+t("Images from this creation","Imagens desta criação")+'</p></div></div><div class="discover-store-gallery">'+galleryHtml+'</div></section>':"")+
      '<section class="discover-store-section"><div class="discover-section-head"><div><h2>'+t("About this creation","Acerca desta criação")+'</h2></div></div><p class="discover-store-short-description">'+esc(d.short_description)+'</p><div class="discover-store-description">'+description+'</div></section>'+
      detailsHtml+
      ratingsSection+
      commentsSection+
      '<section class="discover-store-report"><button class="discover-button discover-button-quiet" id="report-discovery" type="button">'+t("Report this discovery","Denunciar esta descoberta")+'</button>'+
      '<form id="discovery-report-form" hidden><div class="discover-field"><label>'+t("Reason","Motivo")+'</label><select name="reason"><option value="spam">Spam</option><option value="misleading">'+t("Misleading","Enganoso")+'</option><option value="impersonation">'+t("Impersonation","Falsidade de identidade")+'</option><option value="harmful">'+t("Harmful content","Conteúdo prejudicial")+'</option><option value="copyright">'+t("Copyright","Direitos de autor")+'</option><option value="broken_link">'+t("Broken link","Link quebrado")+'</option><option value="privacy">'+t("Privacy","Privacidade")+'</option><option value="other">'+t("Other","Outro")+'</option></select></div>'+
      '<div class="discover-field"><label>'+t("Details (optional)","Detalhes (opcional)")+'</label><textarea name="details" maxlength="1200"></textarea></div><div id="report-message"></div><button class="discover-button discover-button-small" type="submit">'+t("Send report","Enviar denúncia")+'</button></form></section></article>';
    document.querySelector("#discovery-comment-form")?.addEventListener("submit",async event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      const message=document.querySelector("#comment-message");
      const button=event.currentTarget.querySelector('button[type="submit"]');
      const commentText=String(data.get("comment_text")||"").trim();
      if(commentText.length<2){message.innerHTML=messageHtml(t("Write a little more before posting.","Escreve um pouco mais antes de publicar."));return;}
      button.disabled=true;
      try{
        await api("/public/discoveries/"+encodeURIComponent(slug)+"/comments",{method:"POST",body:{comment_text:commentText},authenticated:true});
        await discoveryPage(slug);
        const confirmation=document.querySelector("#comment-message");
        if(confirmation)confirmation.innerHTML=messageHtml(t("Your comment has been published.","O teu comentário foi publicado."),"success");
      }catch(error){message.innerHTML=messageHtml(friendlyError(error));button.disabled=false;}
    });
    document.querySelectorAll(".discover-store-actions a[target='_blank'],.discover-link-preview[target='_blank']").forEach(link=>{
      link.addEventListener("click",()=>fetch(API+"/public/discoveries/"+encodeURIComponent(slug)+"/click",{
        method:"POST",keepalive:true,credentials:"same-origin"
      }).catch(()=>{}),{once:true});
    });
    const reviewToggle=document.querySelector("#show-review-form");
    const reviewForm=document.querySelector("#discovery-review-form");
    reviewToggle?.addEventListener("click",()=>{reviewForm.hidden=!reviewForm.hidden;});
    const ratingInput=reviewForm?.querySelector('[name="rating"]');
    reviewForm?.querySelectorAll("[data-rating]").forEach(button=>{
      button.addEventListener("click",()=>{
        ratingInput.value=button.dataset.rating;
        reviewForm.querySelectorAll("[data-rating]").forEach(star=>{
          const active=Number(star.dataset.rating)<=Number(ratingInput.value);
          star.classList.toggle("selected",active);
          star.setAttribute("aria-pressed",String(Number(star.dataset.rating)===Number(ratingInput.value)));
        });
      });
    });
    reviewForm?.addEventListener("submit",async event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      const message=document.querySelector("#review-message");
      if(!data.get("rating")){message.innerHTML=messageHtml(t("Choose a star rating first.","Escolhe primeiro uma classificação por estrelas."));return;}
      try{
        const submit=reviewForm.querySelector('button[type="submit"]');
        submit.disabled=true;
        message.innerHTML=messageHtml(t("Publishing your review…","A publicar a tua crítica…"),"success");
        await api("/public/discoveries/"+encodeURIComponent(slug)+"/reviews",{method:"POST",body:{rating:Number(data.get("rating")),review_text:data.get("review_text")},authenticated:true});
        await discoveryPage(slug);
        const success=document.querySelector("#review-message");
        const confirmation=document.querySelector("#review-confirmation");
        if(confirmation)confirmation.innerHTML=messageHtml(t("Your rating has been published. Thank you for your feedback.","A tua classificação foi publicada. Obrigado pela opinião."),"success");
      }catch(error){
        const submit=reviewForm.querySelector('button[type="submit"]');
        if(submit)submit.disabled=false;
        message.innerHTML=messageHtml(friendlyError(error));
      }
    });
    const shareButton=document.querySelector("#share-discovery");
    shareButton?.addEventListener("click",async()=>{
      const shareUrl=new URL(location.pathname,location.origin).toString();
      const shareData={title:d.seo?.title||d.title,text:d.tagline||d.short_description||"",url:shareUrl};
      const message=document.querySelector("#share-message");
      shareButton.disabled=true;
      try{
        if(navigator.share){
          await navigator.share(shareData);
          if(message)message.innerHTML=messageHtml(t("Share sheet opened.","Menu de partilha aberto."),"success");
        }else if(navigator.clipboard?.writeText){
          await navigator.clipboard.writeText(shareUrl);
          if(message)message.innerHTML=messageHtml(t("Link copied. Share it anywhere.","Link copiado. Partilha-o onde quiseres."),"success");
        }else{
          const field=document.createElement("textarea");
          field.value=shareUrl;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";
          document.body.appendChild(field);field.select();
          const copied=document.execCommand("copy");field.remove();
          if(!copied)throw new Error("clipboard_unavailable");
          if(message)message.innerHTML=messageHtml(t("Link copied. Share it anywhere.","Link copiado. Partilha-o onde quiseres."),"success");
        }
      }catch(error){
        if(error?.name!=="AbortError"&&message)message.innerHTML=messageHtml(t("Could not share automatically. Copy the page address from your browser.","Não foi possível partilhar automaticamente. Copia o endereço da página no navegador."));
      }finally{shareButton.disabled=false;}
    });
    const reportButton=document.querySelector("#report-discovery");
    const reportForm=document.querySelector("#discovery-report-form");
    reportButton?.addEventListener("click",()=>{reportForm.hidden=!reportForm.hidden;});
    reportForm?.addEventListener("submit",async event=>{
      event.preventDefault();
      const data=new FormData(event.currentTarget);
      const message=document.querySelector("#report-message");
      try{
        message.innerHTML=messageHtml(t("Sending report…","A enviar denúncia…"),"success");
        await api("/public/discoveries/"+encodeURIComponent(slug)+"/report",{method:"POST",body:{reason:data.get("reason"),details:data.get("details")}});
        message.innerHTML=messageHtml(t("Thank you. Your report has been received for review.","Obrigado. A tua denúncia foi recebida para análise."),"success");
        reportForm.reset();
        reportButton.disabled=true;
      }catch(error){message.innerHTML=messageHtml(friendlyError(error));}
    });
  }catch(error){
    root.innerHTML='<div class="discover-empty"><strong>'+t("Discovery not found","Descoberta não encontrada")+'</strong>'+t("This item may have been removed or is not public.","Este item pode ter sido removido ou ainda não está público.")+'</div>';
  }
}
async function creatorPage(handle){
  try{
    const {creator:c}=await api("/public/creators/"+encodeURIComponent(handle),{authenticated:Boolean(currentUser)});
    const avatar=c.avatar_url?'<img class="discover-avatar" src="'+esc(optimizedImage(c.avatar_url,256))+'" alt="">':'<span class="discover-avatar">'+esc((c.public_name||"N").slice(0,1))+'</span>';
    root.innerHTML='<section class="discover-creator-profile"><div class="discover-creator-identity">'+avatar+'<div><span class="discover-eyebrow">'+t("CREATOR PROFILE","PERFIL DE CRIADOR")+'</span><h1>'+esc(c.public_name)+'</h1><p>'+esc(c.headline||"")+'</p><small>@'+esc(c.handle)+' · '+esc(c.country_code||"")+'</small></div></div>'+
      '<div class="discover-creator-follow">'+followButtonMarkup(c.handle,c.is_following)+'<span><strong data-follower-count>'+Number(c.follower_count||0)+'</strong> '+t("followers","seguidores")+'</span><span>'+Number(c.published_count||0)+' '+t("published projects","projectos publicados")+'</span></div></section>'+
      '<section class="discover-section"><div class="discover-section-head"><div><h2>'+t("About","Sobre")+'</h2></div></div><p class="discover-prose">'+esc(c.biography||"")+'</p></section>'+
      '<section class="discover-section"><div class="discover-section-head"><div><h2>'+t("Published creations","Criações publicadas")+'</h2><p>'+t("Explore more work from this creator.","Explora outros trabalhos deste criador.")+'</p></div></div>'+cardGrid(c.discoveries||[])+'</section>'+
      '<div class="discover-more-wrap"><a class="discover-button discover-button-secondary" href="'+prefix+'/explore/?creator='+encodeURIComponent(c.handle)+'">'+t("See more work by this creator","Ver mais trabalhos deste criador")+' →</a></div>';
    bindFollowButtons(root);
  }catch(error){root.innerHTML='<div class="discover-empty"><strong>'+t("Creator not found","Criador não encontrado")+'</strong>'+messageHtml(friendlyError(error))+'</div>';}
}

function authScreen(){
  root.innerHTML='<section class="discover-auth-wrap"><span class="discover-eyebrow"><i></i>NEX CREATOR</span><h1>'+t("Your work deserves a place here.","O teu trabalho merece um espaço aqui.")+'</h1>'+
    '<p>'+t("Create an account or sign in to set up your public creator profile and manage your discoveries.","Cria uma conta ou inicia sessão para configurar o teu perfil público de criador e gerir as tuas descobertas.")+'</p>'+
    '<div class="discover-auth-tabs"><button type="button" data-auth-mode="signin" class="'+(authMode==="signin"?"active":"")+'">'+t("Sign in","Iniciar sessão")+'</button><button type="button" data-auth-mode="signup" class="'+(authMode==="signup"?"active":"")+'">'+t("Create account","Criar conta")+'</button></div>'+
    '<form id="discover-auth-form"><div class="discover-field"><label>'+t("Email address","Endereço de e-mail")+'</label><input type="email" name="email" autocomplete="email" required></div>'+
    '<div class="discover-field"><label>'+t("Password","Palavra-passe")+'</label><input type="password" name="password" minlength="8" autocomplete="'+(authMode==="signin"?"current-password":"new-password")+'" required></div>'+
    (authMode==="signup"?'<div class="discover-field"><label>'+t("Confirm password","Confirmar palavra-passe")+'</label><input type="password" name="password_confirm" minlength="8" required></div>':"")+
    '<div id="auth-message"></div><button class="discover-button" type="submit" style="width:100%">'+(authMode==="signin"?t("Sign in","Iniciar sessão"):t("Create my account","Criar a minha conta"))+'</button></form>'+
    '<div style="text-align:center;margin:17px 0;color:var(--muted);font-size:10px">— '+t("or continue with","ou continua com")+' —</div>'+
    '<button class="discover-button discover-button-secondary" id="google-signin" type="button" style="width:100%">Google</button>'+
    '<p class="discover-small-note" style="margin-top:18px">'+t("You must verify your email before creating a public creator profile or submitting a discovery.","Tens de verificar o teu e-mail antes de criares um perfil público de criador ou enviares uma descoberta.")+'</p></section>';
  root.querySelectorAll("[data-auth-mode]").forEach(button=>button.addEventListener("click",()=>{authMode=button.dataset.authMode;authScreen();}));
  document.querySelector("#discover-auth-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const email=String(data.get("email")||"").trim();
    const password=String(data.get("password")||"");
    const message=document.querySelector("#auth-message");
    try{
      message.innerHTML=messageHtml(t("Working…","A processar…"),"success");
      if(authMode==="signup"){
        if(password!==data.get("password_confirm"))throw new Error(t("Passwords do not match.","As palavras-passe não coincidem."));
        const credential=await createUserWithEmailAndPassword(auth,email,password);
        await sendEmailVerification(credential.user);
        message.innerHTML=messageHtml(t("Account created. Check your inbox and verify your email, then return here.","Conta criada. Verifica o teu e-mail e depois volta aqui."),"success");
      }else{
        await signInWithEmailAndPassword(auth,email,password);
      }
    }catch(error){message.innerHTML=messageHtml(friendlyError(error));}
  });
  document.querySelector("#google-signin").addEventListener("click",async()=>{
    try{await signInWithPopup(auth,googleProvider);}catch(error){document.querySelector("#auth-message").innerHTML=messageHtml(friendlyError(error));}
  });
}
function friendlyError(error){
  const code=error?.message||error?.code||"";
  const messages={
    "auth/email-already-in-use":t("This email already has an account. Sign in instead.","Este e-mail já tem uma conta. Inicia sessão."),
    "auth/invalid-credential":t("The email or password is incorrect.","O e-mail ou a palavra-passe estão incorretos."),
    "auth/weak-password":t("Use a stronger password with at least 8 characters.","Usa uma palavra-passe mais forte com pelo menos 8 caracteres."),
    "auth/popup-closed-by-user":t("Google sign-in was cancelled.","O início de sessão Google foi cancelado."),
    "verified_email_required":t("Verify your email before continuing.","Verifica o teu e-mail antes de continuar."),
    "creator_profile_required":t("Create your Nex Creator profile first.","Cria primeiro o teu perfil Nex Creator."),
    "creator_handle_unavailable":t("That public handle is already in use.","Esse identificador público já está a ser utilizado."),
    "invalid_token_claims":t("Your session is no longer valid. Sign in again.","A tua sessão já não é válida. Inicia sessão novamente."),
    "image_upload_not_configured":t("Image uploads are not configured yet. Use an HTTPS image link for now.","Os uploads de imagens ainda não estão configurados. Usa um link HTTPS por enquanto.")
  };
  return messages[code]||code.replaceAll("_"," ")||t("Something went wrong. Try again.","Ocorreu um erro. Tenta novamente.");
}
function verifyScreen(){
  root.innerHTML='<section class="discover-auth-wrap"><span class="discover-eyebrow"><i></i>NEX CREATOR</span><h1>'+t("Verify your email","Verifica o teu e-mail")+'</h1>'+
  '<p>'+t("Your account is signed in, but its email address has not been verified. Verify it to protect your creator profile and submissions.","A tua conta está ligada, mas o endereço de e-mail ainda não foi verificado. Verifica-o para proteger o teu perfil e as tuas submissões.")+'</p>'+
  '<div id="verify-message">'+messageHtml(t("Verification email sent. Check your inbox and spam folder.","E-mail de verificação enviado. Verifica a caixa de entrada e o spam."),"success")+'</div>'+
  '<button class="discover-button" id="verify-refresh" type="button">'+t("I have verified — check again","Já verifiquei — confirmar")+'</button> '+
  '<button class="discover-button discover-button-quiet" id="verify-resend" type="button">'+t("Resend email","Reenviar e-mail")+'</button> '+
  '<button class="discover-button discover-button-quiet" id="verify-signout" type="button">'+t("Sign out","Terminar sessão")+'</button></section>';
  document.querySelector("#verify-refresh").addEventListener("click",async()=>{await reload(currentUser);if(currentUser.emailVerified){location.reload();}else{document.querySelector("#verify-message").innerHTML=messageHtml(t("Email is still not verified.","O e-mail ainda não foi verificado."));}});
  document.querySelector("#verify-resend").addEventListener("click",async()=>{try{await sendEmailVerification(currentUser);document.querySelector("#verify-message").innerHTML=messageHtml(t("Verification email sent.","E-mail de verificação enviado."),"success");}catch(error){document.querySelector("#verify-message").innerHTML=messageHtml(friendlyError(error));}});
  document.querySelector("#verify-signout").addEventListener("click",()=>signOut(auth));
}
function profileForm(profile=null){
  const editing=Boolean(profile);
  const socialLinks=profile?.social_links_json?(()=>{try{return JSON.parse(profile.social_links_json)}catch{return {}}})():{};
  root.innerHTML='<div class="discover-studio"><div class="discover-studio-head"><div><h1>'+t("Nex Creator profile","Perfil Nex Creator")+'</h1><p>'+t("Introduce the person, team or business behind your work.","Apresenta a pessoa, equipa ou negócio por trás do teu trabalho.")+'</p></div></div>'+
  '<section class="discover-panel"><form id="creator-profile-form"><div class="discover-form-grid">'+
  field("public_name",t("Public name","Nome público"),profile?.public_name||"",{required:true,max:80,help:t("Your name, studio, team or business name.","O teu nome, estúdio, equipa ou negócio.")})+
  field("handle",t("Public handle","Identificador público"),profile?.handle||"",{required:true,max:30,help:t("3–30 letters, numbers or hyphens. Used in your profile link.","3–30 letras, números ou hífenes. Será usado no link do teu perfil.")})+
  selectField("account_kind",t("Creator type","Tipo de criador"),["person","team","business","studio","organization"],profile?.account_kind||"person")+
  field("headline",t("Headline","Frase de apresentação"),profile?.headline||"",{max:120,full:true,placeholder:t("What do you create?","O que crias?")})+
  textareaField("biography",t("Public biography","Biografia pública"),profile?.biography||"",{max:2400,full:true,required:true,help:t("Describe your work, experience, purpose and what people can expect from you.","Descreve o teu trabalho, experiência, objetivo e o que as pessoas podem esperar de ti.")})+
  field("avatar_url",t("Profile photo URL (optional)","Link da foto de perfil (opcional)"),profile?.avatar_url||"",{full:true,help:t("Paste a direct HTTPS image link, or upload a photo below.","Cola um link HTTPS direto para uma imagem ou envia uma foto abaixo.")})+
  '<div class="discover-field full"><label>'+t("Or upload a profile photo","Ou envia uma foto de perfil")+'</label><div class="discover-upload-row">'+(profile?.avatar_url?'<img class="discover-preview-image" src="'+esc(profile.avatar_url)+'" alt="">':'<div class="discover-preview-image" style="display:grid;place-items:center;color:var(--muted)">N</div>')+'<input id="creator-avatar-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"><span class="discover-small-note">'+t("JPG, PNG, WebP or AVIF · maximum 2 MiB","JPG, PNG, WebP ou AVIF · máximo 2 MiB")+'</span></div><div id="avatar-image-advisor"></div><div id="avatar-upload-message"></div></div>'+
  field("website_url",t("Website or portfolio","Website ou portefólio"),profile?.website_url||"",{max:2048,full:true,placeholder:"https://"})+
  field("country_code",t("Country code (optional)","Código do país (opcional)"),profile?.country_code||"",{max:2,placeholder:"MZ"})+
  field("region",t("Region or city (optional)","Região ou cidade (opcional)"),profile?.region||"",{max:80})+
  field("social_links",t("Social links","Redes sociais"),Object.entries(socialLinks).map(([k,v])=>k+" | "+v).join("\n"),{full:true,help:t("One link per line: platform | https://address. Example: instagram | https://…","Um link por linha: plataforma | https://endereço. Exemplo: instagram | https://…")})+
  field("expertise",t("Areas of work","Áreas de trabalho"),(profile?.expertise||(()=>{try{return JSON.parse(profile.expertise_json||"[]")}catch{return []}})()).join(", "),{full:true,help:t("Separate up to 8 areas with commas.","Separa até 8 áreas com vírgulas.")})+
  selectField("profile_language",t("Profile language","Idioma do perfil"),["en","pt"],profile?.profile_language||language)+
  selectField("visibility",t("Profile visibility","Visibilidade do perfil"),["public","private"],profile?.visibility||"public")+
  '</div><div id="profile-message"></div><div class="discover-form-actions"><span class="discover-small-note">'+t("Your email address and sign-in details will never appear publicly.","O teu e-mail e os dados de início de sessão nunca serão públicos.")+'</span><button class="discover-button" type="submit">'+t("Save creator profile","Guardar perfil de criador")+'</button></div></form></section></div>';
  document.querySelector("#creator-profile-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const expertise=String(form.get("expertise")||"").split(",").map(v=>v.trim()).filter(Boolean).slice(0,8);
    const body={
      public_name:form.get("public_name"),handle:String(form.get("handle")||"").toLowerCase(),
      account_kind:form.get("account_kind"),headline:form.get("headline"),biography:form.get("biography"),
      avatar_url:form.get("avatar_url")||null,website_url:form.get("website_url")||null,
      country_code:form.get("country_code")||null,region:form.get("region"),
      expertise,profile_language:form.get("profile_language"),visibility:form.get("visibility"),
      social_links:Object.fromEntries(String(form.get("social_links")||"").split("\n").map(line=>line.split("|").map(v=>v.trim())).filter(parts=>parts.length>=2&&parts[1]).map(parts=>[parts[0].toLowerCase(),parts[1]]))
    };
    try{
      const message=document.querySelector("#profile-message");message.innerHTML=messageHtml(t("Saving…","A guardar…"),"success");
      if(editing)await api("/me/creator-profile",{method:"PATCH",body,authenticated:true});
      else await api("/me/creator-profile",{method:"POST",body,authenticated:true});
      await renderStudio();
    }catch(error){document.querySelector("#profile-message").innerHTML=messageHtml(friendlyError(error));}
  });
  document.querySelector("#creator-avatar-file")?.addEventListener("change",event=>uploadImage(event.target.files?.[0],{purpose:"avatar",role:"avatar"}));
}
function field(name,label,value="",opts={}){
  return '<div class="discover-field '+(opts.full?"full":"")+'"><label for="field-'+esc(name)+'">'+esc(label)+(opts.required?' *':"")+'</label><input id="field-'+esc(name)+'" name="'+esc(name)+'" value="'+esc(value)+'" '+(opts.required?"required":"")+' '+(opts.max?'maxlength="'+opts.max+'"':"")+' '+(opts.placeholder?'placeholder="'+esc(opts.placeholder)+'"':"")+'>'+(opts.help?'<small>'+esc(opts.help)+'</small>':"")+'</div>';
}
function textareaField(name,label,value="",opts={}){
  return '<div class="discover-field '+(opts.full?"full":"")+'"><label for="field-'+esc(name)+'">'+esc(label)+(opts.required?' *':"")+'</label><textarea id="field-'+esc(name)+'" name="'+esc(name)+'" '+(opts.required?"required":"")+' '+(opts.max?'maxlength="'+opts.max+'"':"")+'>'+esc(value)+'</textarea>'+(opts.help?'<small>'+esc(opts.help)+'</small>':"")+'</div>';
}
function selectField(name,label,options,value,opts={}){
  return '<div class="discover-field '+(opts.full?"full":"")+'"><label for="field-'+esc(name)+'">'+esc(label)+'</label><select id="field-'+esc(name)+'" name="'+esc(name)+'">'+options.map(option=>'<option value="'+esc(option)+'" '+(option===value?"selected":"")+'>'+esc(option.replaceAll("_"," "))+'</option>').join("")+'</select></div>';
}
async function editCreatorInterests(){
  try{
    const [prefData,catData]=await Promise.all([api("/me/preferences",{authenticated:true}),api("/public/categories")]);
    const selected=new Set(prefData.preferences?.interests||[]);
    root.innerHTML=pageHeading(t("Tune your Discover feed","Personaliza o teu feed Discover"),t("Choose the categories you want to see more often. You can change these interests at any time.","Escolhe as categorias que queres ver com mais frequência. Podes alterar estas preferências quando quiseres."))+
      '<section class="discover-panel"><form id="creator-interests-form"><div class="discover-interest-grid">'+(catData.categories||[]).map(category=>
        '<label class="discover-interest-option"><input type="checkbox" value="'+esc(category.id)+'" '+(selected.has(category.id)?"checked":"")+'><span>'+esc(localizedCategoryName(category))+'</span></label>'
      ).join("")+'</div><div class="discover-interest-settings"><strong>'+t("Recommendation controls","Controlos de recomendação")+'</strong><p>'+t("Remove recommendations you do not want to see. You can start fresh at any time.","Remove recomendações que não queres ver. Podes recomeçar quando quiseres.")+'</p><button class="discover-button discover-button-quiet" type="button" id="reset-recommendations">'+t("Reset recommendations","Repor recomendações")+'</button></div><div id="creator-interests-message"></div><div class="discover-form-actions"><button class="discover-button discover-button-quiet" type="button" id="cancel-creator-interests">'+t("Cancel","Cancelar")+'</button><button class="discover-button" type="submit">'+t("Save interests","Guardar interesses")+' →</button></div></form></section>';
    document.querySelector("#reset-recommendations").addEventListener("click",async()=>{
      const button=document.querySelector("#reset-recommendations");
      button.disabled=true;
      try{
        await api("/me/recommendation-feedback",{method:"POST",body:{action:"reset"},authenticated:true});
        showTransientMessage(t("Recommendations have been reset.","As recomendações foram repostas."));
        await editCreatorInterests();
      }catch(error){
        document.querySelector("#creator-interests-message").innerHTML=messageHtml(friendlyError(error));
        button.disabled=false;
      }
    });
    document.querySelector("#cancel-creator-interests").addEventListener("click",renderStudio);
    document.querySelector("#creator-interests-form").addEventListener("submit",async event=>{
      event.preventDefault();
      const interests=[...event.currentTarget.querySelectorAll('input[type="checkbox"]:checked')].map(input=>input.value).slice(0,12);
      const message=document.querySelector("#creator-interests-message");
      if(!interests.length){message.innerHTML=messageHtml(t("Choose at least one interest.","Escolhe pelo menos um tema."));return;}
      try{await api("/me/preferences",{method:"PUT",body:{interests},authenticated:true});await renderStudio();}
      catch(error){message.innerHTML=messageHtml(friendlyError(error));}
    });
  }catch(error){root.innerHTML=messageHtml(friendlyError(error));}
}
function creatorAnalyticsHtml(analytics){
  const summary=analytics?.summary||{};
  const daily=analytics?.daily||[];
  const top=analytics?.top_discoveries||[];
  const maxViews=Math.max(1,...daily.map(day=>Number(day.views||0)));
  const chart=daily.length?daily.map(day=>{
    const views=Number(day.views||0);
    const height=Math.max(4,Math.round(views/maxViews*100));
    return '<span class="discover-analytics-bar" style="height:'+height+'%" title="'+esc(day.metric_date)+' · '+formatCount(views)+' '+t("views","visualizações")+'"></span>';
  }).join(""):'<div class="discover-analytics-empty">'+t("No performance data yet","Ainda não há dados de desempenho")+'</div>';
  const topHtml=top.length?'<div class="discover-top-performance-list">'+top.map((item,index)=>{
    const views=Number(item.views||0);
    const clicks=Number(item.clicks||0);
    const favorites=Number(item.favorites_count||0);
    const rate=views?Math.min(100,Math.round(clicks/views*100)):0;
    return '<a class="discover-top-performance-item" href="'+prefix+'/'+encodeURIComponent(item.slug)+'/">'+
      '<span class="discover-performance-rank">'+(index+1)+'</span><span class="discover-performance-name"><strong>'+esc(item.title)+'</strong><small>👁 '+formatCount(views)+'　↗ '+formatCount(clicks)+'　♥ '+formatCount(favorites)+'</small><i><b style="width:'+rate+'%"></b></i></span></a>';
  }).join("")+'</div>':'<div class="discover-analytics-empty">'+t("No published discoveries yet","Ainda não existem descobertas publicadas")+'</div>';
  return '<section class="discover-analytics-section">'+
    '<div class="discover-analytics-heading"><div><h2>'+t("Creator insights","Estatísticas do criador")+'</h2><p>'+t("Last 30 days","Últimos 30 dias")+'</p></div><span class="discover-live-mark"><i></i>'+t("Live metrics","Métricas actualizadas")+'</span></div>'+
    '<div class="discover-stats discover-performance-stats">'+
      '<div class="discover-stat"><strong>'+formatCount(summary.views)+'</strong><small>◉ '+t("Total views","Visualizações")+'</small></div>'+
      '<div class="discover-stat"><strong>'+formatCount(summary.clicks)+'</strong><small>↗ '+t("Outbound clicks","Cliques externos")+'</small></div>'+
      '<div class="discover-stat"><strong>'+formatCount(summary.favorites)+'</strong><small>♥ '+t("Favorites","Favoritos")+'</small></div>'+
      '<div class="discover-stat"><strong>'+formatCount(summary.comments)+'</strong><small>◌ '+t("Comments","Comentários")+'</small></div>'+
    '</div>'+
    '<div class="discover-analytics-grid"><section class="discover-analytics-card"><h3>'+t("Views over time","Visualizações ao longo do tempo")+'</h3><div class="discover-analytics-chart" role="img" aria-label="'+t("Daily project views during the last 30 days","Visualizações diárias dos projectos nos últimos 30 dias")+'">'+chart+'</div><div class="discover-analytics-chart-legend"><span>'+t("Daily views","Visualizações diárias")+'</span><strong>'+formatCount(summary.views)+' '+t("views","visualizações")+'</strong></div></section>'+
    '<section class="discover-analytics-card"><h3>'+t("Top performing discoveries","Projectos com melhor desempenho")+'</h3>'+topHtml+'</section></div>'+
  '</section>';
}
function creatorToolboxHtml(profile){
  const checks=[
    {label:t("Add a profile photo","Adicionar fotografia ao perfil"),done:Boolean(profile.avatar_url)},
    {label:t("Write a public biography","Escrever uma biografia pública"),done:Boolean(profile.biography)},
    {label:t("Add a portfolio or website","Adicionar portefólio ou website"),done:Boolean(profile.website_url)},
    {label:t("Publish your first discovery","Publicar a primeira descoberta"),done:Number(profile.published_count||0)>0}
  ];
  const done=checks.filter(check=>check.done).length;
  return '<section class="discover-creator-tools"><div class="discover-analytics-heading"><div><h2>'+t("Your creator toolbox","Ferramentas do criador")+'</h2><p>'+t("Prepare better visuals and improve your public profile.","Prepara melhores imagens e melhora o teu perfil público.")+'</p></div><span class="discover-tool-progress">'+done+'/4</span></div>'+
    '<div class="discover-creator-checklist">'+checks.map(check=>'<div class="discover-check-item '+(check.done?"is-done":"")+'"><span>'+(check.done?"✓":"○")+'</span>'+esc(check.label)+'</div>').join("")+'</div>'+
    '<div class="discover-tool-links">'+
      '<a href="/apps/image-tools/"><span>✦</span><strong>Image Tools</strong><small>'+t("All-in-one image editor","Editor de imagem completo")+'</small></a>'+
      '<a href="/tools/image-cropper/"><span>◩</span><strong>'+t("Image Cropper","Cortar imagem")+'</strong><small>'+t("Fit a cover to the right shape","Ajustar a capa ao formato certo")+'</small></a>'+
      '<a href="/tools/image-compressor/"><span>⇩</span><strong>'+t("Image Compressor","Comprimir imagem")+'</strong><small>'+t("Reduce file size before upload","Reduzir o tamanho antes do envio")+'</small></a>'+
      '<a href="/tools/image-convert/"><span>⇄</span><strong>'+t("Image Converter","Converter imagem")+'</strong><small>'+t("Prepare a supported image format","Preparar um formato compatível")+'</small></a>'+
      '<a href="/tools/image-info/"><span>ⓘ</span><strong>'+t("Image Info","Informação da imagem")+'</strong><small>'+t("Check dimensions and image data","Verificar dimensões e dados")+'</small></a>'+
    '</div></section>';
}
async function renderStudio(){
  if(!currentUser){authScreen();return;}
  if(!currentUser.emailVerified){verifyScreen();return;}
  try{
    const mine=await api("/me",{authenticated:true});
    if(!mine.creator_profile){profileForm();return;}
    const [list,analytics]=await Promise.all([
      api("/me/discoveries",{authenticated:true}),
      api("/me/analytics",{authenticated:true})
    ]);
    const items=list.discoveries||[];
    const published=items.filter(i=>i.status==="published").length;
    const pending=items.filter(i=>i.status==="pending_review"||i.pending_edit_status==="pending_review").length;
    const profile=mine.creator_profile;
    const publicProfileUrl=location.origin+prefix+"/creators/"+encodeURIComponent(profile.handle)+"/";
    root.innerHTML='<div class="discover-studio"><div class="discover-studio-head"><div><span class="discover-eyebrow"><i></i>NEX CREATOR</span><h1>'+t("Creator Studio","Área do criador")+'</h1><p>'+t("Manage your public presence and discoveries.","Gere a tua presença pública e as tuas descobertas.")+'</p></div><div class="discover-studio-actions"><a class="discover-button discover-button-secondary" href="'+prefix+'/creators/'+encodeURIComponent(profile.handle)+'/">'+t("View public profile","Ver perfil público")+' ↗</a> <button class="discover-button discover-button-quiet" id="edit-discover-interests">✦ '+t("Edit interests","Alterar interesses")+'</button> <button class="discover-button discover-button-quiet" id="share-creator-profile">↗ '+t("Share profile","Partilhar perfil")+'</button> <button class="discover-button discover-button-quiet" id="creator-signout">'+t("Sign out","Terminar sessão")+'</button></div></div>'+
    '<div class="discover-studio-grid"><aside class="discover-studio-nav"><button class="active">'+t("Overview","Visão geral")+'</button><button id="edit-public-profile">'+t("Public profile","Perfil público")+'</button><button id="new-discovery">'+t("+ Create discovery","+ Criar descoberta")+'</button></aside>'+
    '<div class="discover-panel"><h2>'+t("Welcome, ","Bem-vindo, ")+esc(profile.public_name)+'</h2><p class="discover-panel-intro">'+t("Your creator profile is ready. Create a discovery to introduce a product, project, service or creative work.","O teu perfil de criador está pronto. Cria uma descoberta para apresentar um produto, projeto, serviço ou trabalho criativo.")+'</p>'+
    '<div class="discover-stats"><div class="discover-stat"><strong>'+items.length+'</strong><small>'+t("Total discoveries","Total de descobertas")+'</small></div><div class="discover-stat"><strong>'+published+'</strong><small>'+t("Published","Publicadas")+'</small></div><div class="discover-stat"><strong>'+pending+'</strong><small>'+t("In review","Em revisão")+'</small></div></div>'+
    creatorAnalyticsHtml(analytics)+creatorToolboxHtml({...profile,published_count:published})+
    '<div class="discover-studio-list-heading"><h2>'+t("My discoveries","As minhas descobertas")+'</h2><button class="discover-button discover-button-small" id="new-discovery-inline">'+t("Create new","Criar nova")+'</button></div>'+
    (items.length?'<div class="discover-table-wrap"><table class="discover-table"><thead><tr><th>'+t("Name","Nome")+'</th><th>'+t("Type","Tipo")+'</th><th>'+t("Status","Estado")+'</th><th>'+t("Views","Visualizações")+'</th><th>'+t("Clicks","Cliques")+'</th><th>'+t("Favorites","Favoritos")+'</th><th></th></tr></thead><tbody>'+items.map(i=>{
      const pendingEdit=i.pending_edit_status;
      const status=i.status==="published"?(pendingEdit==="pending_review"?t("Published · changes in review","Publicado · alteração em revisão"):pendingEdit==="changes_requested"?t("Published · changes requested","Publicado · alterações pedidas"):pendingEdit==="draft"?t("Published · edit in progress","Publicado · edição em curso"):t("Published","Publicado")):i.status.replaceAll("_"," ");
      const canEdit=["draft","changes_requested"].includes(i.status)||(i.status==="published"&&pendingEdit!=="pending_review");
      return '<tr><td><strong>'+esc(i.title)+'</strong><small class="discover-table-subline">'+formatCount(i.recent_views)+' '+t("views","visualizações")+' · '+formatCount(i.recent_clicks)+' '+t("clicks","cliques")+'</small></td><td>'+esc(i.item_type.replaceAll("_"," "))+'</td><td><span class="discover-status">'+esc(status)+'</span></td><td>'+formatCount(i.recent_views)+'</td><td>'+formatCount(i.recent_clicks)+'</td><td>♥ '+formatCount(i.favorites_count)+'</td><td>'+(canEdit?'<a class="discover-text-link" href="'+prefix+'/studio/?edit='+encodeURIComponent(i.id)+'">'+t("Edit","Editar")+' →</a>':"")+'</td></tr>';
    }).join("")+'</tbody></table></div>':'<div class="discover-empty"><strong>'+t("Your first discovery starts here.","A tua primeira descoberta começa aqui.")+'</strong>'+t("Introduce the work you want people to find.","Apresenta o trabalho que queres que as pessoas encontrem.")+'</div>')+
    '</div></div></div>';
    document.querySelector("#creator-signout").addEventListener("click",()=>signOut(auth));
    document.querySelector("#edit-public-profile").addEventListener("click",()=>profileForm(profile));
    document.querySelector("#new-discovery").addEventListener("click",newDiscovery);
    document.querySelector("#new-discovery-inline").addEventListener("click",newDiscovery);
    document.querySelector("#edit-discover-interests").addEventListener("click",editCreatorInterests);
    document.querySelector("#share-creator-profile").addEventListener("click",async()=>{
      try{await navigator.clipboard.writeText(publicProfileUrl);showTransientMessage(t("Profile link copied","Link do perfil copiado"));}
      catch{window.prompt(t("Copy profile link","Copia o link do perfil"),publicProfileUrl);}
    });
  }catch(error){root.innerHTML=messageHtml(friendlyError(error));}
}
async function newDiscovery(){
  root.innerHTML='<div class="discover-studio"><div class="discover-studio-head"><div><h1>'+t("What are you sharing?","O que vais partilhar?")+'</h1><p>'+t("Choose the closest content type. The next step will provide a form designed for it.","Escolhe o tipo de conteúdo mais adequado. O próximo passo apresenta um formulário próprio.")+'</p></div></div><section class="discover-panel"><form id="new-discovery-form"><div class="discover-field"><label>'+t("Creation type","Tipo de criação")+'</label><select name="item_type">'+Object.entries(formSchemas.types).map(([key,item])=>'<option value="'+esc(key)+'">'+esc(pick(item.label))+'</option>').join("")+'</select></div><div class="discover-form-actions"><button class="discover-button discover-button-quiet" type="button" id="cancel-new">'+t("Cancel","Cancelar")+'</button><button class="discover-button" type="submit">'+t("Continue","Continuar")+' →</button></div></form></section></div>';
  document.querySelector("#cancel-new").addEventListener("click",renderStudio);
  document.querySelector("#new-discovery-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const type=new FormData(event.currentTarget).get("item_type");
    try{
      const {discovery}=await api("/me/discoveries",{method:"POST",authenticated:true,body:{item_type:type,title:"Untitled discovery",tagline:"Add a short tagline",short_description:"Add a short description of your creation."}});
      location.href=prefix+"/studio/?edit="+encodeURIComponent(discovery.id);
    }catch(error){root.insertAdjacentHTML("beforeend",messageHtml(friendlyError(error)));}
  });
}
function renderSchemaField(field,details={}){
  const key=field.key;
  const label=pick(field.label)||key.replaceAll("_"," ");
  const value=details[key]??"";
  const required=field.required?"required":"";
  const options=field.options||[];
  let control="";
  if(field.type==="textarea"||field.type==="richtext"){
    control='<textarea name="detail-'+esc(key)+'" '+required+' maxlength="'+(field.maxLength||4000)+'">'+esc(Array.isArray(value)?value.join(", "):value)+'</textarea>';
  }else if(field.type==="select"){
    control='<select name="detail-'+esc(key)+'" '+required+'><option value="">'+t("Choose…","Escolher…")+'</option>'+options.map(option=>'<option value="'+esc(option)+'" '+(value===option?"selected":"")+'>'+esc(option.replaceAll("_"," "))+'</option>').join("")+'</select>';
  }else if(["multi-select","text-list","link-list","url-list","key-value-list"].includes(field.type)){
    const text=Array.isArray(value)?value.join(", "):String(value||"");
    control='<input name="detail-'+esc(key)+'" value="'+esc(text)+'" '+required+' placeholder="'+t("Separate items with commas","Separa os itens com vírgulas")+'">';
  }else if(field.type==="checkbox"){
    control='<label class="discover-checkbox-line"><input type="checkbox" name="detail-'+esc(key)+'" '+(value===true?"checked":"")+' '+required+'> '+esc(label)+'</label>';
  }else if(field.type==="number"){
    control='<input type="number" name="detail-'+esc(key)+'" value="'+esc(value)+'" '+required+' '+(field.min!==undefined?'min="'+field.min+'"':"")+' '+(field.max!==undefined?'max="'+field.max+'"':"")+'>';
  }else if(field.type==="date"){
    control='<input type="date" name="detail-'+esc(key)+'" value="'+esc(value)+'" '+required+'>';
  }else{
    control='<input type="'+(field.type==="url"?"url":"text")+'" name="detail-'+esc(key)+'" value="'+esc(Array.isArray(value)?value.join(", "):value)+'" '+required+' '+(field.maxLength?'maxlength="'+field.maxLength+'"':"")+'>';
  }
  return '<div class="discover-field"><label>'+esc(label)+(field.required?" *":"")+'</label>'+control+'</div>';
}
async function discoveryEditor(id){
  root.innerHTML='<div class="discover-loading"><span class="discover-spinner"></span></div>';
  try{
    const [{discovery:liveDiscovery},catData]=await Promise.all([
      api("/me/discoveries/"+encodeURIComponent(id),{authenticated:true}),
      api("/public/categories")
    ]);
    if(liveDiscovery.status==="published"&&liveDiscovery.pending_edit?.status==="pending_review"){
      root.innerHTML='<div class="discover-info-panel"><h2>'+t("Changes under review","Alterações em revisão")+'</h2><p>'+t("Your published version remains visible while Nexauren reviews your proposed changes.","A versão publicada continua visível enquanto a Nexauren analisa as alterações propostas.")+'</p><a class="discover-text-link" href="'+prefix+'/studio/">'+t("Back to Creator Studio","Voltar à Área do Criador")+' →</a></div>';
      return;
    }
    const pendingSnapshot=liveDiscovery.pending_edit?.snapshot;
    const d=liveDiscovery.status==="published"&&pendingSnapshot?{
      ...liveDiscovery,...(pendingSnapshot.fields||{}),
      details:pendingSnapshot.fields?.details||liveDiscovery.details,
      categories:pendingSnapshot.categories||liveDiscovery.categories,
      tags:pendingSnapshot.tags||liveDiscovery.tags,
      media:pendingSnapshot.media||liveDiscovery.media,
      links:pendingSnapshot.links||liveDiscovery.links
    }:liveDiscovery;
    currentDiscovery=d;categories=catData.categories||[];
    originalCoverUrl=(d.media||[]).find(m=>m.role==="cover"||m.role==="logo")?.url||"";
    originalGalleryUrls=(d.media||[]).filter(m=>m.role==="gallery"&&m.source_type==="external_url").map(m=>m.url).join("\n");
    const typeSchema=formSchemas.types[d.item_type];
    const shared=formSchemas.shared.filter(f=>!["creator_rights_confirmation"].includes(f.key));
    const renderShared=f=>{
      const val=f.key==="categories"?(d.categories||[]).map(c=>c.id):
        f.key==="tags"?(d.tags||[]).map(tag=>tag.name_en):
        f.key==="cover"?originalCoverUrl:
        f.key==="primary_action_label"?(d.details?.primary_action_label||""):
        f.key==="price_amount_minor"?(d.price_amount_minor==null?"":Number(d.price_amount_minor)/100):
        d[f.key]??"";
      const label=pick(f.label)||f.key;
      if(f.key==="categories"){
        return '<div class="discover-field full"><label>'+esc(label)+' *</label><div class="discover-check-grid">'+categories.map(c=>'<label class="discover-check-pill"><input type="checkbox" name="category" value="'+esc(c.id)+'" '+(val.includes(c.id)?"checked":"")+'> '+esc(isPT?c.name_pt:c.name_en)+'</label>').join("")+'</div><small>'+t("Choose one primary category and up to three additional categories. The first selected category is primary.","Escolhe uma categoria principal e até três secundárias. A primeira selecionada será a principal.")+'</small></div>';
      }
      if(f.key==="tags"){
        return field("tags",label,Array.isArray(val)?val.join(", "):val,{full:true,required:true,help:t("Up to five tags, separated with commas.","Até cinco etiquetas, separadas por vírgulas.")});
      }
      if(f.key==="cover"){
        return '<div class="discover-field full"><label>'+esc(label)+' *</label><input name="cover_url" type="url" value="'+esc(val)+'" placeholder="https://…">'+
          '<div class="discover-upload-row"><input id="discovery-cover-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif"><span class="discover-small-note">'+t("Cover upload: JPG/PNG/WebP/AVIF · maximum 5 MiB.","Upload de capa: JPG/PNG/WebP/AVIF · máximo 5 MiB.")+'</span></div>'+
          '<div id="cover-image-advisor"></div><div id="cover-upload-message"></div>'+(val?'<img class="discover-preview-image" src="'+esc(val)+'" alt="">':"")+'</div>'+
        '<div class="discover-field full"><label>'+t("Gallery images","Imagens da galeria")+'</label><div class="discover-upload-row"><input id="discovery-gallery-files" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple><span class="discover-small-note">'+t("Up to 8 images in total, including the cover. Each image up to 5 MiB.","Até 8 imagens no total, incluindo a capa. Cada imagem até 5 MiB.")+'</span></div><div id="gallery-image-advisor"></div><div id="gallery-upload-message"></div><div id="gallery-preview" class="discover-upload-row">'+(d.media||[]).filter(m=>m.role==="gallery").map(m=>'<img class="discover-preview-image" src="'+esc(m.url)+'" alt="">').join("")+'</div></div>'+
        '<div class="discover-field full"><label>'+t("Additional gallery image URLs (one per line)","Links adicionais da galeria (um por linha)")+'</label><textarea name="gallery_urls">'+esc(originalGalleryUrls)+'</textarea><small>'+t("Use direct HTTPS image URLs. Uploaded images and linked images can be mixed.","Usa links HTTPS diretos para imagens. Podes misturar imagens enviadas e imagens por link.")+'</small></div>';
      }
      if(f.key==="primary_action_label"){
        return field(f.key,label,val,{full:true,max:f.maxLength,help:pick(f.help)});
      }
      if(f.key==="price_amount_minor"){
        return field("price_amount",label,val,{});
      }
      if(f.key==="country_code"){
        return field(f.key,label,val,{max:2,placeholder:"MZ"});
      }
      if(f.type==="select"){
        return selectField(f.key,label,f.options||[],val);
      }
      if(f.type==="textarea"||f.type==="richtext")return textareaField(f.key,label,val,{full:true,required:f.required,max:f.maxLength});
      return field(f.key,label,val,{full:["primary_url"].includes(f.key),required:f.required,max:f.maxLength,placeholder:f.key==="primary_url"?"https://":""});
    };
    const typeSections=(typeSchema.sections||[]).map(section=>'<div class="discover-form-section"><h3>'+esc(pick(section.title))+'</h3><div class="discover-form-grid">'+(section.fields||[]).map(f=>renderSchemaField(f,d.details||{})).join("")+'</div></div>').join("");
    const publishedEdit=d.status==="published";
    root.innerHTML='<div class="discover-studio"><div class="discover-studio-head"><div><h1>'+t("Discovery editor","Editor de descoberta")+'</h1><p>'+(publishedEdit?t("Edit your published discovery. The live version will stay online until approval.","Edita a tua descoberta publicada. A versão actual continuará online até à aprovação."):t("Complete the details, save a draft and submit it when ready.","Preenche os detalhes, guarda como rascunho e envia quando estiver pronto."))+'</p></div><span class="discover-status">'+(publishedEdit?t("Published · editing","Publicado · em edição"):esc(d.status.replaceAll("_"," ")))+'</span></div>'+
    ((d.pending_edit?.creator_message||d.moderation_history?.[0]?.creator_message)?'<div class="discover-info-panel"><h2>'+t("Feedback from Nexauren Review","Observações da revisão Nexauren")+'</h2><p class="discover-prose">'+esc(d.pending_edit?.creator_message||d.moderation_history[0].creator_message)+'</p></div>':"")+
    '<section class="discover-panel"><form id="discovery-editor-form"><div class="discover-form-grid">'+
    field("title",t("Name or title","Nome ou título"),d.title,{required:true,max:80})+
    field("tagline",t("Short tagline","Frase curta"),d.tagline,{required:true,max:100})+
    textareaField("short_description",t("Short description","Descrição curta"),d.short_description,{required:true,max:280,full:true})+
    textareaField("description_markdown",t("Full description","Descrição completa"),d.description_markdown,{required:true,max:8000,full:true,help:t("Explain what it is, who it helps, its main features and what makes it useful.","Explica o que é, quem ajuda, as principais características e a sua utilidade.")})+
    field("primary_url",t("Main official link","Link oficial principal"),d.primary_url||"",{full:true,required:true,placeholder:"https://",max:2048})+
    '<div class="discover-field"><label>'+t("Content language","Idioma do conteúdo")+'</label><select name="language_code">'+["en","pt","multi","other"].map(v=>'<option value="'+v+'" '+(d.language_code===v?"selected":"")+'>'+v.toUpperCase()+'</option>').join("")+'</select></div>'+
    '<div class="discover-field"><label>'+t("Pricing model","Modelo de preço")+'</label><select name="pricing_model">'+["not_applicable","free","freemium","one_time","subscription","quote","varies"].map(v=>'<option value="'+v+'" '+(d.pricing_model===v?"selected":"")+'>'+esc(v.replaceAll("_"," "))+'</option>').join("")+'</select></div>'+
    '<div class="discover-field"><label>'+t("Price (optional)","Preço (opcional)")+'</label><input type="number" name="price_amount" min="0" step="0.01" value="'+esc(d.price_amount_minor==null?"":Number(d.price_amount_minor)/100)+'"></div>'+
    '<div class="discover-field"><label>'+t("Currency","Moeda")+'</label><input name="price_currency" maxlength="3" value="'+esc(d.price_currency||"USD")+'"></div>'+
    shared.filter(f=>["categories","tags","cover","primary_action_label"].includes(f.key)).map(renderShared).join("")+
    '</div>'+typeSections+
    '<div class="discover-form-section"><h3>'+t("Additional destination links","Links adicionais")+'</h3><div class="discover-form-grid">'+
    '<div class="discover-field full"><label>'+t("Extra links","Links extra")+'</label><textarea name="extra_links" placeholder="'+t("One per line: label | https://address | link type","Um por linha: nome | https://endereço | tipo de link")+'">'+esc((d.links||[]).map(l=>l.label+" | "+l.url+" | "+l.type).join("\n"))+'</textarea><small>'+t("Examples: Demo | https://… | demo","Exemplo: Demonstração | https://… | demo")+'</small></div></div></div>'+
    '<div class="discover-form-section"><label class="discover-checkbox-line"><input type="checkbox" name="rights_confirmed" required> '+t("I confirm that I own or have permission to publish the content, images and links in this submission.","Confirmo que sou titular ou tenho autorização para publicar o conteúdo, imagens e links desta submissão.")+'</label></div>'+
    '<div id="editor-message"></div><div class="discover-form-actions"><button type="button" class="discover-button discover-button-quiet" id="back-to-studio">'+t("Back to studio","Voltar à área do criador")+'</button><div><button type="button" class="discover-button discover-button-secondary" id="save-draft">'+(publishedEdit?t("Save changes","Guardar alterações"):t("Save draft","Guardar rascunho"))+'</button> <button type="submit" class="discover-button">'+(publishedEdit?t("Send changes for review","Enviar alterações para revisão"):t("Submit for review","Enviar para revisão"))+' →</button></div></div></form></section></div>';
    document.querySelector("#back-to-studio").addEventListener("click",()=>{location.href=prefix+"/studio/";});
    document.querySelector("#discovery-cover-file").addEventListener("change",event=>uploadImage(event.target.files?.[0],{purpose:"discovery_media",role:"cover",discoveryId:id}));
    document.querySelector("#discovery-gallery-files").addEventListener("change",async event=>{
      const files=[...(event.target.files||[])];
      const remaining=Math.max(0,8-(currentDiscovery.media||[]).length);
      if(files.length>remaining){document.querySelector("#gallery-upload-message").innerHTML=messageHtml(t("There are not enough image slots remaining.","Não há espaço para tantas imagens."));return;}
      for(const file of files)await uploadImage(file,{purpose:"discovery_media",role:"gallery",discoveryId:id});
      event.target.value="";
    });
    document.querySelector("#save-draft").addEventListener("click",()=>saveDiscovery(id,false));
    document.querySelector("#discovery-editor-form").addEventListener("submit",event=>{event.preventDefault();saveDiscovery(id,true);});
  }catch(error){root.innerHTML='<div class="discover-empty"><strong>'+t("Could not open this draft","Não foi possível abrir este rascunho")+'</strong>'+esc(friendlyError(error))+'</div>';}
}
function getFormValues(){
  const form=document.querySelector("#discovery-editor-form");
  const fd=new FormData(form);
  const details={};
  for(const [key,value] of fd.entries()){
    if(key.startsWith("detail-")){
      const detailKey=key.slice(7);
      const fieldDef=Object.values(formSchemas.types[currentDiscovery.item_type].sections||[]).flatMap(s=>s.fields||[]).find(f=>f.key===detailKey);
      if(fieldDef&&["multi-select","text-list","link-list","url-list","key-value-list"].includes(fieldDef.type))details[detailKey]=String(value).split(",").map(v=>v.trim()).filter(Boolean);
      else if(fieldDef?.type==="number")details[detailKey]=Number(value);
      else details[detailKey]=value;
    }
  }
  for(const fieldDef of Object.values(formSchemas.types[currentDiscovery.item_type].sections||[]).flatMap(s=>s.fields||[])){
    if(fieldDef.type==="checkbox")details[fieldDef.key]=Boolean(form.querySelector('[name="detail-'+CSS.escape(fieldDef.key)+'"]')?.checked);
  }
  details.primary_action_label=String(fd.get("primary_action_label")||"").trim();
  const categoriesSelected=[...form.querySelectorAll('input[name="category"]:checked')].map(el=>el.value);
  const tags=String(fd.get("tags")||"").split(",").map(v=>v.trim()).filter(Boolean).slice(0,5);
  const links=String(fd.get("extra_links")||"").split("\n").map(line=>line.split("|").map(v=>v.trim())).filter(parts=>parts.length>=2&&parts[1]).map(parts=>({label:parts[0]||parts[2]||"Link",url:parts[1],type:parts[2]||"other"}));
  return {fd,details,categoriesSelected,tags,links};
}
async function saveDiscovery(id,submit){
  const publishedEdit=currentDiscovery?.status==="published";
  const {fd,details,categoriesSelected,tags,links}=getFormValues();
  const priceValue=fd.get("price_amount");
  const body={
    title:fd.get("title"),tagline:fd.get("tagline"),short_description:fd.get("short_description"),
    description_markdown:fd.get("description_markdown"),primary_url:fd.get("primary_url")||null,
    language_code:fd.get("language_code"),pricing_model:fd.get("pricing_model"),
    price_amount_minor:priceValue===""||priceValue===null?null:Math.round(Number(priceValue)*100),
    price_currency:fd.get("price_currency")||null,details,
    categories:categoriesSelected.map((id,index)=>({id,is_primary:index===0})),tags,links
  };
  const coverUrl=String(fd.get("cover_url")||"").trim();
  const galleryUrls=String(fd.get("gallery_urls")||"").split("\n").map(v=>v.trim()).filter(Boolean);
  const galleryChanged=galleryUrls.join("\n")!==originalGalleryUrls;
  const coverChanged=coverUrl!==originalCoverUrl;
  if(coverChanged||galleryChanged){
    const media=[];
    if(coverUrl&&(coverChanged||(currentDiscovery.media||[]).some(m=>(m.role==="cover"||m.role==="logo")&&m.source_type==="external_url")))media.push({role:"cover",url:coverUrl,alt_text:String(fd.get("title")||"")});
    galleryUrls.forEach(url=>media.push({role:"gallery",url,alt_text:String(fd.get("title")||"")}));
    body.media=media;
    body.replace_cover=coverChanged;
  }
  try{
    const msg=document.querySelector("#editor-message");
    msg.innerHTML=messageHtml(submit?t("Validating submission…","A validar a submissão…"):t("Saving draft…","A guardar o rascunho…"),"success");
    await api("/me/discoveries/"+encodeURIComponent(id),{method:"PATCH",body,authenticated:true});
    if(submit){
      await api("/me/discoveries/"+encodeURIComponent(id)+(publishedEdit?"/submit-edit":"/submit"),{method:"POST",body:{rights_confirmed:fd.get("rights_confirmed")==="on"},authenticated:true});
      location.href=prefix+"/studio/";
    }else{
      msg.innerHTML=messageHtml(publishedEdit?t("Changes saved as a private proposal. The published version is unchanged.","Alterações guardadas como proposta privada. A versão publicada não foi alterada."):t("Draft saved. You can continue editing at any time.","Rascunho guardado. Podes continuar a editar quando quiseres."),"success");
      originalCoverUrl=coverUrl||originalCoverUrl;
      originalGalleryUrls=String(fd.get("gallery_urls")||"").split("\n").map(v=>v.trim()).filter(Boolean).join("\n");
      const fresh=await api("/me/discoveries/"+encodeURIComponent(id),{authenticated:true}).then(r=>r.discovery);
      const snap=fresh.pending_edit?.snapshot;
      currentDiscovery=fresh.status==="published"&&snap?{...fresh,...(snap.fields||{}),details:snap.fields?.details||fresh.details,
        categories:snap.categories||fresh.categories,tags:snap.tags||fresh.tags,media:snap.media||fresh.media,links:snap.links||fresh.links}:fresh;
    }
  }catch(error){
    document.querySelector("#editor-message").innerHTML=messageHtml(friendlyError(error)+(error.details?.errors?" · "+error.details.errors.map(e=>e.field).join(", "):""));
  }
}
async function inspectCreatorImage(file,{purpose,role}){
  const targetId=purpose==="avatar"?"avatar-image-advisor":role==="gallery"?"gallery-image-advisor":"cover-image-advisor";
  const target=document.getElementById(targetId);
  if(!target||!file)return;
  const limitBytes=(purpose==="avatar"?2:5)*1024*1024;
  const allowed=["image/jpeg","image/png","image/webp","image/avif"];
  const recommendations=[];
  if(file.size>limitBytes)recommendations.push({title:t("Compress this image","Comprimir esta imagem"),detail:t("The selected file is above the upload limit. Reduce its size before trying again.","O ficheiro ultrapassa o limite de envio. Reduz o tamanho antes de tentar novamente."),url:"/tools/image-compressor/"});
  if(!allowed.includes(file.type))recommendations.push({title:t("Convert the image format","Converter o formato da imagem"),detail:t("Use a supported JPG, PNG, WebP or AVIF format.","Usa um formato compatível: JPG, PNG, WebP ou AVIF."),url:"/tools/image-convert/"});
  let width=0,height=0;
  if(allowed.includes(file.type)&&typeof createImageBitmap==="function"){
    try{
      const bitmap=await createImageBitmap(file);
      width=bitmap.width;height=bitmap.height;bitmap.close?.();
    }catch{}
  }
  if(width&&height&&role==="cover"){
    const ratio=width/height;
    if(ratio<1.25||ratio>2.15)recommendations.push({title:t("Crop this cover to a landscape shape","Cortar a capa para formato horizontal"),detail:t("Wide covers are easier to read in discovery cards. Keep the main subject near the centre.","Capas horizontais funcionam melhor nos cartões. Mantém o elemento principal perto do centro."),url:"/tools/image-cropper/"});
    if(width<900||height<500)recommendations.push({title:t("Choose a higher-resolution original","Escolher uma imagem original com maior resolução"),detail:t("This image may look soft on large cards. Check its dimensions before publishing.","A imagem pode perder nitidez em cartões grandes. Verifica as dimensões antes de publicar."),url:"/tools/image-info/"});
  }
  if(recommendations.length){
    target.innerHTML='<div class="discover-image-advisor"><strong>✦ '+t("Image assistant","Assistente de imagem")+'</strong>'+recommendations.map(item=>'<div class="discover-image-advisor-item"><span><b>'+esc(item.title)+'</b><small>'+esc(item.detail)+'</small></span><a href="'+item.url+'" target="_blank" rel="noopener">'+t("Open tool","Abrir ferramenta")+' ↗</a></div>').join("")+'</div>';
  }else{
    target.innerHTML='<div class="discover-image-advisor is-ready"><strong>✓ '+t("File meets the technical requirements","O ficheiro cumpre os requisitos técnicos")+'</strong><small>'+t("This checks format, size and dimensions. Content is reviewed separately after submission.","Esta verificação cobre formato, tamanho e dimensões. O conteúdo é revisto separadamente após o envio.")+'</small>'+(width&&height?'<small>'+width+' × '+height+' px · '+(file.size/1024/1024).toFixed(1)+' MiB</small>':"")+'</div>';
  }
  return {width,height,recommendations};
}
async function uploadImage(file,{purpose,role,discoveryId=null}){
  if(!file)return;
  const messageId=purpose==="avatar"?"avatar-upload-message":role==="gallery"?"gallery-upload-message":"cover-upload-message";
  const message=document.getElementById(messageId);
  const allowed=["image/jpeg","image/png","image/webp","image/avif"];
  const inspected=await inspectCreatorImage(file,{purpose,role});
  const maxBytes=(purpose==="avatar"?2:5)*1024*1024;
  if(file.size>maxBytes){
    if(message)message.innerHTML=messageHtml(t("Image exceeds the size limit.","A imagem excede o limite de tamanho.")+" "+t("Use the image compressor, then try again.","Usa o compressor de imagens e tenta novamente."));
    return;
  }
  if(!allowed.includes(file.type)){
    if(message)message.innerHTML=messageHtml(t("Choose a JPG, PNG, WebP or AVIF image.","Escolhe uma imagem JPG, PNG, WebP ou AVIF.")+" "+t("Use the image converter to prepare a supported format.","Usa o conversor de imagens para preparar um formato compatível."));
    return;
  }
  try{
    if(message)message.innerHTML=messageHtml(t("Preparing secure upload…","A preparar o envio seguro…"),"success");
    const authData=await api("/me/uploads/auth",{method:"POST",authenticated:true,body:{purpose,role,discovery_id:discoveryId,size:file.size,mime_type:file.type,file_name:file.name}});
    const form=new FormData();
    form.append("file",file);form.append("fileName",file.name);
    form.append("publicKey",authData.publicKey);form.append("token",authData.token);
    form.append("signature",authData.signature);form.append("expire",String(authData.expire));
    form.append("folder",authData.folder);form.append("useUniqueFileName","true");form.append("overwriteFile","false");
    form.append("checks", '"file.size" <= '+authData.uploadContext.maxBytes);
    if(message)message.innerHTML=messageHtml(t("Uploading image…","A enviar imagem…"),"success");
    const upload=await fetch("https://upload.imagekit.io/api/v1/files/upload",{method:"POST",body:form});
    const uploaded=await upload.json();
    if(!upload.ok)throw new Error(uploaded.message||"imagekit_upload_failed");
    const completed=await api("/me/uploads/complete",{method:"POST",authenticated:true,body:{file_id:uploaded.fileId,purpose,role,discovery_id:discoveryId}});
    if(purpose==="avatar"){
      if(message)message.innerHTML=messageHtml(t("Photo uploaded and saved.","Foto enviada e guardada."),"success");
      await renderStudio();
    }else if(role==="cover"){
      const input=document.querySelector('[name="cover_url"]');
      if(input)input.value=completed.media.url;
      originalCoverUrl=completed.media.url;
      currentDiscovery.media=(currentDiscovery.media||[]).filter(m=>m.role!=="cover"&&m.role!=="logo").concat([{...completed.media,role:"cover",source_type:"imagekit"}]);
      if(message)message.innerHTML=messageHtml(t("Cover uploaded and attached to this draft.","Capa enviada e associada ao rascunho."),"success");
    }else{
      currentDiscovery.media=(currentDiscovery.media||[]).concat([{...completed.media,role:"gallery",source_type:"imagekit"}]);
      const preview=document.querySelector("#gallery-preview");
      if(preview)preview.insertAdjacentHTML("beforeend",'<img class="discover-preview-image" src="'+esc(completed.media.url)+'" alt="">');
      if(message)message.innerHTML=messageHtml(t("Gallery image uploaded and attached.","Imagem da galeria enviada e associada."),"success");
    }
  }catch(error){if(message)message.innerHTML=messageHtml(friendlyError(error));}
}
async function startStudio(){
  try{
    formSchemas=await fetch("/data/discover/form-schemas.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw new Error("form_schema_unavailable");return r.json();});
    if(location.search.includes("edit=")){
      const id=new URLSearchParams(location.search).get("edit");
      if(id)await discoveryEditor(id);else await renderStudio();
    }else await renderStudio();
  }catch(error){root.innerHTML=messageHtml(t("Creator tools are temporarily unavailable.","As ferramentas do criador estão temporariamente indisponíveis."));}
}
function rightsRequestPage(){
  root.innerHTML=pageHeading(t("Rights and removal request","Pedido de direitos e remoção"),t("Use this form to report a copyright, trademark or privacy concern about content on Nexauren Discover. Provide accurate details so the team can review your request.","Usa este formulário para comunicar uma preocupação relativa a direitos de autor, marca ou privacidade sobre conteúdo na Nexauren Discover. Fornece detalhes corretos para que a equipa possa analisar o pedido."))+
    '<section class="discover-panel"><form id="rights-request-form"><div class="discover-form-grid">'+
    field("claimant_name",t("Full name or organisation","Nome completo ou organização"),"",{required:true,max:120})+
    field("claimant_email",t("Contact email","E-mail de contacto"),"",{required:true,max:254})+
    '<div class="discover-field"><label>'+t("Request type","Tipo de pedido")+'</label><select name="claim_type"><option value="copyright">'+t("Copyright","Direitos de autor")+'</option><option value="trademark">'+t("Trademark","Marca registada")+'</option><option value="privacy">'+t("Privacy","Privacidade")+'</option><option value="other">'+t("Other","Outro")+'</option></select></div>'+
    field("target_url",t("URL of the content","URL do conteúdo"),"",{required:true,max:2048,full:true,placeholder:"https://"})+
    textareaField("description",t("Describe your request","Descreve o teu pedido"),"",{required:true,max:4000,full:true})+
    textareaField("evidence_urls",t("Evidence links (optional, one per line)","Links de prova (opcional, um por linha)"),"",{max:2000,full:true,help:t("Provide public HTTPS links to relevant evidence. Do not send passwords or sensitive personal documents.","Fornece links HTTPS públicos para provas relevantes. Não envies palavras-passe ou documentos pessoais sensíveis.")})+
    '</div><div id="rights-request-message"></div><div class="discover-form-actions"><span class="discover-small-note">'+t("Submitting a request does not guarantee removal. The team will review the information.","O envio de um pedido não garante a remoção. A equipa irá analisar as informações.")+'</span><button class="discover-button" type="submit">'+t("Submit request","Enviar pedido")+'</button></div></form></section>';
  document.querySelector("#rights-request-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const message=document.querySelector("#rights-request-message");
    try{
      const evidence=String(data.get("evidence_urls")||"").split("\\n").map(v=>v.trim()).filter(Boolean);
      message.innerHTML=messageHtml(t("Submitting request…","A enviar pedido…"),"success");
      const result=await api("/public/rights-requests",{method:"POST",body:{
        claimant_name:data.get("claimant_name"),claimant_email:data.get("claimant_email"),
        claim_type:data.get("claim_type"),target_url:data.get("target_url"),
        description:data.get("description"),evidence_urls:evidence
      }});
      message.innerHTML=messageHtml(t("Your request was received. Reference: ","O teu pedido foi recebido. Referência: ")+result.request.id,"success");
      event.currentTarget.reset();
    }catch(error){message.innerHTML=messageHtml(friendlyError(error));}
  });
}

function creatorDirectory(){
  root.innerHTML=pageHeading(t("Meet the creators","Conhece os criadores"),t("Discover the people, teams and businesses behind the work.","Descobre as pessoas, equipas e negócios por trás dos projetos."))+
    '<div class="discover-filter-row"><input id="creator-search" placeholder="'+t("Search creators and interests…","Pesquisar criadores e interesses…")+'"></div><div id="creator-directory" class="discover-empty">…</div><div id="creator-more" class="discover-more-wrap"></div>';
  let page=1,hasMore=true,loading=false,query="";
  const load=async(reset=false)=>{
    if(loading||(!reset&&!hasMore))return;
    loading=true;
    const target=document.querySelector("#creator-directory"),more=document.querySelector("#creator-more");
    if(reset){page=1;hasMore=true;target.innerHTML='<div class="discover-loading"><span class="discover-spinner"></span></div>';}
    try{
      const result=await api("/public/creators?limit=10&page="+page+"&q="+encodeURIComponent(query),{authenticated:Boolean(currentUser)});
      const html=(result.creators||[]).map(c=>'<article class="discover-creator-mini"><a href="'+prefix+'/creators/'+encodeURIComponent(c.handle)+'/"><img loading="lazy" src="'+esc(optimizedImage(c.avatar_url||"",256))+'" alt=""><strong>'+esc(c.public_name)+'</strong><small>@'+esc(c.handle)+' · '+Number(c.follower_count||0)+' '+t("followers","seguidores")+'</small></a>'+followButtonMarkup(c.handle,c.is_following)+'</article>').join("");
      if(reset)target.innerHTML=html||'<div class="discover-empty">'+t("No public creator profiles yet.","Ainda não existem perfis públicos de criadores.")+'</div>';
      else if(html)target.insertAdjacentHTML("beforeend",html);
      hasMore=Boolean(result.hasMore);page++;
      more.innerHTML=hasMore?'<button class="discover-button discover-button-secondary" id="creator-load-more" type="button">'+t("Load more creators","Carregar mais criadores")+'</button>':"";
      more.querySelector("#creator-load-more")?.addEventListener("click",()=>load(false));
      if(hasMore&&"IntersectionObserver" in window){
        const button=more.querySelector("#creator-load-more");
        const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();load(false);}});
        if(button)observer.observe(button);
      }
      bindFollowButtons(target);
    }catch(error){
      if(reset)target.innerHTML=messageHtml(t("Could not load creators. Check your connection and try again.","Não foi possível carregar os criadores. Verifica a ligação e tenta novamente."));
      more.innerHTML='<button class="discover-button discover-button-secondary" id="creator-retry" type="button">'+t("Try again","Tentar novamente")+'</button>';
      more.querySelector("#creator-retry")?.addEventListener("click",()=>load(reset));
    }finally{loading=false;}
  };
  let timer=null;
  document.querySelector("#creator-search").addEventListener("input",event=>{
    clearTimeout(timer);query=event.target.value;timer=setTimeout(()=>load(true),280);
  });
  load(true);
}

function route(){
  const pathname=location.pathname.replace(/\/$/,"")||"/discover";
  const activeNav=pathname==="/discover"||pathname==="/pt/discover"?"home":
    pathname.includes("/studio")?"create":pathname.includes("/explore")||pathname.includes("/categories")||pathname.includes("/creators")?"explore":"";
  document.querySelectorAll(".discover-nav [data-nav]").forEach(link=>{
    if(link.dataset.nav===activeNav)link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  if(pathname==="/discover"||pathname==="/pt/discover"){
    
    baseHome();return;
  }
  const routePath=pathname.startsWith("/pt/")?pathname.slice(3):pathname;
  if(routePath==="/discover/explore"){explorePage();return;}
  if(routePath.startsWith("/discover/categories/")){
    categoryPage(decodeURIComponent(routePath.split("/")[3]||""));return;
  }
  if(routePath==="/discover/creators"){creatorDirectory();return;}
  if(routePath==="/discover/studio"){startStudio();return;}
  if(routePath==="/discover/rights"){rightsRequestPage();return;}
  if(routePath.startsWith("/discover/creators/")){
    creatorPage(decodeURIComponent(routePath.split("/")[3]||""));return;
  }
  const slug=routePath.slice("/discover/".length).split("/")[0];
  if(slug&&slug!=="studio"&&slug!=="explore"&&slug!=="creators"){discoveryPage(decodeURIComponent(slug));return;}
  baseHome();
}
const savedTheme=localStorage.getItem("nexauren-discover-theme");
const initialTheme=savedTheme||"dark";
document.documentElement.dataset.theme=initialTheme;
const themeButton=document.querySelector("#discover-theme");
if(themeButton){
  themeButton.textContent=initialTheme==="light"?"☾":"☼";
  themeButton.addEventListener("click",()=>{
    const next=document.documentElement.dataset.theme==="light"?"dark":"light";
    document.documentElement.dataset.theme=next;
    localStorage.setItem("nexauren-discover-theme",next);
    themeButton.textContent=next==="light"?"☾":"☼";
  });
}
const languageSelect=document.querySelector("#discover-language");
if(languageSelect){
  languageSelect.value=language;
  languageSelect.addEventListener("change",()=>{
    if(!supportedDiscoverLanguages.includes(languageSelect.value))return;
    localStorage.setItem("nexauren-discover-language",languageSelect.value);
    const pagePath=location.pathname.replace(/^\/pt(?=\/discover)/,"");
    const nextPath=languageSelect.value==="pt"?"/pt"+pagePath:pagePath;
    location.href=nextPath+location.search+location.hash;
  });
}
function applyDiscoverShellLanguage(){
  document.querySelectorAll('a[href^="/discover"],a[href^="/pt/discover"]').forEach(link=>{
    const href=link.getAttribute("href")||"";
    const match=href.match(/^\/(?:pt\/)?discover(.*)$/);
    if(match)link.setAttribute("href",prefix+match[1]);
  });
  const labels={
    home:t("Home","Início"),explore:t("Explore","Pesquisar"),create:t("Create","Criar"),
    discover:t("Discover","Explorar"),popular:t("Popular","Populares"),recent:t("Recent","Recentes"),
    featured:t("Featured","Em destaque"),creators:t("Creators","Criadores"),
    community:t("Join the community!","Junta-te à comunidade!"),
    communityCopy:t("Follow creators, discuss projects and discover more.","Segue criadores, comenta projectos e descobre mais."),
    join:t("Join","Entrar"),rights:t("Rights & removal","Direitos e remoção"),privacy:t("Privacy","Privacidade")
  };
  document.querySelectorAll("[data-discover-label]").forEach(element=>{
    const key=element.dataset.discoverLabel;
    if(labels[key])element.textContent=labels[key];
  });
  const search=document.querySelector("#discover-global-search input");
  if(search){search.placeholder=t("Search projects, creators, categories…","Pesquisar projectos, criadores, categorias…");search.setAttribute("aria-label",t("Search Discover","Pesquisar Discover"));}
  const create=document.querySelector(".discover-header-create span");
  if(create)create.textContent=t("Create","Criar");
  document.documentElement.lang=language;
  document.documentElement.dir=language==="ar"?"rtl":"ltr";
}
applyDiscoverShellLanguage();

document.querySelector("#discover-global-search")?.addEventListener("submit",event=>{
  event.preventDefault();
  const q=new FormData(event.currentTarget).get("q")||"";
  location.href=prefix+"/explore/?q="+encodeURIComponent(q);
});
document.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){
    event.preventDefault();
    document.querySelector("#discover-global-search input")?.focus();
  }
});

document.addEventListener("click",async event=>{
  const dismissButton=event.target.closest("[data-dismiss-recommendation]");
  if(!dismissButton)return;
  event.preventDefault();event.stopPropagation();
  if(!currentUser)return;
  const slug=dismissButton.dataset.dismissRecommendation;
  const card=dismissButton.closest(".discover-card");
  dismissButton.disabled=true;
  try{
    await api("/me/recommendation-feedback",{method:"POST",body:{action:"not_interested",slug},authenticated:true});
    card?.remove();
    const section=document.querySelector("#home-recommended-section");
    if(section&&!section.querySelector(".discover-card"))section.hidden=true;
  }catch(error){dismissButton.title=friendlyError(error);}
  finally{dismissButton.disabled=false;}
});
document.addEventListener("click",async event=>{
  const button=event.target.closest("[data-discovery-favorite]");
  if(!button)return;
  event.preventDefault();event.stopPropagation();
  if(!currentUser){location.href=prefix+"/studio/";return;}
  const slug=button.dataset.discoveryFavorite;
  const favorited=button.dataset.favorited==="true";
  button.disabled=true;
  try{
    const result=await api("/public/discoveries/"+encodeURIComponent(slug)+"/favorite",{
      method:favorited?"DELETE":"POST",authenticated:true
    });
    button.dataset.favorited=String(result.favorited);
    button.setAttribute("aria-pressed",String(result.favorited));
    button.innerHTML=(result.favorited?"♥":"♡")+' <span>'+formatCount(result.favorites_count)+'</span>';
    button.classList.toggle("is-favorited",result.favorited);
  }catch(error){button.title=friendlyError(error);}
  finally{button.disabled=false;}
});


document.querySelector("#discover-year").textContent=String(new Date().getFullYear());
window.addEventListener("offline",()=>showNetworkMessage(true));
window.addEventListener("online",()=>showNetworkMessage(false));
onAuthStateChanged(auth,user=>{
  currentUser=user;
  welcomeCheckUser=null;
  route();
  checkWelcomeInterests(user);
});
