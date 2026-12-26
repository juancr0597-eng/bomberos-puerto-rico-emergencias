let informes = JSON.parse(localStorage.getItem(STORAGE_KEYS.INFORMES) || "[]");
let entidad = { ...ENTIDAD_DEFAULT, ...JSON.parse(localStorage.getItem(STORAGE_KEYS.ENTIDAD) || "{}") };
let editIndex = null;
function guardarStorage() {
  localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(informes));
  localStorage.setItem(STORAGE_KEYS.ENTIDAD, JSON.stringify(entidad));
  const elCount = document.getElementById("countHistorial");
  if (elCount) elCount.textContent = informes.length;
}
async function sincronizarEmergenciaRemota(inf) {
  if (!window.CBV_DB?.guardarEmergencia) return { ok: false, motivo: "sin_db" };
  try {
    await window.CBV_DB.guardarEmergencia(inf);
    return { ok: true };
  } catch (err) {
    console.warn("[CBV_DB] No se pudo sincronizar:", err);
    return { ok: false, error: err };
  }
}
function renderEncabezadoEntidad() {
  const elNombre = document.getElementById("entidadNombreHeader");
  const elSub = document.getElementById("entidadSubHeader");
  if (elNombre) elNombre.textContent = entidad.nombre;
  if (elSub) {
    elSub.textContent = `NIT: ${entidad.nit} • ${entidad.municipio}${entidad.sede ? " • " + entidad.sede : ""}`;
  }
  const logo1 = entidad.logoBomberosCustom
    ? `<img src="${entidad.logoBomberosCustom}" alt="Logo" />`
    : (typeof LOGOS_SVG !== "undefined" ? LOGOS_SVG.bomberos : "");
  const logo2 = entidad.logoTerritorioCustom
    ? `<img src="${entidad.logoTerritorioCustom}" alt="Logo" />`
    : (typeof LOGOS_SVG !== "undefined" ? LOGOS_SVG.territorio : "");
  const elLogos = document.getElementById("headerLogos");
  if (elLogos) elLogos.innerHTML = logo1 + logo2;
  const fav = document.getElementById("faviconApp");
  const logoTerritorial = entidad.logoTerritorioCustom || "img/logo_territorial.png?v=3";
  if (fav) fav.href = logoTerritorial;
}
function poblarSelects(filtro = "") {
  const selEvento = document.getElementById("claseEvento");
  if (selEvento && typeof CLASES_EVENTO !== "undefined") {
    const actual = selEvento.value;
    const filtrados = CLASES_EVENTO.filter(ev => ev.toLowerCase().includes(filtro.toLowerCase()));
    selEvento.innerHTML = filtrados.map(ev => `<option value="${ev}">${ev}</option>`).join("");
    if (actual && filtrados.includes(actual)) selEvento.value = actual;
  }
  const selDoc = document.getElementById("reportaTipoDoc");
  if (selDoc && !selDoc.options.length && typeof TIPOS_DOCUMENTO !== "undefined") {
    selDoc.innerHTML = TIPOS_DOCUMENTO.map(d =>
      `<option value="${d.codigo}">${d.codigo === d.nombre ? d.nombre : `${d.codigo} - ${d.nombre}`}</option>`
    ).join("");
  }
}
function opcionesTipoDocHtml(seleccionado = "Por establecer") {
  const lista = typeof TIPOS_DOCUMENTO !== "undefined" ? TIPOS_DOCUMENTO : [];
  if (!lista.length) {
    return `<option value="${seleccionado || "Por establecer"}" selected>${seleccionado || "Por establecer"}</option>`;
  }
  return lista.map(d => {
    const texto = d.codigo === d.nombre ? d.nombre : `${d.codigo} - ${d.nombre}`;
    const sel = d.codigo === seleccionado ? " selected" : "";
    return `<option value="${d.codigo}"${sel}>${texto}</option>`;
  }).join("");
}
function addFilaPersona(tbodyId, nombre = "", doc = "", tipoDoc = "Por establecer") {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="p-nom" value="${nombre}" /></td>
    <td><select class="p-tdoc">${opcionesTipoDocHtml(tipoDoc)}</select></td>
    <td><input type="text" class="p-id" value="${doc}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  document.getElementById(tbodyId)?.appendChild(tr);
}
function addFilaVehiculo(v = {}) {
  const clases = typeof CLASES_VEHICULO !== "undefined" ? CLASES_VEHICULO : [];
  const tipos = typeof TIPOS_VEHICULO !== "undefined" ? TIPOS_VEHICULO : [];
  const optsClase = clases.map(c => `<option value="${c}" ${v.clase === c ? "selected" : ""}>${c}</option>`).join("");
  const optsTipo = tipos.map(t => `<option value="${t}" ${v.tipo === t ? "selected" : ""}>${t}</option>`).join("");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="v-marca" value="${v.marca || ""}" /></td>
    <td><select class="v-clase">${optsClase}</select></td>
    <td><input type="text" class="v-color" value="${v.color || ""}" /></td>
    <td><select class="v-tipo">${optsTipo}</select></td>
    <td><input type="text" class="v-placa" value="${v.placa || ""}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  document.getElementById("tbVehiculos")?.appendChild(tr);
}
function addFilaMaquina(m = {}) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="m-num" value="${m.num || ""}" /></td>
    <td><input type="text" class="m-tipo" value="${m.tipo || ""}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  document.getElementById("tbMaquinas")?.appendChild(tr);
}
const RANGOS_CBV = ["Capitán", "Teniente", "Subteniente", "Sargento", "Cabo", "Bombero"];
function addFilaPersonal(p = {}) {
  const listaPersonal = typeof PERSONAL_CBV !== "undefined" ? PERSONAL_CBV : [];
  const listaRangos = typeof RANGOS_CBV !== "undefined" ? RANGOS_CBV : [];
  const rangoActual = String(p.rango || "").trim();
  const nombreActual = String(p.nombre || "").trim();
  const contactoActual = String(p.contacto || "").trim();
  const opcionesRango = [...listaRangos];
  if (rangoActual && !opcionesRango.includes(rangoActual)) opcionesRango.unshift(rangoActual);
  const optsRangoHtml = '<option value="">Seleccione...</option>' +
    opcionesRango.map(r => `<option value="${r}" ${r === rangoActual ? "selected" : ""}>${r}</option>`).join("");
  const opciones = [...listaPersonal];
  if (nombreActual && !opciones.some(item => item.nombre === nombreActual)) {
    opciones.unshift({ nombre: nombreActual, telefono: contactoActual });
  }
  const optsHtml = '<option value="">Seleccione...</option>' +
    opciones.map(item => `<option value="${item.nombre}" data-tel="${item.telefono}" ${item.nombre === nombreActual ? "selected" : ""}>${item.nombre}</option>`).join("");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><select class="u-rango">${optsRangoHtml}</select></td>
    <td><select class="u-nom">${optsHtml}</select></td>
    <td><input type="text" class="u-tel" value="${contactoActual}" /></td>
    <td><input type="text" class="u-firma" value="${p.firma || ""}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  const selNom = tr.querySelector(".u-nom");
  const inpTel = tr.querySelector(".u-tel");
  selNom?.addEventListener("change", () => {
    const optSeleccionada = selNom.options[selNom.selectedIndex];
    const tel = optSeleccionada?.getAttribute("data-tel") || "";
    if (inpTel) {
      inpTel.value = tel;
      inpTel.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  document.getElementById("tbPersonal")?.appendChild(tr);
}
function leerPersonas(tbodyId) {
  return [...document.querySelectorAll(`#${tbodyId} tr`)].map(tr => ({
    nombre: tr.querySelector(".p-nom")?.value.trim() || "",
    tipoDoc: tr.querySelector(".p-tdoc")?.value || "Por establecer",
    identificacion: tr.querySelector(".p-id")?.value.trim() || ""
  })).filter(x => x.nombre || x.identificacion);
}
function recolectarFormulario() {
  const radioVal = name => document.querySelector(`input[name="${name}"]:checked`)?.value || "NO";
  return {
    id: editIndex !== null && informes[editIndex] ? informes[editIndex].id : Date.now(),
    numeroInforme: document.getElementById("numeroInforme")?.value.trim() || "",
    claseEvento: document.getElementById("claseEvento")?.value || "",
    zona: radioVal("zona"),
    fecha: document.getElementById("fecha")?.value || "",
    horaLlamada: document.getElementById("horaLlamada")?.value || "",
    horaSalida: document.getElementById("horaSalida")?.value || "",
    horaLlegada: document.getElementById("horaLlegada")?.value || "",
    barrioVereda: document.getElementById("barrioVereda")?.value.trim() || "",
    direccion: document.getElementById("direccion")?.value.trim() || "",
    reporta: {
      nombre: document.getElementById("reportaNombre")?.value.trim() || "",
      tipoDoc: document.getElementById("reportaTipoDoc")?.value || "",
      identificacion: document.getElementById("reportaId")?.value.trim() || "",
      telefono: document.getElementById("reportaTel")?.value.trim() || ""
    },
    alteracion: radioVal("alteracion"),
    motivoAlteracion: document.getElementById("motivoAlteracion")?.value.trim() || "",
    descripcion: document.getElementById("descripcion")?.value.trim() || "",
    huboHeridos: radioVal("huboHeridos"),
    cantHeridos: Number(document.getElementById("cantHeridos")?.value || 0),
    heridos: leerPersonas("tbHeridos"),
    huboMuertos: radioVal("huboMuertos"),
    cantMuertos: Number(document.getElementById("cantMuertos")?.value || 0),
    muertos: leerPersonas("tbMuertos"),
    huboDesaparecidos: radioVal("huboDesaparecidos"),
    cantDesaparecidos: Number(document.getElementById("cantDesaparecidos")?.value || 0),
    desaparecidos: leerPersonas("tbDesaparecidos"),
    huboVehiculos: radioVal("huboVehiculos"),
    cantVehiculos: Number(document.getElementById("cantVehiculos")?.value || 0),
    vehiculos: [...document.querySelectorAll("#tbVehiculos tr")].map(tr => ({
      marca: tr.querySelector(".v-marca")?.value.trim() || "",
      clase: tr.querySelector(".v-clase")?.value || "",
      color: tr.querySelector(".v-color")?.value.trim() || "",
      tipo: tr.querySelector(".v-tipo")?.value || "",
      placa: tr.querySelector(".v-placa")?.value.trim() || ""
    })),
    maquinas: [...document.querySelectorAll("#tbMaquinas tr")].map(tr => ({
      num: tr.querySelector(".m-num")?.value.trim() || "",
      tipo: tr.querySelector(".m-tipo")?.value.trim() || ""
    })),
    personal: [...document.querySelectorAll("#tbPersonal tr")].map(tr => ({
      rango: tr.querySelector(".u-rango")?.value.trim() || "",
      nombre: tr.querySelector(".u-nom")?.value.trim() || "",
      contacto: tr.querySelector(".u-tel")?.value.trim() || "",
      firma: tr.querySelector(".u-firma")?.value.trim() || ""
    })),
    comandante: document.getElementById("firmaComandante")?.value.trim() || "",
    jefeOperacion: document.getElementById("firmaJefeOp")?.value.trim() || ""
  };
}
function limpiarFormulario() {
  editIndex = null;
  const form = document.getElementById("formEmergencia");
  if (form) form.reset();
  const fechaEl = document.getElementById("fecha");
  if (fechaEl) fechaEl.value = new Date().toISOString().slice(0, 10);
  const cmdEl = document.getElementById("firmaComandante");
  const jefeEl = document.getElementById("firmaJefeOp");
  if (cmdEl) cmdEl.value = entidad.comandante || "";
  if (jefeEl) jefeEl.value = entidad.jefeOperacion || "";
  ["tbHeridos", "tbMuertos", "tbDesaparecidos", "tbVehiculos", "tbMaquinas", "tbPersonal"].forEach(id => {
    const tb = document.getElementById(id);
    if (tb) tb.innerHTML = "";
  });
  if (typeof window.refrescarConsecutivoCBV === "function") window.refrescarConsecutivoCBV(true);
}
function cargarEnFormulario(inf, idx) {
  editIndex = idx;
  document.getElementById("numeroInforme").value = inf.numeroInforme || "";
  document.getElementById("claseEvento").value = inf.claseEvento || (typeof CLASES_EVENTO !== "undefined" ? CLASES_EVENTO[0] : "");
  document.querySelectorAll(`input[name="zona"][value="${inf.zona || "Urbana"}"]`).forEach(r => (r.checked = true));
  document.getElementById("fecha").value = inf.fecha || "";
  document.getElementById("horaLlamada").value = inf.horaLlamada || "";
  document.getElementById("horaSalida").value = inf.horaSalida || "";
  document.getElementById("horaLlegada").value = inf.horaLlegada || "";
  document.getElementById("barrioVereda").value = inf.barrioVereda || "";
  document.getElementById("direccion").value = inf.direccion || "";
  document.getElementById("reportaNombre").value = inf.reporta?.nombre || "";
  document.getElementById("reportaTipoDoc").value = inf.reporta?.tipoDoc || "Por establecer";
  document.getElementById("reportaId").value = inf.reporta?.identificacion || "";
  document.getElementById("reportaTel").value = inf.reporta?.telefono || "";
  document.querySelectorAll(`input[name="alteracion"][value="${inf.alteracion || "NO"}"]`).forEach(r => (r.checked = true));
  document.getElementById("motivoAlteracion").value = inf.motivoAlteracion || "";
  document.getElementById("descripcion").value = inf.descripcion || "";
  document.getElementById("cantHeridos").value = inf.cantHeridos ?? 0;
  document.getElementById("cantMuertos").value = inf.cantMuertos ?? 0;
  document.getElementById("cantDesaparecidos").value = inf.cantDesaparecidos ?? 0;
  document.getElementById("cantVehiculos").value = inf.cantVehiculos ?? 0;
  ["tbHeridos", "tbMuertos", "tbDesaparecidos", "tbVehiculos", "tbMaquinas", "tbPersonal"].forEach(id => {
    const tb = document.getElementById(id);
    if (tb) tb.innerHTML = "";
  });
  (inf.heridos || []).forEach(p => addFilaPersona("tbHeridos", p.nombre, p.identificacion, p.tipoDoc));
  (inf.muertos || []).forEach(p => addFilaPersona("tbMuertos", p.nombre, p.identificacion, p.tipoDoc));
  (inf.desaparecidos || []).forEach(p => addFilaPersona("tbDesaparecidos", p.nombre, p.identificacion, p.tipoDoc));
  (inf.vehiculos || []).forEach(v => addFilaVehiculo(v));
  (inf.maquinas || []).forEach(m => addFilaMaquina(m));
  (inf.personal || []).forEach(u => addFilaPersonal(u));
  document.getElementById("firmaComandante").value = inf.comandante || "";
  document.getElementById("firmaJefeOp").value = inf.jefeOperacion || "";
  if (typeof window.refrescarConsecutivoCBV === "function") window.refrescarConsecutivoCBV(false);
  activarVista("view-form");
}
function renderHistorial() {
  const tb = document.getElementById("tbHistorial");
  if (!tb) return;
  const q = (document.getElementById("buscarHistorial")?.value || "").toLowerCase();
  const rows = informes
    .map((inf, idx) => ({ inf, idx }))
    .filter(({ inf }) => JSON.stringify(inf).toLowerCase().includes(q));
  tb.innerHTML = rows.map(({ inf, idx }) => `
    <tr>
      <td>${inf.numeroInforme || "-"}</td>
      <td>${inf.fecha || "-"}</td>
      <td>${inf.zona || "-"}</td>
      <td>${inf.claseEvento || "-"}</td>
      <td>${inf.barrioVereda || "-"}</td>
      <td>${inf.cantHeridos || 0}</td>
      <td>
        <button class="btn btn-outline" onclick="cargarEnFormulario(informes[${idx}], ${idx})">Editar</button>
        <button class="btn btn-secondary" onclick="imprimirInforme(informes[${idx}])">Imprimir</button>
        <button class="btn btn-danger" onclick="eliminarInforme(${idx})">Borrar</button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="7">No hay informes registrados.</td></tr>`;
}
function confirmarEliminacionCBV(idx) {
  return new Promise((resolve) => {
    const anterior = document.getElementById("cbvModalConfirmEliminar");
    if (anterior) anterior.remove();

    const inf = informes[idx];
    const detalleDoc = inf?.numeroInforme ? ` (N° ${inf.numeroInforme})` : "";

    const overlay = document.createElement("div");
    overlay.id = "cbvModalConfirmEliminar";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText = [
      "position:fixed",
      "inset:0",
      "background:rgba(15,23,42,0.55)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "padding:16px",
      "z-index:99999"
    ].join(";");

    const caja = document.createElement("div");
    caja.style.cssText = [
      "background:#ffffff",
      "color:#0f172a",
      "width:100%",
      "max-width:420px",
      "border-radius:12px",
      "padding:22px 24px",
      "box-shadow:0 20px 45px rgba(0,0,0,0.28)",
      "border:1px solid #e2e8f0",
      "font-family:inherit"
    ].join(";");

    caja.innerHTML = `
      <div style="font-size:1.05rem;font-weight:700;margin-bottom:8px;color:#0f172a;">
        ¿Estas seguro de que deseas eliminar el documento?
      </div>
      <div style="font-size:0.9rem;color:#475569;margin-bottom:20px;">
        Esta acción eliminará el informe${detalleDoc} del historial.
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" id="cbvBtnConfirmNo" style="padding:8px 18px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:600;cursor:pointer;">
          No
        </button>
        <button type="button" id="cbvBtnConfirmSi" style="padding:8px 18px;border-radius:8px;border:none;background:#dc2626;color:#ffffff;font-weight:600;cursor:pointer;">
          Si
        </button>
      </div>
    `;

    const cerrar = (resultado) => {
      document.removeEventListener("keydown", onKeyDown);
      overlay.remove();
      resolve(resultado);
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") cerrar(false);
    };

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) cerrar(false);
    });
    document.addEventListener("keydown", onKeyDown);

    caja.querySelector("#cbvBtnConfirmNo")?.addEventListener("click", () => cerrar(false));
    caja.querySelector("#cbvBtnConfirmSi")?.addEventListener("click", () => cerrar(true));

    overlay.appendChild(caja);
    document.body.appendChild(overlay);
    caja.querySelector("#cbvBtnConfirmNo")?.focus();
  });
}
async function eliminarInforme(idx) {
  const confirmado = await confirmarEliminacionCBV(idx);
  if (!confirmado) return;
  const eliminado = informes[idx];
  informes.splice(idx, 1);
  guardarStorage();
  renderHistorial();
  if (eliminado?.numeroInforme && window.CBV_DB?.eliminarEmergencia) {
    try {
      await window.CBV_DB.eliminarEmergencia(eliminado.numeroInforme);
    } catch (err) {
      console.warn("[CBV_DB] Error al borrar en Supabase:", err);
    }
  }
  if (typeof window.refrescarConsecutivoCBV === "function") window.refrescarConsecutivoCBV(false);
}
function imprimirInforme(inf) {
  const heridos = inf.heridos || [];
  const muertos = inf.muertos || [];
  const desaparecidos = inf.desaparecidos || [];
  const vehiculos = inf.vehiculos || [];
  const maquinas = inf.maquinas || [];
  const personal = inf.personal || [];
  const requiereAnexo =
    heridos.length > 1 || muertos.length > 1 || desaparecidos.length > 1 ||
    vehiculos.length > 1 || maquinas.length > 1 || personal.length > 4;

  const numLimpio = String(inf.numeroInforme || "SIN_NUMERO").replace(/[^\w-]/g, "_");
  const fechaLimpia = String(inf.fecha || "").replace(/[^\w-]/g, "_");
  const nombreSugerido = `Informe_Emergencia_${numLimpio}${fechaLimpia ? "_" + fechaLimpia : ""}`;

  const JsPDF = window.jspdf?.jsPDF;
  if (JsPDF) {
    const doc = new JsPDF({ unit: "mm", format: "letter", orientation: "portrait" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const marginX = 14;
    const maxW = pageW - marginX * 2;
    const bottomReserve = requiereAnexo ? 28 : 30;
    let y = 16;

    const extraerSrcLogo = (custom, selectorImg, fallbackUrl) => {
      if (typeof custom === "string" && custom.startsWith("data:image")) return custom;
      const imgEl = document.querySelector(selectorImg);
      if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) return imgEl.src;
      return fallbackUrl;
    };

    const detectarFormatoImg = (src) => {
      if (!src) return null;
      if (src.includes("image/png") || /\.png(\?|$)/i.test(src)) return "PNG";
      if (src.includes("image/jpeg") || src.includes("image/jpg") || /\.(jpe?g)(\?|$)/i.test(src)) return "JPEG";
      return "PNG";
    };

    const dibujarMarcaDeAguaFondo = () => {
      const watermarkSrc = extraerSrcLogo(null, "#cbvPrintLogoCentro img", "img/logo.jpeg");
      const fmtWater = detectarFormatoImg(watermarkSrc);
      if (!watermarkSrc || !fmtWater) return;
      try {
        if (typeof doc.GState === "function" && typeof doc.setGState === "function") {
          const gs = new doc.GState({ opacity: 0.08 });
          doc.saveGraphicsState();
          doc.setGState(gs);
          doc.addImage(watermarkSrc, fmtWater, (pageW - 82) / 2, (pageH - 82) / 2, 82, 82);
          doc.restoreGraphicsState();
        }
      } catch (_) {}
    };

    const dibujarEncabezadoPagina = (esAnexo = false) => {
      dibujarMarcaDeAguaFondo();

      const logoInst = extraerSrcLogo(entidad.logoBomberosCustom, "#headerLogos img:first-child", "img/logo_institucional.png");
      const logoTerr = extraerSrcLogo(entidad.logoTerritorioCustom, "#headerLogos img:nth-child(2)", "img/logo_territorial.png");
      const fmtInst = detectarFormatoImg(logoInst);
      const fmtTerr = detectarFormatoImg(logoTerr);

      const topY = 12;
      if (logoInst && fmtInst) {
        try { doc.addImage(logoInst, fmtInst, marginX, topY, 16, 16); } catch (_) {}
      }
      if (logoTerr && fmtTerr) {
        try { doc.addImage(logoTerr, fmtTerr, pageW - marginX - 16, topY, 16, 16); } catch (_) {}
      }

      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.text(String(entidad.nombre || "CUERPO DE BOMBEROS VOLUNTARIOS"), pageW / 2, topY + 5, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.text(`NIT: ${entidad.nit || ""} • ${entidad.municipio || ""}`, pageW / 2, topY + 10, { align: "center" });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      const titulo = esAnexo
        ? `ANEXO INFORME DE EMERGENCIA — No. ${inf.numeroInforme || ""}`
        : `INFORME DE EMERGENCIA — No. ${inf.numeroInforme || ""}`;
      doc.text(titulo, pageW / 2, topY + 15.5, { align: "center" });

      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.5);
      doc.line(marginX, topY + 18.5, pageW - marginX, topY + 18.5);
      y = topY + 24;
    };

    const normalizarTextoPdf = (txt) =>
      String(txt ?? "-")
        .replace(/\r\n?/g, "\n")
        .replace(/SpO\s*[.,2₂]/gi, "SpO2")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim() || "-";

    const asegurarEspacio = (altoNecesario, esAnexo = false) => {
      if (y + altoNecesario > pageH - bottomReserve) {
        doc.addPage();
        dibujarEncabezadoPagina(esAnexo);
      }
    };

    const addWrapped = (label, texto, spaceAfter = 3.2, esAnexo = false, justificar = false) => {
      const etiqueta = `${String(label || "").trim()}:`;
      const contenido = normalizarTextoPdf(texto);
      const anchoUtil = maxW;
      const lineH = 4.6;
      doc.setFontSize(9.2);

      const dibujarParrafosJustificados = (txt) => {
        const bloques = String(txt)
          .split(/\n{2,}/)
          .map(b => b.replace(/\n+/g, " ").replace(/\s{2,}/g, " ").trim())
          .filter(Boolean);

        if (!bloques.length) {
          asegurarEspacio(lineH, esAnexo);
          doc.setFont("helvetica", "normal");
          doc.text("-", marginX, y);
          y += lineH;
          return;
        }

        bloques.forEach((bloque, bIdx) => {
          const lineas = doc.splitTextToSize(bloque, anchoUtil);
          lineas.forEach((ln, idx) => {
            asegurarEspacio(lineH, esAnexo);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(0, 0, 0);
            const esUltimaLinea = idx === lineas.length - 1;
            const anchoLinea = doc.getTextWidth(ln);

            if (justificar && !esUltimaLinea && anchoLinea >= anchoUtil * 0.72) {
              doc.text(ln, marginX, y, { align: "justify", maxWidth: anchoUtil });
            } else {
              doc.text(ln, marginX, y);
            }
            y += lineH;
          });
          if (bIdx < bloques.length - 1) y += 1.8;
        });
      };

      if (justificar) {
        asegurarEspacio(lineH * 2, esAnexo);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0, 0, 0);
        doc.text(etiqueta, marginX, y);
        y += lineH;
        dibujarParrafosJustificados(contenido);
        y += spaceAfter;
        return;
      }

     const etiquetaInline = `${etiqueta} `; doc.setFont("helvetica", "bold"); doc.setFontSize(9.2); const anchoEtiqueta = doc.getTextWidth(etiquetaInline) + 1.5; const partes = doc.splitTextToSize(contenido, Math.max(30, anchoUtil - anchoEtiqueta));  asegurarEspacio(lineH + 2, esAnexo); doc.setTextColor(0, 0, 0); doc.setFont("helvetica", "bold"); doc.text(etiquetaInline, marginX, y); doc.setFont("helvetica", "normal"); doc.text(partes[0] \vert{}\vert{} "-", marginX + anchoEtiqueta, y); y += lineH;  partes.slice(1).forEach((ln) => { asegurarEspacio(lineH + 1, esAnexo); doc.setFont("helvetica", "normal"); doc.text(ln, marginX, y); y += lineH; }); y += spaceAfter; ```  ### `js/app.js` completo con ese ajuste  ```javascript let informes = JSON.parse(localStorage.getItem(STORAGE_KEYS.INFORMES) \vert{}\vert{} "[]"); let entidad = { ...ENTIDAD_DEFAULT, ...JSON.parse(localStorage.getItem(STORAGE_KEYS.ENTIDAD) \vert{}\vert{} "{}") }; let editIndex = null; function guardarStorage() { localStorage.setItem(STORAGE_KEYS.INFORMES, JSON.stringify(informes)); localStorage.setItem(STORAGE_KEYS.ENTIDAD, JSON.stringify(entidad)); const elCount = document.getElementById("countHistorial"); if (elCount) elCount.textContent = informes.length; } async function sincronizarEmergenciaRemota(inf) { if (!window.CBV_DB?.guardarEmergencia) return { ok: false, motivo: "sin_db" }; try { await window.CBV_DB.guardarEmergencia(inf); return { ok: true }; } catch (err) { console.warn("[CBV_DB] No se pudo sincronizar:", err); return { ok: false, error: err }; } } function renderEncabezadoEntidad() { const elNombre = document.getElementById("entidadNombreHeader"); const elSub = document.getElementById("entidadSubHeader"); if (elNombre) elNombre.textContent = entidad.nombre; if (elSub) { elSub.textContent = `NIT: ${entidad.nit} • ${entidad.municipio}${entidad.sede ? " • " + entidad.sede : ""}`;
  }
  const logo1 = entidad.logoBomberosCustom
    ? `<img src="${entidad.logoBomberosCustom}" alt="Logo" />`
    : (typeof LOGOS_SVG !== "undefined" ? LOGOS_SVG.bomberos : "");
  const logo2 = entidad.logoTerritorioCustom
    ? `<img src="${entidad.logoTerritorioCustom}" alt="Logo" />`
    : (typeof LOGOS_SVG !== "undefined" ? LOGOS_SVG.territorio : "");
  const elLogos = document.getElementById("headerLogos");
  if (elLogos) elLogos.innerHTML = logo1 + logo2;
  const fav = document.getElementById("faviconApp");
  const logoTerritorial = entidad.logoTerritorioCustom || "img/logo_territorial.png?v=3";
  if (fav) fav.href = logoTerritorial;
}
function poblarSelects(filtro = "") {
  const selEvento = document.getElementById("claseEvento");
  if (selEvento && typeof CLASES_EVENTO !== "undefined") {
    const actual = selEvento.value;
    const filtrados = CLASES_EVENTO.filter(ev => ev.toLowerCase().includes(filtro.toLowerCase()));
    selEvento.innerHTML = filtrados.map(ev => `<option value="${ev}">${ev}</option>`).join("");
    if (actual && filtrados.includes(actual)) selEvento.value = actual;
  }
  const selDoc = document.getElementById("reportaTipoDoc");
  if (selDoc && !selDoc.options.length && typeof TIPOS_DOCUMENTO !== "undefined") {
    selDoc.innerHTML = TIPOS_DOCUMENTO.map(d =>
      `<option value="${d.codigo}">${d.codigo === d.nombre ? d.nombre : `${d.codigo} - ${d.nombre}`}</option>`
    ).join("");
  }
}
function opcionesTipoDocHtml(seleccionado = "Por establecer") {
  const lista = typeof TIPOS_DOCUMENTO !== "undefined" ? TIPOS_DOCUMENTO : [];
  if (!lista.length) {
    return `<option value="${seleccionado \vert{}\vert{} "Por establecer"}" selected>${seleccionado || "Por establecer"}</option>`;
  }
  return lista.map(d => {
    const texto = d.codigo === d.nombre ? d.nombre : `${d.codigo} -${d.nombre}`;
    const sel = d.codigo === seleccionado ? " selected" : "";
    return `<option value="${d.codigo}"${sel}>${texto}</option>`;
  }).join("");
}
function addFilaPersona(tbodyId, nombre = "", doc = "", tipoDoc = "Por establecer") {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="p-nom" value="${nombre}" /></td>
    <td><select class="p-tdoc">${opcionesTipoDocHtml(tipoDoc)}</select></td>
    <td><input type="text" class="p-id" value="${doc}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  document.getElementById(tbodyId)?.appendChild(tr);
}
function addFilaVehiculo(v = {}) {
  const clases = typeof CLASES_VEHICULO !== "undefined" ? CLASES_VEHICULO : [];
  const tipos = typeof TIPOS_VEHICULO !== "undefined" ? TIPOS_VEHICULO : [];
  const optsClase = clases.map(c => `<option value="${c}" ${v.clase === c ? "selected" : ""}>${c}</option>`).join("");
  const optsTipo = tipos.map(t => `<option value="${t}" ${v.tipo === t ? "selected" : ""}>${t}</option>`).join("");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="v-marca" value="${v.marca || ""}" /></td>
    <td><select class="v-clase">${optsClase}</select></td>
    <td><input type="text" class="v-color" value="${v.color || ""}" /></td>
    <td><select class="v-tipo">${optsTipo}</select></td>
    <td><input type="text" class="v-placa" value="${v.placa || ""}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  document.getElementById("tbVehiculos")?.appendChild(tr);
}
function addFilaMaquina(m = {}) {
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><input type="text" class="m-num" value="${m.num || ""}" /></td>
    <td><input type="text" class="m-tipo" value="${m.tipo || ""}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  document.getElementById("tbMaquinas")?.appendChild(tr);
}
const RANGOS_CBV = ["Capitán", "Teniente", "Subteniente", "Sargento", "Cabo", "Bombero"];
function addFilaPersonal(p = {}) {
  const listaPersonal = typeof PERSONAL_CBV !== "undefined" ? PERSONAL_CBV : [];
  const listaRangos = typeof RANGOS_CBV !== "undefined" ? RANGOS_CBV : [];
  const rangoActual = String(p.rango || "").trim();
  const nombreActual = String(p.nombre || "").trim();
  const contactoActual = String(p.contacto || "").trim();
  const opcionesRango = [...listaRangos];
  if (rangoActual && !opcionesRango.includes(rangoActual)) opcionesRango.unshift(rangoActual);
  const optsRangoHtml = '<option value="">Seleccione...</option>' +
    opcionesRango.map(r => `<option value="${r}" ${r === rangoActual ? "selected" : ""}>${r}</option>`).join("");
  const opciones = [...listaPersonal];
  if (nombreActual && !opciones.some(item => item.nombre === nombreActual)) {
    opciones.unshift({ nombre: nombreActual, telefono: contactoActual });
  }
  const optsHtml = '<option value="">Seleccione...</option>' +
    opciones.map(item => `<option value="${item.nombre}" data-tel="${item.telefono}" ${item.nombre === nombreActual ? "selected" : ""}>${item.nombre}</option>`).join("");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td><select class="u-rango">${optsRangoHtml}</select></td>
    <td><select class="u-nom">${optsHtml}</select></td>
    <td><input type="text" class="u-tel" value="${contactoActual}" /></td>
    <td><input type="text" class="u-firma" value="${p.firma || ""}" /></td>
    <td><button type="button" class="btn btn-danger" onclick="this.closest('tr').remove()">Quitar</button></td>
  `;
  const selNom = tr.querySelector(".u-nom");
  const inpTel = tr.querySelector(".u-tel");
  selNom?.addEventListener("change", () => {
    const optSeleccionada = selNom.options[selNom.selectedIndex];
    const tel = optSeleccionada?.getAttribute("data-tel") || "";
    if (inpTel) {
      inpTel.value = tel;
      inpTel.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  document.getElementById("tbPersonal")?.appendChild(tr);
}
function leerPersonas(tbodyId) {
  return [...document.querySelectorAll(`#${tbodyId} tr`)].map(tr => ({ nombre: tr.querySelector(".p-nom")?.value.trim() \vert{}\vert{} "", tipoDoc: tr.querySelector(".p-tdoc")?.value \vert{}\vert{} "Por establecer", identificacion: tr.querySelector(".p-id")?.value.trim() \vert{}\vert{} "" })).filter(x => x.nombre \vert{}\vert{} x.identificacion); } function recolectarFormulario() { const radioVal = name => document.querySelector(`input[name="${name}"]:checked`)?.value || "NO";
  return {
    id: editIndex !== null && informes[editIndex] ? informes[editIndex].id : Date.now(),
    numeroInforme: document.getElementById("numeroInforme")?.value.trim() || "",
    claseEvento: document.getElementById("claseEvento")?.value || "",
    zona: radioVal("zona"),
    fecha: document.getElementById("fecha")?.value || "",
    horaLlamada: document.getElementById("horaLlamada")?.value || "",
    horaSalida: document.getElementById("horaSalida")?.value || "",
    horaLlegada: document.getElementById("horaLlegada")?.value || "",
    barrioVereda: document.getElementById("barrioVereda")?.value.trim() || "",
    direccion: document.getElementById("direccion")?.value.trim() || "",
    reporta: {
      nombre: document.getElementById("reportaNombre")?.value.trim() || "",
      tipoDoc: document.getElementById("reportaTipoDoc")?.value || "",
      identificacion: document.getElementById("reportaId")?.value.trim() || "",
      telefono: document.getElementById("reportaTel")?.value.trim() || ""
    },
    alteracion: radioVal("alteracion"),
    motivoAlteracion: document.getElementById("motivoAlteracion")?.value.trim() || "",
    descripcion: document.getElementById("descripcion")?.value.trim() || "",
    huboHeridos: radioVal("huboHeridos"),
    cantHeridos: Number(document.getElementById("cantHeridos")?.value || 0),
    heridos: leerPersonas("tbHeridos"),
    huboMuertos: radioVal("huboMuertos"),
    cantMuertos: Number(document.getElementById("cantMuertos")?.value || 0),
    muertos: leerPersonas("tbMuertos"),
    huboDesaparecidos: radioVal("huboDesaparecidos"),
    cantDesaparecidos: Number(document.getElementById("cantDesaparecidos")?.value || 0),
    desaparecidos: leerPersonas("tbDesaparecidos"),
    huboVehiculos: radioVal("huboVehiculos"),
    cantVehiculos: Number(document.getElementById("cantVehiculos")?.value || 0),
    vehiculos: [...document.querySelectorAll("#tbVehiculos tr")].map(tr => ({
      marca: tr.querySelector(".v-marca")?.value.trim() || "",
      clase: tr.querySelector(".v-clase")?.value || "",
      color: tr.querySelector(".v-color")?.value.trim() || "",
      tipo: tr.querySelector(".v-tipo")?.value || "",
      placa: tr.querySelector(".v-placa")?.value.trim() || ""
    })),
    maquinas: [...document.querySelectorAll("#tbMaquinas tr")].map(tr => ({
      num: tr.querySelector(".m-num")?.value.trim() || "",
      tipo: tr.querySelector(".m-tipo")?.value.trim() || ""
    })),
    personal: [...document.querySelectorAll("#tbPersonal tr")].map(tr => ({
      rango: tr.querySelector(".u-rango")?.value.trim() || "",
      nombre: tr.querySelector(".u-nom")?.value.trim() || "",
      contacto: tr.querySelector(".u-tel")?.value.trim() || "",
      firma: tr.querySelector(".u-firma")?.value.trim() || ""
    })),
    comandante: document.getElementById("firmaComandante")?.value.trim() || "",
    jefeOperacion: document.getElementById("firmaJefeOp")?.value.trim() || ""
  };
}
function limpiarFormulario() {
  editIndex = null;
  const form = document.getElementById("formEmergencia");
  if (form) form.reset();
  const fechaEl = document.getElementById("fecha");
  if (fechaEl) fechaEl.value = new Date().toISOString().slice(0, 10);
  const cmdEl = document.getElementById("firmaComandante");
  const jefeEl = document.getElementById("firmaJefeOp");
  if (cmdEl) cmdEl.value = entidad.comandante || "";
  if (jefeEl) jefeEl.value = entidad.jefeOperacion || "";
  ["tbHeridos", "tbMuertos", "tbDesaparecidos", "tbVehiculos", "tbMaquinas", "tbPersonal"].forEach(id => {
    const tb = document.getElementById(id);
    if (tb) tb.innerHTML = "";
  });
  if (typeof window.refrescarConsecutivoCBV === "function") window.refrescarConsecutivoCBV(true);
}
function cargarEnFormulario(inf, idx) {
  editIndex = idx;
  document.getElementById("numeroInforme").value = inf.numeroInforme || "";
  document.getElementById("claseEvento").value = inf.claseEvento || (typeof CLASES_EVENTO !== "undefined" ? CLASES_EVENTO[0] : "");
  document.querySelectorAll(`input[name="zona"][value="${inf.zona \vert{}\vert{} "Urbana"}"]`).forEach(r => (r.checked = true)); document.getElementById("fecha").value = inf.fecha \vert{}\vert{} ""; document.getElementById("horaLlamada").value = inf.horaLlamada \vert{}\vert{} ""; document.getElementById("horaSalida").value = inf.horaSalida \vert{}\vert{} ""; document.getElementById("horaLlegada").value = inf.horaLlegada \vert{}\vert{} ""; document.getElementById("barrioVereda").value = inf.barrioVereda \vert{}\vert{} ""; document.getElementById("direccion").value = inf.direccion \vert{}\vert{} ""; document.getElementById("reportaNombre").value = inf.reporta?.nombre \vert{}\vert{} ""; document.getElementById("reportaTipoDoc").value = inf.reporta?.tipoDoc \vert{}\vert{} "Por establecer"; document.getElementById("reportaId").value = inf.reporta?.identificacion \vert{}\vert{} ""; document.getElementById("reportaTel").value = inf.reporta?.telefono \vert{}\vert{} ""; document.querySelectorAll(`input[name="alteracion"][value="${inf.alteracion || "NO"}"]`).forEach(r => (r.checked = true));
  document.getElementById("motivoAlteracion").value = inf.motivoAlteracion || "";
  document.getElementById("descripcion").value = inf.descripcion || "";
  document.getElementById("cantHeridos").value = inf.cantHeridos ?? 0;
  document.getElementById("cantMuertos").value = inf.cantMuertos ?? 0;
  document.getElementById("cantDesaparecidos").value = inf.cantDesaparecidos ?? 0;
  document.getElementById("cantVehiculos").value = inf.cantVehiculos ?? 0;
  ["tbHeridos", "tbMuertos", "tbDesaparecidos", "tbVehiculos", "tbMaquinas", "tbPersonal"].forEach(id => {
    const tb = document.getElementById(id);
    if (tb) tb.innerHTML = "";
  });
  (inf.heridos || []).forEach(p => addFilaPersona("tbHeridos", p.nombre, p.identificacion, p.tipoDoc));
  (inf.muertos || []).forEach(p => addFilaPersona("tbMuertos", p.nombre, p.identificacion, p.tipoDoc));
  (inf.desaparecidos || []).forEach(p => addFilaPersona("tbDesaparecidos", p.nombre, p.identificacion, p.tipoDoc));
  (inf.vehiculos || []).forEach(v => addFilaVehiculo(v));
  (inf.maquinas || []).forEach(m => addFilaMaquina(m));
  (inf.personal || []).forEach(u => addFilaPersonal(u));
  document.getElementById("firmaComandante").value = inf.comandante || "";
  document.getElementById("firmaJefeOp").value = inf.jefeOperacion || "";
  if (typeof window.refrescarConsecutivoCBV === "function") window.refrescarConsecutivoCBV(false);
  activarVista("view-form");
}
function renderHistorial() {
  const tb = document.getElementById("tbHistorial");
  if (!tb) return;
  const q = (document.getElementById("buscarHistorial")?.value || "").toLowerCase();
  const rows = informes
    .map((inf, idx) => ({ inf, idx }))
    .filter(({ inf }) => JSON.stringify(inf).toLowerCase().includes(q));
  tb.innerHTML = rows.map(({ inf, idx }) => `
    <tr>
      <td>${inf.numeroInforme || "-"}</td>
      <td>${inf.fecha || "-"}</td>
      <td>${inf.zona || "-"}</td>
      <td>${inf.claseEvento || "-"}</td>
      <td>${inf.barrioVereda || "-"}</td>
      <td>${inf.cantHeridos || 0}</td>
      <td>
        <button class="btn btn-outline" onclick="cargarEnFormulario(informes[${idx}],${idx})">Editar</button>
        <button class="btn btn-secondary" onclick="imprimirInforme(informes[${idx}])">Imprimir</button>
        <button class="btn btn-danger" onclick="eliminarInforme(${idx})">Borrar</button>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="7">No hay informes registrados.</td></tr>`;
}
function confirmarEliminacionCBV(idx) {
  return new Promise((resolve) => {
    const anterior = document.getElementById("cbvModalConfirmEliminar");
    if (anterior) anterior.remove();

    const inf = informes[idx];
    const detalleDoc = inf?.numeroInforme ? ` (N° ${inf.numeroInforme})` : "";

    const overlay = document.createElement("div");
    overlay.id = "cbvModalConfirmEliminar";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText = [
      "position:fixed",
      "inset:0",
      "background:rgba(15,23,42,0.55)",
      "display:flex",
      "align-items:center",
      "justify-content:center",
      "padding:16px",
      "z-index:99999"
    ].join(";");

    const caja = document.createElement("div");
    caja.style.cssText = [
      "background:#ffffff",
      "color:#0f172a",
      "width:100%",
      "max-width:420px",
      "border-radius:12px",
      "padding:22px 24px",
      "box-shadow:0 20px 45px rgba(0,0,0,0.28)",
      "border:1px solid #e2e8f0",
      "font-family:inherit"
    ].join(";");

    caja.innerHTML = `
      <div style="font-size:1.05rem;font-weight:700;margin-bottom:8px;color:#0f172a;">
        ¿Estas seguro de que deseas eliminar el documento?
      </div>
      <div style="font-size:0.9rem;color:#475569;margin-bottom:20px;">
        Esta acción eliminará el informe${detalleDoc} del historial.
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" id="cbvBtnConfirmNo" style="padding:8px 18px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#0f172a;font-weight:600;cursor:pointer;">
          No
        </button>
        <button type="button" id="cbvBtnConfirmSi" style="padding:8px 18px;border-radius:8px;border:none;background:#dc2626;color:#ffffff;font-weight:600;cursor:pointer;">
          Si
        </button>
      </div>
    `;

    const cerrar = (resultado) => {
      document.removeEventListener("keydown", onKeyDown);
      overlay.remove();
      resolve(resultado);
    };

    const onKeyDown = (e) => {
      if (e.key === "Escape") cerrar(false);
    };

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) cerrar(false);
    });
    document.addEventListener("keydown", onKeyDown);

    caja.querySelector("#cbvBtnConfirmNo")?.addEventListener("click", () => cerrar(false));
    caja.querySelector("#cbvBtnConfirmSi")?.addEventListener("click", () => cerrar(true));

    overlay.appendChild(caja);
    document.body.appendChild(overlay);
    caja.querySelector("#cbvBtnConfirmNo")?.focus();
  });
}
async function eliminarInforme(idx) {
  const confirmado = await confirmarEliminacionCBV(idx);
  if (!confirmado) return;
  const eliminado = informes[idx];
  informes.splice(idx, 1);
  guardarStorage();
  renderHistorial();
  if (eliminado?.numeroInforme && window.CBV_DB?.eliminarEmergencia) {
    try {
      await window.CBV_DB.eliminarEmergencia(eliminado.numeroInforme);
    } catch (err) {
      console.warn("[CBV_DB] Error al borrar en Supabase:", err);
    }
  }
  if (typeof window.refrescarConsecutivoCBV === "function") window.refrescarConsecutivoCBV(false);
}
function imprimirInforme(inf) {
  const heridos = inf.heridos || [];
  const muertos = inf.muertos || [];
  const desaparecidos = inf.desaparecidos || [];
  const vehiculos = inf.vehiculos || [];
  const maquinas = inf.maquinas || [];
  const personal = inf.personal || [];
  const requiereAnexo =
    heridos.length > 1 || muertos.length > 1 || desaparecidos.length > 1 ||
    vehiculos.length > 1 || maquinas.length > 1 || personal.length > 4;

  const numLimpio = String(inf.numeroInforme || "SIN_NUMERO").replace(/[^\w-]/g, "_");
  const fechaLimpia = String(inf.fecha || "").replace(/[^\w-]/g, "_");
  const nombreSugerido = `Informe
      y += spaceAfter;
    };

    dibujarEncabezadoPagina(false);

    addWrapped("CLASE DE EVENTO", inf.claseEvento);
    addWrapped(
      "1. LUGAR, FECHA Y HORA DE LA EMERGENCIA",
      `Zona ${inf.zona || "-"} | Fecha: ${inf.fecha || "-"} | Llamada: ${inf.horaLlamada || "-"} | Salida: ${inf.horaSalida || "-"} | Llegada: ${inf.horaLlegada || "-"} | Barrio/Vereda: ${inf.barrioVereda || "-"} | Dirección: ${inf.direccion || "-"}`
    );
    addWrapped(
      "2. PERSONA QUE REPORTA",
      `${inf.reporta?.nombre || "-"} | Tipo Doc: ${inf.reporta?.tipoDoc || ""} | Identificación: ${inf.reporta?.identificacion || "-"} | Teléfono: ${inf.reporta?.telefono || "-"}`
    );
    addWrapped(
      "3. OBSERVACIONES DEL LUGAR",
      `Alteración: ${inf.alteracion || "NO"} | Motivo: ${inf.motivoAlteracion || "-"}`
    );
    addWrapped("4. DESCRIPCION SOBRE LA EMERGENCIA", inf.descripcion, 4, false, true);
    addWrapped(
      "5. HERIDOS",
      `${inf.huboHeridos || "NO"} (${inf.cantHeridos || 0}) — ${heridos.map(h => `${h.nombre} [${h.tipoDoc || "Por establecer"}: ${h.identificacion}]`).join(", ") || "-"}`
    );
    addWrapped(
      "6. MUERTOS",
      `${inf.huboMuertos || "NO"} (${inf.cantMuertos || 0}) — ${muertos.map(m => `${m.nombre} [${m.tipoDoc || "Por establecer"}: ${m.identificacion}]`).join(", ") || "-"}`
    );
    addWrapped(
      "7. DESAPARECIDOS",
      `${inf.huboDesaparecidos || "NO"} (${inf.cantDesaparecidos || 0}) — ${desaparecidos.map(d => `${d.nombre} [${d.tipoDoc || "Por establecer"}: ${d.identificacion}]`).join(", ") || "-"}`
    );
    addWrapped(
      "8. VEHICULOS IMPLICADOS",
      `${inf.huboVehiculos || "NO"} (${inf.cantVehiculos || 0}) — ${vehiculos.map(v => `${v.marca} / ${v.clase} / ${v.color} / ${v.tipo} / ${v.placa}`).join("; ") || "-"}`
    );
    addWrapped("9. MAQUINA QUE INTERVINO", maquinas.map(m => `${m.num} - ${m.tipo}`).join("; ") || "-");
    addWrapped("10. PERSONAL QUE INTERVINO", personal.map(p => `${p.rango} - ${p.nombre} (${p.contacto})`).join("; ") || "-");

    if (requiereAnexo) {
      const filasAnexo = [];
      if (heridos.length > 1) {
        filasAnexo.push(["Heridos", heridos.map(h => `${h.nombre} (${h.tipoDoc || "Por establecer"}: ${h.identificacion})`).join("; ")]);
      }
      if (muertos.length > 1) {
        filasAnexo.push(["Muertos", muertos.map(m => `${m.nombre} (${m.tipoDoc || "Por establecer"}: ${m.identificacion})`).join("; ")]);
      }
      if (desaparecidos.length > 1) {
        filasAnexo.push(["Desaparecidos", desaparecidos.map(d => `${d.nombre} (${d?.tipoDoc || "Por establecer"}: ${d.identificacion || ""})`).join("; ")]);
      }
      if (vehiculos.length > 1) {
        filasAnexo.push(["Vehículos", vehiculos.map(v => `${v.marca} / ${v.clase} / ${v.color} / ${v.tipo} / ${v.placa}`).join("; ")]);
      }
      if (maquinas.length > 1) {
        filasAnexo.push(["Máquinas", maquinas.map(m => `${m.num}: ${m.tipo}`).join("; ")]);
      }
      if (personal.length > 4) {
        filasAnexo.push(["Personal", personal.map(u => `${u.rango} - ${u.nombre} (${u.contacto})`).join("; ")]);
      }

      if (filasAnexo.length > 0) {
        asegurarEspacio(16, true);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text(`ANEXO INFORME DE EMERGENCIA — No. ${inf.numeroInforme || ""}`, marginX, y);
        y += 5.5;
        filasAnexo.forEach(([etiqueta, detalle]) => {
          addWrapped(etiqueta, detalle, 2.8, true);
        });
      }
    }

    const totalPages = doc.getNumberOfPages();
    doc.setPage(totalPages);

    const footerBlockHeight = 22;
    if (y + footerBlockHeight > pageH - 10) {
      doc.addPage();
      dibujarEncabezadoPagina(requiereAnexo);
      doc.setPage(doc.getNumberOfPages());
    }

    const footerY = pageH - 17;
    const midX = pageW / 2;
    const leftCenter = (marginX + (midX - 8)) / 2;
    const rightCenter = ((midX + 8) + (pageW - marginX)) / 2;

    doc.setDrawColor(0, 0, 0);
    doc.setTextColor(0, 0, 0);
    doc.setLineWidth(0.35);
    doc.line(marginX, footerY - 9, midX - 8, footerY - 9);
    doc.line(midX + 8, footerY - 9, pageW - marginX, footerY - 9);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    doc.text("COMANDANTE", leftCenter, footerY - 4.5, { align: "center" });
    doc.text("JEFE DE OPERACIÓN", rightCenter, footerY - 4.5, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.2);
    if (inf.comandante) doc.text(String(inf.comandante), leftCenter, footerY - 0.5, { align: "center" });
    if (inf.jefeOperacion) doc.text(String(inf.jefeOperacion), rightCenter, footerY - 0.5, { align: "center" });

    doc.setLineWidth(0.6);
    doc.line(marginX, footerY + 3.5, pageW - marginX, footerY + 3.5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("VALOR, ABNEGACIÓN Y DISCIPLINA", pageW / 2, footerY + 8.8, { align: "center" });

    const blobUrl = doc.output("bloburl");
    const ventana = window.open(blobUrl, "_blank");
    if (!ventana) {
      doc.save(`${nombreSugerido}.pdf`);
    }
    return;
  }

  const logos = typeof LOGOS_SVG !== "undefined" ? LOGOS_SVG : {};
  const logo1 = entidad.logoBomberosCustom ? `<img src="${entidad.logoBomberosCustom}" width="55" />` : (logos.bomberos || "");
  const logo2 = entidad.logoTerritorioCustom ? `<img src="${entidad.logoTerritorioCustom}" width="55" />` : (logos.territorio || "");
  const printSheet = document.getElementById("printSheet");
  if (!printSheet) return;
  const tituloOriginal = document.title;
  const pieFirmasYLema = `
    <div class="cbv-print-pie-lema" style="margin-top:28px; width:100%;">
      <div class="cbv-print-firmas">
        <div><strong>COMANDANTE</strong><br/>${inf.comandante || ""}</div>
        <div><strong>JEFE DE OPERACIÓN</strong><br/>${inf.jefeOperacion || ""}</div>
      </div>
      <div class="cbv-linea-larga"></div>
      <div class="cbv-lema-texto">VALOR, ABNEGACIÓN Y DISCIPLINA</div>
    </div>
  `;
  printSheet.innerHTML = `
    <div class="cbv-print-hoja">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:10px;">
        <div>${logo1}</div>
        <div style="text-align:center;">
          <strong>${entidad.nombre}</strong><br/>
          <span>NIT: ${entidad.nit} • ${entidad.municipio}</span>
          <h2 style="margin:4px 0 0;font-size:14px;">INFORME DE EMERGENCIA — No. ${inf.numeroInforme || ""}</h2>
        </div>
        <div>${logo2}</div>
      </div>
      <p><strong>CLASE DE EVENTO:</strong> ${inf.claseEvento || "-"}</p>
      <p class="cbv-justificado"><strong>4. DESCRIPCION SOBRE LA EMERGENCIA:</strong><br/>${inf.descripcion || "-"}</p>
      ${requiereAnexo ? `<h3 style="margin-top:12px;">ANEXO INFORME DE EMERGENCIA No. ${inf.numeroInforme || ""}</h3>` : ""}
      ${pieFirmasYLema}
    </div>
  `;
  const restaurarTitulo = () => {
    document.title = tituloOriginal;
    window.removeEventListener("afterprint", restaurarTitulo);
  };
  window.addEventListener("afterprint", restaurarTitulo);
  document.title = nombreSugerido;
  window.print();
  setTimeout(restaurarTitulo, 1500);
}
function activarVista(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(viewId)?.classList.add("active");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === viewId));
  if (viewId === "view-historial") renderHistorial();
}
function cargarConfigEnForm() {
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
  };
  setVal("cfgNombre", entidad.nombre);
  setVal("cfgMunicipio", entidad.municipio);
  setVal("cfgNit", entidad.nit);
  setVal("cfgSede", entidad.sede);
  setVal("cfgTelefono", entidad.telefono);
  setVal("cfgCorreo", entidad.correo);
  setVal("cfgComandante", entidad.comandante);
  setVal("cfgJefeOp", entidad.jefeOperacion);
}
document.addEventListener("DOMContentLoaded", () => {
  poblarSelects();
  renderEncabezadoEntidad();
  cargarConfigEnForm();
  limpiarFormulario();
  guardarStorage();
  renderHistorial();
  if (window.CBV_DB?.listarEmergencias) {
    window.CBV_DB.listarEmergencias()
      .then(remotos => {
        if (!Array.isArray(remotos) || !remotos.length) return;
        const mapa = new Map();
        informes.forEach(i => mapa.set(String(i.numeroInforme || i.id), i));
        remotos.forEach(r => mapa.set(String(r.numeroInforme || r.id), r));
        informes = [...mapa.values()];
        guardarStorage();
        renderHistorial();
        if (typeof window.refrescarConsecutivoCBV === "function") {
          window.refrescarConsecutivoCBV(editIndex === null);
        }
      })
      .catch(err => console.warn("[CBV_DB] Carga inicial remota omitida:", err));
  }
  const hoy = new Date();
  const mesRep = document.getElementById("mesReporte");
  const anioRep = document.getElementById("anioReporte");
  if (mesRep) mesRep.value = String(hoy.getMonth() + 1).padStart(2, "0");
  if (anioRep) anioRep.value = hoy.getFullYear();
  document.querySelectorAll(".nav-btn").forEach(btn =>
    btn.addEventListener("click", () => activarVista(btn.dataset.view))
  );
  document.getElementById("filtroEvento")?.addEventListener("input", e => poblarSelects(e.target.value));
  document.getElementById("btnAddHerido")?.addEventListener("click", () => addFilaPersona("tbHeridos"));
  document.getElementById("btnAddMuerto")?.addEventListener("click", () => addFilaPersona("tbMuertos"));
  document.getElementById("btnAddDesaparecido")?.addEventListener("click", () => addFilaPersona("tbDesaparecidos"));
  document.getElementById("btnAddVehiculo")?.addEventListener("click", () => addFilaVehiculo());
  document.getElementById("btnAddMaquina")?.addEventListener("click", () => addFilaMaquina());
  document.getElementById("btnAddPersonal")?.addEventListener("click", () => addFilaPersonal());
  document.getElementById("btnLimpiarForm")?.addEventListener("click", limpiarFormulario);
  document.getElementById("formEmergencia")?.addEventListener("submit", async e => {
    e.preventDefault();
    const datos = recolectarFormulario();
    if (editIndex !== null) informes[editIndex] = datos;
    else informes.push(datos);
    guardarStorage();
    renderHistorial();
    const sync = await sincronizarEmergenciaRemota(datos);
    alert(sync.ok
      ? "Informe guardado y sincronizado en Supabase."
      : "Informe guardado localmente (sin conexión o permiso pendiente en Supabase).");
    limpiarFormulario();
  });
  document.getElementById("btnImprimirActual")?.addEventListener("click", () => imprimirInforme(recolectarFormulario()));
  document.getElementById("buscarHistorial")?.addEventListener("input", renderHistorial);
  document.getElementById("btnExportJSON")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify({ entidad, informes }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "respaldo_emergencias_puerto_rico_caqueta.json";
    a.click();
  });
  document.getElementById("inputImportJSON")?.addEventListener("change", async e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (Array.isArray(data.informes)) {
          informes = data.informes;
          if (data.entidad) entidad = { ...entidad, ...data.entidad };
          guardarStorage();
          renderEncabezadoEntidad();
          renderHistorial();
          for (const inf of informes) {
            await sincronizarEmergenciaRemota(inf);
          }
          alert("Respaldo importado.");
        }
      } catch {
        alert("JSON no válido.");
      }
    };
    reader.readAsText(file);
  });
  document.getElementById("btnExportCSV")?.addEventListener("click", () => {
    const cols = ["numeroInforme", "fecha", "zona", "claseEvento", "barrioVereda", "direccion", "cantHeridos", "cantMuertos", "cantDesaparecidos", "cantVehiculos"];
    const lineas = [cols.join(",")];
    informes.forEach(i => lineas.push(cols.map(c => `"${String(i[c] ?? "").replace(/"/g, '""')}"`).join(",")));
    const blob = new Blob(["\uFEFF" + lineas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `reporte_emergencias_puerto_rico_caqueta_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  });
  const leerImagen = (inputId, campo) => {
    document.getElementById(inputId)?.addEventListener("change", e => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = ev => { entidad[campo] = ev.target.result; };
      r.readAsDataURL(f);
    });
  };
  leerImagen("cfgLogoBomberos", "logoBomberosCustom");
  leerImagen("cfgLogoTerritorio", "logoTerritorioCustom");
  document.getElementById("formEntidad")?.addEventListener("submit", e => {
    e.preventDefault();
    entidad.nombre = document.getElementById("cfgNombre").value.trim();
    entidad.municipio = document.getElementById("cfgMunicipio").value.trim();
    entidad.nit = document.getElementById("cfgNit").value.trim();
    entidad.sede = document.getElementById("cfgSede").value.trim();
    entidad.telefono = document.getElementById("cfgTelefono").value.trim();
    entidad.correo = document.getElementById("cfgCorreo").value.trim();
    entidad.comandante = document.getElementById("cfgComandante").value.trim();
    entidad.jefeOperacion = document.getElementById("cfgJefeOp").value.trim();
    guardarStorage();
    renderEncabezadoEntidad();
    alert("Configuración guardada.");
  });
  document.getElementById("btnRestaurarEntidad")?.addEventListener("click", () => {
    if (!confirm("¿Restaurar datos institucionales por defecto?")) return;
    entidad = { ...ENTIDAD_DEFAULT };
    guardarStorage();
    cargarConfigEnForm();
    renderEncabezadoEntidad();
    alert("Configuración restaurada.");
  });
});
(function blindarConsecutivoDinamicoCBV() {
  const PREFIJO_ENTIDAD = "18592";
  const MSG_CORRECTO = "EL NUMERO DE INFORME ES CORRECTO";
  const MSG_INCORRECTO = "EL NUMERO ES INCORRECTO";
  const MSG_DUPLICADO = "EL NUMERO DIGITADO YA EXISTE";
  function soloDigitos(val) {
    return String(val || "").replace(/\D/g, "").slice(0, 12);
  }
  function obtenerAnioReferencia() {
    const fechaVal = String(document.getElementById("fecha")?.value || "").trim();
    const match = fechaVal.match(/^(\d{4})-/);
    if (match) return match[1];
    return String(new Date().getFullYear());
  }
  function obtenerLimitesPorAnio(anioStr) {
    const anio = /^\d{4}$/.test(anioStr) ? anioStr : String(new Date().getFullYear());
    const minNum = Number(`${PREFIJO_ENTIDAD}${anio}001`);
    const maxNum = Number(`${PREFIJO_ENTIDAD}${anio}999`);
    return { anio, minNum, maxNum, minStr: String(minNum), maxStr: String(maxNum) };
  }
  function esNumeroValido(numStr, anioReferencia) {
    if (!/^\d{12}$/.test(numStr)) return false;
    const n = Number(numStr);
    if (!Number.isSafeInteger(n)) return false;
    const { minNum, maxNum } = obtenerLimitesPorAnio(anioReferencia);
    if (n >= minNum && n <= maxNum) return true;
    const matchHist = numStr.match(/^18592(\d{4})(\d{3})$/);
    if (!matchHist) return false;
    const seq = Number(matchHist[2]);
    return seq >= 1 && seq <= 999;
  }
  function obtenerUsados(excluirIdx) {
    const usados = new Set();
    if (Array.isArray(informes)) {
      informes.forEach((inf, idx) => {
        if (typeof excluirIdx === "number" && excluirIdx >= 0 && idx === excluirIdx) return;
        const limpia = soloDigitos(inf && inf.numeroInforme);
        if (limpia) usados.add(limpia);
      });
    }
    return usados;
  }
  function buscarSiguienteLibre(anioReferencia) {
    const usados = obtenerUsados(editIndex);
    const { minNum, maxNum, maxStr } = obtenerLimitesPorAnio(anioReferencia);
    for (let n = minNum; n <= maxNum; n++) {
      const s = String(n);
      if (!usados.has(s)) return s;
    }
    return maxStr;
  }
  function verificarCampo(alerta) {
    const input = document.getElementById("numeroInforme");
    const aviso = document.getElementById("avisoNumeroInforme");
    if (!input) return true;
    const limpia = soloDigitos(input.value);
    if (input.value !== limpia) input.value = limpia;
    const anioRef = obtenerAnioReferencia();
    const usados = obtenerUsados(editIndex);
    let ok = true;
    let msg = MSG_CORRECTO;
    if (!esNumeroValido(limpia, anioRef)) {
      ok = false;
      msg = MSG_INCORRECTO;
    } else if (usados.has(limpia)) {
      ok = false;
      msg = MSG_DUPLICADO;
    }
    if (aviso) {
      aviso.textContent = msg;
      aviso.style.color = ok ? "#15803d" : "#b91c1c";
      aviso.style.fontWeight = "700";
    }
    input.style.borderColor = ok ? "" : "#b91c1c";
    input.setCustomValidity(ok ? "" : msg);
    if (!ok && alerta) alert(msg);
    return ok;
  }
  function ponerSiguienteSiNuevo() {
    const input = document.getElementById("numeroInforme");
    if (input && (editIndex === null || editIndex === undefined)) {
      input.value = buscarSiguienteLibre(obtenerAnioReferencia());
      verificarCampo(false);
    }
  }
  window.refrescarConsecutivoCBV = function (asignarSiNuevo = false) {
    if (asignarSiNuevo) ponerSiguienteSiNuevo();
    else verificarCampo(false);
  };
  function iniciar() {
    const input = document.getElementById("numeroInforme");
    const fecha = document.getElementById("fecha");
    const form = document.getElementById("formEmergencia");
    const btnLimpiar = document.getElementById("btnLimpiarForm");
    ponerSiguienteSiNuevo();
    if (input) {
      input.setAttribute("maxlength", "12");
      input.addEventListener("input", () => verificarCampo(false));
      input.addEventListener("blur", () => verificarCampo(false));
    }
    if (fecha) {
      fecha.addEventListener("change", () => {
        if (editIndex === null || editIndex === undefined) ponerSiguienteSiNuevo();
        else verificarCampo(false);
      });
    }
    if (btnLimpiar) {
      btnLimpiar.addEventListener("click", () => {
        editIndex = null;
        setTimeout(ponerSiguienteSiNuevo, 80);
      });
    }
    if (form) {
      form.addEventListener("submit", function (e) {
        if (!verificarCampo(true)) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
          if (input) input.focus();
          return false;
        }
        setTimeout(ponerSiguienteSiNuevo, 150);
      }, true);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
(function restringirSoloNumerosReporte() {
  const MSG_SOLO_NUMEROS = "ERROR, SOLO SE PERMITEN NUMEROS";
  function normalizarTexto(txt) {
    return String(txt || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }
  function obtenerEtiquetaDeCampo(el) {
    if (!el) return "";
    if (el.id) {
      const lbl = document.querySelector(`label[for="${el.id}"]`);
      if (lbl && lbl.textContent) return lbl.textContent;
    }
    const cont = el.closest("div, td, .form-group, .campo, .col, .fila, tr");
    if (cont) {
      const lbl = cont.querySelector("label");
      if (lbl && lbl.textContent) return lbl.textContent;
      const celda = el.closest("td, [data-col], div");
      if (celda && celda.parentElement) {
        const hijos = Array.from(celda.parentElement.children);
        const indice = hijos.indexOf(celda);
        const tabla = celda.closest("table");
        if (tabla && indice >= 0) {
          const th = tabla.querySelectorAll("thead th, tr:first-child th, tr:first-child td")[indice];
          if (th && th.textContent) return th.textContent;
        }
      }
    }
    return "";
  }
  function localizarCamposObjetivo() {
    const encontrados = new Set();
    const candidatos = Array.from(
      document.querySelectorAll('input[type="text"], input[type="tel"], input[type="number"], input:not([type])')
    );
    candidatos.forEach((el) => {
      if (el.id === "numeroInforme" || el.id === "direccion") return;
      const clave = normalizarTexto(`${el.id || ""} ${el.name || ""} ${el.placeholder || ""} ${obtenerEtiquetaDeCampo(el)}`);
      if (clave.includes("direccion") || clave.includes("cuantos")) return;
      const esIdentificacion = clave.includes("identificacion") || clave.includes("documento") || clave.includes("cedula") || /\bcc\b/.test(clave);
      const esTelefono = clave.includes("telefono") || clave.includes("celular") || /\btel\b/.test(clave) || clave.includes("contacto");
      if (esIdentificacion || esTelefono) encontrados.add(el);
    });
    return Array.from(encontrados);
  }
  function asegurarAviso(input) {
    if (!input.dataset.avisoId) input.dataset.avisoId = "avisoSoloNum_" + Math.random().toString(36).slice(2, 8);
    let div = document.getElementById(input.dataset.avisoId);
    if (!div) {
      div = document.createElement("div");
      div.id = input.dataset.avisoId;
      div.style.marginTop = "4px";
      div.style.fontSize = "0.78rem";
      div.style.fontWeight = "700";
      div.style.color = "#b91c1c";
      div.style.display = "none";
      input.insertAdjacentElement("afterend", div);
    }
    return div;
  }
  function limpiarYValidar(input, mostrarSiVacio = false) {
    const aviso = asegurarAviso(input);
    const original = String(input.value || "");
    const limpio = original.replace(/\D/g, "");
    const tuvoInvalido = original !== limpio;
    if (tuvoInvalido) input.value = limpio;
    if (tuvoInvalido) {
      aviso.textContent = MSG_SOLO_NUMEROS;
      aviso.style.display = "block";
      input.style.borderColor = "#b91c1c";
      input.setCustomValidity(MSG_SOLO_NUMEROS);
      clearTimeout(input._avisoSoloNumTimer);
      input._avisoSoloNumTimer = setTimeout(() => {
        aviso.style.display = "none";
        input.style.borderColor = "";
        input.setCustomValidity("");
      }, 2200);
    } else if (!mostrarSiVacio) {
      aviso.style.display = "none";
      input.style.borderColor = "";
      input.setCustomValidity("");
    }
  }
  function enlazarCampo(input) {
    if (input.dataset.soloNumBound === "1") return;
    input.dataset.soloNumBound = "1";
    input.setAttribute("inputmode", "numeric");
    input.addEventListener("input", () => limpiarYValidar(input, false));
    input.addEventListener("blur", () => limpiarYValidar(input, false));
  }
  function escanear() { localizarCamposObjetivo().forEach(enlazarCampo); }
  function iniciar() {
    escanear();
    const obs = new MutationObserver(() => escanear());
    obs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
(function restaurarReportesOficialesCBV() {
  const MESES = {
    "01": "ENERO", "02": "FEBRERO", "03": "MARZO", "04": "ABRIL",
    "05": "MAYO", "06": "JUNIO", "07": "JULIO", "08": "AGOSTO",
    "09": "SEPTIEMBRE", "10": "OCTUBRE", "11": "NOVIEMBRE", "12": "DICIEMBRE"
  };
  const PALETA_EXCEL = {
    bannerBg: "#0F172A", bannerFg: "#FFFFFF", seccionBg: "#E2E8F0", seccionFg: "#0F172A",
    headerBg: "#F8FAFC", headerFg: "#0F172A", zebraBg: "#F8FAFC", totalBg: "#F1F5F9",
    totalFg: "#0F172A", borde: "#CBD5E1"
  };
  function limpiarReporteEnPantalla() {
    const cont = document.getElementById("resultadoReporte");
    const panel = document.getElementById("panelOpcionesExportar");
    const sheet = document.getElementById("printSheet");
    if (cont) cont.innerHTML = "";
    if (panel) panel.style.display = "none";
    if (sheet) sheet.innerHTML = "";
  }
  function sincronizarCamposReporte() {
    const tipo = document.getElementById("tipoReporteSelect")?.value || "";
    const campoMes = document.getElementById("campoMesReporte");
    const campoAnio = document.getElementById("campoAnioReporte");
    if (campoMes) campoMes.style.display = (!tipo || tipo === "anual_clase_evento") ? "none" : "";
    if (campoAnio) campoAnio.style.display = tipo ? "" : "none";
  }
  function alCambiarTipoReporte() { limpiarReporteEnPantalla(); sincronizarCamposReporte(); }
  function filtrarInformes(tipo, mes, anio) {
    const base = Array.isArray(informes) ? informes : [];
    return base.filter((inf) => {
      const fecha = String(inf?.fecha || "");
      if (!fecha) return false;
      const [y, m] = fecha.split("-");
      if (tipo === "anual_clase_evento") return !anio || y === anio;
      return (!anio || y === anio) && (!mes || m === mes);
    });
  }
  function agruparEventos(filas) {
    const mapa = new Map();
    filas.forEach((inf) => {
      const tipo = String(inf?.claseEvento || "SIN ESPECIFICAR").trim() || "SIN ESPECIFICAR";
      if (!mapa.has(tipo)) {
        mapa.set(tipo, { tipo, cantidad: 0, victimas: 0, fallecidos: 0, desaparecidos: 0, vehiculos: 0 });
      }
      const acc = mapa.get(tipo);
      acc.cantidad += 1;
      acc.victimas += Number(inf?.cantHeridos || 0);
      acc.fallecidos += Number(inf?.cantMuertos || 0);
      acc.desaparecidos += Number(inf?.cantDesaparecidos || 0);
      acc.vehiculos += Number(inf?.cantVehiculos || 0);
    });
    return [...mapa.values()].sort((a, b) => a.tipo.localeCompare(b.tipo, "es"));
  }
  function construirNombreArchivo(tipo, mes, anio) {
    const nomMes = MESES[mes] || mes || "MES";
    if (tipo === "consolidado") return "CONSOLIDADO DE EVENTOS";
    if (tipo === "anual_clase_evento") return "REPORTE ANUAL DE EVENTOS";
    return `REPORTE DE ACTIVIDADES, EMERGENCIAS Y DETALLE CRONOLÓGICO (${nomMes} ${anio || ""}`.trim() + ")";
  }
  function generarReporteOficialCBV() {
    const tipo = document.getElementById("tipoReporteSelect")?.value || "";
    const cont = document.getElementById("resultadoReporte");
    const panel = document.getElementById("panelOpcionesExportar");
    if (!cont) return;
    if (!tipo) { alert("Selecciona una opción de reporte."); return; }
    const mes = document.getElementById("mesReporte")?.value || "12";
    const anio = String(document.getElementById("anioReporte")?.value || new Date().getFullYear()).trim();
    const etiquetaMesAnio = `${MESES[mes] || mes} ${anio}`;
    const filas = filtrarInformes(tipo, mes, anio);
    const grupos = agruparEventos(filas);
    const totCant = grupos.reduce((s, g) => s + g.cantidad, 0);
    const totVict = grupos.reduce((s, g) => s + g.victimas, 0);
    const totFall = grupos.reduce((s, g) => s + g.fallecidos, 0);
    const totDesap = grupos.reduce((s, g) => s + g.desaparecidos, 0);
    const totVeh = grupos.reduce((s, g) => s + g.vehiculos, 0);
    const cabeceraEntidad = `<div class="cbv-reporte-banner">${entidad?.nombre || "CUERPO DE BOMBEROS VOLUNTARIOS PUERTO RICO CAQUETÁ"} — NIT: ${entidad?.nit || "828.000.001-1"} (${entidad?.municipio || "Puerto Rico, Caquetá Colombia"})</div>`;
    let html = "";
    if (tipo === "consolidado") {
      const body = grupos.map((g) => `<tr><td class="cbv-evento">${g.tipo}</td><td class="cbv-num">${g.cantidad}</td><td class="cbv-num">${g.victimas}</td><td class="cbv-num">${g.fallecidos}</td><td class="cbv-num">${g.desaparecidos}</td><td class="cbv-num">${g.vehiculos}</td></tr>`).join("") || `<tr><td colspan="6">No hay registros para el período seleccionado.</td></tr>`;
      html = `<div class="cbv-reporte-wrapper">${cabeceraEntidad}<div class="cbv-reporte-banner">CONSOLIDADO DE EVENTOS — ${etiquetaMesAnio}</div><div class="cbv-tabla-scroll"><table class="cbv-tabla-oficial" data-sheet-name="CONSOLIDADO DE EVENTOS"><thead><tr><th>TIPO DE EVENTO</th><th>${etiquetaMesAnio}</th><th>VÍCTIMAS</th><th>FALLECIDOS</th><th>DESAPARECIDOS</th><th>VEHÍCULOS</th></tr></thead><tbody>${body}</tbody><tfoot><tr class="cbv-fila-total"><td>TOTAL CONSOLIDADO</td><td class="cbv-num">${totCant}</td><td class="cbv-num">${totVict}</td><td class="cbv-num">${totFall}</td><td class="cbv-num">${totDesap}</td><td class="cbv-num">${totVeh}</td></tr></tfoot></table></div></div>`;
    } else if (tipo === "anual_clase_evento") {
      const body = grupos.map((g) => `<tr><td class="cbv-evento">${g.tipo}</td><td class="cbv-num">${g.cantidad}</td><td class="cbv-num">${g.victimas}</td><td class="cbv-num">${g.fallecidos}</td><td class="cbv-num">${g.desaparecidos}</td></tr>`).join("") || `<tr><td colspan="5">No hay registros para el año seleccionado.</td></tr>`;
      html = `<div class="cbv-reporte-wrapper">${cabeceraEntidad}<div class="cbv-reporte-banner">REPORTE ANUAL DE EVENTOS — AÑO ${anio}</div><div class="cbv-tabla-scroll"><table class="cbv-tabla-oficial" data-sheet-name="REPORTE ANUAL DE EVENTOS"><thead><tr><th>TIPO DE EVENTO</th><th>AÑO ${anio}</th><th>VÍCTIMAS</th><th>FALLECIDOS</th><th>DESAPARECIDOS</th></tr></thead><tbody>${body}</tbody><tfoot><tr class="cbv-fila-total"><td>TOTAL</td><td class="cbv-num">${totCant}</td><td class="cbv-num">${totVict}</td><td class="cbv-num">${totFall}</td><td class="cbv-num">${totDesap}</td></tr></tfoot></table></div></div>`;
    } else {
      const resumenBody = grupos.map((g) => `<tr><td class="cbv-evento">${g.tipo}</td><td class="cbv-num">${g.cantidad}</td><td class="cbv-num">${g.victimas}</td><td class="cbv-num">${g.fallecidos}</td><td class="cbv-num">${g.desaparecidos}</td><td class="cbv-num">${g.vehiculos}</td></tr>`).join("") || `<tr><td colspan="6">No hay registros para el período seleccionado.</td></tr>`;
      const detalleBody = filas.map((inf) => `<tr><td>${inf.fecha || "-"}</td><td class="cbv-num">${inf.horaLlamada || "-"}</td><td class="cbv-num">${inf.numeroInforme || "-"}</td><td class="cbv-evento">${inf.claseEvento || "-"}</td><td>${inf.zona || "-"}</td><td>${inf.barrioVereda || "-"}</td><td>${inf.direccion || "-"}</td><td class="cbv-num">${Number(inf.cantHeridos || 0)}</td><td class="cbv-num">${Number(inf.cantMuertos || 0)}</td><td class="cbv-num">${Number(inf.cantDesaparecidos || 0)}</td><td class="cbv-num">${Number(inf.cantVehiculos || 0)}</td></tr>`).join("") || `<tr><td colspan="11">No hay registros para el período seleccionado.</td></tr>`;
      const detVict = filas.reduce((s, i) => s + Number(i.cantHeridos || 0), 0);
      const detFall = filas.reduce((s, i) => s + Number(i.cantMuertos || 0), 0);
      const detDesap = filas.reduce((s, i) => s + Number(i.cantDesaparecidos || 0), 0);
      const detVeh = filas.reduce((s, i) => s + Number(i.cantVehiculos || 0), 0);
      html = `<div class="cbv-reporte-wrapper">${cabeceraEntidad}<div class="cbv-reporte-banner">REPORTE DE ACTIVIDADES, EMERGENCIAS Y DETALLE CRONOLÓGICO — ${etiquetaMesAnio}</div><div class="cbv-tabla-scroll"><table class="cbv-tabla-oficial" data-sheet-name="REPORTE DE ACTIVIDADES, EMERGEN"><thead><tr><th>TIPO DE EVENTO</th><th>${etiquetaMesAnio}</th><th>VÍCTIMAS</th><th>FALLECIDOS</th><th>DESAPARECIDOS</th><th>VEHÍCULOS</th></tr></thead><tbody>${resumenBody}</tbody><tfoot><tr class="cbv-fila-total"><td>TOTAL</td><td class="cbv-num">${totCant}</td><td class="cbv-num">${totVict}</td><td class="cbv-num">${totFall}</td><td class="cbv-num">${totDesap}</td><td class="cbv-num">${totVeh}</td></tr></tfoot></table></div><div class="cbv-reporte-banner">DETALLE CRONOLÓGICO DE EMERGENCIAS Y ACTIVIDADES</div><div class="cbv-tabla-scroll"><table class="cbv-tabla-oficial"><thead><tr><th>FECHA</th><th>HORA</th><th>N° INFORME</th><th>TIPO DE EVENTO</th><th>ZONA</th><th>BARRIO / VEREDA</th><th>DIRECCIÓN</th><th>VÍCTIMAS</th><th>FALLECIDOS</th><th>DESAPARECIDOS</th><th>VEHÍCULOS</th></tr></thead><tbody>${detalleBody}</tbody><tfoot><tr class="cbv-fila-total"><td colspan="7">TOTAL DETALLE (${filas.length} REGISTROS)</td><td class="cbv-num">${detVict}</td><td class="cbv-num">${detFall}</td><td class="cbv-num">${detDesap}</td><td class="cbv-num">${detVeh}</td></tr></tfoot></table></div></div>`;
    }
    cont.innerHTML = html;
    if (panel) panel.style.display = "flex";
  }
  function imprimirReporteOficialCBV() {
    const cont = document.getElementById("resultadoReporte");
    const sheet = document.getElementById("printSheet");
    if (!cont || !cont.innerHTML.trim()) generarReporteOficialCBV();
    if (!sheet || !cont?.innerHTML.trim()) return;
    const tipo = document.getElementById("tipoReporteSelect")?.value || "mensual_cronologico";
    const mes = document.getElementById("mesReporte")?.value || "12";
    const anio = String(document.getElementById("anioReporte")?.value || new Date().getFullYear()).trim();
    const tituloPrevio = document.title;
    sheet.innerHTML = cont.innerHTML;
    const restaurar = () => { document.title = tituloPrevio; window.removeEventListener("afterprint", restaurar); };
    window.addEventListener("afterprint", restaurar);
    document.title = construirNombreArchivo(tipo, mes, anio);
    window.print();
    setTimeout(restaurar, 1500);
  }
  function exportarExcelOficialCBV() {
    const tablas = [...document.querySelectorAll("#resultadoReporte table")];
    if (!tablas.length) { alert("Primero genera el reporte."); return; }
    const tipo = document.getElementById("tipoReporteSelect")?.value || "mensual_cronologico";
    const mes = document.getElementById("mesReporte")?.value || "12";
    const anio = String(document.getElementById("anioReporte")?.value || new Date().getFullYear()).trim();
    const nombreBase = construirNombreArchivo(tipo, mes, anio);
    const etiquetaMesAnio = `${MESES[mes] || mes} ${anio}`;
    const entidadTxt = `${entidad?.nombre || "CUERPO DE BOMBEROS VOLUNTARIOS PUERTO RICO CAQUETÁ"} — NIT: ${entidad?.nit || "828.000.001-1"} (${entidad?.municipio || "Puerto Rico, Caquetá Colombia"})`;
    if (typeof XLSX === "undefined") { alert("No se cargó la librería XLSX para exportar a Excel."); return; }
    const hexToArgb = (hex) => String(hex || "").replace("#", "").toUpperCase();
    const bordeBase = { style: "thin", color: { rgb: hexToArgb(PALETA_EXCEL.borde) } };
    const bordesCelda = { top: bordeBase, bottom: bordeBase, left: bordeBase, right: bordeBase };
    const estiloBanner = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: hexToArgb(PALETA_EXCEL.bannerFg) } }, fill: { patternType: "solid", fgColor: { rgb: hexToArgb(PALETA_EXCEL.bannerBg) } }, alignment: { horizontal: "left", vertical: "center", wrapText: true }, border: bordesCelda };
    const estiloSeccion = { font: { name: "Calibri", sz: 10, bold: true, color: { rgb: hexToArgb(PALETA_EXCEL.seccionFg) } }, fill: { patternType: "solid", fgColor: { rgb: hexToArgb(PALETA_EXCEL.seccionBg) } }, alignment: { horizontal: "left", vertical: "center", wrapText: true }, border: bordesCelda };
    const aoa = [], merges = [], estilosMeta = [];
    const agregarBanner = (texto, span, esEntidad) => {
      const r = aoa.length, fila = new Array(span).fill("");
      fila[0] = texto; aoa.push(fila);
      if (span > 1) merges.push({ s: { r, c: 0 }, e: { r, c: span - 1 } });
      estilosMeta.push({ r, tipo: esEntidad ? "banner" : "seccion", span });
    };
    const agregarTabla = (tabla, totalCols) => {
      const filas = [...tabla.querySelectorAll("tr")];
      let idxCuerpo = 0;
      filas.forEach((tr) => {
        const esFoot = !!tr.closest("tfoot"), esHead = !!tr.closest("thead"), r = aoa.length, fila = new Array(totalCols).fill(""), celdasMeta = [];
        let cCursor = 0;
        [...tr.children].forEach((cell, cIdx) => {
          const span = Math.max(1, Number(cell.colSpan || 1)), txt = cell.textContent.trim(), numVal = Number(txt.replace(/\s+/g, ""));
          const esNum = !esHead && !esFoot && cell.classList.contains("cbv-num") && txt !== "" && txt !== "-" && Number.isFinite(numVal);
          fila[cCursor] = esNum ? numVal : txt;
          if (span > 1) merges.push({ s: { r, c: cCursor }, e: { r, c: cCursor + span - 1 } });
          const bg = esHead ? PALETA_EXCEL.headerBg : esFoot ? PALETA_EXCEL.totalBg : (idxCuerpo % 2 === 1 ? PALETA_EXCEL.zebraBg : "#FFFFFF");
          const fg = esHead ? PALETA_EXCEL.headerFg : esFoot ? PALETA_EXCEL.totalFg : "#0F172A";
          celdasMeta.push({ cStart: cCursor, span, bold: esHead || esFoot, bg, fg, align: esHead ? "center" : (esFoot ? (cIdx === 0 ? "left" : "center") : (esNum || cell.classList.contains("cbv-num") ? "center" : "left")) });
          cCursor += span;
        });
        if (!esHead && !esFoot) idxCuerpo++;
        aoa.push(fila); estilosMeta.push({ r, tipo: "fila", celdasMeta });
      });
    };
    if (tipo === "mensual_cronologico" && tablas.length >= 2) {
      agregarBanner(entidadTxt, 11, true); aoa.push(new Array(11).fill(""));
      agregarBanner(`REPORTE DE ACTIVIDADES, EMERGENCIAS Y DETALLE CRONOLÓGICO — ${etiquetaMesAnio}`, 6, false); agregarTabla(tablas[0], 6);
      aoa.push(new Array(11).fill("")); agregarBanner("DETALLE CRONOLÓGICO DE EMERGENCIAS Y ACTIVIDADES", 11, false); agregarTabla(tablas[1], 11);
    } else if (tipo === "consolidado") {
      agregarBanner(entidadTxt, 6, true); aoa.push(new Array(6).fill(""));
      agregarBanner(`CONSOLIDADO DE EVENTOS — ${etiquetaMesAnio}`, 6, false); agregarTabla(tablas[0], 6);
    } else {
      agregarBanner(entidadTxt, 5, true); aoa.push(new Array(5).fill(""));
      agregarBanner(`REPORTE ANUAL DE EVENTOS — AÑO ${anio}`, 5, false); agregarTabla(tablas[0], 5);
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!merges"] = merges;
    estilosMeta.forEach((meta) => {
      if (meta.tipo === "banner" || meta.tipo === "seccion") {
        const baseStyle = meta.tipo === "banner" ? estiloBanner : estiloSeccion;
        for (let c = 0; c < meta.span; c++) { const ref = XLSX.utils.encode_cell({ r: meta.r, c }); if (ws[ref]) ws[ref].s = baseStyle; }
      } else {
        meta.celdasMeta.forEach((cm) => {
          for (let k = 0; k < cm.span; k++) {
            const ref = XLSX.utils.encode_cell({ r: meta.r, c: cm.cStart + k });
            if (!ws[ref]) continue;
            ws[ref].s = { font: { name: "Calibri", sz: 10, bold: cm.bold, color: { rgb: hexToArgb(cm.fg) } }, fill: { patternType: "solid", fgColor: { rgb: hexToArgb(cm.bg) } }, alignment: { horizontal: cm.align, vertical: "center", wrapText: true }, border: bordesCelda };
          }
        });
      }
    });
    const maxCols = Math.max(...aoa.map((f) => f.length), 1);
    ws["!cols"] = Array.from({ length: maxCols }, (_, c) => {
      const maxLen = aoa.reduce((m, f) => Math.max(m, String(f[c] ?? "").length), 10);
      return { wch: Math.min(Math.max(maxLen + 3, 12), 42) };
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reporte");
    XLSX.writeFile(wb, `${nombreBase}.xlsx`);
  }
  function iniciar() {
    const sel = document.getElementById("tipoReporteSelect"), mes = document.getElementById("mesReporte"), anio = document.getElementById("anioReporte");
    const btnGen = document.getElementById("btnGenerarMensual"), btnImp = document.getElementById("btnImprimirMensual"), btnPdf = document.getElementById("btnDescargarPDF"), btnXls = document.getElementById("btnDescargarExcel");
    if (sel && !sel.dataset.repOficial) { sel.dataset.repOficial = "1"; sel.addEventListener("change", alCambiarTipoReporte); }
    if (mes && !mes.dataset.repOficial) { mes.dataset.repOficial = "1"; mes.addEventListener("change", limpiarReporteEnPantalla); }
    if (anio && !anio.dataset.repOficial) { anio.dataset.repOficial = "1"; anio.addEventListener("change", limpiarReporteEnPantalla); }
    if (btnGen && !btnGen.dataset.repOficial) { btnGen.dataset.repOficial = "1"; btnGen.addEventListener("click", generarReporteOficialCBV); }
    if (btnImp && !btnImp.dataset.repOficial) { btnImp.dataset.repOficial = "1"; btnImp.addEventListener("click", imprimirReporteOficialCBV); }
    if (btnPdf && !btnPdf.dataset.repOficial) { btnPdf.dataset.repOficial = "1"; btnPdf.addEventListener("click", imprimirReporteOficialCBV); }
    if (btnXls && !btnXls.dataset.repOficial) { btnXls.dataset.repOficial = "1"; btnXls.addEventListener("click", exportarExcelOficialCBV); }
    sincronizarCamposReporte();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
