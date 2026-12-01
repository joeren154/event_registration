<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Include database connection
require_once 'connections.php';

// Set headers to prevent caching and specify JSON response
header('Content-Type: application/json');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

// Check if the request is POST
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    // Get form data and sanitize inputs
    $lastName = $conn->real_escape_string($_POST['lastName']);
    $firstName = $conn->real_escape_string($_POST['firstName']);
    $middleName = isset($_POST['middleName']) ? $conn->real_escape_string($_POST['middleName']) : '';
    $email = $conn->real_escape_string($_POST['email']);
    $phoneNumber = $conn->real_escape_string($_POST['phone']);
    $address = $conn->real_escape_string($_POST['address']);
    $password = $conn->real_escape_string($_POST['password']);
    $gender = $conn->real_escape_string($_POST['gender']);
    $birthdate = $conn->real_escape_string($_POST['birthdate']);
    $attendeeStatus = $conn->real_escape_string($_POST['attendee_status']);
    
    // Hash the password
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    // Prepare SQL statement - fixed column names to match database schema
    $sql = "INSERT INTO tb_attendee (firstName, lastName, middleName, email, phone, address, password, gender, birthdate, attendee_status) 
            VALUES ('$firstName', '$lastName', '$middleName', '$email', '$phoneNumber', '$address', '$hashedPassword', '$gender', '$birthdate', '$attendeeStatus')";
    
    // Response array
    $response = array();
    
    // Execute query
    if ($conn->query($sql) === TRUE) {
        $response['success'] = true;
        $response['message'] = 'Registration successful!';
    } else {
        $response['success'] = false;
        
        // Check for duplicate email
        if ($conn->errno == 1062) {
            $response['message'] = 'Email address already exists. Please use a different email.';
        } else {
            $response['message'] = 'Error: ' . $conn->error;
        }
    }
    
    // Return JSON response
    echo json_encode($response);
} else {
    // If not a POST request
    $response = array(
        'success' => false,
        'message' => 'Invalid request method'
    );
    echo json_encode($response);
}

// Close connection
$conn->close();
?>
