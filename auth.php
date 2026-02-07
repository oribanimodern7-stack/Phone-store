<?php
/**
 * M&M Phone Store - REAL PRODUCTION SYSTEM
 * Authentication API
 */

require_once '../config/database.php';

// ============================================
// LOGIN ENDPOINT
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' &amp;&amp; isset($_POST['action']) &amp;&amp; $_POST['action'] === 'login') {
    $username = sanitize($_POST['username']);
    $password = $_POST['password'];
    
    $stmt = $conn->prepare("SELECT id, username, password, email FROM users WHERE username = ?");
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if ($result->num_rows === 1) {
        $user = $result->fetch_assoc();
        if (password_verify($password, $user['password'])) {
            $_SESSION['admin_logged_in'] = true;
            $_SESSION['admin_id'] = $user['id'];
            $_SESSION['admin_username'] = $user['username'];
            $_SESSION['login_time'] = time();
            
            sendResponse(true, 'Login successful', [
                'id' => $user['id'],
                'username' => $user['username'],
                'email' => $user['email']
            ]);
        } else {
            sendResponse(false, 'Invalid password');
        }
    } else {
        sendResponse(false, 'User not found');
    }
}

// ============================================
// LOGOUT ENDPOINT
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' &amp;&amp; isset($_POST['action']) &amp;&amp; $_POST['action'] === 'logout') {
    session_destroy();
    sendResponse(true, 'Logged out successfully');
}

// ============================================
// CHECK LOGIN STATUS
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET' &amp;&amp; isset($_GET['action']) &amp;&amp; $_GET['action'] === 'check') {
    if (isAdminLoggedIn()) {
        sendResponse(true, 'Logged in', [
            'username' => $_SESSION['admin_username'],
            'id' => $_SESSION['admin_id'],
            'login_time' => $_SESSION['login_time']
        ]);
    } else {
        sendResponse(false, 'Not logged in');
    }
}

// ============================================
// CHANGE PASSWORD (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' &amp;&amp; isset($_POST['action']) &amp;&amp; $_POST['action'] === 'change_password') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized');
    }
    
    $current_password = $_POST['current_password'];
    $new_password = $_POST['new_password'];
    
    $admin_id = $_SESSION['admin_id'];
    
    // Get current password
    $stmt = $conn->prepare("SELECT password FROM users WHERE id = ?");
    $stmt->bind_param("i", $admin_id);
    $stmt->execute();
    $result = $stmt->get_result();
    $user = $result->fetch_assoc();
    
    if (password_verify($current_password, $user['password'])) {
        // Update password
        $hashed_password = password_hash($new_password, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $hashed_password, $admin_id);
        
        if ($stmt->execute()) {
            sendResponse(true, 'Password changed successfully');
        } else {
            sendResponse(false, 'Failed to change password');
        }
    } else {
        sendResponse(false, 'Current password is incorrect');
    }
}

sendResponse(false, 'Invalid action');
?>