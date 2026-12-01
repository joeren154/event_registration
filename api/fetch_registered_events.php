<?php
header('Content-Type: application/json');
require_once 'db_connection.php';

session_start();

$action = $_GET['action'] ?? $_POST['action'] ?? '';

try {
    // Check if user is logged in
    if (!isset($_SESSION['user_id'])) {
        throw new Exception('User not authenticated');
    }
    $userId = $_SESSION['user_id'];

    switch ($action) {
        case 'get_user_registrations':
            $stmt = $pdo->prepare("
                SELECT r.registration_id, r.date as registration_date, r.status,
                       s.seminar_id, s.title as seminar_title, s.date as seminar_date, 
                       s.start_time, s.end_time, s.location, s.description,
                       CONCAT(sp.first_name, ' ', sp.last_name) as speaker_name,
                       sp.expertise as speaker_expertise
                FROM registrations r
                JOIN seminars s ON r.seminar = s.seminar_id
                LEFT JOIN speakers sp ON s.speaker = sp.speaker_id
                WHERE r.user_id = :user_id
                ORDER BY 
                    CASE 
                        WHEN r.status = 'pending' THEN 1
                        WHEN r.status = 'approved' THEN 2
                        ELSE 3
                    END,
                    r.date DESC
            ");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $registrations = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true, 
                'data' => $registrations,
                'message' => 'Registrations fetched successfully'
            ]);
            break;
            
        case 'cancel_registration':
            $input = json_decode(file_get_contents('php://input'), true);
            
            if (empty($input['registration_id'])) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Registration ID is required']);
                exit;
            }
            
            // Verify the registration belongs to this user
            $stmt = $pdo->prepare("SELECT user_id FROM registrations WHERE registration_id = ?");
            $stmt->execute([$input['registration_id']]);
            $regUserId = $stmt->fetchColumn();
            
            if ($regUserId != $userId) {
                http_response_code(403);
                echo json_encode(['success' => false, 'message' => 'You can only cancel your own registrations']);
                exit;
            }
            
            // Delete the registration
            $stmt = $pdo->prepare("DELETE FROM registrations WHERE registration_id = ?");
            $stmt->execute([$input['registration_id']]);
            
            echo json_encode(['success' => true, 'message' => 'Registration cancelled successfully']);
            break;

        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
} catch (PDOException $e) {
    error_log("Database error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error occurred']);
} catch (Exception $e) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>