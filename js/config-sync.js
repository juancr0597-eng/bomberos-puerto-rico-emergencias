const CONFIG_STORAGE_KEY = "cbv_config_institucional_v1";
async function cargarConfiguracionInstitucional() {
  let data = null;
  try {
    const resp = await fetch("./config/institucional.json", { cache: "no-store" });
    if (resp.ok) {
      data = await resp.json();
    }
  } catch (_) {
    data = null;
  }
  if (!data) return;
  const entidad = data.entidad || {};
  const mandos = data.mandos_por_defecto || {};
  const multimedia = data.multimedia || {};
  const comportamiento = data.comportamiento || {};
  let local = {};
  try {
    local = JSON.parse(localStorage.getItem(CONFIG_STORAGE_KEY) || "{}");
  } catch (_) {
    local = {};
  }
  const bloquearReseteo = Boolean(comportamiento.bloquear_reseteo_en_navegador);
  const cfg = {
    nombre: bloquearReseteo ? (entidad.nombre || local.nombre || "") : (local.nombre || entidad.nombre || ""),
    municipio_departamento: bloquearReseteo
      ? (entidad.municipio_departamento || local.municipio_departamento || "")
      : (local.municipio_departamento || entidad.municipio_departamento || ""),
    nit: bloquearReseteo ? (entidad.nit || local.nit || "") : (local.nit || entidad.nit || ""),
    sede_direccion: bloquearReseteo
      ? (entidad.sede_direccion || local.sede_direccion || "")
      : (local.sede_direccion || entidad.sede_direccion || ""),
    telefono: bloquearReseteo ? (entidad.telefono || local.telefono || "") : (local.telefono || entidad.telefono || ""),
    correo: bloquearReseteo ? (entidad.correo || local.correo || "") : (local.correo || entidad.correo || ""),
    comandante: bloquearReseteo
      ? (mandos.comandante || local.comandante || "")
      : (local.comandante || mandos.comandante || ""),
    jefe_operacion: bloquearReseteo
      ? (mandos.jefe_operacion || local.jefe_operacion || "")
      : (local.jefe_operacion || mandos.jefe_operacion || ""),
    logo_institucional: multimedia.logo_institucional || "./img/logo_institucional.png",
    logo_territorial: multimedia.logo_territorial || "./img/logo_territorial.png"
  };
  const ponerValor = (selectores, valor) => {
    if (typeof valor !== "string") return;
    document.querySelectorAll(selectores).forEach((el) => {
      if ("value" in el) el.value = valor;
    });
  };
  ponerValor('#cfgNombre, #nombreEntidad, [name="nombreEntidad"], [data-cfg="nombre"]', cfg.nombre);
  ponerValor('#cfgMunicipio, #municipioDepartamento, [name="municipioDepartamento"], [data-cfg="municipio"]', cfg.municipio_departamento);
  ponerValor('#cfgNit, #nit, [name="nit"], [data-cfg="nit"]', cfg.nit);
  ponerValor('#cfgSede, #sedeDireccion, [name="sedeDireccion"], [data-cfg="sede"]', cfg.sede_direccion);
  ponerValor('#cfgTelefono, #telefono, [name="telefono"], [data-cfg="telefono"]', cfg.telefono);
  ponerValor('#cfgCorreo, #correo, [name="correo"], [data-cfg="correo"]', cfg.correo);
  ponerValor('#cfgComandante, #comandanteDefecto, [name="comandanteDefecto"], [data-cfg="comandante"]', cfg.comandante);
  ponerValor('#cfgJefeOp, #jefeOperacionDefecto, [name="jefeOperacionDefecto"], [data-cfg="jefe"]', cfg.jefe_operacion);
  document.querySelectorAll('#logoInstitucionalPreview, [data-logo="institucional"]').forEach((img) => {
    img.src = cfg.logo_institucional;
  });
  document.querySelectorAll('#logoTerritorialPreview, [data-logo="territorial"]').forEach((img) => {
    img.src = cfg.logo_territorial;
  });
  if (comportamiento.usar_como_base_en_todos_los_equipos) {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }
}
document.addEventListener("DOMContentLoaded", () => {
  cargarConfiguracionInstitucional();
});
