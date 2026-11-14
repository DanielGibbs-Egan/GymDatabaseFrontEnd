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

async function get_userdata(username, password) {
    const [rows, fields] = await connection.execute(
        `SELECT * FROM USER
        WHERE Username = ?;`, 
        [username]
    );
    return rows;
}

async function register_user(username, password) {
    const [users, fields] = await connection.execute(
        `INSERT INTO USER (Username, Password)
        VALUES  (?, ?);`,
        [username, password]
    );
    return true;
}

const request_functions = {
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

        console.log(`${JSON.stringify(user)}`);

        console.log(`user exists: ${JSON.stringify(user.Username)}`);

        if (req.body.password != user.Password)
            return 3; // 3: password is incorrect

        return 0;
    },
}; 

app.put('/', async (req, res) => {
    console.log(`${req.body.req_type}[ username: ${req.body.username}, pass: ${req.body.password} ]`);
    const request_finish_code = await request_functions[req.body.req_type](req);
    res.send(JSON.stringify({ code: request_finish_code }));
});

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});

await connection.end();
