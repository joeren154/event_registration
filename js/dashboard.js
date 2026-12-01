// Update the DOMContentLoaded event listener
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const user = JSON.parse(localStorage.getItem('user')) || {};
    const token = localStorage.getItem('token');
    
    if (!user || Object.keys(user).length === 0 || !token) {
        window.location.href = 'login.html';
        return;
    }

    // Display user information
    displayUserInfo(user);

    // Set up event listeners
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    document.getElementById('refreshEventsBtn')?.addEventListener('click', function() {
        if (window.location.pathname.includes('registered_events.html')) {
            loadUserRegistrations();
        } else {
            loadUpcomingSeminars();
        }
    });
    
    document.getElementById('eventsLink')?.addEventListener('click', function(e) {
        e.preventDefault();
        window.location.href = 'dashboard.html';
    });
    
    // Load appropriate data based on current page
    if (window.location.pathname.includes('registered_events.html')) {
        loadUserRegistrations();
    } else {
        loadUpcomingSeminars();
        updateDashboardStats();
    }
});

function displayUserInfo(user) {
    const userNameDisplay = document.getElementById('userNameDisplay');
    const welcomeUserName = document.getElementById('welcomeUserName');
    
    const displayName = user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || 'User';
    
    if (userNameDisplay) userNameDisplay.textContent = displayName;
    if (welcomeUserName) welcomeUserName.textContent = displayName;
}

function loadUpcomingSeminars() {
    const token = localStorage.getItem('token');
    const tableBody = document.getElementById('upcomingEventsTable');
    const tableTitle = document.getElementById('tableTitle');
    
    if (!tableBody) {
        console.error('Events table element not found');
        return;
    }
    
    // Show loading state
    tableBody.innerHTML = `
        <tr>
            <td colspan="7" class="text-center">Loading events...</td>
        </tr>
    `;
    
    if (tableTitle) {
        tableTitle.textContent = 'Upcoming Events';
    }
    
    fetch('api/manage_seminars.php?action=get_upcoming_seminars', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Request failed with status ' + response.status);
        }
        return response.json();
    })
    .then(data => {
        if (!data || !data.success) {
            throw new Error(data?.message || 'Failed to load seminars');
        }

        if (tableBody) {
            tableBody.innerHTML = '';
            
            if (data.data && data.data.length > 0) {
                data.data.forEach(seminar => {
                    const availableSeats = seminar.capacity ? (seminar.capacity - (seminar.registrations || 0)) : 'Unlimited';
                    const isFull = seminar.capacity ? (availableSeats <= 0) : false;
                    
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${seminar.title || 'N/A'}</td>
                        <td>${formatDate(seminar.date) || 'N/A'}</td>
                        <td>${formatTime(seminar.start_time) || 'N/A'} - ${formatTime(seminar.end_time) || 'N/A'}</td>
                        <td>${seminar.location || 'N/A'}</td>
                        <td>${seminar.speaker_name || 'N/A'}</td>
                        <td>${isFull ? 'Event Full' : availableSeats}</td>
                        <td>
                            ${!isFull ? 
                                `<button class="btn btn-sm btn-primary register-btn" data-id="${seminar.seminar_id}">
                                    <i class="fas fa-user-plus"></i> Register
                                </button>` : 
                                '<span class="text-muted">Event Full</span>'}
                        </td>
                    `;
                    tableBody.appendChild(row);
                });

                // Add event listeners to register buttons
                document.querySelectorAll('.register-btn').forEach(button => {
                    button.addEventListener('click', function() {
                        const seminarId = this.getAttribute('data-id');
                        registerForSeminar(seminarId);
                    });
                });
            } else {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="7" class="text-center">No upcoming seminars available</td>
                    </tr>
                `;
            }
        }
        
        // Update upcoming events count
        const countElement = document.getElementById('upcomingEventsCount');
        if (countElement) {
            countElement.textContent = data.data?.length || 0;
        }
    })
    .catch(error => {
        console.error('Error loading seminars:', error);
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-danger">Error loading seminars: ${error.message}</td>
                </tr>
            `;
        }
    });
}

function loadUserRegistrations() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user')) || {};
    const tableBody = document.getElementById('registeredEventsTable');
    const tableTitle = document.getElementById('tableTitle');
    
    if (!user || !user.id) {
        window.location.href = 'login.html';
        return;
    }
    
    // Only update the table if we're on the registered events page
    const isRegisteredEventsPage = window.location.pathname.includes('registered_events.html');
    
    if (isRegisteredEventsPage && tableBody) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">Loading registrations...</td>
            </tr>
        `;
    }
    
    if (tableTitle && isRegisteredEventsPage) {
        tableTitle.textContent = 'My Registrations';
    }
    
    fetch(`api/manage_seminars.php?action=get_user_registrations`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data && data.success) {
            // Only update the table if we're on the registered events page
            if (isRegisteredEventsPage && tableBody) {
                tableBody.innerHTML = '';
                
                if (data.data && data.data.length > 0) {
                    data.data.forEach(registration => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${registration.seminar_title || 'N/A'}</td>
                            <td>${formatDate(registration.seminar_date) || 'N/A'}</td>
                            <td>${formatTime(registration.start_time) || 'N/A'} - ${formatTime(registration.end_time) || 'N/A'}</td>
                            <td>${registration.location || 'N/A'}</td>
                            <td>
                                <span class="badge ${getStatusBadgeClass(registration.status)}">
                                    ${registration.status || 'pending'}
                                </span>
                            </td>
                            <td>${formatDate(registration.date) || 'N/A'}</td>
                            <td>
                                ${registration.status === 'pending' ? 
                                    `<button class="btn btn-sm btn-danger cancel-btn" data-id="${registration.registration_id}">
                                        <i class="fas fa-times"></i> Cancel
                                    </button>` : 
                                    ''}
                            </td>
                        `;
                        tableBody.appendChild(row);
                    });
                    
                    // Add event listeners to cancel buttons
                    document.querySelectorAll('.cancel-btn').forEach(button => {
                        button.addEventListener('click', function() {
                            const registrationId = this.getAttribute('data-id');
                            cancelRegistration(registrationId);
                        });
                    });
                } else {
                    tableBody.innerHTML = `
                        <tr>
                            <td colspan="7" class="text-center">No registrations found</td>
                        </tr>
                    `;
                }
            }
            
            // Update registered events count regardless of page
            const countElement = document.getElementById('registeredEventsCount');
            if (countElement) {
                const approvedCount = data.data.filter(reg => reg.status === 'approved').length;
                countElement.textContent = approvedCount;
            }
        }
    })
    .catch(error => {
        console.error('Error loading registrations:', error);
        if (isRegisteredEventsPage && tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-danger">Error loading registrations</td>
                </tr>
            `;
        }
    });
}

function updateDashboardStats() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user')) || {};
    
    if (!user || !user.id) {
        console.error('User not logged in');
        return;
    }

    // Update upcoming events count
    fetch('api/manage_seminars.php?action=get_upcoming_seminars_count', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Request failed with status ' + response.status);
        }
        return response.json();
    })
    .then(data => {
        if (data && data.success) {
            const countElement = document.getElementById('upcomingEventsCount');
            if (countElement) {
                countElement.textContent = data.count || 0;
            }
        }
    })
    .catch(error => {
        console.error('Error loading upcoming events count:', error);
    });
    
    // Update user registrations count (only approved)
    fetch(`api/manage_seminars.php?action=get_user_registrations`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data && data.success) {
            const countElement = document.getElementById('registeredEventsCount');
            if (countElement) {
                const approvedCount = data.data.filter(reg => reg.status === 'approved').length;
                countElement.textContent = approvedCount;
            }
        }
    })
    .catch(error => {
        console.error('Error loading registrations count:', error);
    });

    // Update notifications count
    fetch('api/manage_seminars.php?action=get_notifications_count', {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data && data.success) {
            const countElement = document.getElementById('notificationsCount');
            if (countElement) {
                countElement.textContent = data.count || 0;
            }
        }
    })
    .catch(error => {
        console.error('Error loading notifications count:', error);
    });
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

function registerForSeminar(seminarId) {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user')) || {};
    
    if (!user || !user.id) {
        alert('Please login to register for seminars');
        window.location.href = 'login.html';
        return;
    }
    
    // Check if user already has a registration for this seminar
    fetch(`api/manage_seminars.php?action=check_registration&seminar_id=${seminarId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Request failed with status ' + response.status);
        }
        return response.json();
    })
    .then(data => {
        if (data && data.exists) {
            alert('You already submitted your registration to this event. Please wait for Event Planner to approve your registration.');
            return;
        }
        
        // If no existing registration, proceed with new registration
        if (!confirm('Are you sure you want to register for this seminar?')) {
            return;
        }
        
        return fetch('api/manage_seminars.php?action=add_registration', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                seminar: seminarId,
                name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
                email: user.email || '',
                phone: user.phone || '',
                date: new Date().toISOString().split('T')[0],
                status: 'pending',
                user_id: user.id
            })
        });
    })
    .then(response => {
        if (!response) return; // Skip if we didn't proceed with registration
        
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(err.message || 'Request failed');
            });
        }
        return response.json();
    })
    .then(data => {
        if (data && data.success) {
            alert('Registration submitted successfully! Your registration is pending approval.');
            // Refresh data without trying to update tables that might not exist
            updateDashboardStats();
            
            // Only load tables if we're on their respective pages
            if (window.location.pathname.includes('registered_events.html')) {
                loadUserRegistrations();
            } else {
                loadUpcomingSeminars();
            }
        } else {
            throw new Error(data?.message || 'Error submitting registration');
        }
    })
    .catch(error => {
        console.error('Registration error:', error);
        alert(`Error submitting registration: ${error.message}`);
    });
}

function cancelRegistration(registrationId) {
    if (!confirm('Are you sure you want to cancel this registration?')) {
        return;
    }
    
    const token = localStorage.getItem('token');
    
    fetch(`api/manage_seminars.php?action=cancel_registration`, {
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
            updateDashboardStats();

            window.location.href = 'dashboard.html';
            
    
           
        } else {
            throw new Error(data?.message || 'Failed to cancel registration');
        }
    })
    .catch(error => {
        console.error('Error cancelling registration:', error);
        alert(`Error cancelling registration: ${error.message}`);
    });
}

function getStatusBadgeClass(status) {
    switch(status) {
        case 'approved': return 'bg-approved';
        case 'rejected': return 'bg-rejected';
        default: return 'bg-pending';
    }
}

function logout() {
    // Clear local storage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Redirect to login page
    window.location.href = 'login.html';
}