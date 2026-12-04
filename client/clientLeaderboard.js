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
    const leaderboard = document.getElementById('list');
    const username = localStorage.getItem('username') || '';

    try {
        let response;

        if (filter === 'member_scores') {
            response = await fetch(
                'http://localhost:3000/gyms/member-scores'
            );
        } else if (filter === 'above_average') {
            response = await fetch(
                'http://localhost:3000/rankings/above-average'
            );
        } else {
            response = await fetch('http://localhost:3000/rankings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filter_type: filter, username })
            });
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Unable to load rankings.');
        }

        let rows;
        let nameLabel;

        if (filter === 'member_scores') {
            nameLabel = 'Gym / Members';
            rows = result.gyms.map(gym => ({
                name: `${gym.GymName} (${gym.TotalMembers} members)`,
                score: gym.TotalScore
            }));
        } else if (filter === 'above_average') {
            nameLabel = 'User / Gym';
            rows = result.rankings.map(ranking => ({
                name: `${ranking.UserName} — ${ranking.GymName}`,
                score: ranking.Score
            }));
        } else {
            nameLabel = filter === 'user_filter' ? 'User' : 'Gym';
            rows = result.rankings.map(ranking => ({
                name: ranking.Name,
                score: ranking.TotalScore
            }));
        }

        document.querySelector(
            '.leaderboard-labels span'
        ).textContent = nameLabel;

        leaderboard.replaceChildren();
        notches = 0;

        if (rows.length === 0) {
            const message = document.createElement('p');
            message.className = 'ranking-message';
            message.textContent = 'No matching results.';
            leaderboard.appendChild(message);
        } else {
            for (const row of rows) {
                const notch = createNotch();
                updateNotch(notch, row.name, row.score);
                leaderboard.appendChild(notch);
            }
        }

        return true;
    } catch (error) {
        console.error('Leaderboard error:', error);
        alert(error.message);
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