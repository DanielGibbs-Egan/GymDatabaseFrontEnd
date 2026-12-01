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
        WHERE Username = ?;
    `, [username]);
    return users;
}

async function register_user(username, password) {
    const [users, fields] = await connection.query(`
        INSERT 
        INTO 
        USER    (Username, Password)
        VALUES  (?, ?);
    `, [username, password]);
    return true;
}

async function getRanking() {

    const [ranking, fields] = await connection.query(`
        SELECT UserID, SUM(Score) as TotalScore
        FROM RANKING
        GROUP BY UserID
        ORDER BY TotalScore DESC
        LIMIT 15;
        `);

    console.log(ranking);

    return ranking;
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
    everyone: async (req) => {
        const rankings = getRanking();
        return rankings;
    }
};

app.put('/rankings', async (req, res) => {
    const rankings = await ranking_functions[req.body.req_type](req);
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