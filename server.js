const express = require('express');
const cors = require('cors');
const path = require('path');
const symptomAnalyzer = require('./services/symptomAnalyzer');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const fs = require('fs');

// Helper to load data
const loadData = (file) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', file), 'utf8'));
  } catch (error) {
    console.error(`Error loading ${file}:`, error);
    return [];
  }
};

// Helper to write data
const writeData = (file, data) => {
  try {
    fs.writeFileSync(path.join(__dirname, 'data', file), JSON.stringify(data, null, 4));
    return true;
  } catch (error) {
    console.error(`Error writing ${file}:`, error);
    return false;
  }
};

// Existing API Routes
app.get('/api/medicines', (req, res) => {
  const medicines = loadData('medicines.json');
  const lang = req.query.lang || 'en';
  const query = (req.query.q || '').toLowerCase();

  if (!query) {
    return res.json([]);
  }

  // Filter medicines matching the query in the selected language or English
  const results = medicines.filter(med => {
    const nameInLang = med.name[lang] || med.name.en;
    const nameInEn = med.name.en;
    return nameInLang.toLowerCase().includes(query) || nameInEn.toLowerCase().includes(query);
  }).map(med => ({
    id: med.id,
    name: med.name[lang] || med.name.en,
    usage: med.usage[lang] || med.usage.en,
    dosage: med.dosage[lang] || med.dosage.en,
    sideEffects: med.sideEffects[lang] || med.sideEffects.en,
    warnings: {
      overdose: med.warnings.overdose[lang] || med.warnings.overdose.en,
      pregnancy: med.warnings.pregnancy[lang] || med.warnings.pregnancy.en
    }
  }));

  res.json(results);
});

app.get('/api/symptoms', (req, res) => {
  const symptoms = loadData('symptoms.json');
  const lang = req.query.lang || 'en';
  res.json({
    symptoms: symptoms.map(s => ({
      id: s.id,
      name: s.translations[lang] || s.name
    }))
  });
});

app.post('/api/analyze', (req, res) => {
  try {
    const symptoms = loadData('symptoms.json');
    const diseases = loadData('diseases.json');
    const { symptoms: selectedSymptoms, language } = req.body;

    if (!selectedSymptoms || selectedSymptoms.length === 0) {
      return res.status(400).json({
        error: 'Please provide at least one symptom'
      });
    }

    const result = symptomAnalyzer.analyze(selectedSymptoms, language, symptoms, diseases);
    res.json(result);
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({
      error: 'An error occurred during analysis'
    });
  }
});

app.get('/api/translations/:language', (req, res) => {
  const translations = loadData('translations.json');
  const { language } = req.params;
  res.json(translations[language] || translations.en);
});

// Serve index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🏥 Medical Assistant Server running on http://localhost:${PORT}`);
  console.log(`📱 Serving rural India with multi-language support`);
});
