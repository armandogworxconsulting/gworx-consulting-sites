/* G-WORX Consulting — progressive enhancement only.
   Everything on the page works with this file absent or blocked. */
(function () {
  "use strict";

  /* ---- Mobile navigation -------------------------------------------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("primary-nav");

  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    /* Close after following an in-page link, and on Escape. */
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) { setOpen(false); }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        toggle.focus();
      }
    });

    /* The panel only exists below the 900px breakpoint. */
    var wide = window.matchMedia("(min-width: 900px)");
    var syncWidth = function () { if (wide.matches) { setOpen(false); } };
    wide.addEventListener ? wide.addEventListener("change", syncWidth) : wide.addListener(syncWidth);
  }

})();

/* Below 768px the comparison table is replaced by one card per package,
   with that package's included services behind an accordion.

   The cards are BUILT FROM THE TABLE rather than written into the HTML, so
   the pricing content exists in exactly one place and the two views cannot
   drift apart. If this never runs, .has-cards is never set, the scrollable
   table stays visible on mobile and the section still works. */
(function () {
  "use strict";

  var pricing = document.querySelector(".pricing");
  var table = pricing && pricing.querySelector(".pricing__table");
  if (!table) { return; }

  var heads = table.querySelectorAll("thead .pricing__pkg");
  var rows = table.querySelectorAll("tbody tr");
  if (!heads.length || !rows.length) { return; }

  var cards = document.createElement("div");
  cards.className = "pkg-cards";

  Array.prototype.forEach.call(heads, function (head, col) {
    var featured = head.classList.contains("pricing__pkg--featured");

    var card = document.createElement("article");
    card.className = "pkg-card" + (featured ? " pkg-card--featured" : "");

    var top = document.createElement("div");
    top.className = "pkg-card__head";

    var name = document.createElement("h3");
    name.className = "pkg-card__name";
    name.textContent = head.querySelector(".pkg__name").textContent;

    var scope = document.createElement("p");
    scope.className = "pkg-card__scope";
    scope.textContent = head.querySelector(".pkg__scope").textContent;

    /* The children are cloned rather than read as text, so the smaller
       "/mo" suffix survives into the card instead of flattening into the
       price. */
    var price = document.createElement("p");
    price.className = "pkg-card__price";
    Array.prototype.forEach.call(head.querySelector(".pkg__price").childNodes, function (node) {
      price.appendChild(node.cloneNode(true));
    });

    top.appendChild(name);
    top.appendChild(scope);
    top.appendChild(price);

    var termsSrc = head.querySelector(".pkg__terms");
    if (termsSrc) {
      var terms = document.createElement("p");
      terms.className = "pkg-card__terms";
      terms.textContent = termsSrc.textContent;
      top.appendChild(terms);
    }

    /* Clone the real CTA so href, target, rel and its screen-reader text
       all carry over, and only one of the two copies is ever visible. */
    var cta = head.querySelector(".btn");
    if (cta) {
      var copy = cta.cloneNode(true);
      copy.classList.add("btn--block");
      top.appendChild(copy);
    }

    var assureSrc = head.querySelector(".pkg__assure");
    if (assureSrc) {
      var assure = document.createElement("p");
      assure.className = "pkg-card__assure";
      assure.textContent = assureSrc.textContent;
      top.appendChild(assure);
    }
    card.appendChild(top);

    /* Only the services this package includes are listed, matching the
       design: there are no "Not included" rows in the mobile view. */
    var included = [];
    Array.prototype.forEach.call(rows, function (row) {
      var cell = row.cells[col + 1];
      if (cell && cell.classList.contains("is-included")) {
        included.push(row.cells[0].textContent.trim());
      }
    });
    if (!included.length) { cards.appendChild(card); return; }

    var acc = document.createElement("details");
    acc.className = "pkg-card__acc";

    var toggle = document.createElement("summary");
    toggle.className = "pkg-card__toggle";
    toggle.textContent = "Included services";

    var list = document.createElement("ul");
    list.className = "pkg-card__list";
    included.forEach(function (label) {
      var li = document.createElement("li");
      li.textContent = label;
      list.appendChild(li);
    });

    acc.appendChild(toggle);
    acc.appendChild(list);
    card.appendChild(acc);
    cards.appendChild(card);
  });

  pricing.insertBefore(cards, pricing.querySelector(".pricing__scroller"));
  pricing.classList.add("has-cards");
})();

/* Back-to-top control.

   Revealed once the Service Packages section has scrolled fully above the
   viewport, so it appears past the hero and the packages, as specified. */
(function () {
  "use strict";

  var btn = document.getElementById("backToTop");
  var marker = document.getElementById("services");
  if (!btn || !marker) { return; }

  /* Only becomes a real control once we know we can drive it. */
  btn.hidden = false;

  /* A passive scroll listener throttled to one read per animation frame.
     An IntersectionObserver would also work, but it only fires on crossings
     and so needs a separate pass to get the state right on load; this reads
     the same truth every time and is evaluated immediately below. */
  var queued = false;

  function update() {
    queued = false;
    btn.classList.toggle("is-visible", marker.getBoundingClientRect().bottom < 0);
  }

  function onScroll() {
    if (queued) { return; }
    queued = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  btn.addEventListener("click", function () {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });

    /* Send keyboard focus back to the top too, otherwise the next Tab would
       resume from the footer and the page would jump straight back down. */
    var top = document.getElementById("top");
    if (top) {
      top.setAttribute("tabindex", "-1");
      top.focus({ preventScroll: true });
    }
  });
})();

/* Flip cards in "What we do".

   Without this the two faces just stack, so the back copy is readable and
   indexable; the script turns them into a flip and only then reveals the
   toggle, so there is never a control that does nothing. */
(function () {
  "use strict";

  var cards = document.querySelectorAll(".flip-card");
  if (!cards.length) { return; }

  Array.prototype.forEach.call(cards, function (card) {
    var toggle = card.querySelector(".flip-card__toggle");
    var front = card.querySelector(".flip-card__face--front");
    var back = card.querySelector(".flip-card__face--back");
    if (!toggle || !front || !back) { return; }

    /* backface-visibility hides a face visually but leaves it in the
       accessibility tree and in the tab order, so hide it properly too. */
    function show(flipped) {
      card.classList.toggle("is-flipped", flipped);
      toggle.setAttribute("aria-pressed", String(flipped));
      front.inert = flipped;
      front.setAttribute("aria-hidden", String(flipped));
      back.inert = !flipped;
      back.setAttribute("aria-hidden", String(!flipped));
    }

    show(false);
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      show(toggle.getAttribute("aria-pressed") !== "true");
    });
  });
})();
