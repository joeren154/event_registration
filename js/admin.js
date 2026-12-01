// Event listener for the logout button
document.getElementById('logoutBtn').addEventListener('click', function(e) {
    e.preventDefault();
    // Remove all admin-related items from localStorage
    localStorage.removeItem('admin_id');
    localStorage.removeItem('admin_username');
    // Redirect to admin login page
    window.location.href = 'admin_login.html';
});

// Helper function to handle permission errors
function handlePermissionError(message) {
    if (message.includes('not authenticated') || message.includes('access denied')) {
        showAlert('danger', 'Session expired. Please log in again.');
        setTimeout(() => {
            window.location.href = 'admin_login.html';
        }, 2000);
    } else {
        showAlert('danger', message);
    }
}

// Improved error handling
function handleAjaxError(xhr, status, error, context) {
    let errorMessage = context || 'Request failed';
    
    try {
        const response = JSON.parse(xhr.responseText);
        if (response.message) {
            handlePermissionError(response.message);
            return;
        }
        errorMessage += ': ' + (response.message || error);
    } catch (e) {
        errorMessage += ': ' + (xhr.responseText || error);
    }
    
    console.error(errorMessage, { status, error, response: xhr.responseText });
    showAlert('danger', errorMessage);
}

// Generic function to show/hide sections
function showSection(sectionId) {
    const sections = ['dashboardSection', 'seminarsSection', 'speakersSection', 'registrationsSection'];
    sections.forEach((id) => document.getElementById(id).classList.add('d-none'));
    document.getElementById(sectionId).classList.remove('d-none');
    document.getElementById('pageTitle').textContent = document.getElementById(sectionId.replace('Section', 'Link')).textContent.trim();
    
    // Refresh data when switching sections
    if (sectionId === 'seminarsSection') loadSeminars();
    else if (sectionId === 'speakersSection') loadSpeakers();
    else if (sectionId === 'registrationsSection') loadRegistrations();
    else if (sectionId === 'dashboardSection') loadDashboardStats();
}

// Event listeners for navigation
['dashboardLink', 'seminarsLink', 'speakersLink', 'registrationsLink'].forEach((link) => {
    document.getElementById(link).addEventListener('click', (e) => {
        e.preventDefault();
        const sectionId = link.replace('Link', 'Section');
        showSection(sectionId);
    });
});

// Initial load

// Add this line to the DOMContentLoaded event listener
document.addEventListener('DOMContentLoaded', () => {
    // ... existing code ...
    setupSeminarCleanup();
    // ... rest of existing code ...
});
// Add this to the DOMContentLoaded event listener
document.getElementById('manualCleanupBtn').addEventListener('click', function() {
    if (confirm('Are you sure you want to clean up all past events and their registrations? This action cannot be undone.')) {
        cleanupPastSeminars();
    }
});
document.addEventListener('DOMContentLoaded', () => {
    showSection('dashboardSection');
    loadDashboardStats();
    
    // Event listeners for modal save buttons
    document.getElementById('saveSeminarBtn').addEventListener('click', saveSeminar);
    document.getElementById('saveSpeakerBtn').addEventListener('click', saveSpeaker);
    
    
    // Event listener for sidebar toggle
    document.getElementById('sidebarToggle').addEventListener('click', function() {
        document.getElementById('sidebar').classList.toggle('d-none');
    });
    
    // Set up view details links
    document.getElementById('viewSeminarsLink').addEventListener('click', function(e) {
        e.preventDefault();
        showSection('seminarsSection');
    });
    
    document.getElementById('viewSpeakersLink').addEventListener('click', function(e) {
        e.preventDefault();
        showSection('speakersSection');
    });
    
    document.getElementById('viewRegistrationsLink').addEventListener('click', function(e) {
        e.preventDefault();
        showSection('registrationsSection');
    });
    
    // Add event listener for adding new speaker from seminar modal
    document.getElementById('addNewSpeakerBtn').addEventListener('click', function() {
        const seminarModal = bootstrap.Modal.getInstance(document.getElementById('addSeminarModal'));
        seminarModal.hide();
        
        const speakerModal = new bootstrap.Modal(document.getElementById('addSpeakerModal'));
        speakerModal.show();
        
        document.getElementById('addSpeakerModal').addEventListener('hidden.bs.modal', function() {
            seminarModal.show();
            populateSpeakerDropdown();
        }, { once: true });
    });

    // Filter functions
    document.getElementById('applyFiltersBtn').addEventListener('click', loadRegistrations);
    document.getElementById('resetFiltersBtn').addEventListener('click', function() {
        document.getElementById('filterSeminar').value = '';
        document.getElementById('filterDate').value = '';
        document.getElementById('filterSearch').value = '';
        loadRegistrations();
    });
});
function isWithinNextWeek(dateString) {
    const seminarDate = new Date(dateString);
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    
    // Reset hours to compare only dates
    today.setHours(0, 0, 0, 0);
    seminarDate.setHours(0, 0, 0, 0);
    nextWeek.setHours(0, 0, 0, 0);
    
    return seminarDate >= today && seminarDate <= nextWeek;
}
function loadDashboardStats() {
    $.ajax({
        url: 'api/manage_data.php?action=get_dashboard_stats',
        type: 'GET',
        dataType: 'json',
        success: function(data) {
            if (data && data.success) {
                // ... existing code for total counts and pending registrations ...
                document.getElementById('totalSeminars').textContent = data.data.total_seminars || 0;
                document.getElementById('totalSpeakers').textContent = data.data.total_speakers || 0;
                document.getElementById('totalRegistrations').textContent = data.data.total_registrations || 0;
                
                // Load pending registrations
                const pendingRegistrationsTable = document.getElementById('pendingRegistrationsTable');
                pendingRegistrationsTable.innerHTML = '';
                if (data.data.pending_registrations && data.data.pending_registrations.length > 0) {
                    data.data.pending_registrations.forEach(reg => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${reg.attendee_name || 'N/A'}</td>
                            <td>${reg.seminar_title || 'N/A'}</td>
                            <td>${reg.date || 'N/A'}</td>
                            <td>
                                <button class="btn btn-sm btn-success" onclick="updateRegistrationStatus(${reg.registration_id}, 'approved')">
                                    <i class="bi bi-check"></i> Approve
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="updateRegistrationStatus(${reg.registration_id}, 'rejected')">
                                    <i class="bi bi-x"></i> Reject
                                </button>
                            </td>
                        `;
                        pendingRegistrationsTable.appendChild(row);
                    });
                } else {
                    pendingRegistrationsTable.innerHTML = `
                        <tr>
                            <td colspan="4" class="text-center">No pending registrations</td>
                        </tr>
                    `;
                }
                
                // Load recent registrations
                const recentRegistrationsTable = document.getElementById('recentRegistrationsTable');
                recentRegistrationsTable.innerHTML = '';
                if (data.data.recent_registrations && data.data.recent_registrations.length > 0) {
                    data.data.recent_registrations.forEach(reg => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${reg.name || 'N/A'}</td>
                            <td>${reg.seminar || 'N/A'}</td>
                            <td>${reg.date || 'N/A'}</td>
                        `;
                        recentRegistrationsTable.appendChild(row);
                    });
                } else {
                    recentRegistrationsTable.innerHTML = `
                        <tr>
                            <td colspan="3" class="text-center">No recent registrations</td>
                        </tr>
                    `;
                }

                // Load upcoming seminars (only those within next week)
                const upcomingSeminarsTable = document.getElementById('upcomingSeminarsTable');
                upcomingSeminarsTable.innerHTML = '';
                
                if (data.data.upcoming_seminars && data.data.upcoming_seminars.length > 0) {
                    // Filter seminars to only show those within the next week
                    const upcomingWithinWeek = data.data.upcoming_seminars.filter(seminar => {
                        return isWithinNextWeek(seminar.date);
                    });
                    
                    if (upcomingWithinWeek.length > 0) {
                        upcomingWithinWeek.forEach(seminar => {
                            const row = document.createElement('tr');
                            row.innerHTML = `
                                <td>${seminar.title || 'N/A'}</td>
                                <td>${seminar.date || 'N/A'}</td>
                                <td>${seminar.registrations || 0}</td>
                            `;
                            upcomingSeminarsTable.appendChild(row);
                        });
                    } else {
                        upcomingSeminarsTable.innerHTML = `
                            <tr>
                                <td colspan="3" class="text-center">No upcoming seminars in the next week</td>
                            </tr>
                        `;
                    }
                } else {
                    upcomingSeminarsTable.innerHTML = `
                        <tr>
                            <td colspan="3" class="text-center">No upcoming seminars</td>
                        </tr>
                    `;
                }
            } else {
                handlePermissionError(data?.message || 'Failed to load dashboard stats');
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error loading dashboard stats');
        }
    });
}

function updateRegistrationStatus(id, status) {
    if (confirm(`Are you sure you want to ${status} this registration?`)) {
        $.ajax({
            url: 'api/manage_data.php',
            type: 'POST',
            data: {
                action: 'update_registration_status',
                id: id,
                status: status
            },
            dataType: 'json',
            success: function(data) {
                if (data && data.success) {
                    loadDashboardStats();
                    loadRegistrations();
                    showAlert('success', data.message || `Registration ${status} successfully`);
                    
                    // Refresh counts if needed
                    if (status === 'approved') {
                        updateDashboardStats();
                    }
                } else {
                    handlePermissionError(data?.message || `Error ${status} registration`);
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, `Error ${status} registration`);
            }
        });
    }
}

// ... [rest of the existing functions remain the same] ...
// Load seminars data
function loadSeminars() {
    $.ajax({
        url: 'api/manage_data.php?action=get_seminars',
        type: 'GET',
        dataType: 'json',
        success: function(data) {
            const table = document.getElementById('seminarsTable');
            table.innerHTML = '';
            
            if (data && data.success) {
                if (data.data && data.data.length > 0) {
                    data.data.forEach(seminar => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${seminar.title || 'N/A'}</td>
                            <td>${seminar.capacity || 'N/A'}</td>
                            <td>${seminar.date || 'N/A'}</td>
                            <td>${seminar.start_time || 'N/A'} - ${seminar.end_time || 'N/A'}</td>
                            <td>${seminar.location || 'N/A'}</td>
                            <td>${seminar.speaker_name || 'N/A'}</td>
                            <td>${seminar.registrations || 0}</td>
                            <td>
                                <button class="btn btn-sm btn-primary edit-seminar-btn" data-id="${seminar.seminar_id}">
                                    <i class="bi bi-pencil"></i> Edit
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="deleteSeminar(${seminar.seminar_id})">
                                    <i class="bi bi-trash"></i> Delete
                                </button>
                            </td>
                        `;
                        table.appendChild(row);
                    });
                } else {
                    table.innerHTML = `
                        <tr>
                            <td colspan="8" class="text-center">No seminars found</td>
                        </tr>
                    `;
                }
                
                // Add event listeners for edit buttons
                document.querySelectorAll('.edit-seminar-btn').forEach(button => {
                    button.addEventListener('click', function() {
                        const seminarId = this.dataset.id;
                        editSeminar(seminarId);
                    });
                });
            } else {
                handlePermissionError(data?.message || 'Error loading seminars');
            }
            
            // Populate seminar dropdowns
            populateSeminarDropdowns();
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error loading seminars');
        }
    });
}

function populateSeminarDropdowns() {
    $.ajax({
        url: 'api/manage_data.php?action=get_seminars',
        type: 'GET',
        dataType: 'json',
        success: function(data) {
            const seminarDropdowns = [
                document.getElementById('registrationSeminar'),
                document.getElementById('filterSeminar')
            ];
            
            seminarDropdowns.forEach(dropdown => {
                if (dropdown) {
                    dropdown.innerHTML = '<option value="">Select Seminar</option>';
                    if (data && data.success && data.data && data.data.length > 0) {
                        data.data.forEach(seminar => {
                            const option = document.createElement('option');
                            option.value = seminar.seminar_id;
                            option.textContent = seminar.title;
                            dropdown.appendChild(option);
                        });
                    }
                }
            });
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error loading seminars for dropdown');
        }
    });
}

function openSeminarModal(seminarId = null) {
    const modal = new bootstrap.Modal(document.getElementById('addSeminarModal'));
    const form = document.getElementById('addSeminarForm');
    const modalTitle = document.getElementById('addSeminarModalLabel');
    
    // Populate speaker dropdown
    populateSpeakerDropdown();
    
    if (seminarId) {
        // Edit mode
        modalTitle.textContent = 'Edit Seminar';
        document.getElementById('saveSeminarBtn').textContent = 'Update Seminar';
        document.getElementById('saveSeminarBtn').dataset.id = seminarId;
        
        // Load seminar data
        $.ajax({
            url: `api/manage_data.php?action=get_seminar&id=${seminarId}`,
            type: 'GET',
            dataType: 'json',
            success: function(data) {
                if (data && data.success && data.data) {
                    document.getElementById('seminarTitle').value = data.data.title || '';
                    document.getElementById('seminarCapacity').value = data.data.capacity || '';
                    document.getElementById('seminarDate').value = data.data.date || '';
                    document.getElementById('seminarStartTime').value = data.data.start_time || '';
                    document.getElementById('seminarEndTime').value = data.data.end_time || '';
                    document.getElementById('seminarLocation').value = data.data.location || '';
                    document.getElementById('seminarSpeaker').value = data.data.speaker_id || '';
                    document.getElementById('seminarDescription').value = data.data.description || '';
                } else {
                    handlePermissionError(data?.message || 'Failed to load seminar data');
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, 'Error loading seminar data');
            }
        });
    } else {
        // Add mode
        modalTitle.textContent = 'Add New Seminar';
        document.getElementById('saveSeminarBtn').textContent = 'Save Seminar';
        form.reset();
        delete document.getElementById('saveSeminarBtn').dataset.id;
    }
    
    modal.show();
}

function populateSpeakerDropdown() {
    $.ajax({
        url: 'api/manage_data.php?action=get_speakers',
        type: 'GET',
        dataType: 'json',
        success: function(data) {
            const dropdown = document.getElementById('seminarSpeaker');
            if (dropdown) {
                dropdown.innerHTML = '<option value="">Select Speaker</option>';
                if (data && data.success && data.data && data.data.length > 0) {
                    data.data.forEach(speaker => {
                        const option = document.createElement('option');
                        option.value = speaker.speaker_id;
                        option.textContent = `${speaker.first_name} ${speaker.last_name}`;
                        if (speaker.expertise) {
                            option.textContent += ` (${speaker.expertise})`;
                        }
                        dropdown.appendChild(option);
                    });
                }
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error loading speakers for dropdown');
        }
    });
}

function saveSeminar() {
    const form = document.getElementById('addSeminarForm');
    const formData = new FormData(form);
    const seminarId = document.getElementById('saveSeminarBtn').dataset.id;
    
    if (seminarId) {
        formData.append('seminar_id', seminarId);
        formData.append('action', 'update_seminar');
    } else {
        formData.append('action', 'add_seminar');
    }
    
    // Validate speaker selection
    const speakerId = document.getElementById('seminarSpeaker').value;
    if (!speakerId) {
        showAlert('danger', 'Please select a speaker');
        return;
    }
    
    // Validate capacity is a positive number
    const capacity = document.getElementById('seminarCapacity').value;
    if (capacity <= 0) {
        showAlert('danger', 'Capacity must be a positive number');
        return;
    }
    
    $.ajax({
        url: 'api/manage_data.php',
        type: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        dataType: 'json',
        success: function(data) {
            if (data && data.success) {
                loadSeminars();
                loadDashboardStats();
                bootstrap.Modal.getInstance(document.getElementById('addSeminarModal')).hide();
                showAlert('success', data.message || 'Seminar saved successfully');
            } else {
                handlePermissionError(data?.message || 'Error saving seminar');
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error saving seminar');
        }
    });
}

function deleteSeminar(id) {
    if (confirm('Are you sure you want to delete this seminar? This action cannot be undone.')) {
        $.ajax({
            url: 'api/manage_data.php',
            type: 'POST',
            data: {
                action: 'delete_seminar',
                id: id
            },
            dataType: 'json',
            success: function(data) {
                if (data && data.success) {
                    loadSeminars();
                    loadDashboardStats();
                    showAlert('success', data.message || 'Seminar deleted successfully');
                } else {
                    handlePermissionError(data?.message || 'Error deleting seminar');
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, 'Error deleting seminar');
            }
        });
    }
}

function editSeminar(id) {
    openSeminarModal(id);
}

// SPEAKER FUNCTIONS
function loadSpeakers() {
    $.ajax({
        url: 'api/manage_data.php?action=get_speakers',
        type: 'GET',
        dataType: 'json',
        success: function(data) {
            const table = document.getElementById('speakersTable');
            table.innerHTML = '';
            
            if (data && data.success) {
                if (data.data && data.data.length > 0) {
                    data.data.forEach(speaker => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${speaker.first_name || 'N/A'}</td>
                            <td>${speaker.last_name || 'N/A'}</td>
                            <td>${speaker.expertise || 'N/A'}</td>
                            <td>${speaker.email || 'N/A'}</td>
                            <td>${speaker.phone || 'N/A'}</td>
                            <td>${speaker.bio ? speaker.bio.substring(0, 50) + (speaker.bio.length > 50 ? '...' : '') : 'N/A'}</td>
                            <td>
                                <button class="btn btn-sm btn-primary edit-speaker-btn" data-id="${speaker.speaker_id}">
                                    <i class="bi bi-pencil"></i> Edit
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="deleteSpeaker(${speaker.speaker_id})">
                                    <i class="bi bi-trash"></i> Delete
                                </button>
                            </td>
                        `;
                        table.appendChild(row);
                    });
                } else {
                    table.innerHTML = `
                        <tr>
                            <td colspan="7" class="text-center">No speakers found</td>
                        </tr>
                    `;
                }
                
                // Add event listeners for edit buttons
                document.querySelectorAll('.edit-speaker-btn').forEach(button => {
                    button.addEventListener('click', function() {
                        const speakerId = this.dataset.id;
                        editSpeaker(speakerId);
                    });
                });
            } else {
                handlePermissionError(data?.message || 'Error loading speakers');
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error loading speakers');
        }
    });
}

function openSpeakerModal(speakerId = null) {
    const modal = new bootstrap.Modal(document.getElementById('addSpeakerModal'));
    const form = document.getElementById('addSpeakerForm');
    const modalTitle = document.getElementById('addSpeakerModalLabel');
    
    if (speakerId) {
        // Edit mode
        modalTitle.textContent = 'Edit Speaker';
        document.getElementById('saveSpeakerBtn').textContent = 'Update Speaker';
        document.getElementById('saveSpeakerBtn').dataset.id = speakerId;
        
        // Load speaker data
        $.ajax({
            url: `api/manage_data.php?action=get_speaker&id=${speakerId}`,
            type: 'GET',
            dataType: 'json',
            success: function(data) {
                if (data && data.success && data.data) {
                    document.getElementById('speakerFirstName').value = data.data.first_name || '';
                    document.getElementById('speakerLastName').value = data.data.last_name || '';
                    document.getElementById('speakerEmail').value = data.data.email || '';
                    document.getElementById('speakerPhone').value = data.data.phone || '';
                    document.getElementById('speakerExpertise').value = data.data.expertise || '';
                    document.getElementById('speakerBio').value = data.data.bio || '';
                } else {
                    handlePermissionError(data?.message || 'Failed to load speaker data');
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, 'Error loading speaker data');
            }
        });
    } else {
        // Add mode
        modalTitle.textContent = 'Add New Speaker';
        document.getElementById('saveSpeakerBtn').textContent = 'Save Speaker';
        form.reset();
        delete document.getElementById('saveSpeakerBtn').dataset.id;
    }
    
    modal.show();
}

function saveSpeaker() {
    const form = document.getElementById('addSpeakerForm');
    const formData = new FormData(form);
    const speakerId = document.getElementById('saveSpeakerBtn').dataset.id;
    
    if (speakerId) {
        formData.append('speaker_id', speakerId);
        formData.append('action', 'update_speaker');
    } else {
        formData.append('action', 'add_speaker');
    }
    
    $.ajax({
        url: 'api/manage_data.php',
        type: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        dataType: 'json',
        success: function(data) {
            if (data && data.success) {
                loadSpeakers();
                loadDashboardStats();
                bootstrap.Modal.getInstance(document.getElementById('addSpeakerModal')).hide();
                showAlert('success', data.message || 'Speaker saved successfully');
                
                // If we came from the seminar modal, refresh the speaker dropdown
                if (document.getElementById('addSeminarModal').classList.contains('show')) {
                    populateSpeakerDropdown();
                }
            } else {
                handlePermissionError(data?.message || 'Error saving speaker');
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error saving speaker');
        }
    });
}

function editSpeaker(id) {
    openSpeakerModal(id);
}

function deleteSpeaker(id) {
    if (confirm('Are you sure you want to delete this speaker? This action cannot be undone.')) {
        $.ajax({
            url: 'api/manage_data.php',
            type: 'POST',
            data: {
                action: 'delete_speaker',
                id: id
            },
            dataType: 'json',
            success: function(data) {
                if (data && data.success) {
                    loadSpeakers();
                    loadDashboardStats();
                    showAlert('success', data.message || 'Speaker deleted successfully');
                } else {
                    handlePermissionError(data?.message || 'Error deleting speaker');
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, 'Error deleting speaker');
            }
        });
    }
}

function loadRegistrations() {
    const filterSeminar = document.getElementById('filterSeminar').value;
    const filterDate = document.getElementById('filterDate').value;
    const filterSearch = document.getElementById('filterSearch').value;
    
    $.ajax({
        url: 'api/manage_data.php?action=get_registrations',
        type: 'GET',
        data: {
            seminar_id: filterSeminar,
            date: filterDate,
            search: filterSearch
        },
        dataType: 'json',
        success: function(data) {
            const table = document.getElementById('registrationsTable');
            table.innerHTML = '';
            
            if (data && data.success) {
                if (data.data && data.data.length > 0) {
                    data.data.forEach(registration => {
                        const row = document.createElement('tr');
                        row.innerHTML = `
                            <td>${registration.user_name || registration.name || 'N/A'}</td>
                            <td>${registration.user_email || registration.email || 'N/A'}</td>
                            <td>${registration.user_phone || registration.phone || 'N/A'}</td>
                            <td>${registration.seminar_title || 'N/A'}</td>
                            <td>${registration.date || 'N/A'}</td>
                            <td>
                                <span class="badge ${getStatusBadgeClass(registration.status)}">
                                    ${registration.status || 'pending'}
                                </span>
                            </td>
                            <td>
                                <button class="btn btn-sm btn-success" onclick="updateRegistrationStatus(${registration.registration_id}, 'approved')">
                                    <i class="bi bi-check"></i> Approve
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="updateRegistrationStatus(${registration.registration_id}, 'rejected')">
                                    <i class="bi bi-x"></i> Reject
                                </button>
                                <button class="btn btn-sm btn-danger" onclick="deleteRegistration(${registration.registration_id})">
                                    <i class="bi bi-trash"></i> Delete
                                </button>
                            </td>
                        `;
                        table.appendChild(row);
                    });
                } else {
                    table.innerHTML = `
                        <tr>
                            <td colspan="7" class="text-center">No registrations found</td>
                        </tr>
                    `;
                }
            } else {
                handlePermissionError(data?.message || 'Error loading registrations');
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error loading registrations');
        }
    });
}

function getStatusBadgeClass(status) {
    switch(status) {
        case 'approved': return 'bg-success';
        case 'rejected': return 'bg-danger';
        default: return 'bg-warning text-dark';
    }
}

function openRegistrationModal(registrationId = null) {
    const modal = new bootstrap.Modal(document.getElementById('addRegistrationModal'));
    const form = document.getElementById('addRegistrationForm');
    const modalTitle = document.getElementById('addRegistrationModalLabel');
    
    // Populate seminar dropdown
    populateSeminarDropdowns();
    
    if (registrationId) {
        // Edit mode
        modalTitle.textContent = 'Edit Registration';
        document.getElementById('saveRegistrationBtn').textContent = 'Update Registration';
        document.getElementById('saveRegistrationBtn').dataset.id = registrationId;
        
        // Load registration data
        $.ajax({
            url: `api/manage_data.php?action=get_registration&id=${registrationId}`,
            type: 'GET',
            dataType: 'json',
            success: function(data) {
                if (data && data.success && data.data) {
                    document.getElementById('registrationName').value = data.data.name || '';
                    document.getElementById('registrationEmail').value = data.data.email || '';
                    document.getElementById('registrationPhone').value = data.data.phone || '';
                    document.getElementById('registrationSeminar').value = data.data.seminar_id || '';
                    document.getElementById('registrationDate').value = data.data.date || '';
                } else {
                    handlePermissionError(data?.message || 'Failed to load registration data');
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, 'Error loading registration data');
            }
        });
    } else {
        // Add mode
        modalTitle.textContent = 'Add New Registration';
        document.getElementById('saveRegistrationBtn').textContent = 'Save Registration';
        form.reset();
        document.getElementById('registrationDate').value = new Date().toISOString().split('T')[0];
        delete document.getElementById('saveRegistrationBtn').dataset.id;
    }
    
    modal.show();
}

function saveRegistration() {
    const form = document.getElementById('addRegistrationForm');
    const formData = new FormData(form);
    const registrationId = document.getElementById('saveRegistrationBtn').dataset.id;
    
    if (registrationId) {
        formData.append('registration_id', registrationId);
        formData.append('action', 'update_registration');
    } else {
        formData.append('action', 'add_registration');
    }
    
    $.ajax({
        url: 'api/manage_data.php',
        type: 'POST',
        data: formData,
        processData: false,
        contentType: false,
        dataType: 'json',
        success: function(data) {
            if (data && data.success) {
                loadRegistrations();
                loadDashboardStats();
                bootstrap.Modal.getInstance(document.getElementById('addRegistrationModal')).hide();
                showAlert('success', data.message || 'Registration saved successfully');
            } else {
                handlePermissionError(data?.message || 'Error saving registration');
            }
        },
        error: function(xhr, status, error) {
            handleAjaxError(xhr, status, error, 'Error saving registration');
        }
    });
}

function editRegistration(id) {
    openRegistrationModal(id);
}

function updateRegistrationStatus(id, status) {
    if (confirm(`Are you sure you want to ${status} this registration?`)) {
        $.ajax({
            url: 'api/manage_data.php',
            type: 'POST',
            data: {
                action: 'update_registration_status',
                id: id,
                status: status
            },
            dataType: 'json',
            success: function(data) {
                if (data && data.success) {
                    loadDashboardStats();
                    loadRegistrations();
                    showAlert('success', data.message || `Registration ${status} successfully`);
                } else {
                    handlePermissionError(data?.message || `Error ${status} registration`);
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, `Error ${status} registration`);
            }
        });
    }
}

// Export to Excel - Update this function in admin.js
document.getElementById('exportRegistrationsBtn').addEventListener('click', function() {
    const filterSeminar = document.getElementById('filterSeminar').value;
    const filterDate = document.getElementById('filterDate').value;
    const filterSearch = document.getElementById('filterSearch').value;
    
    // Show loading indicator
    const originalText = this.innerHTML;
    this.innerHTML = '<i class="bi bi-hourglass me-2"></i>Exporting...';
    this.disabled = true;
    
    // Create a form to submit the data
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'api/export_registrations.php';
    form.target = '_blank';
    
    // Add filter parameters as hidden inputs
    const addInput = (name, value) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.appendChild(input);
    };
    
    addInput('seminar_id', filterSeminar);
    addInput('date', filterDate);
    addInput('search', filterSearch);
    
    // Add CSRF token if you're using one
    // addInput('csrf_token', getCsrfToken());
    
    document.body.appendChild(form);
    form.submit();
    
    // Clean up
    setTimeout(() => {
        document.body.removeChild(form);
        this.innerHTML = originalText;
        this.disabled = false;
        
        // Show success message
        showAlert('success', 'Export completed successfully. Your download should start shortly.');
    }, 1000);
});
// HELPER FUNCTIONS
function showAlert(type, message) {
    const existingAlerts = document.querySelectorAll('.global-alert');
    existingAlerts.forEach(alert => alert.remove());
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `global-alert alert alert-${type} alert-dismissible fade show position-fixed top-0 end-0 m-3`;
    alertDiv.style.zIndex = '1100';
    alertDiv.role = 'alert';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        const bsAlert = new bootstrap.Alert(alertDiv);
        bsAlert.close();
    }, 5000);
}

// Add this function to admin.js
function setupSeminarCleanup() {
    // Run cleanup once when dashboard loads
    cleanupPastSeminars();
    
    // Then set up daily cleanup (every 24 hours)
    setInterval(cleanupPastSeminars, 24 * 60 * 60 * 1000);
}

function cleanupPastSeminars() {
    $.ajax({
        url: 'api/manage_data.php?action=cleanup_past_seminars',
        type: 'GET',
        dataType: 'json',
        success: function(data) {
            if (data && data.success) {
                console.log('Seminar cleanup:', data.message);
                // Refresh data if we're on a relevant page
                if (document.getElementById('seminarsSection').classList.contains('d-none') === false) {
                    loadSeminars();
                }
                if (document.getElementById('registrationsSection').classList.contains('d-none') === false) {
                    loadRegistrations();
                }
                if (document.getElementById('dashboardSection').classList.contains('d-none') === false) {
                    loadDashboardStats();
                }
            } else {
                console.error('Seminar cleanup failed:', data?.message || 'Unknown error');
            }
        },
        error: function(xhr, status, error) {
            console.error('Error during seminar cleanup:', error);
        }
    });
}

function deleteRegistration(id) {
    if (confirm('Are you sure you want to delete this registration? This action cannot be undone.')) {
        $.ajax({
            url: 'api/manage_data.php',
            type: 'POST',
            data: {
                action: 'delete_registration',
                id: id
            },
            dataType: 'json',
            success: function(data) {
                if (data && data.success) {
                    loadRegistrations();
                    loadDashboardStats();
                    showAlert('success', data.message || 'Registration deleted successfully');
                } else {
                    handlePermissionError(data?.message || 'Error deleting registration');
                }
            },
            error: function(xhr, status, error) {
                handleAjaxError(xhr, status, error, 'Error deleting registration');
            }
        });
    }
}
