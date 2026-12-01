
addRanking = () =>
{

}

// check if the html is loaded
document.addEventListener('DOMContentLoaded', async () => {

    const leaderboard = document.getElementById("list");

    const response = await fetch("http://localhost:3000/rankings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: `{"req_type": "everyone"}`
    });

    const result = await response.json();
    console.log(result.rankings);

    for (ranking in result.rankings)
    {
        const notch = document.createElement('div');
        notch.id = 'rank_entry';

        console.log(ranking);

        const username = document.createElement('div');
        username.appendChild(document.createTextNode(result.rankings[ranking].UserID));
        username.id = 'username';
        const score = document.createElement('div');
        score.appendChild(document.createTextNode(`${result.rankings[ranking].TotalScore}`));
        score.id = 'score';
        
        notch.appendChild(username);
        notch.appendChild(score);
        leaderboard.appendChild(notch);
    }

});