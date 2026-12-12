
(function () {
  "use strict";

  const DAILY_TIPS = [
    "Drink a glass of water after waking up.",
    "Include colorful vegetables in your meals.",
    "Take a short walk after sitting for a long time.",
    "Try to maintain a regular sleep schedule.",
    "Take short breaks during long study or work sessions.",
    "Eat slowly and pay attention to your hunger signals.",
    "Spend a few minutes relaxing and breathing deeply.",
    "Choose whole grains and fiber-rich foods regularly.",
    "Include some movement in your daily routine.",
    "Limit sugary drinks and choose water more often."
  ];

  const responses = [
    {
      keywords: ["nutrition", "balanced diet", "healthy food", "eating", "meal", "diet"],
      title: "🥗 Healthy Nutrition",
      sections: [
        "A balanced diet helps provide the energy and nutrients your body needs.",
        "**Healthy eating suggestions:**",
        "- Include vegetables and fruits in your meals.",
        "- Choose whole grains such as oats, brown rice and whole-wheat bread.",
        "- Include protein sources such as beans, lentils, eggs, tofu or fish.",
        "- Choose healthy fats from nuts, seeds and olive oil.",
        "- Limit highly processed foods and excess added sugar."
      ],
      tip: "Try adding one extra serving of vegetables or fruit to your next meal.",
      suggestions: ["Healthy breakfast ideas", "How can I eat more protein?", "Foods rich in fiber"]
    },
    {
      keywords: ["water", "hydration", "drink", "thirst"],
      title: "💧 Hydration Awareness",
      sections: [
        "Water supports normal body functions, temperature regulation and digestion.",
        "**Helpful hydration habits:**",
        "- Keep a water bottle nearby.",
        "- Drink water regularly throughout the day.",
        "- Drink more when you are sweating or exercising.",
        "- Eat water-rich foods such as cucumber, watermelon and oranges.",
        "- Pay attention to thirst and your individual needs."
      ],
      tip: "Keep a reusable water bottle on your desk as a reminder.",
      suggestions: ["Signs of dehydration", "Water-rich foods", "Hydration during exercise"]
    },
    {
      keywords: ["sleep", "insomnia", "sleeping", "tired", "rest"],
      title: "😴 Better Sleep Habits",
      sections: [
        "Quality sleep supports physical health, memory, mood and concentration.",
        "**Try these habits:**",
        "- Maintain a consistent bedtime and wake-up time.",
        "- Keep your bedroom quiet, dark and comfortable.",
        "- Reduce screen use before bedtime.",
        "- Avoid heavy meals and caffeine close to bedtime.",
        "- Create a relaxing bedtime routine."
      ],
      tip: "Choose a consistent bedtime and start winding down before it.",
      suggestions: ["How many hours should I sleep?", "Relaxing bedtime routine", "Improve morning energy"]
    },
    {
      keywords: ["exercise", "fitness", "workout", "walking", "physical activity", "gym"],
      title: "🏃 Physical Activity",
      sections: [
        "Regular physical activity supports heart health, strength, mobility and mood.",
        "**Beginner-friendly activities:**",
        "- Walking at a comfortable pace.",
        "- Gentle stretching.",
        "- Cycling or swimming.",
        "- Simple bodyweight exercises.",
        "- Taking movement breaks during work or study."
      ],
      tip: "Start with a short walk and gradually increase activity as comfortable.",
      suggestions: ["Beginner exercise plan", "Desk stretches", "Benefits of walking"]
    },
    {
      keywords: ["stress", "anxiety", "relax", "mental health", "tension"],
      title: "🧘 Stress Management",
      sections: [
        "Stress management can support emotional wellbeing and everyday functioning.",
        "**Helpful strategies:**",
        "- Practice slow, comfortable breathing.",
        "- Take regular breaks.",
        "- Spend time outdoors.",
        "- Talk with someone you trust.",
        "- Maintain a balanced routine.",
        "- Make time for activities you enjoy."
      ],
      tip: "Take a short break and try a few slow, comfortable breaths.",
      suggestions: ["Breathing exercise", "How to relax after work", "Healthy daily routine"]
    },
    {
      keywords: ["habit", "routine", "healthy lifestyle", "healthy life"],
      title: "🌱 Healthy Daily Habits",
      sections: [
        "Small, consistent habits can support long-term wellbeing.",
        "**Build a healthy routine:**",
        "- Eat balanced meals.",
        "- Stay hydrated.",
        "- Move your body regularly.",
        "- Get adequate sleep.",
        "- Manage stress.",
        "- Maintain social connections."
      ],
      tip: "Choose one small habit and practice it consistently this week.",
      suggestions: ["Morning routine", "Healthy food tips", "Daily exercise ideas"]
    },
    {
      keywords: ["fiber", "protein"],
      title: "🥜 Protein and Fiber",
      sections: [
        "**Protein sources:**",
        "- Lentils, beans and chickpeas.",
        "- Eggs, fish and poultry.",
        "- Tofu, nuts and plain yogurt.",
        "**Fiber sources:**",
        "- Fruits and vegetables.",
        "- Oats and whole grains.",
        "- Beans, peas and seeds.",
        "Eating a variety of these foods can support a balanced diet."
      ],
      tip: "Add beans, lentils or another protein source to a meal today.",
      suggestions: ["High-fiber breakfast", "Plant protein sources", "Balanced lunch ideas"]
    },
    {
      keywords: ["hello", "hi", "hey", "good morning", "good evening"],
      title: "Hello! Welcome to AuraWell 🌿",
      sections: [
        "I'm your Healthy Lifestyle Awareness Assistant.",
        "I can help you learn about:",
        "- Balanced nutrition",
        "- Hydration and healthy eating",
        "- Exercise and physical activity",
        "- Sleep and relaxation",
        "- Stress management and daily habits",
        "What would you like to learn about today?"
      ],
      tip: "Start with one small healthy choice today.",
      suggestions: ["How can I eat a balanced diet?", "How much water should I drink?", "How can I sleep better?"]
    }
  ];

  function getResponse(userText) {
    const text = String(userText || "").toLowerCase();

    const match = responses.find(item =>
      item.keywords.some(keyword => text.includes(keyword))
    );

    if (match) {
      return {
        isSafetyAlert: false,
        title: match.title,
        sections: match.sections,
        tip: match.tip,
        suggestions: match.suggestions
      };
    }

    return {
      isSafetyAlert: false,
      title: "🌿 Let's explore your wellness question",
      sections: [
        "I can help with general healthy lifestyle education.",
        "Try asking me about:",
        "- Nutrition and balanced meals.",
        "- Hydration and drinking water.",
        "- Exercise and fitness.",
        "- Sleep habits.",
        "- Stress management.",
        "- Everyday healthy routines."
      ],
      tip: "Ask a specific question about one of these wellness topics.",
      suggestions: [
        "How can I improve my diet?",
        "Give me a beginner exercise routine",
        "How can I manage stress?"
      ]
    };
  }

  function checkSafetyGuardrails(userText) {
    const text = String(userText || "").toLowerCase();

    const emergencyTerms = [
      "chest pain", "can't breathe", "cannot breathe",
      "difficulty breathing", "severe bleeding",
      "unconscious", "overdose"
    ];

    if (emergencyTerms.some(term => text.includes(term))) {
      return {
        isSafetyAlert: true,
        title: "⚠️ Urgent Medical Attention",
        sections: [
          "Your message may describe a medical emergency.",
          "**Please seek emergency medical assistance immediately.**",
          "Contact your local emergency service or go to the nearest emergency department.",
          "Do not rely on this chatbot for emergency diagnosis or treatment."
        ],
        suggestions: []
      };
    }

    const medicalTerms = [
      "diagnose", "diagnosis", "prescribe",
      "medication dosage", "medicine dosage",
      "blood test result", "lab result"
    ];

    if (medicalTerms.some(term => text.includes(term))) {
      return {
        isSafetyAlert: true,
        title: "ℹ️ Medical Advice Notice",
        sections: [
          "I can provide general health education, but I cannot diagnose medical conditions, interpret personal test results or prescribe medication.",
          "Please discuss your concern with a licensed healthcare professional."
        ],
        suggestions: [
          "General healthy eating tips",
          "Healthy sleep habits",
          "Stress management ideas"
        ]
      };
    }

    return null;
  }

  window.WellnessKB = {
    DAILY_TIPS,
    getResponse,
    checkSafetyGuardrails
  };

})();
