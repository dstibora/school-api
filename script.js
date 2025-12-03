const PIXABAY_API_KEY = '53528488-58bb0f2e84fa86312051d1438';
const PIXABAY_API_URL = 'https://pixabay.com/api/';

let currentPage = 1;
let currentQuery = '';
let totalHits = 0;
let allLoadedImages = [];
const IMAGES_PER_PAGE = 20;

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const resultsContainer = document.getElementById('results');
const resultsInfo = document.getElementById('results-info');
const favoritesGallery = document.getElementById('favorites-gallery');
const favoritesEmpty = document.getElementById('favorites-empty');
const loading = document.getElementById('loading');
const errorDiv = document.getElementById('error');
const navButtons = document.querySelectorAll('.nav-btn');
const searchSection = document.getElementById('search-section');
const favoritesSection = document.getElementById('favorites-section');
const pagination = document.getElementById('pagination');
const loadMoreBtn = document.getElementById('load-more-btn');

const filterType = document.getElementById('filter-type');
const filterOrientation = document.getElementById('filter-orientation');
const filterColor = document.getElementById('filter-color');

const modal = document.getElementById('image-modal');
const modalImage = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalAuthor = document.getElementById('modal-author');
const modalViews = document.getElementById('modal-views');
const modalLikes = document.getElementById('modal-likes');
const modalDownloads = document.getElementById('modal-downloads');
const modalDimensions = document.getElementById('modal-dimensions');
const modalType = document.getElementById('modal-type');
const modalFavoriteBtn = document.getElementById('modal-favorite-btn');
const modalDownloadLink = document.getElementById('modal-download-link');
const modalClose = document.querySelector('.modal-close');

let currentModalImage = null;

document.addEventListener('DOMContentLoaded', () => {
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const section = btn.dataset.section;
            switchSection(section);
        });
    });

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (query) {
            currentPage = 1;
            allLoadedImages = [];
            currentQuery = query;
            fetchData(query, true);
        }
    });

    [filterType, filterOrientation, filterColor].forEach(filter => {
        filter.addEventListener('change', () => {
            if (currentQuery) {
                currentPage = 1;
                allLoadedImages = [];
                fetchData(currentQuery, true);
            }
        });
    });

    loadMoreBtn.addEventListener('click', () => {
        currentPage++;
        fetchData(currentQuery, false);
    });

    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            closeModal();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }
    });

    modalFavoriteBtn.addEventListener('click', () => {
        if (currentModalImage) {
            toggleFavorite(currentModalImage.id, currentModalImage);
            updateModalFavoriteButton();
        }
    });

    loadFavorites();
});

function switchSection(section) {
    navButtons.forEach(btn => {
        if (btn.dataset.section === section) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    if (section === 'search') {
        searchSection.classList.add('active');
        favoritesSection.classList.remove('active');
    } else {
        searchSection.classList.remove('active');
        favoritesSection.classList.add('active');
        loadFavorites();
    }
}

function buildApiUrl(query, page) {
    let url = `${PIXABAY_API_URL}?key=${PIXABAY_API_KEY}&q=${encodeURIComponent(query)}&per_page=${IMAGES_PER_PAGE}&page=${page}`;
    
    const imageType = filterType.value;
    if (imageType !== 'all') {
        url += `&image_type=${imageType}`;
    }
    
    const orientation = filterOrientation.value;
    if (orientation !== 'all') {
        url += `&orientation=${orientation}`;
    }
    
    const color = filterColor.value;
    if (color) {
        url += `&colors=${color}`;
    }
    
    return url;
}

async function fetchData(query, isNewSearch) {
    showLoading();
    hideError();

    try {
        const url = buildApiUrl(query, currentPage);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`HTTP chyba! Status: ${response.status}`);
        }

        const data = await response.json();
        totalHits = data.totalHits;

        if (data.hits && data.hits.length > 0) {
            allLoadedImages = isNewSearch ? data.hits : [...allLoadedImages, ...data.hits];
            renderImages(data.hits, isNewSearch);
            updateResultsInfo();
            updatePagination();
        } else {
            if (isNewSearch) {
                showError('Nebyly nalezeny žádné obrázky pro zadaný dotaz.');
                resultsContainer.innerHTML = '';
                resultsInfo.classList.add('hidden');
                pagination.classList.add('hidden');
            }
        }
    } catch (error) {
        console.error('Chyba při načítání dat:', error);
        showError('Došlo k chybě při načítání obrázků. Zkontrolujte prosím API klíč a připojení k internetu.');
        if (isNewSearch) {
            resultsContainer.innerHTML = '';
        }
    } finally {
        hideLoading();
    }
}

function updateResultsInfo() {
    resultsInfo.textContent = `Zobrazeno ${allLoadedImages.length} z ${totalHits} obrázků`;
    resultsInfo.classList.remove('hidden');
}

function updatePagination() {
    const loadedCount = allLoadedImages.length;
    if (loadedCount < totalHits) {
        pagination.classList.remove('hidden');
        loadMoreBtn.textContent = `Načíst další obrázky (${totalHits - loadedCount} zbývá)`;
    } else {
        pagination.classList.add('hidden');
    }
}

function renderImages(images, isNewSearch) {
    if (isNewSearch) {
        resultsContainer.innerHTML = '';
    }

    images.forEach(image => {
        const imageCard = createImageCard(image);
        resultsContainer.appendChild(imageCard);
    });
}

function createImageCard(image) {
    const card = document.createElement('div');
    card.className = 'image-card';
    card.dataset.id = image.id;
    card.dataset.imageData = JSON.stringify(image);

    const isFavorite = isInFavorites(image.id);

    card.innerHTML = `
        <div class="image-wrapper" data-action="open-modal">
            <img src="${image.webformatURL}" alt="${image.tags}" loading="lazy">
            <div class="image-overlay">
                <span class="zoom-icon">+</span>
            </div>
        </div>
        <div class="image-info">
            <h3>${image.tags || 'Bez názvu'}</h3>
            <p class="author">Autor: ${image.user}</p>
            <div class="image-stats">
                <span class="stat" title="Zobrazení">${formatNumber(image.views)} zobr.</span>
                <span class="stat" title="Lajky">${formatNumber(image.likes)} lajků</span>
                <span class="stat" title="Stažení">${formatNumber(image.downloads)} stáž.</span>
            </div>
            <button class="favorite-btn ${isFavorite ? 'remove' : 'add'}">
                ${isFavorite ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}
            </button>
        </div>
    `;

    const imageWrapper = card.querySelector('.image-wrapper');
    imageWrapper.addEventListener('click', () => {
        openModal(image);
    });

    const btn = card.querySelector('.favorite-btn');
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFavorite(image.id, image);
    });

    return card;
}

function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

function openModal(image) {
    currentModalImage = image;
    
    modalImage.src = image.largeImageURL || image.webformatURL;
    modalTitle.textContent = image.tags || 'Bez názvu';
    modalAuthor.textContent = `Autor: ${image.user}`;
    modalViews.textContent = formatNumber(image.views);
    modalLikes.textContent = formatNumber(image.likes);
    modalDownloads.textContent = formatNumber(image.downloads);
    modalDimensions.textContent = `${image.imageWidth} x ${image.imageHeight} px`;
    modalType.textContent = image.type || 'Fotografie';
    modalDownloadLink.href = image.largeImageURL || image.webformatURL;
    
    updateModalFavoriteButton();
    
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
    currentModalImage = null;
}

function updateModalFavoriteButton() {
    if (currentModalImage) {
        const isFavorite = isInFavorites(currentModalImage.id);
        modalFavoriteBtn.className = `favorite-btn ${isFavorite ? 'remove' : 'add'}`;
        modalFavoriteBtn.textContent = isFavorite ? 'Odebrat z oblíbených' : 'Přidat do oblíbených';
    }
}

function getFavorites() {
    const favorites = localStorage.getItem('favorites');
    return favorites ? JSON.parse(favorites) : [];
}

function addFavorite(id, imageData) {
    const favorites = getFavorites();
    if (!favorites.find(fav => fav.id === id)) {
        favorites.push({ id, ...imageData });
        localStorage.setItem('favorites', JSON.stringify(favorites));
    }
}

function removeFavorite(id) {
    const favorites = getFavorites();
    const filtered = favorites.filter(fav => fav.id !== id);
    localStorage.setItem('favorites', JSON.stringify(filtered));
}

function isInFavorites(id) {
    const favorites = getFavorites();
    return favorites.some(fav => fav.id === id);
}

function toggleFavorite(id, imageData) {
    if (isInFavorites(id)) {
        removeFavorite(id);
    } else {
        addFavorite(id, imageData);
    }

    const cards = document.querySelectorAll(`[data-id="${id}"]`);
    cards.forEach(card => {
        const btn = card.querySelector('.favorite-btn');
        if (btn) {
            const isFavorite = isInFavorites(id);
            btn.className = `favorite-btn ${isFavorite ? 'remove' : 'add'}`;
            btn.textContent = isFavorite ? 'Odebrat z oblíbených' : 'Přidat do oblíbených';
        }
    });

    const currentSection = document.querySelector('.section.active');
    if (currentSection.id === 'favorites-section') {
        loadFavorites();
    }
}

function loadFavorites() {
    const favorites = getFavorites();
    favoritesGallery.innerHTML = '';

    if (favorites.length === 0) {
        favoritesEmpty.classList.remove('hidden');
        favoritesGallery.classList.add('hidden');
    } else {
        favoritesEmpty.classList.add('hidden');
        favoritesGallery.classList.remove('hidden');

        favorites.forEach(favorite => {
            const imageCard = createImageCard(favorite);
            favoritesGallery.appendChild(imageCard);
        });
    }
}

function showLoading() {
    loading.classList.remove('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

function hideError() {
    errorDiv.classList.add('hidden');
}
