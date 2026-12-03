(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const main = $("main[data-tool-id]");
  if (!main) return;

  const toolId = main.dataset.toolId;
  const pt = document.documentElement.lang === "pt-PT";
  const t = (english, portuguese) => pt ? portuguese : english;

  const dependencyLoads = new Map();
  function loadGlobal(name, sources) {
    if (window[name]) return Promise.resolve(window[name]);
    if (dependencyLoads.has(name)) return dependencyLoads.get(name);
    const loading = (async () => {
      let lastError = null;
      for (const source of sources) {
        try {
          await new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = source;
            script.async = true;
            script.onload = resolve;
            script.onerror = () => reject(new Error("Could not load " + name + " from " + source));
            document.head.append(script);
          });
          if (window[name]) return window[name];
          throw new Error(name + " did not initialise.");
        } catch (error) {
          lastError = error;
        }
      }
      throw lastError || new Error(name + " is unavailable.");
    })();
    dependencyLoads.set(name, loading);
    loading.catch(() => dependencyLoads.delete(name));
    return loading;
  }
  const ensureQrEngine = () => loadGlobal("QRCode", [
    "/vendor/qrcode.min.js",
    "https://cdn.jsdelivr.net/npm/qrcode@1.5.1/build/qrcode.min.js",
    "https://unpkg.com/qrcode@1.5.1/build/qrcode.min.js"
  ]);
  const ensureQrScanner = () => loadGlobal("jsQR", [
    "/vendor/jsQR.js",
    "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js",
    "https://unpkg.com/jsqr@1.4.0/dist/jsQR.min.js"
  ]);

  const statusNode = $("[data-status]");
  const setStatus = (message, state = "info") => {
    if (!statusNode) return;
    statusNode.textContent = message;
    statusNode.dataset.state = state;
    statusNode.setAttribute("role", state === "error" ? "alert" : "status");
  };

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.position = "fixed";
    anchor.style.left = "-9999px";
    document.body.append(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 30000);
  }

  function dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl).split(",", 2);
    if (parts.length !== 2 || !parts[0].startsWith("data:")) {
      throw new Error("The generated image is not a valid data URL.");
    }
    const mime = (parts[0].match(/^data:([^;]+)/) || [])[1] || "application/octet-stream";
    const binary = parts[0].includes(";base64")
      ? atob(parts[1])
      : decodeURIComponent(parts[1]);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return new Blob([bytes], { type: mime });
  }

  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return;
      } catch {
        // Fall back when clipboard permissions are denied by the browser.
      }
    }
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    field.style.left = "-9999px";
    document.body.append(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Copy is unavailable");
  }

  async function renderQr(payload, preview) {
    await ensureQrEngine();
    const foreground = $("#qr-foreground")?.value || "#101B35";
    const background = $("#qr-background")?.value || "#FFFFFF";
    const options = {
      errorCorrectionLevel: "H",
      margin: 3,
      width: 1024,
      color: { dark: foreground, light: background }
    };
    const dataUrl = await window.QRCode.toDataURL(payload, options);
    const image = $("[data-qr-image]", preview);
    const placeholder = $("[data-qr-placeholder]", preview);
    image.src = dataUrl;
    image.classList.add("is-ready");
    placeholder.hidden = true;
    preview.dataset.payload = payload;
    preview.dataset.png = dataUrl;
    preview.dataset.foreground = foreground;
    preview.dataset.background = background;
    return dataUrl;
  }

  function safeUrl(value) {
    try {
      const parsed = new URL(value);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function escapeWifi(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/:/g, "\\:");
  }

  if (toolId === "qr-code-generator" || toolId === "wifi-qr-code-generator") {
    const form = $("[data-qr-form]");
    const preview = $("[data-qr-preview]");
    const generateButton = $("[data-generate-qr]");
    let currentPayload = "";
    let currentSvg = "";
    const downloadPngButton = $("[data-download-png]");
    const downloadSvgButton = $("[data-download-svg]");
    const copyPayloadButton = $("[data-copy-payload]");

    function setActionsEnabled(enabled) {
      [downloadPngButton, downloadSvgButton, copyPayloadButton]
        .filter(Boolean)
        .forEach((button) => { button.disabled = !enabled; });
    }

    function clearPreview() {
      const image = $("[data-qr-image]", preview);
      const placeholder = $("[data-qr-placeholder]", preview);
      if (image) {
        image.removeAttribute("src");
        image.classList.remove("is-ready");
      }
      if (placeholder) placeholder.hidden = false;
      if (preview) {
        delete preview.dataset.payload;
        delete preview.dataset.png;
        delete preview.dataset.foreground;
        delete preview.dataset.background;
      }
      currentSvg = "";
      const caption = $("[data-qr-caption]", preview);
      if (caption) caption.textContent = t("Waiting for content", "À espera de conteúdo");
    }

    function buildPayload() {
      const get = (id) => $("#" + id)?.value?.trim() || "";
      const kind = toolId === "wifi-qr-code-generator" ? "wifi" : get("qr-kind");
      if (kind === "url") {
        const url = safeUrl(get("qr-url"));
        if (!url) throw new Error(t("Enter a valid website address starting with https:// or http://.","Introduz um endereço válido, começado por https:// ou http://."));
        return url;
      }
      if (kind === "text") {
        const value = get("qr-text");
        if (!value) throw new Error(t("Enter the text you want to encode.","Introduz o texto que pretendes incluir."));
        return value;
      }
      if (kind === "wifi") {
        const ssid = get("qr-wifi-name");
        const password = get("qr-wifi-password");
        const security = get("qr-wifi-security") || "WPA";
        if (!ssid) throw new Error(t("Enter the Wi-Fi network name (SSID).","Introduz o nome da rede Wi-Fi (SSID)."));
        if (security !== "nopass" && !password) throw new Error(t("Enter the Wi-Fi password.","Introduz a palavra-passe da rede Wi-Fi."));
        const hidden = $("#qr-wifi-hidden")?.checked ? "true" : "false";
        return "WIFI:T:" + security + ";S:" + escapeWifi(ssid) + ";P:" + escapeWifi(password) + ";H:" + hidden + ";;";
      }
      if (kind === "email") {
        const email = get("qr-email");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(t("Enter a valid email address.","Introduz um endereço de email válido."));
        const params = new URLSearchParams();
        if (get("qr-email-subject")) params.set("subject", get("qr-email-subject"));
        if (get("qr-email-body")) params.set("body", get("qr-email-body"));
        return "mailto:" + email + (params.size ? "?" + params.toString() : "");
      }
      if (kind === "phone") {
        const phone = get("qr-phone");
        if (!/^\+?[0-9\s().-]{5,24}$/.test(phone)) throw new Error(t("Enter a valid phone number.","Introduz um número de telefone válido."));
        return "tel:" + phone.replace(/[^\d+]/g, "");
      }
      if (kind === "sms") {
        const phone = get("qr-sms-phone");
        if (!/^\+?[0-9\s().-]{5,24}$/.test(phone)) throw new Error(t("Enter a valid phone number.","Introduz um número de telefone válido."));
        return "SMSTO:" + phone.replace(/[^\d+]/g, "") + ":" + get("qr-sms-message");
      }
      if (kind === "vcard") {
        const name = get("qr-contact-name");
        if (!name) throw new Error(t("Enter the contact name.","Introduz o nome do contacto."));
        return [
          "BEGIN:VCARD", "VERSION:3.0", "FN:" + name.replace(/[\r\n]/g, " "),
          get("qr-contact-phone") ? "TEL:" + get("qr-contact-phone") : "",
          get("qr-contact-email") ? "EMAIL:" + get("qr-contact-email") : "",
          "END:VCARD"
        ].filter(Boolean).join("\r\n");
      }
      if (kind === "whatsapp") {
        const number = get("qr-whatsapp").replace(/[^\d]/g, "");
        if (number.length < 7) throw new Error(t("Enter a phone number with country code.","Introduz um número de telefone com indicativo do país."));
        const url = new URL("https://wa.me/" + number);
        if (get("qr-whatsapp-message")) url.searchParams.set("text", get("qr-whatsapp-message"));
        return url.href;
      }
      throw new Error(t("Choose a supported QR code type.","Escolhe um tipo de conteúdo QR suportado."));
    }

    function updateKind() {
      const kind = toolId === "wifi-qr-code-generator" ? "wifi" : $("#qr-kind")?.value || "url";
      $$("[data-qr-kind]").forEach((section) => {
        const active = section.dataset.qrKind === kind;
        section.hidden = !active;
        section.querySelectorAll("input,textarea,select").forEach((field) => { field.disabled = !active; });
      });
      const wifiPassword = $("#qr-wifi-password");
      if (wifiPassword && kind === "wifi") wifiPassword.disabled = $("#qr-wifi-security")?.value === "nopass";
    }

    $("#qr-kind")?.addEventListener("change", updateKind);
    $("#qr-wifi-security")?.addEventListener("change", (event) => {
      const noPassword = event.target.value === "nopass";
      const field = $("#qr-wifi-password");
      if (field) {
        field.disabled = noPassword;
        field.required = !noPassword;
        if (noPassword) field.value = "";
      }
    });
    updateKind();
    setActionsEnabled(false);
    form?.addEventListener("reset", () => window.setTimeout(() => {
      currentPayload = "";
      setActionsEnabled(false);
      clearPreview();
      updateKind();
    }, 0));

    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      generateButton.disabled = true;
      currentPayload = "";
      setActionsEnabled(false);
      clearPreview();
      setStatus(t("Preparing your QR code…","A preparar o teu código QR…"), "busy");
      try {
        const payload = buildPayload();
        await renderQr(payload, preview);
        const svg = await window.QRCode.toString(payload, {
          type: "svg", errorCorrectionLevel: "H", margin: 3,
          color: { dark: preview.dataset.foreground || "#101B35", light: preview.dataset.background || "#FFFFFF" }
        });
        currentPayload = payload;
        currentSvg = svg;
        setActionsEnabled(true);
        $("[data-qr-caption]", preview).textContent = t("QR code ready to download","Código QR pronto para descarregar");
        setStatus(t("QR code created in this browser. Your content has not been uploaded.","Código QR criado no navegador. O teu conteúdo não foi enviado para um servidor."), "success");
      } catch (error) {
        currentPayload = "";
        setActionsEnabled(false);
        clearPreview();
        setStatus(error instanceof Error ? error.message : t("The QR code could not be created.","Não foi possível criar o código QR."), "error");
      } finally {
        generateButton.disabled = false;
      }
    });

    downloadPngButton?.addEventListener("click", () => {
      const image = $("[data-qr-image]", preview);
      if (!currentPayload || !image?.src) return setStatus(t("Generate a QR code first.","Gera primeiro um código QR."), "error");
      try {
        downloadBlob(dataUrlToBlob(image.src), "nexauren-qr-code.png");
        setStatus(t("PNG download started.","A transferência PNG começou."), "success");
      } catch {
        setStatus(t("PNG export failed. Generate the QR code again and retry.","A exportação PNG falhou. Gera novamente o QR Code e tenta outra vez."), "error");
      }
    });

    downloadSvgButton?.addEventListener("click", () => {
      if (!currentPayload || !currentSvg) return setStatus(t("Generate a QR code first.","Gera primeiro um código QR."), "error");
      downloadBlob(new Blob([currentSvg], { type: "image/svg+xml;charset=utf-8" }), "nexauren-qr-code.svg");
      setStatus(t("SVG download started.","A transferência SVG começou."), "success");
    });

    copyPayloadButton?.addEventListener("click", async () => {
      if (!currentPayload) return setStatus(t("Generate a QR code first.","Gera primeiro um código QR."), "error");
      try { await copyText(currentPayload); setStatus(t("QR content copied.","Conteúdo do QR copiado."), "success"); }
      catch { setStatus(t("The content could not be copied.","Não foi possível copiar o conteúdo."), "error"); }
    });
  }

  if (toolId === "qr-code-scanner") {
    const input = $("#qr-image-file");
    const video = $("[data-scanner-video]");
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const output = $("[data-scan-result]");
    const openLink = $("[data-open-scan-link]");
    const copyButton = $("[data-copy-scan]");
    const cameraButton = $("[data-start-camera]");
    const stopButton = $("[data-stop-camera]");
    let stream = null;
    let animationId = 0;
    let lastScanAt = 0;
    let lastResult = "";

    function showResult(value) {
      lastResult = value;
      output.textContent = value;
      const link = safeUrl(value);
      if (openLink) {
        openLink.hidden = !link;
        openLink.href = link || "#";
      }
      if (copyButton) copyButton.disabled = !value;
      setStatus(t("QR code found. Check the content before opening any link.","QR Code encontrado. Verifica o conteúdo antes de abrir uma ligação."), "success");
    }

    async function scanFile(file) {
      if (!file || !file.type.startsWith("image/")) throw new Error(t("Choose a PNG, JPG or WebP image.","Escolhe uma imagem PNG, JPG ou WebP."));
      if (file.size > 18 * 1024 * 1024) throw new Error(t("The image must be smaller than 18 MB.","A imagem deve ter menos de 18 MB."));
      setStatus(t("Reading the image…","A ler a imagem…"), "busy");
      await ensureQrScanner();
      let bitmap = null;
      let objectUrl = "";
      try {
        let drawable;
        if (typeof createImageBitmap === "function") {
          bitmap = await createImageBitmap(file);
          drawable = bitmap;
        } else {
          objectUrl = URL.createObjectURL(file);
          drawable = await new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error("The selected image could not be opened."));
            image.src = objectUrl;
          });
        }
        const max = 1600;
        const width = drawable.width || drawable.naturalWidth;
        const height = drawable.height || drawable.naturalHeight;
        const scale = Math.min(1, max / Math.max(width, height));
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        context.drawImage(drawable, 0, 0, canvas.width, canvas.height);
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = window.jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
        if (!code) throw new Error(t("No QR code was found. Try a clearer, higher-resolution image.","Não foi encontrado nenhum QR Code. Experimenta uma imagem mais nítida e com maior resolução."));
        showResult(code.data);
      } finally {
        bitmap?.close?.();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    }

    input?.addEventListener("change", async () => {
      try { await scanFile(input.files?.[0]); }
      catch (error) { setStatus(error instanceof Error ? error.message : t("Image scanning failed.","A leitura da imagem falhou."), "error"); }
      finally { input.value = ""; }
    });

    function stopCamera() {
      if (animationId) cancelAnimationFrame(animationId);
      animationId = 0;
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      if (video) {
        video.pause();
        video.srcObject = null;
        video.classList.remove("is-active");
      }
      if (cameraButton) cameraButton.disabled = false;
      if (stopButton) stopButton.hidden = true;
    }

    function scanFrame(timestamp = 0) {
      if (!stream || !video || video.readyState < 2) {
        lastScanAt = 0;
        animationId = requestAnimationFrame(scanFrame);
        return;
      }
      // Throttle decoding and downscale camera frames to avoid excessive mobile CPU use.
      if (timestamp - lastScanAt >= 140) {
        lastScanAt = timestamp;
        try {
          const sourceWidth = video.videoWidth;
          const sourceHeight = video.videoHeight;
          const scale = Math.min(1, 1280 / Math.max(sourceWidth, sourceHeight));
          const width = Math.max(1, Math.round(sourceWidth * scale));
          const height = Math.max(1, Math.round(sourceHeight * scale));
          canvas.width = width;
          canvas.height = height;
          context.drawImage(video, 0, 0, width, height);
          const pixels = context.getImageData(0, 0, width, height);
          const code = window.jsQR(pixels.data, width, height, { inversionAttempts: "attemptBoth" });
          if (code) {
            showResult(code.data);
            stopCamera();
            return;
          }
        } catch {
          // Keep the scanner active; the user can stop it with the visible button.
        }
      }
      animationId = requestAnimationFrame(scanFrame);
    }

    cameraButton?.addEventListener("click", async () => {
      try {
        await ensureQrScanner();
      } catch (error) {
        setStatus(t("The QR scanner could not load. Check your connection and refresh the page.","O leitor QR não foi carregado. Verifica a ligação e atualiza a página.") + " " + (error?.message || ""), "error");
        return;
      }
      if (!context) {
        setStatus(t("This browser cannot process camera images. Upload a QR image instead.","Este navegador não consegue processar imagens da câmara. Carrega uma imagem QR."), "error");
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus(t("Camera access requires HTTPS and a browser that supports camera capture. Upload an image instead.","O acesso à câmara exige HTTPS e um navegador compatível. Em alternativa, carrega uma imagem."), "error");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        video.srcObject = stream;
        video.classList.add("is-active");
        await video.play();
        cameraButton.disabled = true;
        stopButton.hidden = false;
        setStatus(t("Camera active. Point it at a QR code.","Câmara ativa. Aponta-a para um QR Code."), "busy");
        lastScanAt = 0;
        animationId = requestAnimationFrame(scanFrame);
      } catch (error) {
        stopCamera();
        setStatus(error instanceof Error ? error.message : t("Camera access was not granted.","O acesso à câmara não foi autorizado."), "error");
      }
    });
    stopButton?.addEventListener("click", stopCamera);
    copyButton?.addEventListener("click", async () => {
      if (!lastResult) return;
      try { await copyText(lastResult); setStatus(t("QR result copied.","Resultado QR copiado."), "success"); }
      catch { setStatus(t("The result could not be copied.","Não foi possível copiar o resultado."), "error"); }
    });
    window.addEventListener("pagehide", stopCamera);
  }

  if (toolId === "uid-generator") {
    const generate = $("[data-generate-uid]");
    const output = $("[data-uid-output]");
    const type = $("#uid-type");
    const count = $("#uid-count");

    function randomBytes(length) {
      const bytes = new Uint8Array(length);
      crypto.getRandomValues(bytes);
      return bytes;
    }

    function uuidV4() {
      const bytes = randomBytes(16);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
      return hex.slice(0,8) + "-" + hex.slice(8,12) + "-" + hex.slice(12,16) + "-" + hex.slice(16,20) + "-" + hex.slice(20);
    }

    function uuidV7() {
      const bytes = randomBytes(16);
      const time = BigInt(Date.now());
      for (let index = 5; index >= 0; index--) {
        bytes[index] = Number((time >> BigInt((5-index)*8)) & 255n);
      }
      bytes[6] = (bytes[6] & 0x0f) | 0x70;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
      return hex.slice(0,8) + "-" + hex.slice(8,12) + "-" + hex.slice(12,16) + "-" + hex.slice(16,20) + "-" + hex.slice(20);
    }

    const crockford = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    function ulid() {
      let time = BigInt(Date.now());
      let timePart = "";
      for (let index = 0; index < 10; index++) {
        timePart = crockford[Number(time & 31n)] + timePart;
        time >>= 5n;
      }
      const bytes = randomBytes(10);
      let value = 0n;
      for (const byte of bytes) value = (value << 8n) | BigInt(byte);
      let randomPart = "";
      for (let index = 0; index < 16; index++) {
        randomPart = crockford[Number(value & 31n)] + randomPart;
        value >>= 5n;
      }
      return timePart + randomPart;
    }

    const nanoAlphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-";
    function nanoid() {
      const bytes = randomBytes(21);
      return [...bytes].map((byte) => nanoAlphabet[byte & 63]).join("");
    }

    generate?.addEventListener("click", () => {
      try {
        const amount = Math.max(1, Math.min(100, Number(count?.value) || 1));
        const method = type?.value || "uuid-v4";
        const create = method === "uuid-v7" ? uuidV7 : method === "ulid" ? ulid : method === "nanoid" ? nanoid : uuidV4;
        const values = Array.from({ length: amount }, create);
        output.value = values.join("\n");
        setStatus(values.length + (pt ? " identificador(es) gerado(s) localmente." : " identifier(s) generated locally."), "success");
      } catch {
        setStatus(t("Secure random generation is unavailable in this browser. Open the site over HTTPS.","A geração aleatória segura não está disponível neste navegador. Abre o site através de HTTPS."), "error");
      }
    });
    $("[data-copy-uid]")?.addEventListener("click", async () => {
      if (!output.value) return setStatus(t("Generate identifiers first.","Gera primeiro os identificadores."), "error");
      try { await copyText(output.value); setStatus(t("Identifiers copied.","Identificadores copiados."), "success"); }
      catch { setStatus(t("The identifiers could not be copied.","Não foi possível copiar os identificadores."), "error"); }
    });
    $("[data-download-uid]")?.addEventListener("click", () => {
      if (!output.value) return setStatus(t("Generate identifiers first.","Gera primeiro os identificadores."), "error");
      downloadBlob(new Blob([output.value + "\n"], { type: "text/plain;charset=utf-8" }), "nexauren-unique-identifiers.txt");
      setStatus(t("Text file download started.","A transferência do ficheiro de texto começou."), "success");
    });
  }
})();