document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('registrationForm');
    const password = document.getElementById('password');
    const confirmPassword = document.getElementById('confirmPassword');
    const passwordToggle = document.getElementById('passwordToggle');
    const passwordStrength = document.getElementById('passwordStrength');
    const submitBtn = document.getElementById('submitBtn');
    const successAlert = document.getElementById('successAlert');
    const errorAlert = document.getElementById('errorAlert');
    const errorMessage = document.getElementById('errorMessage');

    if (passwordToggle) {
        passwordToggle.addEventListener('click', function() {
            const type = password.getAttribute('type') === 'password' ? 'text' : 'password';
            password.setAttribute('type', type);
            passwordToggle.classList.toggle('fa-eye');
            passwordToggle.classList.toggle('fa-eye-slash');
        });
    }

    if (password) {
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

    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();

            // Reset alerts
            successAlert.classList.add('d-none');
            errorAlert.classList.add('d-none');

            // Form validation
            if (!form.checkValidity()) {
                e.stopPropagation();
                form.classList.add('was-validated');
                return;
            }

            // Password match validation
            if (password.value !== confirmPassword.value) {
                errorMessage.textContent = 'Passwords do not match';
                errorAlert.classList.remove('d-none');
                return;
            }

            // Show loading state
            const normalState = submitBtn.querySelector('.normal-state');
            const loadingState = submitBtn.querySelector('.loading-state');
            
            if (normalState && loadingState) {
                normalState.classList.add('d-none');
                loadingState.classList.remove('d-none');
            }
            submitBtn.disabled = true;

            try {
                const formData = new FormData(form);
                
                const response = await fetch('api/register.php', {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();

                if (data.success) {
                    successAlert.textContent = data.message;
                    successAlert.classList.remove('d-none');
                    form.reset();
                    form.classList.remove('was-validated');

                    // Redirect after success
                    setTimeout(() => {
                        window.location.href = 'login.html';
                    }, 2000);
                } else {
                    throw new Error(data.message);
                }

            } catch (error) {
                errorMessage.textContent = error.message || 'An error occurred. Please try again.';
                errorAlert.classList.remove('d-none');
            } finally {
                // Reset button state
                if (normalState && loadingState) {
                    normalState.classList.remove('d-none');
                    loadingState.classList.add('d-none');
                }
                submitBtn.disabled = false;
            }
        });
    }
});
