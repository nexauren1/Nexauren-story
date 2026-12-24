import activeTools from "../data/activeTools.json" with { type: "json" };

const keywordData = {
  "image-rotate": [
    [
      "rotate image online",
      [
        "rotate JPG online",
        "rotate PNG image",
        "rotate photo 90 degrees"
      ]
    ],
    [
      "rodar imagem online",
      [
        "rodar JPG online",
        "rodar imagem PNG",
        "rodar foto 90 graus"
      ]
    ]
  ],
  "image-flip": [
    [
      "flip image online",
      [
        "mirror image horizontally",
        "flip photo vertically",
        "image mirror tool"
      ]
    ],
    [
      "espelhar imagem online",
      [
        "espelhar foto horizontalmente",
        "virar imagem verticalmente",
        "espelhamento de imagem"
      ]
    ]
  ],
  "image-grayscale": [
    [
      "grayscale image online",
      [
        "convert image to black and white",
        "black and white photo converter",
        "make image grayscale"
      ]
    ],
    [
      "converter imagem para preto e branco",
      [
        "imagem em tons de cinzento",
        "converter foto para escala de cinza",
        "filtro preto e branco online"
      ]
    ]
  ],
  "image-invert": [
    [
      "invert image colors online",
      [
        "negative photo effect",
        "invert photo colors",
        "image color inverter"
      ]
    ],
    [
      "inverter cores de imagem online",
      [
        "criar negativo de imagem",
        "inverter cores de foto",
        "efeito negativo online"
      ]
    ]
  ],
  "image-base64": [
    [
      "image to Base64 converter",
      [
        "convert image to data URL",
        "image Base64 encoder",
        "Base64 image string"
      ]
    ],
    [
      "conversor de imagem para Base64",
      [
        "imagem para data URL",
        "codificar imagem em Base64",
        "Base64 de imagem online"
      ]
    ]
  ],
  "pdf-rotate": [
    [
      "rotate PDF pages online",
      [
        "rotate PDF 90 degrees",
        "rotate all PDF pages",
        "PDF page orientation tool"
      ]
    ],
    [
      "rodar páginas PDF online",
      [
        "rodar PDF 90 graus",
        "alterar orientação de PDF",
        "rodar todas as páginas PDF"
      ]
    ]
  ],
  "pdf-remove-pages": [
    [
      "PDF page remover online",
      [
        "remove pages from PDF online",
        "delete PDF pages",
        "remove selected PDF pages"
      ]
    ],
    [
      "remover páginas de PDF online",
      [
        "apagar páginas PDF",
        "eliminar páginas de um PDF",
        "extrair e remover páginas PDF"
      ]
    ]
  ],
  "pdf-reorder-pages": [
    [
      "reorder PDF pages online",
      [
        "change PDF page order",
        "rearrange PDF pages",
        "organize PDF pages"
      ]
    ],
    [
      "reordenar páginas PDF online",
      [
        "alterar ordem das páginas PDF",
        "organizar páginas de PDF",
        "mudar sequência de PDF"
      ]
    ]
  ],
  "pdf-duplicate-page": [
    [
      "duplicate PDF page online",
      [
        "copy a page in PDF",
        "repeat PDF page",
        "PDF page duplicator"
      ]
    ],
    [
      "duplicar página de PDF online",
      [
        "copiar página PDF",
        "repetir página num PDF",
        "duplicador de páginas PDF"
      ]
    ]
  ],
  "pdf-clean-metadata": [
    [
      "remove PDF metadata online",
      [
        "PDF metadata remover",
        "clear PDF author and title",
        "remove PDF properties"
      ]
    ],
    [
      "remover metadados de PDF online",
      [
        "limpar propriedades PDF",
        "apagar autor do PDF",
        "remover informação do documento PDF"
      ]
    ]
  ],
  "text-reverse-lines": [
    [
      "reverse text lines online",
      [
        "reverse order of lines",
        "flip text line order",
        "reverse lines of a list"
      ]
    ],
    [
      "inverter linhas de texto online",
      [
        "inverter ordem das linhas",
        "ordenar linhas ao contrário",
        "reverter lista de linhas"
      ]
    ]
  ],
  "text-slug": [
    [
      "URL slug generator",
      [
        "slug generator online",
        "create SEO friendly URL",
        "convert title to URL slug"
      ]
    ],
    [
      "gerador de slug para URL",
      [
        "criar URL amigável",
        "converter título em slug",
        "gerador de URL SEO"
      ]
    ]
  ],
  "audio-cutter": [
    [
      "audio cutter online",
      [
        "cut audio file online",
        "trim MP3 audio",
        "online audio trimmer"
      ]
    ],
    [
      "cortar áudio online",
      [
        "cortador de áudio online",
        "cortar ficheiro MP3",
        "aparar áudio online"
      ]
    ]
  ],
  "audio-normalizer": [
    [
      "audio normalizer online",
      [
        "normalize audio volume",
        "audio peak normalizer",
        "make audio volume consistent"
      ]
    ],
    [
      "normalizar volume de áudio online",
      [
        "normalizador de áudio",
        "uniformizar volume de som",
        "ajustar pico de áudio"
      ]
    ]
  ],
  "audio-trim-silence": [
    [
      "remove silence from audio",
      [
        "trim silence audio online",
        "remove silent parts from audio",
        "audio silence trimmer"
      ]
    ],
    [
      "remover silêncio do áudio",
      [
        "cortar silêncio de áudio",
        "detectar silêncio em áudio",
        "aparar silêncio no início e fim"
      ]
    ]
  ],
  "audio-volume": [
    [
      "change audio volume online",
      [
        "increase audio volume",
        "reduce audio volume",
        "audio volume changer"
      ]
    ],
    [
      "alterar volume de áudio online",
      [
        "aumentar volume de áudio",
        "reduzir volume de som",
        "ajustar ganho de áudio"
      ]
    ]
  ],
  "audio-fade-in": [
    [
      "audio fade in online",
      [
        "add fade in to audio",
        "audio volume fade in",
        "fade in audio file"
      ]
    ],
    [
      "fade in de áudio online",
      [
        "adicionar entrada gradual ao áudio",
        "efeito fade in de som",
        "aumentar volume gradualmente"
      ]
    ]
  ],
  "audio-fade-out": [
    [
      "audio fade out online",
      [
        "add fade out to audio",
        "audio volume fade out",
        "fade out audio file"
      ]
    ],
    [
      "fade out de áudio online",
      [
        "adicionar saída gradual ao áudio",
        "efeito fade out de som",
        "diminuir volume gradualmente"
      ]
    ]
  ],
  "audio-reverse": [
    [
      "reverse audio online",
      [
        "reverse sound file",
        "play audio backwards",
        "audio reverser"
      ]
    ],
    [
      "inverter áudio online",
      [
        "reproduzir áudio ao contrário",
        "inverter som",
        "reversor de áudio"
      ]
    ]
  ],
  "audio-speed": [
    [
      "change audio speed online",
      [
        "speed up audio",
        "slow down audio",
        "audio speed changer"
      ]
    ],
    [
      "alterar velocidade do áudio online",
      [
        "acelerar áudio",
        "abrandar áudio",
        "controlar velocidade de som"
      ]
    ]
  ],
  "audio-mono": [
    [
      "convert audio to mono",
      [
        "stereo to mono converter",
        "make audio mono online",
        "mono audio converter"
      ]
    ],
    [
      "converter áudio para mono",
      [
        "estéreo para mono",
        "transformar áudio em mono",
        "conversor de canais de áudio"
      ]
    ]
  ],
  "audio-info": [
    [
      "audio file information online",
      [
        "audio metadata viewer",
        "check audio duration and sample rate",
        "audio properties tool"
      ]
    ],
    [
      "informações de ficheiro de áudio",
      [
        "consultar duração de áudio",
        "ver frequência de amostragem",
        "propriedades de ficheiro áudio"
      ]
    ]
  ],
  "csv-to-json": [
    [
      "CSV to JSON converter online",
      [
        "convert CSV file to JSON",
        "CSV data to JSON",
        "CSV JSON converter"
      ]
    ],
    [
      "conversor CSV para JSON online",
      [
        "converter ficheiro CSV em JSON",
        "dados CSV para JSON",
        "conversor de CSV"
      ]
    ]
  ],
  "json-to-csv": [
    [
      "JSON to CSV converter online",
      [
        "convert JSON array to CSV",
        "JSON data to CSV",
        "JSON CSV converter"
      ]
    ],
    [
      "conversor JSON para CSV online",
      [
        "converter array JSON em CSV",
        "dados JSON para CSV",
        "exportar JSON para CSV"
      ]
    ]
  ],
  "sha256-generator": [
    [
      "SHA-256 hash generator",
      [
        "generate SHA256 hash online",
        "SHA-256 checksum tool",
        "text to SHA256"
      ]
    ],
    [
      "gerador de hash SHA-256",
      [
        "gerar hash SHA256 online",
        "gerador de checksum SHA-256",
        "texto para SHA256"
      ]
    ]
  ],
  "random-number-generator": [
    [
      "random number generator online",
      [
        "random integer generator",
        "generate random numbers",
        "number picker random"
      ]
    ],
    [
      "gerador de números aleatórios online",
      [
        "gerar números inteiros aleatórios",
        "sorteador de números",
        "gerador de número aleatório"
      ]
    ]
  ],
  "username-generator": [
    [
      "username generator online",
      [
        "random username generator",
        "create username ideas",
        "user name maker"
      ]
    ],
    [
      "gerador de nomes de utilizador",
      [
        "gerador de username aleatório",
        "criar ideias de username",
        "gerar nome de utilizador"
      ]
    ]
  ],
  "hex-generator": [
    [
      "random hex generator",
      [
        "hexadecimal string generator",
        "generate random hex codes",
        "random hex value"
      ]
    ],
    [
      "gerador hexadecimal aleatório",
      [
        "gerar código hexadecimal",
        "sequência hexadecimal aleatória",
        "gerador de valores HEX"
      ]
    ]
  ],
  "css-gradient-generator": [
    [
      "CSS gradient generator",
      [
        "linear gradient CSS generator",
        "CSS gradient code",
        "generate linear gradient"
      ]
    ],
    [
      "gerador de gradiente CSS",
      [
        "criar linear-gradient CSS",
        "código CSS de gradiente",
        "gerar gradiente linear"
      ]
    ]
  ],
  "html-starter-generator": [
    [
      "HTML starter template generator",
      [
        "HTML boilerplate generator",
        "HTML5 page template",
        "create basic HTML structure"
      ]
    ],
    [
      "gerador de estrutura HTML",
      [
        "modelo HTML5 inicial",
        "gerar boilerplate HTML",
        "criar página HTML básica"
      ]
    ]
  ],
  "json-schema-generator": [
    [
      "JSON Schema generator online",
      [
        "generate JSON Schema from sample",
        "JSON schema builder",
        "create schema from JSON"
      ]
    ],
    [
      "gerador de JSON Schema online",
      [
        "criar schema a partir de JSON",
        "gerar esquema JSON",
        "modelo JSON Schema"
      ]
    ]
  ],
  "discount-calculator": [
    [
      "discount calculator online",
      [
        "calculate percentage discount",
        "sale price calculator",
        "discount amount calculator"
      ]
    ],
    [
      "calculadora de desconto online",
      [
        "calcular desconto percentual",
        "calcular preço com desconto",
        "valor de desconto"
      ]
    ]
  ],
  "vat-calculator": [
    [
      "VAT calculator online",
      [
        "calculate VAT amount",
        "VAT inclusive price calculator",
        "add VAT to price"
      ]
    ],
    [
      "calculadora de IVA online",
      [
        "calcular valor do IVA",
        "calcular preço com IVA",
        "adicionar IVA ao preço"
      ]
    ]
  ],
  "rule-of-three": [
    [
      "rule of three calculator",
      [
        "proportion calculator online",
        "solve direct proportion",
        "cross multiplication calculator"
      ]
    ],
    [
      "calculadora de regra de três",
      [
        "calcular proporção online",
        "regra de três simples",
        "resolver proporção directa"
      ]
    ]
  ],
  "average-calculator": [
    [
      "average calculator online",
      [
        "mean and median calculator",
        "calculate average of numbers",
        "number list average"
      ]
    ],
    [
      "calculadora de média online",
      [
        "calcular média e mediana",
        "média de uma lista de números",
        "calculadora de média aritmética"
      ]
    ]
  ],
  "simple-interest": [
    [
      "simple interest calculator",
      [
        "calculate simple interest online",
        "simple interest formula calculator",
        "interest on principal calculator"
      ]
    ],
    [
      "calculadora de juros simples",
      [
        "calcular juros simples online",
        "fórmula de juros simples",
        "juros sobre capital"
      ]
    ]
  ],
  "compound-interest": [
    [
      "compound interest calculator",
      [
        "compound growth calculator",
        "calculate compound interest",
        "monthly compounding calculator"
      ]
    ],
    [
      "calculadora de juros compostos",
      [
        "calcular juros compostos online",
        "simulador de capitalização",
        "juros compostos mensais"
      ]
    ]
  ],
  "bill-splitter": [
    [
      "bill splitter calculator",
      [
        "split bill between friends",
        "restaurant bill split calculator",
        "bill and tip calculator"
      ]
    ],
    [
      "calculadora para dividir conta",
      [
        "dividir conta entre pessoas",
        "dividir conta com gorjeta",
        "calculadora de despesas partilhadas"
      ]
    ]
  ],
  "hex-to-rgb": [
    [
      "HEX to RGB converter",
      [
        "convert hex color to RGB",
        "hexadecimal color converter",
        "HEX color code to RGB"
      ]
    ],
    [
      "conversor HEX para RGB",
      [
        "converter cor hexadecimal para RGB",
        "código HEX para RGB",
        "conversor de cores HEX"
      ]
    ]
  ],
  "rgb-to-hex": [
    [
      "RGB to HEX converter",
      [
        "convert RGB color to hex",
        "RGB color code converter",
        "RGB values to hexadecimal"
      ]
    ],
    [
      "conversor RGB para HEX",
      [
        "converter RGB para hexadecimal",
        "valores RGB para HEX",
        "conversor de cores RGB"
      ]
    ]
  ],
  "contrast-checker": [
    [
      "color contrast checker WCAG",
      [
        "WCAG contrast ratio checker",
        "text background contrast test",
        "accessibility color contrast"
      ]
    ],
    [
      "verificador de contraste de cores WCAG",
      [
        "relação de contraste WCAG",
        "testar contraste entre texto e fundo",
        "acessibilidade de cores"
      ]
    ]
  ],
  "complementary-color": [
    [
      "complementary color generator",
      [
        "find complementary color",
        "color wheel opposite color",
        "color pair generator"
      ]
    ],
    [
      "gerador de cor complementar",
      [
        "encontrar cor complementar",
        "cor oposta no círculo cromático",
        "gerar par de cores"
      ]
    ]
  ],
  "analogous-palette": [
    [
      "analogous color palette generator",
      [
        "analogous colors generator",
        "color palette from one color",
        "color wheel palette tool"
      ]
    ],
    [
      "gerador de paleta de cores análogas",
      [
        "paleta análoga de cores",
        "criar paleta a partir de uma cor",
        "cores próximas no círculo cromático"
      ]
    ]
  ],
  "gradient-css": [
    [
      "CSS gradient generator linear and radial",
      [
        "radial gradient CSS code",
        "linear gradient generator",
        "CSS background gradient"
      ]
    ],
    [
      "gerador de gradiente CSS linear e radial",
      [
        "código CSS para gradiente radial",
        "gerador de gradiente linear",
        "fundo com gradiente CSS"
      ]
    ]
  ],
  "color-mixer": [
    [
      "color mixer online",
      [
        "mix two colors online",
        "HEX color mixer",
        "blend color codes"
      ]
    ],
    [
      "misturador de cores online",
      [
        "misturar duas cores",
        "misturador de cores HEX",
        "combinar códigos de cor"
      ]
    ]
  ],
  "random-color": [
    [
      "random color generator",
      [
        "random HEX color generator",
        "generate random RGB color",
        "random color picker"
      ]
    ],
    [
      "gerador de cores aleatórias",
      [
        "gerador de cor HEX aleatória",
        "gerar cor RGB aleatória",
        "escolher cor aleatória"
      ]
    ]
  ],
  "alpha-color": [
    [
      "HEX alpha color converter",
      [
        "8 digit HEX color converter",
        "HEX opacity to RGBA",
        "color transparency converter"
      ]
    ],
    [
      "conversor HEX com transparência",
      [
        "cor HEX com opacidade",
        "converter HEX para RGBA",
        "código de cor com transparência"
      ]
    ]
  ],
  "text-color-picker": [
    [
      "accessible text color picker",
      [
        "black or white text color",
        "WCAG text color contrast",
        "best text color for background"
      ]
    ],
    [
      "escolhedor de cor de texto acessível",
      [
        "melhor cor de texto para fundo",
        "texto preto ou branco contraste",
        "cor de texto acessível WCAG"
      ]
    ]
  ],
  "date-difference": [
    [
      "date difference calculator",
      [
        "days between two dates",
        "calculate date duration",
        "date interval calculator"
      ]
    ],
    [
      "calculadora de diferença entre datas",
      [
        "dias entre duas datas",
        "calcular intervalo de datas",
        "duração entre datas"
      ]
    ]
  ],
  "date-add-days": [
    [
      "add days to date calculator",
      [
        "calculate date after days",
        "date plus days calculator",
        "add calendar days online"
      ]
    ],
    [
      "calculadora para adicionar dias a uma data",
      [
        "somar dias a uma data",
        "calcular data futura",
        "adicionar dias ao calendário"
      ]
    ]
  ],
  "date-subtract-days": [
    [
      "subtract days from date calculator",
      [
        "calculate date before days",
        "date minus days calculator",
        "subtract calendar days"
      ]
    ],
    [
      "calculadora para subtrair dias a uma data",
      [
        "subtrair dias de uma data",
        "calcular data anterior",
        "retirar dias do calendário"
      ]
    ]
  ],
  "date-to-iso": [
    [
      "date to ISO 8601 converter",
      [
        "convert date to ISO format",
        "ISO date formatter",
        "date ISO string converter"
      ]
    ],
    [
      "conversor de data para ISO 8601",
      [
        "converter data para formato ISO",
        "formatar data ISO",
        "data em formato internacional"
      ]
    ]
  ],
  "unix-time": [
    [
      "Unix timestamp generator",
      [
        "current Unix time in seconds",
        "Unix milliseconds generator",
        "epoch time now"
      ]
    ],
    [
      "gerador de Unix timestamp",
      [
        "hora Unix actual em segundos",
        "gerador de milissegundos Unix",
        "timestamp epoch actual"
      ]
    ]
  ],
  "age-calculator": [
    [
      "age calculator online",
      [
        "calculate age in years months days",
        "date of birth age calculator",
        "exact age calculator"
      ]
    ],
    [
      "calculadora de idade online",
      [
        "calcular idade em anos meses e dias",
        "idade pela data de nascimento",
        "idade exacta online"
      ]
    ]
  ],
  "weekday-finder": [
    [
      "day of the week calculator",
      [
        "weekday finder by date",
        "what day was a date",
        "find weekday online"
      ]
    ],
    [
      "calculadora do dia da semana",
      [
        "descobrir dia da semana por data",
        "que dia foi uma data",
        "dia da semana online"
      ]
    ]
  ],
  "days-in-month": [
    [
      "days in month calculator",
      [
        "how many days in a month",
        "days in February leap year",
        "month length calculator"
      ]
    ],
    [
      "calculadora de dias do mês",
      [
        "quantos dias tem um mês",
        "dias de Fevereiro em ano bissexto",
        "número de dias por mês"
      ]
    ]
  ],
  "iso-week": [
    [
      "ISO week number calculator",
      [
        "ISO 8601 week number",
        "week of year calculator",
        "find ISO calendar week"
      ]
    ],
    [
      "calculadora de semana ISO",
      [
        "número da semana ISO 8601",
        "semana do ano calculadora",
        "descobrir semana ISO"
      ]
    ]
  ],
  "time-converter": [
    [
      "12 hour to 24 hour time converter",
      [
        "convert AM PM to 24 hour time",
        "24 hour clock converter",
        "12 24 time format converter"
      ]
    ],
    [
      "conversor de hora 12 e 24 horas",
      [
        "converter AM PM para 24 horas",
        "formato de hora de 12 horas",
        "relógio de 24 horas"
      ]
    ]
  ]
};

const titleCase = value => value.replace(/\b[a-z]/g, letter => letter.toUpperCase())
  .replace(/\bPdf\b/g,"PDF").replace(/\bCsv\b/g,"CSV").replace(/\bJson\b/g,"JSON")
  .replace(/\bCss\b/g,"CSS").replace(/\bHtml\b/g,"HTML").replace(/\bRgb\b/g,"RGB")
  .replace(/\bHex\b/g,"HEX").replace(/\bVat\b/g,"VAT").replace(/\bUrl\b/g,"URL")
  .replace(/\bIso\b/g,"ISO").replace(/\bWcag\b/g,"WCAG").replace(/\bSha-256\b/g,"SHA-256");

const tools = {};
for (const [id, locales] of Object.entries(keywordData)) {
  const tool = activeTools.tools.find(item => item.id === id);
  if (!tool) throw new Error("SEO metadata has no catalogue entry for " + id);
  const buildLocale = (key, description, name) => {
    const entry = locales[key === "en" ? 0 : 1];
    if (!Array.isArray(entry)) throw new Error("Missing " + key + " keyword entry for " + id);
    const [primary, secondary] = entry;
    const h1 = titleCase(primary);
    const originalDescription = String(description || "").trim();
    const suffix = key === "en"
      ? " Use it in your browser, enter the data and review the result before continuing."
      : " Utiliza a ferramenta no navegador, introduz os dados e confirma o resultado antes de continuar.";
    const metaDescription = originalDescription.length < 70
      ? originalDescription + suffix
      : originalDescription;
    const titleBase = h1.replace(/\s+(?:online\s+(?:free|gratis|grátis)|online|free|gratis|grátis)$/i, "").trim() || h1;
    const titleLimit = 49;
    const conciseTitle = titleBase.length > titleLimit
      ? titleBase.slice(0, titleLimit + 1).replace(/\s+\S*$/, "").trim()
      : titleBase;
    return {
      primary,
      secondary,
      title: conciseTitle + " | Nexauren",
      h1,
      description: metaDescription,
      intro: metaDescription
    };
  };
  tools[id] = {
    path: tool.path,
    category: tool.category,
    intent: "Task completion — the visitor wants to complete this specific task in the browser.",
    en: buildLocale("en", tool.description_en, tool.name_en),
    pt: buildLocale("pt", tool.description, tool.name)
  };
}

export const REVIVED_SEO_MAP = {
  version: "2026-12-21",
  categories: {
    audio: {
      intent: "Audio editing and inspection utilities for browser-based tasks.",
      en: {
        primary: "free online audio tools",
        secondary: ["audio cutter online", "audio volume changer", "audio file information"],
        title: "Free Online Audio Tools | Nexauren",
        h1: "Free Online Audio Tools",
        description: "Trim, adjust volume, normalize, reverse and inspect audio files in your browser. Export edited audio as WAV.",
        intro: "Use browser-based audio tools to trim clips, adjust volume, apply fades, change playback speed and inspect audio properties."
      },
      pt: {
        primary: "ferramentas de áudio online grátis",
        secondary: ["cortar áudio online", "ajustar volume de áudio", "informações de ficheiro áudio"],
        title: "Ferramentas de Áudio Online Grátis | Nexauren",
        h1: "Ferramentas de Áudio Online Grátis",
        description: "Corta segmentos, ajusta o volume, normaliza e consulta ficheiros de áudio no navegador. Exporta o resultado em WAV.",
        intro: "Utiliza ferramentas de áudio no navegador para cortar segmentos, ajustar o volume, aplicar fades, alterar a velocidade e consultar propriedades."
      }
    },
    colors: {
      intent: "Color conversion, accessibility and CSS design utilities.",
      en: {
        primary: "free online color tools",
        secondary: ["HEX to RGB converter", "color contrast checker", "CSS gradient generator"],
        title: "Free Online Color Tools | Nexauren",
        h1: "Free Online Color Tools",
        description: "Convert HEX and RGB values, check WCAG color contrast, mix colors and generate palettes and CSS gradients.",
        intro: "Explore practical color tools for converting values, checking text contrast, mixing colors and creating CSS gradients."
      },
      pt: {
        primary: "ferramentas de cores online grátis",
        secondary: ["conversor HEX para RGB", "verificador de contraste WCAG", "gerador de gradiente CSS"],
        title: "Ferramentas de Cores Online Grátis | Nexauren",
        h1: "Ferramentas de Cores Online Grátis",
        description: "Converte valores HEX e RGB, verifica contraste WCAG, mistura cores e cria paletas e gradientes CSS.",
        intro: "Explora ferramentas de cor para converter valores, verificar contraste de texto, misturar cores e criar gradientes CSS."
      }
    },
    dates: {
      intent: "Date and time calculators for calendar and time-format tasks.",
      en: {
        primary: "free online date and time tools",
        secondary: ["date difference calculator", "days in month calculator", "Unix timestamp generator"],
        title: "Free Date and Time Tools | Nexauren",
        h1: "Free Date and Time Tools",
        description: "Calculate date differences, add or subtract days, find weekdays, calculate age and convert 12-hour and 24-hour time.",
        intro: "Use date and time utilities for calendar calculations, ISO dates, Unix timestamps, age calculations and time formats."
      },
      pt: {
        primary: "ferramentas de data e hora online grátis",
        secondary: ["calculadora de diferença entre datas", "calculadora de dias do mês", "gerador de Unix timestamp"],
        title: "Ferramentas de Data e Hora Online Grátis | Nexauren",
        h1: "Ferramentas de Data e Hora Online Grátis",
        description: "Calcula diferenças entre datas, adiciona ou subtrai dias, descobre dias da semana, calcula idades e converte horas.",
        intro: "Utiliza ferramentas de calendário para calcular intervalos, datas ISO, timestamps Unix, idades e formatos de hora."
      }
    }
  },
  tools
};
