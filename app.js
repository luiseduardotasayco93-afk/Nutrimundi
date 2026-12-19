/* =====================================================================
   NUTRIMUNDI (por LuisEntrenaPE) — Aplicación Principal v2026
   Arquitectura modular: datos separados (comidas.json) + parámetros
   científicos centralizados + capa Aliados + Foro local/Firestore.
   ===================================================================== */
(function () {
  "use strict";

  // -------------------------------------------------------------------
  // 1. PARÁMETROS CIENTÍFICOS (Actualiza este bloque cuando cambie un consenso)
  // -------------------------------------------------------------------
  const SCIENTIFIC_CONFIG = {
    version: "2026.1",
    ultimaRevision: "Diciembre 2026",
    margenErrorPct: 10,
    proteinaDefMin: 1.8,
    proteinaDefMax: 2.4,
    proteinaDefFFMBase: 2.4,   // g/kg FFM base (sube hasta ~3.0 en muy magros)
    proteinaMant: 1.8,         // g/kg peso
    proteinaMantFFM: 2.2,      // g/kg FFM
    proteinaVol: 1.75,         // g/kg peso (en superávit no hace falta ir tan arriba)
    proteinaVolFFM: 2.0,       // g/kg FFM
    grasaPctObjetivo: 0.25,    // 25% kcal (rango recomendado 20%–30%)
    grasaPisoGKg: 0.65,        // piso práctico para salud hormonal/esenciales
    grasaTechoPct: 0.30,
    fibraPor1000Kcal: 14,      // g de fibra cada 1,000 kcal
    deficitOpciones: {
      suave:    { pct: -0.15, label: "Suave (-15%)", desc: "~0.5% peso/semana · ideal si ya estás magro" },
      moderado: { pct: -0.20, label: "Moderado (-20%)", desc: "~0.7% peso/semana · punto óptimo general" },
      marcado:  { pct: -0.25, label: "Marcado (-25%)", desc: "~0.9–1.0% peso/semana · si hay más reserva grasa" }
    },
    volumenPorNivel: {
      Principiante: { pct: 0.125, rango: "+10% a +15%" },
      Intermedio:   { pct: 0.075, rango: "+5% a +10%" },
      Avanzado:     { pct: 0.03,  rango: "0% a +5%" }
    },
    actividad: [
      { value: 1.2,   label: "Sedentario", desc: "Oficina, sin entrenamiento regular" },
      { value: 1.375, label: "Ligero (1–3 días/sem)", desc: "Entrenamiento suave o caminatas diarias" },
      { value: 1.55,  label: "Moderado (3–5 días/sem)", desc: "Pesas o deporte constante 3–5 veces/sem" },
      { value: 1.725, label: "Alto (6–7 días/sem)", desc: "Entrenamiento exigente + trabajo activo" },
      { value: 1.9,   label: "Muy alto", desc: "Doble turno deportivo o labor física pesada" }
    ]
  };

  // -------------------------------------------------------------------
  // 2. CONFIGURACIÓN DE ALIADOS / MONETIZACIÓN (Edita cuando cierres marcas)
  // -------------------------------------------------------------------
  const WA_NUMBER = "51922370682";
  const WA_PLAN_URL = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent("Hola Luis, vi Nutrimundi y quiero un plan personalizado con mis horarios y presupuesto.")}`;
  const WA_BRAND_URL = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent("Hola Luis, represento a una marca/negocio y me interesa conversar sobre alianzas o patrocinio en Nutrimundi.")}`;

  const ALIADOS_CONFIG = {
    aliadoDelMes: {
      activo: false, // Cambia a true cuando cierres una marca real
      marca: "Espacio disponible · Aliado del mes",
      descripcion: "Ubicación limpia justo debajo del resultado de la calculadora para marcas peruanas de alimentos reales, accesorios de cocina o nutrición con respaldo.",
      codigo: "",
      url: WA_BRAND_URL,
      cta: "Consultar alianza"
    },
    productosLista: {
      avena:            { label: "Avena / grano entero aliado", url: WA_BRAND_URL, disponible: true },
      yogur_griego:     { label: "Yogur griego alto en proteína", url: WA_BRAND_URL, disponible: true },
      mantequilla_mani: { label: "Mantequilla de maní natural", url: WA_BRAND_URL, disponible: true },
      balanza:          { label: "Balanza digital de cocina", url: WA_BRAND_URL, disponible: true }
    }
  };

  // -------------------------------------------------------------------
  // 3. EQUIVALENCIAS RÁPIDAS (PERÚ · INS/CENAN & ref. USDA)
  // -------------------------------------------------------------------
  const EQUIVALENCIAS = {
    proteinas: {
      label: "Proteínas (~20 g de proteína)",
      macroKey: "p",
      baseRef: 20,
      defaultId: "pollo_pechuga",
      items: [
        { id: "pollo_pechuga", nombre: "Pechuga de pollo sin piel", baseQty: 90, unit: "g", estado: "crudo", measure: "≈ 68 g cocida", p: 20, c: 0, f: 2.3, fib: 0, kcal: 101 },
        { id: "pavo_pechuga", nombre: "Pechuga de pavita", baseQty: 88, unit: "g", estado: "crudo", measure: "≈ 66 g cocida", p: 20, c: 0, f: 1.5, fib: 0, kcal: 94 },
        { id: "huevo_entero", nombre: "Huevo entero mediano", baseQty: 160, unit: "g", estado: "crudo", measure: "≈ 3 huevos medianos", p: 20, c: 1.2, f: 15.2, fib: 0, kcal: 222 },
        { id: "claras", nombre: "Claras de huevo", baseQty: 185, unit: "g", estado: "crudo", measure: "≈ 5–6 claras", p: 20, c: 1.3, f: 0.3, fib: 0, kcal: 96 },
        { id: "atun_agua", nombre: "Atún en agua (escurrido)", baseQty: 85, unit: "g", estado: "listo", measure: "≈ 3/4 lata estándar", p: 20, c: 0, f: 0.9, fib: 0, kcal: 90 },
        { id: "bonito", nombre: "Filete de bonito fresco", baseQty: 90, unit: "g", estado: "crudo", measure: "pescado azul omega-3", p: 20, c: 0, f: 3.6, fib: 0, kcal: 115 },
        { id: "pescado_blanco", nombre: "Pescado blanco (tilapia/perico)", baseQty: 100, unit: "g", estado: "crudo", measure: "filete limpio", p: 20, c: 0, f: 1.7, fib: 0, kcal: 96 },
        { id: "res_magra", nombre: "Carne magra de res (lomo/cadera)", baseQty: 95, unit: "g", estado: "crudo", measure: "≈ 70 g cocida", p: 20, c: 0, f: 4.5, fib: 0, kcal: 121 },
        { id: "queso_fresco_light", nombre: "Queso fresco descremado", baseQty: 110, unit: "g", estado: "listo", measure: "≈ 4 tajadas finas", p: 20, c: 3.5, f: 5.5, fib: 0, kcal: 145 },
        { id: "yogur_griego_0", nombre: "Yogur griego 0% sin azúcar", baseQty: 200, unit: "g", estado: "listo", measure: "≈ 1 taza colmada", p: 20, c: 8, f: 0.8, fib: 0, kcal: 120 },
        { id: "tarwi", nombre: "Tarwi / chocho cocido", baseQty: 140, unit: "g", estado: "cocido", measure: "≈ 3/4 taza lavada", p: 20, c: 12, f: 11, fib: 7, kcal: 225 },
        { id: "soya_text", nombre: "Soya texturizada (seca)", baseQty: 40, unit: "g", estado: "crudo", measure: "≈ 100 g hidratada", p: 20, c: 12, f: 0.5, fib: 5, kcal: 132 },
        { id: "whey", nombre: "Whey proteína (80%)", baseQty: 26, unit: "g", estado: "listo", measure: "≈ 1 scoop raso", p: 20, c: 2.2, f: 1.5, fib: 0, kcal: 103 }
      ]
    },
    carbohidratos: {
      label: "Carbohidratos (~25 g de carbos)",
      macroKey: "c",
      baseRef: 25,
      defaultId: "arroz_cocido",
      items: [
        { id: "arroz_cocido", nombre: "Arroz blanco cocido", baseQty: 90, unit: "g", estado: "cocido", measure: "≈ 1/2 taza colmada (≈32 g crudo)", p: 2.3, c: 25, f: 0.3, fib: 0.4, kcal: 116 },
        { id: "arroz_int_cocido", nombre: "Arroz integral cocido", baseQty: 105, unit: "g", estado: "cocido", measure: "≈ 2/3 taza", p: 2.7, c: 25, f: 0.9, fib: 1.9, kcal: 120 },
        { id: "papa_blanca", nombre: "Papa blanca o amarilla", baseQty: 140, unit: "g", estado: "crudo", measure: "≈ 1 papa mediana", p: 2.8, c: 25, f: 0.2, fib: 2.5, kcal: 113 },
        { id: "camote", nombre: "Camote amarillo", baseQty: 125, unit: "g", estado: "crudo", measure: "≈ 1 pieza mediana", p: 2.0, c: 25, f: 0.2, fib: 3.7, kcal: 110 },
        { id: "yuca", nombre: "Yuca", baseQty: 70, unit: "g", estado: "crudo", measure: "≈ 1 trozo pequeño", p: 1.0, c: 25, f: 0.2, fib: 1.3, kcal: 108 },
        { id: "quinua_cocida", nombre: "Quinua cocida", baseQty: 120, unit: "g", estado: "cocido", measure: "≈ 2/3 taza (≈42 g cruda)", p: 5.2, c: 25, f: 2.3, fib: 3.4, kcal: 144 },
        { id: "lentejas_cocidas", nombre: "Lentejas / frejoles cocidos", baseQty: 125, unit: "g", estado: "cocido", measure: "≈ 2/3 taza", p: 11.2, c: 25, f: 0.6, fib: 9.5, kcal: 148 },
        { id: "avena", nombre: "Avena en hojuelas", baseQty: 38, unit: "g", estado: "crudo", measure: "≈ 4 cdas colmadas", p: 5.0, c: 25, f: 2.6, fib: 3.8, kcal: 145 },
        { id: "fideos_cocidos", nombre: "Fideos cocidos al dente", baseQty: 90, unit: "g", estado: "cocido", measure: "≈ 35–38 g crudo", p: 4.5, c: 25, f: 0.6, fib: 1.4, kcal: 128 },
        { id: "pan_integral", nombre: "Pan de molde integral", baseQty: 58, unit: "g", estado: "listo", measure: "≈ 2 rebanadas", p: 5.5, c: 25, f: 1.8, fib: 4.2, kcal: 142 },
        { id: "platano", nombre: "Plátano de seda (pulpa)", baseQty: 110, unit: "g", estado: "crudo", measure: "≈ 1 plátano mediano", p: 1.2, c: 25, f: 0.3, fib: 2.9, kcal: 100 },
        { id: "choclo_cocido", nombre: "Choclo desgranado cocido", baseQty: 130, unit: "g", estado: "cocido", measure: "≈ 3/4 taza", p: 4.3, c: 25, f: 1.8, fib: 3.1, kcal: 128 }
      ]
    },
    grasas: {
      label: "Grasas saludables (~10 g de grasa)",
      macroKey: "f",
      baseRef: 10,
      defaultId: "palta",
      items: [
        { id: "palta", nombre: "Palta fuerte (pulpa)", baseQty: 70, unit: "g", estado: "crudo", measure: "≈ 1/2 palta chica", p: 1.4, c: 6.0, f: 10, fib: 4.7, kcal: 112 },
        { id: "aceite_oliva", nombre: "Aceite de oliva extra virgen", baseQty: 10, unit: "ml", estado: "listo", measure: "≈ 2 cdtas / 1 cda rasa", p: 0, c: 0, f: 10, fib: 0, kcal: 88 },
        { id: "mani", nombre: "Maní tostado sin sal", baseQty: 20, unit: "g", estado: "listo", measure: "≈ 1 puñado pequeño", p: 5.2, c: 3.2, f: 10, fib: 1.7, kcal: 114 },
        { id: "mant_mani", nombre: "Mantequilla de maní natural", baseQty: 20, unit: "g", estado: "listo", measure: "≈ 1 cda colmada", p: 5.0, c: 4.0, f: 10, fib: 1.6, kcal: 118 },
        { id: "almendras", nombre: "Almendras", baseQty: 20, unit: "g", estado: "crudo", measure: "≈ 16–18 unidades", p: 4.2, c: 4.3, f: 10, fib: 2.5, kcal: 116 },
        { id: "pecanas", nombre: "Pecanas", baseQty: 14, unit: "g", estado: "crudo", measure: "≈ 7–8 mitades", p: 1.3, c: 1.9, f: 10, fib: 1.3, kcal: 97 },
        { id: "chia", nombre: "Semillas de chía / linaza molida", baseQty: 32, unit: "g", estado: "crudo", measure: "≈ 2.5 cdas", p: 5.3, c: 13.5, f: 10, fib: 11, kcal: 155 },
        { id: "aceitunas", nombre: "Aceitunas negras/verdes", baseQty: 65, unit: "g", estado: "listo", measure: "≈ 10–12 und medianas", p: 0.6, c: 2.5, f: 10, fib: 2.1, kcal: 98 },
        { id: "yema", nombre: "Yemas de huevo", baseQty: 38, unit: "g", estado: "crudo", measure: "≈ 2 yemas medianas", p: 6.0, c: 1.4, f: 10, fib: 0, kcal: 121 }
      ]
    }
  };

  // -------------------------------------------------------------------
  // 4. MITOS Y CIENCIA (Acordeón)
  // -------------------------------------------------------------------
  const MITOS = [
    {
      q: "¿El cuerpo solo absorbe 30 g de proteína por comida?",
      a: "No. Tu intestino absorbe prácticamente toda la proteína que comes; el debate real es cuánta se usa directamente para síntesis muscular. El estudio de Trommelen et al. (2023, Cell Reports Medicine) mostró que incluso una dosis alta (100 g de proteína láctea) produjo una respuesta anabólica prolongada por más de 12 horas. Aunque sigue en discusión cuánto músculo extra genera frente a dosis repartidas, repartir tu meta diaria en 3 a 4 comidas (25–40 g cada una) sigue siendo comodísimo para digestión y saciedad — pero ya no pasa nada si una comida trae 50 g."
    },
    {
      q: "¿Los carbohidratos engordan si se comen de noche?",
      a: "No. Lo que determina si subes o bajas de grasa es el balance calórico total del día y la semana, no la hora del reloj. Si cenas arroz, papa o camote dentro de tus calorías y proteínas objetivo, no se convierte mágicamente en grasa. De hecho, incluir carbos en la cena puede ayudarte a dormir mejor y rendir al entrenar temprano al día siguiente."
    },
    {
      q: "¿Cuál es el error #1 al contar macros en casa?",
      a: "Confundir el peso en crudo con el peso en cocido. 100 g de pollo crudo rinden ~72–75 g cocidos; 100 g de arroz blanco cocido equivalen a solo ~35 g crudo. Si pesas cocido pero registras como si fuera crudo (o al revés), puedes errar por 200 a 400 kcal diarias sin darte cuenta. Por eso cada ficha de Nutrimundi indica explícitamente CRUDO, COCIDO o LISTO."
    },
    {
      q: "¿Las calculadoras dan el número exacto perfecto?",
      a: "No existe ninguna fórmula 100% exacta: tanto Mifflin-St Jeor como Cunningham tienen un margen estimado cercano al ±10% entre personas. Úsala como punto de arranque inteligente, mantén ese consumo 2 a 3 semanas y observa tu promedio semanal de peso. Si no baja (en déficit) o sube demasiado rápido (en volumen), ajusta ±150 a 200 kcal."
    },
    {
      q: "¿El volumen sucio hace ganar músculo más rápido?",
      a: "La evidencia controlada (por ejemplo, Helms et al., 2023 en Sports Medicine - Open) mostró que superávits agresivos (+15% frente a +5% o mantenimiento) acumulan más grasa corporal sin acelerar proporcionalmente la ganancia muscular. Un superávit pequeño y controlado (+5% a +10% en intermedios) suele rendir mucho mejor."
    },
    {
      q: "¿Comer yemas de huevo es malo para el colesterol?",
      a: "En personas sanas, el colesterol dietético tiene un impacto menor que el exceso de grasas saturadas, grasas trans o sedentarismo sobre el colesterol LDL. Un consumo moderado (ej. 1 a 3 huevos enteros al día dentro de una dieta rica en fibra) encaja bien en la mayoría de personas; si ya tienes dislipidemia diagnosticada o antecedentes cardiovasculares, confírmalo con tu médico o nutricionista."
    }
  ];

  // -------------------------------------------------------------------
  // 5. HILOS INICIALES DEL FORO (Ejemplos didácticos claros)
  // -------------------------------------------------------------------
  const SEED_THREADS = [
    {
      id: "seed-1",
      author: "Lic. Valeria Montes",
      role: "Licenciado",
      verified: false, // Solo moderación otorga el check real
      isDemoSeed: true,
      type: "Debate / Aporte profesional",
      mealId: "ALM-D5",
      title: "Recordatorio práctico: crudo vs. cocido en lentejas y pollo",
      body: "Muy buen detalle marcar cada ingrediente como CRUDO o COCIDO. Para quienes recién empiezan: 100 g de lentejas cocidas (~40 g secas) aportan mucha saciedad por la fibra, pero si te hinchan, remójalas 12 horas cambiando el agua o mézclalas mitad con papa/arroz.",
      createdAt: Date.now() - 1000 * 60 * 60 * 36,
      pinned: true,
      reactions: { aporte: 14, duda: 9 },
      reports: 0,
      replies: [
        {
          id: "rep-1",
          author: "Carlos P.",
          role: "Estudiante",
          verified: false,
          body: "Excelente tip del remojo prolongado. También ayuda cocerlas con un trozo de kion o laurel.",
          createdAt: Date.now() - 1000 * 60 * 60 * 24
        }
      ]
    },
    {
      id: "seed-2",
      author: "Diego Huamán",
      role: "Comunidad",
      verified: false,
      isDemoSeed: true,
      type: "Duda de un plato",
      mealId: "DES-M1",
      title: "¿Puedo reemplazar el queso llanero por requesón si busco menos sodio?",
      body: "Probé los panqueques de avena con plátano y queso llanero y quedaron buenazos. Pero como tengo que vigilar un poco el sodio, ¿qué otro queso recomiendan que mantenga ese toque salado?",
      createdAt: Date.now() - 1000 * 60 * 60 * 18,
      pinned: false,
      reactions: { aporte: 5, duda: 4 },
      reports: 0,
      replies: [
        {
          id: "rep-2",
          author: "Andrea R.",
          role: "Estudiante",
          verified: false,
          body: "El requesón sin sal o el queso fresco pasteurizado bajo en sodio van genial. Puedes ponerle una pizca mínima de sal de maras al final o dejarlos dulces solo con canela.",
          createdAt: Date.now() - 1000 * 60 * 60 * 12
        }
      ]
    },
    {
      id: "seed-3",
      author: "Lucía Vega",
      role: "Estudiante",
      verified: false,
      isDemoSeed: true,
      type: "Propón o agrega algo",
      mealId: "",
      title: "Propuesta: Chaufa de quinua con sangrecita para el bloque Económico",
      body: "Creo que para una siguiente tanda de comidas sería genial agregar un chaufa de quinua con sangrecita y huevo. Barato, peruano y alto en hierro para estudiantes o deportistas.",
      createdAt: Date.now() - 1000 * 60 * 60 * 9,
      pinned: false,
      reactions: { aporte: 11, duda: 1 },
      reports: 0,
      replies: []
    },
    {
      id: "seed-4",
      author: "Marco T.",
      role: "Comunidad",
      verified: false,
      isDemoSeed: true,
      type: "Deja tu experiencia",
      mealId: "ALM-V3",
      title: "La causa proteica sin mayonesa me salvó el táper de la semana",
      body: "La hice para 3 días reemplazando mayonesa por palta aplastada con limón y quedó increíble. Aguanta súper bien fría y me ayuda a llegar fácil a 50 g de proteína en el almuerzo.",
      createdAt: Date.now() - 1000 * 60 * 60 * 3,
      pinned: false,
      reactions: { aporte: 7, duda: 2 },
      reports: 0,
      replies: []
    }
  ];

  // -------------------------------------------------------------------
  // 6. ESTADO DE LA APP
  // -------------------------------------------------------------------
  const STORAGE_KEYS = {
    meta: "nutrimundi_meta_v1",
    dia: "nutrimundi_dia_v1",
    shopChecked: "nutrimundi_shop_checked_v1",
    forumThreads: "nutrimundi_forum_threads_v1",
    forumReactions: "nutrimundi_forum_reacts_v1",
    lastPostAt: "nutrimundi_last_post_v1"
  };

  // Cambia este PIN antes de publicar en producción (para seguridad real usa Firebase Auth!)
  const MOD_PIN = "1234";

  let comidas = [];
  let mealById = {};
  let userMeta = loadJSON(STORAGE_KEYS.meta, {
    customized: false,
    sexo: "hombre",
    edad: 28,
    peso: 72,
    talla: 170,
    actividad: 1.55,
    objetivo: "Mantenimiento",
    nivel: "Intermedio",
    deficitKey: "moderado",
    usaGrasa: false,
    grasaPct: 18,
    kcal: 2450,
    proteina: 130,
    carbos: 330,
    grasas: 68,
    fibra: 34,
    bmr: 1656,
    tdee: 2567,
    formula: "Mifflin-St Jeor",
    ajustePct: 0
  });
  let dayMeals = loadJSON(STORAGE_KEYS.dia, []); // [{ id, serv }]
  let shopDays = 1;
  let shopChecked = loadJSON(STORAGE_KEYS.shopChecked, {});
  let filterState = { q: "", cat: "Todas", obj: "Todos", tags: [], sort: "relevancia" };
  let equivState = { tab: "proteinas", baseId: "pollo_pechuga", qty: 90 };
  let forumFilter = "Todos";
  let forumSort = "recientes";
  let forumThreads = [];
  let myReacts = loadJSON(STORAGE_KEYS.forumReactions, {});
  let isMod = false;
  let openRepliesSet = new Set();
  let firebaseDb = null;
  let firebaseMode = false;

  const CATS = ["Todas", "Desayunos", "Almuerzos", "Cenas", "Meriendas", "Postres", "Batidos"];
  const CAT_LABELS = {
    Todas: "Todas",
    Desayunos: "Desayunos",
    Almuerzos: "Almuerzos",
    Cenas: "Cenas",
    Meriendas: "Meriendas / Snacks",
    Postres: "Postres Fit",
    Batidos: "Batidos"
  };
  const QUICK_TAGS = [
    "Económico", "Rápido (<10 min)", "Peruano clásico", "Sin lactosa",
    "Sin proteína en polvo", "Alto en fibra", "Apto para táper", "Dulce", "Salado"
  ];
  const THREAD_TYPES = [
    "Deja tu experiencia",
    "Duda de un plato",
    "Propón o agrega algo",
    "Debate / Aporte profesional"
  ];
  const SHOP_GROUPS = [
    "Proteínas",
    "Carbohidratos y granos",
    "Verduras y frutas",
    "Lácteos y huevos",
    "Grasas y despensa",
    "Suplementos"
  ];

  // -------------------------------------------------------------------
  // 7. HELPERS
  // -------------------------------------------------------------------
  function $(id) { return document.getElementById(id); }
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }
  function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove("show"), 2600);
  }
  function formatTimeAgo(ts) {
    const diff = Math.max(1, Math.floor((Date.now() - ts) / 60000));
    if (diff < 60) return `hace ${diff} min`;
    const hrs = Math.floor(diff / 60);
    if (hrs < 24) return `hace ${hrs} h`;
    const days = Math.floor(hrs / 24);
    return `hace ${days} d`;
  }
  function fmtNum(n) {
    if (Math.abs(n - Math.round(n)) < 0.05) return String(Math.round(n));
    return n.toFixed(1).replace(/\.0$/, "");
  }

  // -------------------------------------------------------------------
  // 8. NAVEGACIÓN POR PESTAÑAS
  // -------------------------------------------------------------------
  function switchTab(tabId) {
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach(panel => {
      panel.classList.toggle("active", panel.id === tabId);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (tabId === "tab-dia") renderDayBuilder();
    if (tabId === "tab-comidas") renderCatalog();
    if (tabId === "tab-foro") renderForum();
  }

  // -------------------------------------------------------------------
  // 9. CALCULADORA CIENTÍFICA (Mifflin-St Jeor / Cunningham + v2026)
  // -------------------------------------------------------------------
  function computeTargets(input) {
    const peso = Math.max(30, Math.min(250, Number(input.peso) || 72));
    const talla = Math.max(120, Math.min(230, Number(input.talla) || 170));
    const edad = Math.max(15, Math.min(95, Number(input.edad) || 28));
    const act = Number(input.actividad) || 1.55;
    const sexo = input.sexo === "mujer" ? "mujer" : "hombre";
    const obj = input.objetivo || "Mantenimiento";
    const nivel = input.nivel || "Intermedio";
    const usaGrasa = Boolean(input.usaGrasa);
    const grasaPct = Math.max(4, Math.min(55, Number(input.grasaPct) || (sexo === "mujer" ? 24 : 18)));
    const deficitKey = input.deficitKey || "moderado";

    const tallaM = talla / 100;
    const imc = peso / (tallaM * tallaM);
    let bmr = 0;
    let formula = "";
    let ffm = null;
    let notes = [];

    if (usaGrasa) {
      ffm = peso * (1 - grasaPct / 100);
      bmr = 500 + 22 * ffm; // Cunningham (1980)
      formula = "Cunningham (FFM)";
    } else {
      bmr = 10 * peso + 6.25 * talla - 5 * edad + (sexo === "hombre" ? 5 : -161);
      formula = "Mifflin-St Jeor";
    }

    const tdee = bmr * act;
    let ajustePct = 0;
    if (obj === "Definición") {
      ajustePct = (SCIENTIFIC_CONFIG.deficitOpciones[deficitKey] || SCIENTIFIC_CONFIG.deficitOpciones.moderado).pct;
      if (usaGrasa && ((sexo === "hombre" && grasaPct < 15) || (sexo === "mujer" && grasaPct < 23)) && deficitKey !== "suave") {
        notes.push("Como tu % de grasa ya es relativamente bajo, considera usar déficit suave (-15%) para proteger mejor tu masa muscular.");
      }
    } else if (obj === "Volumen") {
      ajustePct = (SCIENTIFIC_CONFIG.volumenPorNivel[nivel] || SCIENTIFIC_CONFIG.volumenPorNivel.Intermedio).pct;
    }

    const rawTargetKcal = tdee * (1 + ajustePct);
    const minSafeKcal = sexo === "mujer" ? 1200 : 1450;
    let kcal = Math.round(Math.max(minSafeKcal, rawTargetKcal) / 10) * 10;
    if (rawTargetKcal < minSafeKcal) {
      notes.push(`Se aplicó un piso prudente de ${minSafeKcal} kcal/día. Déficits más extremos requieren supervisión profesional.`);
    }

    // Proteína basada en Refalo, Trexler & Helms (2025)
    let pesoRef = peso;
    if (!usaGrasa && imc >= 29.5) {
      const ideal = 22 * tallaM * tallaM;
      pesoRef = ideal + 0.25 * (peso - ideal);
      notes.push(`IMC estimado ${imc.toFixed(1)}: la proteína se ajustó usando peso de referencia (${pesoRef.toFixed(1)} kg) para evitar metas poco realistas.`);
    }

    let proteina = 0;
    let protFactorLabel = "";
    if (usaGrasa && ffm) {
      if (obj === "Definición") {
        // Más magro -> factor más alto hacia ~2.9 g/kg FFM
        const leanThreshold = sexo === "mujer" ? 28 : 20;
        const bonus = Math.max(0, Math.min(0.55, (leanThreshold - grasaPct) * 0.05));
        const gPerFFM = +(SCIENTIFIC_CONFIG.proteinaDefFFMBase + bonus).toFixed(2);
        proteina = Math.round(ffm * gPerFFM);
        protFactorLabel = `${gPerFFM} g/kg FFM`;
      } else if (obj === "Mantenimiento") {
        proteina = Math.round(ffm * SCIENTIFIC_CONFIG.proteinaMantFFM);
        protFactorLabel = `${SCIENTIFIC_CONFIG.proteinaMantFFM} g/kg FFM`;
      } else {
        proteina = Math.round(ffm * SCIENTIFIC_CONFIG.proteinaVolFFM);
        protFactorLabel = `${SCIENTIFIC_CONFIG.proteinaVolFFM} g/kg FFM`;
      }
    } else {
      if (obj === "Definición") {
        const gKg = 2.1;
        proteina = Math.round(pesoRef * gKg);
        protFactorLabel = `${gKg} g/kg${pesoRef !== peso ? " ref." : ""}`;
      } else if (obj === "Mantenimiento") {
        proteina = Math.round(pesoRef * SCIENTIFIC_CONFIG.proteinaMant);
        protFactorLabel = `${SCIENTIFIC_CONFIG.proteinaMant} g/kg${pesoRef !== peso ? " ref." : ""}`;
      } else {
        proteina = Math.round(pesoRef * SCIENTIFIC_CONFIG.proteinaVol);
        protFactorLabel = `${SCIENTIFIC_CONFIG.proteinaVol} g/kg${pesoRef !== peso ? " ref." : ""}`;
      }
    }

    // Grasas: 25% kcal con piso ~0.65 g/kg y techo 30%
    let grasas = Math.round((kcal * SCIENTIFIC_CONFIG.grasaPctObjetivo) / 9);
    const grasaPiso = Math.round(pesoRef * SCIENTIFIC_CONFIG.grasaPisoGKg);
    const grasaTecho = Math.round((kcal * SCIENTIFIC_CONFIG.grasaTechoPct) / 9);
    if (grasas < grasaPiso) grasas = Math.min(grasaPiso, grasaTecho);

    // Carbohidratos: restante
    let carbos = Math.round((kcal - proteina * 4 - grasas * 9) / 4);
    if (carbos < 60) {
      carbos = 60;
      grasas = Math.max(Math.round(pesoRef * 0.5), Math.round((kcal - proteina * 4 - carbos * 4) / 9));
    }

    const fibra = Math.round((kcal / 1000) * SCIENTIFIC_CONFIG.fibraPor1000Kcal);
    const aguaMin = (peso * 0.030).toFixed(1);
    const aguaMax = (peso * 0.035).toFixed(1);

    return {
      sexo, edad, peso, talla, actividad: act, objetivo: obj, nivel, deficitKey,
      usaGrasa, grasaPct, ffm: ffm ? +ffm.toFixed(1) : null, imc: +imc.toFixed(1),
      bmr: Math.round(bmr), tdee: Math.round(tdee), ajustePct,
      kcal, proteina, carbos, grasas, fibra,
      protFactorLabel, aguaMin, aguaMax, formula, notes
    };
  }

  function renderCalcResult(res) {
    const pPct = Math.round((res.proteina * 4 / res.kcal) * 100);
    const cPct = Math.round((res.carbos * 4 / res.kcal) * 100);
    const fPct = Math.max(0, 100 - pPct - cPct);
    const ajusteTxt = res.ajustePct === 0
      ? "0% (mantenimiento)"
      : `${res.ajustePct > 0 ? "+" : ""}${Math.round(res.ajustePct * 100)}%`;

    $("res-kcal").innerHTML = `${res.kcal.toLocaleString("es-PE")} <small>kcal/día</small>`;
    $("res-formula").textContent = `Fórmula: ${res.formula}`;
    $("res-obj-badge").className = `obj-badge ${res.objetivo}`;
    $("res-obj-badge").textContent = res.objetivo;

    $("res-bmr").textContent = `${res.bmr.toLocaleString("es-PE")} kcal`;
    $("res-tdee").textContent = `${res.tdee.toLocaleString("es-PE")} kcal`;
    $("res-adj").textContent = ajusteTxt;
    $("res-agua").textContent = `${res.aguaMin}–${res.aguaMax} L/día`;

    $("res-p").textContent = `${res.proteina} g`;
    $("res-p-sub").textContent = `${res.protFactorLabel} · ${pPct}%`;
    $("res-c").textContent = `${res.carbos} g`;
    $("res-c-sub").textContent = `${cPct}% de energía`;
    $("res-f").textContent = `${res.grasas} g`;
    $("res-f-sub").textContent = `${fPct}% de energía`;
    $("res-fib").textContent = `${res.fibra} g`;
    $("res-fib-sub").textContent = `14 g / 1,000 kcal`;

    $("bar-p").style.width = `${pPct}%`;
    $("bar-c").style.width = `${cPct}%`;
    $("bar-f").style.width = `${fPct}%`;

    const extraNotes = [];
    if (res.ffm) {
      extraNotes.push(`Masa libre de grasa estimada (FFM): <strong>${res.ffm} kg</strong>.`);
    }
    if (res.notes && res.notes.length) {
      res.notes.forEach(n => extraNotes.push(esc(n)));
    }
    extraNotes.push(`Toda fórmula tiene un margen estimado de ±${SCIENTIFIC_CONFIG.margenErrorPct}%. Mantén esta guía 2–3 semanas y ajusta según tu promedio semanal de peso.`);
    $("res-notes").innerHTML = extraNotes.join("<br>");

    $("btn-ver-comidas-obj").textContent = `Ver comidas de ${res.objetivo} →`;
    renderAliadoDelMes();
  }

  function renderAliadoDelMes() {
    const slot = $("aliado-mes-slot");
    if (!slot) return;
    const a = ALIADOS_CONFIG.aliadoDelMes;
    slot.innerHTML = `
      <div>
        <span class="sponsor-badge">${a.activo ? "Aliado" : "Aliado · Espacio disponible"}</span>
        <h4>${esc(a.marca)}</h4>
        <p>${esc(a.descripcion)}${a.codigo ? ` Código: <strong>${esc(a.codigo)}</strong>.` : ""}</p>
      </div>
      <a class="btn ${a.activo ? "btn-primary" : "btn-secondary"} btn-sm" href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.cta)}</a>
    `;
  }

  function initCalculator() {
    // Populate activity select
    const actSel = $("calc-actividad");
    actSel.innerHTML = SCIENTIFIC_CONFIG.actividad
      .map(a => `<option value="${a.value}">${esc(a.label)} — ${esc(a.desc)}</option>`)
      .join("");

    // Load saved state into inputs
    $("calc-edad").value = userMeta.edad;
    $("calc-peso").value = userMeta.peso;
    $("calc-talla").value = userMeta.talla;
    $("calc-actividad").value = userMeta.actividad;
    $("calc-nivel").value = userMeta.nivel || "Intermedio";
    $("calc-deficit").value = userMeta.deficitKey || "moderado";
    $("calc-usa-grasa").checked = Boolean(userMeta.usaGrasa);
    $("calc-grasa-pct").value = userMeta.grasaPct || 18;

    document.querySelectorAll("[data-sex]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.sex === userMeta.sexo);
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-sex]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        recalcAndSave(true);
      });
    });

    document.querySelectorAll("[data-goal]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.goal === userMeta.objetivo);
      btn.addEventListener("click", () => {
        document.querySelectorAll("[data-goal]").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        syncCalcConditionalFields();
        recalcAndSave(true);
      });
    });

    $("calc-usa-grasa").addEventListener("change", () => {
      syncCalcConditionalFields();
      recalcAndSave(true);
    });

    ["calc-edad", "calc-peso", "calc-talla", "calc-actividad", "calc-nivel", "calc-deficit", "calc-grasa-pct"].forEach(id => {
      $(id).addEventListener("change", () => recalcAndSave(true));
    });

    $("btn-calcular").addEventListener("click", () => {
      recalcAndSave(true);
      showToast("Macros recalculados con evidencia v2026");
    });

    $("btn-ver-comidas-obj").addEventListener("click", () => {
      filterState.obj = userMeta.objetivo;
      filterState.cat = "Todas";
      syncCatalogControls();
      switchTab("tab-comidas");
    });

    $("btn-ir-dia-calc").addEventListener("click", () => switchTab("tab-dia"));

    syncCalcConditionalFields();
    renderCalcResult(computeTargets(userMeta));
  }

  function syncCalcConditionalFields() {
    const activeGoal = document.querySelector("[data-goal].active")?.dataset.goal || "Mantenimiento";
    const usaGrasa = $("calc-usa-grasa").checked;
    $("wrap-grasa").classList.toggle("hidden", !usaGrasa);
    $("wrap-deficit").classList.toggle("hidden", activeGoal !== "Definición");
    $("wrap-nivel-hint").textContent = activeGoal === "Volumen"
      ? "Ajusta el superávit según tu experiencia (Helms et al., 2023)."
      : "Principalmente relevante al pasar a etapa de volumen.";
  }

  function recalcAndSave(markCustom) {
    const input = {
      sexo: document.querySelector("[data-sex].active")?.dataset.sex || "hombre",
      edad: $("calc-edad").value,
      peso: $("calc-peso").value,
      talla: $("calc-talla").value,
      actividad: $("calc-actividad").value,
      objetivo: document.querySelector("[data-goal].active")?.dataset.goal || "Mantenimiento",
      nivel: $("calc-nivel").value,
      deficitKey: $("calc-deficit").value,
      usaGrasa: $("calc-usa-grasa").checked,
      grasaPct: $("calc-grasa-pct").value
    };
    const res = computeTargets(input);
    userMeta = { ...res, customized: markCustom ? true : userMeta.customized };
    saveJSON(STORAGE_KEYS.meta, userMeta);
    renderCalcResult(res);
  }

  // -------------------------------------------------------------------
  // 10. CATÁLOGO DE 108 COMIDAS
  // -------------------------------------------------------------------
  function initCatalog() {
    // Explore tiles on Home
    const exploreIcons = {
      Desayunos: "🍳", Almuerzos: "🍲", Cenas: "🥗",
      Meriendas: "🥜", Postres: "🍫", Batidos: "🥤"
    };
    const exploreGrid = $("explore-cat-grid");
    if (exploreGrid) {
      exploreGrid.innerHTML = Object.keys(exploreIcons).map(cat => {
        const count = comidas.filter(c => c.categoria === cat).length;
        return `
          <div class="explore-tile" data-goto-cat="${cat}">
            <span class="et-icon">${exploreIcons[cat]}</span>
            <strong>${esc(CAT_LABELS[cat])}</strong>
            <span class="tnum">${count} platos</span>
          </div>`;
      }).join("");
      exploreGrid.querySelectorAll("[data-goto-cat]").forEach(el => {
        el.addEventListener("click", () => {
          filterState.cat = el.dataset.gotoCat;
          filterState.obj = "Todos";
          syncCatalogControls();
          switchTab("tab-comidas");
        });
      });
    }

    // Category pills
    $("cat-pills").innerHTML = CATS.map(c => {
      const cnt = c === "Todas" ? comidas.length : comidas.filter(x => x.categoria === c).length;
      return `<button type="button" class="pill-btn" data-cat="${c}">${esc(CAT_LABELS[c])} <span class="tnum">(${cnt})</span></button>`;
    }).join("");
    $("cat-pills").querySelectorAll("[data-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        filterState.cat = btn.dataset.cat;
        syncCatalogControls();
        renderCatalog();
      });
    });

    // Objective pills
    $("obj-pills").innerHTML = ["Todos", "Definición", "Mantenimiento", "Volumen"].map(o =>
      `<button type="button" class="pill-btn" data-obj="${o}">${o}</button>`
    ).join("");
    $("obj-pills").querySelectorAll("[data-obj]").forEach(btn => {
      btn.addEventListener("click", () => {
        filterState.obj = btn.dataset.obj;
        syncCatalogControls();
        renderCatalog();
      });
    });

    // Tag chips
    $("tag-pills").innerHTML = QUICK_TAGS.map(t =>
      `<button type="button" class="pill-btn" data-tag="${esc(t)}">${esc(t)}</button>`
    ).join("");
    $("tag-pills").querySelectorAll("[data-tag]").forEach(btn => {
      btn.addEventListener("click", () => {
        const tag = btn.dataset.tag;
        if (filterState.tags.includes(tag)) {
          filterState.tags = filterState.tags.filter(x => x !== tag);
        } else {
          filterState.tags.push(tag);
        }
        syncCatalogControls();
        renderCatalog();
      });
    });

    $("catalog-search").addEventListener("input", e => {
      filterState.q = e.target.value.trim().toLowerCase();
      renderCatalog();
    });
    $("catalog-sort").addEventListener("change", e => {
      filterState.sort = e.target.value;
      renderCatalog();
    });
    $("btn-clear-filters").addEventListener("click", () => {
      filterState = { q: "", cat: "Todas", obj: "Todos", tags: [], sort: "relevancia" };
      $("catalog-search").value = "";
      $("catalog-sort").value = "relevancia";
      syncCatalogControls();
      renderCatalog();
    });

    // Update dynamic total counts in UI
    document.querySelectorAll("[data-total-meals]").forEach(el => {
      el.textContent = comidas.length;
    });

    syncCatalogControls();
    renderCatalog();
  }

  function syncCatalogControls() {
    $("cat-pills").querySelectorAll("[data-cat]").forEach(b => b.classList.toggle("active", b.dataset.cat === filterState.cat));
    $("obj-pills").querySelectorAll("[data-obj]").forEach(b => b.classList.toggle("active", b.dataset.obj === filterState.obj));
    $("tag-pills").querySelectorAll("[data-tag]").forEach(b => b.classList.toggle("active", filterState.tags.includes(b.dataset.tag)));
  }

  function getFilteredMeals() {
    let list = comidas.filter(c => {
      if (filterState.cat !== "Todas" && c.categoria !== filterState.cat) return false;
      if (filterState.obj !== "Todos" && c.objetivo !== filterState.obj) return false;
      if (filterState.tags.length > 0 && !filterState.tags.every(t => c.tags.includes(t))) return false;
      if (filterState.q) {
        const hay = [
          c.nombre, c.categoria, c.objetivo,
          ...c.tags,
          ...c.ingredientes.map(i => i.item)
        ].join(" ").toLowerCase();
        if (!hay.includes(filterState.q)) return false;
      }
      return true;
    });

    const s = filterState.sort;
    if (s === "proteina") list = [...list].sort((a, b) => b.proteina - a.proteina);
    else if (s === "kcal_asc") list = [...list].sort((a, b) => a.kcal - b.kcal);
    else if (s === "kcal_desc") list = [...list].sort((a, b) => b.kcal - a.kcal);
    else if (s === "rapido") list = [...list].sort((a, b) => a.tiempo - b.tiempo);
    else if (s === "fibra") list = [...list].sort((a, b) => b.fibra - a.fibra);
    return list;
  }

  function renderCatalog() {
    const list = getFilteredMeals();
    $("catalog-count").textContent = `Mostrando ${list.length} de ${comidas.length} comidas`;
    const grid = $("meals-grid");
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
        <p style="margin:0 0 10px;font-weight:700;color:var(--ink);">No encontramos comidas con esos filtros.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-empty-reset">Limpiar filtros</button>
      </div>`;
      $("btn-empty-reset")?.addEventListener("click", () => $("btn-clear-filters").click());
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach(c => {
      const card = document.createElement("article");
      card.className = "meal-card";
      const extraTags = c.tags.length > 3 ? `<span class="tag-chip">+${c.tags.length - 3}</span>` : "";
      card.innerHTML = `
        <div class="meal-strip ${c.objetivo}"></div>
        <div class="meal-body">
          <div class="meal-meta-top">
            <span class="obj-badge ${c.objetivo}">${esc(c.objetivo)}</span>
            <span>${esc(c.categoria)} · ${c.tiempo} min · ${esc(c.costo)}</span>
          </div>
          <h3 class="meal-title" data-open="${esc(c.id)}">${esc(c.nombre)}</h3>
          <div class="meal-macros">
            <div><strong>${c.kcal}</strong><span>kcal</span></div>
            <div class="prot"><strong>${fmtNum(c.proteina)}g</strong><span>prot</span></div>
            <div><strong>${fmtNum(c.carbos)}g</strong><span>carb</span></div>
            <div><strong>${fmtNum(c.grasas)}g</strong><span>grasa</span></div>
            <div><strong>${fmtNum(c.fibra)}g</strong><span>fibra</span></div>
          </div>
          <div class="meal-tags">
            ${c.tags.slice(0, 3).map(t => `<span class="tag-chip">${esc(t)}</span>`).join("")}${extraTags}
          </div>
          <div class="meal-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-open="${esc(c.id)}">Ver receta</button>
            <button type="button" class="btn btn-primary btn-sm" data-add="${esc(c.id)}">+ Mi día</button>
          </div>
        </div>
      `;
      frag.appendChild(card);
    });
    grid.innerHTML = "";
    grid.appendChild(frag);

    grid.querySelectorAll("[data-open]").forEach(el => {
      el.addEventListener("click", () => openRecipeModal(el.dataset.open));
    });
    grid.querySelectorAll("[data-add]").forEach(el => {
      el.addEventListener("click", () => addMealToDay(el.dataset.add));
    });
  }

  function openRecipeModal(id) {
    const c = mealById[id];
    if (!c) return;
    $("rm-badge-row").innerHTML = `
      <span class="obj-badge ${c.objetivo}">${esc(c.objetivo)}</span>
      <span class="tag-chip">${esc(c.categoria)}</span>
      <span class="tag-chip">⏱ ${c.tiempo} min</span>
      <span class="tag-chip">${esc(c.costo)}</span>
    `;
    $("rm-title").textContent = c.nombre;
    $("rm-macros").innerHTML = `
      <div><strong>${c.kcal}</strong><span>kcal</span></div>
      <div class="prot"><strong>${fmtNum(c.proteina)} g</strong><span>Proteína</span></div>
      <div><strong>${fmtNum(c.carbos)} g</strong><span>Carbos</span></div>
      <div><strong>${fmtNum(c.grasas)} g</strong><span>Grasas</span></div>
      <div><strong>${fmtNum(c.fibra)} g</strong><span>Fibra</span></div>
    `;
    $("rm-tags").innerHTML = c.tags.map(t => `<span class="tag-chip">${esc(t)}</span>`).join("");
    $("rm-ing").innerHTML = c.ingredientes.map(i => `
      <li>
        <span>${esc(i.item)} <span class="state-pill ${esc(i.estado)}">${esc(i.estado)}</span></span>
        <strong class="tnum">${fmtNum(i.qty)} ${esc(i.unit)}</strong>
      </li>
    `).join("");
    $("rm-steps").innerHTML = c.pasos.map(p => `<li>${esc(p)}</li>`).join("");
    $("rm-swaps").innerHTML = c.reemplazos.map(r => `<li>${esc(r)}</li>`).join("");
    $("rm-alergenos").textContent = c.alergenos.join(", ");

    const aliadoSlot = $("rm-aliado");
    if (c.aliadoKey && ALIADOS_CONFIG.productosLista[c.aliadoKey]) {
      const p = ALIADOS_CONFIG.productosLista[c.aliadoKey];
      aliadoSlot.classList.remove("hidden");
      aliadoSlot.innerHTML = `
        <span class="sponsor-badge">Aliado</span>
        <span style="font-size:0.8rem;color:var(--ink-2);flex:1;">Sugerencia disponible: <strong>${esc(p.label)}</strong></span>
        <a class="aliado-inline" href="${esc(p.url)}" target="_blank" rel="noopener">Ver alianza ↗</a>
      `;
    } else {
      aliadoSlot.classList.add("hidden");
    }

    $("rm-btn-add").onclick = () => {
      addMealToDay(c.id);
      closeModal("recipe-modal");
    };
    $("rm-btn-forum").onclick = () => {
      closeModal("recipe-modal");
      switchTab("tab-foro");
      openForumComposer("Duda de un plato", c.id);
    };

    openModal("recipe-modal");
  }

  // -------------------------------------------------------------------
  // 11. ARMADOR DEL DÍA + LISTA DE COMPRAS CONSOLIDADA
  // -------------------------------------------------------------------
  function updateDayBadge() {
    const badge = $("nav-dia-badge");
    if (badge) {
      badge.textContent = dayMeals.length;
      badge.classList.toggle("muted", dayMeals.length === 0);
    }
  }

  function addMealToDay(id, serv = 1) {
    const existing = dayMeals.find(x => x.id === id);
    if (existing) {
      existing.serv = Math.min(3, +(existing.serv + 0.5).toFixed(1));
      showToast(`Porción actualizada (${existing.serv}×) en Mi Día`);
    } else {
      dayMeals.push({ id, serv });
      const m = mealById[id];
      showToast(`Agregado a Mi Día: ${m ? m.nombre : id}`);
    }
    saveJSON(STORAGE_KEYS.dia, dayMeals);
    updateDayBadge();
    if ($("tab-dia").classList.contains("active")) renderDayBuilder();
  }

  function initDayBuilder() {
    $("btn-sugerir-dia").addEventListener("click", suggestFullDay);
    $("btn-copiar-dia").addEventListener("click", copyDayAndShopping);
    $("btn-descargar-dia").addEventListener("click", downloadDayTxt);
    $("btn-limpiar-dia").addEventListener("click", () => {
      dayMeals = [];
      shopChecked = {};
      saveJSON(STORAGE_KEYS.dia, dayMeals);
      saveJSON(STORAGE_KEYS.shopChecked, shopChecked);
      updateDayBadge();
      renderDayBuilder();
      showToast("Día limpiado");
    });
    $("btn-print-dia").addEventListener("click", () => window.print());

    document.querySelectorAll("[data-shop-days]").forEach(btn => {
      btn.addEventListener("click", () => {
        shopDays = Number(btn.dataset.shopDays) || 1;
        document.querySelectorAll("[data-shop-days]").forEach(b => b.classList.toggle("active", b === btn));
        renderShoppingList();
      });
    });

    $("btn-go-calc-from-dia").addEventListener("click", () => switchTab("tab-calc"));
    updateDayBadge();
  }

  function suggestFullDay() {
    const obj = userMeta.objetivo || "Mantenimiento";
    const pickRandom = (cat) => {
      const pool = comidas.filter(c => c.categoria === cat && c.objetivo === obj);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const picks = [pickRandom("Desayunos"), pickRandom("Almuerzos"), pickRandom("Cenas"), pickRandom("Meriendas")];
    if (obj === "Volumen" || userMeta.kcal >= 2000) {
      picks.push(pickRandom(Math.random() > 0.45 ? "Batidos" : "Postres"));
    } else if (userMeta.kcal >= 1650) {
      picks.push(pickRandom("Postres"));
    }
    dayMeals = picks.filter(Boolean).map(p => ({ id: p.id, serv: 1 }));
    shopChecked = {};
    saveJSON(STORAGE_KEYS.dia, dayMeals);
    saveJSON(STORAGE_KEYS.shopChecked, shopChecked);
    updateDayBadge();
    renderDayBuilder();
    showToast(`Día sugerido para ${obj} (puedes ajustar porciones)`);
  }

  function getDayTotals() {
    return dayMeals.reduce((acc, item) => {
      const c = mealById[item.id];
      if (!c) return acc;
      acc.kcal += c.kcal * item.serv;
      acc.p += c.proteina * item.serv;
      acc.c += c.carbos * item.serv;
      acc.f += c.grasas * item.serv;
      acc.fib += c.fibra * item.serv;
      return acc;
    }, { kcal: 0, p: 0, c: 0, f: 0, fib: 0 });
  }

  function renderDayBuilder() {
    $("dia-meta-note").innerHTML = userMeta.customized
      ? `Meta personalizada activa: <strong class="tnum">${userMeta.kcal} kcal</strong> · ${userMeta.proteina}g P · ${userMeta.carbos}g C · ${userMeta.grasas}g G · ${userMeta.fibra}g fib (<span class="obj-badge ${userMeta.objetivo}">${userMeta.objetivo}</span>)`
      : `Meta de ejemplo: <strong class="tnum">${userMeta.kcal} kcal</strong> · ${userMeta.proteina}g P · ${userMeta.carbos}g C · ${userMeta.grasas}g G · ${userMeta.fibra}g fib — personalízala en la Calculadora.`;

    const tot = getDayTotals();
    const bars = [
      { label: "Calorías", cur: Math.round(tot.kcal), goal: userMeta.kcal, unit: "kcal" },
      { label: "Proteína", cur: Math.round(tot.p), goal: userMeta.proteina, unit: "g" },
      { label: "Carbohidratos", cur: Math.round(tot.c), goal: userMeta.carbos, unit: "g" },
      { label: "Grasas", cur: Math.round(tot.f), goal: userMeta.grasas, unit: "g" },
      { label: "Fibra", cur: Math.round(tot.fib), goal: userMeta.fibra, unit: "g" }
    ];

    $("dia-progress").innerHTML = bars.map(b => {
      const pct = b.goal > 0 ? Math.min(100, Math.round((b.cur / b.goal) * 100)) : 0;
      const diff = b.cur - b.goal;
      let cls = "";
      let status = `${pct}%`;
      if (b.cur === 0) { status = `Faltan ${b.goal} ${b.unit}`; }
      else if (Math.abs(diff) <= b.goal * 0.08) { cls = "ok"; status = "✓ En rango"; }
      else if (diff > 0) { cls = "over"; status = `+${diff} ${b.unit} sobre meta`; }
      else { cls = "low"; status = `Faltan ${Math.abs(diff)} ${b.unit}`; }
      return `
        <div class="prog-card">
          <div class="p-top"><span>${b.label}</span><span>${pct}%</span></div>
          <div class="p-val">${b.cur} <small>/ ${b.goal} ${b.unit}</small></div>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:${pct}%"></div></div>
          <div class="p-status">${status}</div>
        </div>
      `;
    }).join("");

    const listEl = $("dia-meals-list");
    if (!dayMeals.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p style="margin:0 0 10px;font-weight:700;color:var(--ink);">Tu día está vacío</p>
          <p style="margin:0 0 14px;font-size:0.84rem;">Agrega platos desde el Catálogo o genera un combo rápido según tu objetivo.</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-empty-sugerir">✨ Sugerir día completo</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-empty-cat">Explorar 108 comidas</button>
          </div>
        </div>`;
      $("btn-empty-sugerir")?.addEventListener("click", suggestFullDay);
      $("btn-empty-cat")?.addEventListener("click", () => switchTab("tab-comidas"));
    } else {
      listEl.innerHTML = dayMeals.map((item, idx) => {
        const c = mealById[item.id];
        if (!c) return "";
        const mults = [0.5, 1, 1.5, 2];
        return `
          <div class="dia-item">
            <div class="dia-item-top">
              <div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                  <span class="obj-badge ${c.objetivo}">${esc(c.objetivo)}</span>
                  <span style="font-size:0.74rem;color:var(--muted);font-weight:600;">${esc(c.categoria)}</span>
                </div>
                <strong style="font-size:0.93rem;cursor:pointer;" data-open-dia="${esc(c.id)}">${esc(c.nombre)}</strong>
              </div>
              <button type="button" class="btn btn-danger btn-xs" data-rm="${idx}" title="Quitar">Quitar</button>
            </div>
            <div class="dia-item-bottom">
              <span><strong>${Math.round(c.kcal * item.serv)} kcal</strong> · ${fmtNum(c.proteina * item.serv)}g P · ${fmtNum(c.carbos * item.serv)}g C · ${fmtNum(c.grasas * item.serv)}g G · ${fmtNum(c.fibra * item.serv)}g fib</span>
              <div class="serv-group">
                ${mults.map(m => `<button type="button" class="serv-btn ${item.serv === m ? "active" : ""}" data-serv-idx="${idx}" data-serv-val="${m}">${m}×</button>`).join("")}
              </div>
            </div>
          </div>
        `;
      }).join("");

      listEl.querySelectorAll("[data-open-dia]").forEach(el => {
        el.addEventListener("click", () => openRecipeModal(el.dataset.openDia));
      });
      listEl.querySelectorAll("[data-rm]").forEach(el => {
        el.addEventListener("click", () => {
          dayMeals.splice(Number(el.dataset.rm), 1);
          saveJSON(STORAGE_KEYS.dia, dayMeals);
          updateDayBadge();
          renderDayBuilder();
        });
      });
      listEl.querySelectorAll("[data-serv-idx]").forEach(el => {
        el.addEventListener("click", () => {
          const i = Number(el.dataset.servIdx);
          dayMeals[i].serv = Number(el.dataset.servVal);
          saveJSON(STORAGE_KEYS.dia, dayMeals);
          renderDayBuilder();
        });
      });
    }
    renderShoppingList();
  }

  function buildConsolidatedShopping() {
    const map = {};
    dayMeals.forEach(item => {
      const c = mealById[item.id];
      if (!c) return;
      c.ingredientes.forEach(ing => {
        // Normalizar sin mezclar crudo y cocido ni unidades distintas
        const normName = ing.item.trim().toLowerCase().replace(/\s+/g, " ");
        const key = `${normName}__${ing.unit}__${ing.estado}`;
        if (!map[key]) {
          map[key] = {
            key,
            item: ing.item.trim(),
            unit: ing.unit,
            estado: ing.estado,
            grupo: ing.grupo || "Grasas y despensa",
            qty: 0
          };
        }
        map[key].qty += Number(ing.qty) * item.serv * shopDays;
      });
    });
    return Object.values(map);
  }

  function renderShoppingList() {
    const items = buildConsolidatedShopping();
    const wrap = $("shop-list-wrap");
    if (!items.length) {
      wrap.innerHTML = `<p style="color:var(--muted);font-size:0.86rem;margin:8px 0;">Agrega comidas a tu día para generar automáticamente tu lista de compras.</p>`;
      return;
    }

    let html = "";
    SHOP_GROUPS.forEach(g => {
      const gItems = items.filter(x => x.grupo === g).sort((a, b) => a.item.localeCompare(b.item));
      if (!gItems.length) return;
      html += `<div class="shop-group"><h4>${esc(g)}</h4>`;
      gItems.forEach(x => {
        const checked = Boolean(shopChecked[x.key]);
        // Sugerencia discreta Aliado en ingredientes clave
        let aliadoBtn = "";
        const low = x.item.toLowerCase();
        if (low.includes("avena")) aliadoBtn = `<a class="aliado-inline" href="${ALIADOS_CONFIG.productosLista.avena.url}" target="_blank" rel="noopener">Aliado</a>`;
        else if (low.includes("yogur griego")) aliadoBtn = `<a class="aliado-inline" href="${ALIADOS_CONFIG.productosLista.yogur_griego.url}" target="_blank" rel="noopener">Aliado</a>`;
        else if (low.includes("mantequilla de maní")) aliadoBtn = `<a class="aliado-inline" href="${ALIADOS_CONFIG.productosLista.mantequilla_mani.url}" target="_blank" rel="noopener">Aliado</a>`;

        html += `
          <div class="shop-item ${checked ? "checked" : ""}">
            <label>
              <input type="checkbox" data-shop-key="${esc(x.key)}" ${checked ? "checked" : ""}>
              <span class="si-name">${esc(x.item)} <span class="state-pill ${esc(x.estado)}">${esc(x.estado)}</span></span>
            </label>
            ${aliadoBtn}
            <span class="shop-qty">${fmtNum(x.qty)} ${esc(x.unit)}</span>
          </div>`;
      });
      html += `</div>`;
    });

    html += `
      <div class="sponsor-card" style="margin-top:12px;padding:10px 12px;">
        <div>
          <span class="sponsor-badge">Aliado · Utensilio clave</span>
          <p style="font-size:0.78rem;">¿Aún pesas al ojo? Una <strong>balanza digital de cocina</strong> elimina el mayor error al calcular crudo vs. cocido.</p>
        </div>
        <a class="aliado-inline" href="${ALIADOS_CONFIG.productosLista.balanza.url}" target="_blank" rel="noopener">Espacio disponible ↗</a>
      </div>
    `;
    wrap.innerHTML = html;

    wrap.querySelectorAll("[data-shop-key]").forEach(chk => {
      chk.addEventListener("change", () => {
        shopChecked[chk.dataset.shopKey] = chk.checked;
        saveJSON(STORAGE_KEYS.shopChecked, shopChecked);
        chk.closest(".shop-item").classList.toggle("checked", chk.checked);
      });
    });
  }

  function formatDayPlanText() {
    const tot = getDayTotals();
    const lines = [
      `MI PLAN — NUTRIMUNDI (por LuisEntrenaPE)`,
      `Meta diaria: ${userMeta.kcal} kcal | ${userMeta.proteina}g P | ${userMeta.carbos}g C | ${userMeta.grasas}g G | ${userMeta.fibra}g fib`,
      `Sumado hoy: ${Math.round(tot.kcal)} kcal | ${Math.round(tot.p)}g P | ${Math.round(tot.c)}g C | ${Math.round(tot.f)}g G | ${Math.round(tot.fib)}g fib`,
      ``,
      `COMIDAS ELEGIDAS:`
    ];
    dayMeals.forEach(item => {
      const c = mealById[item.id];
      if (c) lines.push(`• [${c.categoria} - ${item.serv}×] ${c.nombre} (${Math.round(c.kcal*item.serv)} kcal, ${fmtNum(c.proteina*item.serv)}g P)`);
    });
    lines.push(``, `LISTA DE COMPRAS (${shopDays} ${shopDays === 1 ? "día" : "días"}):`);
    const items = buildConsolidatedShopping();
    SHOP_GROUPS.forEach(g => {
      const gItems = items.filter(x => x.grupo === g);
      if (!gItems.length) return;
      lines.push(`\n${g.toUpperCase()}:`);
      gItems.forEach(x => {
        const mark = shopChecked[x.key] ? "[x]" : "[ ]";
        lines.push(`${mark} ${x.item} (${x.estado}) — ${fmtNum(x.qty)} ${x.unit}`);
      });
    });
    lines.push(``, `¿Quieres un plan 100% personalizado? WhatsApp: +51 922 370 682`);
    return lines.join("\n");
  }

  function copyDayAndShopping() {
    if (!dayMeals.length) return showToast("Primero agrega al menos una comida");
    const txt = formatDayPlanText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => showToast("Plan y lista copiados para WhatsApp")).catch(() => fallbackCopy(txt));
    } else fallbackCopy(txt);
  }
  function fallbackCopy(txt) {
    const ta = document.createElement("textarea");
    ta.value = txt; document.body.appendChild(ta); ta.select();
    document.execCommand("copy"); ta.remove();
    showToast("Plan y lista copiados");
  }
  function downloadDayTxt() {
    if (!dayMeals.length) return showToast("Primero agrega al menos una comida");
    const blob = new Blob([formatDayPlanText()], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `nutrimundi-plan-${shopDays}d.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // -------------------------------------------------------------------
  // 12. EQUIVALENCIAS RÁPIDAS
  // -------------------------------------------------------------------
  function initEquivalents() {
    document.querySelectorAll("[data-eq-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        equivState.tab = btn.dataset.eqTab;
        const group = EQUIVALENCIAS[equivState.tab];
        equivState.baseId = group.defaultId;
        equivState.qty = group.items[0].baseQty;
        document.querySelectorAll("[data-eq-tab]").forEach(b => b.classList.toggle("active", b === btn));
        syncEquivControls();
        renderEquivalents();
      });
    });

    $("eq-base-select").addEventListener("change", e => {
      equivState.baseId = e.target.value;
      const item = EQUIVALENCIAS[equivState.tab].items.find(x => x.id === equivState.baseId);
      if (item) { equivState.qty = item.baseQty; $("eq-qty").value = item.baseQty; }
      renderEquivalents();
    });
    $("eq-qty").addEventListener("input", e => {
      const v = parseFloat(e.target.value);
      if (v > 0) { equivState.qty = v; renderEquivalents(); }
    });

    syncEquivControls();
    renderEquivalents();
  }

  function syncEquivControls() {
    const group = EQUIVALENCIAS[equivState.tab];
    $("eq-group-label").textContent = group.label;
    $("eq-base-select").innerHTML = group.items
      .map(i => `<option value="${i.id}">${esc(i.nombre)} (${i.estado})</option>`)
      .join("");
    $("eq-base-select").value = equivState.baseId;
    $("eq-qty").value = equivState.qty;
    const baseItem = group.items.find(i => i.id === equivState.baseId) || group.items[0];
    $("eq-unit-label").textContent = baseItem.unit;
  }

  function renderEquivalents() {
    const group = EQUIVALENCIAS[equivState.tab];
    const base = group.items.find(i => i.id === equivState.baseId) || group.items[0];
    const ratio = equivState.qty / base.baseQty;
    const macroVal = +(group.baseRef * ratio).toFixed(1);
    const macroName = group.macroKey === "p" ? "proteína" : group.macroKey === "c" ? "carbohidratos" : "grasas";

    $("eq-summary").innerHTML = `<strong>${fmtNum(equivState.qty)} ${esc(base.unit)}</strong> de ${esc(base.nombre)} (<span class="state-pill ${esc(base.estado)}">${esc(base.estado)}</span>) aporta aprox. <strong class="tnum">${fmtNum(macroVal)} g de ${macroName}</strong>. Cada tarjeta equivale a esa misma cantidad del nutriente principal:`;
    $("eq-unit-label").textContent = base.unit;

    $("eq-grid").innerHTML = group.items.map(it => {
      const eqQty = it.baseQty * ratio;
      return `
        <div class="equiv-card ${it.id === base.id ? "base" : ""}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="font-size:0.9rem;">${esc(it.nombre)}</strong>
            <span class="state-pill ${esc(it.estado)}">${esc(it.estado)}</span>
          </div>
          <div class="eq-qty">${fmtNum(eqQty)} ${esc(it.unit)}</div>
          <div class="eq-measure">${esc(it.measure)}</div>
          <div class="eq-macros">${Math.round(it.kcal * ratio)} kcal · ${fmtNum(it.p * ratio)}g P · ${fmtNum(it.c * ratio)}g C · ${fmtNum(it.f * ratio)}g G${it.fib > 0 ? ` · ${fmtNum(it.fib * ratio)}g fib` : ""}</div>
        </div>
      `;
    }).join("");
  }

  // -------------------------------------------------------------------
  // 13. CIENCIA, SUPLEMENTOS Y MITOS
  // -------------------------------------------------------------------
  function initScience() {
    $("mitos-accordion").innerHTML = MITOS.map((m, idx) => `
      <div class="accordion-item ${idx === 0 ? "open" : ""}">
        <button type="button" class="accordion-head">
          <span>${esc(m.q)}</span>
          <span class="acc-arrow">▾</span>
        </button>
        <div class="accordion-body">${esc(m.a)}</div>
      </div>
    `).join("");
    $("mitos-accordion").querySelectorAll(".accordion-head").forEach(btn => {
      btn.addEventListener("click", () => {
        btn.parentElement.classList.toggle("open");
      });
    });

    // Dynamic Scientific Spec card from SCIENTIFIC_CONFIG
    $("sci-config-readout").innerHTML = `
      <li><strong>Metabolismo basal:</strong> Mifflin-St Jeor (sin % grasa) o <strong>Cunningham</strong> (con % grasa / FFM).</li>
      <li><strong>Déficit (Definición):</strong> porcentual — Suave ${SCIENTIFIC_CONFIG.deficitOpciones.suave.pct*100}%, Moderado ${SCIENTIFIC_CONFIG.deficitOpciones.moderado.pct*100}%, Marcado ${SCIENTIFIC_CONFIG.deficitOpciones.marcado.pct*100}% (Garthe et al., 2011).</li>
      <li><strong>Superávit (Volumen):</strong> según nivel — Principiante ${SCIENTIFIC_CONFIG.volumenPorNivel.Principiante.rango}, Intermedio ${SCIENTIFIC_CONFIG.volumenPorNivel.Intermedio.rango}, Avanzado ${SCIENTIFIC_CONFIG.volumenPorNivel.Avanzado.rango} (Helms et al., 2023).</li>
      <li><strong>Proteína:</strong> Definición ${SCIENTIFIC_CONFIG.proteinaDefMin}–${SCIENTIFIC_CONFIG.proteinaDefMax} g/kg (o ~${SCIENTIFIC_CONFIG.proteinaDefFFMBase}–3.0 g/kg FFM en magros) · Mant. ${SCIENTIFIC_CONFIG.proteinaMant} g/kg · Vol. ${SCIENTIFIC_CONFIG.proteinaVol} g/kg (Refalo, Trexler & Helms, 2025).</li>
      <li><strong>Grasas:</strong> ${Math.round(SCIENTIFIC_CONFIG.grasaPctObjetivo*100)}% kcal objetivo (piso práctico ${SCIENTIFIC_CONFIG.grasaPisoGKg} g/kg, techo ${Math.round(SCIENTIFIC_CONFIG.grasaTechoPct*100)}%).</li>
      <li><strong>Fibra:</strong> ${SCIENTIFIC_CONFIG.fibraPor1000Kcal} g por cada 1,000 kcal totales (DRI / IOM).</li>
      <li><strong>Versión de reglas:</strong> <code>v${SCIENTIFIC_CONFIG.version}</code> · Revisado: ${SCIENTIFIC_CONFIG.ultimaRevision}.</li>
    `;
  }

  // -------------------------------------------------------------------
  // 14. FORO DIDÁCTICO (Local Demo + Firestore Optional Ready)
  // -------------------------------------------------------------------
  async function initForum() {
    // Populate meal dropdown inside composer
    const mealSel = $("fc-meal");
    mealSel.innerHTML = `<option value="">Ningún plato específico</option>` +
      comidas.map(c => `<option value="${esc(c.id)}">[${esc(c.categoria)} · ${esc(c.objetivo)}] ${esc(c.nombre)}</option>`).join("");

    // Check Firebase config
    const fb = window.NUTRIMUNDI_FIREBASE;
    if (fb && fb.enabled && window.firebase && fb.config && fb.config.apiKey && !fb.config.apiKey.startsWith("TU_")) {
      try {
        if (!window.firebase.apps.length) window.firebase.initializeApp(fb.config);
        firebaseDb = window.firebase.firestore();
        firebaseMode = true;
        await loadThreadsFromFirebase();
      } catch (err) {
        console.warn("Firebase fallback to local:", err);
        firebaseMode = false;
        forumThreads = loadLocalThreads();
      }
    } else {
      forumThreads = loadLocalThreads();
    }

    updateForumStatusBar();

    // Filter & sort controls
    $("forum-type-pills").innerHTML = ["Todos", ...THREAD_TYPES].map(t =>
      `<button type="button" class="pill-btn ${t === "Todos" ? "active" : ""}" data-ft="${esc(t)}">${esc(t)}</button>`
    ).join("");
    $("forum-type-pills").querySelectorAll("[data-ft]").forEach(btn => {
      btn.addEventListener("click", () => {
        forumFilter = btn.dataset.ft;
        $("forum-type-pills").querySelectorAll("[data-ft]").forEach(b => b.classList.toggle("active", b === btn));
        renderForum();
      });
    });

    $("forum-sort").addEventListener("change", e => { forumSort = e.target.value; renderForum(); });
    $("btn-new-thread").addEventListener("click", () => openForumComposer());
    $("btn-fc-submit").addEventListener("click", submitNewThread);
    $("btn-mod-toggle").addEventListener("click", () => {
      if (isMod) {
        isMod = false;
        showToast("Modo moderador cerrado");
        renderForum();
      } else {
        openModal("mod-modal");
      }
    });
    $("btn-mod-login").addEventListener("click", () => {
      if ($("mod-pin-input").value.trim() === MOD_PIN) {
        isMod = true;
        $("mod-pin-input").value = "";
        closeModal("mod-modal");
        showToast("Modo moderador activo");
        renderForum();
      } else {
        showToast("PIN incorrecto (demo: 1234)");
      }
    });
    $("btn-fb-info").addEventListener("click", () => openModal("fb-modal"));
    $("btn-export-proposals").addEventListener("click", exportProposalsJson);

    renderForum();
  }

  function loadLocalThreads() {
    const saved = loadJSON(STORAGE_KEYS.forumThreads, null);
    if (saved && Array.isArray(saved) && saved.length) return saved;
    saveJSON(STORAGE_KEYS.forumThreads, SEED_THREADS);
    return JSON.parse(JSON.stringify(SEED_THREADS));
  }

  async function loadThreadsFromFirebase() {
    const col = window.NUTRIMUNDI_FIREBASE.collectionName || "nutrimundi_foro_hilos";
    const snap = await firebaseDb.collection(col).orderBy("createdAt", "desc").limit(100).get();
    forumThreads = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    if (!forumThreads.length) forumThreads = JSON.parse(JSON.stringify(SEED_THREADS));
  }

  async function persistThreadUpdate(thread) {
    if (firebaseMode && firebaseDb && !thread.id.startsWith("seed-")) {
      const col = window.NUTRIMUNDI_FIREBASE.collectionName || "nutrimundi_foro_hilos";
      try {
        await firebaseDb.collection(col).doc(thread.id).update({
          reactions: thread.reactions,
          replies: thread.replies,
          reports: thread.reports,
          pinned: thread.pinned,
          verified: thread.verified
        });
      } catch (e) { console.warn("Firestore update failed:", e); }
    }
    saveJSON(STORAGE_KEYS.forumThreads, forumThreads);
  }

  function updateForumStatusBar() {
    const bar = $("forum-status-bar");
    if (firebaseMode) {
      bar.classList.add("live");
      $("forum-status-text").innerHTML = "<strong>Conectado a Firebase Firestore:</strong> los aportes son públicos en tiempo real.";
    } else {
      bar.classList.remove("live");
      $("forum-status-text").innerHTML = "<strong>Modo Demo Local:</strong> los aportes se guardan en este navegador. Conecta Firebase para foro en tiempo real entre usuarios.";
    }
  }

  function openForumComposer(typePreset, mealIdPreset) {
    if (typePreset) $("fc-type").value = typePreset;
    if (mealIdPreset) $("fc-meal").value = mealIdPreset;
    else $("fc-meal").value = "";
    openModal("composer-modal");
  }

  async function submitNewThread() {
    const last = Number(localStorage.getItem(STORAGE_KEYS.lastPostAt) || 0);
    if (Date.now() - last < 10000) {
      return showToast("Espera unos segundos antes de publicar otro aporte.");
    }
    const author = $("fc-author").value.trim();
    const role = $("fc-role").value;
    const type = $("fc-type").value;
    const mealId = $("fc-meal").value;
    const title = $("fc-title").value.trim();
    const body = $("fc-body").value.trim();

    if (author.length < 2) return showToast("Escribe tu nombre o alias (mín. 2 letras).");
    if (title.length < 4) return showToast("Escribe un título corto (mín. 4 caracteres).");
    if (body.length < 8) return showToast("Cuéntanos un poco más en el mensaje.");

    const banned = ["spam", "casino", "apuesta gratis", "viagra"];
    if (banned.some(w => (title + " " + body).toLowerCase().includes(w))) {
      return showToast("El mensaje contiene términos no permitidos.");
    }

    const thread = {
      id: "th-" + Date.now(),
      author: author.slice(0, 40),
      role,
      verified: false,
      isDemoSeed: false,
      type,
      mealId,
      title: title.slice(0, 110),
      body: body.slice(0, 1500),
      createdAt: Date.now(),
      pinned: false,
      reactions: { aporte: 0, duda: 0 },
      reports: 0,
      replies: []
    };

    if (firebaseMode && firebaseDb) {
      try {
        const col = window.NUTRIMUNDI_FIREBASE.collectionName || "nutrimundi_foro_hilos";
        const ref = await firebaseDb.collection(col).add(thread);
        thread.id = ref.id;
      } catch (err) {
        console.warn("Firebase create failed, saving local:", err);
      }
    }

    forumThreads.unshift(thread);
    saveJSON(STORAGE_KEYS.forumThreads, forumThreads);
    localStorage.setItem(STORAGE_KEYS.lastPostAt, String(Date.now()));
    openRepliesSet.add(thread.id);

    $("fc-title").value = "";
    $("fc-body").value = "";
    closeModal("composer-modal");
    forumFilter = "Todos";
    $("forum-type-pills").querySelectorAll("[data-ft]").forEach(b => b.classList.toggle("active", b.dataset.ft === "Todos"));
    renderForum();
    showToast("¡Aporte publicado!");
  }

  function renderForum() {
    $("mod-bar").classList.toggle("hidden", !isMod);
    $("btn-mod-toggle").textContent = isMod ? "Salir moderador" : "Moderación";

    let list = forumThreads.filter(t => forumFilter === "Todos" || t.type === forumFilter);
    list = [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (forumSort === "utiles") {
        const sa = (a.reactions?.aporte || 0) + (a.reactions?.duda || 0);
        const sb = (b.reactions?.aporte || 0) + (b.reactions?.duda || 0);
        return sb - sa;
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    const wrap = $("forum-list");
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-state">Aún no hay hilos en esta categoría. ¡Sé el primero en aportar!</div>`;
      return;
    }

    wrap.innerHTML = list.map(t => {
      const roleLabel = t.role === "Estudiante" ? "Estudiante de Nutrición" : t.role === "Licenciado" ? "Lic. en Nutrición" : "Comunidad";
      const meal = t.mealId ? mealById[t.mealId] : null;
      const rKeyA = `${t.id}_aporte`;
      const rKeyD = `${t.id}_duda`;
      const isOpen = openRepliesSet.has(t.id);
      const replies = t.replies || [];

      return `
        <article class="thread-card ${t.pinned ? "pinned" : ""}" data-thread="${esc(t.id)}">
          <div class="thread-meta">
            ${t.pinned ? `<span class="tag-chip" style="background:var(--accent-soft);color:var(--accent);border-color:var(--accent-border);">📌 Fijado</span>` : ""}
            <strong style="color:var(--ink);">${esc(t.author)}</strong>
            <span class="role-badge ${esc(t.role)}">${esc(roleLabel)}</span>
            ${t.verified ? `<span class="verified-badge">Verificado ✓</span>` : ""}
            <span class="type-chip">${esc(t.type)}</span>
            ${t.isDemoSeed ? `<span class="tag-chip">Ejemplo inicial</span>` : ""}
            <span style="margin-left:auto;">${formatTimeAgo(t.createdAt)}</span>
          </div>
          ${meal ? `<div style="margin-bottom:7px;"><button type="button" class="meal-link-chip" data-open-meal="${esc(meal.id)}">🍽 Plato: ${esc(meal.nombre)}</button></div>` : ""}
          <h3 class="thread-title">${esc(t.title)}</h3>
          <p class="thread-body">${esc(t.body)}</p>
          <div class="thread-actions">
            <div class="react-group">
              <button type="button" class="react-btn ${myReacts[rKeyA] ? "active" : ""}" data-react="aporte" data-id="${esc(t.id)}">👍 Buen aporte <span class="tnum">${t.reactions?.aporte || 0}</span></button>
              <button type="button" class="react-btn ${myReacts[rKeyD] ? "active" : ""}" data-react="duda" data-id="${esc(t.id)}">💡 Me sacó de la duda <span class="tnum">${t.reactions?.duda || 0}</span></button>
              <button type="button" class="react-btn" data-toggle-rep="${esc(t.id)}">💬 Respuestas <span class="tnum">${replies.length}</span></button>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${isMod ? `
                <button type="button" class="btn btn-soft btn-xs" data-mod-pin="${esc(t.id)}">${t.pinned ? "Desfijar" : "Fijar"}</button>
                <button type="button" class="btn btn-secondary btn-xs" data-mod-ver="${esc(t.id)}">${t.verified ? "Quitar ✓" : "Verificar ✓"}</button>
                <button type="button" class="btn btn-danger btn-xs" data-mod-del="${esc(t.id)}">Eliminar</button>
              ` : `<button type="button" class="btn btn-secondary btn-xs" data-report="${esc(t.id)}">Reportar${t.reports ? ` (${t.reports})` : ""}</button>`}
            </div>
          </div>
          ${isOpen ? `
            <div class="replies-box">
              ${replies.length ? replies.map(r => {
                const rr = r.role === "Estudiante" ? "Estudiante de Nutrición" : r.role === "Licenciado" ? "Lic. en Nutrición" : "Comunidad";
                return `<div class="reply-item">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px;font-size:0.76rem;color:var(--muted);">
                    <strong style="color:var(--ink);">${esc(r.author)}</strong>
                    <span class="role-badge ${esc(r.role)}">${esc(rr)}</span>
                    ${r.verified ? `<span class="verified-badge">Verificado ✓</span>` : ""}
                    <span>${formatTimeAgo(r.createdAt)}</span>
                  </div>
                  <div style="color:var(--ink-2);">${esc(r.body)}</div>
                </div>`;
              }).join("") : `<p style="font-size:0.82rem;color:var(--muted);margin:0 0 8px;">Aún no hay respuestas. ¡Anímate a responder!</p>`}
              <div class="reply-form" data-reply-form="${esc(t.id)}">
                <input type="text" placeholder="Tu nombre o alias" class="rep-author" style="padding:8px 10px;border:1px solid var(--line-strong);border-radius:8px;font-size:0.83rem;">
                <select class="rep-role" style="padding:8px 10px;border:1px solid var(--line-strong);border-radius:8px;font-size:0.83rem;background:#fff;">
                  <option value="Comunidad">Comunidad</option>
                  <option value="Estudiante">Estudiante de Nutrición</option>
                  <option value="Licenciado">Lic. en Nutrición</option>
                </select>
                <textarea class="rep-body full" rows="2" placeholder="Escribe tu respuesta o aporte educativo..." style="padding:8px 10px;border:1px solid var(--line-strong);border-radius:8px;font-size:0.84rem;"></textarea>
                <button type="button" class="btn btn-primary btn-sm full" data-send-reply="${esc(t.id)}">Responder en este hilo</button>
              </div>
            </div>
          ` : ""}
        </article>
      `;
    }).join("");

    // Wire events
    wrap.querySelectorAll("[data-open-meal]").forEach(el => el.addEventListener("click", () => openRecipeModal(el.dataset.openMeal)));
    wrap.querySelectorAll("[data-react]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id, type = btn.dataset.react;
        const t = forumThreads.find(x => x.id === id);
        if (!t) return;
        const k = `${id}_${type}`;
        t.reactions = t.reactions || { aporte: 0, duda: 0 };
        if (myReacts[k]) {
          myReacts[k] = false;
          t.reactions[type] = Math.max(0, (t.reactions[type] || 0) - 1);
        } else {
          myReacts[k] = true;
          t.reactions[type] = (t.reactions[type] || 0) + 1;
        }
        saveJSON(STORAGE_KEYS.forumReactions, myReacts);
        persistThreadUpdate(t);
        renderForum();
      });
    });
    wrap.querySelectorAll("[data-toggle-rep]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.toggleRep;
        if (openRepliesSet.has(id)) openRepliesSet.delete(id);
        else openRepliesSet.add(id);
        renderForum();
      });
    });
    wrap.querySelectorAll("[data-send-reply]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.sendReply;
        const form = wrap.querySelector(`[data-reply-form="${id}"]`);
        const author = form.querySelector(".rep-author").value.trim();
        const role = form.querySelector(".rep-role").value;
        const body = form.querySelector(".rep-body").value.trim();
        if (author.length < 2 || body.length < 4) return showToast("Completa tu nombre y respuesta.");
        const t = forumThreads.find(x => x.id === id);
        if (!t) return;
        t.replies = t.replies || [];
        t.replies.push({ id: "r-" + Date.now(), author: author.slice(0, 40), role, verified: false, body: body.slice(0, 1000), createdAt: Date.now() });
        persistThreadUpdate(t);
        renderForum();
        showToast("Respuesta publicada");
      });
    });
    wrap.querySelectorAll("[data-report]").forEach(btn => {
      btn.addEventListener("click", () => {
        const t = forumThreads.find(x => x.id === btn.dataset.report);
        if (!t) return;
        t.reports = (t.reports || 0) + 1;
        persistThreadUpdate(t);
        renderForum();
        showToast("Reporte enviado a moderación");
      });
    });
    if (isMod) {
      wrap.querySelectorAll("[data-mod-pin]").forEach(btn => {
        btn.addEventListener("click", () => {
          const t = forumThreads.find(x => x.id === btn.dataset.modPin);
          if (t) { t.pinned = !t.pinned; persistThreadUpdate(t); renderForum(); }
        });
      });
      wrap.querySelectorAll("[data-mod-ver]").forEach(btn => {
        btn.addEventListener("click", () => {
          const t = forumThreads.find(x => x.id === btn.dataset.modVer);
          if (t) { t.verified = !t.verified; persistThreadUpdate(t); renderForum(); }
        });
      });
      wrap.querySelectorAll("[data-mod-del]").forEach(btn => {
        btn.addEventListener("click", () => {
          forumThreads = forumThreads.filter(x => x.id !== btn.dataset.modDel);
          saveJSON(STORAGE_KEYS.forumThreads, forumThreads);
          renderForum();
          showToast("Hilo eliminado (local)");
        });
      });
    }
  }

  function exportProposalsJson() {
    const props = forumThreads.filter(t => t.type === "Propón o agrega algo");
    const blob = new Blob([JSON.stringify(props, null, 2)], { type: "application/json;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "nutrimundi-propuestas-foro.json";
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(`${props.length} propuesta(s) exportadas`);
  }

  // -------------------------------------------------------------------
  // 15. MODALS
  // -------------------------------------------------------------------
  function openModal(id) {
    $(id).classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
  function closeModal(id) {
    $(id).classList.add("hidden");
    if (!document.querySelector(".modal-backdrop:not(.hidden)")) {
      document.body.style.overflow = "";
    }
  }

  function initModals() {
    document.querySelectorAll(".modal-backdrop").forEach(bd => {
      bd.addEventListener("click", e => {
        if (e.target === bd) closeModal(bd.id);
      });
    });
    document.querySelectorAll("[data-close-modal]").forEach(btn => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach(m => closeModal(m.id));
      }
    });
    document.querySelectorAll("[data-open-alianzas]").forEach(el => {
      el.addEventListener("click", e => {
        e.preventDefault();
        openModal("alianzas-modal");
      });
    });
    document.querySelectorAll("[data-wa-plan]").forEach(el => { el.href = WA_PLAN_URL; });
    document.querySelectorAll("[data-wa-brand]").forEach(el => { el.href = WA_BRAND_URL; });
  }

  // -------------------------------------------------------------------
  // 16. ARRANQUE
  // -------------------------------------------------------------------
  async function loadMealsData() {
    if (Array.isArray(window.NUTRIMUNDI_COMIDAS_INLINE) && window.NUTRIMUNDI_COMIDAS_INLINE.length) {
      return window.NUTRIMUNDI_COMIDAS_INLINE;
    }
    const resp = await fetch("./comidas.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  }

  async function boot() {
    // Wire nav tabs
    document.querySelectorAll(".nav-tab").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    $("brand-home-btn").addEventListener("click", () => switchTab("tab-calc"));
    initModals();

    try {
      comidas = await loadMealsData();
      mealById = {};
      comidas.forEach(c => { mealById[c.id] = c; });
    } catch (err) {
      console.error("Error cargando comidas.json:", err);
      $("meals-grid").innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
        <p style="margin:0 0 8px;font-weight:700;color:var(--danger);">No se pudo cargar comidas.json</p>
        <p style="margin:0;font-size:0.84rem;">Si abriste <code>index.html</code> directamente desde tu carpeta, usa el archivo autónomo <strong>nutrimundi.html</strong> o súbelo a Netlify Drop / Vercel.</p>
      </div>`;
      comidas = [];
    }

    initCalculator();
    initCatalog();
    initDayBuilder();
    initEquivalents();
    initScience();
    initForum();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
