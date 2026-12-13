/* ==========================================================================
   Glenn Tchamagam — Portfolio · main.js (vanilla, sans dépendance)
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Thème clair / sombre ---------- */
  function storeTheme(value) {
    try { localStorage.setItem("theme", value); } catch (e) { /* stockage indisponible */ }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    var toggle = document.querySelector(".theme-toggle");
    if (toggle) {
      var label = theme === "dark" ? "Activer le thème clair" : "Activer le thème sombre";
      toggle.setAttribute("aria-label", label);
      toggle.setAttribute("title", label);
    }
  }

  function initTheme() {
    applyTheme(root.getAttribute("data-theme") === "light" ? "light" : "dark");
    var toggle = document.querySelector(".theme-toggle");
    if (!toggle) return;
    toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      applyTheme(next);
      storeTheme(next);
    });
  }

  /* ---------- Navbar compacte + bouton retour en haut ---------- */
  function initScrollUi() {
    var nav = document.querySelector(".site-nav");
    var toTop = document.querySelector(".to-top");
    var ticking = false;

    function update() {
      var y = window.scrollY || window.pageYOffset;
      if (nav) nav.classList.toggle("is-scrolled", y > 24);
      if (toTop) toTop.classList.toggle("is-visible", y > 600);
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();

    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      });
    }

    // Ferme le menu mobile après un clic sur un lien
    var collapseEl = document.getElementById("mainNav");
    if (collapseEl && window.bootstrap) {
      collapseEl.querySelectorAll(".nav-link").forEach(function (link) {
        link.addEventListener("click", function () {
          if (collapseEl.classList.contains("show")) {
            window.bootstrap.Collapse.getOrCreateInstance(collapseEl).hide();
          }
        });
      });
    }
  }

  /* ---------- Titre en effet de frappe ---------- */
  function initTyped() {
    var el = document.querySelector("[data-typed]");
    if (!el) return;
    var words = el.getAttribute("data-typed").split("|");
    var target = el.querySelector(".typed-text");
    if (!target || !words.length) return;

    if (reduceMotion) {
      target.textContent = words.join(" · ");
      return;
    }

    var w = 0, i = 0, deleting = false;
    function tick() {
      var word = words[w];
      i += deleting ? -1 : 1;
      target.textContent = word.slice(0, i);
      var delay = deleting ? 45 : 85;
      if (!deleting && i === word.length) { delay = 1600; deleting = true; }
      else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
      window.setTimeout(tick, delay);
    }
    tick();
  }

  /* ---------- Compteurs animés ---------- */
  function animateCount(el) {
    var end = parseInt(el.getAttribute("data-count"), 10) || 0;
    var numEl = el.querySelector(".num") || el;
    if (reduceMotion || end === 0) { numEl.textContent = end; return; }
    var duration = 1200, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      numEl.textContent = Math.round(end * eased);
      if (p < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  /* ---------- Apparition au scroll ---------- */
  function initObservers() {
    var reveals = document.querySelectorAll(".reveal");
    var counters = document.querySelectorAll("[data-count]");

    if (!("IntersectionObserver" in window) || reduceMotion) {
      reveals.forEach(function (el) { el.classList.add("is-visible"); });
      counters.forEach(animateCount);
      return;
    }

    var revealObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { revealObs.observe(el); });

    var countObs = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { countObs.observe(el); });
  }

  /* ---------- Formulaire de contact (Netlify Forms, amélioration progressive) ---------- */
  function initContactForm() {
    var form = document.getElementById("contactForm");
    if (!form || !window.fetch || !window.URLSearchParams || !window.FormData) return;

    var status = document.getElementById("formStatus");
    var statusIcon = status ? status.querySelector("i") : null;
    var statusText = status ? status.querySelector("p") : null;
    var button = form.querySelector('button[type="submit"]');
    var buttonLabel = button ? button.innerHTML : "";

    // Le JS prend le relais de la validation native (messages personnalisés)
    form.setAttribute("novalidate", "");

    var rules = {
      name: function (v) { return v.trim().length >= 2 ? "" : "Indiquez votre nom (2 caractères minimum)."; },
      email: function (v) {
        if (!v.trim()) return "Indiquez votre adresse e-mail.";
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Cette adresse e-mail ne semble pas valide.";
      },
      phone: function (v) {
        if (!v.trim()) return "";
        return /^[+\d][\d\s().-]{6,}$/.test(v.trim()) ? "" : "Ce numéro de téléphone ne semble pas valide.";
      },
      message: function (v) { return v.trim().length >= 10 ? "" : "Votre message doit contenir au moins 10 caractères."; }
    };

    function setError(field, msg) {
      var err = document.getElementById(field.id + "-error");
      field.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) err.textContent = msg;
    }

    function validateField(field) {
      var rule = rules[field.name];
      if (!rule) return true;
      var msg = rule(field.value);
      setError(field, msg);
      return !msg;
    }

    Object.keys(rules).forEach(function (name) {
      var field = form.elements[name];
      if (!field) return;
      field.addEventListener("blur", function () { if (field.value) validateField(field); });
      field.addEventListener("input", function () {
        if (field.getAttribute("aria-invalid") === "true") validateField(field);
      });
    });

    function showStatus(type, message) {
      if (!status) return;
      status.classList.remove("is-success", "is-error");
      status.classList.add("is-visible", type === "success" ? "is-success" : "is-error");
      if (statusIcon) statusIcon.className = type === "success" ? "bi bi-check-circle-fill" : "bi bi-exclamation-triangle-fill";
      if (statusText) statusText.textContent = message;
      status.focus();
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var firstInvalid = null;
      Object.keys(rules).forEach(function (name) {
        var field = form.elements[name];
        if (field && !validateField(field) && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      if (button) {
        button.disabled = true;
        button.textContent = "Envoi…";
      }

      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString()
      })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          form.reset();
          Object.keys(rules).forEach(function (name) {
            if (form.elements[name]) setError(form.elements[name], "");
          });
          showStatus("success", "Merci, votre message a bien été envoyé. Je vous réponds dans les plus brefs délais.");
        })
        .catch(function () {
          showStatus("error", "L'envoi a échoué. Réessayez dans un instant ou écrivez-moi directement à glennwouagam@gmail.com.");
        })
        .then(function () {
          if (button) {
            button.disabled = false;
            button.innerHTML = buttonLabel;
          }
        });
    });
  }

  /* ---------- Certifications : bouton « Voir le certificat » et ordre ----------
     Chaque certification porte data-cert-url. Si l'URL est renseignée (http/https),
     le bouton est ajouté s'il manque ; les certifications avec lien passent en premier. */
  function initCertifications() {
    document.querySelectorAll(".cert-list").forEach(function (list) {
      var withLink = [];
      var withoutLink = [];
      list.querySelectorAll(".cert").forEach(function (item) {
        var url = (item.getAttribute("data-cert-url") || "").trim();
        if (!/^https?:\/\//i.test(url)) { withoutLink.push(item); return; }
        if (!item.querySelector(".cert-link")) {
          var a = document.createElement("a");
          a.className = "cert-link";
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener";
          a.innerHTML = 'Voir le certificat <i class="bi bi-arrow-up-right" aria-hidden="true"></i><span class="visually-hidden-x"> (nouvel onglet)</span>';
          (item.querySelector(":scope > div") || item).appendChild(a);
        }
        withLink.push(item);
      });
      withLink.concat(withoutLink).forEach(function (item) { list.appendChild(item); });
    });
  }

  function init() {
    initTheme();
    initScrollUi();
    initTyped();
    initCertifications();
    initObservers();
    initContactForm();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
