document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('record-workout-form');
    const fields = document.getElementById('workout-fields');
    const status = document.getElementById('record-workout-status');
    const retry = document.getElementById('retry-workout-options');
    const gymSelect = form.elements.namedItem('gymId');
    const exerciseSelect = form.elements.namedItem('exerciseId');
    const submit = form.querySelector('[type="submit"]');
    let exercises = [];

    // Read credentials when submitting, including after a username change.
    async function request(endpoint, values = {}) {
        const response = await fetch(`http://localhost:3000${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...values,
                username: localStorage.getItem('username'),
                password: localStorage.getItem('password')
            })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Request failed.');
        return result;
    }

    function setToday() {
        const today = new Date();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        form.elements.namedItem('workoutDate').value = `${today.getFullYear()}-${month}-${day}`;
    }

    function updateUnitLabel() {
        const exercise = exercises.find(item => item.ExerciseID === Number(exerciseSelect.value));
        document.getElementById('workout-unit-label').textContent =
            exercise ? `Unit value (${exercise.UnitType})` : 'Unit value';
    }

    async function loadOptions() {
        fields.disabled = true;
        retry.hidden = true;
        status.textContent = 'Loading workout choices...';
        try {
            const result = await request('/workouts/options');
            exercises = result.exercises;
            gymSelect.replaceChildren();
            exerciseSelect.replaceChildren();
            for (const gym of result.gyms) gymSelect.add(new Option(gym.Name, gym.GymID));
            for (const exercise of exercises) {
                exerciseSelect.add(new Option(exercise.Name, exercise.ExerciseID));
            }
            updateUnitLabel();
            if (!result.gyms.length || !exercises.length) {
                status.textContent = !result.gyms.length
                    ? 'You need a gym membership and ranking record before recording a workout.'
                    : 'No supported exercises are available.';
                retry.hidden = false;
                return;
            }
            fields.disabled = false;
            status.textContent = '';
        } catch (error) {
            status.textContent = error.message;
            retry.hidden = false;
        }
    }

    async function refreshHistory() {
        const { workouts } = await request('/workouts');
        const list = document.getElementById('workout-list');
        list.replaceChildren();
        document.getElementById('workout-status').textContent =
            workouts.length ? '' : 'No workouts recorded yet.';
        for (const workout of workouts) {
            const entry = document.createElement('div');
            entry.className = 'workout-entry';
            const gym = document.createElement('strong');
            gym.textContent = workout.GymName ?? 'Outside a gym';
            const details = document.createElement('p');
            details.textContent = `${workout.WorkoutDate} · Duration: ${workout.Duration}`;
            entry.append(gym, details);
            list.appendChild(entry);
        }
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submit.disabled || !form.reportValidity()) return;
        submit.disabled = true;
        status.textContent = 'Saving workout...';
        const values = Object.fromEntries(new FormData(form));
        for (const name of ['gymId', 'exerciseId', 'durationMinutes', 'sets', 'reps', 'unitValue']) {
            values[name] = Number(values[name]);
        }
        try {
            const result = await request('/workouts/add', values);
            status.textContent = `Workout saved. You earned ${result.pointsEarned} points!`;
            for (const name of ['durationMinutes', 'sets', 'reps', 'unitValue']) {
                form.elements.namedItem(name).value = '';
            }
            try {
                await refreshHistory();
            } catch (error) {
                document.getElementById('workout-status').textContent =
                    'Workout saved, but history could not refresh. Reload the page to view it.';
            }
        } catch (error) {
            status.textContent = error.message;
        } finally {
            submit.disabled = false;
        }
    });

    exerciseSelect.addEventListener('change', updateUnitLabel);
    retry.addEventListener('click', loadOptions);
    setToday();
    loadOptions();
});
