document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const user = JSON.parse(localStorage.getItem('user')) || {};
    const token = localStorage.getItem('token');
    
    if (!user || !user.id || !token) {
        window.location.href = 'login.html';
        return;
    }

    // Load registered events when page loads
    fetchRegisteredEvents();

    // Set up refresh button
    document.getElementById('refreshEventsBtn')?.addEventListener('click', fetchRegisteredEvents);
});

function fetchRegisteredEvents() {
    const user = JSON.parse(localStorage.getItem('user')) || {};
    const token = localStorage.getItem('token');
    
    if (!user || !user.id || !token) {
        const errorMsg = 'User not authenticated. Please login again.';
        console.error(errorMsg);
        updateTableWithError(errorMsg);
        window.location.href = 'login.html';
        return;
    }

    // Show loading state
    const tableBody = document.getElementById('registeredEventsTable');
    tableBody.innerHTML = '<tr><td colspan="8" class="text-center">Loading registrations...</td></tr>';

    fetch(`./api/fetch_registered_events.php?action=get_user_registrations`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        },
        credentials: 'include' // Important for session cookies
    })
    .then(response => {
        if (response.status === 401) {
            window.location.href = 'login.html';
            return;
        }
        if (!response.ok) {
            throw new Error('Request failed with status ' + response.status);
        }
        return response.json();
    })
    // ... rest of the function remains the same ...
}

function displayRegisteredEvents(registrations) {
    const tableBody = document.getElementById('registeredEventsTable');
    
    if (!registrations || registrations.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" class="text-center">No registered events found.</td></tr>';
        return;
    }

    tableBody.innerHTML = registrations.map(reg => {
        const eventDate = formatDate(reg.seminar_date) || 'N/A';
        const timeDisplay = `${formatTime(reg.start_time) || 'N/A'} - ${formatTime(reg.end_time) || 'N/A'}`;
        const registrationDate = formatDate(reg.registration_date) || 'N/A';
        const statusClass = getStatusBadgeClass(reg.status);

        return `
            <tr>
                <td>${escapeHtml(reg.seminar_title) || 'N/A'}</td>
                <td>${eventDate}</td>
                <td>${timeDisplay}</td>
                <td>${escapeHtml(reg.location) || 'N/A'}</td>
                <td>${escapeHtml(reg.speaker_name) || 'N/A'}</td>
                <td><span class="badge ${statusClass}">${reg.status || 'N/A'}</span></td>
                <td>${registrationDate}</td>
                <td>
                    ${reg.status === 'pending' ? 
                        `<button class="btn btn-sm btn-danger cancel-btn" data-id="${reg.registration_id}">
                            <i class="fas fa-times"></i> Cancel
                        </button>` : 
                        ''}
                </td>
            </tr>
        `;
    }).join('');

    // Add event listeners to cancel buttons
    document.querySelectorAll('.cancel-btn').forEach(button => {
        button.addEventListener('click', function() {
            const registrationId = this.getAttribute('data-id');
            cancelRegistration(registrationId);
        });
    });
}

// ... rest of the functions remain the same ...
function cancelRegistration(registrationId) {
    if (!confirm('Are you sure you want to cancel this registration?')) {
        return;
    }
    
    const token = localStorage.getItem('token');
    
    fetch(`api/fetch_registered_events.php?action=cancel_registration`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            registration_id: registrationId
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data && data.success) {
            alert('Registration cancelled successfully');
            fetchRegisteredEvents();
        } else {
            throw new Error(data?.message || 'Failed to cancel registration');
        }
    })
    .catch(error => {
        console.error('Error cancelling registration:', error);
        alert(`Error cancelling registration: ${error.message}`);
    });
}

function updateTableWithError(message) {
    const tableBody = document.getElementById('registeredEventsTable');
    tableBody.innerHTML = `
        <tr>
            <td colspan="8" class="text-center text-danger">
                Error loading registrations: ${escapeHtml(message)}
                <button class="btn btn-sm btn-primary mt-2" onclick="fetchRegisteredEvents()">
                    <i class="fas fa-sync-alt"></i> Try Again
                </button>
            </td>
        </tr>
    `;
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatTime(timeString) {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
}

function getStatusBadgeClass(status) {
    switch(status) {
        case 'approved': return 'bg-approved';
        case 'rejected': return 'bg-rejected';
        default: return 'bg-pending';
    }
}

function escapeHtml(unsafe) {
    if (!unsafe) return unsafe;
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}