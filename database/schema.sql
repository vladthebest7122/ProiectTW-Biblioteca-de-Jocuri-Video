-- Schema GameVault, Etapele 10-11
-- Rulează automat la prima pornire a containerului de MariaDB
-- (montat în /docker-entrypoint-initdb.d prin docker-compose.yml)
-- Tabela entității este "jocuri"; users și categorii (genurile) rămân ca în ghid.

-- Fără această linie, diacriticele se pot salva greșit
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS gamevault
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE gamevault;

DROP TABLE IF EXISTS jocuri;
DROP TABLE IF EXISTS categorii;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Genurile jocurilor (RPG, Acțiune etc.), comune pentru toți utilizatorii
CREATE TABLE categorii (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE jocuri (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  categorie_id INT UNSIGNED NULL,
  titlu VARCHAR(100) NOT NULL,
  terminat BOOLEAN NOT NULL DEFAULT FALSE,
  platforma ENUM('pc', 'playstation', 'xbox', 'switch') NOT NULL DEFAULT 'pc',
  imagine VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_jocuri_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_jocuri_categorie
    FOREIGN KEY (categorie_id) REFERENCES categorii (id) ON DELETE SET NULL,
  INDEX idx_jocuri_user (user_id)
);

-- Date inițiale
INSERT INTO categorii (nume) VALUES ('RPG'), ('Acțiune'), ('Shooter'), ('Platformer');

-- Utilizatori demo, parola pentru amândoi: parola123 (hash bcrypt, cost 10)
INSERT INTO users (id, nume, email, parola_hash) VALUES
  (1, 'Ana Demo', 'ana@gamevault.local',
   '$2b$10$jABAhNH//k7yHwPXgj5heeHjW3Dm6sB0Hbvaw4UrdMpz.32MNDkye'),
  (2, 'Bogdan Demo', 'bogdan@gamevault.local',
   '$2b$10$jABAhNH//k7yHwPXgj5heeHjW3Dm6sB0Hbvaw4UrdMpz.32MNDkye');

-- Jocuri diferite pentru fiecare utilizator, ca separarea datelor să se vadă
INSERT INTO jocuri (user_id, categorie_id, titlu, terminat, platforma, imagine) VALUES
  (1, 1, 'The Witcher 3', TRUE, 'pc', '/witcher3.jpg'),
  (1, 2, 'God of War', FALSE, 'playstation', '/godofwar.jpg'),
  (1, 3, 'Halo Infinite', FALSE, 'xbox', '/halo.jpg'),
  (2, 4, 'Hollow Knight', FALSE, 'switch', NULL),
  (2, NULL, 'Minecraft', TRUE, 'pc', NULL);
