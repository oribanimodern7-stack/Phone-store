// M&M Phone Store - Main Application JavaScript
// Handles product display, filtering, cart, and interactions

// Global Variables
let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
const productsPerPage = 20;
let cart = [];
let currentView = 'grid';

// WhatsApp Business Numbers
const WHATSAPP_NUMBERS = {
    primary: '256705006440',
    secondary: '971523605973'
};

// Use primary number by default
const WHATSAPP_NUMBER = WHATSAPP_NUMBERS.primary;

// Initialize App
document.addEventListener('DOMContentLoaded', function() {
    loadProducts();
    loadCart();
    updateCartCount();
    loadLogo();
    
    // Auto-convert phone numbers to WhatsApp links
    convertPhoneLinks();
});

// Load Products
function loadProducts() {
    if (typeof products !== 'undefined') {
        allProducts = products;
        filteredProducts = [...allProducts];
        filterProducts();
    } else {
        console.error('Products not loaded');
        document.getElementById('productGrid').innerHTML = '<div class="loading"><p>Error loading products</p></div>';
    }
}

// Filter Products
function filterProducts() {
    const category = document.getElementById('categoryFilter')?.value || 'all';
    const subCategory = document.getElementById('subCategoryFilter')?.value || 'all';
    const priceRange = document.getElementById('priceFilter')?.value || 'all';
    const sortBy = document.getElementById('sortFilter')?.value || 'featured';
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    
    // Start with all products
    filteredProducts = [...allProducts];
    
    // Filter by category
    if (category !== 'all') {
        filteredProducts = filteredProducts.filter(p => p.category === category);
    }
    
    // Filter by subcategory
    if (subCategory !== 'all') {
        filteredProducts = filteredProducts.filter(p => p.subCategory === subCategory);
    }
    
    // Filter by price range (UGX)
    if (priceRange !== 'all') {
        const [min, max] = priceRange.split('-').map(Number);
        filteredProducts = filteredProducts.filter(p => {
            const price = p.pricing?.ugx || p.price || 0;
            return price >= min && price <= max;
        });
    }
    
    // Filter by price range (USD)
    const priceRangeUSD = document.getElementById('priceFilterUSD')?.value || 'all';
    if (priceRangeUSD !== 'all') {
        const [min, max] = priceRangeUSD.split('-').map(Number);
        filteredProducts = filteredProducts.filter(p => {
            const price = p.pricing?.usd || ((p.pricing?.ugx || p.price || 0) / 3700);
            return price >= min && price <= max;
        });
    }
    
    // Filter by price range (AED)
    const priceRangeAED = document.getElementById('priceFilterAED')?.value || 'all';
    if (priceRangeAED !== 'all') {
        const [min, max] = priceRangeAED.split('-').map(Number);
        filteredProducts = filteredProducts.filter(p => {
            const price = p.pricing?.aed || p.price || 0;
            return price >= min && price <= max;
        });
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredProducts = filteredProducts.filter(p => 
            p.name.toLowerCase().includes(searchTerm) ||
            p.brand.toLowerCase().includes(searchTerm) ||
            (p.description && p.description.toLowerCase().includes(searchTerm))
        );
    }
    
    // Sort products
    switch(sortBy) {
        case 'all':
            // No sorting, show all as is
            break;
        case 'price-low':
            filteredProducts.sort((a, b) => (a.pricing?.ugx || a.price) - (b.pricing?.ugx || b.price));
            break;
        case 'price-high':
            filteredProducts.sort((a, b) => (b.pricing?.ugx || b.price) - (a.pricing?.ugx || a.price));
            break;
        case 'newest':
            filteredProducts.sort((a, b) => new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0));
            break;
        case 'rating':
            filteredProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
            break;
        case 'name-az':
            filteredProducts.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'name-za':
            filteredProducts.sort((a, b) => b.name.localeCompare(a.name));
            break;
        case 'featured':
        default:
            // Featured - prioritize featured and hot deals
            filteredProducts.sort((a, b) => {
                if (a.featured && !b.featured) return -1;
                if (!a.featured && b.featured) return 1;
                if (a.hotDeals && !b.hotDeals) return -1;
                if (!a.hotDeals && b.hotDeals) return 1;
                return 0;
            });
    }
    
    // Reset to first page
    currentPage = 1;
    
    // Display products
    displayProducts();
    updateResultsCount();
}

// Display Products
function displayProducts() {
    const grid = document.getElementById('productGrid');
    if (!grid) return;
    
    const startIndex = (currentPage - 1) * productsPerPage;
    const endIndex = startIndex + productsPerPage;
    const pageProducts = filteredProducts.slice(startIndex, endIndex);
    
    if (pageProducts.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 60px 20px;">
                <i class="fas fa-search" style="font-size: 60px; color: #ddd; margin-bottom: 20px;"></i>
                <h3>No products found</h3>
                <p style="color: #666;">Try adjusting your filters or search terms</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = pageProducts.map(product => createProductCard(product)).join('');
    
    // Generate pagination
    generatePagination();
}

// Create Product Card
function createProductCard(product) {
    const price = product.pricing?.ugx || product.price || 0;
    const priceUSD = product.pricing?.usd || (price / 3700).toFixed(2);
    const priceAED = product.pricing?.aed || (price / 1000).toFixed(2);
    
    const stock = product.stock || 0;
    const stockClass = stock > 0 ? 'product-stock' : 'product-stock out-of-stock';
    const stockText = stock > 0 ? `In Stock (${stock})` : 'Out of Stock';
    
    const rating = product.rating || 4.5;
    const stars = '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
    
    const badge = product.badge || '';
    const badgeClass = badge.toLowerCase();
    
    const condition = product.condition || 'new';
    const conditionBadge = condition === 'new' ? '<span style="background: #4caf50; color: white; padding: 2px 8px; border-radius: 4px; font-size: 10px; margin-left: 5px;">NEW</span>' : '<span style="background: #ff9800; color: white; padding: 2px 8px; border-radius: 4px; font-size: 10px; margin-left: 5px;">USED</span>';
    
    return `
        <div class="product-card">
            ${badge ? `<div class="product-badge ${badgeClass}">${badge}</div>` : ''}
            <div class="product-image-container">
                <img src="${product.image}" alt="${product.name}" class="product-image" 
                     onclick="showProductDetail('${product.id}')" 
                     onerror="this.src='https://via.placeholder.com/400x400?text=No+Image'"
                     style="cursor: pointer;"
                     title="Click to view details">
            </div>
            <div class="product-info">
                <div class="product-brand">${product.brand}</div>
                <div class="product-name" onclick="showProductDetail('${product.id}')">${product.name} ${conditionBadge}</div>
                ${product.storage ? `<div class="product-storage">${product.storage} ${product.ram ? '| ' + product.ram : ''}</div>` : ''}
                <div class="product-rating">
                    <span class="stars">${stars}</span>
                    <span class="rating-count">(${rating})</span>
                </div>
                <div class="product-price">
                    <div class="price-main">
                        <span class="price-ugx">${formatPrice(price)} UGX</span>
                    </div>
                    <div class="price-currencies">
                        <span class="price-item">
                            <i class="fas fa-dollar-sign"></i>
                            ${priceUSD} USD
                        </span>
                        <span class="price-item">
                            <i class="fas fa-coins"></i>
                            ${priceAED} AED
                        </span>
                    </div>
                </div>
                <div class="${stockClass}">${stockText}</div>
                <div class="product-actions">
                    <button class="btn btn-primary" onclick="addToCart('${product.id}')" ${stock <= 0 ? 'disabled' : ''}>
                        <i class="fas fa-cart-plus"></i>
                        Add to Cart
                    </button>
                    <button class="btn btn-details" onclick="showProductDetail('${product.id}')">
                        <i class="fas fa-info-circle"></i>
                        View Details
                    </button>
                    <button class="btn btn-whatsapp btn-block" onclick="orderWhatsApp('${product.id}')">
                        <i class="fab fa-whatsapp"></i>
                        Order via WhatsApp
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Show Product Detail Modal
function showProductDetail(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    
    const price = product.pricing?.ugx || product.price || 0;
    const priceUSD = product.pricing?.usd || (price / 3700).toFixed(2);
    const priceAED = product.pricing?.aed || (price / 1000).toFixed(2);
    
    const stock = product.stock || 0;
    const stockClass = stock > 0 ? 'product-stock' : 'product-stock out-of-stock';
    const stockText = stock > 0 ? `In Stock (${stock} units available)` : 'Out of Stock';
    
    const rating = product.rating || 4.5;
    const stars = '★'.repeat(Math.floor(rating)) + '☆'.repeat(5 - Math.floor(rating));
    
    const photos = product.photos || [product.image];
    
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <div class="product-detail">
            <div class="product-detail-images">
                <img src="${photos[0]}" alt="${product.name}" class="main-image" id="mainImage"
                     onclick="zoomImage('${photos[0]}')"
                     onerror="this.src='https://via.placeholder.com/400x400?text=No+Image'"
                     title="Click to zoom">
                ${photos.length > 1 ? `
                    <div class="thumbnail-images">
                        ${photos.map((photo, index) => `
                            <img src="${photo}" alt="${product.name}" class="thumbnail ${index === 0 ? 'active' : ''}" 
                                 onclick="changeMainImage('${photo}', this)"
                                 onerror="this.src='https://via.placeholder.com/100x100?text=No+Image'"
                                 title="Click to view">
                        `).join('')}
                    </div>
                ` : ''}
                <div class="image-zoom-overlay" id="imageZoomOverlay" onclick="closeZoom()">
                    <img src="" id="zoomedImage" alt="Zoomed image">
                </div>
            </div>
            <div class="product-detail-info">
                <div class="product-detail-brand">${product.brand}</div>
                <h2>${product.name}</h2>
                <div class="product-detail-rating">
                    <span class="stars">${stars}</span>
                    <span>(${rating} rating)</span>
                </div>
                <div class="product-detail-price">
                    <h3>${formatPrice(price)} UGX</h3>
                    <div class="product-detail-currencies">
                        <span><i class="fas fa-dollar-sign"></i> ${priceUSD} USD</span>
                        <span><i class="fas fa-coins"></i> ${priceAED} AED</span>
                    </div>
                </div>
                <div class="product-detail-stock">
                    <span class="${stockClass}">${stockText}</span>
                </div>
                ${product.description ? `<p style="margin-bottom: 20px; line-height: 1.6;">${product.description}</p>` : ''}
                ${product.features && product.features.length > 0 ? `
                    <div class="product-detail-features">
                        <h4>Key Features:</h4>
                        <ul>
                            ${product.features.map(feature => `
                                <li><i class="fas fa-check"></i> ${feature}</li>
                            `).join('')}
                        </ul>
                    </div>
                ` : ''}
                <div class="product-detail-actions">
                    <button class="btn btn-primary" onclick="addToCart('${product.id}'); closeModal();" ${stock <= 0 ? 'disabled' : ''}>
                        <i class="fas fa-cart-plus"></i>
                        Add to Cart
                    </button>
                    <button class="btn btn-whatsapp" onclick="orderWhatsApp('${product.id}')">
                        <i class="fab fa-whatsapp"></i>
                        Order via WhatsApp
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('productModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Change Main Image
function changeMainImage(src, thumbnail) {
    const mainImage = document.getElementById('mainImage');
    mainImage.src = src;
    mainImage.onclick = function() { zoomImage(src); };
    document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active'));
    thumbnail.classList.add('active');
}

// Zoom Image
function zoomImage(src) {
    const overlay = document.getElementById('imageZoomOverlay');
    const zoomedImg = document.getElementById('zoomedImage');
    zoomedImg.src = src;
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

// Close Zoom
function closeZoom() {
    const overlay = document.getElementById('imageZoomOverlay');
    overlay.classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Close Modal
function closeModal() {
    document.getElementById('productModal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

// Add to Cart
function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    saveCart();
    updateCartCount();
    updateCartDisplay();
    
    // Show notification
    showNotification('Product added to cart!');
}

// Remove from Cart
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    saveCart();
    updateCartCount();
    updateCartDisplay();
}

// Update Cart Quantity
function updateCartQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (!item) return;
    
    item.quantity += change;
    
    if (item.quantity <= 0) {
        removeFromCart(productId);
    } else {
        saveCart();
        updateCartDisplay();
    }
}

// Update Cart Display
function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Your cart is empty</p>
            </div>
        `;
        cartTotal.textContent = '0 UGX';
        return;
    }
    
    let total = 0;
    
    cartItems.innerHTML = cart.map(item => {
        const price = item.pricing?.ugx || item.price || 0;
        const itemTotal = price * item.quantity;
        total += itemTotal;
        
        return `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}" class="cart-item-image"
                     onerror="this.src='https://via.placeholder.com/80x80?text=No+Image'">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${formatPrice(price)} UGX</div>
                    <div class="cart-item-actions">
                        <button class="qty-btn" onclick="updateCartQuantity('${item.id}', -1)">-</button>
                        <span class="cart-item-qty">${item.quantity}</span>
                        <button class="qty-btn" onclick="updateCartQuantity('${item.id}', 1)">+</button>
                        <button class="remove-btn" onclick="removeFromCart('${item.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    cartTotal.textContent = formatPrice(total) + ' UGX';
}

// Toggle Cart
function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    cartSidebar.classList.toggle('active');
    updateCartDisplay();
}

// Update Cart Count
function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = count;
}

// Save Cart to LocalStorage
function saveCart() {
    localStorage.setItem('mmstore_cart', JSON.stringify(cart));
}

// Load Cart from LocalStorage
function loadCart() {
    const savedCart = localStorage.getItem('mmstore_cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
    }
}

// Checkout via WhatsApp
function checkoutWhatsApp() {
    if (cart.length === 0) {
        alert('Your cart is empty!');
        return;
    }
    
    // Redirect to order form
    window.location.href = 'order-form.html';
}

// Order Single Product via WhatsApp
function orderWhatsApp(productId) {
    // Redirect to order form
    window.location.href = `order-form.html?product=${productId}`;
}

// Search Products
function searchProducts() {
    filterProducts();
}

// Generate Pagination
function generatePagination() {
    const pagination = document.getElementById('pagination');
    if (!pagination) return;
    
    const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = '';
    
    // Previous button
    if (currentPage > 1) {
        html += `<button class="page-btn" onclick="changePage(${currentPage - 1})">
            <i class="fas fa-chevron-left"></i>
        </button>`;
    }
    
    // Page numbers
    const maxVisible = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    
    if (endPage - startPage < maxVisible - 1) {
        startPage = Math.max(1, endPage - maxVisible + 1);
    }
    
    if (startPage > 1) {
        html += `<button class="page-btn" onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            html += `<span class="page-btn" style="border: none; cursor: default;">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            html += `<span class="page-btn" style="border: none; cursor: default;">...</span>`;
        }
        html += `<button class="page-btn" onclick="changePage(${totalPages})">${totalPages}</button>`;
    }
    
    // Next button
    if (currentPage < totalPages) {
        html += `<button class="page-btn" onclick="changePage(${currentPage + 1})">
            <i class="fas fa-chevron-right"></i>
        </button>`;
    }
    
    pagination.innerHTML = html;
}

// Change Page
function changePage(page) {
    currentPage = page;
    displayProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Update Results Count
function updateResultsCount() {
    const resultsCount = document.getElementById('resultsCount');
    if (resultsCount) {
        resultsCount.textContent = `Showing ${filteredProducts.length} products`;
    }
}

// Toggle View (Grid/List)
function toggleView() {
    currentView = currentView === 'grid' ? 'list' : 'grid';
    const grid = document.getElementById('productGrid');
    const icon = document.getElementById('viewIcon');
    
    if (currentView === 'list') {
        grid.style.gridTemplateColumns = '1fr';
        icon.className = 'fas fa-th';
    } else {
        grid.style.gridTemplateColumns = '';
        icon.className = 'fas fa-list';
    }
}

// Format Price
function formatPrice(price) {
    return new Intl.NumberFormat('en-UG').format(price);
}

// Show Notification
function showNotification(message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: #4caf50;
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 9999;
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Convert Phone Links to WhatsApp
function convertPhoneLinks() {
    // Auto-convert phone numbers in footer and contact sections
    const phoneNumbers = [
        { number: '+256705006440', whatsapp: '256705006440' },
        { number: '+971523605973', whatsapp: '971523605973' }
    ];
    
    document.querySelectorAll('a[href^="tel:"]').forEach(link => {
        const phone = link.href.replace('tel:', '').replace(/\D/g, '');
        link.href = `https://wa.me/${phone}`;
        link.target = '_blank';
        link.classList.add('whatsapp-link');
    });
    
    // Add both numbers to footer if not already there
    const footerContact = document.querySelector('.footer-section');
    if (footerContact && !footerContact.querySelector('.whatsapp-numbers')) {
        const numbersHTML = `
            <div class="whatsapp-numbers" style="margin-top: 10px;">
                <p><i class="fab fa-whatsapp"></i> <a href="https://wa.me/256705006440" class="whatsapp-link" target="_blank">+256 705 006 440</a></p>
                <p><i class="fab fa-whatsapp"></i> <a href="https://wa.me/971523605973" class="whatsapp-link" target="_blank">+971 52 360 5973</a></p>
            </div>
        `;
        footerContact.innerHTML += numbersHTML;
    }
}

// Load Logo
function loadLogo() {
    const savedLogo = localStorage.getItem('mmstore_logo');
    if (savedLogo) {
        const logoDisplay = document.getElementById('logoDisplay');
        logoDisplay.innerHTML = `<img src="${savedLogo}" alt="Logo" style="width: 100%; height: 100%; object-fit: cover;">`;
    }
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Handle search on Enter key
document.getElementById('searchInput')?.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        searchProducts();
    }
});

// Close modal on outside click
document.getElementById('productModal')?.addEventListener('click', function(e) {
    if (e.target === this) {
        closeModal();
    }
});

// Close cart on outside click
document.addEventListener('click', function(e) {
    const cartSidebar = document.getElementById('cartSidebar');
    const cartBtn = e.target.closest('.header-btn');
    
    if (cartSidebar.classList.contains('active') && 
        !cartSidebar.contains(e.target) && 
        !cartBtn) {
        cartSidebar.classList.remove('active');
    }
});