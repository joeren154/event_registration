document.addEventListener('DOMContentLoaded', function() {
    // Get all necessary DOM elements
    const form = document.getElementById('registrationForm');
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirmPassword');
    const passwordToggle = document.getElementById('passwordToggle');
    const passwordStrength = document.getElementById('passwordStrength');
    const submitBtn = document.getElementById('submitBtn');
    const successAlert = document.getElementById('successAlert');
    const errorAlert = document.getElementById('errorAlert');
    const errorMessage = document.getElementById('errorMessage');

    // Check if elements exist before adding event listeners
    if (!form) {
        console.error('Registration form not found');
        return;
    }

    if (passwordToggle && password) {
        passwordToggle.addEventListener('click', function() {
            const type = password.getAttribute('type') === 'password' ? 'text' : 'password';
            password.setAttribute('type', type);
            passwordToggle.classList.toggle('fa-eye');
            passwordToggle.classList.toggle('fa-eye-slash');
        });
    }

    if (password && passwordStrength) {
        password.addEventListener('input', function() {
            const value = password.value;
            let strength = 0;

            if (value.length >= 8) strength += 25;
            if (value.match(/[a-z]+/)) strength += 25;
            if (value.match(/[A-Z]+/)) strength += 25;
            if (value.match(/[0-9]+/)) strength += 25;

            passwordStrength.style.width = strength + '%';
            
            if (strength <= 25) {
                passwordStrength.className = 'progress-bar bg-danger';
            } else if (strength <= 50) {
                passwordStrength.className = 'progress-bar bg-warning';
            } else if (strength <= 75) {
                passwordStrength.className = 'progress-bar bg-info';
            } else {
                passwordStrength.className = 'progress-bar bg-success';
            }
        });
    }

    // Add form submit event listener
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        // Reset alerts
        if (successAlert) successAlert.classList.add('d-none');
        if (errorAlert) errorAlert.classList.add('d-none');

        // Form validation
        if (!form.checkValidity()) {
            e.stopPropagation();
            form.classList.add('was-validated');
            return;
        }

        // Password match validation
        if (password && confirmPassword && password.value !== confirmPassword.value) {
            if (errorMessage) errorMessage.textContent = 'Passwords do not match';
            if (errorAlert) errorAlert.classList.remove('d-none');
            return;
        }

        // Show loading state
        const normalState = submitBtn ? submitBtn.querySelector('.normal-state') : null;
        const loadingState = submitBtn ? submitBtn.querySelector('.loading-state') : null;
        
        if (normalState && loadingState) {
            normalState.classList.add('d-none');
            loadingState.classList.remove('d-none');
        }
        if (submitBtn) submitBtn.disabled = true;

        try {
            const formData = new FormData(form);
            
            const response = await fetch('api/register.php', {
                method: 'POST',
                body: formData
            });

            const responseText = await response.text();
            console.log('Raw server response:', responseText);

            let data;
            try {
                data = JSON.parse(responseText);
            } catch (e) {
                console.error('Failed to parse JSON:', responseText);
                throw new Error('Server returned invalid JSON');
            }

            if (!data.success) {
                throw new Error(data.message || 'Registration failed');
            }

            // Success handling
            if (successAlert) {
                successAlert.textContent = data.message;
                successAlert.classList.remove('d-none');
            }
            form.reset();
            form.classList.remove('was-validated');

            // Redirect after success
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);

        } catch (error) {
            console.error('Error:', error);
            if (errorMessage) {
                errorMessage.textContent = error.message || 'An error occurred. Please try again.';
            }
            if (errorAlert) {
                errorAlert.classList.remove('d-none');
            }
        } finally {
            // Reset button state
            if (normalState && loadingState) {
                normalState.classList.remove('d-none');
                loadingState.classList.add('d-none');
            }
            if (submitBtn) {
                submitBtn.disabled = false;
            }
        }


    });
});
