<?php
header('Content-Type: application/json');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

// Error reporting configuration
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

require_once 'db_connection.php';

$response = [
    'success' => false,
    'message' => '',
    'debug' => []
];

try {
    // Check authorization
    $headers = getallheaders();
    if (!isset($headers['Authorization'])) {
        throw new Exception('Authorization header missing');
    }

    $token = str_replace('Bearer ', '', $headers['Authorization']);
    if (empty($token)) {
        throw new Exception('Invalid token');
    }

    // Get and validate input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if (!$data || !isset($data['registrationId'])) {
        throw new Exception('Invalid request. Registration ID is required.');
    }

    $registrationId = (int)$data['registrationId'];

    if ($registrationId <= 0) {
        throw new Exception('Invalid registration ID. Must be positive integer.');
    }

    // Check database connection
    if ($conn->connect_error) {
        throw new Exception('Database connection failed: ' . $conn->connect_error);
    }

    // First check if the registration exists and is still pending
    $checkQuery = "SELECT status, user_id FROM registrations WHERE registration_id = ?";
    $checkStmt = $conn->prepare($checkQuery);
    
    if (!$checkStmt) {
        throw new Exception('Database preparation error: ' . $conn->error);
    }
    
    $checkStmt->bind_param('i', $registrationId);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();
    
    if ($checkResult->num_rows === 0) {
        throw new Exception('Registration not found');
    }
    
    $registration = $checkResult->fetch_assoc();
    if ($registration['status'] !== 'pending') {
        throw new Exception('Only pending registrations can be cancelled');
    }
    
    // Delete the registration
    $deleteQuery = "DELETE FROM registrations WHERE registration_id = ?";
    $deleteStmt = $conn->prepare($deleteQuery);
    
    if (!$deleteStmt) {
        throw new Exception('Database preparation error: ' . $conn->error);
    }
    
    $deleteStmt->bind_param('i', $registrationId);
    $deleteStmt->execute();
    
    if ($deleteStmt->affected_rows > 0) {
        $response['success'] = true;
        $response['message'] = 'Registration cancelled successfully';
    } else {
        throw new Exception('No rows affected - registration may not have been deleted');
    }
    
} catch (Exception $e) {
    // Log the actual error for debugging
    error_log("Error in cancel_registration.php: " . $e->getMessage());
    
    // Return error information
    $response['success'] = false;
    $response['message'] = $e->getMessage();
} finally {
    // Ensure database connection is closed
    if (isset($conn)) {
        $conn->close();
    }
    
    // Send JSON response
    echo json_encode($response);
    exit;
}
?>