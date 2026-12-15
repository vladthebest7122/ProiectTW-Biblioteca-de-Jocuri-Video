-- Schema GameVault, Etapele 10-11 (+ bara de progres, rating, recenzie, profil, prieteni și chat)
-- Rulează automat la prima pornire a containerului de MariaDB
-- (montat în /docker-entrypoint-initdb.d prin docker-compose.yml)
-- Tabela entității este "jocuri"; users și categorii (genurile) rămân ca în ghid.

-- Fără această linie, diacriticele se pot salva greșit
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS gamevault
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE gamevault;

DROP TABLE IF EXISTS mesaje;
DROP TABLE IF EXISTS prietenii;
DROP TABLE IF EXISTS jocuri;
DROP TABLE IF EXISTS categorii;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  -- profilul: nickname, biografie, poză (cale sub /uploads), culoarea profilului,
  -- jocul din vitrină (verificat în backend că e al utilizatorului) și vizibilitatea
  nickname VARCHAR(32) NULL,
  bio VARCHAR(500) NULL,
  avatar VARCHAR(255) NULL,
  culoare_profil VARCHAR(20) NOT NULL DEFAULT 'violet',
  joc_vitrina_id INT UNSIGNED NULL,
  profil_public BOOLEAN NOT NULL DEFAULT TRUE,
  -- codul unic pentru adăugarea ca prieten (8 caractere, afișat ca XXXX-XXXX)
  cod_prieten CHAR(8) NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE INDEX uq_users_cod_prieten (cod_prieten)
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
  -- bara de progres (0-100); la bifarea „terminat” devine 100,
  -- iar valoarea de dinainte se păstrează în progres_anterior pentru debifare
  progres TINYINT UNSIGNED NOT NULL DEFAULT 0,
  progres_anterior TINYINT UNSIGNED NULL,
  -- rating (1-5) și recenzie, permise doar când terminat = TRUE (verificat în backend)
  nota TINYINT UNSIGNED NULL,
  recenzie VARCHAR(1000) NULL,
  platforma ENUM('pc', 'playstation', 'xbox', 'switch') NOT NULL DEFAULT 'pc',
  imagine VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_jocuri_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_jocuri_categorie
    FOREIGN KEY (categorie_id) REFERENCES categorii (id) ON DELETE SET NULL,
  INDEX idx_jocuri_user (user_id)
);

-- Prietenii și cereri de prietenie: un singur rând pentru o pereche de utilizatori
-- (user_mic < user_mare); expeditor_id = cine a trimis cererea
CREATE TABLE prietenii (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_mic INT UNSIGNED NOT NULL,
  user_mare INT UNSIGNED NOT NULL,
  expeditor_id INT UNSIGNED NOT NULL,
  status ENUM('in_asteptare', 'acceptata') NOT NULL DEFAULT 'in_asteptare',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  acceptata_at TIMESTAMP NULL,
  CONSTRAINT fk_prietenii_mic FOREIGN KEY (user_mic) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_prietenii_mare FOREIGN KEY (user_mare) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_prietenii_expeditor FOREIGN KEY (expeditor_id) REFERENCES users (id) ON DELETE CASCADE,
  UNIQUE KEY uq_prietenii_pereche (user_mic, user_mare),
  INDEX idx_prietenii_mare (user_mare)
);

-- Mesajele din chat (doar între prieteni, verificat în backend)
CREATE TABLE mesaje (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  expeditor_id INT UNSIGNED NOT NULL,
  destinatar_id INT UNSIGNED NOT NULL,
  text VARCHAR(1000) NOT NULL,
  citit BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mesaje_expeditor FOREIGN KEY (expeditor_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_mesaje_destinatar FOREIGN KEY (destinatar_id) REFERENCES users (id) ON DELETE CASCADE,
  INDEX idx_mesaje_conversatie (expeditor_id, destinatar_id, id),
  INDEX idx_mesaje_necitite (destinatar_id, citit)
);

-- Date inițiale
INSERT INTO categorii (nume) VALUES ('RPG'), ('Acțiune'), ('Shooter'), ('Platformer');

-- Utilizatori demo, parola pentru amândoi: parola123 (hash bcrypt, cost 10)
INSERT INTO users (id, nume, nickname, bio, culoare_profil, joc_vitrina_id, cod_prieten, email, parola_hash) VALUES
  (1, 'Ana Demo', 'AnaPlays', 'Fan de RPG-uri lungi și povești bune.', 'violet', 1, 'ANA2DEMO', 'ana@gamevault.local',
   '$2b$10$jABAhNH//k7yHwPXgj5heeHjW3Dm6sB0Hbvaw4UrdMpz.32MNDkye'),
  (2, 'Bogdan Demo', NULL, NULL, 'verde', NULL, 'BOG2DEMO', 'bogdan@gamevault.local',
   '$2b$10$jABAhNH//k7yHwPXgj5heeHjW3Dm6sB0Hbvaw4UrdMpz.32MNDkye');

-- Jocuri diferite pentru fiecare utilizator, ca separarea datelor să se vadă
INSERT INTO jocuri (user_id, categorie_id, titlu, terminat, progres, progres_anterior, nota, recenzie, platforma, imagine) VALUES
  (1, 1, 'The Witcher 3', TRUE, 100, 85, 5, 'Poveste excelentă, quest-uri secundare memorabile.', 'pc', '/witcher3.jpg'),
  (1, 2, 'God of War', FALSE, 40, NULL, NULL, NULL, 'playstation', '/godofwar.jpg'),
  (1, 3, 'Halo Infinite', FALSE, 10, NULL, NULL, NULL, 'xbox', '/halo.jpg'),
  (2, 4, 'Hollow Knight', FALSE, 65, NULL, NULL, NULL, 'switch', NULL),
  (2, NULL, 'Minecraft', TRUE, 100, NULL, 4, NULL, 'pc', NULL);

-- Ana și Bogdan sunt prieteni și au deja o conversație
INSERT INTO prietenii (user_mic, user_mare, expeditor_id, status, acceptata_at) VALUES
  (1, 2, 1, 'acceptata', CURRENT_TIMESTAMP);

INSERT INTO mesaje (expeditor_id, destinatar_id, text, citit) VALUES
  (1, 2, 'Salut! Ai terminat Hollow Knight?', TRUE),
  (2, 1, 'Încă nu, sunt pe la 65%. Tu ce joci acum?', FALSE);
