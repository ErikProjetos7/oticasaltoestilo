/* ==========================================================================
   admin-config.js — aba "Configurações" do painel. Tudo é salvo na tabela
   config_site (supabase/configuracoes.sql) e vale para o site na hora.
   ========================================================================== */
(function () {
  "use strict";

  var SB = window.SB, V = window.OticaVitrine;
  if (!SB || !V) return;
  var dados = null, alvo = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function ler(c) { return c.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, dados); }
  function gravar(c, v) {
    var p = c.split("."), o = dados;
    for (var i = 0; i < p.length - 1; i++) o = o[p[i]] || (o[p[i]] = {});
    o[p[p.length - 1]] = v;
  }

  /* cada campo aponta para um caminho dentro de "dados" (data-c) */
  function campo(c, rotulo, tipo, extra) {
    var v = ler(c);
    if (tipo === "check") return '<label class="adm-check"><input type="checkbox" data-c="' + c + '"' + (v ? " checked" : "") + "> " + rotulo + "</label>";
    var id = "c-" + c.replace(/\./g, "-");
    var corpo;
    if (tipo === "lista") corpo = '<textarea id="' + id + '" data-c="' + c + '" data-lista rows="4">' + esc((v || []).join("\n")) + "</textarea>";
    else if (tipo === "opcoes") corpo = '<select id="' + id + '" data-c="' + c + '">' + extra.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    else corpo = '<input id="' + id + '" type="' + (tipo || "text") + '" data-c="' + c + '" value="' + esc(v) + '"' + (extra ? ' placeholder="' + esc(extra) + '"' : "") + ">";
    return '<div class="field"><label for="' + id + '">' + rotulo + "</label>" + corpo + "</div>";
  }
  function foto(c, rotulo) {
    var v = ler(c);
    return '<div class="field"><label>' + rotulo + "</label>" + (v ? '<img class="cfg__img" src="' + esc(v) + '" alt="">' : "") +
      '<input type="file" accept="image/*" data-foto="' + c + '">' + (v ? '<button type="button" class="btn btn--ghost btn--sm" data-tirar="' + c + '">Remover imagem</button>' : "") + "</div>";
  }
  function botoes(lista, i) {
    return '<div class="crop__acoes"><button type="button" class="btn btn--ghost btn--sm" data-mover="' + lista + "." + i + '">↑ Subir</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-apagar="' + lista + "." + i + '">Excluir</button></div>';
  }
  var EFEITOS = [["nenhum", "Nenhum"], ["neve", "Neve"], ["confete", "Confete"], ["brilho", "Brilhos"]];

  function desenhar() {
    var abertos = $$("details[open]", alvo).map(function (d) { return d.id; });
    function bloco(id, titulo, html) {
      return '<details id="' + id + '"' + (abertos.indexOf(id) !== -1 ? " open" : "") + "><summary>" + titulo + "</summary><div>" + html + "</div></details>";
    }
    var banners = dados.banners.map(function (b, i) {
      var k = "banners." + i + ".";
      return '<div class="cfg__item"><strong>Banner ' + (i + 1) + "</strong>" + campo(k + "ativo", "Mostrar no site", "check") +
        '<div class="adm-grid">' + foto(k + "imagem", "Imagem do computador (larga, ex.: 1680×720)") + foto(k + "imagemCelular", "Imagem do celular (em pé, ex.: 800×1000)") +
        campo(k + "titulo", "Título") + campo(k + "texto", "Texto") + campo(k + "botao", "Texto do botão") + campo(k + "link", "Link do botão", "text", "colecao.html?cat=sol") + "</div>" + botoes("banners", i) + "</div>";
    }).join("");
    var campanhas = dados.campanhas.map(function (c, i) {
      var k = "campanhas." + i + ".";
      return '<div class="cfg__item"><strong>' + esc(c.nome || "Campanha") + "</strong>" + campo(k + "ativa", "Campanha ligada", "check") +
        '<div class="adm-grid">' + campo(k + "nome", "Nome", "text", "Ex.: Verão 2027") + campo(k + "cor", "Cor da campanha (opcional)", "text", "#c8102e") +
        campo(k + "inicio", "Começa em", "date") + campo(k + "fim", "Termina em", "date") +
        campo(k + "aviso", "Frase na barra do topo") + campo(k + "efeito", "Efeito na tela", "opcoes", EFEITOS) +
        campo(k + "titulo", "Título do banner e do pop-up") + campo(k + "texto", "Texto") +
        campo(k + "botao", "Texto do botão") + campo(k + "link", "Link", "text", "colecao.html?ordem=ofertas") +
        campo(k + "cupom", "Cupom (opcional)") + foto(k + "imagem", "Banner (computador)") + foto(k + "imagemCelular", "Banner (celular)") + "</div>" +
        campo(k + "popup", "Abrir pop-up (uma vez por dia)", "check") + botoes("campanhas", i) + "</div>";
    }).join("");
    alvo.innerHTML = '<form class="cfg" novalidate>' +
      bloco("cf-visual", "🎨 Aparência", '<div class="adm-grid">' + campo("tema", "Tema", "opcoes", Object.keys(V.TEMAS).map(function (k) { return [k, V.TEMAS[k].nome]; })) +
        campo("corDestaque", "Cor dos botões (vazio = a do tema)", "text", "#ac2822") + campo("efeito", "Efeito fixo", "opcoes", EFEITOS) + "</div>") +
      bloco("cf-banners", "🖼️ Carrossel de banners", '<p class="form-hint">Sem banners, a página inicial mostra o topo padrão.</p>' + banners +
        '<button type="button" class="btn btn--ghost" data-novo="banners">+ Novo banner</button>') +
      bloco("cf-camp", "📣 Campanhas", '<p class="form-hint">Vale a primeira campanha ligada e dentro das datas.</p>' + campanhas +
        '<button type="button" class="btn btn--ghost" data-novo="campanhas">+ Nova campanha</button>') +
      bloco("cf-inicio", "🏠 Página inicial", campo("secoes.categorias", "Categorias em círculos", "check") + campo("secoes.ofertas", "Fileira de ofertas (produtos com preço antigo)", "check") +
        campo("secoes.novidades", "Fileira de novidades", "check") + campo("secoes.beneficios", "Faixa de vantagens", "check") +
        campo("beneficios", "Vantagens (uma por linha)", "lista") + campo("avisos", "Frases da barra do topo (uma por linha)", "lista")) +
      bloco("cf-loja", "🏪 Dados da loja", '<p class="form-hint">Campo vazio mantém a informação atual do site.</p><div class="adm-grid">' +
        campo("loja.whatsapp", "WhatsApp", "tel", "(71) 98120-7331") + campo("loja.instagram", "Instagram (link completo)", "url") + campo("loja.facebook", "Facebook (link completo)", "url") +
        campo("loja.endereco", "Endereço") + campo("loja.horario", "Horário") + campo("loja.email", "E-mail", "email") +
        campo("loja.parcelas", "Mostrar parcelamento em até (vezes)", "number", "0 = não mostrar") + "</div>") +
      '<div class="cfg__salvar"><button type="submit" class="btn btn--primary">Salvar e publicar</button> <a class="btn btn--ghost" href="index.html" target="_blank" rel="noopener">Ver o site</a>' +
      '<p class="form-status" id="cfgStatus" role="status"></p></div></form>';
  }
  function status(m, ok) {
    var el = $("#cfgStatus");
    if (el) { el.textContent = ok ? m : window.OticaUI.amigavel(m); el.className = "form-status " + (ok ? "is-ok" : "is-error"); }
  }
  function reduzir(arq) {
    return new Promise(function (ok, erro) {
      var url = URL.createObjectURL(arq), img = new Image();
      img.onload = function () {
        var s = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? ok(b) : erro(new Error("Não consegui converter a imagem.")); }, "image/webp", .85);
      };
      img.onerror = function () { erro(new Error("Não consegui abrir a imagem. Use JPG, PNG ou WebP.")); };
      img.src = url;
    });
  }

  function ligar() {
    alvo.addEventListener("input", function (e) {
      var t = e.target, c = t.getAttribute("data-c");
      if (!c) return;
      gravar(c, t.type === "checkbox" ? t.checked : t.hasAttribute("data-lista") ? t.value.split("\n") : t.value);
    });
    alvo.addEventListener("change", function (e) {
      var t = e.target, c = t.getAttribute("data-foto");
      if (!c || !t.files[0]) return;
      status("Enviando imagem…", true);
      reduzir(t.files[0]).then(function (b) {
        var ext = b.type === "image/webp" ? "webp" : "png";
        return SB.enviarFoto("site/" + Date.now() + "-" + Math.random().toString(36).slice(2, 7) + "." + ext, b);
      }).then(function (url) { gravar(c, url); desenhar(); status("Imagem enviada. Toque em Salvar e publicar.", true); },
        function (err) { status(err.message, false); });
    });
    alvo.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var novo = b.getAttribute("data-novo"), ap = b.getAttribute("data-apagar"), mv = b.getAttribute("data-mover"), tirar = b.getAttribute("data-tirar");
      if (novo === "banners") dados.banners.push({ ativo: true });
      else if (novo === "campanhas") dados.campanhas.push({ id: Date.now().toString(36), ativa: true, popup: true });
      else if (ap) { window.OticaUI.confirmar("Excluir este item?", "Sim, excluir").then(function (ok) { if (!ok) return; var p = ap.split("."); dados[p[0]].splice(+p[1], 1); desenhar(); }); return; }
      else if (mv) { var m = mv.split("."), i = +m[1]; if (!i) return; var l = dados[m[0]]; l.splice(i - 1, 0, l.splice(i, 1)[0]); }
      else if (tirar) gravar(tirar, "");
      else return;
      desenhar();
    });
    alvo.addEventListener("submit", function (e) {
      e.preventDefault();
      dados.avisos = dados.avisos.map(function (s) { return s.trim(); }).filter(Boolean);
      dados.beneficios = dados.beneficios.map(function (s) { return s.trim(); }).filter(Boolean);
      status("Salvando…", true);
      SB.salvarConfig(dados).then(function () { status("Publicado! Recarregue o site para ver.", true); }, function (err) { status(err.message, false); });
    });
  }

  window.OticaAdminConfig = {
    abrir: function (el) {
      el.innerHTML = '<p class="count">Carregando…</p>';
      alvo = document.createElement("div");
      SB.lerConfig().then(function (d) {
        dados = JSON.parse(JSON.stringify(V.PADRAO));
        for (var k in d) dados[k] = d[k];
        el.innerHTML = ""; el.appendChild(alvo); ligar(); desenhar();
      }, function (err) {
        el.innerHTML = '<div class="adm-card"><p><strong>As configurações ainda não estão disponíveis.</strong></p><p>Fale com o suporte: (71) 98475-6524.</p>' + window.OticaUI.botaoSuporte + "</div>";
      });
    }
  };
})();
