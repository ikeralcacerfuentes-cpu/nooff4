(function(){
  const splash = document.getElementById("splash");
  const appEl  = document.getElementById("app");
  const view   = document.getElementById("view");
  const topTitle = document.getElementById("topTitle");
  const topSub   = document.getElementById("topSub");
  const toastEl  = document.getElementById("toast");
  const btnReset = document.getElementById("btnReset");

  const tabs = [
    { id:"tabHome", route:"#/home" },
    { id:"tabDevices", route:"#/devices" },
    { id:"tabSearch", route:"#/search" },
    { id:"tabPolice", route:"#/police" },
    { id:"tabSettings", route:"#/settings" }
  ];

  // Splash
  setTimeout(() => {
    splash.style.display = "none";
    appEl.removeAttribute("aria-hidden");
    navigate(location.hash || "#/home");
  }, 520);

  // Tabs
  document.querySelectorAll(".tab").forEach(btn => {
    btn.addEventListener("click", () => navigate(btn.getAttribute("data-route")));
  });

  btnReset.addEventListener("click", () => {
    stopLoop();
    resetAll();
    seed();
    toast("Restablecido.");
    navigate("#/home");
  });

  window.addEventListener("hashchange", () => navigate(location.hash || "#/home"));

  function setActiveTab(hash){
    tabs.forEach(t => {
      const el = document.getElementById(t.id);
      if(!el) return;
      el.classList.toggle("active", hash.startsWith(t.route));
    });
  }

  function navigate(hash){
    if(!hash.startsWith("#/")) hash = "#/home";
    history.replaceState(null, "", hash);
    setActiveTab(hash);
    render(hash);
  }

  // Toast
  let toastTimer=null;
  function toast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1400);
  }

  // Loop: más lento y con sentido (un evento cada tick)
  let loopTimer = null;
  const TICK_MS = 5200; // más lento, “respira”

  function stopLoop(){
    if(loopTimer) clearInterval(loopTimer);
    loopTimer=null;
  }

  function startLoop(){
    stopLoop();
    loopTimer = setInterval(() => {
      const st = state();
      if(st.device.mode !== "recovery") return;

      st.device.lastPulse = tstamp();

      // desgaste suave
      st.device.batteryPct = Math.max(62, st.device.batteryPct - 1);

      // añade 1 evento por tick siguiendo Script
      if(st.scriptIndex < Script.length){
        const s = Script[st.scriptIndex];
        st.events.push({ ...s, at: tstamp() });
        if(s.kind === "ping") st.device.ping += 1;
        st.scriptIndex += 1;
      } else {
        // después del guion, pings periódicos suaves
        // 1 ping cada ~3 ticks aprox (sin aleatorio brusco)
        const count = st.events.filter(e => e.kind === "ping").length;
        if(count % 3 === 0){
          st.events.push({ title:"Pulso de ubicación", meta:"Actualización registrada", kind:"ping", at:tstamp() });
          st.device.ping += 1;
        }
      }

      saveState(st);

      if(location.hash.startsWith("#/search")) render("#/search", true);
      if(location.hash.startsWith("#/devices")) render("#/devices", true);
      if(location.hash.startsWith("#/police")) render("#/police", true);
    }, TICK_MS);
  }

  // Render
  function render(hash, isTick=false){
    const st = state();

    if(hash.startsWith("#/home")){
      topTitle.textContent = "Nooff";
      topSub.textContent = "Inicio";
      view.innerHTML = homeScreen(st);
      bindHome();
    }
    else if(hash.startsWith("#/devices")){
      topTitle.textContent = "Nooff";
      topSub.textContent = "Dispositivo";
      view.innerHTML = devicesScreen(st);
      bindDevices();
    }
    else if(hash.startsWith("#/search")){
      topTitle.textContent = "Nooff";
      topSub.textContent = "Buscar";
      view.innerHTML = searchScreen(st);
      bindSearch(isTick);
    }
    else if(hash.startsWith("#/police")){
      topTitle.textContent = "Nooff";
      topSub.textContent = "Policía";
      view.innerHTML = policeScreen(st);
      bindPolice();
    }
    else if(hash.startsWith("#/settings")){
      topTitle.textContent = "Nooff";
      topSub.textContent = "Ajustes";
      view.innerHTML = settingsScreen(st);
      bindSettings();
    }
    else{
      navigate("#/home");
      return;
    }

    if(!isTick) view.classList.add("fadein");
    setTimeout(() => view.classList.remove("fadein"), 140);
  }

  // Screens
  function homeScreen(st){
    const d = st.device;
    const badge = statusBadge(d.mode);

    return `
      <section class="section card">
        <div class="row">
          <div>
            <div class="h1">Protección continua</div>
            <div class="p">Recuperación y control del dispositivo desde cualquier lugar.</div>
          </div>
          ${badge}
        </div>

        <div class="hr"></div>

        <div class="chips">
          <span class="chip ok">Privacidad</span>
          <span class="chip">Acceso universal</span>
          <span class="chip">Bajo consumo</span>
          <span class="chip">NO OFF</span>
        </div>

        <div class="row" style="margin-top:14px;">
          <button class="btn" id="goSearch">Buscar</button>
          <button class="btn btn-ghost" id="goPolice">Policía</button>
          <button class="btn btn-ghost" id="goDevice">Dispositivo</button>
        </div>

        <div class="p" style="margin-top:14px;">
          Cuenta: <strong>${escapeHtml(st.user.name)}</strong>
          · <span class="small">${escapeHtml(st.user.email)}</span>
        </div>
      </section>

      <section class="section card">
        <div class="h2">Dispositivo</div>
        <div class="device">
          <div>
            <strong>${escapeHtml(d.name)}</strong>
            <div class="p">Red: ${escapeHtml(d.network)} · Autonomía: ${d.autonomyH}h</div>
          </div>
          ${badge}
        </div>
      </section>
    `;
  }

  function devicesScreen(st){
    const d = st.device;
    const last = d.lastPulse ? fmtTime(d.lastPulse) : "—";
    const badge = statusBadge(d.mode);

    return `
      <section class="section card">
        <div class="row">
          <div>
            <div class="h1">${escapeHtml(d.name)}</div>
            <div class="p">ID: ${escapeHtml(d.id)} · Último pulso: ${last}</div>
          </div>
          ${badge}
        </div>

        <div class="hr"></div>

        <div class="chips">
          <span class="chip ok">Módulo activo</span>
          <span class="chip">${escapeHtml(d.network)}</span>
          <span class="chip">Autonomía: ${d.autonomyH}h</span>
          <span class="chip">Batería: ${d.batteryPct}%</span>
        </div>

        <div class="row" style="margin-top:14px;">
          <button class="btn" id="openSearch">Buscar</button>
          <button class="btn btn-ghost" id="openPolice">Policía</button>
          <button class="btn btn-ghost" id="renameBtn">Renombrar</button>
        </div>
      </section>

      <section class="section card">
        <div class="h2">Actividad reciente</div>
        ${timelineHTML(st.events.slice(-6))}
        <div class="row" style="margin-top:14px;">
          <button class="btn btn-ghost" id="toSearch">Ver seguimiento</button>
          <button class="btn btn-ghost" id="clearEvents">Limpiar</button>
        </div>
      </section>
    `;
  }

  function searchScreen(st){
    const d = st.device;
    const mode = d.mode;

    const badge = mode === "recovery" ? `<span class="badge live">Activo</span>` :
                  mode === "recovered" ? `<span class="badge ok">Cerrado</span>` :
                  `<span class="badge">Inactivo</span>`;

    const canActivate = mode === "normal";
    const canRecover = mode === "recovery";

    const pingTxt = `Pulso #${String(d.ping).padStart(2,"0")}`;
    const acc = 25 + Math.floor(Math.random()*45); // un poco más “realista” visualmente
    const sig = 2 + Math.floor(Math.random()*3);
    const motion = st.scriptIndex < 8 ? "En movimiento" : (st.scriptIndex < 11 ? "Disminuye" : "Sin movimiento");
    const last = d.lastPulse ? fmtTime(d.lastPulse) : "—";

    return `
      <section class="section card">
        <div class="row">
          <div>
            <div class="h1">Buscar</div>
            <div class="p">Seguimiento y registro de actividad.</div>
          </div>
          ${badge}
        </div>

        <div class="hr"></div>

        <div class="row">
          <button class="btn" id="activateBtn" ${canActivate ? "" : "disabled"}>Activar recuperación</button>
          <button class="btn btn-ghost" id="policeBtn">Policía</button>
          <button class="btn btn-danger" id="recoverBtn" ${canRecover ? "" : "disabled"}>Recuperado</button>
        </div>

        <div class="p" style="margin-top:14px;">
          Estado: <strong>${modeLabel(mode)}</strong> · Último pulso: <strong>${last}</strong>
        </div>
      </section>

      <section class="section card">
        <div class="row">
          <div class="h2">Seguimiento</div>
          <div class="chips">
            <span class="chip ok">${pingTxt}</span>
            <span class="chip">± ${acc} m</span>
            <span class="chip">Señal ${sig}/4</span>
          </div>
        </div>

        <div class="video-wrap" style="margin-top:14px;">
          <video id="routeVideo" class="video" muted playsinline loop preload="auto">
            <source src="route.mp4" type="video/mp4" />
          </video>
          <div class="hud">
            <div class="hud-top">
              <span class="hud-pill">${pingTxt}</span>
              <span class="hud-pill">± ${acc} m</span>
              <span class="hud-pill">Señal ${sig}/4</span>
            </div>
            <div class="hud-bottom">
              <span class="hud-pill">${motion}</span>
              <span class="hud-pill">Integridad: OK</span>
            </div>
          </div>
        </div>

        <div class="p" style="margin-top:12px;">Actualización periódica en modo de bajo consumo.</div>
      </section>

      <section class="section card">
        <div class="row">
          <div class="h2">Eventos</div>
          <div class="chips">
            <span class="chip">Registro seguro</span>
            <span class="chip">Bajo consumo</span>
          </div>
        </div>
        ${st.events.length ? timelineHTML(st.events.slice(-10)) : `<div class="p" style="margin-top:12px;">Sin actividad registrada.</div>`}
      </section>
    `;
  }

  function policeScreen(st){
    const d = st.device;
    const last = d.lastPulse ? fmtTime(d.lastPulse) : "—";
    const status = modeLabel(d.mode);

    const lastEvent = st.events.length ? st.events[st.events.length - 1] : null;
    const lastEventText = lastEvent ? `${lastEvent.title} · ${fmtTime(lastEvent.at)}` : "—";

    const report = buildPoliceReport(st);

    return `
      <section class="section card">
        <div class="h1">Policía</div>
        <div class="p">Datos del dispositivo para facilitar la gestión.</div>

        <div class="hr"></div>

        <div class="chips">
          <span class="chip ok">${escapeHtml(d.name)}</span>
          <span class="chip">ID: ${escapeHtml(d.id)}</span>
          <span class="chip">${status}</span>
        </div>

        <div class="hr"></div>

        <div class="p">
          Último pulso: <strong>${last}</strong><br/>
          Último evento: <strong>${escapeHtml(lastEventText)}</strong><br/>
          Total eventos: <strong>${st.events.length}</strong>
        </div>

        <div class="hr"></div>

        <div class="col">
          <button class="btn" id="copyPolice">Copiar datos</button>
          <button class="btn btn-ghost" id="sharePolice">Compartir</button>
          <button class="btn btn-ghost" id="goSearchFromPolice">Ver seguimiento</button>
        </div>

        <div class="hr"></div>

        <div class="p small" style="white-space:pre-wrap;" id="policeText">${escapeHtml(report)}</div>
      </section>
    `;
  }

  function settingsScreen(st){
    return `
      <section class="section card">
        <div class="h1">Ajustes</div>
        <div class="p">Cuenta y preferencias.</div>

        <div class="hr"></div>

        <div class="h2">Cuenta</div>
        <div class="col" style="margin-top:12px;">
          <label class="p">Nombre<br/>
            <input id="setName" value="${escapeAttr(st.user.name)}" />
          </label>
          <label class="p">Correo<br/>
            <input id="setEmail" value="${escapeAttr(st.user.email)}" />
          </label>
          <button class="btn" id="saveUser">Guardar</button>
        </div>

        <div class="hr"></div>

        <div class="h2">Dispositivo</div>
        <div class="row" style="margin-top:12px;">
          <button class="btn btn-ghost" id="renameDevice">Renombrar</button>
          <button class="btn btn-ghost" id="clearEvents">Borrar eventos</button>
          <button class="btn btn-danger" id="fullReset">Restablecer todo</button>
        </div>
      </section>
    `;
  }

  // Bindings
  function bindHome(){
    document.getElementById("goSearch")?.addEventListener("click", () => navigate("#/search"));
    document.getElementById("goPolice")?.addEventListener("click", () => navigate("#/police"));
    document.getElementById("goDevice")?.addEventListener("click", () => navigate("#/devices"));
  }

  function bindDevices(){
    document.getElementById("openSearch")?.addEventListener("click", () => navigate("#/search"));
    document.getElementById("openPolice")?.addEventListener("click", () => navigate("#/police"));
    document.getElementById("toSearch")?.addEventListener("click", () => navigate("#/search"));

    document.getElementById("clearEvents")?.addEventListener("click", () => {
      const st = state();
      st.events = [];
      st.scriptIndex = 0;
      st.device.ping = 0;
      saveState(st);
      toast("Eventos borrados.");
      render("#/devices");
    });

    document.getElementById("renameBtn")?.addEventListener("click", () => {
      const st = state();
      const name = prompt("Nuevo nombre del dispositivo:", st.device.name);
      if(name && name.trim()){
        st.device.name = name.trim();
        saveState(st);
        toast("Actualizado.");
        render("#/devices");
      }
    });
  }

  function bindSearch(isTick){
    const st = state();

    const vid = document.getElementById("routeVideo");
    if(vid && st.device.mode === "recovery" && !isTick){
      vid.play().catch(()=>{});
    }
    if(vid && st.device.mode !== "recovery"){
      vid.pause();
      vid.currentTime = 0;
    }

    document.getElementById("policeBtn")?.addEventListener("click", () => navigate("#/police"));

    document.getElementById("activateBtn")?.addEventListener("click", async () => {
      const s = state();
      if(s.device.mode !== "normal") return;

      const ok = confirm("Activar modo recuperación. ¿Continuar?");
      if(!ok) return;

      // estado
      s.device.mode = "recovery";
      s.device.startedAt = tstamp();
      s.device.ping = 0;
      s.device.lastPulse = tstamp();
      s.events = [];
      s.scriptIndex = 0;
      saveState(s);

      // primer evento inmediato (para que “arranque” con sentido)
      s.events.push({ title:"Alerta de seguridad", meta:"Actividad inusual detectada", kind:"risk", at:tstamp() });
      s.scriptIndex = 1; // ya consumimos el 1º del Script
      saveState(s);

      toast("Recuperación activada.");

      // vídeo (user gesture)
      const v = document.getElementById("routeVideo");
      if(v){
        v.currentTime = 0;
        v.muted = true;
        try{ await v.play(); }catch{}
      }

      startLoop();
      render("#/search");
    });

    document.getElementById("recoverBtn")?.addEventListener("click", () => {
      const s = state();
      if(s.device.mode !== "recovery") return;

      const ok = confirm("Marcar como recuperado. ¿Continuar?");
      if(!ok) return;

      stopLoop();

      s.device.mode = "recovered";
      s.events.push({ title:"Dispositivo recuperado", meta:"Estado cerrado", kind:"ok", at:tstamp() });
      saveState(s);

      toast("Cerrado.");
      render("#/devices");
    });
  }

  function bindPolice(){
    const st = state();
    const text = buildPoliceReport(st);

    document.getElementById("goSearchFromPolice")?.addEventListener("click", () => navigate("#/search"));

    document.getElementById("copyPolice")?.addEventListener("click", async () => {
      try{
        await navigator.clipboard.writeText(text);
        toast("Copiado.");
      }catch{
        toast("No se pudo copiar.");
      }
    });

    document.getElementById("sharePolice")?.addEventListener("click", async () => {
      try{
        if(navigator.share){
          await navigator.share({ title:"Nooff", text });
          toast("Compartido.");
        }else{
          await navigator.clipboard.writeText(text);
          toast("Copiado.");
        }
      }catch{
        toast("No se pudo compartir.");
      }
    });
  }

  function bindSettings(){
    document.getElementById("saveUser")?.addEventListener("click", () => {
      const st = state();
      const n = document.getElementById("setName").value.trim() || "Linda";
      const e = document.getElementById("setEmail").value.trim() || "linda@gmail.com";
      st.user.name = n;
      st.user.email = e;
      saveState(st);
      toast("Guardado.");
    });

    document.getElementById("renameDevice")?.addEventListener("click", () => {
      const st = state();
      const name = prompt("Nuevo nombre del dispositivo:", st.device.name);
      if(name && name.trim()){
        st.device.name = name.trim();
        saveState(st);
        toast("Actualizado.");
      }
    });

    document.getElementById("clearEvents")?.addEventListener("click", () => {
      const st = state();
      st.events = [];
      st.scriptIndex = 0;
      st.device.ping = 0;
      saveState(st);
      toast("Borrado.");
    });

    document.getElementById("fullReset")?.addEventListener("click", () => {
      const ok = confirm("Restablecer todo. ¿Continuar?");
      if(!ok) return;
      stopLoop(); resetAll(); seed();
      toast("Restablecido.");
      navigate("#/home");
    });
  }

  // Helpers
  function modeLabel(mode){
    if(mode === "recovery") return "Recuperación";
    if(mode === "recovered") return "Recuperado";
    return "Normal";
  }

  function statusBadge(mode){
    if(mode === "recovery") return `<span class="badge live">Recuperación</span>`;
    if(mode === "recovered") return `<span class="badge ok">Recuperado</span>`;
    return `<span class="badge">Normal</span>`;
  }

  function timelineHTML(events){
    if(!events || !events.length){
      return `<div class="p" style="margin-top:12px;">Sin eventos.</div>`;
    }
    const items = events.slice().reverse().map(ev => `
      <div class="event">
        <div class="dot"></div>
        <div>
          <div class="ev-title">${escapeHtml(ev.title)}</div>
          <div class="ev-meta">${escapeHtml(ev.meta)} · ${fmtTime(ev.at)}</div>
        </div>
      </div>
    `).join("");
    return `<div class="timeline">${items}</div>`;
  }

  function buildPoliceReport(st){
    const d = st.device;
    const lastPulse = d.lastPulse ? fmtTime(d.lastPulse) : "—";
    const status = modeLabel(d.mode);

    // “Última ubicación” textual (sin mapas, pero coherente)
    // En tu show, el vídeo ya “es” la ubicación; aquí damos una frase neutra.
    const lastKnown = st.events.findLast ? (st.events.findLast(e => e.title === "Posición estable") || null) : null;

    const lastEvent = st.events.length ? st.events[st.events.length - 1] : null;

    const lines = [];
    lines.push("NOOFF — DATOS DEL DISPOSITIVO");
    lines.push("");
    lines.push(`Propietaria: ${st.user.name}`);
    lines.push(`Contacto: ${st.user.email}`);
    lines.push("");
    lines.push(`Dispositivo: ${d.name}`);
    lines.push(`ID: ${d.id}`);
    lines.push(`Estado: ${status}`);
    lines.push(`Red: ${d.network}`);
    lines.push(`Último pulso: ${lastPulse}`);
    lines.push(`Eventos registrados: ${st.events.length}`);
    lines.push("");

    if(lastEvent){
      lines.push(`Último evento: ${lastEvent.title} (${fmtTime(lastEvent.at)})`);
      lines.push("");
    }

    lines.push("Registro de eventos (reciente):");
    const recent = st.events.slice(-8);
    recent.forEach(ev => lines.push(`- ${fmtTime(ev.at)} · ${ev.title} — ${ev.meta}`));

    return lines.join("\n");
  }

  function escapeHtml(s){
    return String(s ?? "")
      .replaceAll("&","&amp;")
      .replaceAll("<","&lt;")
      .replaceAll(">","&gt;")
      .replaceAll('"',"&quot;")
      .replaceAll("'","&#039;");
  }
  function escapeAttr(s){ return escapeHtml(s).replaceAll("\n"," "); }

  // Resume loop if needed
  const st0 = state();
  if(st0.device.mode === "recovery"){
    startLoop();
  }
})();