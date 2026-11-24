/**
 * Symptom Analyzer Service
 * Analyzes user symptoms and matches them with possible diseases
 */

class SymptomAnalyzer {
    analyze(userSymptoms, language, symptomsDb, diseasesDb) {
        const matches = [];

        // Find matching diseases
        diseasesDb.forEach(disease => {
            const matchCount = disease.symptoms.filter(s =>
                userSymptoms.includes(s)
            ).length;

            if (matchCount > 0) {
                const confidence = (matchCount / disease.symptoms.length) * 100;
                matches.push({
                    disease,
                    matchCount,
                    confidence: Math.round(confidence)
                });
            }
        });

        // Sort by match count and confidence
        matches.sort((a, b) => {
            if (b.matchCount !== a.matchCount) {
                return b.matchCount - a.matchCount;
            }
            return b.confidence - a.confidence;
        });

        // Get top 3 matches
        const topMatches = matches.slice(0, 3);

        // Calculate overall severity
        const maxSeverity = this.calculateMaxSeverity(userSymptoms, symptomsDb);

        return {
            matches: topMatches.map(m => ({
                name: m.disease.descriptions[language] ?
                    this.extractDiseaseName(m.disease, language) : m.disease.name,
                description: m.disease.descriptions[language] || m.disease.descriptions.en,
                recommendations: m.disease.recommendations[language] || m.disease.recommendations.en,
                seeDoctor: m.disease.seeDoctor[language] || m.disease.seeDoctor.en,
                confidence: m.confidence,
                severity: m.disease.severity
            })),
            overallSeverity: maxSeverity,
            disclaimer: this.getDisclaimer(language)
        };
    }

    extractDiseaseName(disease, language) {
        if (disease.names && disease.names[language]) {
            return disease.names[language];
        }
        return disease.name; // Fallback to English name
    }

    calculateMaxSeverity(userSymptoms, symptomsDb) {
        const severityLevels = { high: 3, medium: 2, low: 1 };
        let maxLevel = 0;

        userSymptoms.forEach(symptomId => {
            const symptom = symptomsDb.find(s => s.id === symptomId);
            if (symptom) {
                const level = severityLevels[symptom.severity] || 0;
                maxLevel = Math.max(maxLevel, level);
            }
        });

        if (maxLevel === 3) return 'high';
        if (maxLevel === 2) return 'medium';
        return 'low';
    }

    getDisclaimer(language) {
        const disclaimers = {
            en: "This is an AI-assisted preliminary assessment only. Please consult a qualified doctor for proper diagnosis and treatment.",
            hi: "यह केवल एक प्रारंभिक मूल्यांकन है। कृपया उचित निदान और उपचार के लिए एक योग्य डॉक्टर से परामर्श लें।",
            ta: "இது ஒரு தொடக்க மதிப்பீடு மட்டுமே. சரியான நோயறிதலுக்கும் சிகிச்சைக்கும் தகுதியான மருத்துவரை ஆலோசிக்கவும்.",
            te: "ఇది ప్రాథమిక మూల్యాంకనం మాత్రమే. సరైన రోగనిర్ధారణ మరియు చికిత్స కోసం అర్హత కలిగిన వైద్యుడిని సంప్రదించండి.",
            bn: "এটি শুধুমাত্র একটি প্রাথমিক মূল্যায়ন। সঠিক নির্ণয় এবং চিকিৎসার জন্য একজন যোগ্য ডাক্তারের সাথে পরামর্শ করুন।",
            mr: "हे फक्त एक प्राथमिक मूल्यमापन आहे. कृपया योग्य निदान आणि उपचारासाठी पात्र डॉक्टरांचा सल्ला घ्या.",
            kn: "ಇದು ಪ್ರಾಥಮಿಕ ಮೌಲ್ಯಮಾಪನ ಮಾತ್ರ. ಸರಿಯಾದ ರೋಗನಿರ್ಣಯ ಮತ್ತು ಚಿಕಿತ್ಸೆಗಾಗಿ ದಯವಿಟ್ಟು ಅರ್ಹ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ."
        };

        return disclaimers[language] || disclaimers.en;
    }
}

module.exports = new SymptomAnalyzer();
