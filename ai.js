
const fs = require('fs');
const path = require('path');

let entries = [];

function normalize(value) {
  return String(value || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[ıİ]/g, 'i')
    .replace(/[çÇ]/g, 'c')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[öÖ]/g, 'o')
    .replace(/[şŞ]/g, 's')
    .replace(/[üÜ]/g, 'u')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadKnowledge() {
  try {
    const file = path.join(__dirname, 'ai-knowledge.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));

    entries = Array.isArray(data.entries) ? data.entries : [];
    console.log('Vayfox AI bilgi sayısı:', entries.length);
  } catch (error) {
    console.error('Vayfox AI bilgi bankası yüklenemedi:', error);
    entries = [];
  }
}

function scoreQuestion(question, candidate) {
  const a = normalize(question);
  const b = normalize(candidate);

  if (!a || !b) return 0;
  if (a === b) return 100;

  const wordsA = [...new Set(a.split(' ').filter(w => w.length > 1))];
  const wordsB = [...new Set(b.split(' ').filter(w => w.length > 1))];

  if (!wordsA.length || !wordsB.length) return 0;

  let matches = 0;

  for (const word of wordsA) {
    if (wordsB.includes(word)) matches++;
  }

  const coverage = matches / wordsA.length;
  const precision = matches / wordsB.length;

  return coverage * 70 + precision * 30;
}

function askAI(question) {
  if (!String(question || '').trim()) {
    return {
      answer: 'Bir soru yazmalısın. 😊',
      category: 'Genel',
      confidence: 0
    };
  }

  let bestEntry = null;
  let bestScore = 0;

  for (const entry of entries) {
    const score = scoreQuestion(question, entry.question);

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 45) {
    return {
      answer: bestEntry.answer,
      category: bestEntry.category || 'Genel',
      confidence: Math.round(bestScore)
    };
  }

  return {
    answer:
      'Bu sorunun cevabı henüz bilgi bankamda yok. 🦊 ' +
      'Sorunu biraz daha kısa veya farklı şekilde yazmayı deneyebilirsin.',
    category: 'Bilinmiyor',
    confidence: 0
  };
}

loadKnowledge();

module.exports = {
  askAI,
  loadKnowledge
};
