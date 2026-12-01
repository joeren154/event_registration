<?php
// Prevent any output before JSON response
error_reporting(E_ALL);
ini_set('display_errors', 0); // Turn off error display for production

// Database connection parameters
$host = "localhost"; // or your database host
$username = "root";
$password = "";
$database = "db_eventregistration";

// Create connection
$conn = new mysqli($host, $username, $password, $database);

// Check connection
if ($conn->connect_error) {
    // Log error instead of displaying it
    error_log("Connection failed: " . $conn->connect_error);
    
    // Return JSON error response
    header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'message' => 'Database connection error'
    ]);
    exit;
}

// Set charset
$conn->set_charset("utf8mb4");
?>
