const NOOFF_KEY = "nooff_app_v4";

const Defaults = {
  user: { name: "Linda", email: "linda@gmail.com" },
  device: {
    id: "NOOFF-IPHONE-01",
    name: "iPhone de Linda",
    mode: "normal",              // normal | recovery | recovered
    module: true,
    network: "LTE-M / NB-IoT",
    autonomyH: 96,
    batteryPct: 86,
    ping: 0,
    lastPulse: null,
    startedAt: null
  },
  events: [],
  scriptIndex: 0
};

/**
 * Secuencia lógica (lo que “pasaría”):
 * 1) alerta
 * 2) apagado / pérdida de energía principal
 * 3) módulo autónomo
 * 4) registro seguro iniciado
 * 5) enlace a red (NB-IoT/LTE-M)
 * 6) primer pulso
 * 7) movimiento
 * 8) pulsos periódicos
 * 9) señal estable
 * 10) movimiento disminuye
 * 11) detenido
 * 12) última posición estable
 * 13) paquete para autoridades disponible
 */
const Script = [
  { title:"Alerta de seguridad", meta:"Actividad inusual detectada", kind:"risk" },
  { title:"Energía principal interrumpida", meta:"Continuidad activa", kind:"power" },
  { title:"Módulo autónomo activo", meta:"Bajo consumo", kind:"module" },
  { title:"Registro seguro iniciado", meta:"Protección de datos", kind:"sec" },
  { title:"Conexión a red disponible", meta:"NB-IoT / LTE-M", kind:"net" },
  { title:"Pulso de ubicación", meta:"Actualización registrada", kind:"ping" },
  { title:"Movimiento detectado", meta:"Seguimiento en curso", kind:"motion" },
  { title:"Pulso de ubicación", meta:"Actualización registrada", kind:"ping" },
  { title:"Señal estable", meta:"Cobertura consistente", kind:"net" },
  { title:"Pulso de ubicación", meta:"Actualización registrada", kind:"ping" },
  { title:"Movimiento disminuye", meta:"Cambio de patrón", kind:"motion" },
  { title:"Dispositivo detenido", meta:"Sin movimiento", kind:"motion" },
  { title:"Posición estable", meta:"Última ubicación confirmada", kind:"ok" },
  { title:"Informe para autoridades", meta:"Paquete listo para compartir", kind:"police" }
];

function loadState(){
  const raw = localStorage.getItem(NOOFF_KEY);
  if(!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
function saveState(st){
  localStorage.setItem(NOOFF_KEY, JSON.stringify(st));
}
function seed(){
  const st = structuredClone(Defaults);
  saveState(st);
  return st;
}
function state(){
  return loadState() || seed();
}
function resetAll(){
  localStorage.removeItem(NOOFF_KEY);
}
function tstamp(){
  return Date.now();
}
function fmtTime(ms){
  const d = new Date(ms);
  return d.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
}