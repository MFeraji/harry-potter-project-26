// URL de base de l'API Wizard World
const API_BASE_URL = 'https://wizard-world-api' + '.herokuapp.com';

// Cache en mémoire pour éviter les appels API multiples (Bonus Caching)
const cache = {
    houses: null,
    houseDetails: {},
    wizards: null
};

// Associe chaque nom de maison à son image locale dans le dossier images/
const HOUSE_IMAGES = {
    gryffindor: 'images/gryffindor.png.jpg',
    slytherin: 'images/slytherin.png.jpg',
    hufflepuff: 'images/hufflepuff.png.png',
    ravenclaw: 'images/ravenclaw.png.jpg'
};

const appContainer = document.getElementById('app');

/**
 * Récupère toutes les maisons depuis l'API ou depuis le cache
 */
async function fetchHouses() {
  if (cache.houses) {
    return cache.houses;
  }

  const response = await fetch(`${API_BASE_URL}/Houses`);
  if (!response.ok) {
    throw new Error(`Erreur HTTP: ${response.status}`);
  }

  const data = await response.json();
  cache.houses = data;
  return data;
}

/**
 * Récupère les détails d'une maison spécifique par son ID (avec cache)
 */
async function fetchHouseById(id) {
  if (cache.houseDetails[id]) {
    return cache.houseDetails[id];
  }

  const response = await fetch(`${API_BASE_URL}/Houses/${id}`);
  if (!response.ok) {
    throw new Error(`Impossible de charger les détails de la maison.`);
  }

  const data = await response.json();
  cache.houseDetails[id] = data;
  return data;
}

/**
 * Bonus : Récupère les sorciers pour afficher ceux liés à la maison
 */
async function fetchWizards() {
  if (cache.wizards) {
    return cache.wizards;
  }

  const response = await fetch(`${API_BASE_URL}/Wizards`);
  if (!response.ok) return [];

  const data = await response.json();
  cache.wizards = data;
  return data;
}

/**
 * Affiche la page principale avec les 4 images cliquables
 */
async function renderHomePage() {
  appContainer.innerHTML = '<p class="loading">Chargement des maisons de Poudlard...</p>';

  try {
    const houses = await fetchHouses();

    const cardsHTML = houses.map(house => {
      const slug = house.name.toLowerCase();
      const imageSrc = HOUSE_IMAGES[slug] || 'images/gryffindor.png';

      return `
        <a href="#/house/${slug}" class="house-card" aria-label="Voir les détails de ${house.name}">
          <img src="${imageSrc}" alt="Blason de la maison ${house.name}">
          <h2>${house.name}</h2>
        </a>
      `;
    }).join('');

    appContainer.innerHTML = `
      <section aria-label="Liste des maisons">
        <div class="houses-grid">
          ${cardsHTML}
        </div>
      </section>
    `;
  } catch (error) {
    appContainer.innerHTML = `
      <div class="error-message" role="alert">
        <h2>Oups ! Une erreur est survenue.</h2>
        <p>Impossible de récupérer les données depuis l'API. Veuillez vérifier votre connexion et réessayer.</p>
      </div>
    `;
    console.error(error);
  }
}

/**
 * Affiche la page détaillée d'une maison sélectionnée
 */
async function renderHouseDetailPage(houseSlug) {
  appContainer.innerHTML = '<p class="loading">Chargement des détails de la maison...</p>';

  try {
    // 1. Récupérer la liste des maisons pour trouver l'ID correspondant au nom (ex: gryffindor)
    const houses = await fetchHouses();
    const matchedHouse = houses.find(h => h.name.toLowerCase() === houseSlug.toLowerCase());

    if (!matchedHouse) {
      appContainer.innerHTML = `
        <a href="#/" class="back-btn">← Retour à l'accueil</a>
        <div class="error-message" role="alert">
          <h2>Maison introuvable</h2>
          <p>La maison "${houseSlug}" n'existe pas à Poudlard.</p>
        </div>
      `;
      return;
    }

    // 2. Appel API supplémentaire pour obtenir les détails complets via /Houses/{id}
    const houseDetails = await fetchHouseById(matchedHouse.id);
    const wizards = await fetchWizards();

    // Filtrer quelques personnages connus liés à la maison (via leur nom de famille ou chefs)
    const houseWizards = wizards.filter(w =>
      houseDetails.heads?.some(head => head.lastName && w.lastName === head.lastName)
    ).slice(0, 8);

    const imageSrc = HOUSE_IMAGES[houseSlug.toLowerCase()] || 'images/gryffindor.png';
    const traitsHTML = houseDetails.traits && houseDetails.traits.length > 0
      ? houseDetails.traits.map(t => `<span class="badge">${t.name}</span>`).join('')
      : '<span>Aucun trait renseigné</span>';

    const headsNames = houseDetails.heads && houseDetails.heads.length > 0
      ? houseDetails.heads.map(h => `${h.firstName} ${h.lastName}`).join(', ')
      : 'Non renseigné';

    appContainer.innerHTML = `
      <a href="#/" class="back-btn">← Retour aux maisons</a>
      
      <article class="house-detail">
        <img src="${imageSrc}" alt="Blason officiel de ${houseDetails.name}">
        
        <div class="detail-info">
          <h2>${houseDetails.name}</h2>
          <ul class="info-list">
            <li><strong>Fondateur :</strong> ${houseDetails.founder || 'Inconnu'}</li>
            <li><strong>Couleurs :</strong> ${houseDetails.houseColours || 'Non renseignées'}</li>
            <li><strong>Animal emblème :</strong> ${houseDetails.animal || 'Inconnu'}</li>
            <li><strong>Élément :</strong> ${houseDetails.element || 'Inconnu'}</li>
            <li><strong>Fantôme :</strong> ${houseDetails.ghost || 'Inconnu'}</li>
            <li><strong>Salle commune :</strong> ${houseDetails.commonRoom || 'Inconnue'}</li>
            <li><strong>Directeurs de maison :</strong> ${headsNames}</li>
          </ul>
          <div>
            <strong>Traits de caractère :</strong>
            <div class="traits-list">${traitsHTML}</div>
          </div>
        </div>
      </article>

      ${houseWizards.length > 0 ? `
        <section class="wizards-section">
          <h3>Personnages et lignées célèbres liés à ${houseDetails.name}</h3>
          <div class="wizards-grid">
            ${houseWizards.map(w => `
              <div class="wizard-item">${w.firstName || ''} ${w.lastName || ''}</div>
            `).join('')}
          </div>
        </section>
      ` : ''}
    `;
  } catch (error) {
    appContainer.innerHTML = `
      <a href="#/" class="back-btn">← Retour à l'accueil</a>
      <div class="error-message" role="alert">
        <h2>Erreur de chargement</h2>
        <p>Impossible de récupérer les informations de cette maison depuis l'API.</p>
      </div>
    `;
    console.error(error);
  }
}

/**
 * Routeur côté client (gère les URLs comme #/ et #/house/gryffindor)
 */
function handleRoute() {
  const hash = window.location.hash || '#/';

  if (hash.startsWith('#/house/')) {
    const houseSlug = hash.replace('#/house/', '').trim();
    renderHouseDetailPage(houseSlug);
  } else {
    renderHomePage();
  }
}

// Écouter les changements d'URL et le chargement initial
window.addEventListener('hashchange', handleRoute);
window.addEventListener('DOMContentLoaded', handleRoute)