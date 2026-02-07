<?php
/**
 * M&amp;M Phone Store - REAL PRODUCTION SYSTEM
 * Import Products from JavaScript to MySQL Database
 * Run this once to import all 2,912 products
 */

require_once 'config/database.php';

echo "===========================================\n";
echo "M&amp;M Phone Store - Product Import\n";
echo "===========================================\n\n";

// Load products from JS file
$js_file = 'products.js';

if (!file_exists($js_file)) {
    die("ERROR: products.js file not found!\n");
}

$js_content = file_get_contents($js_file);

// Extract products array from JS file
preg_match('/const products = \[(.*?)\];/s', $js_content, $matches);

if (!isset($matches[1])) {
    die("ERROR: Could not extract products from JS file\n");
}

$products_json = '[' . $matches[1] . ']';
$products = json_decode($products_json, true);

if (!$products) {
    die("ERROR: Failed to parse products JSON\n");
}

echo "Found " . count($products) . " products to import...\n\n";

// Import each product
$success = 0;
$failed = 0;
$errors = [];

foreach ($products as $index => $product) {
    $name = $conn->real_escape_string($product['name']);
    $category = $conn->real_escape_string($product['category']);
    $subcategory = isset($product['subcategory']) ? $conn->real_escape_string($product['subcategory']) : '';
    $price_ugx = $product['priceUGX'];
    $price_usd = $product['priceUSD'];
    $price_aed = $product['priceAED'];
    $description = isset($product['description']) ? $conn->real_escape_string($product['description']) : '';
    $image = isset($product['image']) ? $conn->real_escape_string($product['image']) : '';
    $quantity = isset($product['quantity']) ? intval($product['quantity']) : 10;
    $condition = isset($product['condition']) ? strtoupper($conn->real_escape_string($product['condition'])) : 'NEW';
    
    $sql = "INSERT INTO products (name, category, subcategory, price_ugx, price_usd, price_aed, description, image, quantity, condition_status) 
            VALUES ('$name', '$category', '$subcategory', $price_ugx, $price_usd, $price_aed, '$description', '$image', $quantity, '$condition')";
    
    if ($conn->query($sql)) {
        $success++;
        if ($success % 100 === 0) {
            echo "✓ Imported $success products...\n";
        }
    } else {
        $failed++;
        $error_msg = "✗ Failed: $name - " . $conn->error;
        $errors[] = $error_msg;
        if ($failed <= 10) {
            echo $error_msg . "\n";
        }
    }
}

echo "\n";
echo "===========================================\n";
echo "IMPORT COMPLETE!\n";
echo "===========================================\n";
echo "Total products processed: " . count($products) . "\n";
echo "Successfully imported: $success\n";
echo "Failed: $failed\n";

if ($failed > 10) {
    echo "\n...and " . ($failed - 10) . " more errors\n";
}

echo "\n";
echo "Your products are now in the database!\n";
echo "You can delete products.js file if you want.\n";
echo "===========================================\n";
?>