
// check if the html is loaded
document.addEventListener('DOMContentLoaded', () => {

    const buttons = document.querySelectorAll("button.rounded");

    buttons.forEach(button => {

        // Add href listener if button is a link
        if (button.hasAttribute("href"))
            button.addEventListener('click', (event) => {
                    window.location = button.getAttribute("href");
            });

        // Press Effects
        button.addEventListener('mousedown', (event) => {
            event.target.classList.add('press');
        });
        button.addEventListener('mouseup', (event) => {
            event.target.classList.remove('press');
        });
        button.addEventListener('mouseenter', (event) => {
            if (event.buttons === 1)
                event.target.classList.add('press');
            else
                event.target.classList.remove('press');
        });
    });
});