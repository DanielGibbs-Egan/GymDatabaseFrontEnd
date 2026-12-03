
// check if the html is loaded
document.addEventListener('DOMContentLoaded', async () => {
    const menuButtons = document.getElementsByClassName("pagelink")
    for (const button of menuButtons) {
        button.addEventListener("click", async () => {
            window.location.href = button.getAttribute("href");
        });
    }
});