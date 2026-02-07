// M&M Phone Store - Admin Panel JavaScript

// Admin Password (CHANGE THIS FOR SECURITY!)
const ADMIN_PASSWORD = 'admin123';

let adminProducts = [];
let isLoggedIn = false;

// Initialize Admin Panel
document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
});

// Check if admin is logged in
function checkAdminAuth() {
    const loggedIn = sessionStorage.getItem('admin_logged_in');
    if (loggedIn === 'true') {
        isLoggedIn = true;
        showAdminPanel();
    } else {
        showLoginScreen();
    }
}

// Admin Login
function adminLogin(event) {
    event.preventDefault();
    const password = document.getElementById('adminPassword').value;
    const savedPassword = localStorage.getItem('admin_password') || ADMIN_PASSWORD;
    
    if (password === savedPassword) {
        sessionStorage.setItem('admin_logged_in', 'true');
        isLoggedIn = true;
        showAdminPanel();
    } else {
        document.getElementById('loginError').style.display = 'flex';
        document.getElementById('adminPassword').value = '';
    }
}

// Admin Logout
function adminLogout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('admin_logged_in');
        isLoggedIn = false;
        showLoginScreen();
    }
}

// Show Login Screen
function showLoginScreen() {
    document.getElementById('loginContainer').style.display = 'flex';
    document.getElementById('adminContainer').style.display = 'none';
}

// Show Admin Panel
function showAdminPanel() {
    document.getElementById('loginContainer').style.display = 'none';
    document.getElementById('adminContainer').style.display = 'block';
    loadAdminProducts();
    updateDashboard();
    loadAdminLogo();
    loadDeliverySettings();
}

// Load products for admin
function loadAdminProducts() {
    if (typeof products !== 'undefined') {
        // Load from products.js or localStorage
        const savedProducts = localStorage.getItem('mmstore_products');
        if (savedProducts) {
            adminProducts = JSON.parse(savedProducts);
        } else {
            adminProducts = [...products];
            saveProducts();
        }
        displayAdminProducts();
        displayStockList();
    }
}

// Save products to localStorage
function saveProducts() {
    localStorage.setItem('mmstore_products', JSON.stringify(adminProducts));
    // Update the global products variable
    products = [...adminProducts];
}

// Switch tabs
function switchTab(tabName) {
    // Hide all sections
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(tabName).classList.add('active');
    
    // Add active class to clicked tab
    event.target.classList.add('active');
    
    // Update data when switching to certain tabs
    if (tabName === 'dashboard') {
        updateDashboard();
    } else if (tabName === 'products') {
        displayAdminProducts();
    } else if (tabName === 'stock') {
        displayStockList();
    }
}

// Update Dashboard
function updateDashboard() {
    const totalProducts = adminProducts.length;
    const inStock = adminProducts.filter(p => (p.stock || 0) > 0).length;
    const outOfStock = adminProducts.filter(p => (p.stock || 0) === 0).length;
    const categories = [...new Set(adminProducts.map(p => p.category))].length;
    
    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('inStockProducts').textContent = inStock;
    document.getElementById('outOfStockProducts').textContent = outOfStock;
    document.getElementById('totalCategories').textContent = categories;
}

// Display products in admin panel
function displayAdminProducts() {
    const productList = document.getElementById('productList');
    
    if (adminProducts.length === 0) {
        productList.innerHTML = '<p style="text-align: center; padding: 40px; color: #666;">No products found</p>';
        return;
    }
    
    productList.innerHTML = adminProducts.map(product => {
        const price = product.pricing?.ugx || product.price || 0;
        const stock = product.stock || 0;
        
        return `
            <div class="product-item">
                <img src="${product.image}" alt="${product.name}"
                     onerror="this.src='https://via.placeholder.com/80x80?text=No+Image'">
                <div class="product-item-info">
                    <div class="product-item-name">${product.name}</div>
                    <div class="product-item-details">
                        ${product.brand} | ${product.category} | Stock: ${stock} | ${formatPrice(price)} UGX
                    </div>
                </div>
                <div class="product-item-actions">
                    <button class="btn-admin btn-admin-primary" onclick="editProduct('${product.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-admin btn-admin-danger" onclick="deleteProduct('${product.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Search products in admin
function searchAdminProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const filtered = adminProducts.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        p.brand.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
    );
    
    const productList = document.getElementById('productList');
    
    if (filtered.length === 0) {
        productList.innerHTML = '<p style="text-align: center; padding: 40px; color: #666;">No products found</p>';
        return;
    }
    
    productList.innerHTML = filtered.map(product => {
        const price = product.pricing?.ugx || product.price || 0;
        const stock = product.stock || 0;
        
        return `
            <div class="product-item">
                <img src="${product.image}" alt="${product.name}"
                     onerror="this.src='https://via.placeholder.com/80x80?text=No+Image'">
                <div class="product-item-info">
                    <div class="product-item-name">${product.name}</div>
                    <div class="product-item-details">
                        ${product.brand} | ${product.category} | Stock: ${stock} | ${formatPrice(price)} UGX
                    </div>
                </div>
                <div class="product-item-actions">
                    <button class="btn-admin btn-admin-primary" onclick="editProduct('${product.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-admin btn-admin-danger" onclick="deleteProduct('${product.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Add new product
function addProduct(event) {
    event.preventDefault();
    
    const form = event.target;
    const formData = new FormData(form);
    
    // Get photos data
    const photosDataStr = formData.get('photos') || '[]';
    let photosArray = [];
    try {
        photosArray = JSON.parse(photosDataStr);
    } catch (e) {
        photosArray = [];
    }
    
    // If no additional photos, use main image
    if (photosArray.length === 0) {
        photosArray = [formData.get('image')];
    } else {
        // Add main image to beginning
        photosArray.unshift(formData.get('image'));
    }
    
    const newProduct = {
        id: 'product_' + Date.now(),
        name: formData.get('name'),
        brand: formData.get('brand'),
        category: formData.get('category'),
        condition: formData.get('condition') || 'new',
        storage: formData.get('storage') || 'N/A',
        ram: formData.get('ram') || 'N/A',
        camera: formData.get('camera') || 'N/A',
        battery: formData.get('battery') || 'N/A',
        stock: parseInt(formData.get('stock')) || 0,
        description: formData.get('description') || '',
        image: formData.get('image'),
        badge: formData.get('badge') || '',
        rating: parseFloat(formData.get('rating')) || 4.5,
        dateAdded: new Date().toISOString().split('T')[0],
        featured: false,
        hotDeals: false,
        photos: photosArray,
        features: [],
        pricing: {
            ugx: parseInt(formData.get('price_ugx')) || 0,
            usd: parseFloat(formData.get('price_usd')) || 0,
            aed: parseFloat(formData.get('price_aed')) || 0
        },
        price: parseInt(formData.get('price_ugx')) || 0
    };
    
    adminProducts.push(newProduct);
    saveProducts();
    
    showAlert('success', 'Product added successfully!');
    form.reset();
    
    // Clear image previews
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('additionalPreview').innerHTML = '';
    additionalImagesData = [];
    
    updateDashboard();
    displayAdminProducts();
}

// Edit product
function editProduct(productId) {
    const product = adminProducts.find(p => p.id === productId);
    if (!product) return;
    
    // Switch to add product tab and populate form
    switchTab('add-product');
    
    const form = document.getElementById('addProductForm');
    form.name.value = product.name;
    form.brand.value = product.brand;
    form.category.value = product.category;
    form.storage.value = product.storage || '';
    form.ram.value = product.ram || '';
    form.camera.value = product.camera || '';
    form.battery.value = product.battery || '';
    form.stock.value = product.stock || 0;
    form.price_ugx.value = product.pricing?.ugx || product.price || 0;
    form.price_usd.value = product.pricing?.usd || 0;
    form.price_aed.value = product.pricing?.aed || 0;
    form.description.value = product.description || '';
    form.image.value = product.image || '';
    form.badge.value = product.badge || '';
    form.rating.value = product.rating || 4.5;
    
    // Change form submit to update instead of add
    form.onsubmit = function(e) {
        e.preventDefault();
        updateProduct(productId, form);
    };
    
    // Change button text
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Product';
    submitBtn.classList.remove('btn-admin-success');
    submitBtn.classList.add('btn-admin-primary');
}

// Update product
function updateProduct(productId, form) {
    const formData = new FormData(form);
    const productIndex = adminProducts.findIndex(p => p.id === productId);
    
    if (productIndex === -1) return;
    
    adminProducts[productIndex] = {
        ...adminProducts[productIndex],
        name: formData.get('name'),
        brand: formData.get('brand'),
        category: formData.get('category'),
        storage: formData.get('storage') || 'N/A',
        ram: formData.get('ram') || 'N/A',
        camera: formData.get('camera') || 'N/A',
        battery: formData.get('battery') || 'N/A',
        stock: parseInt(formData.get('stock')) || 0,
        description: formData.get('description') || '',
        image: formData.get('image'),
        badge: formData.get('badge') || '',
        rating: parseFloat(formData.get('rating')) || 4.5,
        pricing: {
            ugx: parseInt(formData.get('price_ugx')) || 0,
            usd: parseFloat(formData.get('price_usd')) || 0,
            aed: parseFloat(formData.get('price_aed')) || 0
        },
        price: parseInt(formData.get('price_ugx')) || 0
    };
    
    saveProducts();
    showAlert('success', 'Product updated successfully!');
    
    // Reset form
    form.reset();
    form.onsubmit = addProduct;
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Product';
    submitBtn.classList.remove('btn-admin-primary');
    submitBtn.classList.add('btn-admin-success');
    
    updateDashboard();
    displayAdminProducts();
}

// Delete product
function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    
    adminProducts = adminProducts.filter(p => p.id !== productId);
    saveProducts();
    
    showAlert('success', 'Product deleted successfully!');
    updateDashboard();
    displayAdminProducts();
    displayStockList();
}

// Display stock list
function displayStockList() {
    const stockList = document.getElementById('stockList');
    
    if (adminProducts.length === 0) {
        stockList.innerHTML = '<p style="text-align: center; padding: 40px; color: #666;">No products found</p>';
        return;
    }
    
    stockList.innerHTML = adminProducts.map(product => {
        const stock = product.stock || 0;
        const stockClass = stock > 0 ? 'in-stock' : 'out-stock';
        
        return `
            <div class="product-item">
                <img src="${product.image}" alt="${product.name}"
                     onerror="this.src='https://via.placeholder.com/80x80?text=No+Image'">
                <div class="product-item-info">
                    <div class="product-item-name">${product.name}</div>
                    <div class="product-item-details">
                        ${product.brand} | ${product.category}
                    </div>
                </div>
                <div style="display: flex; align-items: center; gap: 15px;">
                    <span class="table-stock ${stockClass}" style="padding: 8px 15px;">
                        ${stock} units
                    </span>
                    <input type="number" value="${stock}" min="0" 
                           style="width: 100px; padding: 8px; border: 1px solid #ddd; border-radius: 4px;"
                           onchange="updateStock('${product.id}', this.value)">
                </div>
            </div>
        `;
    }).join('');
}

// Update stock
function updateStock(productId, newStock) {
    const productIndex = adminProducts.findIndex(p => p.id === productId);
    if (productIndex === -1) return;
    
    adminProducts[productIndex].stock = parseInt(newStock) || 0;
    saveProducts();
    
    showAlert('success', 'Stock updated successfully!');
    updateDashboard();
    displayStockList();
}

// Upload logo
function uploadLogo(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const logoData = e.target.result;
        localStorage.setItem('mmstore_logo', logoData);
        displayLogo(logoData);
        showAlert('success', 'Logo uploaded successfully!');
    };
    reader.readAsDataURL(file);
}

// Display logo
function displayLogo(logoData) {
    const logoPreview = document.getElementById('logoPreview');
    logoPreview.innerHTML = `<img src="${logoData}" alt="Logo">`;
}

// Load admin logo
function loadAdminLogo() {
    const savedLogo = localStorage.getItem('mmstore_logo');
    if (savedLogo) {
        displayLogo(savedLogo);
    }
}

// Remove logo
function removeLogo() {
    if (!confirm('Are you sure you want to remove the logo?')) return;
    
    localStorage.removeItem('mmstore_logo');
    const logoPreview = document.getElementById('logoPreview');
    logoPreview.innerHTML = '<i class="fas fa-mobile-alt" style="font-size: 60px; color: var(--accent-color); line-height: 150px;"></i>';
    
    showAlert('success', 'Logo removed successfully!');
}

// Export products
function exportProducts() {
    const dataStr = JSON.stringify(adminProducts, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mm-store-products-' + new Date().toISOString().split('T')[0] + '.json';
    link.click();
    URL.revokeObjectURL(url);
    
    showAlert('success', 'Products exported successfully!');
}

// Import products
function importProducts(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedProducts = JSON.parse(e.target.result);
            
            if (!Array.isArray(importedProducts)) {
                showAlert('danger', 'Invalid file format. Please upload a valid JSON file.');
                return;
            }
            
            // Add imported products to existing products
            importedProducts.forEach(product => {
                // Check if product already exists
                const exists = adminProducts.find(p => p.id === product.id);
                if (!exists) {
                    adminProducts.push(product);
                }
            });
            
            saveProducts();
            showAlert('success', `Successfully imported ${importedProducts.length} products!`);
            updateDashboard();
            displayAdminProducts();
            displayStockList();
        } catch (error) {
            showAlert('danger', 'Error parsing JSON file. Please check the file format.');
        }
    };
    reader.readAsText(file);
    
    // Reset input
    event.target.value = '';
}

// Show alert
function showAlert(type, message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'danger' ? 'exclamation-circle' : 'info-circle'}"></i>
        <div>${message}</div>
    `;
    
    const activeSection = document.querySelector('.admin-section.active');
    activeSection.insertBefore(alertDiv, activeSection.firstChild);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}

// Handle Image Upload
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const imageData = e.target.result;
        document.getElementById('imageUrl').value = imageData;
        document.getElementById('imagePreview').style.display = 'block';
        document.getElementById('previewImg').src = imageData;
    };
    reader.readAsDataURL(file);
}

// Handle Additional Images Upload
let additionalImagesData = [];
function handleAdditionalImages(event) {
    const files = event.target.files;
    if (!files.length) return;
    
    additionalImagesData = [];
    const previewContainer = document.getElementById('additionalPreview');
    previewContainer.innerHTML = '';
    
    Array.from(files).forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const imageData = e.target.result;
            additionalImagesData.push(imageData);
            
            const imgDiv = document.createElement('div');
            imgDiv.style.cssText = 'position: relative;';
            imgDiv.innerHTML = `
                <img src="${imageData}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px; border: 2px solid var(--border);">
                <button type="button" onclick="removeAdditionalImage(${index})" style="position: absolute; top: 5px; right: 5px; background: red; color: white; border: none; border-radius: 50%; width: 25px; height: 25px; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            `;
            previewContainer.appendChild(imgDiv);
            
            // Update hidden field
            document.getElementById('photosData').value = JSON.stringify(additionalImagesData);
        };
        reader.readAsDataURL(file);
    });
}

// Remove Additional Image
function removeAdditionalImage(index) {
    additionalImagesData.splice(index, 1);
    document.getElementById('additionalImages').value = '';
    
    // Recreate preview
    const previewContainer = document.getElementById('additionalPreview');
    previewContainer.innerHTML = '';
    
    additionalImagesData.forEach((imageData, idx) => {
        const imgDiv = document.createElement('div');
        imgDiv.style.cssText = 'position: relative;';
        imgDiv.innerHTML = `
            <img src="${imageData}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 8px; border: 2px solid var(--border);">
            <button type="button" onclick="removeAdditionalImage(${idx})" style="position: absolute; top: 5px; right: 5px; background: red; color: white; border: none; border-radius: 50%; width: 25px; height: 25px; cursor: pointer;">
                <i class="fas fa-times"></i>
            </button>
        `;
        previewContainer.appendChild(imgDiv);
    });
    
    document.getElementById('photosData').value = JSON.stringify(additionalImagesData);
}

// Change Admin Password
function changeAdminPassword(event) {
    event.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    // Check current password
    const savedPassword = localStorage.getItem('admin_password') || ADMIN_PASSWORD;
    if (currentPassword !== savedPassword) {
        showAlert('danger', 'Current password is incorrect!');
        return;
    }
    
    // Check if new passwords match
    if (newPassword !== confirmPassword) {
        showAlert('danger', 'New passwords do not match!');
        return;
    }
    
    // Check password length
    if (newPassword.length < 6) {
        showAlert('danger', 'Password must be at least 6 characters long!');
        return;
    }
    
    // Save new password
    localStorage.setItem('admin_password', newPassword);
    showAlert('success', 'Password changed successfully!');
    
    // Clear form
    document.getElementById('changePasswordForm').reset();
}

// Save Delivery Settings
function saveDeliverySettings(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const settings = {
        uganda: {
            time: formData.get('uganda_time'),
            price: parseInt(formData.get('uganda_price'))
        },
        uae: {
            time: formData.get('uae_time'),
            price: parseInt(formData.get('uae_price'))
        },
        paymentMessage: formData.get('payment_message')
    };
    
    localStorage.setItem('delivery_settings', JSON.stringify(settings));
    showAlert('success', 'Delivery settings saved successfully!');
}

// Load Delivery Settings
function loadDeliverySettings() {
    const settings = localStorage.getItem('delivery_settings');
    if (settings) {
        const data = JSON.parse(settings);
        const form = document.getElementById('deliverySettingsForm');
        if (form) {
            form.uganda_time.value = data.uganda.time;
            form.uganda_price.value = data.uganda.price;
            form.uae_time.value = data.uae.time;
            form.uae_price.value = data.uae.price;
            form.payment_message.value = data.paymentMessage;
        }
    }
}

// Format price
function formatPrice(price) {
    return new Intl.NumberFormat('en-UG').format(price);
}