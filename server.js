const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { buildBat } = require('./buildBat');

const app = express();
app.use(cors());
app.use(express.json());

function generateExe(items, publicMode) {
  const batContent = buildBat(items, { publicMode });
  const batBase64 = Buffer.from(batContent, 'utf-8').toString('base64');

  const template = fs.readFileSync(path.join(__dirname, 'RIF-Runner-Template.exe'));
  const marker = Buffer.from('\n--RIF-INSTALLER-PAYLOAD-V1--\n', 'ascii');
  return Buffer.concat([template, marker, Buffer.from(batBase64, 'ascii')]);
}

app.post('/api/generate-exe', (req, res) => {
  try {
    const payload = generateExe(req.body.items || [], true);
    res.setHeader('Content-Disposition', 'attachment; filename="RIF-Installer.exe"');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(payload);
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la génération du fichier RIF.' });
  }
});

app.post('/api/generate-exe-technicien', (req, res) => {
  try {
    const payload = generateExe(req.body.items || [], false);
    res.setHeader('Content-Disposition', 'attachment; filename="RIF-Installer-Tech.exe"');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(payload);
  } catch (err) {
    res.status(500).json({ error: 'Erreur lors de la génération du fichier RIF.' });
  }
});

app.get('/', (req, res) => res.send('RIF Installer API - OK'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`RIF Installer API démarrée sur le port ${PORT}`));
