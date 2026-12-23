(function () {
  const SUPABASE_URL = "https://knsgvrxogyrjevahqyiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_giEWezC0Dic84M-sSJ1KgA_DoFFp_Ss";
  const SESSION_KEY = "cbv_pr_supabase_session_v1";

  function leerToken() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      return s?.access_token || SUPABASE_KEY;
    } catch {
      return SUPABASE_KEY;
    }
  }

  function aFilaSupabase(inf) {
    return {
      consecutivo: String(inf?.numeroInforme || "").trim(),
      fecha: inf?.fecha || null,
      hora_llamada: inf?.horaLlamada || null,
      hora_salida: inf?.horaSalida || null,
      hora_llegada: inf?.horaLlegada || null,
      zona: inf?.zona || null,
      barrio_vereda: inf?.barrioVereda || null,
      clase_evento: inf?.claseEvento || null,
      heridos_count: Number(inf?.cantHeridos || 0),
      muertos_count: Number(inf?.cantMuertos || 0),
      desaparecidos_count: Number(inf?.cantDesaparecidos || 0),
      payload: inf || {},
      actualizado_en: new Date().toISOString()
    };
  }

  function desdeFilaSupabase(row) {
    if (row?.payload && typeof row.payload === "object" && Object.keys(row.payload).length) {
      return {
        ...row.payload,
        numeroInforme: row.payload.numeroInforme || row.consecutivo || "",
        fecha: row.payload.fecha || row.fecha || "",
        zona: row.payload.zona || row.zona || "Urbana",
        claseEvento: row.payload.claseEvento || row.clase_evento || "",
        barrioVereda: row.payload.barrioVereda || row.barrio_vereda || "",
        cantHeridos: row.payload.cantHeridos ?? row.heridos_count ?? 0,
        cantMuertos: row.payload.cantMuertos ?? row.muertos_count ?? 0,
        cantDesaparecidos: row.payload.cantDesaparecidos ?? row.desaparecidos_count ?? 0
      };
    }
    return {
      id: row.id,
      numeroInforme: row.consecutivo || "",
      fecha: row.fecha || "",
      horaLlamada: row.hora_llamada || "",
      horaSalida: row.hora_salida || "",
      horaLlegada: row.hora_llegada || "",
      zona: row.zona || "Urbana",
      barrioVereda: row.barrio_vereda || "",
      claseEvento: row.clase_evento || "",
      cantHeridos: row.heridos_count || 0,
      cantMuertos: row.muertos_count || 0,
      cantDesaparecidos: row.desaparecidos_count || 0
    };
  }

  async function listarEmergencias() {
    const token = leerToken();
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/emergencias?select=*&order=fecha.desc,creado_en.desc`,
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Supabase GET ${res.status}: ${txt}`);
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows.map(desdeFilaSupabase) : [];
  }

  async function guardarEmergencia(inf) {
    const fila = aFilaSupabase(inf);
    if (!fila.consecutivo) throw new Error("Falta numeroInforme / consecutivo");
    const token = leerToken();
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/emergencias?on_conflict=consecutivo`,
      {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=representation"
        },
        body: JSON.stringify(fila)
      }
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Supabase UPSERT ${res.status}: ${txt}`);
    }
    return await res.json();
  }

  async function eliminarEmergencia(consecutivo) {
    if (!consecutivo) return;
    const token = leerToken();
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/emergencias?consecutivo=eq.${encodeURIComponent(consecutivo)}`,
      {
        method: "DELETE",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Supabase DELETE ${res.status}: ${txt}`);
    }
  }

  window.CBV_DB = {
    listarEmergencias,
    guardarEmergencia,
    eliminarEmergencia
  };
})();