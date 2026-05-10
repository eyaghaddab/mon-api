// database.js
const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database(
  './maBaseDeDonnees.sqlite',
  sqlite3.OPEN_READWRITE | sqlite3.OPEN_CREATE,
  (err) => {
    if (err) {
      console.error('Erreur connexion DB :', err.message);
    } else {
      console.log('Connecté à la base de données SQLite.');

      // Création de la table avec la colonne adresse
      db.run(
        `CREATE TABLE IF NOT EXISTS personnes (
          id      INTEGER PRIMARY KEY AUTOINCREMENT,
          nom     TEXT    NOT NULL,
          adresse TEXT
        )`,
        (err) => {
          if (err) {
            console.error('Erreur création table :', err.message);
          } else {
            console.log('Table "personnes" prête.');

            // Insertion de données initiales
            const personnes = [
              { nom: 'Bob',     adresse: '12 rue des Lilas, Paris' },
              { nom: 'Alice',   adresse: '7 avenue de la Paix, Lyon' },
              { nom: 'Charlie', adresse: '3 boulevard du Soleil, Nice' },
            ];

            personnes.forEach(({ nom, adresse }) => {
              db.run(
                `INSERT INTO personnes (nom, adresse) VALUES (?, ?)`,
                [nom, adresse]
              );
            });
          }
        }
      );
    }
  }
);

module.exports = db;