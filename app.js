```javascript
(() => {
  const $ = (s) => document.querySelector(s);

  // Current year
  $("#year").textContent = new Date().getFullYear();

  // Dark / Light Theme
  const savedTheme = localStorage.getItem("rr-theme") || "dark";
  document.documentElement.dataset.theme = savedTheme;

  $("#themeToggle").textContent = savedTheme === "dark" ? "☼" : "☾";

  $("#themeToggle").addEventListener("click", () => {
    const next =
      document.documentElement.dataset.theme === "dark"
        ? "light"
        : "dark";

    document.documentElement.dataset.theme = next;
    localStorage.setItem("rr-theme", next);

    $("#themeToggle").textContent = next === "dark" ? "☼" : "☾";
  });

  // Mobile Navigation
  $("#menuToggle").addEventListener("click", () => {
    $("#nav").classList.toggle("open");
  });

  // Service Selection
  document.querySelectorAll("[data-service]").forEach((a) => {
    a.addEventListener("click", () => {
      $("#serviceSelect").value = a.dataset.service;
    });
  });

  // Supabase Configuration
  const cfg = window.RR_CONFIG || {};

  const supabaseReady =
    window.supabase &&
    cfg.SUPABASE_URL?.startsWith("https://") &&
    cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_ANON_KEY.startsWith("YOUR_");

  const db = supabaseReady
    ? window.supabase.createClient(
        cfg.SUPABASE_URL,
        cfg.SUPABASE_ANON_KEY
      )
    : null;

  // Portfolio Loading
  async function loadPortfolio() {
    if (!db) return;

    try {
      const { data, error } = await db
        .from("portfolio")
        .select("id,title,description,image_url")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error || !data?.length) return;

      $("#portfolioGrid").innerHTML = data
        .map(
          (item) => `
            <article class="portfolio-item">
              ${
                item.image_url
                  ? `<img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}">`
                  : ""
              }
              <div>
                <h3>${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.description || "")}</p>
              </div>
            </article>
          `
        )
        .join("");
    } catch (error) {
      console.error("Portfolio loading error:", error);
    }
  }

  // HTML Security
  function escapeHtml(s = "") {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  loadPortfolio();

  // Customer Order Form
  const orderForm = $("#orderForm");

  if (orderForm) {
    orderForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const formElement = e.currentTarget;
      const form = new FormData(formElement);
      const status = $("#formStatus");
      const submitButton = orderForm.querySelector(
        'button[type="submit"]'
      );

      const order = {
        customer_name: String(form.get("customer_name") || "").trim(),
        phone: String(form.get("phone") || "").trim(),
        service: String(form.get("service") || "").trim(),
        budget: String(form.get("budget") || "").trim(),
        details: String(form.get("details") || "").trim(),
        status: "pending"
      };

      // Required Fields Validation
      if (
        !order.customer_name ||
        !order.phone ||
        !order.service ||
        !order.details
      ) {
        status.textContent = "Please complete all required fields.";
        return;
      }

      // Disable Button
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";
      }

      status.textContent = "Saving your order...";

      try {
        // Check Database Connection
        if (!db) {
          status.textContent =
            "Database not connected. Please contact us on WhatsApp.";
          return;
        }

        // Save Order in Supabase
        const { data, error } = await db
          .from("orders")
          .insert(order)
          .select("id")
          .single();

        if (error) {
          console.error("Order Error:", error);

          status.textContent =
            `Order NOT saved. Error: ${error.message} [${error.code || "Unknown"}]`;

          return;
        }

        const orderId = data.id;

        // WhatsApp Message
        const message =
          `RR Graph Hub Order%0A` +
          `Name: ${encodeURIComponent(order.customer_name)}%0A` +
          `Phone: ${encodeURIComponent(order.phone)}%0A` +
          `Service: ${encodeURIComponent(order.service)}%0A` +
          `Budget: ${encodeURIComponent(order.budget || "Not specified")}%0A` +
          `Details: ${encodeURIComponent(order.details)}%0A` +
          `Order ID: ${encodeURIComponent(orderId)}`;

        const url =
          `https://wa.me/${cfg.WHATSAPP_NUMBER || "923197665563"}?text=${message}`;

        status.textContent =
          `Order saved successfully! Order ID: ${orderId}`;

        // Open WhatsApp
        window.open(url, "_blank", "noopener");

        // Reset Form
        formElement.reset();

      } catch (error) {
        console.error("Submission failed:", error);

        status.textContent =
          "Order failed: " + error.message;

      } finally {
        // Enable Button Again
        if (submitButton) {
          submitButton.disabled = false;
          submitButton.textContent =
            "Submit Order & Continue to WhatsApp";
        }
      }
    });
  }
})();
```
