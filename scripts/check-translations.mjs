import fs from "node:fs";
import vm from "node:vm";

const dictionary = JSON.parse(fs.readFileSync("public/translations/en.json", "utf8"));
const catalog = JSON.parse(fs.readFileSync("src/data/activeTools.json", "utf8"));
const missing = [];
const layoutSource = fs.readFileSync("src/layouts/SiteLayout.astro", "utf8");
const inlineScripts = [];
let searchFrom = 0;
const openScript = "<script is:inline>";
const closeScript = "</script>";
while (true) {
  const openAt = layoutSource.indexOf(openScript, searchFrom);
  if (openAt < 0) break;
  const bodyStart = openAt + openScript.length;
  const closeAt = layoutSource.indexOf(closeScript, bodyStart);
  if (closeAt < 0) {
    missing.push("Unclosed inline script in SiteLayout");
    break;
  }
  inlineScripts.push(layoutSource.slice(bodyStart, closeAt));
  searchFrom = closeAt + closeScript.length;
}
if (inlineScripts.length < 2) missing.push("SiteLayout is missing one of its expected inline scripts");
for (let index = 0; index < inlineScripts.length; index++) {
  try { new vm.Script(inlineScripts[index], { filename: "SiteLayout.astro:inline-script-" + index }); }
  catch (error) { missing.push("Invalid inline JavaScript: " + error.message); }
}

for (const category of catalog.categories ?? []) {
  for (const value of [category.name, category.description]) {
    if (typeof value === "string" && !(value in dictionary)) missing.push(value);
  }
}
for (const tool of catalog.tools ?? []) {
  for (const value of [tool.name, tool.description]) {
    if (typeof value === "string" && !(value in dictionary)) missing.push(value);
  }
}
const logoSource = fs.readFileSync("public/favicon.svg", "utf8");
const logoDimensions = logoSource.match(/<svg\b[^>]*\bwidth="(\d+)"[^>]*\bheight="(\d+)"/);
if (!logoDimensions || Number(logoDimensions[1]) < 112 || Number(logoDimensions[2]) < 112) {
  missing.push("Organization logo must declare at least 112x112 dimensions");
}
const required = [
  "Executar ferramenta",
  "Processamento concluído no teu dispositivo.",
  "O resultado da operação vai aparecer nesta área.",
  "Pré-visualizar resultado",
  "Arraste e solte os ficheiros PDF aqui",
  "A preparar a normalização…",
  "A descodificar…",
  "A converter…",
  "A aplicar substituições…",
  "Apoia a Nexauren Story",
  "Pesquisa rápida:",
  "Limpar pesquisa e filtros",
  "Imagem",
  "Áudio",
  "Converter",
  "Antes de descarregar, acompanha as novidades e novas ferramentas nos nossos canais.",
  "Continuar para o download",
  "Exportar relatório JSON ↓",
  "Exportar páginas CSV ↓",
  "Segue a Nexauren Story para acompanhares novas ferramentas e novidades.",
  "Aplicações",
  "APLICAÇÕES ANDROID",
  "Aplicações para o",
  "dia a dia.",
  "Conhece as aplicações Android da Nexauren e consulta as páginas oficiais de distribuição.",
  "Ver todas as aplicações",
  "ANDROID · APKPURE",
  "51 ferramentas para editar, redimensionar, comprimir e converter imagens no telemóvel.",
  "Ver detalhes da aplicação",
  "Uma aplicação prática para gerir e organizar ficheiros compactados no Android.",
  "Guias e tutoriais",
  "Análises de aplicações",
  "Novidades tecnológicas",
  "Guias práticos, análises de aplicações e explicações claras para compreender melhor a tecnologia e resolver problemas digitais do dia a dia.",
  "Ler artigos no blog",
  "Confirma os detalhes antes de instalar",
  "As versões, dimensões e requisitos podem mudar. Consulta sempre a informação atualizada na página oficial de distribuição.",
  "Descobre aplicações Android da Nexauren para editar imagens e gerir ficheiros. Consulta funcionalidades, requisitos e as páginas oficiais na APKPure.",
  "ACESSO RÁPIDO",
  "O que precisas de fazer?",
  "Abre uma ferramenta diretamente, sem percorrer todo o catálogo.",
  "Ver catálogo completo",
  "Aplicações Nexauren",
  "Explora os produtos disponíveis, consulta os detalhes e instala apenas a partir das páginas oficiais.",
  "Explorar aplicações",
  "CATÁLOGO ANDROID",
  "Aplicações disponíveis",
  "Produtos publicados e respetivas páginas oficiais.",
  "Novas aplicações serão adicionadas gradualmente.",
  "Esta página apresenta apenas produtos com uma página de distribuição identificada.",
  "Blog externo ↗",
  "Ferramentas para ler, editar, organizar, comprimir e converter documentos PDF no Android.",
  "Ferramentas para ler, editar, organizar e converter documentos PDF.",
  "Cria, personaliza, lê e organiza códigos QR e códigos de barras diretamente no telemóvel.",
  "Cria, personaliza e lê códigos QR e códigos de barras.",
  "QR e códigos de barras",
  "Leitor e editor PDF",
  "Leitor de música",
  "Leitor de música para ouvir e organizar ficheiros de áudio no dispositivo Android."
];
const downloadClickHandler = layoutSource.match(/document\.addEventListener\("click",\s*event\s*=>\s*\{[\s\S]*?\n\s*\},\s*true\);/);
if (!downloadClickHandler || !downloadClickHandler[0].includes("event.isTrusted && event.button === 0") ||
    !downloadClickHandler[0].includes('target.closest("a[download]")') ||
    !downloadClickHandler[0].includes('target.closest("[data-nexa-download-trigger]")') ||
    !downloadClickHandler[0].includes("replayingDownload")) {
  missing.push("Download interception must cover download links and explicit triggers in the capture phase");
}
for (const [file, expected] of [
  ["src/components/PDFInfo.tsx", 2],
  ["src/components/PDFCompressor.tsx", 1],
  ["src/components/TextCaseConverter.tsx", 1],
  ["src/components/TextFindReplace.tsx", 1],
  ["src/components/TextTools.tsx", 1]
]) {
  const source = fs.readFileSync(file, "utf8");
  const actual = (source.match(/data-nexa-download-trigger/g) ?? []).length;
  if (actual !== expected) missing.push(file + ": expected " + expected + " optional download prompt trigger(s), found " + actual);
}
const extendedRequired = [
  "Nexauren Story — página inicial",
  "Navegação principal",
  "Navegação móvel",
  "Trilho de navegação",
  "PÁGINA NÃO ENCONTRADA",
  "Este caminho não leva",
  "O endereço pode estar incorreto ou a página pode ter sido movida. Podes voltar ao início ou continuar a explorar as ferramentas da Nexauren.",
  "Voltar à página inicial",
  "Página não encontrada — Nexauren Story",
  "A página que procuras não está disponível. Explora as ferramentas online ou visita a Nexauren Store.",
  "A minha conta — Nexauren Story",
  "Acede ao teu espaço pessoal para guardar favoritos e consultar a tua actividade sincronizada.",
  "Nexauren Store | Aplicações Android oficiais",
  "Explora e instala aplicações Android criadas pela Nexauren. Consulta versões e ligações oficiais de distribuição.",
  "Aplicações Android da Nexauren",
  "Política de",
  "Privacidade.",
  "Última atualização: 15 de novembro de 2026",
  "Para questões sobre privacidade ou dados da conta, escreva para",
  "Saiba que dados a Nexauren trata e como são utilizados.",
  "Termos de",
  "Utilização.",
  "Para questões sobre estes termos, contacte",
  "Condições gerais de utilização das ferramentas e da conta Nexauren.",
  "As nossas aplicações.",
  "Na nossa própria loja.",
  "Descobre aplicações criadas pela Nexauren, consulta as suas informações e instala atualizações diretamente a partir desta plataforma.",
  "aplicações no catálogo",
  "com APK direto disponível",
  "Distribuição própria",
  "CATÁLOGO OFICIAL",
  "Aplicações Android desenvolvidas e distribuídas pela Nexauren.",
  "Catálogo sincronizado",
  "Catálogo da Nexauren",
  "Disponível nesta loja",
  "Em preparação",
  "Ver página da aplicação",
  "Versão a anunciar",
  "Descarregar APK",
  "Informações da aplicação",
  "Ficheiro publicado para distribuição direta pela Nexauren.",
  "Instalação segura:",
  "os botões de download só aparecem quando existe um ficheiro APK direto publicado para esta loja. Não encaminhamos para páginas de outras lojas.",
  "O catálogo, as versões e a publicação são geridos no Nexauren Admin, um aplicativo próprio em Flutter.",
  "A sincronizar o catálogo…",
  "Nexauren Store — loja oficial de aplicações",
  "Filtrar aplicações por categoria",
  "O APK ainda não está publicado nesta loja",
  "Aplicação Nexauren",
  "Entrar na conta",
  "A TUA EVOLUÇÃO",
  "Experimentaste a tua primeira ferramenta.",
  "Entra na tua conta para sincronizar conquistas entre dispositivos.",
  "01 / ÁUDIO",
  "Adicionar áudio",
  "Editar trecho",
  "Arrasta e solta ou escolhe no dispositivo · MP3, WAV, M4A, AAC, OGG · até 55 MB",
  "↓ Descarregar WAV",
  "Aumenta o volume suavemente no início do trecho.",
  "Exportação concluída.",
  "O áudio permanece no teu dispositivo.",
  "Cortar e exportar WAV",
  "A exportar áudio…",
  "Exportação em WAV PCM 16-bit. Mantém a taxa de amostragem e o número de canais do original.",
  "01 / ANÁLISE",
  "Seleccionar áudio",
  "Pico máximo analisado sem saltar amostras.",
  "Carrega um ficheiro para analisar o nível.",
  "02 / NORMALIZAÇÃO",
  "Ajusta o pico de destino e o limite máximo de amplificação.",
  "0 dB · sem amplificação",
  "Canais de saída",
  "A conversão mono mistura os canais num só canal.",
  "Pico estimado após ganho",
  "A processar as amostras de áudio…",
  "O original não é alterado.",
  "A normalizar áudio…",
  "Normalizar e exportar WAV",
  "O processamento é local. O áudio original não é enviado para um servidor.",
  "01 / PRÉ-VISUALIZAÇÃO",
  "Resultado final",
  "Área de recorte",
  "A imagem exportada está pronta.",
  "A selecção é destacada sobre a imagem original.",
  "PNG, JPG, WebP · até 35 MB",
  "ÁREA SELECCIONADA",
  "↓ Descarregar imagem recortada",
  "A aplicar o recorte…",
  "Imagem pronta para guardar.",
  "O recorte é processado neste dispositivo.",
  "A preparar a pré-visualização…",
  "A comprimir imagem…",
  "Comprimir imagem",
  "A imagem foi convertida, mas o ficheiro não ficou mais pequeno. Experimenta reduzir a qualidade ou as dimensões.",
  "JPG, PNG, WebP, AVIF · máximo 50 MB",
  "A preparar a imagem…",
  "Concluído — o processamento foi feito no teu navegador.",
  "Seleciona uma imagem para começar.",
  "A processar imagem…",
  "Redimensionar e exportar",
  "O formato desta imagem não é suportado pelo navegador. Usa JPG, PNG ou WebP.",
  "Seleciona uma imagem válida em JPG, PNG ou WebP.",
  "Rodar -90°",
  "Rodar +90°",
  "↓ Descarregar imagem",
  "02 / TRANSFORMAÇÃO",
  "A transformar imagem…",
  "Aplicar transformação",
  "Roda e espelha sem modificar o ficheiro original. Processamento local.",
  "Falha ao descodificar imagem.",
  "Falha ao transformar a imagem.",
  "02 / PERSONALIZAÇÃO",
  "A aplicar marca de água…",
  "Aplicar e exportar",
  "01 / INSPECÇÃO",
  "Consulta os metadados e as propriedades das páginas.",
  "A analisar as páginas e os metadados…",
  "Dados detectados no ficheiro carregado.",
  "Não indicado",
  "Mostrando as primeiras 30 páginas. Exporta o CSV para consultar todas.",
  "A análise é feita localmente. Alguns PDFs não incluem metadados de autor, título ou datas.",
  "Não foi possível ler este PDF.",
  "↓ Descarregar PDF combinado",
  "A combinar e preparar as páginas…",
  "O documento está pronto.",
  "O processamento é feito localmente.",
  "Não foi possível abrir um dos PDFs.",
  "Não foi possível combinar os ficheiros.",
  "A processar texto…",
  "Executar transformação",
  "03 / SAÍDA",
  "O resultado está pronto para copiar ou guardar.",
  "O conteúdo transformado aparece aqui.",
  "PALAVRA\tOCORRÊNCIAS",
  "A converter…",
  "Gerar conversão",
  "A substituir…",
  "Aplicar substituição",
  "A guardar…",
  "Guardado",
  "Guardar",
  "Não foi possível sincronizar este favorito.",
  "Inicia sessão para guardares este item.",
  "Não foi possível atualizar os favoritos. Tenta novamente.",
  "Trocar ficheiro",
  "Selecionar ficheiro",
  "Quantidade de números",
  "Canal azul (B)",
  "Terceiro valor",
  "Motor a trabalhar",
  "Operação concluída",
  "Motor em espera",
  "O processamento terminou. Revê e guarda o resultado.",
  "O resultado da operação vai aparecer nesta área.",
  "↓ Descarregar resultado",
  "O formato da imagem não é suportado. Usa JPG, PNG ou WebP.",
  "Não foi possível descodificar a imagem. Experimenta JPG, PNG ou WebP.",
  "Esta ferramenta aceita apenas um ficheiro.",
  "Usa grupos de 8 bits separados por espaços.",
  "A página indicada não existe.",
  "Falha ao ler a imagem.",
  "Data de referência",
  "Número de palavras",
  "Ângulo em graus",
  "◈ Processamento local",
  "◈ Conversão local",
  "◈ Análise local",
  "⌁ Sem instalação",
  "⌁ Vários ficheiros",
  "⌁ Pré-visualização",
  "⌁ Rotação e espelhamento",
  "⌁ 9 posições",
  "⌁ Contagem de ocorrências",
  "⌁ Relatórios JSON e CSV",
  "↗ Resultado descarregável",
  "↗ Copiar ou guardar resultado",
  "↗ Copiar ou guardar TXT",
  "◈ Descodificação local",
  "↗ Exportação WAV",
  "Usou Cortar áudio",
  "Usou Fade in de áudio",
  "Usou Fade out de áudio",
  "Usou Informação do áudio",
  "Usou Inverter áudio",
  "Usou Alterar velocidade do áudio",
  "Usou Remover silêncio do áudio",
  "Usou Ajustar volume do áudio",
  "Normalizou o volume de áudio",
  "Usou Binário para texto",
  "Usou Limpar metadados PDF",
  "Usou Duplicar página PDF",
  "Usou Informação e análise de PDF",
  "Usou Contar páginas PDF",
  "Usou Remover páginas PDF",
  "Usou Reordenar páginas PDF",
  "Usou Rodar páginas PDF",
  "Usou Extrair páginas por intervalo",
  "Rodou páginas de um PDF",
  "Extraiu páginas de um PDF",
  "Usou Gerador de números",
  "Usou Gerar URL amigável (slug)",
  "Usou Formato de título",
  "Usou Texto em minúsculas",
  "Usou Texto em maiúsculas",
  "Usou Limpar espaços e linhas",
  "Usou Texto para binário",
  "Usou Informação da imagem",
  "Usou Rodar e espelhar imagem",
  "Comprimir imagens",
  "Rodar e espelhar",
  "Analisa o pico do áudio e ajusta o nível máximo antes de exportar para WAV.",
  "Analisa o nível de pico e normaliza o volume de ficheiros de áudio, exportando WAV PCM 16-bit.",
  "Seleciona o início e o fim, ouve o intervalo e exporta o excerto em WAV.",
  "Seleciona e pré-visualiza um trecho de áudio e exporta WAV no navegador, com controlo preciso do início e fim.",
  "Define a área exata do recorte através de coordenadas e exporta a imagem final.",
  "Protege e identifica as tuas imagens com texto personalizado, posição, cor e opacidade ajustáveis.",
  "Adiciona marcas de água de texto às tuas imagens, escolhe posição, cor e opacidade e exporta em PNG, JPG ou WebP.",
  "Informação PDF",
  "Analisa metadados, número de páginas, dimensões e rotação de documentos PDF. Exporta relatórios JSON e CSV.",
  "Combina dois ou mais documentos e mantém a ordem pela qual os adicionaste.",
  "Combina vários ficheiros PDF num único documento diretamente no navegador.",
  "Roda 90° ou 180° e aplica a alteração a todas as páginas ou apenas a uma.",
  "Corrige a orientação de todas as páginas ou de uma página específica de um PDF.",
  "Seleciona intervalos como 1-3,5,8-10 e gera um documento separado.",
  "Extrai páginas ou intervalos de um PDF e cria um novo documento no navegador.",
  "Converte texto para camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE e outros formatos.",
  "Encontra palavras ou expressões, conta ocorrências e substitui uma ou todas as correspondências num texto.",
  "Conta palavras, limpa espaços, altera maiúsculas e organiza linhas num único painel de texto."
];
for (const key of extendedRequired) {
  if (!(key in dictionary)) missing.push("Missing interface translation: " + key);
}

for (const key of required) if (!(key in dictionary)) missing.push(key);
for (const [key, value] of Object.entries(dictionary)) {
  if (!key.trim() || typeof value !== "string" || !value.trim()) {
    missing.push("Invalid entry: " + JSON.stringify(key));
  }
}
if (missing.length) {
  console.error("Missing or invalid English translations:");
  for (const item of [...new Set(missing)]) console.error(" - " + item);
  process.exit(1);
}
console.log("English translation and inline JavaScript checks passed:", Object.keys(dictionary).length, "entries;", catalog.tools.length, "tools;", catalog.categories.length, "categories.");
