<?php
// Prevent any output before JSON response
error_reporting(E_ALL);
ini_set('display_errors', 0); // Turn off error display for production

// Start session and set content type
session_start();
header('Content-Type: application/json');

try {
    // Include database connection
    require_once 'connections.php';

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        throw new Exception('Invalid request method');
    }

    // Get and validate input
    $email = isset($_POST['email']) ? trim($_POST['email']) : '';
    $password = isset($_POST['password']) ? trim($_POST['password']) : '';

    if (empty($email) || empty($password)) {
        throw new Exception('Email and password are required');
    }

    // Get user from database - fixed column names to match schema
    $stmt = $conn->prepare("SELECT id, firstName, lastName, email, password, attendee_status FROM tb_attendee WHERE email = ?");
    if (!$stmt) {
        throw new Exception('Database query error: ' . $conn->error);
    }
    
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        throw new Exception('Invalid email or password');
    }

    $user = $result->fetch_assoc();

    // Verify password
    if (!password_verify($password, $user['password'])) {
        throw new Exception('Invalid email or password');
    }

    // Create session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['email'] = $user['email'];
    $_SESSION['name'] = $user['firstName'] . ' ' . $user['lastName'];

    // Success response
    echo json_encode([
        'success' => true,
        'message' => 'Login successful',
        'token' => bin2hex(random_bytes(32)), // Generate a simple token
        'data' => [
            'id' => $user['id'],
            'name' => $user['firstName'] . ' ' . $user['lastName'],
            'email' => $user['email'],
            'status' => $user['attendee_status']
        ]
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
} finally {
    if (isset($stmt)) $stmt->close();
    if (isset($conn)) $conn->close();
}
?>
