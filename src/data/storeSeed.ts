export type StoreSeedApp = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  packageId: string;
  category: string;
  iconText: string;
  latestVersion: string;
  minimumAndroid: string;
  downloadUrl: string;
  sortOrder: number;
  featured: boolean;
};

export const storeSeedApps: StoreSeedApp[] = [
  {
    id: "image-tools",
    slug: "image-tools",
    name: "Image Tools: Edit & Resize",
    summary: "Um conjunto de ferramentas para editar imagens no Android.",
    description: "Redimensiona, comprime, converte, recorta e prepara imagens através de ferramentas práticas num único aplicativo.",
    packageId: "com.nexauren.imagetools",
    category: "Imagem e produtividade",
    iconText: "IT",
    latestVersion: "1.21.0",
    minimumAndroid: "Android 10+",
    downloadUrl: "",
    sortOrder: 1,
    featured: true
  },
  {
    id: "pdf-max",
    slug: "pdf-max",
    name: "PDF Max: PDF Editor, Reader & Converter",
    summary: "Lê, organiza, edita e converte documentos PDF.",
    description: "Um conjunto de ferramentas para ler, organizar, editar, comprimir e converter documentos PDF no Android.",
    packageId: "com.nexauren.pdfmax",
    category: "Documentos",
    iconText: "PDF",
    latestVersion: "",
    minimumAndroid: "Android",
    downloadUrl: "",
    sortOrder: 2,
    featured: true
  },
  {
    id: "qr-studio",
    slug: "qr-studio",
    name: "QR Studio",
    summary: "Cria, personaliza e lê códigos QR e de barras.",
    description: "Cria, personaliza, lê, organiza e partilha códigos QR e códigos de barras diretamente no telemóvel.",
    packageId: "com.nexauren.qr_studio",
    category: "Produtividade",
    iconText: "QR",
    latestVersion: "",
    minimumAndroid: "Android",
    downloadUrl: "",
    sortOrder: 3,
    featured: true
  },
  {
    id: "archiver",
    slug: "archiver",
    name: "Archiver",
    summary: "Gere e organiza ficheiros compactados.",
    description: "Uma aplicação para gerir ficheiros compactados e manter documentos organizados no Android.",
    packageId: "com.nexauren.archiver",
    category: "Ficheiros",
    iconText: "A",
    latestVersion: "",
    minimumAndroid: "Android",
    downloadUrl: "",
    sortOrder: 4,
    featured: false
  },
  {
    id: "music-player",
    slug: "music-player",
    name: "Music Player",
    summary: "Ouve e organiza música no teu dispositivo.",
    description: "Leitor de música para ouvir e organizar ficheiros de áudio guardados no dispositivo Android.",
    packageId: "com.nexauren.musicplayer2",
    category: "Áudio",
    iconText: "♫",
    latestVersion: "",
    minimumAndroid: "Android",
    downloadUrl: "",
    sortOrder: 5,
    featured: false
  }
];
