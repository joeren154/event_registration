<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Get the authorization token
$headers = getallheaders();
$token = isset($headers['Authorization']) ? str_replace('Bearer ', '', $headers['Authorization']) : null;

// Check for token in query string as fallback (for testing)
if (!$token && isset($_GET['token'])) {
    $token = $_GET['token'];
}

// Check if user data exists in the token or session
if (!$token) {
    echo json_encode([
        'success' => false,
        'message' => 'No authorization token provided'
    ]);
    exit;
}

// In a real application, you would validate the token here
// For now, we'll just return mock data

$response = [
    'success' => true,
    'message' => 'Dashboard data retrieved successfully',
    'stats' => [
        'upcomingEvents' => 3,
        'registeredEvents' => 1,
        'notifications' => 2
    ],
    'events' => [
        [
            'name' => 'Annual Tech Conference',
            'date' => '2023-12-15',
            'location' => 'Convention Center',
            'status' => 'Registered'
        ],
        [
            'name' => 'Web Development Workshop',
            'date' => '2023-12-20',
            'location' => 'Tech Hub',
            'status' => 'Open'
        ],
        [
            'name' => 'Networking Mixer',
            'date' => '2023-12-28',
            'location' => 'Grand Hotel',
            'status' => 'Open'
        ]
    ]
];

echo json_encode($response);
?>
