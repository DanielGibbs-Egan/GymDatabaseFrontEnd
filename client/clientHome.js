document.addEventListener('DOMContentLoaded', async () => {

    try {

        const response = await fetch("http://localhost:3000/statistics");

        if (!response.ok) {
            throw new Error("Unable to retrieve statistics");
        }

        const result = await response.json();

        // Display community statistics
        document.getElementById("total-users").textContent = 
            result.TotalUsers;

        document.getElementById("total-gyms").textContent =
            result.TotalGyms;

        document.getElementById("total-points").textContent =
            result.TotalPoints ?? 0;

        document.getElementById("average-score").textContent =
            Number(result.AverageScore ?? 0).toFixed(1);

        document.getElementById("highest-score").textContent =
            result.HighestScore ?? 0;

    } catch (error) {
        console.log("Unable to load statistics:", error);
    }
});