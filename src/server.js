import express from "express";
import methodOverride from "method-override";
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const PRODUCTS_PATH = path.join(DATA_DIR, "products.json");
const CATEGORIES_PATH = path.join(DATA_DIR, "categories.json");
const BANNERS_PATH = path.join(DATA_DIR, "banners.json");
const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");
const ORDERS_PATH = path.join(DATA_DIR, "orders.json");
const SITE_CONTENT_PATH = path.join(DATA_DIR, "site-content.json");
const STOCK_HISTORY_PATH = path.join(DATA_DIR, "stock-history.json");

const app = express();
const port = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(ROOT_DIR, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(
  methodOverride((req) => {
    if (req.body && typeof req.body === "object" && "_method" in req.body) {
      const method = req.body._method;
      delete req.body._method;
      return method;
    }
    return undefined;
  })
);

async function loadJson(filePath, fallback = []) {
  try {
    const file = await fs.readFile(filePath, "utf-8");
    return JSON.parse(file);
  } catch (error) {
    if (error.code === "ENOENT") {
      return fallback;
    }
    throw error;
  }
}

async function loadProducts() {
  const products = await loadJson(PRODUCTS_PATH);
  return products.map((product) => ({
    stock: 0,
    sold: 0,
    ...product,
    stock: Number.isFinite(Number(product.stock)) ? Number(product.stock) : 0,
    sold: Number.isFinite(Number(product.sold)) ? Number(product.sold) : 0
  }));
}

async function saveProducts(products) {
  await fs.writeFile(PRODUCTS_PATH, JSON.stringify(products, null, 2), "utf-8");
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

async function loadCategories() {
  return loadJson(CATEGORIES_PATH);
}

async function saveCategories(categories) {
  await fs.writeFile(CATEGORIES_PATH, JSON.stringify(categories, null, 2), "utf-8");
}

async function loadBanners() {
  return loadJson(BANNERS_PATH);
}

async function saveBanners(banners) {
  await fs.writeFile(BANNERS_PATH, JSON.stringify(banners, null, 2), "utf-8");
}

const defaultSettings = {
  addressLine1: "Suite 203, Clifton Heights",
  addressLine2: "Karachi, Pakistan",
  email: "support@buyolian.com",
  phone: "+92 300 0000000",
  hours: "Mon - Sat, 11am to 8pm",
  social: {
    instagram: "https://instagram.com/buyolian",
    facebook: "",
    tiktok: "",
    whatsapp: ""
  }
};

async function loadSettings() {
  const settings = await loadJson(SETTINGS_PATH, defaultSettings);
  return { ...defaultSettings, ...settings, social: { ...defaultSettings.social, ...(settings?.social ?? {}) } };
}

async function saveSettings(settings) {
  const merged = { ...defaultSettings, ...settings, social: { ...defaultSettings.social, ...(settings?.social ?? {}) } };
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(merged, null, 2), "utf-8");
  return merged;
}

const defaultSiteContent = {
  header: {
    brand: "Buyolian",
    announcement: "Complimentary delivery nationwide on orders above $75.",
    ctaText: "Shop Now",
    ctaLink: "/collections",
    cartLabel: "Cart"
  },
  footer: {
    heading: "Buyolian",
    about:
      "Artisan fragrances inspired by timeless storytelling. Crafted in small batches for bold personalities.",
    support: [
      { label: "Refund policy", href: "/refund-policy" },
      { label: "Terms & conditions", href: "/terms" },
      { label: "Plan a consultation", href: "/contact" }
    ]
  },
  policies: {
    terms:
      "These terms govern all purchases made through Buyolian. By placing an order you agree to the conditions outlined below.\n\nOrders & Acceptance\nOrders are confirmed via email or phone after submission. We reserve the right to decline or cancel any order prior to dispatch.\n\nPayment\nUntil online payments launch, all purchases are payable on delivery. Valid government-issued ID may be requested upon delivery.",
    refund:
      "We take pride in the quality of Buyolian creations. If your order arrives damaged or incorrect, contact us within 48 hours with supporting photos.\n\nEligibility\nClaims must be submitted within 48 hours of delivery.\n\nResolution\nDepending on the situation we offer replacements or store credit. Cash refunds are not available at this stage."
  }
};

async function loadSiteContent() {
  const content = await loadJson(SITE_CONTENT_PATH, defaultSiteContent);
  return {
    header: { ...defaultSiteContent.header, ...(content?.header ?? {}) },
    footer: {
      ...defaultSiteContent.footer,
      ...(content?.footer ?? {}),
      support: Array.isArray(content?.footer?.support) && content.footer.support.length
        ? content.footer.support
        : defaultSiteContent.footer.support
    },
    policies: { ...defaultSiteContent.policies, ...(content?.policies ?? {}) }
  };
}

async function saveSiteContent(content) {
  const merged = {
    header: { ...defaultSiteContent.header, ...(content?.header ?? {}) },
    footer: {
      ...defaultSiteContent.footer,
      ...(content?.footer ?? {}),
      support: Array.isArray(content?.footer?.support) ? content.footer.support : defaultSiteContent.footer.support
    },
    policies: { ...defaultSiteContent.policies, ...(content?.policies ?? {}) }
  };
  await fs.writeFile(SITE_CONTENT_PATH, JSON.stringify(merged, null, 2), "utf-8");
  return merged;
}

async function loadOrders() {
  return loadJson(ORDERS_PATH);
}

async function saveOrders(orders) {
  await fs.writeFile(ORDERS_PATH, JSON.stringify(orders, null, 2), "utf-8");
}

async function loadStockHistory() {
  return loadJson(STOCK_HISTORY_PATH);
}

async function saveStockHistory(history) {
  await fs.writeFile(STOCK_HISTORY_PATH, JSON.stringify(history, null, 2), "utf-8");
}

async function recordStockMovement(productId, change, reason, meta = {}) {
  if (!change) {
    return;
  }
  const history = await loadStockHistory();
  history.unshift({
    id: `movement-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    productId,
    change,
    reason,
    meta,
    timestamp: new Date().toISOString()
  });
  await saveStockHistory(history);
}

const ADMIN_USERNAME = "sameer614614";
const ADMIN_PASSWORD = "Cake1245Cake1245";

function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Basic ")) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Buyolian Admin"');
    return res.status(401).send("Authentication required.");
  }
  const base64Credentials = authHeader.slice(6);
  let decoded = "";
  try {
    decoded = Buffer.from(base64Credentials, "base64").toString("utf-8");
  } catch (_error) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Buyolian Admin"');
    return res.status(401).send("Invalid authorization header.");
  }
  const [username, password] = decoded.split(":");
  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    return next();
  }
  res.setHeader("WWW-Authenticate", 'Basic realm="Buyolian Admin"');
  return res.status(401).send("Invalid credentials.");
}

function ensureCategoryLookup(categories) {
  return categories.reduce((acc, category) => {
    acc[category.id] = category;
    return acc;
  }, {});
}

function buildCategorySections(products, categories) {
  const groups = categories.map((category) => {
    const groupedProducts = products.filter((product) => product.categoryId === category.id);
    return {
      ...category,
      products: groupedProducts
    };
  });
  return groups;
}

app.locals.navLinks = [
  { href: "/", label: "Home" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" }
];

app.use(async (req, res, next) => {
  res.locals.currentPath = req.path;
  try {
    const [categories, settings, siteContent] = await Promise.all([
      loadCategories(),
      loadSettings(),
      loadSiteContent()
    ]);
    res.locals.categories = categories;
    res.locals.categoryLookup = ensureCategoryLookup(categories);
    res.locals.settings = settings;
    res.locals.siteContent = siteContent;
    next();
  } catch (error) {
    next(error);
  }
});

app.get("/", async (req, res, next) => {
  try {
    const [products, categories, banners] = await Promise.all([loadProducts(), loadCategories(), loadBanners()]);
    const featured = products.filter((item) => item.isFeatured);
    const categorySections = buildCategorySections(products, categories);
    res.render("home", { featured, banners, categorySections });
  } catch (error) {
    next(error);
  }
});

app.get("/collections", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    res.render("collections", { products, categories, activeCategory: null });
  } catch (error) {
    next(error);
  }
});

app.get("/products/:id", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    const product = products.find((item) => item.id === req.params.id);
    if (!product) {
      return res.status(404).render("not-found", { message: "Product not found" });
    }
    const related = products.filter(
      (item) => item.categoryId === product.categoryId && item.id !== product.id
    );
    const category = categories.find((item) => item.id === product.categoryId);
    res.render("product-detail", { product, category, related });
  } catch (error) {
    next(error);
  }
});

app.get("/categories/:id", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    const category = categories.find((item) => item.id === req.params.id);
    if (!category) {
      return res.status(404).render("not-found", { message: "Category not found" });
    }
    const categoryProducts = products.filter((item) => item.categoryId === category.id);
    res.render("collections", { products: categoryProducts, categories, activeCategory: category.id });
  } catch (error) {
    next(error);
  }
});

app.get("/about", (req, res) => {
  res.render("about");
});

app.get("/contact", (req, res) => {
  res.render("contact");
});

app.get("/terms", (req, res) => {
  res.render("policies/terms");
});

app.get("/refund-policy", (req, res) => {
  res.render("policies/refund");
});

app.get("/cart", (req, res) => {
  res.render("cart");
});

app.get("/checkout/success/:orderId", async (req, res, next) => {
  try {
    const orders = await loadOrders();
    const order = orders.find((entry) => entry.id === req.params.orderId);
    if (!order) {
      return res.status(404).render("not-found", { message: "Order not found" });
    }
    res.render("order-success", { order });
  } catch (error) {
    next(error);
  }
});

app.post("/checkout", async (req, res, next) => {
  try {
    const { name, email, phone, address, city, notes, agree, items } = req.body;
    if (!agree) {
      return res.status(400).render("error", { message: "You must accept the refund policy and terms.", error: null });
    }
    if (!name || !email || !phone || !address || !city || !items) {
      return res.status(400).render("error", { message: "Please complete all required fields.", error: null });
    }
    let parsedItems;
    try {
      parsedItems = JSON.parse(items);
    } catch (_err) {
      return res.status(400).render("error", { message: "Invalid cart payload.", error: null });
    }
    if (!Array.isArray(parsedItems) || parsedItems.length === 0) {
      return res.status(400).render("error", { message: "Your cart is empty.", error: null });
    }
    const [orders, products] = await Promise.all([loadOrders(), loadProducts()]);
    const orderId = `order-${Date.now()}`;
    const orderItems = [];
    let total = 0;
    const movements = [];

    for (const item of parsedItems) {
      const quantity = Math.max(1, Number(item.quantity || 1));
      const product = products.find((entry) => entry.id === item.id);
      if (!product) {
        return res.status(400).render("error", { message: `Product ${item.name || item.id} is no longer available.`, error: null });
      }
      if (product.stock < quantity) {
        return res
          .status(400)
          .render("error", { message: `Only ${product.stock} unit(s) of ${product.name} remain in stock.`, error: null });
      }
      product.stock -= quantity;
      product.sold += quantity;
      orderItems.push({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        quantity,
        imageUrl: product.imageUrl
      });
      total += Number(product.price) * quantity;
      movements.push({ productId: product.id, change: -quantity });
    }

    const order = {
      id: orderId,
      status: "pending",
      createdAt: new Date().toISOString(),
      customer: {
        name,
        email,
        phone,
        address,
        city,
        notes
      },
      items: orderItems,
      total
    };
    orders.unshift(order);
    await Promise.all([saveOrders(orders), saveProducts(products)]);
    await Promise.all(
      movements.map((movement) =>
        recordStockMovement(movement.productId, movement.change, "order", {
          orderId,
          customer: name
        })
      )
    );
    res.redirect(`/checkout/success/${orderId}`);
  } catch (error) {
    next(error);
  }
});

// Admin routes
app.use("/admin", requireAdmin);

app.get("/admin", (req, res) => {
  res.redirect("/admin/products");
});

app.get("/admin/products", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    res.render("admin/list", { products, categories });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/products/new", (req, res) => {
  res.render("admin/new");
});

app.post("/admin/products", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    const { name, tagline, price, categoryId, imageUrl, description, notes, isFeatured, stock: stockInput } = req.body;
    if (!categoryId) {
      return res.status(400).render("error", { message: "Category is required.", error: null });
    }
    const categoryExists = categories.some((item) => item.id === categoryId);
    if (!categoryExists) {
      return res.status(400).render("error", { message: "Selected category does not exist.", error: null });
    }
    const idCandidate = slugify(name);
    const id =
      products.find((item) => item.id === idCandidate) !== undefined
        ? `${idCandidate}-${Date.now()}`
        : idCandidate;
    const stock = Math.max(0, Number(stockInput ?? 0));
    const product = {
      id,
      name,
      tagline,
      price: Number(price),
      categoryId,
      imageUrl,
      description,
      notes: notes
        ? notes
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
      isFeatured: Boolean(isFeatured),
      stock,
      sold: 0
    };
    products.push(product);
    await saveProducts(products);
    if (stock > 0) {
      await recordStockMovement(product.id, stock, "initial-stock", { adminAction: true });
    }
    res.redirect("/admin/products");
  } catch (error) {
    next(error);
  }
});

app.get("/admin/products/:id/edit", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    const product = products.find((item) => item.id === req.params.id);
    if (!product) {
      return res.status(404).render("not-found", { message: "Product not found" });
    }
    res.render("admin/edit", { product, categories });
  } catch (error) {
    next(error);
  }
});

app.put("/admin/products/:id", async (req, res, next) => {
  try {
    const [products, categories] = await Promise.all([loadProducts(), loadCategories()]);
    const index = products.findIndex((item) => item.id === req.params.id);
    if (index === -1) {
      return res.status(404).render("not-found", { message: "Product not found" });
    }
    const { name, tagline, price, categoryId, imageUrl, description, notes, isFeatured, stock: stockInput } = req.body;
    if (!categoryId) {
      return res.status(400).render("error", { message: "Category is required.", error: null });
    }
    const categoryExists = categories.some((item) => item.id === categoryId);
    if (!categoryExists) {
      return res.status(400).render("error", { message: "Selected category does not exist.", error: null });
    }
    const previousStock = products[index].stock || 0;
    const stock = Math.max(0, Number(stockInput ?? previousStock));
    products[index] = {
      ...products[index],
      name,
      tagline,
      price: Number(price),
      categoryId,
      imageUrl,
      description,
      notes: notes
        ? notes
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
      isFeatured: Boolean(isFeatured),
      stock
    };
    await saveProducts(products);
    const delta = stock - previousStock;
    if (delta) {
      await recordStockMovement(products[index].id, delta, "manual-adjust", { adminAction: true });
    }
    res.redirect("/admin/products");
  } catch (error) {
    next(error);
  }
});

app.delete("/admin/products/:id", async (req, res, next) => {
  try {
    const products = await loadProducts();
    const filtered = products.filter((item) => item.id !== req.params.id);
    if (filtered.length === products.length) {
      return res.status(404).render("not-found", { message: "Product not found" });
    }
    await saveProducts(filtered);
    res.redirect("/admin/products");
  } catch (error) {
    next(error);
  }
});

app.get("/admin/categories", async (req, res, next) => {
  try {
    const [categories, products] = await Promise.all([loadCategories(), loadProducts()]);
    const usage = categories.reduce((acc, category) => {
      acc[category.id] = products.filter((product) => product.categoryId === category.id).length;
      return acc;
    }, {});
    res.render("admin/categories/list", { categories, usage });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/categories/new", (req, res) => {
  res.render("admin/categories/new");
});

app.post("/admin/categories", async (req, res, next) => {
  try {
    const categories = await loadCategories();
    const { name, tagline, description, heroImage } = req.body;
    if (!name) {
      return res.status(400).render("error", { message: "Category name is required.", error: null });
    }
    const idCandidate = slugify(name);
    const id =
      categories.find((item) => item.id === idCandidate) !== undefined
        ? `${idCandidate}-${Date.now()}`
        : idCandidate;
    const category = {
      id,
      name,
      tagline,
      description,
      heroImage
    };
    categories.push(category);
    await saveCategories(categories);
    res.redirect("/admin/categories");
  } catch (error) {
    next(error);
  }
});

app.get("/admin/categories/:id/edit", async (req, res, next) => {
  try {
    const categories = await loadCategories();
    const category = categories.find((item) => item.id === req.params.id);
    if (!category) {
      return res.status(404).render("not-found", { message: "Category not found" });
    }
    res.render("admin/categories/edit", { category });
  } catch (error) {
    next(error);
  }
});

app.put("/admin/categories/:id", async (req, res, next) => {
  try {
    const categories = await loadCategories();
    const index = categories.findIndex((item) => item.id === req.params.id);
    if (index === -1) {
      return res.status(404).render("not-found", { message: "Category not found" });
    }
    const { name, tagline, description, heroImage } = req.body;
    if (!name) {
      return res.status(400).render("error", { message: "Category name is required.", error: null });
    }
    categories[index] = {
      ...categories[index],
      name,
      tagline,
      description,
      heroImage
    };
    await saveCategories(categories);
    res.redirect("/admin/categories");
  } catch (error) {
    next(error);
  }
});

app.get("/admin/banners", async (req, res, next) => {
  try {
    const banners = await loadBanners();
    res.render("admin/banners/list", { banners });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/banners/new", (req, res) => {
  res.render("admin/banners/new");
});

app.post("/admin/banners", async (req, res, next) => {
  try {
    const banners = await loadBanners();
    const { title, subtitle, ctaText, ctaLink, imageUrl, order } = req.body;
    if (!title || !imageUrl) {
      return res.status(400).render("error", { message: "Title and image are required.", error: null });
    }
    const banner = {
      id: `${slugify(title)}-${Date.now()}`,
      title,
      subtitle,
      ctaText,
      ctaLink,
      imageUrl,
      order: Number(order) || banners.length + 1
    };
    banners.push(banner);
    const sorted = banners.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    await saveBanners(sorted);
    res.redirect("/admin/banners");
  } catch (error) {
    next(error);
  }
});

app.get("/admin/banners/:id/edit", async (req, res, next) => {
  try {
    const banners = await loadBanners();
    const banner = banners.find((item) => item.id === req.params.id);
    if (!banner) {
      return res.status(404).render("not-found", { message: "Banner not found" });
    }
    res.render("admin/banners/edit", { banner });
  } catch (error) {
    next(error);
  }
});

app.put("/admin/banners/:id", async (req, res, next) => {
  try {
    const banners = await loadBanners();
    const index = banners.findIndex((item) => item.id === req.params.id);
    if (index === -1) {
      return res.status(404).render("not-found", { message: "Banner not found" });
    }
    const { title, subtitle, ctaText, ctaLink, imageUrl, order } = req.body;
    if (!title || !imageUrl) {
      return res.status(400).render("error", { message: "Title and image are required.", error: null });
    }
    banners[index] = {
      ...banners[index],
      title,
      subtitle,
      ctaText,
      ctaLink,
      imageUrl,
      order: Number(order) || banners[index].order || index + 1
    };
    const sorted = banners.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    await saveBanners(sorted);
    res.redirect("/admin/banners");
  } catch (error) {
    next(error);
  }
});

app.delete("/admin/banners/:id", async (req, res, next) => {
  try {
    const banners = await loadBanners();
    const filtered = banners.filter((item) => item.id !== req.params.id);
    if (filtered.length === banners.length) {
      return res.status(404).render("not-found", { message: "Banner not found" });
    }
    await saveBanners(filtered);
    res.redirect("/admin/banners");
  } catch (error) {
    next(error);
  }
});

app.get("/admin/settings", async (req, res, next) => {
  try {
    const settings = await loadSettings();
    res.render("admin/settings", { settings });
  } catch (error) {
    next(error);
  }
});

app.put("/admin/settings", async (req, res, next) => {
  try {
    const { addressLine1, addressLine2, email, phone, hours, instagram, facebook, tiktok, whatsapp } = req.body;
    const updated = await saveSettings({
      addressLine1,
      addressLine2,
      email,
      phone,
      hours,
      social: { instagram, facebook, tiktok, whatsapp }
    });
    res.render("admin/settings", { settings: updated, success: true });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/content", async (req, res, next) => {
  try {
    const siteContent = await loadSiteContent();
    res.render("admin/content", { siteContent });
  } catch (error) {
    next(error);
  }
});

app.put("/admin/content", async (req, res, next) => {
  try {
    const {
      headerBrand,
      headerAnnouncement,
      headerCtaText,
      headerCtaLink,
      headerCartLabel,
      footerHeading,
      footerAbout,
      footerSupportLabel,
      footerSupportHref,
      policyTerms,
      policyRefund
    } = req.body;

    const toArray = (value, fallback = []) => {
      if (Array.isArray(value)) {
        return value;
      }
      if (typeof value === "string") {
        return [value];
      }
      return fallback;
    };

    const labels = toArray(footerSupportLabel, []);
    const hrefs = toArray(footerSupportHref, []);
    const support = labels
      .map((label, index) => ({
        label: label.trim(),
        href: (hrefs[index] || "").trim() || "#"
      }))
      .filter((link) => link.label);

    const content = await saveSiteContent({
      header: {
        brand: headerBrand,
        announcement: headerAnnouncement,
        ctaText: headerCtaText,
        ctaLink: headerCtaLink,
        cartLabel: headerCartLabel
      },
      footer: {
        heading: footerHeading,
        about: footerAbout,
        support
      },
      policies: {
        terms: (policyTerms || "").trim(),
        refund: (policyRefund || "").trim()
      }
    });
    res.render("admin/content", { siteContent: content, success: true });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/orders", async (req, res, next) => {
  try {
    const orders = await loadOrders();
    res.render("admin/orders", { orders });
  } catch (error) {
    next(error);
  }
});

app.get("/admin/stock-history", async (req, res, next) => {
  try {
    const [history, products] = await Promise.all([loadStockHistory(), loadProducts()]);
    const productLookup = products.reduce((acc, product) => {
      acc[product.id] = product;
      return acc;
    }, {});
    const { product: productFilter } = req.query;
    const filteredHistory = history.filter((entry) => !productFilter || entry.productId === productFilter);
    res.render("admin/stock-history", {
      history: filteredHistory,
      products,
      productFilter: productFilter || ""
    });
  } catch (error) {
    next(error);
  }
});

app.delete("/admin/categories/:id", async (req, res, next) => {
  try {
    const [categories, products] = await Promise.all([loadCategories(), loadProducts()]);
    const category = categories.find((item) => item.id === req.params.id);
    if (!category) {
      return res.status(404).render("not-found", { message: "Category not found" });
    }
    const inUse = products.some((product) => product.categoryId === category.id);
    if (inUse) {
      return res
        .status(400)
        .render("error", { message: "Cannot delete a category with products assigned.", error: null });
    }
    const filtered = categories.filter((item) => item.id !== category.id);
    await saveCategories(filtered);
    res.redirect("/admin/categories");
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  res.status(404).render("not-found", { message: "Page not found" });
});

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).render("error", { message: "Something went wrong", error: err });
});

app.listen(port, () => {
  console.log(`Buyolian server running at http://localhost:${port}`);
});
