const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const errorMessage = document.getElementById("errorMessage");

    errorMessage.textContent = "";

    try {
        const response = await fetch("http://localhost:8080/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const data = await response.json();

        if (data.success) {
            // Save session key
            sessionStorage.setItem("adminLoggedIn", "true");
            
            // Redirect to dashboard
            window.location.href = "dashboard.html";
        } else {
            errorMessage.style.color = "red";
            errorMessage.textContent = data.message || "Invalid username or password.";
        }
    } catch (error) {
        errorMessage.style.color = "red";
        errorMessage.textContent = "Unable to connect to the server.";
        console.error(error);
    }
});