/* Matiat VIP Transfer — etkileşimler (bağımlılıksız) */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var WA = "905456060647";

  /* Yıl */
  var y = document.getElementById("yil");
  if (y) y.textContent = new Date().getFullYear();

  /* Başlık arka planı */
  var top = document.getElementById("top");
  var onScroll = function () { top.classList.toggle("scrolled", window.scrollY > 24); };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Görünür olunca beliren öğeler (kademeli) */
  var reveals = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var sibs = Array.prototype.filter.call(e.target.parentElement.children, function (c) { return c.classList.contains("reveal"); });
        e.target.style.setProperty("--d", (Math.max(0, sibs.indexOf(e.target)) * 0.08) + "s");
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* İşaretçiyle 3D eğim (yalnızca masaüstü, hareket azaltılmamışsa) */
  if (finePointer && !reduce) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      var host = el.closest(".ticket-wrap") || el;
      var raf = 0, tx = 0, ty = 0;
      host.addEventListener("pointermove", function (ev) {
        var r = host.getBoundingClientRect();
        tx = ((ev.clientX - r.left) / r.width - 0.5) * 2;
        ty = ((ev.clientY - r.top) / r.height - 0.5) * 2;
        if (!raf) raf = requestAnimationFrame(function () {
          el.style.setProperty("--tx", tx.toFixed(3));
          el.style.setProperty("--ty", ty.toFixed(3));
          raf = 0;
        });
      });
      host.addEventListener("pointerleave", function () {
        el.style.setProperty("--tx", 0);
        el.style.setProperty("--ty", 0);
      });
    });
  }

  /* Yolculuk kartında varış noktası döngüsü */
  var dest = document.querySelector("[data-cycle]");
  if (dest && !reduce) {
    var list = dest.getAttribute("data-cycle").split("|"), i = 0;
    setInterval(function () {
      if (document.hidden) return;
      dest.classList.add("swap");
      setTimeout(function () {
        i = (i + 1) % list.length;
        dest.textContent = list[i];
        dest.classList.remove("swap");
      }, 350);
    }, 2600);
  }

  /* Harita düzlemi: kaydırdıkça açı değişir */
  var stage = document.querySelector(".map-stage");
  if (stage && !reduce) {
    var ticking = false, visible = false;
    var update = function () {
      var r = stage.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = (r.top + r.height / 2) / vh; // 1 = altta, 0 = üstte
      var t = Math.min(1, Math.max(0, (p - 0.25) / 0.85));
      stage.style.setProperty("--tilt", t.toFixed(3));
      ticking = false;
    };
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) update(); }).observe(stage);
    window.addEventListener("scroll", function () {
      if (visible && !ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
  }

  /* Rezervasyon formu → WhatsApp mesajı (veri saklanmaz) */
  var form = document.getElementById("rez-form");
  if (!form) return;
  var $ = function (id) { return document.getElementById(id); };
  var f = { nereden: $("nereden"), nereye: $("nereye"), tarih: $("tarih"), saat: $("saat"), yolcu: $("yolcu"), not: $("not") };
  var preview = $("onizleme");

  var today = new Date();
  var iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  f.tarih.min = iso;

  var trDate = function (v) {
    if (!v) return "";
    var p = v.split("-");
    return p[2] + "." + p[1] + "." + p[0];
  };
  var arac = function () {
    var c = form.querySelector('input[name="arac"]:checked');
    return c ? c.value : "Fark etmez";
  };
  var clean = function (s) { return String(s || "").replace(/\s+/g, " ").trim().slice(0, 300); };

  var build = function () {
    var lines = ["Merhaba Matiat VIP Transfer, rezervasyon talebim:"];
    lines.push("• Nereden: " + (clean(f.nereden.value) || "…"));
    lines.push("• Nereye: " + (clean(f.nereye.value) || "…"));
    lines.push("• Tarih: " + (trDate(f.tarih.value) || "…") + " · Saat: " + (f.saat.value || "…"));
    lines.push("• Yolcu: " + (clean(f.yolcu.value) || "…"));
    lines.push("• Araç: " + arac());
    var n = clean(f.not.value);
    if (n) lines.push("• Not: " + n);
    return lines.join("\n");
  };
  var render = function () { preview.textContent = build(); };
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  render();

  /* Yolcu sayısı düğmeleri */
  form.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = parseInt(f.yolcu.value, 10) || 1;
      v = Math.min(60, Math.max(1, v + parseInt(b.getAttribute("data-step"), 10)));
      f.yolcu.value = v;
      render();
    });
  });

  /* Rota düğmeleri formu doldurur */
  document.querySelectorAll(".route-list button").forEach(function (b) {
    b.addEventListener("click", function () {
      f.nereden.value = b.getAttribute("data-from");
      f.nereye.value = b.getAttribute("data-to");
      render();
      $("rezervasyon").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      setTimeout(function () { f.tarih.focus({ preventScroll: true }); }, reduce ? 0 : 700);
    });
  });

  var setErr = function (el, msg) {
    var e = $(el.id + "-err");
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    if (e) e.textContent = msg || "";
    if (msg) el.setAttribute("aria-describedby", el.id + "-err"); else el.removeAttribute("aria-describedby");
    return !msg;
  };

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var ok = true, first = null;
    var check = function (el, msg) { var good = setErr(el, msg); if (!good && !first) first = el; ok = ok && good; };
    check(f.nereden, clean(f.nereden.value).length < 2 ? "Kalkış noktasını yazın." : "");
    check(f.nereye, clean(f.nereye.value).length < 2 ? "Varış noktasını yazın." : "");
    check(f.tarih, !f.tarih.value ? "Tarih seçin." : (f.tarih.value < iso ? "Geçmiş bir tarih seçilemez." : ""));
    check(f.saat, !f.saat.value ? "Saat seçin." : "");
    var yv = parseInt(f.yolcu.value, 10);
    check(f.yolcu, !(yv >= 1 && yv <= 60) ? "1 ile 60 arasında bir sayı girin." : "");
    if (!ok) { first.focus(); return; }
    var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(build());
    var w = window.open(url, "_blank", "noopener");
    if (!w) window.location.href = url;
  });
})();
