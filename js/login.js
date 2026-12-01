document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const loginLoadingBtn = document.getElementById('loginLoadingBtn');
    const loginErrorAlert = document.getElementById('loginErrorAlert');
    const loginSuccessAlert = document.getElementById('loginSuccessAlert');

    loginForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        
        // Clear previous alerts
        loginErrorAlert.classList.add('d-none');
        loginSuccessAlert.classList.add('d-none');
        
        if (!loginForm.checkValidity()) {
            event.stopPropagation();
            loginForm.classList.add('was-validated');
            return;
        }

        // Show loading button
        loginBtn.classList.add('d-none');
        loginLoadingBtn.classList.remove('d-none');
        
        // Get form data
        const formData = new FormData(loginForm);

        // Authenticate user
        try {
            const response = await fetch('./api/login.php', {
                method: 'POST',
                body: formData
            });
            
            // Check if response is valid JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('Server returned an invalid response. Please try again later.');
            }

            const data = await response.json();

            if (data.success) {
                loginSuccessAlert.textContent = data.message || 'Login successful! Redirecting to dashboard...';
                loginSuccessAlert.classList.remove('d-none');
                
                // Store user data consistently
                localStorage.setItem('user', JSON.stringify(data.data));
                localStorage.setItem('token', data.token);
                
                // Redirect to dashboard
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            } else {
                throw new Error(data.message || 'Invalid email or password');
            }
        } catch (error) {
            loginErrorAlert.textContent = error.message || 'Login failed. Please try again.';
            loginErrorAlert.classList.remove('d-none');
        } finally {
            loginBtn.classList.remove('d-none');
            loginLoadingBtn.classList.add('d-none');
        }
    });
});

// In your login.js or similar file
function handleLoginSuccess(response) {
    // Store user data including the ID from tb_attendee
    localStorage.setItem('user', JSON.stringify({
        id: response.data.id, // This must match the ID in tb_attendee
        firstName: response.data.firstName,
        lastName: response.data.lastName,
        email: response.data.email,
        phone: response.data.phone
    }));
    
    // Store token
    localStorage.setItem('token', response.data.token);
    
    // Redirect to dashboard
    window.location.href = 'dashboard.html';
}