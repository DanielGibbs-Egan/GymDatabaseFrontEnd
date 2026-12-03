document.addEventListener('DOMContentLoaded', () => {
    const username = document.getElementsByClassName("username")[0];
    const password = document.getElementsByClassName("password")[0];
    const button = document.getElementsByTagName("button")[0];

    button.addEventListener('click', async () => {

        // Check for empty fields
        if (!username.value.trim() || !password.value) {
            alert("Username and password are required!");
            return;
        }

        try {
            const response = await fetch("http://localhost:3000/authentication", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    req_type: "login",
                    username: username.value,
                    password: password.value
                })
            });


            // Check for server errors
            if (!response.ok) {
                alert(result.error || "Login failed!");
                return;
            }

            const result = await response.json();

            switch (result.code) {
                case 2:
                    alert("User does not exist!");
                    break;

                case 3:
                    alert("Password is incorrect!");
                    break;

                case 0:
                    console.log("Success!");

                    if (typeof Storage !== "undefined") {
                        localStorage.setItem("username", username.value);
                        localStorage.setItem("password", password.value);
                    }
                    
                    window.location.href = "Homescreen.html";
                    break;

                default:
                    alert("Something went wrong. Please try again.");
                    break;
            }

        } catch (error) {
            console.error("Login error:", error);
            alert("Unable to connect to the server.");
        }
    });
});