// index.js
const express = require('express');
const cors    = require('cors');
const rateLimit = require('express-rate-limit');
const db      = require('./database');

const app  = express();
const PORT = 3000;

// ─────────────────────────────────────────────
// MIDDLEWARES GLOBAUX
// ─────────────────────────────────────────────

// Parser le JSON dans le corps des requêtes
app.use(express.json());

// ── CORS ──────────────────────────────────────
// Autorise TOUTES les origines (pratique en dev)
app.use(cors());

// Pour restreindre à certains domaines, remplacez la ligne ci-dessus par :
// app.use(cors({
//   origin: ['http://localhost:4200', 'http://monsite.com'],
//   methods: ['GET', 'POST', 'PUT', 'DELETE'],
// }));


app.get('/personnes', keycloak.protect(), (req, res) => { ... });
app.post('/personnes', keycloak.protect(), (req, res) => { ... });
// etc.

// Route de test authentification
app.get('/secure', keycloak.protect(), (req, res) => {
  res.json({ message: 'Vous êtes bien authentifié !' });
});


// ── RATE LIMITING ─────────────────────────────
// 100 requêtes max par IP sur une fenêtre de 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes en millisecondes
  max: 100,
  message: {
    erreur: 'Trop de requêtes effectuées depuis cette IP, veuillez réessayer après 15 minutes.'
  },
  standardHeaders: true,  // Renvoie les infos de limite dans les headers `RateLimit-*`
  legacyHeaders: false,   // Désactive les anciens headers `X-RateLimit-*`
});

app.use(limiter);

// ─────────────────────────────────────────────
// ÉTAPE 6 OPTIONNELLE : Keycloak
// (décommentez si vous avez configuré Keycloak)
// ─────────────────────────────────────────────
// const session  = require('express-session');
// const Keycloak = require('keycloak-connect');
// const memoryStore = new session.MemoryStore();
//
// app.use(session({
//   secret: 'api-secret',
//   resave: false,
//   saveUninitialized: true,
//   store: memoryStore,
// }));
//
// const keycloak = new Keycloak({ store: memoryStore }, './keycloak-config.json');
// app.use(keycloak.middleware());

// ─────────────────────────────────────────────
// ÉTAPE 7 OPTIONNELLE : Swagger / OpenAPI
// (décommentez après avoir créé openapi.yaml)
// ─────────────────────────────────────────────
// const swaggerUi = require('swagger-ui-express');
// const YAML      = require('yamljs');
// app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(YAML.load('./openapi.yaml')));

// ─────────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────────

// Route d'accueil
app.get('/', (req, res) => {
  res.json({
    message: 'Registre de personnes ! Choisissez le bon routage.',
    routes: {
      'GET    /personnes'       : 'Lister toutes les personnes',
      'GET    /personnes/:id'   : 'Récupérer une personne par ID',
      'POST   /personnes'       : 'Créer une nouvelle personne',
      'PUT    /personnes/:id'   : 'Mettre à jour une personne',
      'DELETE /personnes/:id'   : 'Supprimer une personne',
    }
  });
});

// ── GET /personnes ────────────────────────────
// Récupérer toutes les personnes
// Protéger avec Keycloak : app.get('/personnes', keycloak.protect(), (req, res) => {
app.get('/personnes', (req, res) => {
  db.all('SELECT * FROM personnes', [], (err, rows) => {
    if (err) {
      return res.status(400).json({ erreur: err.message });
    }
    res.json({
      message : 'success',
      total   : rows.length,
      data    : rows,
    });
  });
});

// ── GET /personnes/:id ────────────────────────
// Récupérer une personne par son ID
app.get('/personnes/:id', (req, res) => {
  const id = req.params.id;

  // Validation basique : l'id doit être un entier
  if (!Number.isInteger(Number(id))) {
    return res.status(400).json({ erreur: 'L\'ID doit être un entier.' });
  }

  db.get('SELECT * FROM personnes WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(400).json({ erreur: err.message });
    }
    if (!row) {
      return res.status(404).json({ erreur: `Personne avec l'ID ${id} introuvable.` });
    }
    res.json({ message: 'success', data: row });
  });
});

// ── POST /personnes ───────────────────────────
// Créer une nouvelle personne
app.post('/personnes', (req, res) => {
  const { nom, adresse } = req.body;

  // Validation : le nom est obligatoire
  if (!nom || nom.trim() === '') {
    return res.status(400).json({ erreur: 'Le champ "nom" est obligatoire.' });
  }

  db.run(
    'INSERT INTO personnes (nom, adresse) VALUES (?, ?)',
    [nom.trim(), adresse || null],
    function (err) {
      if (err) {
        return res.status(400).json({ erreur: err.message });
      }
      res.status(201).json({
        message : 'success',
        data    : { id: this.lastID, nom, adresse: adresse || null },
      });
    }
  );
});

// ── PUT /personnes/:id ────────────────────────
// Mettre à jour une personne existante
app.put('/personnes/:id', (req, res) => {
  const id = req.params.id;
  const { nom, adresse } = req.body;

  if (!Number.isInteger(Number(id))) {
    return res.status(400).json({ erreur: 'L\'ID doit être un entier.' });
  }
  if (!nom || nom.trim() === '') {
    return res.status(400).json({ erreur: 'Le champ "nom" est obligatoire.' });
  }

  db.run(
    'UPDATE personnes SET nom = ?, adresse = ? WHERE id = ?',
    [nom.trim(), adresse || null, id],
    function (err) {
      if (err) {
        return res.status(400).json({ erreur: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ erreur: `Personne avec l'ID ${id} introuvable.` });
      }
      res.json({ message: 'success', data: { id: Number(id), nom, adresse: adresse || null } });
    }
  );
});

// ── DELETE /personnes/:id ─────────────────────
// Supprimer une personne
app.delete('/personnes/:id', (req, res) => {
  const id = req.params.id;

  if (!Number.isInteger(Number(id))) {
    return res.status(400).json({ erreur: 'L\'ID doit être un entier.' });
  }

  db.run('DELETE FROM personnes WHERE id = ?', [id], function (err) {
    if (err) {
      return res.status(400).json({ erreur: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ erreur: `Personne avec l'ID ${id} introuvable.` });
    }
    res.json({ message: 'success', info: `Personne ID ${id} supprimée.` });
  });
});

// ─────────────────────────────────────────────
// DÉMARRAGE DU SERVEUR
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📄 Documentation : http://localhost:${PORT}/api-docs  (si Swagger activé)`);
});