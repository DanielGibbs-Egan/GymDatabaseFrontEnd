
// check if the html is loaded
document.addEventListener('DOMContentLoaded', () => {

    const buttons = document.querySelectorAll("button.rounded");

    buttons.forEach(button => {

        // Add href listener if button is a link
        if (button.hasAttribute("href"))
            button.addEventListener('click', (event) => {
                    window.location = button.getAttribute("href");
            });
    });
});