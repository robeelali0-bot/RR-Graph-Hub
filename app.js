(() => {
  const $ = (s) => document.querySelector(s);
  $("#year").textContent = new Date().getFullYear();
  const savedTheme = localStorage.getItem("rr-theme") || "dark";
  document.documentElement.dataset.theme = savedTheme;
  $("#themeToggle").textContent = savedTheme === "dark" ? "☼" : "☾";
  $("#themeToggle").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next; localStorage.setItem("rr-theme", next);
    $("#themeToggle").textContent = next === "dark" ? "☼" : "☾";
  });
  $("#menuToggle").addEventListener("click", () => $("#nav").classList.toggle("open"));
  const assistantPanel = $("#assistantPanel");
  const assistantToggle = $("#assistantToggle");
  const assistantInput = $("#assistantInput");
  const assistantMessages = $("#assistantMessages");

  function setAssistantOpen(open) {
    assistantPanel.hidden = !open;
    assistantToggle.setAttribute("aria-expanded", String(open));
    assistantToggle.setAttribute("aria-label", open ? "Close RR Graph Hub assistant" : "Open RR Graph Hub assistant");
    if (open) assistantInput.focus();
  }

  function addAssistantMessage(text, sender) {
    const message = document.createElement("p");
    message.className = `assistant-message${sender === "visitor" ? " visitor-message" : ""}`;
    message.textContent = text;
    assistantMessages.append(message);
    assistantMessages.scrollTop = assistantMessages.scrollHeight;
  }

  function getAssistantReply(message) {
    const query = message.toLowerCase();
    if (/graphic|print|logo|flyer|banner|design/.test(query)) {
      return "We create logos, social posts, flyers, business cards, banners, and print-ready designs. Share your idea and budget in the order form to get started.";
    }
    if (/website|web|landing|site/.test(query)) {
      return "We design modern, responsive business websites and landing pages for mobile and desktop. Tell us what you need in the order form and we’ll follow up.";
    }
    if (/video|reel|ai/.test(query)) {
      return "We create AI-assisted promotional videos, reels, and product visuals. Send a short brief through the order form and we can discuss the right fit.";
    }
    if (/price|cost|budget|quote|order|start/.test(query)) {
      return "Pricing depends on the scope of your project. Share the service, details, and an optional budget in our order form, or message us on WhatsApp for a quote.";
    }
    if (/contact|whatsapp|phone|talk|person/.test(query)) {
      return "You can reach us on WhatsApp at 0319-7665563. We’re happy to discuss your project and help with the next steps.";
    }
    if (/service|offer|help/.test(query)) {
      return "We offer graphic designing and printing, responsive website design, and AI-assisted video creation. Ask about any service or start an order below.";
    }
    return "I can help with graphic design and printing, websites, AI video, and getting a quote. For a tailored answer, send us a message on WhatsApp at 0319-7665563.";
  }

  assistantToggle.addEventListener("click", () => setAssistantOpen(assistantPanel.hidden));
  $("#assistantClose").addEventListener("click", () => setAssistantOpen(false));
  $("#assistantForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const question = assistantInput.value.trim();
    if (!question) return;
    addAssistantMessage(question, "visitor");
    addAssistantMessage(getAssistantReply(question), "assistant");
    assistantInput.value = "";
    assistantInput.focus();
  });
  document.querySelectorAll("[data-assistant-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
      const question = button.dataset.assistantPrompt;
      addAssistantMessage(question, "visitor");
      addAssistantMessage(getAssistantReply(question), "assistant");
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !assistantPanel.hidden) setAssistantOpen(false);
  });
  document.querySelectorAll("[data-service]").forEach(a => a.addEventListener("click", () => {
    $("#serviceSelect").value = a.dataset.service;
  }));
  const cfg = window.RR_CONFIG || {};
  const supabaseReady = window.supabase && cfg.SUPABASE_URL?.startsWith("https://") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("YOUR_");
  const db = supabaseReady ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  async function loadPortfolio() {
    if (!db) return;
    const { data, error } = await db.from("portfolio").select("id,title,description,image_url").eq("is_published", true).order("created_at", {ascending:false});
    if (error || !data?.length) return;
    $("#portfolioGrid").innerHTML = data.map(item => `<article class="portfolio-item">${item.image_url ? `<img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}">` : ""}<div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description || "")}</p></div></article>`).join("");
  }
  function escapeHtml(s="") { return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  loadPortfolio();

  $("#orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const order = {
      customer_name: String(form.get("customer_name")).trim(),
      phone: String(form.get("phone")).trim(),
      service: String(form.get("service")),
      budget: String(form.get("budget") || "").trim(),
      details: String(form.get("details")).trim(),
      status: "pending"
    };
    const status = $("#formStatus");
    if (!order.customer_name || !order.phone || !order.service || !order.details) { status.textContent = "Please complete all required fields."; return; }
    let orderId = "Not synced (Supabase setup pending)";
    if (db) {
      const { data, error } = await db.from("orders").insert(order).select("id").single();
      if (error) { status.textContent = "Order database error. Please WhatsApp us directly; no order was saved."; return; }
      orderId = data.id;
    } else {
      status.textContent = "Website database is not connected yet. Opening WhatsApp; please send the message to place your order.";
    }
    const message = `RR Graph Hub Order%0AName: ${encodeURIComponent(order.customer_name)}%0APhone: ${encodeURIComponent(order.phone)}%0AService: ${encodeURIComponent(order.service)}%0ABudget: ${encodeURIComponent(order.budget || "Not specified")}%0ADetails: ${encodeURIComponent(order.details)}%0AOrder ID: ${encodeURIComponent(orderId)}`;
    const url = `https://wa.me/${cfg.WHATSAPP_NUMBER || "923197665563"}?text=${message}`;
    if (db) status.textContent = `Order saved successfully (ID: ${orderId}). Opening WhatsApp...`;
    window.open(url, "_blank", "noopener");
    e.currentTarget.reset();
  });
})();
