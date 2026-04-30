/* ═══════════════════════════════════════════════════════════════
   CESTAS AMOR — script.js
   • Scroll reveal animations
   • Countdown timer (Dia das Mães)
   • FAQ accordion
   • Checkout modal + upsell
   • Vexopay PIX integration
   • PIX status polling
═══════════════════════════════════════════════════════════════ */

"use strict";

/* ─── State ─── */
const state = {
  currentPrice:   49.99,
  currentProduct: "Cesta Básica Dia das Mães",
  currentTier:    "basica",        // basica | premium | luxo
  transactionId:  null,
  pollingTimer:   null,
  pixCountdown:   null,
};

/* ─── Tier upgrade map ─── */
const UPGRADES = {
  basica:  { toTier: "premium", label: "Upgrade para Premium!", desc: "Adicione mais amor por apenas +R$60,00", nextPrice: 109.99, nextName: "Cesta Premium Dia das Mães" },
  premium: { toTier: "luxo",    label: "Upgrade para Luxo 👑!",  desc: "A experiência máxima por apenas +R$80,00", nextPrice: 189.99, nextName: "Cesta Luxo Dia das Mães"    },
  luxo:    null,
};

/* ══════════════════════════════════════════════
   1. SCROLL REVEAL
══════════════════════════════════════════════ */
function initReveal() {
  const els = document.querySelectorAll(".reveal, .reveal-right");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  els.forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════
   2. COUNTDOWN — Dia das Mães (2º domingo de maio 2026)
══════════════════════════════════════════════ */
function getDiasDasMaes() {
  // 2nd Sunday of May of the current or next year
  const now = new Date();
  let year  = now.getFullYear();

  function secondSunday(y) {
    const may1 = new Date(y, 4, 1); // May 1
    const day  = may1.getDay();     // 0=Sun
    const firstSun = day === 0 ? 1 : 8 - day;
    return new Date(y, 4, firstSun + 7, 8, 0, 0); // 8:00 AM
  }

  let target = secondSunday(year);
  if (target < now) target = secondSunday(year + 1);
  return target;
}

function initCountdown() {
  const target = getDiasDasMaes();
  const days   = document.getElementById("cd-days");
  const hours  = document.getElementById("cd-hours");
  const mins   = document.getElementById("cd-mins");
  const secs   = document.getElementById("cd-secs");

  function tick() {
    const diff = target - Date.now();
    if (diff <= 0) {
      days.textContent = hours.textContent = mins.textContent = secs.textContent = "00";
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000)  / 60000);
    const s = Math.floor((diff % 60000)    / 1000);

    days.textContent  = String(d).padStart(2, "0");
    hours.textContent = String(h).padStart(2, "0");
    mins.textContent  = String(m).padStart(2, "0");
    secs.textContent  = String(s).padStart(2, "0");
  }

  tick();
  setInterval(tick, 1000);
}

/* ══════════════════════════════════════════════
   3. FAQ ACCORDION
══════════════════════════════════════════════ */
function toggleFaq(btn) {
  const item = btn.closest(".faq-item");
  const isOpen = item.classList.contains("open");

  // close all
  document.querySelectorAll(".faq-item.open").forEach(i => i.classList.remove("open"));

  // open clicked (if it wasn't open)
  if (!isOpen) item.classList.add("open");
}

/* ══════════════════════════════════════════════
   4. CHECKOUT MODAL
══════════════════════════════════════════════ */
function openCheckout(price, productName) {
  state.currentPrice   = parseFloat(price);
  state.currentProduct = productName;

  // detect tier from price
  if (price <= 50)       state.currentTier = "basica";
  else if (price <= 110) state.currentTier = "premium";
  else                   state.currentTier = "luxo";

  // reset to step 1
  showStep("step1");

  // fill modal info
  document.getElementById("modal-produto-nome").textContent = productName;
  updatePriceDisplay();
  setupUpsell();

  // clear previous form errors
  hideError();

  // show overlay
  const overlay = document.getElementById("modalOverlay");
  overlay.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeCheckout() {
  const overlay = document.getElementById("modalOverlay");
  overlay.classList.remove("active");
  document.body.style.overflow = "";

  // stop polling & timers
  clearInterval(state.pollingTimer);
  clearInterval(state.pixCountdown);
  state.transactionId = null;
}

function closeModal(event) {
  if (event.target === document.getElementById("modalOverlay")) closeCheckout();
}

function showStep(stepId) {
  document.querySelectorAll(".modal-step").forEach(s => s.style.display = "none");
  document.getElementById(stepId).style.display = "block";
}

function updatePriceDisplay() {
  const formatted = "R$" + state.currentPrice.toFixed(2).replace(".", ",");
  document.getElementById("modal-preco-display").textContent = formatted;
  document.getElementById("modal-produto-nome").textContent  = state.currentProduct;
}

function setupUpsell() {
  const upgrade = UPGRADES[state.currentTier];
  const upsellEl = document.getElementById("modalUpsell");

  if (!upgrade) {
    upsellEl.style.display = "none";
    return;
  }

  upsellEl.style.display = "block";
  document.getElementById("upsellTitle").textContent = upgrade.label;
  document.getElementById("upsellDesc").textContent  = upgrade.desc;
}

function applyUpsell() {
  const upgrade = UPGRADES[state.currentTier];
  if (!upgrade) return;

  state.currentPrice   = upgrade.nextPrice;
  state.currentProduct = upgrade.nextName;
  state.currentTier    = upgrade.toTier;

  updatePriceDisplay();
  setupUpsell();

  // brief flash effect
  const priceEl = document.getElementById("modal-preco-display");
  priceEl.style.color = "var(--gold)";
  setTimeout(() => priceEl.style.color = "", 600);
}

/* ══════════════════════════════════════════════
   5. FORM VALIDATION
══════════════════════════════════════════════ */
function validateForm() {
  const name  = document.getElementById("payerName").value.trim();
  const doc   = document.getElementById("payerDoc").value.replace(/\D/g, "");
  const phone = document.getElementById("payerPhone").value.replace(/\D/g, "");

  if (!name || name.split(" ").length < 2)
    return showError("Por favor, insira seu nome completo.");
  if (doc.length !== 11)
    return showError("CPF inválido. Insira 11 dígitos.");
  if (phone.length < 10)
    return showError("WhatsApp inválido. Insira pelo menos 10 dígitos.");

  return { name, doc, phone };
}

function showError(msg) {
  const el = document.getElementById("formError");
  el.textContent = msg;
  el.style.display = "block";
  return null;
}

function hideError() {
  document.getElementById("formError").style.display = "none";
}

/* ══════════════════════════════════════════════
   6. PIX — GERAR COBRANÇA
══════════════════════════════════════════════ */
async function gerarPix() {
  hideError();

  const form = validateForm();
  if (!form) return;

  const btn = document.getElementById("btnGerarPix");
  btn.disabled = true;
  btn.innerHTML = '<div style="display:inline-block;width:16px;height:16px;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:spin 1s linear infinite;margin-right:.5rem;"></div> Gerando PIX...';

  try {
    const response = await fetch(`${CONFIG.VEXOPAY_BASE_URL}/pix-create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "ci": CONFIG.VEXOPAY_CI,
        "cs": CONFIG.VEXOPAY_CS,
      },
      body: JSON.stringify({
        amount:        state.currentPrice,
        payerName:     form.name,
        payerDocument: form.doc,
        description:   state.currentProduct,
      }),
    });

    const data = await response.json();

    if (!data.success) throw new Error(data.message || "Erro ao gerar PIX");

    const pix = data.data;
    state.transactionId = pix.transactionId;

    // Fill QR Code
    document.getElementById("qrCodeImg").src    = pix.qrCodeBase64 || pix.qrCodeUrl;
    document.getElementById("pixCopyCode").textContent = pix.copyPaste;

    // Start expiration countdown (30 min)
    startPixTimer(CONFIG.PIX_EXPIRATION_MINUTES * 60);

    // Go to step 2
    showStep("step2");

    // Start polling
    startPolling(pix.transactionId);

  } catch (err) {
    console.error("PIX Error:", err);
    showError("Não foi possível gerar o PIX. Verifique as credenciais e tente novamente.");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-brands fa-pix"></i> Gerar PIX';
  }
}

/* ─── PIX Countdown Timer ─── */
function startPixTimer(totalSeconds) {
  clearInterval(state.pixCountdown);
  const el = document.getElementById("pixTimer");
  let remaining = totalSeconds;

  function tick() {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    el.textContent = `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
    if (remaining <= 0) {
      clearInterval(state.pixCountdown);
      el.textContent = "Expirado";
      el.style.color = "var(--rose-dark)";
    }
    remaining--;
  }

  tick();
  state.pixCountdown = setInterval(tick, 1000);
}

/* ══════════════════════════════════════════════
   7. PIX — POLLING DE STATUS
══════════════════════════════════════════════ */
function startPolling(transactionId) {
  clearInterval(state.pollingTimer);
  // Poll every 4 seconds
  state.pollingTimer = setInterval(() => checkPixStatus(transactionId), 4000);
}

async function checkPixStatus(transactionId) {
  try {
    const response = await fetch(
      `${CONFIG.VEXOPAY_BASE_URL}/pix-status?transactionId=${transactionId}`,
      {
        headers: {
          "ci": CONFIG.VEXOPAY_CI,
          "cs": CONFIG.VEXOPAY_CS,
        },
      }
    );

    const data = await response.json();

    if (!data.success) return;

    const status = data.data.status;

    if (status === "paid") {
      clearInterval(state.pollingTimer);
      clearInterval(state.pixCountdown);
      onPaymentConfirmed(data.data);
    } else if (status === "expired" || status === "cancelled") {
      clearInterval(state.pollingTimer);
      showPaymentFailed(status);
    }

  } catch (err) {
    console.error("Polling error:", err);
  }
}

function onPaymentConfirmed(paymentData) {
  // Fire confetti
  launchConfetti();

  // Show step 3
  showStep("step3");

  // Optionally open WhatsApp with order details
  const msg = encodeURIComponent(
    `✅ Pagamento confirmado!\n\nPedido: ${state.currentProduct}\nValor: R$${state.currentPrice.toFixed(2).replace(".",",")}\nID: ${paymentData.transactionId}\n\nOlá, gostaria de confirmar meu endereço de entrega!`
  );
  setTimeout(() => {
    window.open(`https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${msg}`, "_blank");
  }, 1800);
}

function showPaymentFailed(reason) {
  const statusEl = document.getElementById("pixStatus");
  statusEl.innerHTML = `<span style="color:var(--rose-dark);">❌ PIX ${reason === "expired" ? "expirado" : "cancelado"}. Volte ao início para gerar um novo.</span>`;
}

/* ══════════════════════════════════════════════
   8. COPY PIX CODE
══════════════════════════════════════════════ */
function copyPixCode() {
  const code = document.getElementById("pixCopyCode").textContent;
  navigator.clipboard.writeText(code).then(() => {
    const btn = document.querySelector(".btn-copy");
    const original = btn.innerHTML;
    btn.innerHTML = "✅ Copiado!";
    btn.style.background = "#2a9d5c";
    setTimeout(() => {
      btn.innerHTML = original;
      btn.style.background = "";
    }, 2200);
  });
}

/* ══════════════════════════════════════════════
   9. CONFETTI (CSS particles)
══════════════════════════════════════════════ */
function launchConfetti() {
  const colors = ["#C0446A","#E8829B","#C9963A","#E8C178","#FCE4EC","#fff"];
  const container = document.createElement("div");
  container.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;";

  for (let i = 0; i < 80; i++) {
    const p = document.createElement("div");
    const size   = Math.random() * 10 + 5;
    const color  = colors[Math.floor(Math.random() * colors.length)];
    const left   = Math.random() * 100;
    const delay  = Math.random() * 1.5;
    const dur    = Math.random() * 2.5 + 2;
    const rot    = Math.random() * 360;

    p.style.cssText = `
      position:absolute;
      top:-20px;
      left:${left}%;
      width:${size}px;
      height:${size * (Math.random() > .5 ? 1 : .4)}px;
      background:${color};
      border-radius:${Math.random() > .5 ? "50%" : "2px"};
      animation:confettiFall ${dur}s ${delay}s ease-in forwards;
      transform:rotate(${rot}deg);
    `;
    container.appendChild(p);
  }

  if (!document.getElementById("confetti-style")) {
    const style = document.createElement("style");
    style.id = "confetti-style";
    style.textContent = `
      @keyframes confettiFall {
        0%   { transform:translateY(0) rotate(0deg); opacity:1; }
        100% { transform:translateY(110vh) rotate(720deg); opacity:0; }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(container);
  setTimeout(() => container.remove(), 5000);
}

/* ══════════════════════════════════════════════
   10. INIT
══════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  initReveal();
  initCountdown();
});

// Expose to inline handlers
window.openCheckout  = openCheckout;
window.closeCheckout = closeCheckout;
window.closeModal    = closeModal;
window.toggleFaq     = toggleFaq;
window.gerarPix      = gerarPix;
window.applyUpsell   = applyUpsell;
window.copyPixCode   = copyPixCode;
