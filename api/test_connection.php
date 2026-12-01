<?php
error_reporting(E_ALL);
ini_set('display_errors', 1); // Enable error display for testing

header('Content-Type: application/json');

try {
    require_once 'connections.php';
    
    echo json_encode([
        'success' => true,
        'message' => 'Database connection successful',
        'server_info' => $conn->server_info
    ]);
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Connection error: ' . $e->getMessage()
    ]);
}

if (isset($conn)) $conn->close();
?>
