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
        case 'check_registration':
            $seminarId = $_GET['seminar_id'] ?? 0;
            
            $stmt = $pdo->prepare("
                SELECT COUNT(*) 
                FROM registrations 
                WHERE user_id = :user_id AND seminar = :seminar_id
            ");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->bindParam(':seminar_id', $seminarId, PDO::PARAM_INT);
            $stmt->execute();
            $count = $stmt->fetchColumn();
            
            echo json_encode(['success' => true, 'exists' => ($count > 0)]);
            break;

        case 'get_upcoming_seminars':
            $stmt = $pdo->prepare("
                SELECT s.*, CONCAT(sp.first_name, ' ', sp.last_name) as speaker_name, 
                (SELECT COUNT(*) FROM registrations WHERE seminar = s.seminar_id AND status = 'approved') as registrations,
                (SELECT status FROM registrations WHERE seminar = s.seminar_id AND user_id = :user_id LIMIT 1) as user_registration_status,
                (SELECT registration_id FROM registrations WHERE seminar = s.seminar_id AND user_id = :user_id LIMIT 1) as registration_id
                FROM seminars s
                LEFT JOIN speakers sp ON s.speaker = sp.speaker_id
                WHERE s.date >= CURDATE()
                AND (
                    s.seminar_id NOT IN (
                    SELECT seminar FROM registrations WHERE user_id = :user_id AND status = 'approved'
                    )
                    OR
                    EXISTS (
                        SELECT 1 FROM registrations 
                        WHERE seminar = s.seminar_id 
                        AND user_id = :user_id 
                        AND status = 'pending'
                    )
                )
                ORDER BY s.date, s.start_time
            ");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $seminars = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
            echo json_encode(['success' => true, 'data' => $seminars]);
            break;
            
        case 'get_user_registrations':
            $stmt = $pdo->prepare("
                SELECT r.*, s.title as seminar_title, s.date as seminar_date, 
                s.start_time, s.end_time, s.location, 
                CONCAT(sp.first_name, ' ', sp.last_name) as speaker_name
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
                
            echo json_encode(['success' => true, 'data' => $registrations]);
            break;
            
        case 'add_registration':
            $input = json_decode(file_get_contents('php://input'), true);
                        
            // First check if user already has a registration for this seminar
            $stmt = $pdo->prepare("
                SELECT COUNT(*) 
                FROM registrations 
                WHERE user_id = :user_id AND seminar = :seminar_id
            ");
            $stmt->bindParam(':user_id', $input['user_id']);
            $stmt->bindParam(':seminar_id', $input['seminar']);
            $stmt->execute();
            $count = $stmt->fetchColumn();
                
            if ($count > 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'You are already registered for this seminar']);
                exit;
            }
                        
            // Verify the user exists in tb_attendee
            $stmt = $pdo->prepare("SELECT id FROM tb_attendee WHERE id = ?");
            $stmt->execute([$input['user_id']]);
            $userExists = $stmt->fetchColumn();
                        
            if (!$userExists) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'User does not exist']);
                exit;
            }
                        
            // Get admin_id from the seminar
            $stmt = $pdo->prepare("SELECT admin_id FROM seminars WHERE seminar_id = ?");
            $stmt->execute([$input['seminar']]);
            $admin_id = $stmt->fetchColumn();
                        
            $stmt = $pdo->prepare("
                INSERT INTO registrations 
                (name, email, phone, seminar, date, status, user_id, admin_id) 
                VALUES 
                (:name, :email, :phone, :seminar, :date, :status, :user_id, :admin_id)
            ");
                        
            $stmt->bindParam(':name', $input['name']);
            $stmt->bindParam(':email', $input['email']);
            $stmt->bindParam(':phone', $input['phone']);
            $stmt->bindParam(':seminar', $input['seminar']);
            $stmt->bindParam(':date', $input['date']);
            $stmt->bindParam(':status', $input['status']);
            $stmt->bindParam(':user_id', $input['user_id']);
            $stmt->bindParam(':admin_id', $admin_id);
                        
            if ($stmt->execute()) {
                $registrationId = $pdo->lastInsertId();
                $message = "Your registration for seminar has been submitted and is pending approval";
                createNotification($pdo, $input['user_id'], $registrationId, $message, 'pending');
                        
                echo json_encode(['success' => true, 'message' => 'Registration submitted successfully']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Failed to submit registration']);
            }
            break;
            
        case 'get_upcoming_seminars_count':
            $stmt = $pdo->query("SELECT COUNT(*) as count FROM seminars WHERE date >= CURDATE()");
            $count = $stmt->fetchColumn();
            echo json_encode(['success' => true, 'count' => $count]);
            break;
            
        case 'get_user_registrations_count':
            $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM registrations WHERE user_id = :user_id");
            $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
            $stmt->execute();
            $count = $stmt->fetchColumn();
            echo json_encode(['success' => true, 'count' => $count]);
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
            
            // Start transaction
            $pdo->beginTransaction();
            
            try {
                // First delete notifications for this registration
                $stmt = $pdo->prepare("DELETE FROM notifications WHERE registration_id = ?");
                $stmt->execute([$input['registration_id']]);
                
                // Then delete the registration
                $stmt = $pdo->prepare("DELETE FROM registrations WHERE registration_id = ?");
                $stmt->execute([$input['registration_id']]);
                
                // Commit the transaction
                $pdo->commit();
                
                echo json_encode(['success' => true, 'message' => 'Registration cancelled successfully']);
            } catch (Exception $e) {
                // Rollback on error
                $pdo->rollBack();
                http_response_code(500);
                echo json_encode(['success' => false, 'message' => 'Failed to cancel registration: ' . $e->getMessage()]);
            }
            break;
            
        case 'get_notifications':
            $stmt = $pdo->prepare("
                SELECT n.*, r.seminar, s.title as seminar_title
                FROM notifications n
                JOIN registrations r ON n.registration_id = r.registration_id
                JOIN seminars s ON r.seminar = s.seminar_id
                WHERE n.user_id = ?
                ORDER BY n.created_at DESC
            ");
            $stmt->execute([$userId]);
            $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode(['success' => true, 'data' => $notifications]);
            break;
            
        case 'get_notifications_count':
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as count
                FROM notifications
                WHERE user_id = ? AND is_read = 0
            ");
            $stmt->execute([$userId]);
            $count = $stmt->fetchColumn();
            
            echo json_encode(['success' => true, 'count' => $count]);
            break;
            
        default:
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid action']);
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
} catch (Exception $e) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}

function createNotification($pdo, $userId, $registrationId, $message, $status) {
    $stmt = $pdo->prepare("
        INSERT INTO notifications 
        (user_id, registration_id, message, status) 
        VALUES 
        (?, ?, ?, ?)
    ");
    return $stmt->execute([$userId, $registrationId, $message, $status]);
}
?>