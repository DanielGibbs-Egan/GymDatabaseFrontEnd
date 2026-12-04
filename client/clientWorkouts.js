document.addEventListener('DOMContentLoaded', async () => {
    const list = document.getElementById('workout-list');
    const status = document.getElementById('workout-status');
    const username = localStorage.getItem('username');
    const password = localStorage.getItem('password');

    if (!username || !password) {
        status.textContent = 'Please log in to view your workouts.';
        return;
    }

    status.textContent = 'Loading workouts...';

    try {
        const response = await fetch('http://localhost:3000/workouts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Unable to load workouts.');
        }

        status.textContent = result.workouts.length
            ? ''
            : 'No workouts recorded yet.';

        for (const workout of result.workouts) {
            const entry = document.createElement('div');
            entry.className = 'workout-entry';

            const gym = document.createElement('strong');
            gym.textContent = workout.GymName ?? 'Outside a gym';

            const details = document.createElement('p');
            details.textContent =
                `${workout.WorkoutDate} · Duration: ${workout.Duration}`;

            entry.append(gym, details);
            list.appendChild(entry);
        }
    } catch (error) {
        console.error('Workout loading error:', error);
        status.textContent = error.message;
    }
});
