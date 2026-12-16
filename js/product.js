function renderProductPage() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const product = getProductById(id);

  const root = document.getElementById("product-root");
  const notFound = document.getElementById("product-not-found");

  if (!product) {
    if (root) root.hidden = true;
    if (notFound) notFound.hidden = false;
    document.title = "Product Not Found · WWNT Robotics";
    return;
  }

  document.title = `${product.name} · WWNT Robotics`;

  // SEO: if a product has a dedicated static page, declare it canonical to avoid duplicate content
  if (product.url) {
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", new URL(product.url, window.location.href).href);
    document.querySelector('meta[name="robots"]')?.setAttribute("content", "index, follow");
  }

  const mainImage = document.getElementById("main-image");
  const thumbs = document.getElementById("image-thumbs");
  const title = document.getElementById("product-title");
  const tagline = document.getElementById("product-tagline");
  const price = document.getElementById("product-price");
  const description = document.getElementById("product-description");
  const specs = document.getElementById("product-specs");
  const githubLink = document.getElementById("github-link");
  const contactBlock = document.getElementById("contact-block");
  const stockBadge = document.getElementById("stock-badge");
  const categoryLabel = document.getElementById("product-category");
  const brandLabel = document.getElementById("product-brand");

  if (mainImage) {
    mainImage.src = product.images[0];
    mainImage.alt = product.name;
  }

  if (thumbs) {
    thumbs.innerHTML = product.images
      .map(
        (src, index) =>
          `<button type="button" class="thumb${index === 0 ? " is-active" : ""}" data-src="${src}" aria-label="View image ${index + 1}">
            <img src="${src}" alt="" />
          </button>`
      )
      .join("");

    const navPrev = document.getElementById("gallery-prev");
    const navNext = document.getElementById("gallery-next");
    const counter = document.getElementById("gallery-counter");
    const galleryMain = document.querySelector(".gallery-main");
    const totalImages = product.images.length;
    let currentIndex = 0;
    let autoplayTimer = null;

    const updateGallery = (index) => {
      currentIndex = (index + totalImages) % totalImages;
      mainImage.src = product.images[currentIndex];
      thumbs.querySelectorAll(".thumb").forEach((el, i) => {
        el.classList.toggle("is-active", i === currentIndex);
      });
      if (counter) counter.textContent = `${currentIndex + 1} / ${totalImages}`;
    };

    const startAutoplay = () => {
      if (totalImages < 2) return;
      stopAutoplay();
      autoplayTimer = setInterval(() => updateGallery(currentIndex + 1), 3500);
    };

    const stopAutoplay = () => {
      if (autoplayTimer) {
        clearInterval(autoplayTimer);
        autoplayTimer = null;
      }
    };

    if (totalImages >= 2) {
      if (navPrev) {
        navPrev.hidden = false;
        navPrev.addEventListener("click", () => {
          updateGallery(currentIndex - 1);
          startAutoplay();
        });
      }
      if (navNext) {
        navNext.hidden = false;
        navNext.addEventListener("click", () => {
          updateGallery(currentIndex + 1);
          startAutoplay();
        });
      }
      if (galleryMain) {
        galleryMain.addEventListener("mouseenter", stopAutoplay);
        galleryMain.addEventListener("mouseleave", startAutoplay);
      }
      updateGallery(0);
      startAutoplay();
    } else {
      if (navPrev) navPrev.hidden = true;
      if (navNext) navNext.hidden = true;
      if (counter) counter.textContent = "1 / 1";
    }

    thumbs.addEventListener("click", (event) => {
      const btn = event.target.closest(".thumb");
      if (!btn || !mainImage) return;
      const index = Array.from(thumbs.querySelectorAll(".thumb")).indexOf(btn);
      updateGallery(index);
      startAutoplay();
    });
  }

  // 视频展示区域：只有产品有 video 字段时才显示
  const videoShowcase = document.getElementById("video-showcase");
  const videoContainer = document.getElementById("video-container");
  if (videoShowcase && videoContainer && product.video) {
    const poster = product.videoPoster || product.images[0];
    videoContainer.innerHTML = `
      <video 
        src="${product.video}"
        poster="${poster}"
        controls
        playsinline
        preload="metadata"
        class="showcase-video"
      ></video>
    `;
    // 视频源缺失/加载失败时自动隐藏视频区，避免出现 404 黑屏
    const videoEl = videoContainer.querySelector("video");
    if (videoEl) {
      videoEl.addEventListener("error", () => {
        videoShowcase.hidden = true;
      });
    }
    videoShowcase.hidden = false;
  }

  if (title) title.textContent = product.name;
  if (tagline) tagline.textContent = product.tagline;
  if (price) price.textContent = formatPrice(product.price, product.currency, product.priceNote);

  // 配置选择（variants）
  const variantsEl = document.getElementById("product-variants");
  if (variantsEl && product.variants && product.variants.length) {
    variantsEl.hidden = false;
    variantsEl.innerHTML = product.variants
      .map(
        (v, i) =>
          `<button type="button" class="variant-btn${i === 0 ? " is-active" : ""}" data-price="${v.price}" data-label="${v.label}">
            <span class="variant-label">${v.label}</span>
            <strong class="variant-price">${formatPrice(v.price, product.currency, product.priceNote)}</strong>
          </button>`
      )
      .join("");
    variantsEl.querySelectorAll(".variant-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        variantsEl.querySelectorAll(".variant-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const p = Number(btn.dataset.price);
        if (price) price.textContent = formatPrice(p, product.currency, product.priceNote);
        const inquiryInputEl = document.getElementById("inquiry-product");
        if (inquiryInputEl) inquiryInputEl.value = `${product.name} (${btn.dataset.label})`;
      });
    });
  }
  if (description) description.textContent = product.description;
  if (categoryLabel) categoryLabel.textContent = CATEGORIES[product.category];
  if (brandLabel) brandLabel.textContent = BRANDS[product.brand] || product.brand;

  if (stockBadge) {
    if (product.endOfLife) {
      stockBadge.textContent = "END OF LIFE";
      stockBadge.className = "pill pill-eol";
    } else {
      stockBadge.textContent = product.inStock
        ? "10–20 Days Production"
        : (product.leadTime ? `Pre-Order · ${product.leadTime} Lead Time` : "Pre-Order");
      stockBadge.className = `pill ${product.inStock ? "pill-success" : "pill-warn"}`;
    }
  }

  // END OF LIFE: inject a prominent alert banner at the top of the product info head
  const infoHead = document.querySelector(".product-info-head");
  if (infoHead) {
    const existingEol = document.getElementById("product-eol-banner");
    if (existingEol) existingEol.remove();
    if (product.endOfLife) {
      const eolBanner = document.createElement("div");
      eolBanner.id = "product-eol-banner";
      eolBanner.className = "product-eol-banner";
      eolBanner.innerHTML =
        '<span class="eol-tag">END OF LIFE</span>' +
        `<span>${product.eolNote || "This product has been discontinued and is no longer available for new orders. Please contact us for alternatives."}</span>`;
      infoHead.insertBefore(eolBanner, infoHead.firstChild);
    }
  }

  if (specs) {
    const noticeHtml = product.notice
      ? `<div class="product-notice"><strong>Note:</strong> ${product.notice}</div>`
      : "";
    specs.innerHTML =
      noticeHtml +
      product.specs
        .map((item) => `<div class="spec-row"><span>${item.label}</span><strong>${item.value}</strong></div>`)
        .join("");
  }

  // Bill of Materials（部件套装等含 bom 字段的产品展示完整 BOM，含图片）
  const bomEl = document.getElementById("product-bom");
  if (bomEl && product.bom && product.bom.length) {
    bomEl.hidden = false;
    bomEl.innerHTML = `
      <div class="bom-heading">
        <h2>Bill of Materials</h2>
        <p>${product.bom.length} line items · 3D-printed plastic parts not included</p>
      </div>
      <div class="bom-list">
        ${product.bom
          .map(
            (item) => `
          <div class="bom-item glass-panel">
            <div class="bom-img">
              <img src="${item.image}" alt="${item.name}" />
            </div>
            <div class="bom-body">
              <div class="bom-title">
                <strong>${item.no}. ${item.name}</strong>
                <span class="pill pill-soft">Qty: ${item.qty}</span>
              </div>
              <div class="bom-category">${item.category}</div>
              <div class="bom-spec">${item.spec.replace(/\n/g, "<br />")}</div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  if (githubLink) {
    githubLink.href = product.github;
    githubLink.textContent = product.github.replace(/^https?:\/\//, "");
  }

  const inquiryBtn = document.querySelector('.product-actions .btn-primary');
  if (inquiryBtn) {
    inquiryBtn.href = `inquiry.html?product=${encodeURIComponent(product.name)}`;
  }

  const inquiryInput = document.getElementById("inquiry-product");
  if (inquiryInput) {
    inquiryInput.value = product.name;
  }

  const githubSecondary = document.getElementById("github-link-secondary");
  if (githubSecondary) {
    githubSecondary.href = product.github;
    githubSecondary.textContent = product.github;
  }

  if (contactBlock) {
    contactBlock.innerHTML = `
      <a href="mailto:${product.contact.email}" class="contact-item">
        <span class="contact-label">Email</span>
        <strong>${product.contact.email}</strong>
      </a>
      <a href="tel:${product.contact.phone.replace(/\s/g, "")}" class="contact-item">
        <span class="contact-label">Phone</span>
        <strong>${product.contact.phone}</strong>
      </a>
      <div class="contact-item">
        <span class="contact-label">WhatsApp</span>
        <strong>${product.contact.whatsapp}</strong>
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", renderProductPage);

function submitInquiry() {
  const form = document.getElementById("inquiry-form");
  if (form) {
    form.submit();
  }
}
