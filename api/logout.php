<?php
// Set headers for JSON response
header('Content-Type: application/json');

// Allow CORS (for development)
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

session_start();
session_destroy();
header('Location: admin_login.html');
exit;
// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Check if request method is POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405); // Method Not Allowed
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit();
}

// Get authorization header
$headers = getallheaders();
$auth_header = isset($headers['Authorization']) ? $headers['Authorization'] : '';

// Check if token exists
if (empty($auth_header) || !preg_match('/Bearer\s+(.*)$/i', $auth_header, $matches)) {
    http_response_code(401); // Unauthorized
    echo json_encode(['success' => false, 'message' => 'Authorization token required']);
    exit();
}

// Extract token
$token = $matches[1];

// Database connection parameters
$db_host = 'localhost';
$db_name = 'db_eventregistration';
$db_user = 'root';
$db_pass = '';

try {
    // Connect to database
    $conn = new PDO("mysql:host=$db_host;dbname=$db_name", $db_user);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Prepare SQL statement to invalidate token
    $stmt = $conn->prepare("UPDATE users SET auth_token = NULL WHERE auth_token = :token");
    $stmt->bindParam(':token', $token);
    $stmt->execute();
    
    // Return success response
    echo json_encode([
        'success' => true,
        'message' => 'Logout successful'
    ]);
} catch (PDOException $e) {
    // Database error
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
?>
