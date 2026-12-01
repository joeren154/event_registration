<?php
require_once 'db_connection.php';

// Start session for admin authentication
session_start();

// Helper function to get admin ID from session
function getAdminId() {
    if (!isset($_SESSION['admin_id'])) {
        die(json_encode(['success' => false, 'message' => 'Admin not authenticated']));
    }
    return $_SESSION['admin_id'];
}

// Get filters from POST data
$seminar_id = $_POST['seminar_id'] ?? '';
$date = $_POST['date'] ?? '';
$search = $_POST['search'] ?? '';
$admin_id = getAdminId();

// Set headers for Excel file download
header('Content-Type: application/vnd.ms-excel');
header('Content-Disposition: attachment; filename="registrations_export_' . date('Y-m-d') . '.xls"');
header('Pragma: no-cache');
header('Expires: 0');

// Create Excel content
$output = "<table border='1'>";
$output .= "<tr>
    <th>Name</th>
    <th>Email</th>
    <th>Phone</th>
    <th>Event</th>
    <th>Registration Date</th>
    <th>Status</th>
</tr>";

try {
    $where = ["s.admin_id = ?"];
    $params = [$admin_id];
    
    if (!empty($seminar_id)) {
        $where[] = "r.seminar = ?";
        $params[] = $seminar_id;
    }
    
    if (!empty($date)) {
        $where[] = "r.date = ?";
        $params[] = $date;
    }
    
    if (!empty($search)) {
        $searchTerm = "%$search%";
        $where[] = "(r.name LIKE ? OR r.email LIKE ? OR r.phone LIKE ?)";
        array_push($params, $searchTerm, $searchTerm, $searchTerm);
    }
    
    $whereClause = $where ? "WHERE " . implode(" AND ", $where) : "";
    
    $stmt = $pdo->prepare("
        SELECT r.name, r.email, r.phone, s.title as seminar_title, 
               r.date as registration_date, r.status,
               CONCAT(u.firstName, ' ', u.lastName) as user_name,
               u.email as user_email, u.phone as user_phone
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        LEFT JOIN tb_attendee u ON r.user_id = u.id
        $whereClause
        ORDER BY r.date DESC
    ");
    $stmt->execute($params);
    $registrations = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($registrations as $reg) {
        $name = $reg['user_name'] ?? $reg['name'];
        $email = $reg['user_email'] ?? $reg['email'];
        $phone = $reg['user_phone'] ?? $reg['phone'];
        
        $output .= "<tr>
            <td>" . htmlspecialchars($name) . "</td>
            <td>" . htmlspecialchars($email) . "</td>
            <td>" . htmlspecialchars($phone) . "</td>
            <td>" . htmlspecialchars($reg['seminar_title']) . "</td>
            <td>" . htmlspecialchars($reg['registration_date']) . "</td>
            <td>" . htmlspecialchars($reg['status']) . "</td>
        </tr>";
    }
    
    $output .= "</table>";
    echo $output;
    
} catch (PDOException $e) {
    die("Error generating Excel file: " . $e->getMessage());
}