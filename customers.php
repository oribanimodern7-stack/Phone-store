<?php
/**
 * M&M Phone Store - REAL PRODUCTION SYSTEM
 * Customers API
 */

require_once '../config/database.php';

// ============================================
// REGISTER CUSTOMER
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'register') {
    $name = sanitize($_POST['name']);
    $email = sanitize($_POST['email']);
    $phone = sanitize($_POST['phone']);
    $password = password_hash($_POST['password'], PASSWORD_DEFAULT);
    $address = sanitize($_POST['address'] ?? '');
    
    // Validate inputs
    if (empty($name) || empty($email) || empty($phone) || empty($_POST['password'])) {
        sendResponse(false, 'All fields are required');
    }
    
    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendResponse(false, 'Invalid email address');
    }
    
    $stmt = $conn->prepare("INSERT INTO customers (name, email, phone, password, address) VALUES (?, ?, ?, ?, ?)");
    $stmt->bind_param("sssss", $name, $email, $phone, $password, $address);
    
    if ($stmt->execute()) {
        $_SESSION['customer_id'] = $conn->insert_id;
        $_SESSION['customer_logged_in'] = true;
        $_SESSION['customer_name'] = $name;
        $_SESSION['customer_email'] = $email;
        
        sendResponse(true, 'Registration successful', [
            'id' => $conn->insert_id,
            'name' => $name,
            'email' => $email
        ]);
    } else {
        if ($conn->errno === 1062) {
            sendResponse(false, 'Email already registered');
        }
        sendResponse(false, 'Registration failed: ' . $conn->error);
    }
}

// ============================================
// LOGIN CUSTOMER
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'login') {
    $email = sanitize($_POST['email']);
    $password = $_POST['password'];
    
    $stmt = $conn->prepare("SELECT id, name, email, phone, password, address FROM customers WHERE email = ?");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 1) {
        $customer = $result->fetch_assoc();
        if (password_verify($password, $customer['password'])) {
            $_SESSION['customer_id'] = $customer['id'];
            $_SESSION['customer_logged_in'] = true;
            $_SESSION['customer_name'] = $customer['name'];
            $_SESSION['customer_email'] = $customer['email'];
            
            unset($customer['password']);
            
            sendResponse(true, 'Login successful', $customer);
        } else {
            sendResponse(false, 'Invalid password');
        }
    } else {
        sendResponse(false, 'Customer not found');
    }
}

// ============================================
// LOGOUT CUSTOMER
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'logout') {
    if (isset($_SESSION['customer_logged_in'])) {
        unset($_SESSION['customer_logged_in']);
        unset($_SESSION['customer_id']);
        unset($_SESSION['customer_name']);
        unset($_SESSION['customer_email']);
    }
    sendResponse(true, 'Logged out successfully');
}

// ============================================
// CHECK LOGIN STATUS
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'check') {
    if (isCustomerLoggedIn()) {
        sendResponse(true, 'Logged in', [
            'id' => $_SESSION['customer_id'],
            'name' => $_SESSION['customer_name'],
            'email' => $_SESSION['customer_email']
        ]);
    } else {
        sendResponse(false, 'Not logged in');
    }
}

// ============================================
// GET CUSTOMER PROFILE
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'profile') {
    if (!isCustomerLoggedIn()) {
        sendResponse(false, 'Not logged in');
    }
    
    $customer_id = $_SESSION['customer_id'];
    $stmt = $conn->prepare("SELECT id, name, email, phone, address, created_at FROM customers WHERE id = ?");
    $stmt->bind_param("i", $customer_id);
    $stmt->execute();
    $customer = $stmt->get_result()->fetch_assoc();
    
    if ($customer) {
        sendResponse(true, 'Profile retrieved', $customer);
    } else {
        sendResponse(false, 'Customer not found');
    }
}

// ============================================
// UPDATE CUSTOMER PROFILE
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'update') {
    if (!isCustomerLoggedIn()) {
        sendResponse(false, 'Not logged in');
    }
    
    $customer_id = $_SESSION['customer_id'];
    $name = sanitize($_POST['name']);
    $phone = sanitize($_POST['phone']);
    $address = sanitize($_POST['address']);
    
    $stmt = $conn->prepare("UPDATE customers SET name=?, phone=?, address=?, updated_at=NOW() WHERE id=?");
    $stmt->bind_param("sssi", $name, $phone, $address, $customer_id);
    
    if ($stmt->execute()) {
        // Update session
        $_SESSION['customer_name'] = $name;
        
        sendResponse(true, 'Profile updated successfully');
    } else {
        sendResponse(false, 'Failed to update profile');
    }
}

// ============================================
// CHANGE PASSWORD
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'change_password') {
    if (!isCustomerLoggedIn()) {
        sendResponse(false, 'Not logged in');
    }
    
    $customer_id = $_SESSION['customer_id'];
    $current_password = $_POST['current_password'];
    $new_password = $_POST['new_password'];
    
    // Get current password
    $stmt = $conn->prepare("SELECT password FROM customers WHERE id = ?");
    $stmt->bind_param("i", $customer_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $customer = $result->fetch_assoc();
    
    if (password_verify($current_password, $customer['password'])) {
        // Update password
        $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE customers SET password = ?, updated_at = NOW() WHERE id = ?");
        $stmt->bind_param("si", $hashed_password, $customer_id);
        
        if ($stmt->execute()) {
            sendResponse(true, 'Password changed successfully');
        } else {
            sendResponse(false, 'Failed to change password');
        }
    } else {
        sendResponse(false, 'Current password is incorrect');
    }
}

// ============================================
// GET CUSTOMER ORDERS
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['action']) && $_GET['action'] === 'orders') {
    if (!isCustomerLoggedIn()) {
        sendResponse(false, 'Not logged in');
    }
    
    $customer_id = $_SESSION['customer_id'];
    
    $stmt = $conn->prepare("SELECT id, order_number, total_amount_ugx, total_amount_usd, total_amount_aed, order_status, payment_status, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC");
    $stmt->bind_param("i", $customer_id);
    $stmt->execute();
    $result = $stmt->get_result();
    
    $orders = [];
    while ($row = $result->fetch_assoc()) {
        $orders[] = $row;
    }
    
    sendResponse(true, 'Orders retrieved', $orders);
}

sendResponse(false, 'Invalid action');
?>