<?php
/**
 * M&amp;M Phone Store - REAL PRODUCTION SYSTEM
 * Orders API
 */

require_once '../config/database.php';

// ============================================
// CREATE NEW ORDER
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' &amp;&amp; isset($_POST['action']) &amp;&amp; $_POST['action'] === 'create') {
    // Generate Order Number
    $order_number = generateOrderNumber();
    
    // Customer Information
    $customer_id = isset($_SESSION['customer_id']) ? $_SESSION['customer_id'] : null;
    $customer_name = sanitize($_POST['customer_name']);
    $customer_phone = sanitize($_POST['customer_phone']);
    $customer_email = sanitize($_POST['customer_email']);
    $customer_address = sanitize($_POST['customer_address']);
    $customer_location_lat = isset($_POST['location_lat']) ? floatval($_POST['location_lat']) : 0;
    $customer_location_lng = isset($_POST['location_lng']) ? floatval($_POST['location_lng']) : 0;
    $payment_method = sanitize($_POST['payment_method']);
    $special_notes = sanitize($_POST['special_notes'] ?? '');
    
    // Order Items (from JSON)
    $order_items = json_decode($_POST['items'], true);
    
    if (empty($order_items)) {
        sendResponse(false, 'No items in order');
    }
    
    // Calculate Totals
    $total_ugx = 0;
    $total_usd = 0;
    $total_aed = 0;
    
    foreach ($order_items as $item) {
        $total_ugx += floatval($item['subtotal_ugx']);
        $total_usd += floatval($item['subtotal_usd']);
        $total_aed += floatval($item['subtotal_aed']);
    }
    
    // Insert Order
    $stmt = $conn->prepare("INSERT INTO orders (customer_id, order_number, customer_name, customer_phone, customer_email, customer_address, customer_location_lat, customer_location_lng, payment_method, special_notes, total_amount_ugx, total_amount_usd, total_amount_aed, payment_status, order_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'pending')");
    $stmt->bind_param("isssssddsddd", $customer_id, $order_number, $customer_name, $customer_phone, $customer_email, $customer_address, $customer_location_lat, $customer_location_lng, $payment_method, $special_notes, $total_ugx, $total_usd, $total_aed);
    
    if ($stmt->execute()) {
        $order_id = $conn->insert_id;
        
        // Insert Order Items
        foreach ($order_items as $item) {
            $stmt_item = $conn->prepare("INSERT INTO order_items (order_id, product_id, product_name, quantity, price_ugx, price_usd, price_aed, subtotal_ugx, subtotal_usd, subtotal_aed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt_item->bind_param("iisidddddd", $order_id, $item['product_id'], $item['product_name'], $item['quantity'], $item['price_ugx'], $item['price_usd'], $item['price_aed'], $item['subtotal_ugx'], $item['subtotal_usd'], $item['subtotal_aed']);
            $stmt_item->execute();
            
            // Update Product Quantity
            $stmt_update = $conn->prepare("UPDATE products SET quantity = quantity - ? WHERE id = ?");
            $stmt_update->bind_param("ii", $item['quantity'], $item['product_id']);
            $stmt_update->execute();
        }
        
        sendResponse(true, 'Order created successfully', [
            'order_id' => $order_id,
            'order_number' => $order_number,
            'total_ugx' => number_format($total_ugx),
            'total_usd' => number_format($total_usd, 2),
            'total_aed' => number_format($total_aed, 2)
        ]);
    } else {
        sendResponse(false, 'Failed to create order: ' . $conn->error);
    }
}

// ============================================
// GET ALL ORDERS (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' &amp;&amp; !isset($_GET['id'])) {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $status = isset($_GET['status']) ? $_GET['status'] : '';
    $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 50;
    $offset = isset($_GET['offset']) ? intval($_GET['offset']) : 0;
    
    $sql = "SELECT o.*, COUNT(oi.id) as items_count 
            FROM orders o 
            LEFT JOIN order_items oi ON o.id = oi.order_id";
    
    if (!empty($status)) {
        $sql .= " WHERE o.order_status = ?";
    }
    
    $sql .= " GROUP BY o.id ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
    
    $stmt = $conn->prepare($sql);
    
    if (!empty($status)) {
        $stmt->bind_param("sii", $status, $limit, $offset);
    } else {
        $stmt->bind_param("ii", $limit, $offset);
    }
    
    $stmt->execute();
    $result = $stmt->get_result();
    
    $orders = [];
    while ($row = $result->fetch_assoc()) {
        $orders[] = $row;
    }
    
    sendResponse(true, 'Orders retrieved', $orders);
}

// ============================================
// GET SINGLE ORDER
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' &amp;&amp; isset($_GET['id'])) {
    $order_id = intval($_GET['id']);
    
    // Check authorization
    if (!isAdminLoggedIn()) {
        // Customer can only view their own orders
        if (!isCustomerLoggedIn()) {
            sendResponse(false, 'Unauthorized');
        }
        
        $stmt = $conn->prepare("SELECT customer_id FROM orders WHERE id = ?");
        $stmt->bind_param("i", $order_id);
        $stmt->execute();
        $order_check = $stmt->get_result()->fetch_assoc();
        
        if ($order_check['customer_id'] != $_SESSION['customer_id']) {
            sendResponse(false, 'Unauthorized');
        }
    }
    
    // Get Order
    $stmt = $conn->prepare("SELECT * FROM orders WHERE id = ?");
    $stmt->bind_param("i", $order_id);
    $stmt->execute();
    $order = $stmt->get_result()->fetch_assoc();
    
    if ($order) {
        // Get Order Items
        $stmt_items = $conn->prepare("SELECT * FROM order_items WHERE order_id = ?");
        $stmt_items->bind_param("i", $order_id);
        $stmt_items->execute();
        $items = $stmt_items->get_result()->fetch_all(MYSQLI_ASSOC);
        
        $order['items'] = $items;
        sendResponse(true, 'Order retrieved', $order);
    } else {
        sendResponse(false, 'Order not found');
    }
}

// ============================================
// UPDATE ORDER STATUS (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' &amp;&amp; isset($_POST['action']) &amp;&amp; $_POST['action'] === 'update_status') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $order_id = intval($_POST['order_id']);
    $status = sanitize($_POST['status']);
    
    $valid_statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!in_array($status, $valid_statuses)) {
        sendResponse(false, 'Invalid status');
    }
    
    $stmt = $conn->prepare("UPDATE orders SET order_status = ?, updated_at = NOW() WHERE id = ?");
    $stmt->bind_param("si", $status, $order_id);
    
    if ($stmt->execute()) {
        sendResponse(true, 'Order status updated successfully');
    } else {
        sendResponse(false, 'Failed to update order status');
    }
}

// ============================================
// UPDATE PAYMENT STATUS (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' &amp;&amp; isset($_POST['action']) &amp;&amp; $_POST['action'] === 'update_payment_status') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $order_id = intval($_POST['order_id']);
    $status = sanitize($_POST['status']);
    
    $valid_statuses = ['pending', 'paid', 'failed'];
    if (!in_array($status, $valid_statuses)) {
        sendResponse(false, 'Invalid status');
    }
    
    $stmt = $conn->prepare("UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?");
    $stmt->bind_param("si", $status, $order_id);
    
    if ($stmt->execute()) {
        sendResponse(true, 'Payment status updated successfully');
    } else {
        sendResponse(false, 'Failed to update payment status');
    }
}

// ============================================
// GET ORDER STATISTICS (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' &amp;&amp; isset($_GET['action']) &amp;&amp; $_GET['action'] === 'stats') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $total = $conn->query("SELECT COUNT(*) as count FROM orders")->fetch_assoc()['count'];
    $pending = $conn->query("SELECT COUNT(*) as count FROM orders WHERE order_status = 'pending'")->fetch_assoc()['count'];
    $processing = $conn->query("SELECT COUNT(*) as count FROM orders WHERE order_status = 'processing'")->fetch_assoc()['count'];
    $shipped = $conn->query("SELECT COUNT(*) as count FROM orders WHERE order_status = 'shipped'")->fetch_assoc()['count'];
    $delivered = $conn->query("SELECT COUNT(*) as count FROM orders WHERE order_status = 'delivered'")->fetch_assoc()['count'];
    $total_revenue = $conn->query("SELECT SUM(total_amount_ugx) as revenue FROM orders WHERE payment_status = 'paid'")->fetch_assoc()['revenue'] ?? 0;
    
    sendResponse(true, 'Statistics retrieved', [
        'total' => $total,
        'pending' => $pending,
        'processing' => $processing,
        'shipped' => $shipped,
        'delivered' => $delivered,
        'total_revenue' => $total_revenue
    ]);
}

sendResponse(false, 'Invalid action');
?>