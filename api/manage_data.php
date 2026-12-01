<?php
header('Content-Type: application/json');
require_once 'db_connection.php';

// Start session for admin authentication
session_start();

$action = $_GET['action'] ?? $_POST['action'] ?? '';

// Helper function to get admin ID from session
function getAdminId() {
    if (!isset($_SESSION['admin_id'])) {
        throw new Exception('Admin not authenticated');
    }
    return $_SESSION['admin_id'];
}

try {
    switch ($action) {
        case 'get_dashboard_stats':
            echo json_encode(getDashboardStats());
            break;
        case 'get_seminars':
            echo json_encode(getAllSeminars());
            break;
        case 'get_seminar':
            $id = intval($_GET['id'] ?? 0);
            echo json_encode(getSeminarById($id));
            break;
        case 'add_seminar':
            echo json_encode(addSeminar($_POST));
            break;
        case 'update_seminar':
            echo json_encode(updateSeminar($_POST));
            break;
        case 'delete_seminar':
            $id = intval($_POST['id'] ?? 0);
            echo json_encode(deleteSeminar($id));
            break;
        case 'get_speakers':
            echo json_encode(getAllSpeakers());
            break;
        case 'get_speaker':
            $id = intval($_GET['id'] ?? 0);
            echo json_encode(getSpeakerById($id));
            break;
        case 'add_speaker':
            echo json_encode(addSpeaker($_POST));
            break;
        case 'update_speaker':
            echo json_encode(updateSpeaker($_POST));
            break;
        case 'delete_speaker':
            $id = intval($_POST['id'] ?? 0);
            echo json_encode(deleteSpeaker($id));
            break;
        case 'get_registrations':
            echo json_encode(getFilteredRegistrations($_GET));
            break;
        case 'get_registration':
            $id = intval($_GET['id'] ?? 0);
            echo json_encode(getRegistrationById($id));
            break;
        case 'add_registration':
            echo json_encode(addRegistration($_POST));
            break;
        case 'update_registration':
            echo json_encode(updateRegistration($_POST));
            break;
        case 'update_registration_status':
            echo json_encode(updateRegistrationStatus($_POST));
            break;
        case 'get_upcoming_seminars':
            echo json_encode(getUpcomingSeminars());
            break;
        case 'get_upcoming_seminars_count':
            echo json_encode(getUpcomingSeminarsCount());
            break;
        case 'get_user_registrations':
            $userId = intval($_GET['user_id'] ?? 0);
            echo json_encode(getUserRegistrations($userId));
            break;
        case 'get_user_registrations_count':
            $userId = intval($_GET['user_id'] ?? 0);
            echo json_encode(getUserRegistrationsCount($userId));
            break;
            // Add this case to the switch statement in manage_data.php
        case 'cleanup_past_seminars':
            echo json_encode(cleanupPastSeminars());
            break;

        // Add this function to manage_data.php
        function cleanupPastSeminars() {
            global $pdo;
            $admin_id = getAdminId();
            
            try {
                $pdo->beginTransaction();
                
                // Get all past seminars for this admin
                $stmt = $pdo->prepare("
                    SELECT seminar_id 
                    FROM seminars 
                    WHERE date < CURDATE() AND admin_id = ?
                ");
                $stmt->execute([$admin_id]);
                $pastSeminars = $stmt->fetchAll(PDO::FETCH_COLUMN);
                
                $deletedCount = 0;
                
                if (!empty($pastSeminars)) {
                    // First delete registrations for these seminars
                    $placeholders = implode(',', array_fill(0, count($pastSeminars), '?'));
                    $stmt = $pdo->prepare("
                        DELETE FROM registrations 
                        WHERE seminar IN ($placeholders)
                    ");
                    $stmt->execute($pastSeminars);
                    
                    // Then delete the seminars
                    $stmt = $pdo->prepare("
                        DELETE FROM seminars 
                        WHERE seminar_id IN ($placeholders)
                    ");
                    $stmt->execute($pastSeminars);
                    
                    $deletedCount = count($pastSeminars);
                }
                
                $pdo->commit();
                
                return [
                    'success' => true,
                    'message' => "Cleaned up $deletedCount past seminars and their registrations"
                ];
            } catch (PDOException $e) {
                $pdo->rollBack();
                return [
                    'success' => false,
                    'message' => 'Database error during cleanup: ' . $e->getMessage()
                ];
            }
        }

        // In the switch statement for actions:
        case 'delete_registration':
            $registrationId = $_POST['id'];
            $stmt = $conn->prepare("DELETE FROM registrations WHERE registration_id = ?");
            $stmt->bind_param("i", $registrationId);
            
            if ($stmt->execute()) {
                $response = ['success' => true, 'message' => 'Registration deleted successfully'];
            } else {
                $response = ['success' => false, 'message' => 'Error deleting registration'];
            }
            break;
                default:
                    echo json_encode(['success' => false, 'message' => 'Invalid action']);
            }
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}

function getDashboardStats() {
    global $pdo;
    $admin_id = getAdminId();
    
    $stats = [
        'total_seminars' => 0,
        'total_speakers' => 0,
        'total_registrations' => 0,
        'pending_registrations' => [],
        'recent_registrations' => [],
        'upcoming_seminars' => []
    ];
    
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM seminars WHERE admin_id = ?");
    $stmt->execute([$admin_id]);
    $stats['total_seminars'] = $stmt->fetchColumn();
    
    $stmt = $pdo->prepare("SELECT COUNT(*) FROM speakers WHERE admin_id = ?");
    $stmt->execute([$admin_id]);
    $stats['total_speakers'] = $stmt->fetchColumn();
    
    $stmt = $pdo->prepare("
        SELECT COUNT(*) 
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        WHERE s.admin_id = ?
    ");
    $stmt->execute([$admin_id]);
    $stats['total_registrations'] = $stmt->fetchColumn();
    
    $stmt = $pdo->prepare("
        SELECT r.*, s.title as seminar_title, 
               CONCAT(u.firstName, ' ', u.lastName) as attendee_name
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        LEFT JOIN tb_attendee u ON r.user_id = u.id
        WHERE r.status = 'pending' AND r.admin_id = ?
        ORDER BY r.date DESC
        LIMIT 5
    ");
    $stmt->execute([$admin_id]);
    $stats['pending_registrations'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    $stmt = $pdo->prepare("
        SELECT r.name, s.title as seminar, r.date, r.status 
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        WHERE s.admin_id = ?
        ORDER BY r.date DESC LIMIT 5
    ");
    $stmt->execute([$admin_id]);
    $stats['recent_registrations'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    $stmt = $pdo->prepare("
        SELECT s.title, s.date, COUNT(r.registration_id) as registrations
        FROM seminars s
        LEFT JOIN registrations r ON s.seminar_id = r.seminar AND r.status = 'approved'
        WHERE s.date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)
        AND s.admin_id = ?
        GROUP BY s.seminar_id
        ORDER BY s.date ASC
    ");
    $stmt->execute([$admin_id]);
    $stats['upcoming_seminars'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    return ['success' => true, 'data' => $stats];
}

function updateRegistrationStatus($data) {
    global $pdo;
    $admin_id = getAdminId();
    
    if (empty($data['id']) || empty($data['status'])) {
        return ['success' => false, 'message' => 'ID and status are required'];
    }
    
    $allowedStatuses = ['pending', 'approved', 'rejected'];
    if (!in_array($data['status'], $allowedStatuses)) {
        return ['success' => false, 'message' => 'Invalid status'];
    }
    
    // Check if admin owns this registration
    $stmt = $pdo->prepare("
        SELECT admin_id 
        FROM registrations 
        WHERE registration_id = ?
    ");
    $stmt->execute([$data['id']]);
    $reg_admin = $stmt->fetchColumn();
    
    if ($reg_admin != $admin_id) {
        return ['success' => false, 'message' => 'You can only update registrations for your seminars'];
    }
    
    try {
        $pdo->beginTransaction();
        
        // Update registration status
        $stmt = $pdo->prepare("
            UPDATE registrations SET
                status = ?
            WHERE registration_id = ?
        ");
        $stmt->execute([
            $data['status'],
            $data['id']
        ]);
        
        // Get registration details
        $stmt = $pdo->prepare("
            SELECT r.user_id, s.title as seminar_title
            FROM registrations r
            JOIN seminars s ON r.seminar = s.seminar_id
            WHERE r.registration_id = ?
        ");
        $stmt->execute([$data['id']]);
        $registration = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($registration) {
            // Create notification
            $message = "Your registration for '{$registration['seminar_title']}' has been {$data['status']}";
            $stmt = $pdo->prepare("
                INSERT INTO notifications 
                (user_id, registration_id, message, status, is_read)
                VALUES (?, ?, ?, ?, 0)
            ");
            $stmt->execute([
                $registration['user_id'],
                $data['id'],
                $message,
                $data['status']
            ]);
        }
        
        $pdo->commit();
        
        return ['success' => true, 'message' => 'Registration status updated successfully'];
    } catch (PDOException $e) {
        $pdo->rollBack();
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}
function getAllSeminars() {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT s.*, 
               sp.speaker_id,
               CONCAT(sp.first_name, ' ', sp.last_name) as speaker_name,
               sp.expertise as speaker_expertise,
               COUNT(r.registration_id) as registrations
        FROM seminars s
        LEFT JOIN speakers sp ON s.speaker = sp.speaker_id
        LEFT JOIN registrations r ON s.seminar_id = r.seminar AND r.status = 'approved'
        WHERE s.admin_id = ?
        GROUP BY s.seminar_id
        ORDER BY s.date ASC
    ");
    $stmt->execute([$admin_id]);
    return ['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)];
}

function getSeminarById($id) {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT s.*, sp.speaker_id, sp.first_name, sp.last_name, sp.expertise
        FROM seminars s
        LEFT JOIN speakers sp ON s.speaker = sp.speaker_id
        WHERE s.seminar_id = ? AND s.admin_id = ?
    ");
    $stmt->execute([$id, $admin_id]);
    $seminar = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$seminar) {
        return ['success' => false, 'message' => 'Seminar not found or access denied'];
    }
    
    return ['success' => true, 'data' => $seminar];
}

function addSeminar($data) {
    global $pdo;
    $admin_id = getAdminId();
    
    $required = ['title', 'date', 'start_time', 'end_time', 'location', 'speaker', 'description', 'capacity'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return ['success' => false, 'message' => "$field is required"];
        }
    }
    
    $data['title'] = filter_var($data['title'], FILTER_SANITIZE_STRING);
    $data['date'] = filter_var($data['date'], FILTER_SANITIZE_STRING);
    $data['capacity'] = filter_var($data['capacity'], FILTER_SANITIZE_NUMBER_INT);
    $data['start_time'] = filter_var($data['start_time'], FILTER_SANITIZE_STRING);
    $data['end_time'] = filter_var($data['end_time'], FILTER_SANITIZE_STRING);
    $data['location'] = filter_var($data['location'], FILTER_SANITIZE_STRING);
    $data['speaker'] = filter_var($data['speaker'], FILTER_SANITIZE_NUMBER_INT);
    $data['description'] = filter_var($data['description'], FILTER_SANITIZE_STRING);
    
    $stmt = $pdo->prepare("SELECT admin_id FROM speakers WHERE speaker_id = ?");
    $stmt->execute([$data['speaker']]);
    $speaker_admin = $stmt->fetchColumn();
    
    if ($speaker_admin != $admin_id) {
        return ['success' => false, 'message' => 'You can only assign speakers you created'];
    }
    
    try {
        $stmt = $pdo->prepare("
            INSERT INTO seminars (title, capacity, date, start_time, end_time, location, speaker, description, admin_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['title'],
            $data['capacity'],
            $data['date'],
            $data['start_time'],
            $data['end_time'],
            $data['location'],
            $data['speaker'],
            $data['description'],
            $admin_id
        ]);
        
        return ['success' => true, 'message' => 'Seminar added successfully', 'id' => $pdo->lastInsertId()];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function updateSeminar($data) {
    global $pdo;
    $admin_id = getAdminId();
    
    if (empty($data['seminar_id'])) {
        return ['success' => false, 'message' => 'Seminar ID is required'];
    }
    
    $stmt = $pdo->prepare("SELECT admin_id FROM seminars WHERE seminar_id = ?");
    $stmt->execute([$data['seminar_id']]);
    $seminar_admin = $stmt->fetchColumn();
    
    if ($seminar_admin != $admin_id) {
        return ['success' => false, 'message' => 'You can only update seminars you created'];
    }
    
    $required = ['title', 'date', 'capacity', 'start_time', 'end_time', 'location', 'speaker', 'description'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return ['success' => false, 'message' => "$field is required"];
        }
    }
    
    $data['title'] = filter_var($data['title'], FILTER_SANITIZE_STRING);
    $data['date'] = filter_var($data['date'], FILTER_SANITIZE_STRING);
    $data['capacity'] = filter_var($data['capacity'], FILTER_SANITIZE_NUMBER_INT);
    $data['start_time'] = filter_var($data['start_time'], FILTER_SANITIZE_STRING);
    $data['end_time'] = filter_var($data['end_time'], FILTER_SANITIZE_STRING);
    $data['location'] = filter_var($data['location'], FILTER_SANITIZE_STRING);
    $data['speaker'] = filter_var($data['speaker'], FILTER_SANITIZE_NUMBER_INT);
    $data['description'] = filter_var($data['description'], FILTER_SANITIZE_STRING);
    
    try {
        $stmt = $pdo->prepare("
            UPDATE seminars SET
                title = ?,
                capacity = ?,
                date = ?,
                start_time = ?,
                end_time = ?,
                location = ?,
                speaker = ?,
                description = ?
            WHERE seminar_id = ?
        ");
        $stmt->execute([
            $data['title'],
            $data['capacity'],
            $data['date'],
            $data['start_time'],
            $data['end_time'],
            $data['location'],
            $data['speaker'],
            $data['description'],
            $data['seminar_id']
        ]);
        
        return ['success' => true, 'message' => 'Seminar updated successfully'];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function deleteSeminar($id) {
    global $pdo;
    $admin_id = getAdminId();
    
    try {
        $stmt = $pdo->prepare("SELECT admin_id FROM seminars WHERE seminar_id = ?");
        $stmt->execute([$id]);
        $seminar_admin = $stmt->fetchColumn();
        
        if ($seminar_admin != $admin_id) {
            return ['success' => false, 'message' => 'You can only delete seminars you created'];
        }
        
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM registrations WHERE seminar = ?");
        $stmt->execute([$id]);
        $count = $stmt->fetchColumn();
        
        if ($count > 0) {
            return ['success' => false, 'message' => 'Cannot delete seminar with existing registrations'];
        }
        
        $stmt = $pdo->prepare("DELETE FROM seminars WHERE seminar_id = ?");
        $stmt->execute([$id]);
        
        return ['success' => true, 'message' => 'Seminar deleted successfully'];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function getAllSpeakers() {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("SELECT * FROM speakers WHERE admin_id = ? ORDER BY last_name, first_name");
    $stmt->execute([$admin_id]);
    return ['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)];
}

function getSpeakerById($id) {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("SELECT * FROM speakers WHERE speaker_id = ? AND admin_id = ?");
    $stmt->execute([$id, $admin_id]);
    $speaker = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$speaker) {
        return ['success' => false, 'message' => 'Speaker not found or access denied'];
    }
    
    return ['success' => true, 'data' => $speaker];
}

function addSpeaker($data) {
    global $pdo;
    $admin_id = getAdminId();
    
    $required = ['first_name', 'last_name', 'email', 'phone', 'expertise', 'bio'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return ['success' => false, 'message' => "$field is required"];
        }
    }
    
    $data['first_name'] = filter_var($data['first_name'], FILTER_SANITIZE_STRING);
    $data['last_name'] = filter_var($data['last_name'], FILTER_SANITIZE_STRING);
    $data['email'] = filter_var($data['email'], FILTER_SANITIZE_EMAIL);
    $data['phone'] = filter_var($data['phone'], FILTER_SANITIZE_STRING);
    $data['expertise'] = filter_var($data['expertise'], FILTER_SANITIZE_STRING);
    $data['bio'] = filter_var($data['bio'], FILTER_SANITIZE_STRING);
    
    try {
        $stmt = $pdo->prepare("
            INSERT INTO speakers (first_name, last_name, email, phone, expertise, bio, admin_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['first_name'],
            $data['last_name'],
            $data['email'],
            $data['phone'],
            $data['expertise'],
            $data['bio'],
            $admin_id
        ]);
        
        return ['success' => true, 'message' => 'Speaker added successfully', 'id' => $pdo->lastInsertId()];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function updateSpeaker($data) {
    global $pdo;
    $admin_id = getAdminId();
    
    if (empty($data['speaker_id'])) {
        return ['success' => false, 'message' => 'Speaker ID is required'];
    }
    
    $stmt = $pdo->prepare("SELECT admin_id FROM speakers WHERE speaker_id = ?");
    $stmt->execute([$data['speaker_id']]);
    $speaker_admin = $stmt->fetchColumn();
    
    if ($speaker_admin != $admin_id) {
        return ['success' => false, 'message' => 'You can only update speakers you created'];
    }
    
    $required = ['first_name', 'last_name', 'email', 'phone', 'expertise', 'bio'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return ['success' => false, 'message' => "$field is required"];
        }
    }
    
    $data['first_name'] = filter_var($data['first_name'], FILTER_SANITIZE_STRING);
    $data['last_name'] = filter_var($data['last_name'], FILTER_SANITIZE_STRING);
    $data['email'] = filter_var($data['email'], FILTER_SANITIZE_EMAIL);
    $data['phone'] = filter_var($data['phone'], FILTER_SANITIZE_STRING);
    $data['expertise'] = filter_var($data['expertise'], FILTER_SANITIZE_STRING);
    $data['bio'] = filter_var($data['bio'], FILTER_SANITIZE_STRING);
    
    try {
        $stmt = $pdo->prepare("
            UPDATE speakers SET
                first_name = ?,
                last_name = ?,
                email = ?,
                phone = ?,
                expertise = ?,
                bio = ?
            WHERE speaker_id = ?
        ");
        $stmt->execute([
            $data['first_name'],
            $data['last_name'],
            $data['email'],
            $data['phone'],
            $data['expertise'],
            $data['bio'],
            $data['speaker_id']
        ]);
        
        return ['success' => true, 'message' => 'Speaker updated successfully'];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function deleteSpeaker($id) {
    global $pdo;
    $admin_id = getAdminId();
    
    try {
        $stmt = $pdo->prepare("SELECT admin_id FROM speakers WHERE speaker_id = ?");
        $stmt->execute([$id]);
        $speaker_admin = $stmt->fetchColumn();
        
        if ($speaker_admin != $admin_id) {
            return ['success' => false, 'message' => 'You can only delete speakers you created'];
        }
        
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM seminars WHERE speaker = ?");
        $stmt->execute([$id]);
        $count = $stmt->fetchColumn();
        
        if ($count > 0) {
            return ['success' => false, 'message' => 'Cannot delete speaker assigned to seminars'];
        }
        
        $stmt = $pdo->prepare("DELETE FROM speakers WHERE speaker_id = ?");
        $stmt->execute([$id]);
        
        return ['success' => true, 'message' => 'Speaker deleted successfully'];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function getFilteredRegistrations($filters) {
    global $pdo;
    $admin_id = getAdminId();
    
    $where = ["s.admin_id = ?"];
    $params = [$admin_id];
    
    if (!empty($filters['seminar_id'])) {
        $where[] = "r.seminar = ?";
        $params[] = $filters['seminar_id'];
    }
    
    if (!empty($filters['date'])) {
        $where[] = "r.date = ?";
        $params[] = $filters['date'];
    }
    
    if (!empty($filters['search'])) {
        $search = "%{$filters['search']}%";
        $where[] = "(r.name LIKE ? OR r.email LIKE ? OR r.phone LIKE ?)";
        array_push($params, $search, $search, $search);
    }
    
    if (!empty($filters['status'])) {
        $where[] = "r.status = ?";
        $params[] = $filters['status'];
    }
    
    $whereClause = $where ? "WHERE " . implode(" AND ", $where) : "";
    
    $stmt = $pdo->prepare("
        SELECT r.*, s.title as seminar_title, 
               CONCAT(u.firstName, ' ', u.lastName) as user_name,
               u.email as user_email
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        LEFT JOIN tb_attendee u ON r.user_id = u.id
        $whereClause
        ORDER BY r.date DESC
    ");
    $stmt->execute($params);
    return ['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)];
}

function getRegistrationById($id) {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT r.*, s.title as seminar_title, s.seminar_id as seminar_id,
               CONCAT(u.firstName, ' ', u.lastName) as user_name,
               u.email as user_email, u.phone as user_phone
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        LEFT JOIN tb_attendee u ON r.user_id = u.id
        WHERE r.registration_id = ? AND s.admin_id = ?
    ");
    $stmt->execute([$id, $admin_id]);
    $registration = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$registration) {
        return ['success' => false, 'message' => 'Registration not found or access denied'];
    }
    
    return ['success' => true, 'data' => $registration];
}

function addRegistration($data) {
    global $pdo;
    
    $required = ['name', 'email', 'seminar', 'date', 'user_id'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return ['success' => false, 'message' => "$field is required"];
        }
    }
    
    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'message' => 'Invalid email format'];
    }
    
    $stmt = $pdo->prepare("
        SELECT s.capacity, COUNT(r.registration_id) as registrations
        FROM seminars s
        LEFT JOIN registrations r ON s.seminar_id = r.seminar AND r.status = 'approved'
        WHERE s.seminar_id = ?
        GROUP BY s.seminar_id
    ");
    $stmt->execute([$data['seminar']]);
    $seminar = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$seminar) {
        return ['success' => false, 'message' => 'Seminar not found'];
    }
    
    if ($seminar['capacity'] && ($seminar['registrations'] >= $seminar['capacity'])) {
        return ['success' => false, 'message' => 'Seminar is full'];
    }
    
    $stmt = $pdo->prepare("
        SELECT COUNT(*) 
        FROM registrations 
        WHERE seminar = ? AND user_id = ?
    ");
    $stmt->execute([$data['seminar'], $data['user_id']]);
    $existing = $stmt->fetchColumn();
    
    if ($existing > 0) {
        return ['success' => false, 'message' => 'You are already registered for this seminar'];
    }
    
    $data['name'] = filter_var($data['name'], FILTER_SANITIZE_STRING);
    $data['email'] = filter_var($data['email'], FILTER_SANITIZE_EMAIL);
    $data['phone'] = filter_var($data['phone'] ?? '', FILTER_SANITIZE_STRING);
    $data['seminar'] = filter_var($data['seminar'], FILTER_SANITIZE_NUMBER_INT);
    $data['date'] = filter_var($data['date'], FILTER_SANITIZE_STRING);
    $data['user_id'] = filter_var($data['user_id'], FILTER_SANITIZE_NUMBER_INT);
    $data['status'] = 'pending';
    
    try {
        $stmt = $pdo->prepare("
            INSERT INTO registrations (name, email, phone, seminar, date, status, user_id)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['name'],
            $data['email'],
            $data['phone'],
            $data['seminar'],
            $data['date'],
            $data['status'],
            $data['user_id']
        ]);
        
        return ['success' => true, 'message' => 'Registration added successfully', 'id' => $pdo->lastInsertId()];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}

function updateRegistration($data) {
    global $pdo;
    $admin_id = getAdminId();
    
    if (empty($data['registration_id'])) {
        return ['success' => false, 'message' => 'Registration ID is required'];
    }
    
    $stmt = $pdo->prepare("
        SELECT s.admin_id 
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        WHERE r.registration_id = ?
    ");
    $stmt->execute([$data['registration_id']]);
    $reg_admin = $stmt->fetchColumn();
    
    if ($reg_admin != $admin_id) {
        return ['success' => false, 'message' => 'You can only update registrations for your seminars'];
    }
    
    $required = ['name', 'email', 'seminar', 'date'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            return ['success' => false, 'message' => "$field is required"];
        }
    }
    
    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        return ['success' => false, 'message' => 'Invalid email format'];
    }
    
    $data['name'] = filter_var($data['name'], FILTER_SANITIZE_STRING);
    $data['email'] = filter_var($data['email'], FILTER_SANITIZE_EMAIL);
    $data['phone'] = filter_var($data['phone'], FILTER_SANITIZE_STRING);
    $data['seminar'] = filter_var($data['seminar'], FILTER_SANITIZE_NUMBER_INT);
    $data['date'] = filter_var($data['date'], FILTER_SANITIZE_STRING);
    
    try {
        $stmt = $pdo->prepare("
            UPDATE registrations SET
                name = ?,
                email = ?,
                phone = ?,
                seminar = ?,
                date = ?
            WHERE registration_id = ?
        ");
        $stmt->execute([
            $data['name'],
            $data['email'],
            $data['phone'],
            $data['seminar'],
            $data['date'],
            $data['registration_id']
        ]);
        
        return ['success' => true, 'message' => 'Registration updated successfully'];
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Database error: ' . $e->getMessage()];
    }
}



function getUpcomingSeminars() {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT s.*, 
               (s.capacity - COUNT(r.registration_id)) as available_seats,
               CONCAT(sp.first_name, ' ', sp.last_name) as speaker_name,
               s.start_time,
               s.end_time,
               s.location
        FROM seminars s
        LEFT JOIN registrations r ON s.seminar_id = r.seminar AND r.status = 'approved'
        LEFT JOIN speakers sp ON s.speaker = sp.speaker_id
        WHERE s.date >= CURDATE() AND s.admin_id = ?
        GROUP BY s.seminar_id
        HAVING available_seats > 0 OR s.capacity IS NULL
        ORDER BY s.date ASC
    ");
    $stmt->execute([$admin_id]);
    return ['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)];
}

function getUpcomingSeminarsCount() {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as count
        FROM seminars
        WHERE date >= CURDATE() AND admin_id = ?
    ");
    $stmt->execute([$admin_id]);
    $count = $stmt->fetchColumn();
    return ['success' => true, 'count' => $count];
}

function getUserRegistrations($userId) {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT r.*, s.title as seminar_title, s.date as seminar_date,
               s.start_time, s.end_time, s.location
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        WHERE r.user_id = ? AND s.admin_id = ?
        ORDER BY r.date DESC
    ");
    $stmt->execute([$userId, $admin_id]);
    return ['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)];
}

function getUserRegistrationsCount($userId) {
    global $pdo;
    $admin_id = getAdminId();
    
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as count
        FROM registrations r
        JOIN seminars s ON r.seminar = s.seminar_id
        WHERE r.user_id = ? AND s.admin_id = ?
    ");
    $stmt->execute([$userId, $admin_id]);
    $count = $stmt->fetchColumn();
    return ['success' => true, 'count' => $count];
}