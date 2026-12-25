(() => {
  const API = 'https://api.spaceflightnewsapi.net/v4/articles/?limit=18&ordering=-published_at';
  const featured = document.getElementById('news-featured');
  const list = document.getElementById('news-list');
  const updated = document.getElementById('news-updated');
  const count = document.getElementById('news-count');
  const refresh = document.getElementById('news-refresh');
  if (!featured || !list || !updated || !refresh) return;

  const dateLabel = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Date non précisée' :
      new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  };
  const safeUrl = value => {
    try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };
  const makeArticle = (article, isFeatured = false) => {
    const card = document.createElement('article');
    card.className = isFeatured ? 'news-feature-card' : 'news-card';
    const imageUrl = safeUrl(article.image_url);
    if (imageUrl) {
      const image = document.createElement('img');
      image.src = imageUrl; image.alt = ''; image.loading = 'lazy';
      image.onerror = () => image.remove();
      card.append(image);
    }
    const body = document.createElement('div'); body.className = 'news-card-body';
    const meta = document.createElement('div'); meta.className = 'news-meta';
    meta.textContent = [article.news_site || 'Média spatial', dateLabel(article.published_at)].join(' · ');
    const title = document.createElement('h3'); title.textContent = article.title || 'Article sans titre';
    const summary = document.createElement('p'); summary.textContent = article.summary || 'Aucun résumé fourni par la source.';
    const link = document.createElement('a'); link.className = 'text-button'; link.textContent = 'Lire l’article original ↗';
    const url = safeUrl(article.url);
    if (url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    else { link.textContent = 'Lien source indisponible'; link.setAttribute('aria-disabled', 'true'); }
    body.append(meta, title, summary, link); card.append(body);
    return card;
  };

  async function loadNews() {
    refresh.disabled = true; refresh.textContent = 'Chargement…';
    updated.textContent = 'Récupération des dernières publications…';
    list.replaceChildren();
    const loading = document.createElement('div'); loading.className = 'news-loading';
    loading.textContent = 'Chargement du fil spatial…'; list.append(loading);
    try {
      const response = await fetch(API, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(18000) });
      if (!response.ok) throw new Error('Service indisponible (HTTP ' + response.status + ')');
      const payload = await response.json();
      const articles = Array.isArray(payload.results) ? payload.results : [];
      if (!articles.length) throw new Error('Aucun article disponible pour le moment.');
      featured.replaceChildren(makeArticle(articles[0], true));
      list.replaceChildren(...articles.slice(1).map(article => makeArticle(article)));
      count.textContent = articles.length + ' ARTICLES';
      updated.textContent = 'Mis à jour le ' + new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
    } catch (error) {
      featured.replaceChildren();
      list.replaceChildren();
      const message = document.createElement('div'); message.className = 'news-error';
      message.textContent = 'Impossible de charger le fil pour le moment. ' + error.message + ' Réessaie dans quelques instants.';
      list.append(message);
      updated.textContent = 'Flux temporairement indisponible';
      count.textContent = '—';
    } finally {
      refresh.disabled = false; refresh.textContent = 'Actualiser ↻';
    }
  }
  refresh.addEventListener('click', loadNews);
  loadNews();
})();
