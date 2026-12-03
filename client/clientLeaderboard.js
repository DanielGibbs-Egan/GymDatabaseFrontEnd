/* Notch Functions */

let notches = 0;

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

/* Leaderboard Functions */

async function updateLeaderboard(filter) {
    const leaderboard = document.getElementById("list");

    const username = localStorage.getItem("username") || "";

    try {
        const response = await fetch("http://localhost:3000/rankings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                filter_type: filter,
                username: username
            })
        });

        const result = await response.json();

        // Check for server errors
        if (!response.ok) {
            alert(result.error || "Unable to load rankings.");
            return false;
        }

        // Create additional notches if needed
        for (let i = notches; i < result.rankings.length; i++) {
            leaderboard.appendChild(createNotch());
        }

        const notchList = leaderboard.getElementsByClassName("notch");

        // Update existing notches
        for (let ranking = 0; ranking < result.rankings.length; ranking++) {
            const notch = notchList[ranking];

            updateNotch(
                notch,
                result.rankings[ranking].Name,
                result.rankings[ranking].TotalScore
            );
        }

        // Remove unnecessary notches
        while (notchList.length > result.rankings.length) {
            dropNotch(notchList[notchList.length - 1]);
        }

        notches = result.rankings.length;

        return true;

    } catch (error) {
        console.error("Leaderboard error:", error);
        alert("Unable to load leaderboard.");
        return false;
    }
}

/* Filter Buttons */

document.addEventListener('DOMContentLoaded', async () => {

    let current = document.getElementById("user_filter");
    const filterButtons = document.getElementsByClassName("filter");

    current.classList.add("selected");

    // Load initial rankings
    for (const button of filterButtons) {
        button.disabled = true;
    }

    await updateLeaderboard("user_filter");

    for (const button of filterButtons) {
        button.disabled = button === current;
    }

    // Handle filter changes
    for (const button of filterButtons) {
        button.addEventListener("click", async () => {

            if (button.disabled) return;

            // Disable filters while loading
            for (const filter of filterButtons) {
                filter.disabled = true;
            }

            const success = await updateLeaderboard(button.id);

            if (success) {
                current.classList.remove("selected");

                current = button;

                current.classList.add("selected");
            }

            // Enable all filters except the selected one
            for (const filter of filterButtons) {
                filter.disabled = filter === current;
            }
        });
    }
});