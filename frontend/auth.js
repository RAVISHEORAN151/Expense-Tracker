
const BASE_URL = "https://expense-tracker-backend.onrender.com/api";

const AUTH_URL = `${BASE_URL}/auth`;
const API_URL = `${BASE_URL}/expenses`;

const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");
const message = document.getElementById("message");

// REGISTER USER
if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("full_name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("password_confirmation").value;

    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match.";
        message.className = "form-note error";
        return;
        }

    try {
      const response = await fetch(`${AUTH_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name,
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed");
      }

      message.textContent = "Registration successful! Redirecting to login...";
      message.className = "form-note success";

      registerForm.reset();

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1000);

    } catch (error) {
      message.textContent = error.message;
      message.className = "form-note error";
    }
  });
}

// LOGIN USER
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
      const response = await fetch(`${AUTH_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("loggedInUser", JSON.stringify(data.user));

      message.textContent = "Login successful! Redirecting...";
      message.className = "form-note success";

        setTimeout(() => {
        window.location.href = "dashboard.html";
        }, 1000);

    } catch (error) {
      message.textContent = error.message;
      message.className = "form-note error";
    }
  });
}
