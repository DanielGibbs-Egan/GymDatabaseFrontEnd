document.addEventListener('DOMContentLoaded', () => {
    const username = document.getElementsByClassName("username")[0];
    const password = document.getElementsByClassName("password")[0];
    const button = document.getElementsByTagName("button")[0];

    button.addEventListener('click', async (event) => {
        const response = await fetch("http://localhost:3000/authentication", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: `{"req_type": "login", "username": "${username.value}", "password": "${password.value}"}`
        });
        const result = await response.json();
        switch (result.code) {
            case 2:
                console.log("User does not exist!");
                break;
            case 3:
                console.log("Password is incorrect!");
                break;
            default:
                console.log("Success!");

                if (typeof (Storage) != "undefined") {
                    localStorage.setItem("username", username.value);
                    localStorage.setItem("password", password.value);
                }

                window.location.href = "Homescreen.html";
                break;
        }
    });
});