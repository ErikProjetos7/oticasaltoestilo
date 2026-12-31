/* ==========================================================================
   vitrine.js — tudo que o administrador muda em Painel → Configurações:
   cores, barra de avisos, carrossel de banners, campanhas, fileiras de
   produtos e contato. Também cria a barra inferior do celular.
   Carregado ANTES do main.js.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.OTICA_CONFIG || (window.OTICA_CONFIG = {});
  var SB = window.SB;
  var CACHE = "otica_config_site";
  var inicio = false, produtos = [], timerCarrossel = null, timerAviso = null, timerContagem = null;

  var TEMAS = {
    classico: { nome: "Clássico (marinho e vermelho)", primaria: "#152941", destaque: "#ac2822", fundo: "#f6f3ee" },
    luxo: { nome: "Preto e dourado", primaria: "#151515", destaque: "#8a6420", fundo: "#f7f5f0" },
    limpo: { nome: "Branco minimalista", primaria: "#111111", destaque: "#111111", fundo: "#ffffff" },
    oceano: { nome: "Azul oceano", primaria: "#0d3b56", destaque: "#0b6e8a", fundo: "#f2f7f9" },
    rose: { nome: "Rosé", primaria: "#3d2430", destaque: "#a53d62", fundo: "#fbf5f6" }
  };
  var PADRAO = {
    tema: "classico", corDestaque: "", efeito: "nenhum", avisos: [], banners: [], campanhas: [],
    beneficios: ["Atendimento pelo WhatsApp", "Grau, sol e clipons", "Montagem das suas lentes", "Ajustes e manutenção"],
    secoes: { categorias: true, ofertas: true, novidades: true, beneficios: true },
    loja: {}
  };
  window.OticaVitrine = { TEMAS: TEMAS, PADRAO: PADRAO };

  var SUPORTE = "(71) 98475-6524";
  var SUPORTE_URL = "https://wa.me/5571984756524?text=" + encodeURIComponent("Olá! Preciso de suporte no site da ótica.");
  var TECNICO = /supabase|relation|column|schema|violates|polic|permission|JWT|PGRST|bucket|duplicate key|syntax|function|row.level|Erro \d{3}|\.sql|\.js|Failed|Invalid|Unauthorized|not found|payload|mime|undefined|null/i;
  window.OticaUI = {
    suporteUrl: SUPORTE_URL,
    botaoSuporte: '<a class="btn btn--wa" href="' + SUPORTE_URL + '" target="_blank" rel="noopener">Falar com o suporte</a>',
    amigavel: function (m) {
      m = String(m || "");
      return !m || TECNICO.test(m) ? "Não foi possível concluir. Fale com o suporte: " + SUPORTE + "." : m;
    },
    confirmar: function (pergunta, sim) {
      return new Promise(function (ok) {
        var d = document.createElement("dialog");
        d.className = "promo pergunta";
        d.setAttribute("aria-label", pergunta);
        d.innerHTML = '<div class="promo__txt"><p></p><button type="button" class="btn btn--primary" data-r="1"></button><button type="button" class="btn btn--ghost" data-r="" autofocus>Cancelar</button></div>';
        d.querySelector("p").textContent = pergunta;
        d.querySelector("[data-r]").textContent = sim || "Confirmar";
        function fim(v) { d.remove(); ok(v); }
        d.addEventListener("click", function (e) { var b = e.target.closest("[data-r]"); if (b) fim(!!b.getAttribute("data-r")); else if (e.target === d) fim(false); });
        d.addEventListener("cancel", function (e) { e.preventDefault(); fim(false); });
        document.body.appendChild(d);
        d.showModal();
      });
    }
  };
  if (document.body.classList.contains("admin")) return;

  var conf = juntar(lerCache());
  var original = { contato: copiar(CFG.contato), redes: copiar(CFG.redesSociais) };

  function copiar(o) { var r = {}; for (var k in (o || {})) r[k] = o[k]; return r; }
  function juntar(d) {
    var r = copiar(PADRAO);
    for (var k in (d || {})) if (d[k] != null) r[k] = d[k];
    return r;
  }
  function lerCache() { try { return JSON.parse(localStorage.getItem(CACHE) || "{}"); } catch (e) { return {}; } }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  // aceita só https ou páginas do próprio site (bloqueia javascript: e afins)
  function link(u) {
    u = String(u || "").trim();
    return /^https:\/\//i.test(u) || /^[\w\-]+\.html([?#].*)?$/i.test(u) ? u : "";
  }
  function cor(c) { return /^#[0-9a-f]{6}$/i.test(c || "") ? c : ""; }
  function campanhaAtiva() {
    var agora = Date.now();
    return (conf.campanhas || []).filter(function (c) {
      if (!c.ativa) return false;
      var i = c.inicio ? new Date(c.inicio + "T00:00:00").getTime() : 0;
      var f = c.fim ? new Date(c.fim + "T23:59:59").getTime() : Infinity;
      return agora >= i && agora <= f;
    })[0] || null;
  }

  /* ---------- cores e contato ---------- */
  function aplicarTema() {
    var t = TEMAS[conf.tema] || TEMAS.classico, c = campanhaAtiva();
    var destaque = cor(c && c.cor) || cor(conf.corDestaque) || t.destaque;
    var st = $("#tema-loja");
    if (!st) { st = document.createElement("style"); st.id = "tema-loja"; document.head.appendChild(st); }
    st.textContent = ":root{--red:" + destaque + ";--red-hover:color-mix(in srgb," + destaque + " 82%,#000);--navy:" + t.primaria + "}" +
      "html:not(.dark){--paper:" + t.fundo + ";--head:" + t.primaria + ";--chip-on:" + t.primaria + ";--accent-text:" + destaque +
      ";--header-bg:color-mix(in srgb," + t.fundo + " 90%,transparent)}";
  }
  function aplicarContato() {
    var l = conf.loja || {}, k = CFG.contato || (CFG.contato = {}), r = CFG.redesSociais || (CFG.redesSociais = {});
    var zap = String(l.whatsapp || "").replace(/\D/g, "");
    if (zap && zap.length <= 11) zap = "55" + zap;
    k.whatsapp = zap || original.contato.whatsapp;
    k.whatsappExibicao = zap ? l.whatsapp : original.contato.whatsappExibicao;
    ["endereco", "horario", "email"].forEach(function (c) { k[c] = l[c] || original.contato[c]; });
    r.instagram = link(l.instagram) || original.redes.instagram;
    r.facebook = link(l.facebook) || original.redes.facebook;
    CFG.loja = l;
  }

  /* ---------- barra de avisos ---------- */
  function barraAvisos() {
    var c = campanhaAtiva(), lista = (conf.avisos || []).filter(Boolean);
    if (c && c.aviso) lista = [c.aviso].concat(lista);
    var el = $("#barra-avisos");
    clearInterval(timerAviso);
    if (!lista.length) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement("div"); el.id = "barra-avisos"; el.className = "avisos";
      var h = $("#header"); h.parentNode.insertBefore(el, h);
    }
    var i = 0;
    function mostrar() { el.innerHTML = "<span>" + esc(lista[i++ % lista.length]) + "</span>"; }
    mostrar();
    if (lista.length > 1) timerAviso = setInterval(mostrar, 4500);
  }

  /* ---------- carrossel de banners (substitui o topo da página inicial) ---------- */
  function slides() {
    var s = (conf.banners || []).filter(function (b) { return b.ativo !== false && b.imagem; });
    var c = campanhaAtiva();
    if (c && c.imagem) s = [{ imagem: c.imagem, imagemCelular: c.imagemCelular, titulo: c.titulo || c.nome, texto: c.texto, botao: c.botao, link: c.link, fim: c.fim }].concat(s);
    return s;
  }
  function carrossel() {
    var hero = $(".hero"), el = $("#carrossel"), s = slides();
    clearInterval(timerCarrossel);
    if (!hero) return;
    hero.hidden = !!s.length;
    if (el) el.remove();
    if (!s.length) return;
    el = document.createElement("section");
    el.id = "carrossel"; el.className = "car container";
    el.setAttribute("aria-roledescription", "carrossel");
    el.setAttribute("aria-label", "Destaques");
    el.innerHTML = '<div class="car__trilho">' + s.map(function (b, i) {
      var l = link(b.link) || "colecao.html";
      return '<div class="car__slide" role="group" aria-label="' + (i + 1) + " de " + s.length + '">' +
        "<picture>" + (b.imagemCelular ? '<source media="(max-width:700px)" srcset="' + esc(b.imagemCelular) + '">' : "") +
        '<img src="' + esc(b.imagem) + '" alt="' + esc(b.titulo || "") + '"' + (i ? ' loading="lazy"' : "") + "></picture>" +
        '<div class="car__txt">' + (b.titulo ? "<h2>" + esc(b.titulo) + "</h2>" : "") + (b.texto ? "<p>" + esc(b.texto) + "</p>" : "") +
        '<a class="btn btn--light" href="' + esc(l) + '">' + esc(b.botao || "Ver coleção") + "</a></div></div>";
    }).join("") + "</div>" +
      (s.length > 1 ? '<button type="button" class="car__seta car__seta--e" aria-label="Banner anterior">‹</button><button type="button" class="car__seta car__seta--d" aria-label="Próximo banner">›</button>' +
        '<div class="car__pontos">' + s.map(function (_, i) { return '<button type="button" aria-label="Ir para o banner ' + (i + 1) + '"></button>'; }).join("") + "</div>" : "");
    hero.parentNode.insertBefore(el, hero);
    if (s.length < 2) return;
    var trilho = $(".car__trilho", el), pontos = $$(".car__pontos button", el), pausado = false;
    function atual() { return Math.round(trilho.scrollLeft / trilho.clientWidth) || 0; }
    function ir(i) { trilho.scrollTo({ left: ((i + s.length) % s.length) * trilho.clientWidth, behavior: "smooth" }); }
    function marcar() { pontos.forEach(function (p, i) { p.setAttribute("aria-current", String(i === atual())); }); }
    trilho.addEventListener("scroll", marcar, { passive: true });
    $(".car__seta--e", el).onclick = function () { ir(atual() - 1); };
    $(".car__seta--d", el).onclick = function () { ir(atual() + 1); };
    pontos.forEach(function (p, i) { p.onclick = function () { ir(i); }; });
    ["pointerenter", "focusin", "touchstart"].forEach(function (e) { el.addEventListener(e, function () { pausado = true; }, { passive: true }); });
    ["pointerleave", "focusout"].forEach(function (e) { el.addEventListener(e, function () { pausado = false; }); });
    marcar();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timerCarrossel = setInterval(function () { if (!pausado && !document.hidden) ir(atual() + 1); }, 5500);
    }
  }

  /* ---------- benefícios, categorias em círculo e fileiras ---------- */
  function fileira(id, titulo, sobre, lista, verMais, antes) {
    var el = $("#" + id);
    if (el) el.remove();
    if (!lista.length || !antes) return;
    el = document.createElement("section");
    el.id = id; el.className = "section fileira";
    el.innerHTML = '<div class="container"><div class="section-head section-head--row"><div><span class="eyebrow">' + sobre + "</span><h2>" + titulo + "</h2></div>" +
      '<div class="fileira__ctl"><a class="link-arrow" href="' + verMais + '">Ver todos</a>' +
      '<button type="button" class="icon-btn" data-rolar="-1" aria-label="Voltar">‹</button><button type="button" class="icon-btn" data-rolar="1" aria-label="Avançar">›</button></div></div>' +
      '<div class="fileira__trilho">' + lista.map(window.Otica.card).join("") + "</div></div>";
    antes.parentNode.insertBefore(el, antes);
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rolar]");
      if (b) { var t = $(".fileira__trilho", el); t.scrollBy({ left: Number(b.getAttribute("data-rolar")) * t.clientWidth * .85, behavior: "smooth" }); }
    });
  }
  function secoesInicio() {
    if (!inicio) return;
    var sec = conf.secoes || {}, ancora = $("#destaques"), servicos = $("#servicos"), cats = window.OTICA_CATEGORIAS || [];
    var b = $("#beneficios"); if (b) b.remove();
    var itens = (conf.beneficios || []).filter(Boolean);
    if (sec.beneficios !== false && itens.length && ancora) {
      b = document.createElement("div"); b.id = "beneficios"; b.className = "beneficios";
      b.innerHTML = '<ul class="container">' + itens.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
      var topo = $("#carrossel") || $(".hero");
      topo.parentNode.insertBefore(b, $(".hero").nextSibling);
    }
    var circ = $("#circulos"); if (circ) circ.remove();
    var com = cats.filter(function (c) { return produtos.some(function (p) { return p.categoria === c.id; }); });
    var grade = $('[data-render="categorias"]');
    if (grade) grade.closest("section").hidden = true;
    if (sec.categorias !== false && com.length && ancora) {
      circ = document.createElement("nav"); circ.id = "circulos"; circ.className = "circulos container";
      circ.setAttribute("aria-label", "Categorias");
      circ.innerHTML = com.map(function (c) {
        var capa = produtos.filter(function (p) { return p.categoria === c.id; })[0];
        return '<a href="colecao.html?cat=' + encodeURIComponent(c.id) + '"><img src="' + esc(c.capa || capa.imagem) + '" alt="" loading="lazy"><span>' + esc(c.nome) + "</span></a>";
      }).join("") + '<a href="colecao.html"><b>+</b><span>Ver tudo</span></a>';
      ancora.parentNode.insertBefore(circ, ancora);
    }
    var ofertas = produtos.filter(function (p) { return p.precoAntigo > p.preco && p.preco != null; }).slice(0, 12);
    var novos = produtos.slice().sort(function (a, z) { return String(z.criado || "").localeCompare(String(a.criado || "")); }).slice(0, 12);
    fileira("fil-ofertas", "Ofertas da semana", "Preço especial", sec.ofertas !== false ? ofertas : [], "colecao.html?ordem=ofertas", ancora);
    fileira("fil-novos", "Acabou de chegar", "Novidades", sec.novidades !== false ? novos : [], "colecao.html?ordem=novos", servicos);
    window.Otica.marcar();
  }

  /* ---------- pop-up e efeitos de campanha ---------- */
  function popup() {
    var c = campanhaAtiva();
    if (!c || !c.popup || $("dialog.promo")) return;
    var chave = "otica_popup_" + c.id, hoje = new Date().toDateString();
    try { if (localStorage.getItem(chave) === hoje) return; } catch (e) {}
    setTimeout(function () {
      if ($("dialog[open]") || $("dialog.promo")) return;
      var d = document.createElement("dialog");
      d.className = "promo";
      d.setAttribute("aria-label", c.titulo || c.nome);
      d.innerHTML = '<button type="button" class="modal__close" aria-label="Fechar" autofocus>✕</button>' +
        (c.imagem ? '<img src="' + esc(c.imagemCelular || c.imagem) + '" alt="">' : "") +
        '<div class="promo__txt"><h2>' + esc(c.titulo || c.nome) + "</h2>" + (c.texto ? "<p>" + esc(c.texto) + "</p>" : "") +
        (c.fim ? '<p class="promo__tempo" aria-live="off"></p>' : "") +
        (c.cupom ? '<button type="button" class="promo__cupom"><strong>' + esc(c.cupom) + "</strong><span>Toque para copiar e informe no WhatsApp</span></button>" : "") +
        '<a class="btn btn--primary" href="' + esc(link(c.link) || "colecao.html") + '">' + esc(c.botao || "Aproveitar") + "</a></div>";
      document.body.appendChild(d);
      function fechar() {
        clearInterval(timerContagem);
        try { localStorage.setItem(chave, hoje); } catch (e) {}
        d.remove();
      }
      d.addEventListener("click", function (e) {
        if (e.target === d || e.target.closest(".modal__close, a")) fechar();
        var cp = e.target.closest(".promo__cupom");
        if (cp && navigator.clipboard) navigator.clipboard.writeText(c.cupom).then(function () { $("span", cp).textContent = "Cupom copiado!"; });
      });
      d.addEventListener("cancel", function (e) { e.preventDefault(); fechar(); });
      if (c.fim) {
        var contar = function () {
          var s = Math.max(0, Math.floor((new Date(c.fim + "T23:59:59") - Date.now()) / 1000));
          $(".promo__tempo", d).textContent = "Termina em " + Math.floor(s / 86400) + "d " + Math.floor(s / 3600) % 24 + "h " + Math.floor(s / 60) % 60 + "min " + s % 60 + "s";
        };
        contar(); timerContagem = setInterval(contar, 1000);
      }
      if (d.showModal) d.showModal(); else d.setAttribute("open", "");
    }, 1500);
  }
  function efeito() {
    var c = campanhaAtiva(), tipo = (c && c.efeito && c.efeito !== "nenhum" ? c.efeito : conf.efeito) || "nenhum";
    var el = $("#efeito");
    if (el) el.remove();
    var simbolos = { neve: "❄", confete: "■", brilho: "✦" }[tipo];
    if (!simbolos || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el = document.createElement("div"); el.id = "efeito"; el.setAttribute("aria-hidden", "true");
    var cores = tipo === "neve" ? ["#8fbbe0"] : ["#e0a526", "#c8342c", "#2a6a94", "#2e9b5f"], h = "";
    for (var i = 0; i < 18; i++) {
      h += '<i style="left:' + (i * 137 % 100) + "%;color:" + cores[i % cores.length] + ";animation-delay:-" + (i * 1.7 % 11).toFixed(1) +
        "s;animation-duration:" + (8 + i % 6) + "s;font-size:" + (9 + i % 4 * 3) + 'px">' + simbolos + "</i>";
    }
    el.innerHTML = h;
    document.body.appendChild(el);
  }

  /* ---------- barra inferior (celular) ---------- */
  function barraInferior() {
    var pag = document.body.getAttribute("data-page");
    function ico(d) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
    var n = document.createElement("nav");
    n.className = "tabbar"; n.setAttribute("aria-label", "Atalhos");
    n.innerHTML =
      '<a href="index.html"' + (pag === "inicio" ? ' aria-current="page"' : "") + ">" + ico("M3 11l9-8 9 8M5 10v10h14V10") + "<span>Início</span></a>" +
      '<a href="colecao.html"' + (pag === "colecao" ? ' aria-current="page"' : "") + ">" + ico("M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z") + "<span>Coleção</span></a>" +
      '<button type="button" data-carrinho-abrir>' + ico("M6 3 4 7v13h16V7l-2-4zM4 7h16M16 11a4 4 0 0 1-8 0") + '<span>Carrinho</span><b class="cart-btn__n" data-carrinho-n hidden>0</b></button>' +
      (SB && SB.configurado ? '<button type="button" data-conta-abrir>' + ico("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.400 3.600-7 8-7s8 2.600 8 7") + "<span>Conta</span></button>" : "") +
      '<a href="contato.html"' + (pag === "contato" ? ' aria-current="page"' : "") + ">" + ico("M21 12a8 8 0 0 1-12 7l-5 1 1-5a8 8 0 1 1 16-3z") + "<span>Contato</span></a>";
    document.body.appendChild(n);
  }

  function pintar() {
    aplicarTema(); aplicarContato(); barraAvisos(); efeito();
    if (inicio) { carrossel(); secoesInicio(); }
    popup();
  }

  // antes do main.js: cores e contato já saem certos com o que ficou guardado
  inicio = document.body.getAttribute("data-page") === "inicio";
  aplicarTema(); aplicarContato();
  barraInferior();
  document.addEventListener("otica:produtos", function (e) { produtos = e.detail || []; secoesInicio(); });
  document.addEventListener("DOMContentLoaded", function () {
    pintar();
    if (!SB || !SB.configurado) return;
    SB.lerConfig().then(function (d) {
      var novo = JSON.stringify(d), velho = JSON.stringify(lerCache());
      try { localStorage.setItem(CACHE, novo); } catch (e) {}
      if (novo === velho) return;
      conf = juntar(d);
      pintar();
      window.Otica.aplicarDados();
    }).catch(function () {});
  });
})();
