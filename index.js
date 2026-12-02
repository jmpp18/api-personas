const express = require("express");
const { Pool } = require("pg");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;

const app = express();

app.use(express.json());

// PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});
app.put("/personas/:id", async (req, res) => {
  try {
    const {
      nombre,
      codigo_7,
      numero_identidad
    } = req.body;

    const resultado = await pool.query(
      `
      UPDATE personas
      SET
        nombre = $1,
        codigo_7 = $2,
        numero_identidad = $3
      WHERE id = $4
      RETURNING *
      `,
      [
        nombre,
        codigo_7,
        numero_identidad,
        req.params.id
      ]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        mensaje: "Persona no encontrada"
      });
    }

    res.json(resultado.rows[0]);

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer
const upload = multer({
  dest: "uploads/",
});

// Ruta principal
app.get("/", (req, res) => {
  res.send("API funcionando");
});

// Test PostgreSQL
app.get("/test-db", async (req, res) => {
  try {
    const resultado = await pool.query("SELECT NOW()");
    res.json(resultado.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: error.message
    });
  }
});

// Crear persona con foto
app.post(
  "/personas",
  upload.single("foto"),
  async (req, res) => {

    try {

      const {
        nombre,
        codigo_7,
        numero_identidad
      } = req.body;

      const resultadoCloudinary =
        await cloudinary.uploader.upload(
          req.file.path,
          {
            folder: "personas"
          }
        );

      const resultado = await pool.query(
        `
        INSERT INTO personas
        (
          nombre,
          codigo_7,
          numero_identidad,
          foto_url
        )
        VALUES ($1,$2,$3,$4)
        RETURNING *
        `,
        [
          nombre,
          codigo_7,
          numero_identidad,
          resultadoCloudinary.secure_url
        ]
      );

      res.status(201).json(
        resultado.rows[0]
      );

    } catch (error) {

      console.error(error);

      res.status(500).json({
        error: error.message
      });

    }

  }
);
//obtener datos
app.get("/personas/codigo/:codigo", async (req, res) => {
  try {

    const resultado = await pool.query(
      "SELECT * FROM personas WHERE codigo_7 = $1",
      [req.params.codigo]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        mensaje: "Persona no encontrada"
      });
    }

    res.json(resultado.rows[0]);

  } catch (error) {

    res.status(500).json({
      error: error.message
    });

  }
});

// Obtener todas las personas
app.get("/personas", async (req, res) => {
  try {

    const resultado = await pool.query(
      "SELECT * FROM personas ORDER BY id DESC"
    );

    res.json(resultado.rows);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: error.message
    });

  }
});

// Obtener una persona por ID
app.get("/personas/:id", async (req, res) => {
  try {

    const resultado = await pool.query(
      "SELECT * FROM personas WHERE id = $1",
      [req.params.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        mensaje: "Persona no encontrada"
      });
    }

    res.json(resultado.rows[0]);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: error.message
    });

  }
});

// Eliminar persona
app.delete("/personas/:id", async (req, res) => {
  try {

    const resultado = await pool.query(
      "DELETE FROM personas WHERE id = $1 RETURNING *",
      [req.params.id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({
        mensaje: "Persona no encontrada"
      });
    }

    res.json({
      mensaje: "Persona eliminada",
      persona: resultado.rows[0]
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: error.message
    });

  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor en puerto ${PORT}`);
});