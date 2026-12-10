import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

app.registerExtension({
    name: "Comfy.ComfyPeek",
    setup() {
        if (document.getElementById("comfy-peek-preview")) return;
        const overlay = document.createElement("img");
        overlay.id = "comfy-peek-preview";
        Object.assign(overlay.style, {
            position: "fixed", top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: "auto", height: "auto",
            maxWidth: "94vw", maxHeight: "94vh",
            objectFit: "contain", zIndex: "2147483647",
            pointerEvents: "none", background: "#181818",
            boxShadow: "0 12px 40px rgba(0,0,0,.85)",
            borderRadius: "6px", display: "none"
        });
        const dim = document.createElement("div");
        Object.assign(dim.style,{position:"fixed",inset:"0",background:"black",opacity:"0.5",pointerEvents:"none",display:"none",zIndex:"2147483646"});
        document.body.append(dim,overlay);
        const infoBox=document.createElement("aside");
        Object.assign(infoBox.style,{position:"fixed",right:"2vw",top:"3vh",width:"min(340px,30vw)",maxHeight:"94vh",boxSizing:"border-box",overflow:"auto",padding:"16px",background:"#202024f5",color:"#eee",border:"1px solid #555",borderRadius:"10px",font:"14px/1.5 system-ui",whiteSpace:"pre-wrap",overflowWrap:"anywhere",zIndex:"2147483647",pointerEvents:"none",display:"none"});
        document.body.append(infoBox);
        let infoSource="",infoToken=0, infoMode=false, resumeView=null, resumedPreview=false;
        const infoHeader=document.createElement("header"), infoClose=document.createElement("button"), infoContent=document.createElement("div");
        infoHeader.textContent="Image information"; Object.assign(infoHeader.style,{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:"19px",fontWeight:"650",color:"#a8d8bb",marginBottom:"12px"});
        infoClose.textContent="×";infoClose.title="Return to image (I)"; Object.assign(infoClose.style,{background:"#35383b",color:"#eee",border:"1px solid #555",borderRadius:"6px",fontSize:"20px",cursor:"pointer"});infoHeader.append(infoClose);infoBox.append(infoHeader,infoContent);
        Object.assign(infoBox.style,{pointerEvents:"auto",overscrollBehavior:"contain",whiteSpace:"normal",font:"15px/1.5 system-ui"});
        function infoCards(parts){infoContent.replaceChildren();for(const part of parts){const card=document.createElement("section"),split=part.indexOf("\n"),head=document.createElement("div"),body=document.createElement("div");Object.assign(card.style,{background:"#2b2d31",border:"1px solid #3b3e43",borderRadius:"8px",padding:"11px",marginBottom:"9px"});head.textContent=split<0?"":part.slice(0,split);head.style.color="#a8d8bb";head.style.fontWeight="600";body.textContent=split<0?part:part.slice(split+1);body.style.whiteSpace="pre-wrap";body.style.userSelect="text";if(head.textContent)card.append(head);card.append(body);infoContent.append(card);}}
        function layoutInfo(){const portrait=overlay.naturalHeight>overlay.naturalWidth && innerWidth>=650;Object.assign(overlay.style,{left:portrait?"33%":"50%",top:portrait?"50%":"27%",maxWidth:portrait?"62vw":"94vw",maxHeight:portrait?"94vh":"49vh"});Object.assign(infoBox.style,{left:portrait?"auto":"50%",right:portrait?"2vw":"auto",top:portrait?"3vh":"54vh",width:portrait?"32vw":"min(850px,94vw)",maxHeight:portrait?"94vh":"43vh",transform:portrait?"none":"translateX(-50%)"});}
        function toggleInfo(){if(infoMode){closeInfo();return;}if(!visible())return;resumeView={zoom,scale,panX,panY};resumedPreview=false;zoom=false;if(frame)cancelAnimationFrame(frame);frame=0;overlay.style.pointerEvents="none";overlay.style.willChange="auto";resetView();infoMode=true;layoutInfo();showInfo();}
        function closeInfo(){
            if(!infoMode)return;
            const previous=resumeView;infoMode=false;resumeView=null;infoToken++;infoSource="";infoBox.style.display="none";
            Object.assign(overlay.style,{top:"50%",left:"50%",maxWidth:"94vw",maxHeight:"94vh",pointerEvents:"none",cursor:"",willChange:"auto"});
            resetView();
            if(previous?.zoom){enterZoom();scale=previous.scale;panX=previous.panX;panY=previous.panY;renderTransform();}
            else {resumedPreview=true;}
        }
        infoClose.onclick=()=>closeInfo();for(const type of ["pointerdown","pointerup","mousedown","mouseup","click","wheel"])infoBox.addEventListener(type,e=>e.stopPropagation());window.addEventListener("resize",()=>{if(infoMode)layoutInfo();});
        async function showInfo(){
            if(!infoMode||!visible()){infoBox.style.display="none";return;}
            infoBox.style.display="block";
            if(infoSource===source)return;
            infoSource=source;infoBox.scrollTop=0;const token=++infoToken;const url=source;
            const w=overlay.naturalWidth,h=overlay.naturalHeight;
            const heading=`Dimensions\n${w} × ${h} px  ·  ${(w*h/1e6).toFixed(2)} MP`;
            infoCards([heading,"Loading metadata…"]);
            try {const r=await fetch(url);if(!r.ok)throw Error(r.status);const blob=await r.blob();const meta=await readPng(blob);if(token!==infoToken)return;
                const parts=[heading,`File size / format\n${(blob.size/1048576).toFixed(2)} MiB · ${blob.type||"Unknown format"}`];
                const u=new URL(url,location.href);const name=u.searchParams.get("filename");if(name)parts.push("Filename\n"+name);
                if(meta.parameters)parts.push("Generation parameters\n"+meta.parameters);
                if(meta.prompt){try{const graph=JSON.parse(meta.prompt);const texts=[];for(const n of Object.values(graph)){for(const [k,v] of Object.entries(n?.inputs||{})){if(typeof v==="string"&&/^(text|prompt|positive|negative|text_g|text_l)$/i.test(k)&&v.trim())texts.push(`${n._meta?.title||n.class_type||"Node"} · ${k}\n${v}`);}}if(texts.length)parts.push(...texts);else parts.push("Embedded prompt graph (no direct text fields)");}catch{parts.push("Prompt\n"+meta.prompt);}}
                if(!meta.prompt&&!meta.parameters)parts.push("No supported embedded prompt metadata found.");
                infoCards(parts);
            }catch(e){if(token===infoToken)infoCards([heading,"Metadata unavailable."]);}
        }
        async function readPng(blob){const a=new Uint8Array(await blob.arrayBuffer()), d=new DataView(a.buffer), out={};if(a.length<8||d.getUint32(0)!==0x89504e47)return out;const dec=new TextDecoder();for(let i=8;i+12<=a.length;){const n=d.getUint32(i);if(n>a.length-i-12)break;const t=dec.decode(a.subarray(i+4,i+8)), b=a.subarray(i+8,i+8+n), z=b.indexOf(0);if(z>=0&&["tEXt","iTXt","zTXt"].includes(t)){const k=dec.decode(b.subarray(0,z));if(["prompt","parameters"].includes(k)){let v=b.subarray(z+1),compressed=false;if(t==="zTXt"){compressed=true;v=v.subarray(1);}if(t==="iTXt"){compressed=v[0]===1;v=v.subarray(2);for(let j=0;j<2;j++){const end=v.indexOf(0);if(end<0)break;v=v.subarray(end+1);}}try{if(compressed)v=new Uint8Array(await new Response(new Blob([v]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());out[k]=dec.decode(v);}catch{}}}i+=12+n;}return out;}
        const defaults = { enabled: true, shortcut: "Alt", hover: true, dim: true, opacity: 0.5, sensitivity: 1.6, bypass: "Control" };
        let prefs = {...defaults}; let saveTimer, revision=0;
        try { Object.assign(prefs, JSON.parse((localStorage.getItem("comfy-peek-settings") ?? localStorage.getItem("comfy-imagus-settings-v3")) || "{}")); } catch (_) {}
        delete prefs.info;
        if (String(prefs.shortcut).toLowerCase() === "z" || prefs.shortcut===prefs.bypass) prefs.shortcut = prefs.bypass==="Alt"?"Shift":"Alt";
        let mouse = null, source = "", warned = false, zoom = false, scale = 1, blocked = "", capturing = false;
        const held = new Set();
        let panelOpen = false;
        let rotation = 0, flipX = 1, flipY = 1, panX = 0, panY = 0;
        const commands = new Set(["s","h","v","q","e","o","z","i"]); let captureTarget="shortcut";
        let baseW=0,baseH=0,frame=0;
        function schedulePan(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(zoom&&mouse)panTo(mouse.x,mouse.y);});}
        function enterZoom(){if(!visible()||zoom||infoMode)return;resumedPreview=false;zoom=true;infoBox.style.display="none";overlay.style.left="50%";overlay.style.maxWidth="94vw";baseW=overlay.offsetWidth;baseH=overlay.offsetHeight;overlay.style.willChange="transform";resetView();overlay.style.pointerEvents="auto";overlay.style.cursor="zoom-in";}
        window.addEventListener("resize",()=>{if(zoom){baseW=overlay.offsetWidth;baseH=overlay.offsetHeight;schedulePan();}});
        function renderTransform() {
            overlay.style.transform = `translate(-50%, -50%) translate(${panX}px, ${panY}px) scale(${scale}) rotate(${rotation}deg) scale(${flipX}, ${flipY})`;
        }
        function resetView(all = false) {
            scale = 1; panX = panY = 0;
            if(all) { rotation = 0; flipX = flipY = 1; }
            renderTransform();
        }
        function panTo(x,y) {
            const sideways = Math.abs(rotation % 180) === 90;
            const w = (sideways ? baseH : baseW) * scale;
            const h = (sideways ? baseW : baseH) * scale;
            panX = (1 - 2 * Math.max(0,Math.min(1,0.5+(x / innerWidth-0.5)*prefs.sensitivity))) * Math.max(0,(w-innerWidth)/2);
            panY = (1 - 2 * Math.max(0,Math.min(1,0.5+(y / innerHeight-0.5)*prefs.sensitivity))) * Math.max(0,(h-innerHeight)/2);
            renderTransform();
        }
        const active = () => prefs.enabled && !panelOpen && !held.has(prefs.bypass) && (prefs.hover || held.has(prefs.shortcut));
        const visible = () => overlay.style.display === "block";
        const hide = () => { overlay.style.display = "none"; dim.style.display="none"; infoBox.style.display="none"; };
        function cancel(suppress = true) {
            if (suppress) blocked = source;
            infoMode=false;resumeView=null;resumedPreview=false;infoSource="";infoToken++;overlay.style.top="50%";overlay.style.left="50%";overlay.style.maxWidth="94vw";overlay.style.maxHeight="94vh";zoom = false; if(frame)cancelAnimationFrame(frame);frame=0;overlay.style.willChange="auto"; hide(); resetView(true);
            overlay.style.cursor = "";
            overlay.style.pointerEvents = "none";
        }
        function savePrefs() { revision++; try { localStorage.setItem("comfy-peek-settings", JSON.stringify(prefs)); } catch (_) {} clearTimeout(saveTimer); saveTimer=setTimeout(()=>api.fetchApi("/comfypeek/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(prefs)}).then(r=>{if(!r.ok)throw Error(r.status)}).catch(e=>console.warn("[ComfyPeek] Settings file save failed",e)),250); }
        const host = document.createElement("div");
        host.id = "comfy-peek-controls";
        Object.assign(host.style, {position:"fixed",right:"18px",bottom:"70px",zIndex:"2147483647",display:"block",visibility:"visible",pointerEvents:"auto"});
        document.body.appendChild(host);
        const root = host.attachShadow({mode:"open"});
        root.innerHTML = `<style>
          :host{font:13px system-ui;color:#eee} button,input{font:inherit} button{cursor:pointer;color:#eee;background:#303034;border:1px solid #555;border-radius:6px;padding:6px 10px} button:hover{background:#45454a} #gear{width:32px;height:32px;padding:0;opacity:.85;background:#222;display:grid;place-items:center;margin-left:auto;border-radius:5px;cursor:pointer} #gear:hover,#gear:focus{opacity:1;background:#45454a} #panel{width:270px;box-sizing:border-box;background:#202024;border:1px solid #555;border-radius:10px;padding:14px;margin-bottom:8px;box-shadow:0 8px 30px #0008} #panel[hidden]{display:none} header{display:flex;align-items:center;justify-content:space-between;font-weight:600;margin-bottom:12px} label,.line{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0} .help{color:#aaa;cursor:help;border:1px solid #666;border-radius:50%;font-size:10px;width:14px;height:14px;display:inline-grid;place-items:center;margin-left:4px} small{display:block;color:#aaa;line-height:1.5} input{accent-color:#999} #shortcut{max-width:130px;overflow:hidden;text-overflow:ellipsis} #hint{min-height:16px;margin-top:8px} button:disabled{opacity:.38;cursor:not-allowed;pointer-events:none} #shortcutWrap{display:inline-block} #shortcutWrap.locked{cursor:not-allowed} #helpPanel[hidden]{display:none} #helpPanel{border-top:1px solid #444;margin-top:10px;padding-top:10px} #helpToggle{border-radius:50%;padding:0;width:24px;height:24px} header span{display:flex;gap:6px;align-items:center} header{font-size:17px;color:#e7f4ff} header .brand{gap:5px;justify-content:flex-start} header .version{font-size:11px;color:#8ed5fa} #panel{width:300px} .sectionTitle{font-size:14px;color:#82cfff;font-weight:650;margin-top:14px} input{accent-color:#9bc9a8} #hint{color:#f2c879} #helpPanel b{font-size:14px;color:#82cfff} #helpPanel{color:#d1d5db;line-height:1.75} #opacity{width:120px} #reset{color:#b9ddf8} .help{color:#8dc9ee;border-color:#50758c}
         :host{font:16px system-ui} #panel{width:340px;max-height:calc(100vh - 125px);overflow:auto} header{font-size:22px} header .version{font-size:13px} .sectionTitle,#helpPanel b{font-size:18px} small{font-size:14px} .help{font-size:12px;width:17px;height:17px} #helpPanel{font-size:16px;border:0;margin:0;padding:0} #settingsBody[hidden],#back[hidden]{display:none} #sensitivity{width:120px}
        input[type=checkbox]{accent-color:#a0cbaa;width:19px;height:19px} .group{background:#292b30;border:1px solid #393c42;border-radius:9px;padding:10px 12px;margin:10px 0}.group .sectionTitle{margin-top:0;color:#a8d8bb} #gear.on{color:#a8d8bb;border-color:#708f79} #gear:not(.on){color:#aaa} #hint:empty{display:none} #reset{margin-top:8px} #bypass{max-width:130px} #panel{width:min(365px,calc(100vw - 40px))}
        
        [hidden]{display:none!important} #helpToggle{display:grid;place-items:center;box-sizing:border-box;width:28px;height:28px;flex:none;padding:0;line-height:1} #helpToggle svg{display:block} .help{box-sizing:border-box;line-height:1;padding:0;vertical-align:middle;display:inline-grid;place-items:center} #master{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #3d4540;background:#292e2c;border-radius:9px;padding:10px 12px;margin:8px 0 12px} #master.off{background:#30292a;border-color:#503b3e} #master strong{display:block;font-size:16px} #powerState{font-size:13px;color:#a8d8bb} #master.off #powerState{color:#d8a0a0} #enabled{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;padding:0;flex:none;color:#a8d8bb;background:#35473d;border-color:#6d967b;box-shadow:0 0 10px #a8d8bb25} #enabled[aria-pressed="false"]{color:#e2a0a0;background:#493436;border-color:#96686b;box-shadow:0 0 10px #e2a0a025} #enabled:hover{filter:brightness(1.12)} #settingsBody.disabled{opacity:.38;filter:grayscale(1);pointer-events:none;user-select:none} #settingsBody{transition:opacity .15s}
        </style><section id="panel" hidden><header><button id="back" hidden title="Back to settings">←</button><span class="brand">ComfyPeek <small class="version">1.5</small></span> <span><button id="helpToggle" title="Show controls" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><path d="M12 18h.01"/></svg></button><button id="close" title="Close settings">×</button></span></header>
        <div id="master"><div><strong>ComfyPeek power</strong><small id="powerState">Enabled</small></div><button id="enabled" type="button" aria-label="Toggle ComfyPeek power" aria-pressed="true" title="Turn ComfyPeek on or off"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v9M6.3 6.3a8 8 0 1 0 11.4 0"/></svg></button></div><div id="settingsBody"><div class="group"><div class="sectionTitle">General</div>
        <label><span>Hover only <span class="help" title="Show previews without holding a shortcut key.">?</span></span><input id="hover" type="checkbox"></label>
        <div class="line"><span>Shortcut <span class="help" title="Click the key button, then press a new single key or modifier. Escape cancels recording. H, V, Q, E, O, S, I and Z are reserved for image controls.">?</span></span><span id="shortcutWrap"><button id="shortcut"></button></span></div>
        <div class="line"><span>Temporary bypass <span class="help" title="Hold this key to temporarily disable previews and use node controls.">?</span></span><button id="bypass"></button></div></div><div class="group"><div class="sectionTitle">Appearance</div><label><span>Dim background <span class="help" title="Darken the workspace behind the preview.">?</span></span><input id="dim" type="checkbox"></label><label><span>Opacity <small id="opacityValue"></small></span><input id="opacity" type="range" min="0" max="1" step="0.05" title="Background darkness"></label></div><div class="group"><div class="sectionTitle">Zoom</div><label><span>Pan sensitivity <small id="sensitivityValue"></small></span><input id="sensitivity" type="range" min="0.5" max="3" step="0.1" title="Higher values reach image edges with less mouse movement"></label></div><small id="hint"></small><button id="reset" title="Restore defaults">Reset defaults</button></div><small id="helpPanel" hidden><b>Preview controls</b><br>Hover: preview (hold shortcut if required)<br>Left click / Z: enter zoom mode<br>Right click: reset zoom and position<br>Scroll: zoom in / out<br>Move mouse: pan automatically in zoom mode<br>H / V: flip horizontally / vertically<br>Q / E: rotate left / right by 90°<br>S: save original image<br>O: open original in new tab (browsers only)<br>Esc, other keys or left/middle click: exit zoom<br>I: open / close image information (zoom disabled)<br>Scroll over information to read it; I or X returns to the image; Esc dismisses the preview.<br>Hold temporary bypass (Ctrl by default) to disable previews.<br>Save and Open use the unmodified original.</small></section>
        <button id="gear" title="ComfyPeek settings" aria-label="ComfyPeek settings"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="13" height="13" rx="1.5"/><path d="M3 8l10 8-5 .7-2.5 4L3 8z" fill="#222"/></svg></button>`;
        const $ = id => root.getElementById(id);
        function refresh() { $("gear").classList.toggle("on",prefs.enabled); $("bypass").textContent=capturing&&captureTarget==="bypass"?"Press a key…":prefs.bypass==="Control"?"Ctrl":prefs.bypass===" "?"Space":prefs.bypass; $("sensitivity").value=prefs.sensitivity; $("sensitivityValue").textContent=Number(prefs.sensitivity).toFixed(1)+"×"; $("dim").checked=prefs.dim; $("opacity").value=prefs.opacity; $("opacity").disabled=!prefs.dim; $("opacityValue").textContent=Math.round(prefs.opacity*100)+"%"; dim.style.opacity=String(prefs.opacity); $("enabled").setAttribute("aria-pressed",String(prefs.enabled));$("powerState").textContent=prefs.enabled?"Enabled":"Disabled";$("master").classList.toggle("off",!prefs.enabled);$("settingsBody").classList.toggle("disabled",!prefs.enabled);$("settingsBody").inert=!prefs.enabled; $("hover").checked=prefs.hover; $("shortcut").textContent=capturing&&captureTarget==="shortcut"?"Press a key…":prefs.shortcut === " " ? "Space" : prefs.shortcut; $("shortcut").disabled=prefs.hover || !prefs.enabled; $("shortcutWrap").classList.toggle("locked",$("shortcut").disabled); $("shortcutWrap").title=prefs.hover?"Disable Hover only to change the shortcut.":!prefs.enabled?"Enable preview first.":"Click to record a shortcut."; }
        function helpPage(on){$("settingsBody").hidden=on;$("master").hidden=on;$("helpToggle").setAttribute("aria-expanded",String(on));$("helpPanel").hidden=!on;$("back").hidden=!on;$("helpToggle").hidden=on;capturing=false;refresh();} function openPanel(open) { helpPage(false); panelOpen=open; $("panel").hidden=!open; capturing=false; held.clear(); blocked=""; cancel(false); refresh(); }
        $("dim").onchange=()=>{prefs.dim=$("dim").checked;savePrefs();refresh();}; $("opacity").oninput=()=>{prefs.opacity=Number($("opacity").value);savePrefs();refresh();};
        $("gear").onclick=()=>openPanel(!panelOpen); $("close").onclick=()=>openPanel(false);
        $("enabled").onclick=()=>{prefs.enabled=!prefs.enabled;capturing=false;if(!prefs.enabled)cancel(false);savePrefs();refresh();};
        $("hover").onchange=()=>{prefs.hover=$("hover").checked;capturing=false;$("hint").textContent="";savePrefs();refresh();};
        $("shortcutWrap").onclick=()=>{if($("shortcut").disabled)$("hint").textContent=$("shortcutWrap").title;};
        $("helpToggle").onclick=()=>helpPage(true); $("back").onclick=()=>helpPage(false); $("bypass").onclick=()=>{captureTarget="bypass";capturing=true;$("hint").textContent="Press the temporary bypass key.";refresh();}; $("sensitivity").oninput=()=>{prefs.sensitivity=Number($("sensitivity").value);savePrefs();refresh();};
        $("shortcut").onclick=()=>{captureTarget="shortcut";capturing=true;$("hint").textContent="Press the new shortcut key.";refresh();};
        $("reset").onclick=()=>{prefs={...defaults};capturing=false;savePrefs();refresh();$("hint").textContent="Defaults restored.";};
        refresh();
        api.fetchApi("/comfypeek/settings").then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(data=>{if(revision)return;if(data.settings){prefs={...defaults,...data.settings};if(prefs.shortcut===prefs.bypass)prefs.shortcut=prefs.bypass==="Alt"?"Shift":"Alt";refresh();}else savePrefs();}).catch(e=>console.warn("[ComfyPeek] Settings file unavailable; using browser fallback",e));
        for(const type of ["pointerdown","pointerup","click","wheel"]) host.addEventListener(type,e=>e.stopPropagation());
        function fullUrl(src) {
            if (!src) return "";
            try {
                const u = new URL(src, location.href);
                if (/\/view\/?$/.test(u.pathname) && u.searchParams.has("filename")) {
                    for (const key of ["preview", "channel", "width", "height"]) u.searchParams.delete(key);
                    return u.href;
                }
            } catch (_) {}
            return src;
        }
        function show(src) {
            if (!src) return hide();
            src = fullUrl(src);
            if (source !== src) {
                infoSource="";infoToken++;
                hide();
                source = src;
                resetView(true);
                overlay.src = src;
            }
            if (overlay.complete && overlay.naturalWidth && active()) {overlay.style.display = "block";dim.style.display=prefs.dim?"block":"none";overlay.style.left="50%";overlay.style.maxWidth="94vw";}
        }
        overlay.onload = () => { if (active() && !zoom) update(); };
        overlay.onerror = hide;
        function pickDomImage(el, x, y) {
            if (!(el instanceof Element)) return "";
            // Vue previews and image widgets may use an HTML image or an overlay on it.
            // Only the exposed image may trigger a preview; never search behind UI.
            const candidates = [el];
            for (const item of candidates) {
                if (!(item instanceof HTMLImageElement) || item === overlay) continue;
                if (el.closest("button,input,select,textarea,[role=button]")) return "";
                const ir=item.getBoundingClientRect(); const fit=getComputedStyle(item).objectFit; if(fit==="contain"||fit==="scale-down"){const f=Math.min(ir.width/item.naturalWidth,ir.height/item.naturalHeight,fit==="scale-down"?1:Infinity),w=item.naturalWidth*f,h=item.naturalHeight*f;if(x<ir.left+(ir.width-w)/2||x>ir.right-(ir.width-w)/2||y<ir.top+(ir.height-h)/2||y>ir.bottom-(ir.height-h)/2)continue;}
                if (!item.naturalWidth || item.naturalWidth < 64 || item.naturalHeight < 64) continue;
                const src = item.currentSrc || item.src;
                if (!src) continue;
                if (src.startsWith("blob:") || src.startsWith("data:image/") || /\/view(?:\?|\/|$)/.test(src) || /\/api\/.*(?:image|preview|asset)/i.test(src)) return src;
            }
            return "";
        }
        const drawnImages=new WeakMap();let hookedContext=null;
        function hookCanvas(){const surface=app.canvas?.canvas;const ctx=surface?.getContext?.("2d");if(!ctx||ctx===hookedContext)return;hookedContext=ctx;const original=ctx.drawImage;ctx.drawImage=function(img,...args){if(img instanceof HTMLImageElement&&args.length>=2){try{const r=surface.getBoundingClientRect(),m=this.getTransform(),a=args.length===8?args.slice(4):args.length===4?args:[args[0],args[1],img.naturalWidth,img.naturalHeight];const x=(m.a*a[0]+m.c*a[1]+m.e)*r.width/surface.width+r.left,y=(m.b*a[0]+m.d*a[1]+m.f)*r.height/surface.height+r.top;drawnImages.set(img,{surface,x,y,w:Math.abs(m.a*a[2])*r.width/surface.width,h:Math.abs(m.d*a[3])*r.height/surface.height});}catch{}}return original.call(this,img,...args);};}
        hookCanvas();
        function pickCanvasImage(x, y, el) {
            hookCanvas();
            const canvas = app.canvas;
            const surface = canvas?.canvas;
            const graph = canvas?.graph || app.graph;
            if (!surface || !graph || !(el instanceof Element)) return "";
            const rect = surface.getBoundingClientRect();
            if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return "";
            // Avoid selecting a graph node behind a sidebar or modal.
            if (el !== surface) return "";
            let pos;
            if (typeof canvas.convertEventToCanvasOffset === "function") {
                pos = canvas.convertEventToCanvasOffset({ clientX: x, clientY: y, target: surface });
            } else if (canvas.ds) {
                pos = [(x - rect.left) / canvas.ds.scale - canvas.ds.offset[0], (y - rect.top) / canvas.ds.scale - canvas.ds.offset[1]];
            }
            if (!pos) return "";
            const node = graph.getNodeOnPos?.(pos[0], pos[1], graph._nodes);
            if (!node) return "";
            const lx=pos[0]-node.pos[0],ly=pos[1]-node.pos[1];
            const imgs=node.imgs||[];
            const inside=(r)=>r&&lx>=r[0]&&ly>=r[1]&&lx<=r[0]+r[2]&&ly<=r[1]+r[3];
            const fit=(r,img,cap=Infinity)=>{if(!img?.naturalWidth||!r)return null;const f=Math.min(r[2]/img.naturalWidth,r[3]/img.naturalHeight,cap),w=img.naturalWidth*f,h=img.naturalHeight*f;return [r[0]+(r[2]-w)/2,r[1]+(r[3]-h)/2,w,h];};
            if(node.imageIndex==null&&node.imageRects?.length){for(let i=0;i<node.imageRects.length;i++){if(inside(fit(node.imageRects[i],imgs[i])))return imgs[i]?.src||"";}return "";}
            const index=node.imageIndex??0,img=imgs[index];
            const widget=node.widgets?.find(w=>/image.*preview|preview.*image|canvas_image/i.test(w.name||""));
            if(widget&&img){const y=widget.y??widget.last_y;const h=widget.computedHeight??widget.height??(node.size[1]-y);if(Number.isFinite(y)&&Number.isFinite(h)&&inside(fit([0,y,node.size[0],Math.max(0,h-15)],img,1)))return img.src;}
            // Older canvas preview widgets: only use a recorded actual image draw, never the whole node.
            const drawn=drawnImages.get(img);if(drawn&&drawn.surface===surface&&x>=drawn.x&&x<=drawn.x+drawn.w&&y>=drawn.y&&y<=drawn.y+drawn.h)return img.src;
            return "";
        }
        function obstructed(el) {
            if (!(el instanceof Element)) return true;
            if (el === host || host.contains(el)) return true;
            if (el.closest('dialog,[role="dialog"],[role="menu"],[role="listbox"],[role="complementary"],aside,nav,.litecontextmenu,.litemenubar,.p-dialog,.p-popover,.p-menu,.p-overlaypanel,.p-drawer,.comfy-menu,.comfy-sidebar,.side-bar-panel')) return true;
            // A visible modal blocks even the exposed parts of the graph.
            return Array.from(document.querySelectorAll('dialog[open],[aria-modal="true"]')).some(modal => {
                const style=getComputedStyle(modal);
                return modal.getClientRects().length>0 && style.visibility!=="hidden" && style.display!=="none" && style.opacity!=="0";
            });
        }
        function update() {
            if (zoom || infoMode || resumedPreview) return;
            if (!active() || !mouse) { blocked=""; return hide(); }
            try {
                const {x,y}=mouse;
                const el=document.elementFromPoint(x,y);
                if (obstructed(el)) return hide();
                const src=pickDomImage(el,x,y)||pickCanvasImage(x,y,el);
                const full=fullUrl(src);
                if (blocked && blocked===full) return hide();
                blocked="";
                if(src) show(src); else hide();
            } catch(err) { hide(); if(!warned){warned=true;console.warn("[ComfyPeek] Preview lookup failed",err);} }
        }
        function stop(e){e.preventDefault();e.stopImmediatePropagation();}
        function key(e){return e.key.length===1?e.key.toLowerCase():e.key;}
        function typing(e){return e.composedPath().some(el=>el instanceof Element && (el.matches("input,textarea,select")||el.isContentEditable));}
        async function saveImage() {
            const url=source;
            let name="image.png";
            try {const u=new URL(url,location.href);name=u.searchParams.get("filename")||decodeURIComponent(u.pathname.split("/").pop())||name;}catch(_){}
            if(!/\.[a-z0-9]{2,5}$/i.test(name))name="image.png";
            // Open the native picker before awaiting fetch, while user activation is available.
            try {
                if(typeof window.showSaveFilePicker==="function") {
                    const handle=await window.showSaveFilePicker({suggestedName:name});
                    const response=await fetch(url);if(!response.ok)throw new Error("Image fetch failed");
                    const stream=await handle.createWritable();await stream.write(await response.blob());await stream.close();return;
                }
            } catch(err){if(err.name==="AbortError")return;console.warn("[ComfyPeek] Native picker unavailable",err);}
            try {const response=await fetch(url);if(!response.ok)throw new Error("Image fetch failed");const blob=await response.blob();const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);}catch(err){console.error("[ComfyPeek] Save failed",err);}
        }
        window.addEventListener("pointermove",e=>{mouse={x:e.clientX,y:e.clientY};if(infoMode){return;}resumedPreview=false;if(zoom){schedulePan();}else{if(e.altKey)held.add("Alt");else held.delete("Alt");if(e.ctrlKey)held.add("Control");else held.delete("Control");if(e.shiftKey)held.add("Shift");else held.delete("Shift");if(e.metaKey)held.add("Meta");else held.delete("Meta");update();}},true);
        window.addEventListener("keydown",e=>{
            const k=key(e);
            if(capturing){stop(e);if(k!=="Escape"&&!commands.has(k)&&k!==prefs[captureTarget==="shortcut"?"bypass":"shortcut"]){prefs[captureTarget]=k;savePrefs();$("hint").textContent="Shortcut updated.";}else{$("hint").textContent=commands.has(k)?"That key is reserved for image controls.":"Shortcut unchanged (or already assigned).";}capturing=false;refresh();return;}
            if(panelOpen)return;
            if(k===prefs.bypass){held.add(k);if(visible())cancel(false);blocked="";return;}
            if(infoMode){if(k==="Escape"||k==="i"){stop(e);if(!e.repeat){if(k==="i")closeInfo();else cancel();}}else if(k==="PageDown"||k==="PageUp"){stop(e);infoBox.scrollTop+=(k==="PageDown"?1:-1)*infoBox.clientHeight*.8;}return;}
            if(!zoom && !infoMode && mouse && obstructed(document.elementFromPoint(mouse.x,mouse.y))){resumedPreview=false;hide();}
            if(typing(e))return;
            if(resumedPreview&&k==="Escape"){stop(e);cancel();return;}
            if(visible() && infoMode && !zoom && (k==="PageDown"||k==="PageUp")){stop(e);infoBox.scrollTop+=(k==="PageDown"?1:-1)*infoBox.clientHeight*.8;return;}
            if(visible() && commands.has(k) && (!e.ctrlKey || prefs.shortcut==="Control") && (!e.metaKey || prefs.shortcut==="Meta")){
                stop(e); if(e.repeat)return;
                if(k==="i"){toggleInfo();return;}
                if(k==="z"){if(!zoom)enterZoom();return;}
                if(k==="s")saveImage();
                if(k==="o")window.open(source,"_blank","noopener,noreferrer");
                if(k==="h")flipX *= -1;
                if(k==="v")flipY *= -1;
                if(k==="q")rotation -= 90;
                if(k==="e")rotation += 90;
                if(zoom && mouse)schedulePan();else renderTransform();
                return;
            }
            if(zoom){stop(e);cancel();return;}
            if(k===prefs.shortcut && !prefs.hover && prefs.enabled){ e.preventDefault(); held.add(k); if(!e.repeat)blocked=""; update(); return; }
            if(k==="Alt" && prefs.hover && visible()) e.preventDefault();
            
            held.add(k);
        },true);
        window.addEventListener("keyup",e=>{const k=key(e); if(k==="Alt" && prefs.enabled && (!prefs.hover || visible())) e.preventDefault(); held.delete(k);if(!zoom&&!infoMode)update();},true);
        let swallowClick=false, suppressContextUntil=0;
        function handlePress(e){
            if(e.composedPath().includes(host)||e.composedPath().includes(infoBox)){swallowClick=false;return;}
            if(swallowClick && e.type==="mousedown"){stop(e);return;}
            swallowClick=false;
            if(infoMode){stop(e);swallowClick=true;if(e.button===2)suppressContextUntil=performance.now()+1500;closeInfo();return;}
            if(!zoom && !infoMode && !resumedPreview){
                mouse={x:e.clientX,y:e.clientY};
                update();
            }
            if(visible()&&e.button===2&&!zoom){stop(e);swallowClick=true;suppressContextUntil=performance.now()+1500;return;}
            if(zoom){stop(e);swallowClick=true;if(e.button===2){suppressContextUntil=performance.now()+1500;if(frame)cancelAnimationFrame(frame);frame=0;resetView();}else cancel();return;}
            if(e.button===0&&!panelOpen){
                // Recheck the current hover target before ComfyUI handles selection.
                mouse={x:e.clientX,y:e.clientY};
                if(!visible()){if(e.altKey)held.add("Alt");if(e.ctrlKey)held.add("Control");if(e.shiftKey)held.add("Shift");if(e.metaKey)held.add("Meta");update();}
                if(visible()){stop(e);swallowClick=true;enterZoom();}
            }
        }
        window.addEventListener("pointerdown",handlePress,true);
        window.addEventListener("mousedown",handlePress,true);
        for(const event of ["pointerup","mouseup","click","auxclick"]){window.addEventListener(event,e=>{if(swallowClick){stop(e);if(event==="click"||event==="auxclick")swallowClick=false;}},true);}
        window.addEventListener("contextmenu",e=>{if(!zoom&&!infoMode&&obstructed(document.elementFromPoint(e.clientX,e.clientY))){resumedPreview=false;hide();}if(visible()||zoom||infoMode||performance.now()<suppressContextUntil){stop(e);swallowClick=false;}},true);
        window.addEventListener("wheel",e=>{if(infoMode){if(!e.composedPath().includes(infoBox)){stop(e);}return;}if(!zoom)return;stop(e);scale=Math.max(.25,Math.min(12,scale*Math.exp(-e.deltaY*.0015)));mouse={x:e.clientX,y:e.clientY};schedulePan();}, {capture:true,passive:false});
        window.addEventListener("blur",()=>{held.clear();cancel(false);});
        document.addEventListener("visibilitychange",()=>{if(document.hidden){held.clear();cancel(false);}});
        document.documentElement.addEventListener("pointerleave",()=>{mouse=null;resumedPreview=false;if(!zoom&&!infoMode)hide();});
        const uiObserver=new MutationObserver(records=>{
            if(!visible()||zoom||infoMode||!mouse)return;
            const external=records.some(({target})=>target!==overlay&&target!==dim&&target!==infoBox&&!infoBox.contains(target)&&target!==host&&!host.contains(target));
            if(external && obstructed(document.elementFromPoint(mouse.x,mouse.y))){resumedPreview=false;hide();}
            else if(external && !resumedPreview) update();
        });
        uiObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class","style","hidden","open","aria-modal"]});
        console.info("[ComfyPeek] Version 1.5 loaded (hover-only default).");
    }
});
