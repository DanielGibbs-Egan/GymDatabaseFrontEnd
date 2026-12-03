
/* notch functions */

var notches = 0;
function createNotch() {

    const notch = document.createElement('div');
    notch.id = 'rank_entry';
    notch.classList.add("notch");

    const username = document.createElement('div');
    username.id = 'username';

    const score = document.createElement('div');
    score.id = 'score';

    notch.appendChild(username);
    notch.appendChild(score);

    notches++;

    return notch;
}
function updateNotch(notch, usernameT, scoreT) {
    const username = notch.childNodes[0];
    const score = notch.childNodes[1];

    username.innerText = usernameT;
    score.innerText = scoreT;
}

function dropNotch(notch) {
    notch.remove();
}

/* leaderboard functions */

async function updateLeaderboard(filter)
{
    const leaderboard = document.getElementById("list");

    let username = "";
    if (typeof (Storage) != "undefined") {
        username = localStorage.getItem("username", username);
    }

    const response = await fetch("http://localhost:3000/rankings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: `{"filter_type": "${filter}", "username": "${username}"}`
    });

    const result = await response.json();

    for (let i = notches; i < result.rankings.length; i++) {
        leaderboard.appendChild(createNotch());
    }
    
    const notchList = leaderboard.getElementsByClassName("notch");

    for (ranking = 0; ranking < result.rankings.length; ranking++) {
        const notch = notchList[ranking];
        updateNotch(
            notch,
            result.rankings[ranking].Name,
            result.rankings[ranking].TotalScore
        );

    }

    for (ranking; ranking < notches; ranking++) {
        const notch = notchList[result.rankings.length];
        dropNotch(notch);
    }

    notches = result.rankings.length;
}

// check if the html is loaded
document.addEventListener('DOMContentLoaded', async () => {

    updateLeaderboard("user_filter");

    let current = document.getElementById("user_filter");
    current.classList.add("selected");

    const filterButtons = document.getElementsByClassName("filter")
    for (const button of filterButtons) {
        button.addEventListener("click", async () => {

            if (button.disabled) return;

            updateLeaderboard(button.id);

            current.classList.remove("selected");
            current.disabled = false;

            current = button;

            current.classList.add("selected");
            button.disabled = true;
        });
    }
});