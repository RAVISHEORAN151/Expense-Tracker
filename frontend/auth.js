
const AUTH_URL = "https://expense-tracker-teyb.onrender.com/api/auth";

const registerForm = document.getElementById("register-form");
const loginForm = document.getElementById("login-form");
const message = document.getElementById("message");

// Display success or error messages
function showMessage(text, type) {
  if (!message) return;

  message.textContent = text;
  message.className = `form-note ${type}`;
}

// REGISTER USER
if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("full_name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById(
      "password_confirmation"
    ).value;

    // Validate passwords
    if (password !== confirmPassword) {
      showMessage("Passwords do not match.", "error");
      return;
    }

    try {
      showMessage("Creating your account...", "success");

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
        throw new Error(data.message || "Registration failed.");
      }

      showMessage(
        "Registration successful! Redirecting to login...",
        "success"
      );

      registerForm.reset();

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1000);

    } catch (error) {
      showMessage(
        error.message || "Unable to connect to the server.",
        "error"
      );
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
      showMessage("Logging in...", "success");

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
        throw new Error(data.message || "Login failed.");
      }

      // Save authentication token and user details
      localStorage.setItem("authToken", data.token);
      localStorage.setItem(
        "loggedInUser",
        JSON.stringify(data.user)
      );

      showMessage(
        "Login successful! Redirecting...",
        "success"
      );

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1000);

    } catch (error) {
      showMessage(
        error.message || "Unable to connect to the server.",
        "error"
      );
    }
  });
}
