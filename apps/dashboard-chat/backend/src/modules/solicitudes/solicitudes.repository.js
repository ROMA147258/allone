// modules/solicitudes/solicitudes.repository.js
const fs = require('fs');
const { DATA_FILE, DATA_DIR } = require('../../core/config/env');
const BloomFilter = require('../../infrastructure/cache/BloomFilter');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const idBloomFilter = new BloomFilter(25000, 0.001);

function getAll() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (e) {}
  return [];
}

function saveAll(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
  actualizarBloom(items);
}

function actualizarBloom(items) {
  idBloomFilter.clear();
  if (Array.isArray(items)) {
    items.forEach(s => {
      if (s.id) idBloomFilter.add(String(s.id));
      if (s.contacto) idBloomFilter.add(String(s.contacto));
    });
  }
}

// Inicializar Bloom en arranque
actualizarBloom(getAll());

module.exports = {
  getAll,
  saveAll,
  actualizarBloom,
  bloomFilter: idBloomFilter
};
