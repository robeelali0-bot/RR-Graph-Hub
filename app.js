```javascript
(() => {
  "use strict";

  // ==============================
  // RR GRAPH HUB - MAIN JAVASCRIPT
  // ==============================

  const $ = (selector) => document.querySelector(selector);

  // Check important HTML elements
  const orderForm = $("#orderForm");
  const status = $("#formStatus");

  // ==============================
  // CURRENT YEAR
  // ==============================

  const yearElement = $("#year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // ==============================
  // DARK / LIGHT THEME
  // ==============================

  const themeButton = $("#themeToggle");

  let savedTheme = "dark";

  try {
    savedTheme = localStorage.getItem("rr-theme") || "dark";
  } catch (error) {
    console.warn("Theme storage unavailable:", error);
  }

  document.documentElement.dataset.theme = savedTheme;

  if (themeButton) {
    themeButton.textContent = savedTheme === "dark" ? "☼" : "☾";

    themeButton.addEventListener("click", () => {
      const nextTheme =
        document.documentElement.dataset.theme === "dark"
          ? "light"
          : "dark";

      document.documentElement.dataset.theme = nextTheme;

      try {
        localStorage.setItem("rr-theme", nextTheme);
      } catch (error) {
        console.warn("Could not save theme:", error);
      }

      themeButton.textContent = nextTheme === "dark" ? "☼" : "☾";
    });
  }

  // ==============================
  // MOBILE MENU
  // ==============================

  const menuButton = $("#menuToggle");
  const navigation = $("#nav");

  if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
      navigation.classList.toggle("open");
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navigation.classList.remove("open");
      });
    });
  }

  // ==============================
  // SERVICE SELECTION
  // ==============================

  const serviceSelect = $("#serviceSelect");

  document.querySelectorAll("[data-service]").forEach((link) => {
    link.addEventListener("click", () => {
      if (serviceSelect) {
        serviceSelect.value = link.dataset.service;
      }
    });
  });

  // ==============================
  // SUPABASE CONNECTION
  // ==============================

  const cfg = window.RR_CONFIG || {};

  let db = null;

  if (
    window.supabase &&
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_URL.startsWith("https://") &&
    cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_ANON_KEY.startsWith("YOUR_")
  ) {
    try {
      db = window.supabase.createClient(
        cfg.SUPABASE_URL,
        cfg.SUPABASE_ANON_KEY
      );
    } catch (error) {
      console.error("Supabase connection error:", error);
    }
  }

  // ==============================
  // HTML SECURITY
  // ==============================

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => {
      const entities = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      };

      return entities[character];
    });
  }

  // ==============================
  // LOAD PORTFOLIO
  // ==============================

  async function loadPortfolio() {
    if (!db) return;

    const portfolioGrid = $("#portfolioGrid");

    if (!portfolioGrid) return;

    try {
      const { data, error } = await db
        .from("portfolio")
        .select("id,title,description,image_url")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Portfolio error:", error);
        return;
      }

      if (!data || data.length === 0) return;

      portfolioGrid.innerHTML = data
        .map((item) => {
          return `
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
          `;
        })
        .join("");

    } catch (error) {
      console.error("Portfolio loading failed:", error);
    }
  }

  loadPortfolio();

  // ==============================
  // CUSTOMER ORDER SUBMISSION
  // ==============================

  if (orderForm) {
    orderForm.addEventListener("submit", async (event) => {

      event.preventDefault();

      const formElement = event.currentTarget;
      const formData = new FormData(formElement);

      const submitButton = formElement.querySelector(
        'button[type="submit"]'
      );

      const order = {
        customer_name: String(
          formData.get("customer_name") || ""
        ).trim(),

        phone: String(
          formData.get("phone") || ""
        ).trim(),

        service: String(
          formData.get("service") || ""
        ).trim(),

        budget: String(
          formData.get("budget") || ""
        ).trim(),

        details: String(
          formData.get("details") || ""
        ).trim(),

        status: "pending"
      };

      // Validate form
      if (
        !order.customer_name ||
        !order.phone ||
        !order.service ||
        !order.details
      ) {
        if (status) {
          status.textContent =
            "Please complete all required fields.";
        }

        return;
      }

      // Disable button
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";
      }

      if (status) {
        status.textContent = "Please wait, saving your order...";
      }

      try {

        // Check database
        if (!db) {
          throw new Error(
            "Database is not connected. Please contact us on WhatsApp."
          );
        }

        // Insert order into Supabase
        const { data, error } = await db
          .from("orders")
          .insert(order)
          .select("id")
          .single();

        if (error) {
          console.error("SUPABASE ORDER ERROR:", error);

          throw new Error(
            `${error.message} [${error.code || "Unknown"}]`
          );
        }

        const orderId = data.id;

        // Prepare WhatsApp message
        const whatsappNumber =
          cfg.WHATSAPP_NUMBER || "923197665563";

        const message = [
          "RR Graph Hub Order",
          "Name: " + order.customer_name,
          "Phone: " + order.phone,
          "Service: " + order.service,
          "Budget: " + (order.budget || "Not specified"),
          "Details: " + order.details,
          "Order ID: " + orderId
        ].join("\n");

        const whatsappURL =
          "https://wa.me/" +
          whatsappNumber +
          "?text=" +
          encodeURIComponent(message);

        // Show success
        if (status) {
          status.textContent =
            "Your order has been saved successfully! Order ID: " +
            orderId;
        }

        // Reset form
        formElement.reset();

        // Open WhatsApp
        window.location.href = whatsappURL;

      } catch (error) {

        console.error("ORDER SUBMISSION FAILED:", error);

        if (status) {
          status.textContent =
            "Order failed: " + error.message;
        }

      } finally {

        // Enable button again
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
