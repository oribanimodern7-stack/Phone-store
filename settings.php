<?php
/**
 * M&amp;M Phone Store - REAL PRODUCTION SYSTEM
 * Settings API
 */

require_once '../config/database.php';

// ============================================
// GET ALL SETTINGS
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $result = $conn->query("SELECT * FROM settings");
    $settings = [];
    while ($row = $result->fetch_assoc()) {
        $settings[$row['setting_key']] = $row['setting_value'];
    }
    sendResponse(true, 'Settings retrieved', $settings);
}

// ============================================
// UPDATE SETTINGS (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'update') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $allowed_keys = [
        'store_name', 'store_location', 'store_description',
        'whatsapp_uganda', 'whatsapp_uae',
        'mobile_money_uganda',
        'bank_name', 'bank_account', 'bank_iban', 'bank_account_name'
    ];
    
    $updated = [];
    
    foreach ($_POST as $key => $value) {
        if (in_array($key, $allowed_keys)) {
            $sanitized_value = sanitize($value);
            $stmt = $conn->prepare("UPDATE settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = ?");
            $stmt->bind_param("ss", $sanitized_value, $key);
            
            if ($stmt->execute()) {
                $updated[] = $key;
            }
        }
    }
    
    if (!empty($updated)) {
        sendResponse(true, 'Settings updated successfully', ['updated' => $updated]);
    } else {
        sendResponse(false, 'No settings updated');
    }
}

// ============================================
// UPLOAD LOGO (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_FILES['logo']) && isset($_POST['action']) && $_POST['action'] === 'upload_logo') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    $upload_dir = '../uploads/';
    if (!file_exists($upload_dir)) {
        mkdir($upload_dir, 0777, true);
    }
    
    $file_extension = strtolower(pathinfo($_FILES['logo']['name'], PATHINFO_EXTENSION));
    $allowed_extensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
    
    if (!in_array($file_extension, $allowed_extensions)) {
        sendResponse(false, 'Invalid file type. Allowed: jpg, jpeg, png, webp, gif');
    }
    
    // Check file size (max 2MB)
    if ($_FILES['logo']['size'] > 2097152) {
        sendResponse(false, 'File too large. Maximum size: 2MB');
    }
    
    $file_name = 'logo.' . $file_extension;
    $file_path = $upload_dir . $file_name;
    
    if (move_uploaded_file($_FILES['logo']['tmp_name'], $file_path)) {
        // Update database
        $logo_path = 'uploads/' . $file_name;
        $stmt = $conn->prepare("UPDATE settings SET setting_value = ?, updated_at = NOW() WHERE setting_key = 'logo_path'");
        $stmt->bind_param("s", $logo_path);
        $stmt->execute();
        
        sendResponse(true, 'Logo uploaded successfully', ['path' => $logo_path]);
    } else {
        sendResponse(false, 'Failed to upload logo');
    }
}

// ============================================
// DELETE LOGO (Admin Only)
// ============================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'delete_logo') {
    if (!isAdminLoggedIn()) {
        sendResponse(false, 'Unauthorized - Admin access required');
    }
    
    // Get current logo
    $result = $conn->query("SELECT setting_value FROM settings WHERE setting_key = 'logo_path'");
    $logo_path = $result->fetch_assoc()['setting_value'];
    
    // Delete file if exists
    if (!empty($logo_path) && file_exists('../' . $logo_path)) {
        unlink('../' . $logo_path);
    }
    
    // Update database
    $stmt = $conn->prepare("UPDATE settings SET setting_value = '', updated_at = NOW() WHERE setting_key = 'logo_path'");
    $stmt->execute();
    
    sendResponse(true, 'Logo deleted successfully');
}

sendResponse(false, 'Invalid action');
?>