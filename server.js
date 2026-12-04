import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadEnvFile } from 'node:process';

loadEnvFile('./.env');

const app = express();
app.use(cors());
app.use(express.json());

// get server location
const file = fileURLToPath(import.meta.url);
const directory = path.dirname(file);
// host the entire client from the server
app.use(express.static(path.join(directory, 'client')));

const port = process.env.port || 3000;

const connection = mysql.createPool({
    host: "localhost",
    user: process.env.username,
    password: process.env.password,
    database: "application"
});

// Get a user from the DB
async function get_userdata(username) {
    const [users] = await connection.query(`
        SELECT * FROM USER
        WHERE Name = ?;
    `, [username]);

    return users;
}

// Insert a new user
async function register_user(username, password) {
    await connection.query(`
        INSERT INTO USER (Name, Email, Password)
        VALUES (?, 'placeholder', ?);
    `, [username, password]);

    const [UserIDs] =await connection.query(`
        SELECT UserID FROM USER 
        WHERE Name = ? 
        AND Email = 'placeholder' 
        AND Password = ?;
    `, [username, password]);


    let a = Math.floor(Math.random() * 10) + 1;
    let b = Math.floor(Math.random() * 9) + 1;
    if (b >= a) b++;

    let UserID = UserIDs[0].UserID;

    await connection.query(`
        INSERT INTO MEMBERSHIP
        VALUES 
        (?, ?, DATE(NOW())),
        (?, ?, DATE(NOW()));
    `, [UserID, a, UserID, b]);

    await connection.query(`
        INSERT INTO RANKING
        VALUES 
        (?, ?, 0),
        (?, ?, 0);
    `, [UserID, a, UserID, b]);
}

// Sign up / Login
const authentication_functions = {

    signup: async (req) => {
        const [user] = await get_userdata(req.body.username);

        if (user != undefined)
            return 2; // User already exists

        await register_user(
            req.body.username,
            req.body.password
        );

        return 0; // Success
    },

    login: async (req) => {
        const [user] = await get_userdata(req.body.username);

        if (user == undefined)
            return 2; // User doesn't exist

        if (req.body.password !== user.Password)
            return 3; // Incorrect password

        return 0; // Success
    }
};

// List the authenticated user's recorded workouts
app.post('/workouts', async (req, res) => {
    try {
        const { username, password } = req.body ?? {};

        if (typeof username !== 'string' ||
            typeof password !== 'string' ||
            !username.trim() || !password) {
            return res.status(400).json({
                error: "Username and password are required."
            });
        }

        const [user] = await get_userdata(username);

        if (!user || user.Password !== password) {
            return res.status(401).json({ error: "Invalid credentials." });
        }

        const [workouts] = await connection.query(`
            SELECT
                W.WorkoutID,
                U.UserID,
                U.Name as UserName,
                G.GymID,
                G.Name as GymName,
                DATE_FORMAT(W.Date, '%Y-%m-%d') as WorkoutDate,
                W.Duration
            FROM WORKOUT as W
            JOIN USER AS U
                ON U.UserID = W.UserID
            LEFT JOIN GYM as G
                ON G.GymID = W.GymID
            WHERE W.UserID = ?
            ORDER BY W.Date DESC, W.WorkoutID DESC;
            `, [user.UserID]);

        res.json({workouts});
    } catch (error) {
        console.error("Workout query error :(", error);
        res.status(500).json({
            error: "Unable to retrieve workouts!"
        });
    }
});

// List gyms with at least two members and their total score
app.get('/gyms/member-scores', async (req, res) => {
    try {
        const [gyms] = await connection.query(`
            SELECT
                G.GymID,
                G.Name AS GymName,
                COUNT(M.UserID) AS TotalMembers,
                COALESCE(SUM(R.Score), 0) AS TotalScore
            FROM GYM AS G
            JOIN MEMBERSHIP AS M ON M.GymID = G.GymID
            LEFT JOIN RANKING AS R
                ON R.UserID = M.UserID AND R.GymID = M.GymID
            GROUP BY G.GymID, G.Name
            HAVING COUNT(M.UserID) >= 2
            ORDER BY TotalScore DESC, G.GymID;
            `);

        res.json({ gyms });
    } catch (error) {
        console.error("Gym member score query error:", error);
        res.status(500).json({
            error: "Unable to retrieve gym member scores."
        });
    }
});

// List users whose scores exceed their gym's average
app.get('/rankings/above-average', async (req, res) => {
    try {
        const [rankings] = await connection.query(`
            SELECT
                U.UserID,
                U.Name AS UserName,
                G.GymID,
                G.Name AS GymName,
                R.Score
            FROM RANKING AS R
            JOIN USER AS U ON U.UserID = R.UserID
            JOIN GYM AS G ON G.GymID = R.GymID
            WHERE R.Score > (
                SELECT AVG(R2.Score)
                FROM RANKING AS R2
                WHERE R2.GymID = R.GymID
            )
            ORDER BY G.Name, R.Score DESC, U.UserID;
            `);

        res.json({ rankings });
    } catch (error) {
        console.error("Above average ranking query error!", error);
        res.status(500).json({
            error: "Unable to retrieve above average rankings."
        });
    }
});

// Rank user/gym/personal by total score
const ranking_functions = {
    user_filter: async (req) => {

        const [rankings] = await connection.query(`
        SELECT Name, SUM(Score) as TotalScore
        FROM RANKING as R
        JOIN
        USER as U
        ON U.UserID = R.UserID
        GROUP BY R.UserID
        ORDER BY TotalScore DESC
        LIMIT 15;
        `);

        return rankings;

    },

    gym_filter: async (req) => {

        const [rankings] = await connection.query(`
        SELECT Name, SUM(Score) as TotalScore
        FROM RANKING as R
        JOIN
        GYM as G
        ON G.GymID = R.GymID
        GROUP BY R.GymID
        ORDER BY TotalScore DESC
        LIMIT 15;
        `);

        return rankings;

    },

    personal_filter: async (req) => {

        const [rankings] = await connection.query(`
        SELECT Name, Score as TotalScore
        FROM RANKING as R
        JOIN
        GYM as G
        ON G.GymID = R.GymID
        WHERE EXISTS (
            SELECT 1
            FROM USER as U
            WHERE U.Name = ?
            AND U.UserID = R.UserID
        )
        ORDER BY TotalScore DESC
        LIMIT 15;
        `, [req.body.username]);

        return rankings;

    }
};

// Community Stats
app.get('/statistics', async (req, res) => {

    const [statistics] = await connection.query(`
        SELECT
            (SELECT COUNT(*) FROM USER) AS TotalUsers,
            (SELECT COUNT(*) FROM GYM) AS TotalGyms,
            SUM(Score) AS TotalPoints,
            AVG(Score) AS AverageScore,
            MAX(Score) AS HighestScore
        FROM RANKING;
    `);

    res.json(statistics[0]);
});

// Leaderboard Rankings
app.put('/rankings', async (req, res) => {
    try {
        const filter = req.body.filter_type;
        if (!Object.hasOwn(ranking_functions, filter)) {
            return res.status(400).json({
                error: "Invalid ranking filter."
            });
        }
        const rankings = await ranking_functions[filter](req);
        res.json({ rankings: rankings });
    } catch (error) {
        console.error("Ranking error:", error);
        res.status(500).json({
            error: "Unable to retrieve rankings."
        });
    }
});

// User Authentication
app.put('/authentication', async (req, res) => {
    try {
        const requestType = req.body.req_type;

        if (!Object.hasOwn(authentication_functions, requestType)) {
            return res.status(400).json({
                code: 1,
                error: "Invalid authentication request."
            });
        }
        if (!req.body.username || !req.body.password) {
            return res.status(400).json({
                code: 1,
                error: "Username and password are required."
            });
        }

        const request_finish_code =
            await authentication_functions[requestType](req);

        res.json({ code: request_finish_code });

    } catch (error) {
        console.error("Authentication error:", error);
        res.status(500).json({
            code: 1,
            error: "Authentication failed."
        });
    }
});

// Update a users name
app.put('/profile', async (req, res) => {
    try {
        const { username, password, newUsername } = req.body;

        // Validate the new username
        if (typeof newUsername !== "string" ||
            !newUsername.trim() || newUsername.length > 16) {

            return res.status(400).json({
                error: "Invalid username."
            });
        }

        // Verify the current user
        const [user] = await get_userdata(username);

        if (!user || user.Password !== password) {
            return res.status(401).json({
                error: "Invalid credentials."
            });
        }

        // Check if the new username already exists
        const [existingUser] = await get_userdata(newUsername);

        if (existingUser) {
            return res.status(400).json({
                error: "Username already exists."
            });
        }

        // Update the user's name
        const [result] = await connection.query(`
            UPDATE USER
            SET Name = ?
            WHERE UserID = ?;
        `, [newUsername, user.UserID]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "User not found."
            });
        }

        res.json({ code: 0 });

    } catch (error) {
        console.error("Update error:", error.code);

        res.status(500).json({
            error: "Unable to update username."
        });
    }
});

// Delete a user account
app.delete('/profile', async (req, res) => {

    let db;

    try {
        const { username, password } = req.body;

        db = await connection.getConnection();

        await db.beginTransaction();

        // Verify and lock the user record
        const [users] = await db.query(`
            SELECT UserID, Password
            FROM USER
            WHERE Name = ?
            FOR UPDATE;
        `, [username]);

        const user = users[0];

        if (!user || user.Password !== password) {

            await db.rollback();

            return res.status(401).json({
                error: "Invalid credentials."
            });
        }

        // Delete the user ranking records
        await db.query(`
            DELETE FROM RANKING
            WHERE UserID = ?;
        `, [user.UserID]);

        // Delete the user membership records
        await db.query(`
            DELETE FROM MEMBERSHIP
            WHERE UserID = ?;
        `, [user.UserID]);

        // Delete the user ranking records
        await db.query(`
            DELETE FROM WORKOUT_EXERCISE as WE
            WHERE EXISTS (
                SELECT 1 
                FROM WORKOUT as W
                WHERE WE.WorkoutID = W.WorkoutID 
                AND UserID = ?
            );
        `, [user.UserID]);

        // Delete the user workout records
        await db.query(`
            DELETE FROM WORKOUT
            WHERE UserID = ?;
        `, [user.UserID]);

        // Delete the user account
        await db.query(`
            DELETE FROM USER
            WHERE UserID = ?;
        `, [user.UserID]);

        await db.commit();

        res.json({ code: 0 });

    } catch (error) {

        if (db) {
            await db.rollback();
        }

        console.error("Delete error:", error.code);

        res.status(500).json({
            error: "Unable to delete account."
        });

    } finally {
        if (db) {
            db.release();
        }
    }
});


app.listen(port, () => {
    console.log(`Gym App listening on port ${port}`);
});

process.on("exit", () => {
    connection.end();
});

// Add workout recording without changing the existing routes.
import { registerWorkoutRoutes } from './workoutRoutes.js';
registerWorkoutRoutes(app, connection, get_userdata);
