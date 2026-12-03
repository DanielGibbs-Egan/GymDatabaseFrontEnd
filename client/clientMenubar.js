// Check if the user is logged in
window.addEventListener('pageshow', () => {
    if (!localStorage.getItem("username")) {
        window.location.replace("Default.html");
    }
});

// Check if the HTML is loaded
document.addEventListener('DOMContentLoaded', () => {

    // Navigation buttons
    const menuButtons = document.getElementsByClassName("pagelink");

    for (const button of menuButtons) {
        button.addEventListener("click", () => {
            window.location.href = button.getAttribute("href");
        });
    }

    // Display current username
    const usernameDisplay = document.getElementById("display-username");

    if (usernameDisplay) {
        usernameDisplay.textContent = localStorage.getItem("username");
    }

    // Logout button
    const logoutButton = document.getElementById("logout");

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            localStorage.removeItem("username");
            localStorage.removeItem("password");

            window.location.replace("Default.html");
        });
    }
});