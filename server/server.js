import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';

const app = express();
app.use(cors());
app.use(express.json());

const port = 3000;

let connection = await mysql.createConnection({
    host: "localhost",
    user: "Daniel",
    password: "MySQLServerPassword67!",
    database: "application"
});

async function get_userdata(username) {
    const [users, fields] = await connection.query(`
        SELECT * FROM USER
        WHERE Name = ?;
    `, [username]);
    return users;
}

async function register_user(username, password) {
    const [users, fields] = await connection.query(`
        INSERT 
        INTO 
        USER    (Name, Password)
        VALUES  (?, ?);
    `, [username, password]);
    return true;
}

const authentication_functions = {
    signup: async (req) => {
        const [user] = await get_userdata(req.body.username);

        if (user != undefined)
            return 2; // 2: user exists

        console.log(`username is unique: ${req.body.username}`);

        await register_user(req.body.username, req.body.password);
            
        console.log(`added user: ${req.body.username}`);
        return 0;
    },
    login: async (req) => {
        const [user] = await get_userdata(req.body.username);

        if (user == undefined)
            return 2; // 2: user doesn't exist

        console.log(`user exists: ${JSON.stringify(user.Username)}`);

        if (req.body.password != user.Password)
            return 3; // 3: password is incorrect

        return 0;
    }
}; 

const ranking_functions = {
    user_filter: async (req) => {

        const [rankings, fields] = await connection.query(`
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

        const [rankings, fields] = await connection.query(`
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

        const [rankings, fields] = await connection.query(`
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

        console.log(req.body.username);

        return rankings;

    }
};

app.put('/rankings', async (req, res) => {
    console.log(req.body.filter_type);
    const rankings = await ranking_functions[req.body.filter_type](req);
    res.send(JSON.stringify({ "rankings": rankings }));
});

app.put('/authentication', async (req, res) => {
    console.log(`${req.body.req_type}[ username: ${req.body.username}, pass: ${req.body.password} ]`);
    const request_finish_code = await authentication_functions[req.body.req_type](req);
    res.send(JSON.stringify({ code: request_finish_code }));
});

app.listen(port, () => {
    console.log(`Gym App listening on port ${port}`);
});

process.on("exit", () => {
    connection.end();
});