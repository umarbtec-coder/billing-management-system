
const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    if (username === "umar" && password === "123") {
        sessionStorage.setItem("adminLoggedIn", "true");
        window.location.href = "dashboard.html";
    } else {
        document.getElementById("errorMessage").textContent =
            "Invalid username or password!";
    }
});
