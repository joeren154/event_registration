<?php
// Prevent direct access
if (!defined('BASEPATH')) {
    define('BASEPATH', true);
}

// Database configuration
$db_config = [
    'host' => 'localhost',
    'user' => 'root',
    'pass' => '',
    'name' => 'db_eventregistration'
];

// Create connection
try {
    $conn = new mysqli(
        $db_config['host'],
        $db_config['user'],
        $db_config['pass'],
        $db_config['name']
    );

    // Check connection
    if ($conn->connect_error) {
        throw new Exception($conn->connect_error);
    }

    // Set charset
    $conn->set_charset("utf8mb4");

} catch (Exception $e) {
    // Log error
    error_log("Database Connection Error: " . $e->getMessage());
    
    // Send JSON error response
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed'
    ]);
    exit;
}
?>
