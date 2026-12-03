// Check if the user is logged in
window.addEventListener('pageshow', () => {
    if (!localStorage.getItem("username")) {
        window.location.replace("Default.html");
    }
});

// Clear login information
function logout() {
    localStorage.removeItem("username");
    localStorage.removeItem("password");

    window.location.replace("Default.html");
}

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
        logoutButton.addEventListener("click", logout);
    }

    // Update username button
    const updateButton = document.getElementById("update-user");

    if (updateButton) {
        updateButton.addEventListener("click", async () => {

            const newUsername =
                document.getElementById("new-username").value.trim();

            if (!newUsername) {
                alert("Please enter a new username.");
                return;
            }

            try {
                const response = await fetch("http://localhost:3000/profile", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: localStorage.getItem("username"),
                        password: localStorage.getItem("password"),
                        newUsername: newUsername
                    })
                });

                const result = await response.json();

                if (response.ok && result.code === 0) {

                    localStorage.setItem("username", newUsername);

                    usernameDisplay.textContent = newUsername;

                    document.getElementById("new-username").value = "";

                    alert("Username updated successfully!");

                } else {
                    alert(result.error || "Unable to update username.");
                }

            } catch (error) {
                console.error(error);
                alert("Unable to connect to the server.");
            }
        });
    }

    // Delete account button
    const deleteButton = document.getElementById("delete-user");

    if (deleteButton) {
        deleteButton.addEventListener("click", async () => {

            if (!confirm("Permanently delete your account and rankings?")) {
                return;
            }

            try {
                const response = await fetch("http://localhost:3000/profile", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: localStorage.getItem("username"),
                        password: localStorage.getItem("password")
                    })
                });

                const result = await response.json();

                if (response.ok && result.code === 0) {

                    alert("Account deleted successfully.");

                    logout();

                } else {
                    alert(result.error || "Unable to delete account.");
                }

            } catch (error) {
                console.error(error);
                alert("Unable to connect to the server.");
            }
        });
    }
});