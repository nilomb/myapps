(() => {
  const USER = "nilomb";
  const API = `https://api.github.com/users/${USER}/repos?per_page=100&type=owner&sort=full_name`;

  const EXCLUDED = new Set(
    [
      "myapps",
      "decrypto-scoresheet",
      "decrypto-multiplayer",
      "pianoalimentare",
    ].map((name) => name.toLowerCase())
  );

  const CATALOG = {
    "puerto-rico-2014": {
      title: "Puerto Rico",
      description: "Guida rapida per Puerto Rico, edizione 2014.",
      category: "guide",
      url: "https://nilomb.github.io/puerto-rico-2014/",
    },
    flip7: {
      title: "Flip 7",
      description: "Tabellone LED e segnapunti per Flip 7.",
      category: "giochi",
      url: "https://nilomb.github.io/flip7/",
    },
    corinth: {
      title: "Corinth",
      description: "Lancia dadi e supporto per le partite di Corinth.",
      category: "giochi",
      url: "https://nilomb.github.io/corinth/",
    },
    "decrypto-multiplayer-main": {
      title: "Decrypto multiplayer",
      description: "Partita multiplayer in tempo reale a Decrypto.",
      category: "giochi",
      url: "https://nilomb.github.io/Decrypto-multiplayer-main/",
    },
    "decrypto-italiano": {
      title: "Decrypto italiano",
      description: "Versione italiana di Decrypto da usare al tavolo.",
      category: "giochi",
      url: "https://nilomb.github.io/decrypto-italiano/",
    },
    wavelita: {
      title: "Wavelita",
      description: "Versione italiana del gioco Wavelength.",
      category: "giochi",
      url: "https://nilomb.github.io/wavelita/",
    },
  };

  const FALLBACK = Object.entries(CATALOG).map(([repo, meta]) => ({
    repo,
    ...meta,
  }));

  const els = {
    q: document.getElementById("q"),
    filters: document.getElementById("filters"),
    status: document.getElementById("status"),
    grid: document.getElementById("elenco"),
    empty: document.getElementById("empty"),
    altro: document.querySelector('[data-filter="altro"]'),
  };

  let pages = FALLBACK.slice();
  let filter = "tutte";

  function pagesUrl(repo) {
    if (repo.name.toLowerCase() === `${USER}.github.io`) {
      return `https://${USER}.github.io/`;
    }
    if (repo.homepage && /^https:\/\/nilomb\.github\.io\//i.test(repo.homepage)) {
      return repo.homepage.endsWith("/") ? repo.homepage : `${repo.homepage}/`;
    }
    return `https://${USER}.github.io/${repo.name}/`;
  }

  function humanize(name) {
    return name
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  function fromRepo(repo) {
    const key = repo.name.toLowerCase();
    const known = CATALOG[key] || CATALOG[repo.name];
    if (known) {
      return { repo: repo.name, ...known };
    }
    return {
      repo: repo.name,
      title: humanize(repo.name),
      description: repo.description || "Pagina pubblicata su GitHub Pages.",
      category: "altro",
      url: pagesUrl(repo),
    };
  }

  function isPublicPages(repo) {
    return repo && repo.has_pages === true && repo.private !== true;
  }

  function isExcluded(name) {
    return EXCLUDED.has(String(name).toLowerCase());
  }

  async function fetchAllRepos() {
    const repos = [];
    let url = API;
    while (url) {
      const response = await fetch(url, {
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!response.ok) {
        throw new Error(`GitHub ${response.status}`);
      }
      const batch = await response.json();
      repos.push(...batch);
      const link = response.headers.get("Link") || "";
      const next = link.split(",").find((part) => part.includes('rel="next"'));
      url = next ? next.split(";")[0].trim().slice(1, -1) : "";
    }
    return repos;
  }

  function matches(page, query) {
    if (filter !== "tutte" && page.category !== filter) return false;
    if (!query) return true;
    const hay = `${page.title} ${page.description} ${page.repo}`.toLowerCase();
    return hay.includes(query);
  }

  function render() {
    const query = els.q.value.trim().toLowerCase();
    const visible = pages.filter((page) => matches(page, query));
    const hasAltro = pages.some((page) => page.category === "altro");
    els.altro.hidden = !hasAltro;
    if (!hasAltro && filter === "altro") {
      filter = "tutte";
      setActiveChip("tutte");
    }

    els.grid.innerHTML = visible
      .map(
        (page) => `
        <a class="card" href="${page.url}">
          <div class="card-top">
            <h2>${escapeHtml(page.title)}</h2>
            <span class="tag">${labelFor(page.category)}</span>
          </div>
          <p>${escapeHtml(page.description)}</p>
          <span class="go">Apri la pagina →</span>
        </a>`
      )
      .join("");

    els.empty.hidden = visible.length > 0;
  }

  function labelFor(category) {
    if (category === "guide") return "Guida";
    if (category === "giochi") return "Gioco";
    return "Pagina";
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function setActiveChip(next) {
    els.filters.querySelectorAll(".chip").forEach((chip) => {
      const active = chip.dataset.filter === next;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });
  }

  function setStatus(text, kind) {
    els.status.textContent = text;
    els.status.classList.remove("is-live", "is-fallback");
    if (kind) els.status.classList.add(kind);
  }

  async function load() {
    render();
    try {
      const repos = await fetchAllRepos();
      const next = repos
        .filter(isPublicPages)
        .filter((repo) => !isExcluded(repo.name))
        .map(fromRepo)
        .sort((a, b) => a.title.localeCompare(b.title, "it"));
      if (!next.length) {
        throw new Error("Nessuna pagina pubblica");
      }
      pages = next;
      setStatus("Elenco aggiornato da GitHub.", "is-live");
    } catch (error) {
      pages = FALLBACK.slice();
      setStatus("GitHub non risponde: mostro l’elenco di riserva.", "is-fallback");
    }
    render();
  }

  els.q.addEventListener("input", render);
  els.filters.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    filter = chip.dataset.filter;
    setActiveChip(filter);
    render();
  });

  load();
})();
