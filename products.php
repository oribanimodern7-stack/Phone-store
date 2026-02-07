<?php
/**
 * M&M Phone Store - REAL PRODUCTION SYSTEM
 * Products API
 */

require_once '../config/database.php';

// ============================================
// GET ALL PRODUCTS
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && !isset($_GET['id'])) {
    $category = isset($_GET['category']) ? $_GET['category'] : '';
    $subcategory = isset($_GET['subcategory']) ? $_GET['subcategory'] : '';
    $search = isset($_GET['search']) ? $_GET['search'] : '';
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 0;
    $offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;
    
    $sql = "SELECT * FROM products WHERE 1=1";
    $params = [];
    $types = "";
    
    if (!empty($category)) {
        $sql .= " AND category = ?";
        $params[] = $category;
        $types .= "s";
    }
    
    if (!empty($subcategory)) {
        $sql .= " AND subcategory = ?";
        $params[] = $subcategory;
        $types .= "s";
    }
    
    if (!empty($search)) {
        $sql .= " AND (name LIKE ? OR description LIKE ?)";
        $search_term = "%$search%";
        $params[] = $search_term;
        $params[] = $search_term;
        $types .= "ss";
    }
    
    $sql .= " ORDER BY id DESC";
    
    if ($limit > 0) {
        $sql .= " LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;
        $types .= "ii";
    }
    
    $stmt = $conn->prepare($sql);
    if (!empty($params)) {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $result = $stmt->get_result();
    
    $products = [];
    while ($row = $result->fetch_assoc()) {
        $products[] = $row;
    }
    
    sendResponse(true, 'Products retrieved', $products);
}

// ============================================
// GET SINGLE PRODUCT
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['id'])) {
    $id = intval($_GET['id']);
    
    $stmt = $conn->prepare("SELECT * FROM products WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 1) {
        $product = $result->fetch_assoc();
        sendResponse(true, 'Product retrieved', $product);
    } else {
        sendResponse(false, 'Product not found');
    }
}

// ============================================
// ADD NEW PRODUCT (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'add') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $name = sanitize($_POST['name']);
    $category = sanitize($_POST['category']);
    $subcategory = sanitize($_POST['subcategory']);
    $price_ugx = floatval($_POST['price_ugx']);
    $price_usd = floatval($_POST['price_usd']);
    $price_aed = floatval($_POST['price_aed']);
    $description = sanitize($_POST['description']);
    $quantity = intval($_POST['quantity']);
    $condition = sanitize($_POST['condition_status']);
    
    // Handle Image Upload
    $image = '';
    if (isset($_FILES['image']) && $_FILES['image']['error'] === 0) {
        $upload_dir = '../uploads/products/';
        if (!file_exists($upload_dir)) {
            mkdir($upload_dir, 0777, true);
        }
        
        $file_extension = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
        $allowed_extensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
        
        if (!in_array($file_extension, $allowed_extensions)) {
            sendResponse(false, 'Invalid file type. Allowed: jpg, jpeg, png, webp, gif');
        }
        
        $file_name = uniqid() . '.' . $file_extension;
        $file_path = $upload_dir . $file_name;
        
        if (move_uploaded_file($_FILES['image']['tmp_name'], $file_path)) {
            $image = 'uploads/products/' . $file_name;
        } else {
            sendResponse(false, 'Failed to upload image');
        }
    }
    
    // If no image uploaded, use URL if provided
    if (empty($image) && isset($_POST['image_url'])) {
        $image = sanitize($_POST['image_url']);
    }
    
    $stmt = $conn->prepare("INSERT INTO products (name, category, subcategory, price_ugx, price_usd, price_aed, description, image, quantity, condition_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssdsssis", $name, $category, $subcategory, $price_ugx, $price_usd, $price_aed, $description, $image, $quantity, $condition);
    
    if ($stmt->execute()) {
        sendResponse(true, 'Product added successfully', [
            'id' => $conn->insert_id,
            'name' => $name
        ]);
    } else {
        sendResponse(false, 'Failed to add product: ' . $conn->error);
    }
}

// ============================================
// UPDATE PRODUCT (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'update') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $id = intval($_POST['id']);
    $name = sanitize($_POST['name']);
    $category = sanitize($_POST['category']);
    $subcategory = sanitize($_POST['subcategory']);
    $price_ugx = floatval($_POST['price_ugx']);
    $price_usd = floatval($_POST['price_usd']);
    $price_aed = floatval($_POST['price_aed']);
    $description = sanitize($_POST['description']);
    $quantity = intval($_POST['quantity']);
    $condition = sanitize($_POST['condition_status']);
    
    // Get current product
    $stmt = $conn->prepare("SELECT image FROM products WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    $current_product = $result->fetch_assoc();
    
    if (!$current_product) {
        sendResponse(false, 'Product not found');
    }
    
    $image = $current_product['image'];
    
    // Handle New Image Upload
    if (isset($_FILES['image']) && $_FILES['image']['error'] === 0) {
        $upload_dir = '../uploads/products/';
        if (!file_exists($upload_dir)) {
            mkdir($upload_dir, 0777, true);
        }
        
        $file_extension = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
        $allowed_extensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
        
        if (!in_array($file_extension, $allowed_extensions)) {
            sendResponse(false, 'Invalid file type');
        }
        
        $file_name = uniqid() . '.' . $file_extension;
        $file_path = $upload_dir . $file_name;
        
        if (move_uploaded_file($_FILES['image']['tmp_name'], $file_path)) {
            // Delete old image if it's a local file
            if (!empty($image) && strpos($image, 'uploads/') === 0 && file_exists('../' . $image)) {
                unlink('../' . $image);
            }
            $image = 'uploads/products/' . $file_name;
        }
    }
    
    // Update with new URL if provided
    if (isset($_POST['image_url']) && !empty($_POST['image_url'])) {
        $image = sanitize($_POST['image_url']);
    }
    
    $stmt = $conn->prepare("UPDATE products SET name=?, category=?, subcategory=?, price_ugx=?, price_usd=?, price_aed=?, description=?, image=?, quantity=?, condition_status=?, updated_at=NOW() WHERE id=?");
    $stmt->bind_param("ssssdsssisi", $name, $category, $subcategory, $price_ugx, $price_usd, $price_aed, $description, $image, $quantity, $condition, $id);
    
    if ($stmt->execute()) {
        sendResponse(true, 'Product updated successfully');
    } else {
        sendResponse(false, 'Failed to update product: ' . $conn->error);
    }
}

// ============================================
// DELETE PRODUCT (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'delete') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $id = intval($_POST['id']);
    
    // Get product
    $stmt = $conn->prepare("SELECT image FROM products WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();
    $product = $result->fetch_assoc();
    
    if (!$product) {
        sendResponse(false, 'Product not found');
    }
    
    // Delete product
    $stmt = $conn->prepare("DELETE FROM products WHERE id = ?");
    $stmt->bind_param("i", $id);
    
    if ($stmt->execute()) {
        // Delete image file if it's local
        if (!empty($product['image']) && strpos($product['image'], 'uploads/') === 0 && file_exists('../' . $product['image'])) {
            unlink('../' . $product['image']);
        }
        
        sendResponse(true, 'Product deleted successfully');
    } else {
        sendResponse(false, 'Failed to delete product');
    }
}

// ============================================
// GET PRODUCT CATEGORIES
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'categories') {
    $result = $conn->query("SELECT DISTINCT category FROM products ORDER BY category");
    $categories = [];
    while ($row = $result->fetch_assoc()) {
        $categories[] = $row['category'];
    }
    
    sendResponse(true, 'Categories retrieved', $categories);
}

// ============================================
// GET PRODUCT STATISTICS
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'stats') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized');
    }
    
    $total = $conn->query("SELECT COUNT(*) as count FROM products")->fetch_assoc()['count'];
    $new_count = $conn->query("SELECT COUNT(*) as count FROM products WHERE condition_status = 'NEW'")->fetch_assoc()['count'];
    $used_count = $conn->query("SELECT COUNT(*) as count FROM products WHERE condition_status = 'USED'")->fetch_assoc()['count'];
    $out_of_stock = $conn->query("SELECT COUNT(*) as count FROM products WHERE quantity = 0")->fetch_assoc()['count'];
    $categories = $conn->query("SELECT COUNT(DISTINCT category) as count FROM products")->fetch_assoc()['count'];
    
    sendResponse(true, 'Statistics retrieved', [
        'total' => $total,
        'new' => $new_count,
        'used' => $used_count,
        'out_of_stock' => $out_of_stock,
        'categories' => $categories
    ]);
}

sendResponse(false, 'Invalid action');
?>