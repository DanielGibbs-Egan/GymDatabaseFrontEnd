// Uses the SQL trigger to award workout points.
export function registerWorkoutRoutes(app, connection, get_userdata) {

    // Get the gyms and exercises for the workout form
    app.post('/workouts/options', async (req, res) => {
        try {
            const { username, password } = req.body || {};

            // Check the login information
            if (typeof username !== "string" || !username.trim() ||
                typeof password !== "string" || !password) {
                return res.status(400).json({
                    error: "Username and password are required."
                });
            }

            const [user] = await get_userdata(username);

            if (!user || user.Password !== password) {
                return res.status(401).json({
                    error: "Invalid credentials."
                });
            }

            // Only show gyms where the user has a membership and ranking
            const [gyms] = await connection.query(`
                SELECT G.GymID, G.Name
                FROM MEMBERSHIP AS M
                JOIN GYM AS G
                    ON G.GymID = M.GymID
                JOIN RANKING AS R
                    ON R.UserID = M.UserID
                    AND R.GymID = M.GymID
                WHERE M.UserID = ?
                ORDER BY G.Name;
            `, [user.UserID]);

            // The trigger has multipliers for exercise IDs 1 through 10
            const [exercises] = await connection.query(`
                SELECT ExerciseID, Name, UnitType
                FROM EXERCISE
                WHERE ExerciseID BETWEEN 1 AND 10
                ORDER BY Name;
            `);

            res.json({ gyms: gyms, exercises: exercises });

        } catch (error) {
            console.error("Workout options error:", error);
            res.status(500).json({
                error: "Unable to load workout choices."
            });
        }
    });

    // Save a workout and its exercise
    app.post('/workouts/add', async (req, res) => {
        let db;

        try {
            const {
                username, password, gymId, exerciseId,
                workoutDate, durationMinutes, sets, reps, unitValue
            } = req.body || {};

            if (typeof username !== "string" || !username.trim() ||
                typeof password !== "string" || !password) {
                return res.status(400).json({
                    error: "Username and password are required."
                });
            }

            const [user] = await get_userdata(username);

            if (!user || user.Password !== password) {
                return res.status(401).json({
                    error: "Invalid credentials."
                });
            }

            // Check the selected gym and exercise
            if (!Number.isSafeInteger(gymId) || gymId < 1 ||
                !Number.isSafeInteger(exerciseId) || exerciseId < 1 || exerciseId > 10) {
                return res.status(400).json({
                    error: "Select a valid gym and exercise."
                });
            }

            // Duration is entered as whole minutes
            if (!Number.isInteger(durationMinutes) ||
                durationMinutes < 1 || durationMinutes > 1440) {
                return res.status(400).json({
                    error: "Duration must be 1–1440 whole minutes."
                });
            }

            if (!Number.isInteger(sets) || sets < 1 || sets > 1000 ||
                !Number.isInteger(reps) || reps < 1 || reps > 1000) {
                return res.status(400).json({
                    error: "Sets and reps must be between 1 and 1000."
                });
            }

            if (typeof unitValue !== "number" || !Number.isFinite(unitValue) ||
                unitValue < 0 || unitValue > 999.99) {
                return res.status(400).json({
                    error: "Unit value must be between 0 and 999.99."
                });
            }

            // Multiplying by 100 checks that there are at most two decimal places
            const roundedValue = Math.round(unitValue * 100);

            if (Math.abs(unitValue * 100 - roundedValue) > 0.000001) {
                return res.status(400).json({
                    error: "Unit value can have up to two decimal places."
                });
            }

            // Check the date format first, then check the actual calendar date
            if (typeof workoutDate !== "string" ||
                !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(workoutDate)) {
                return res.status(400).json({
                    error: "Enter a date in YYYY-MM-DD format."
                });
            }

            const parsedDate = new Date(workoutDate + "T00:00:00Z");

            if (Number.isNaN(parsedDate.getTime()) ||
                parsedDate.toISOString().slice(0, 10) !== workoutDate) {
                return res.status(400).json({
                    error: "Enter a valid workout date."
                });
            }

            db = await connection.getConnection();
            await db.beginTransaction();

            // Check membership and lock the ranking while saving
            const [rankings] = await db.query(`
                SELECT R.Score
                FROM MEMBERSHIP AS M
                JOIN RANKING AS R
                    ON R.UserID = M.UserID
                    AND R.GymID = M.GymID
                WHERE M.UserID = ? AND M.GymID = ?
                FOR UPDATE;
            `, [user.UserID, gymId]);

            if (rankings.length === 0) {
                await db.rollback();

                return res.status(403).json({
                    error: "This gym requires a membership and ranking record."
                });
            }

            const [exercises] = await db.query(`
                SELECT ExerciseID
                FROM EXERCISE
                WHERE ExerciseID = ?;
            `, [exerciseId]);

            if (exercises.length === 0) {
                await db.rollback();

                return res.status(400).json({
                    error: "Exercise not found."
                });
            }

            // Convert minutes to seconds so MySQL can store the duration as TIME
            const durationSeconds = durationMinutes * 60;

            const [workout] = await db.query(`
                INSERT INTO WORKOUT (UserID, GymID, Date, Duration)
                VALUES (?, ?, ?, SEC_TO_TIME(?));
            `, [user.UserID, gymId, workoutDate, durationSeconds]);

            // This insert runs the SQL trigger, which adds the points!!!
            await db.query(`
                INSERT INTO WORKOUT_EXERCISE (WorkoutID, ExerciseID, Sets, Reps, UnitValue)
                VALUES (?, ?, ?, ?, ?);
            `, [workout.insertId, exerciseId, sets, reps, unitValue]);

            // Read the score after the trigger has run
            const [updatedRankings] = await db.query(`
                SELECT Score
                FROM RANKING
                WHERE UserID = ? AND GymID = ?;
            `, [user.UserID, gymId]);

            const oldScore = Number(rankings[0].Score);
            const newScore = Number(updatedRankings[0].Score);
            const pointsEarned = newScore - oldScore;

            if (pointsEarned <= 0) {
                throw new Error("The scoring trigger did not award points :(. Check trigger.");
            }

            await db.commit();

            res.status(201).json({
                workoutId: workout.insertId,
                pointsEarned: pointsEarned
            });

        } catch (error) {
            if (db) {
                try {
                    await db.rollback();
                } catch (rollbackError) {
                    console.error("Workout rollback error:", rollbackError);
                }
            }

            console.error("Record workout error:", error);

            if (error.code === "ER_SIGNAL_EXCEPTION") {
                return res.status(400).json({
                    error: "Unable to save workout. No workout or points were saved."
                });
            }

            res.status(500).json({
                error: "Unable to save workout. No workout or points were saved."
            });

        } finally {
            if (db) {
                db.release();
            }
        }
    });
}
