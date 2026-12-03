import  express from 'express';
import pkg from 'pg';
const {Pool} = pkg;

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'fazenda',
    password: '',
    port: 5432,
});

pool.connect((err, client, release)=>{
    if (err) {
        return console.error("Erro ao conectar ao PostgreSQL:" , err.message);
    }

    console.log("Conectado ao banco de dados PostgreSql com sucesso!");
    release();
});

const app =  express()
app.use(express.json());

const port = 3000;

await pool.query(`
    CREATE TABLE IF NOT EXISTS fazendas(
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL 
);

    CREATE TABLE IF NOT EXISTS animais (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    especie VARCHAR (50) NOT NULL,
    fazenda_id INTEGER NOT NULL REFERENCES fazendas (id)
    );

    CREATE TABLE IF NOT EXISTS vacinacoes(
    id SERIAl PRIMARY KEY,
    vacina VARCHAR(100) NOT NULL, 
    data_aplicacao DATE NOT NULL,
    animal_id INTEGER NOT NULL REFERENCES animais (id)
    );
`);

app.get('/' , (req,res)=>{
    res.send('A API da fazenda está online.');
});

app.get('/fazendas', async (req , res)=>{
    try {
        const resultado  = await pool.query('SELECT * FROM fazendas');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ erro: err.message});
        
    }
});

app.post('/fazendas' , async (req , res)=>{
    const {nome , cidade } = req.body;

    if(!nome || !cidade) {
        return res.status(400).json({erro: "Informe nome e cidade"});
    }

    const sql =  `INSERT INTO fazendas (nome , cidade) VALUES ($1, $2) RETURNING id`

    try {
        const resultado = await pool.query (sql,[nome , cidade]);
        res.status(201).json({menssagem: "Fazenda cadastrada com suceso",
            id: resultado.rows[0].id,
            nome,
            cidade
        });
    } catch (err) {
        res.status(500).json({erro: err.message});
        
    }
});

app.get('/animais', async(req,res)=>{
    try {
        const resultado = await pool.query ('SELECT * FROM animais');
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({erro:err.message});
        
    }
    });

    app.post('/animais' , async (req , res)=>{
        const{ nome , especie , fazenda_id} = req.body;

        if(!nome || !especie || !fazenda_id) {
            return res.status(400).json({erro:"Informe nome, especie e o id da fazenda"});
        }

        const sql = `INSERT INTO animais (nome, especie, fazenda_id) VALUES ($1, $2, $3) RETURNING id`;
        
        try {
            const resultado = await pool.query(sql, [nome, especie, fazenda_id]);
            res.status(201).json({ 
                menssagem: "Animal cadastrado com sucesso!",
                id: resultado.rows[0].id,
                nome,
                especie,
                fazenda_id
            });
        } catch (err) {
            if (err.code === '23503') {
                return res.status(400).json({erro:"Essa fazenda não existe. Cadastre a fazenda primeiro"});
            }
            res.status(500).json({erro:err.message});
        }
    });


    app.get('/vacinacoes', async (req,res)=>{
        const sql = 
        `
           SELECT id, vacina, TO_CHAR (data_aplicacao, 'DD/MM/YYYY') AS data_aplicacao, animal_id FROM vacinacoes
         `;

         try {
            const resultado = await pool.query(sql);
            res.json(resultado.rows);
         } catch (err){
            res.status(500).json({erro: err.message});
        }
    });


    app.post('/vacinacoes', async (req,res)=>{
        const {vacina, data_aplicacao, animal_id}= req.body

        if (!vacina || !data_aplicacao || !animal_id){
            return res.status(400).json ({erro: "Informe vacina, data de aplicação e o id do animal"});
        }

        const sql = 
        `
        INSERT INTO vacinacoes (vacina, data_aplicacao, animal_id) 
        VALUES ($1,$2,$3) RETURNING id
        `;

        try {
            const resultado = await pool.query(sql,[vacina ,data_aplicacao, animal_id]);
            res.status(201).json({
                menssagem:"vacinação cadastrada com sucesso!",
                id: resultado.rows[0].id,
                vacina,
                data_aplicacao,
                animal_id
            });
        } catch (err) {
            if (err.code === '23503'){
                return res.status(400).json({erro:"Esse animal não existe. Cadastre o animal primeiro"});
            }

            res.status(500).json({erro:err.message});
        }
    });

    app.get ('/animais/com-fazenda', async(req,res)=>{
        const sql = 
        `
         SELECT
            a.id AS animal_id,
            a.nome AS animal_nome,
            a.especie,
            f.nome AS fazenda_nome,
            f.cidade AS fazenda_cidade
            FROM animais a
            INNER JOIN fazendas f ON a.fazenda_id = f.id
        `;

        try {
            const resultado = await pool.query(sql)
            res.json(resultado.rows);
        } catch (err) {
            res.status(500).json({erro:err.message});
            
        }
    });

    app.get('/vacinacoes/completo', async (req, res) => {
    const sql = `
        SELECT
            v.id AS vacinacao_id,
            v.vacina,
            TO_CHAR(v.data_aplicacao, 'DD/MM/YYYY') AS data_aplicacao,
            a.nome AS animal_nome,
            a.especie,
            f.nome AS fazenda_nome,
            f.cidade AS fazenda_cidade
            FROM vacinacoes v
            INNER JOIN animais a ON v.animal_id = a.id
            INNER JOIN fazendas f ON a.fazenda_id = f.id
    `;

    try {
        const resultado = await pool.query(sql);
        res.json(resultado.rows);
    } catch (err) {
        res.status(500).json({ erro: err.message });
    }
});

 app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});



