<?php
/**
 * M&M Phone Store - REAL PRODUCTION SYSTEM
 * Database Configuration
 */

// ============================================
// DATABASE CONFIGURATION
// ============================================
define('DB_HOST', 'localhost');
define('DB_USER', 'your_db_username');      // CHANGE THIS! Your MySQL username
define('DB_PASS', 'your_db_password');      // CHANGE THIS! Your MySQL password
define('DB_NAME', 'mm_phone_store');        // CHANGE THIS! Your database name

// ============================================
// CREATE DATABASE CONNECTION
// ============================================
$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

// Check Connection
if ($conn->connect_error) {
    die(json_encode([
        'success' => false,
        'message' => 'Database connection failed: ' . $conn->connect_error
    ]));
}

// Set Charset to UTF8
$conn->set_charset("utf8mb4");

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Send JSON Response
 */
function sendResponse($success, $message, $data = null) {
    header('Content-Type: application/json');
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data,
        'timestamp' => time()
    ]);
    exit;
}

/**
 * Sanitize Input Data
 */
function sanitize($data) {
    return htmlspecialchars(strip_tags(trim($data)));
}

/**
 * Check if Admin is Logged In
 */
function isAdminLoggedIn() {
    return isset($_SESSION['admin_logged_in']) && $_SESSION['admin_logged_in'] === true;
}

/**
 * Check if Customer is Logged In
 */
function isCustomerLoggedIn() {
    return isset($_SESSION['customer_logged_in']) && $_SESSION['customer_logged_in'] === true;
}

/**
 * Generate Order Number
 */
function generateOrderNumber() {
    return 'ORD-' . date('YmdHis') . '-' . rand(100, 999);
}

// Start Session (for authentication)
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Handle CORS for API requests
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}
?>