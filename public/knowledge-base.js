/**
 * AuraWell — Healthy Lifestyle Awareness Knowledge Base & Intent Engine
 * Provides curated, evidence-informed general wellness education,
 * emergency/medical-boundary guardrails, and contextual follow-up suggestions.
 */

(function (global) {
  "use strict";

  const DAILY_TIPS = [
    "Pair every cup of coffee or tea with a glass of water to keep hydration effortless throughout the morning.",
    "Follow the 20-20-20 rule during screen work: every 20 minutes, look at something 20 feet away for 20 seconds.",
    "Aim to fill half your plate with colorful vegetables or fruit before adding grains and protein.",
    "A 10-minute brisk walk after meals can meaningfully support digestion and steady post-meal energy.",
    "Keep a consistent wake-up time—even on weekends—to anchor your body's natural circadian rhythm.",
    "Try 4 cycles of Box Breathing (inhale 4s, hold 4s, exhale 4s, hold 4s) whenever afternoon stress builds up.",
    "Swap one sugary drink today for sparkling water infused with lemon, cucumber, or mint.",
    "Stand up and stretch your shoulders, neck, and hips once every 45–60 minutes of desk work."
  ];

  const EMERGENCY_PATTERNS = [
    /\bchest pain\b/i,
    /\bheart attack\b/i,
    /\bcan'?t breathe\b/i,
    /\bdifficulty breathing\b/i,
    /\bshortness of breath\b/i,
    /\bsuicid(e|al)\b/i,
    /\bself[- ]harm\b/i,
    /\bhurt myself\b/i,
    /\bkill myself\b/i,
    /\bend my life\b/i,
    /\bstroke\b/i,
    /\bslurred speech\b/i,
    /\bsevere bleeding\b/i,
    /\boverdose\b/i,
    /\bunconscious\b/i,
    /\bpassed out\b/i
  ];

  const MEDICAL_BOUNDARY_PATTERNS = [
    /\bdiagnos(e|is)\b/i,
    /\bprescrib(e|ed|ing)\b/i,
    /\bdosage\b/i,
    /\bmedication\b/i,
    /\bantibiotic/i,
    /\binsulin\b/i,
    /\bblood test\b/i,
    /\blab result/i,
    /\bx-?ray\b/i,
    /\bmri\b/i,
    /\bwhat disease\b/i,
    /\bdo i have\b/i,
    /\bcure my\b/i,
    /\btreat my\b/i
  ];

  /**
   * Curated wellness topics.
   * Each entry contains weighted phrases/keywords, structured content, and follow-up chips.
   */
  const TOPICS = [
    {
      id: "greeting",
      phrases: ["hello", "hi", "hey", "good morning", "good evening", "what can you do", "help", "who are you"],
      keywords: ["start", "about", "aurawell", "capabilities", "topics"],
      title: "Welcome to AuraWell",
      sections: [
        "I am a **Healthy Lifestyle Awareness Chatbot** designed to share practical, everyday wellness education—without jargon or overwhelm.",
        "**Topics I can help you explore:**",
        "- **Nutrition & Balanced Meals** — healthy plate building, fiber, protein, and smart label reading",
        "- **Hydration** — daily fluid needs, hydration cues, and lower-sugar drink swaps",
        "- **Movement & Exercise** — weekly activity targets, beginner routines, and desk stretches",
        "- **Sleep Hygiene** — circadian rhythm habits, wind-down routines, and caffeine timing",
        "- **Stress & Mindfulness** — breathing exercises, burnout prevention, and daily balance",
        "- **Preventive Habits** — posture, eye care, and sustainable routines"
      ],
      tip: "Try clicking any topic on the left sidebar, or ask a question in your own words below.",
      suggestions: [
        "What does a balanced, healthy plate look like?",
        "How much sleep do adults need?",
        "Give me quick desk stretches for work"
      ]
    },
    {
      id: "balanced_nutrition",
      phrases: ["balanced plate", "healthy plate", "balanced diet", "healthy meal", "what should i eat", "eat healthy", "good nutrition"],
      keywords: ["nutrition", "diet", "food", "foods", "meal", "meals", "breakfast", "lunch", "dinner", "plate", "eating", "vegetables", "fruits"],
      title: "Building a Balanced, Nourishing Plate",
      sections: [
        "A simple, visual way to build everyday meals without counting every calorie is the **Healthy Plate Method**:",
        "- **1/2 Plate — Non-Starchy Vegetables & Fruit:** Aim for variety and color (leafy greens, broccoli, carrots, peppers, berries) for vitamins, minerals, and antioxidants.",
        "- **1/4 Plate — Quality Protein:** Include beans, lentils, tofu, fish, poultry, eggs, or plain yogurt to support muscle repair and steady fullness.",
        "- **1/4 Plate — Whole Grains or Starchy Foods:** Choose oats, brown rice, quinoa, whole-wheat roti/bread, or sweet potatoes for sustained energy and fiber.",
        "- **Add Healthy Fats in Moderation:** Olive oil, nuts, seeds, or avocado help absorb fat-soluble vitamins (A, D, E, K)."
      ],
      tip: "Start small: add one extra handful of vegetables or a piece of whole fruit to a meal you already enjoy today.",
      suggestions: [
        "How can I get more fiber and protein?",
        "How do I spot hidden sugars on food labels?",
        "Healthy breakfast ideas for busy mornings"
      ]
    },
    {
      id: "protein_fiber_gut",
      phrases: ["gut health", "more fiber", "more protein", "high fiber", "plant protein", "digestive health"],
      keywords: ["fiber", "protein", "gut", "digestion", "probiotic", "prebiotic", "legumes", "beans", "lentils", "oats"],
      title: "Fiber, Protein & Everyday Gut Wellness",
      sections: [
        "Combining **dietary fiber** and **adequate protein** keeps blood sugar steadier, improves satiety, and supports a thriving gut microbiome:",
        "- **Fiber Sources (aim ~25–38 g/day gradually):** Oats, chia/flax seeds, lentils, chickpeas, whole fruits with skin, and cruciferous vegetables.",
        "- **Protein Diversity:** Rotate plant and lean sources—lentils, tofu, tempeh, Greek yogurt, eggs, fish, and poultry.",
        "- **Fermented & Prebiotic Foods:** Yogurt with live cultures, kefir, kimchi, onions, garlic, and bananas nourish beneficial gut bacteria.",
        "- **Increase Fiber Gradually:** Add fiber slowly over 1–2 weeks and pair it with extra water to avoid bloating."
      ],
      tip: "Sprinkling 1 tablespoon of chia or ground flaxseed onto oatmeal or yogurt adds both fiber and omega-3 fats in seconds.",
      suggestions: [
        "How much water should I drink with a high-fiber diet?",
        "What does a balanced, healthy plate look like?",
        "Tips for reading nutrition labels"
      ]
    },
    {
      id: "sugar_labels",
      phrases: ["hidden sugar", "added sugar", "nutrition label", "food label", "ultra processed", "junk food", "sweet tooth"],
      keywords: ["sugar", "sugars", "label", "labels", "processed", "snacks", "soda", "sodium", "salt", "ingredients"],
      title: "Smart Label Reading & Reducing Added Sugar",
      sections: [
        "You don't need to eliminate treats completely—focus on awareness of **added sugars** and **ultra-processed** everyday staples:",
        "- **Check 'Added Sugars' on the Nutrition Facts:** Many guidelines suggest keeping added sugars under ~10% of daily calories (roughly 25–36 g/day for most adults).",
        "- **Scan the First 3 Ingredients:** Ingredients are listed by weight. Watch for syrups, cane juice, dextrose, or refined flour right at the top.",
        "- **Watch Liquid Calories:** Flavored coffees, sodas, energy drinks, and packaged juices often deliver large amounts of sugar without fullness.",
        "- **Satisfy Cravings Naturally:** Pair dark chocolate with berries, or cinnamon with sliced apples and nut butter."
      ],
      tip: "Check one item in your pantry today—like breakfast cereal, yogurt, or pasta sauce—just to compare the Added Sugars line.",
      suggestions: [
        "Healthy alternatives to sugary drinks",
        "What does a balanced, healthy plate look like?",
        "Healthy snack ideas for afternoon energy"
      ]
    },
    {
      id: "hydration",
      phrases: ["how much water", "stay hydrated", "drink water", "dehydration", "healthy drinks", "electrolytes"],
      keywords: ["water", "hydration", "hydrated", "dehydrated", "drink", "drinks", "fluids", "thirst", "cups", "urine"],
      title: "Daily Hydration & Smart Fluid Habits",
      sections: [
        "Water supports temperature regulation, joint lubrication, concentration, and digestion. Total fluid needs vary by body size, climate, and activity:",
        "- **General Reference:** Many health bodies suggest roughly **2.7 L (11.5 cups)** of total fluids/day for women and **3.7 L (15.5 cups)** for men—including fluids from water, tea, and water-rich foods (~20% comes from food).",
        "- **A Simple Cue:** Pale straw-colored urine usually signals good hydration; dark yellow often means you need more fluids.",
        "- **When You Need More:** Hot weather, exercise, fever, or high-altitude travel increase fluid and electrolyte needs.",
        "- **Flavor Without Sugar:** Infuse water with lemon, cucumber, berries, mint, or choose unsweetened herbal tea."
      ],
      tip: "Use the Daily Hydration tracker in the left sidebar! Keeping a reusable bottle within arm's reach makes sipping automatic.",
      suggestions: [
        "I weigh 70 kg, how much water should I drink?",
        "What about coffee and caffeine?",
        "Healthy morning routine ideas"
      ]
    },
    {
      id: "exercise_guidelines",
      phrases: ["how much exercise", "physical activity", "start working out", "weekly workout", "cardio guidelines", "beginner fitness"],
      keywords: ["exercise", "workout", "workouts", "fitness", "cardio", "aerobic", "walking", "running", "cycling", "swimming", "active", "gym"],
      title: "Physical Activity Guidelines & Starting Safely",
      sections: [
        "The World Health Organization (WHO) and CDC recommend a balanced mix of aerobic and muscle-strengthening movement for adults:",
        "- **Aerobic Activity:** **150–300 minutes/week** of moderate-intensity movement (brisk walking, cycling, dancing, swimming) OR **75–150 minutes/week** of vigorous activity.",
        "- **Strength Training:** **2 or more days/week** targeting major muscle groups (bodyweight squats, push-ups, resistance bands, or weights).",
        "- **The 'Talk Test':** Moderate intensity means you can talk in full sentences, but you couldn't comfortably sing.",
        "- **Start Where You Are:** Even 10-minute movement snacks count! Consistency beats intensity when building a lasting habit."
      ],
      tip: "Pick a low-friction start: a 15-minute brisk walk 3 days this week after lunch or dinner.",
      suggestions: [
        "Give me quick desk stretches for work",
        "How do I move more with a desk job?",
        "How does exercise affect sleep?"
      ]
    },
    {
      id: "strength_flexibility",
      phrases: ["desk stretches", "stretch at work", "strength training", "muscle strength", "flexibility", "mobility"],
      keywords: ["stretch", "stretches", "stretching", "strength", "mobility", "flexibility", "stiff", "yoga", "squats", "bands"],
      title: "Strength, Mobility & Quick Desk Stretches",
      sections: [
        "Pairing **resistance training** with gentle **daily mobility** protects joints, bone density, and posture:",
        "- **Neck & Shoulder Release:** Roll shoulders backward 10 times; gently tilt ear toward shoulder for 20 seconds per side.",
        "- **Chest Opener:** Clasp hands behind your back (or rest hands on hips) and draw shoulder blades together for 20–30 seconds.",
        "- **Seated Spinal Twist:** Sit tall, place right hand on left knee, and gently rotate your torso for 20 seconds each side.",
        "- **Beginner Strength Circuit (2x/week):** 10 bodyweight squats (or sit-to-stands), 8–10 wall or incline push-ups, 20-second plank, and 10 glute bridges."
      ],
      tip: "Set a gentle timer every 50 minutes to stand up, roll your shoulders, and take 3 deep breaths.",
      suggestions: [
        "Tell me about posture and eye care at a computer",
        "How much weekly exercise do adults need?",
        "How to manage back stiffness from sitting"
      ]
    },
    {
      id: "sedentary_neat",
      phrases: ["sitting all day", "desk job", "move more", "sedentary", "daily steps", "non exercise"],
      keywords: ["sitting", "sedentary", "steps", "neat", "walk", "walking", "stairs", "desk", "standing"],
      title: "Breaking Up Sitting Time & Boosting Daily Movement (NEAT)",
      sections: [
        "Even if you exercise for 30 minutes, sitting uninterrupted for 8–10 hours can leave you stiff and sluggish. **NEAT** (Non-Exercise Activity Thermogenesis) covers all everyday movement outside formal workouts:",
        "- **Micro-Breaks:** Stand or pace for 2–3 minutes every hour—during phone calls or while refilling water.",
        "- **Step Stacking:** Take stairs for 1–2 floors, park slightly farther away, or take a 10-minute walk after meals.",
        "- **Realistic Step Goals:** Research shows health benefits begin rising meaningfully around **6,000–8,000+ steps/day** for many adults—start by adding 1,000 steps to your current average."
      ],
      tip: "Try pairing an existing habit with movement: pace gently while listening to voice notes or waiting for water to boil.",
      suggestions: [
        "Give me quick desk stretches for work",
        "Ergonomics and 20-20-20 eye care tips",
        "How much weekly exercise do adults need?"
      ]
    },
    {
      id: "sleep_hygiene",
      phrases: ["sleep hygiene", "better sleep", "how much sleep", "restful sleep", "sleep schedule", "deep sleep"],
      keywords: ["sleep", "sleeping", "bedtime", "insomnia", "tired", "fatigue", "circadian", "nap", "naps", "melatonin"],
      title: "Sleep Hygiene & Restorative Sleep Habits",
      sections: [
        "Most adults thrive on **7–9 hours of quality sleep** per night. Consistent habits signal your brain when it is time to power down:",
        "- **Anchor Your Wake Time:** Waking up within the same 30–60 minute window daily strengthens your circadian rhythm.",
        "- **Morning Light, Evening Dim:** Get 10–15 minutes of outdoor daylight soon after waking, and dim bright overhead lights 60–90 minutes before bed.",
        "- **Cool, Dark, Quiet Room:** Many people sleep best in a slightly cool bedroom (around 18–20 °C / 65–68 °F).",
        "- **30–60 Minute Wind-Down:** Swap intense work or doomscrolling for light reading, stretching, or calm music."
      ],
      tip: "If you wake up and can't fall back asleep after ~20 minutes, step out of bed briefly for a calm, dim-lit activity until sleepy.",
      suggestions: [
        "When should I stop drinking caffeine?",
        "Screens and blue light before bed",
        "Try a calming breathing exercise"
      ]
    },
    {
      id: "caffeine_screens",
      phrases: ["fall asleep", "caffeine cutoff", "coffee before bed", "blue light", "screens before bed", "cant sleep"],
      keywords: ["caffeine", "coffee", "tea", "screen", "screens", "phone", "energy", "afternoon", "slump"],
      title: "Caffeine Timing, Screens & Steady Daytime Energy",
      sections: [
        "Afternoon fatigue and restless nights often connect back to **caffeine timing** and **evening screen stimulation**:",
        "- **Caffeine Cutoff (8–10 Hours Before Bed):** Caffeine has a half-life of roughly 5–6 hours, meaning a 4 PM coffee can still affect deep sleep architecture at midnight.",
        "- **Delay Morning Coffee Slightly:** Hydrating with water first and waiting 60–90 minutes after waking can reduce mid-afternoon crashes for many people.",
        "- **Manage Evening Screens:** Emotional stimulation from notifications and feeds keeps your brain alert just as much as blue light—enable Night Shift/warm mode and park your phone outside reach."
      ],
      tip: "Try switching to decaf or herbal tea (like chamomile or peppermint) after 2:00 PM for 5 days and notice how your sleep feels.",
      suggestions: [
        "What are the best sleep hygiene habits?",
        "How can I boost afternoon energy naturally?",
        "Healthy morning and evening routines"
      ]
    },
    {
      id: "stress_breathing",
      phrases: ["manage stress", "reduce stress", "feeling stressed", "stress relief", "breathing exercise", "calm down", "relaxation"],
      keywords: ["stress", "stressed", "anxiety", "anxious", "overwhelmed", "breathe", "breathing", "mindfulness", "meditation", "calm"],
      title: "Stress Management & Calming Techniques",
      sections: [
        "Short-term stress is normal, but chronic unrelieved stress strains sleep, mood, immunity, and digestion. Practical micro-tools help reset your nervous system:",
        "- **Box Breathing (4-4-4-4):** Inhale 4s, hold 4s, exhale 4s, hold 4s—repeat 4 times to slow heart rate.",
        "- **Physiological Sigh:** Take two quick inhales through the nose (one deep, one top-off) followed by a long slow exhale through the mouth.",
        "- **5-4-3-2-1 Grounding:** Notice 5 things you see, 4 you feel, 3 you hear, 2 you smell, and 1 you taste to step out of racing thoughts.",
        "- **Move Stress Through the Body:** A brisk 10-minute walk outdoors helps metabolize stress hormones."
      ],
      tip: "You don't need an hour of meditation—even 60 seconds of slow, extended exhales signals safety to your nervous system.",
      actionButton: {
        type: "breathing",
        label: "🌬️ Start 1-Minute Guided Box Breathing"
      },
      suggestions: [
        "Signs of burnout and how to recover",
        "How stress affects sleep",
        "Simple mindfulness habits for busy days"
      ]
    },
    {
      id: "burnout_mental",
      phrases: ["burnout", "mental wellness", "work life balance", "feeling exhausted", "emotional health", "social connection"],
      keywords: ["burnout", "mental", "mood", "lonely", "loneliness", "boundaries", "rest", "journaling", "gratitude"],
      title: "Preventing Burnout & Nurturing Mental Wellness",
      sections: [
        "Mental wellness is shaped as much by **rest, boundaries, and connection** as by productivity:",
        "- **Watch Early Burnout Signals:** Persistent cynicism, emotional numbness, irritability, or feeling tired even after sleeping.",
        "- **Protect Micro-Boundaries:** Define a clear 'shutdown ritual' at the end of work or study so your brain knows when the day is done.",
        "- **Social Connection:** Even a brief genuine chat with a friend, family member, or neighbor buffers against stress.",
        "- **Seek Support Early:** Talking with a counselor, therapist, or trusted healthcare provider is a proactive strength—not a last resort."
      ],
      tip: "Schedule one guilt-free 20-minute block today for something purely restorative—no multitasking allowed.",
      suggestions: [
        "Try a 1-minute breathing exercise",
        "Healthy evening wind-down routine",
        "How to improve sleep quality"
      ]
    },
    {
      id: "ergonomics_eyes",
      phrases: ["eye strain", "20 20 20", "good posture", "ergonomics", "neck pain", "screen fatigue"],
      keywords: ["posture", "ergonomic", "ergonomics", "eyes", "eye", "vision", "monitor", "chair", "neck", "back"],
      title: "Desk Ergonomics, Posture & Eye Care",
      sections: [
        "Small workspace adjustments prevent neck strain, headaches, and digital eye fatigue:",
        "- **20-20-20 Eye Rule:** Every **20 minutes**, look at an object **20 feet away** for **20 seconds**—and remember to blink fully.",
        "- **Monitor Height:** Position the top third of your screen at or slightly below eye level, roughly an arm's length away.",
        "- **Neutral Seated Posture:** Feet flat on the floor (or footrest), knees near 90°, shoulders relaxed—not hunched toward your ears.",
        "- **Motion Is Lotion:** Even 'perfect' posture gets tiring if static; shift positions and stand briefly every 45–60 minutes."
      ],
      tip: "Raise your laptop on a couple of sturdy books and use an external keyboard if possible—it instantly saves your neck.",
      suggestions: [
        "Give me quick desk stretches for work",
        "How do I break up sitting all day?",
        "Evening habits to unwind from screens"
      ]
    },
    {
      id: "routines",
      phrases: ["morning routine", "evening routine", "daily routine", "healthy habits", "build habits", "stay consistent"],
      keywords: ["routine", "routines", "habit", "habits", "morning", "evening", "consistent", "consistency", "schedule"],
      title: "Designing Sustainable Morning & Evening Routines",
      sections: [
        "The best routine is one you can keep on your **busiest days**, not just ideal ones:",
        "- **Simple Morning Anchor (10–15 min):** Drink a glass of water -> get natural daylight -> 3–5 minutes of stretching or walking -> nourishing breakfast.",
        "- **Simple Evening Anchor (20–30 min):** Dim lights -> prep clothes/water for tomorrow -> jot down tomorrow's top 2 priorities (clears mental clutter) -> calm screen-free wind-down.",
        "- **Habit Stacking:** Attach a new small habit onto an automatic one (e.g., *'After I brush my teeth, I will drink one glass of water'*)."
      ],
      tip: "Aim for 'never miss twice' rather than perfection—missing one day is human; resuming the next day builds the habit.",
      suggestions: [
        "Healthy breakfast and balanced plate ideas",
        "Sleep hygiene tips for better rest",
        "How much exercise per week?"
      ]
    },
    {
      id: "weight_metabolism",
      phrases: ["healthy weight", "lose weight", "weight management", "metabolism", "crash diet", "portion control"],
      keywords: ["weight", "calories", "calorie", "metabolism", "portion", "portions", "fat", "belly", "diet"],
      title: "Sustainable Weight & Metabolic Wellness",
      sections: [
        "Extreme crash diets often trigger fatigue, muscle loss, and rebound weight gain. Sustainable metabolic health focuses on steady habits:",
        "- **Prioritize Protein & Fiber:** They promote fullness and protect lean muscle mass.",
        "- **Mindful Eating Pace:** Eating without distractions and pausing halfway helps your brain register fullness cues (~15–20 minutes).",
        "- **Strength + Daily Steps:** Preserving muscle tissue and staying active throughout the day supports healthy energy expenditure.",
        "- **Sleep & Stress Matter:** Short sleep and high stress disrupt hunger hormones (ghrelin and leptin), increasing cravings for quick-energy foods."
      ],
      tip: "Instead of cutting foods out harshly, focus on adding nourishing protein, vegetables, and water first.",
      suggestions: [
        "What does a balanced, healthy plate look like?",
        "How protein and fiber support fullness",
        "Weekly physical activity guidelines"
      ]
    },
    {
      id: "preventive_immune",
      phrases: ["preventive health", "immune system", "boost immunity", "annual checkup", "sunscreen", "alcohol", "smoking"],
      keywords: ["preventive", "prevention", "immune", "immunity", "checkup", "checkups", "sunscreen", "spf", "alcohol", "smoking", "vaccines", "dental"],
      title: "Preventive Health & Immune-Supporting Habits",
      sections: [
        "Preventive care protects your long-term vitality long before symptoms appear:",
        "- **Routine Checkups & Screenings:** Stay up to date with primary care visits, blood pressure/cholesterol checks, dental cleanings, and recommended vaccinations.",
        "- **No Single 'Magic' Immune Pill:** Immunity thrives on **7–9h sleep**, regular moderate exercise, colorful whole foods, hand hygiene, and stress management.",
        "- **Sun Protection:** Use broad-spectrum SPF 30+ on exposed skin during peak UV hours.",
        "- **Limit Alcohol & Avoid Tobacco:** Reducing alcohol improves sleep quality and liver/heart health; quitting tobacco is one of the highest-impact health choices at any age."
      ],
      tip: "If it's been over a year since your last routine checkup or dental visit, put a reminder on your calendar this week.",
      suggestions: [
        "Nutrition for everyday energy",
        "Sleep hygiene habits",
        "Stress management techniques"
      ]
    }
  ];

  /**
   * Check for red-flag emergencies or medical-diagnosis requests.
   */
  function checkSafetyGuardrails(text) {
    for (const pattern of EMERGENCY_PATTERNS) {
      if (pattern.test(text)) {
        return {
          isSafetyAlert: true,
          title: "Immediate Support & Safety Notice",
          sections: [
            "It sounds like you may be describing **urgent medical symptoms or a crisis situation**. I am an educational lifestyle chatbot and cannot provide emergency or clinical care.",
            "- **Medical Emergency:** Please call your local emergency number (such as **911** in the US/Canada, **112** in Europe/India, or **999** in the UK) or go to the nearest emergency room right away.",
            "- **Mental Health Crisis:** If you are thinking of harming yourself, please reach out immediately to a local crisis helpline (such as **988** in the US/Canada, **111** in the UK, or **findahelpline.com** worldwide) or someone you trust."
          ],
          tip: "You do not have to handle urgent symptoms alone—please connect with emergency or crisis professionals right now.",
          suggestions: []
        };
      }
    }

    for (const pattern of MEDICAL_BOUNDARY_PATTERNS) {
      if (pattern.test(text)) {
        return {
          isSafetyAlert: true,
          title: "General Wellness Scope — Consult a Clinician",
          sections: [
            "I share **general healthy lifestyle education** only, so I cannot diagnose conditions, interpret lab tests, or recommend/adjust medications or dosages.",
            "**Helpful next steps you can take:**",
            "- Share your specific symptoms, test results, and medication list with a licensed doctor or pharmacist.",
            "- Write down your top 2–3 questions ahead of your appointment so nothing is missed.",
            "- If you'd like, I *can* share general wellness information about sleep, balanced nutrition, gentle movement, or stress management."
          ],
          tip: "When in doubt about symptoms or prescriptions, a qualified clinician who knows your medical history is always the safest guide.",
          suggestions: [
            "What does a balanced, healthy plate look like?",
            "What are good sleep hygiene habits?",
            "How can I manage daily stress?"
          ]
        };
      }
    }

    return null;
  }

  /**
   * Optional smart hydration calculator when user supplies weight in kg or lbs.
   */
  function checkHydrationCalculator(text) {
    const mentionsWater = /\b(water|hydrat|fluid|drink)\b/i.test(text);
    if (!mentionsWater) return null;

    const kgMatch = text.match(/(\d{2,3}(?:\.\d+)?)\s*(?:kg|kilograms?)\b/i);
    const lbMatch = text.match(/(\d{2,3}(?:\.\d+)?)\s*(?:lbs?|pounds?)\b/i);

    if (!kgMatch && !lbMatch) return null;

    let weightKg = 0;
    let displayWeight = "";
    if (kgMatch) {
      weightKg = parseFloat(kgMatch[1]);
      displayWeight = `${weightKg} kg`;
    } else if (lbMatch) {
      const lbs = parseFloat(lbMatch[1]);
      weightKg = lbs * 0.453592;
      displayWeight = `${lbs} lbs (~${Math.round(weightKg)} kg)`;
    }

    if (weightKg < 25 || weightKg > 250) return null;

    // General educational estimate: ~30–35 mL per kg total fluids (including water-rich foods)
    const minLiters = (weightKg * 0.03).toFixed(1);
    const maxLiters = (weightKg * 0.035).toFixed(1);
    const cupsLow = Math.round((minLiters * 1000) / 240);
    const cupsHigh = Math.round((maxLiters * 1000) / 240);

    return {
      isSafetyAlert: false,
      title: `General Fluid Estimate for ${displayWeight}`,
      sections: [
        `A common educational rule of thumb for healthy adults is roughly **30–35 mL per kg** of body weight in total daily fluids:`,
        `- **Estimated Total Fluid Range:** **${minLiters} – ${maxLiters} liters/day** (about **${cupsLow}–${cupsHigh} standard 240 mL cups**).`,
        `- **Remember:** Around 20% of daily fluid typically comes from water-rich foods (fruits, vegetables, soups), and exercise or hot weather increases needs.`,
        `- **Important Caveat:** People with kidney, heart, or certain endocrine conditions may need specific fluid targets from their doctor.`
      ],
      tip: "Spread your intake evenly across the day rather than chugging large amounts at once.",
      suggestions: [
        "How do I tell if I'm well hydrated?",
        "Healthy alternatives to sugary drinks",
        "Daily nutrition and balanced plate tips"
      ]
    };
  }

  /**
   * Score all curated topics against user query.
   */
  function findBestTopic(query) {
    const normalized = query.toLowerCase().trim();
    const words = normalized.replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter(Boolean);

    let bestTopic = null;
    let bestScore = 0;

    for (const topic of TOPICS) {
      let score = 0;

      for (const phrase of topic.phrases) {
        if (normalized.includes(phrase)) {
          score += 5;
        }
      }

      for (const kw of topic.keywords) {
        if (words.includes(kw)) {
          score += 2.5;
        } else if (normalized.includes(kw) && kw.length >= 4) {
          score += 1.2;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestTopic = topic;
      }
    }

    if (bestTopic && bestScore >= 2) {
      return bestTopic;
    }

    return null;
  }

  /**
   * Main offline response resolver.
   */
  function getResponse(userText) {
    const trimmed = (userText || "").trim();
    if (!trimmed) {
      return TOPICS[0];
    }

    const safety = checkSafetyGuardrails(trimmed);
    if (safety) return safety;

    const hydrationCalc = checkHydrationCalculator(trimmed);
    if (hydrationCalc) return hydrationCalc;

    const matched = findBestTopic(trimmed);
    if (matched) return matched;

    return {
      isSafetyAlert: false,
      title: "Here's How I Can Help With Healthy Living",
      sections: [
        "I didn't find an exact match for that phrasing in my offline guide, but I'd love to help with any **general healthy lifestyle** topic!",
        "Try asking about:",
        "- **Nutrition:** balanced meals, protein, fiber, or reading food labels",
        "- **Hydration:** daily water estimates or smart drink swaps",
        "- **Movement:** weekly exercise targets, walking, or desk stretches",
        "- **Sleep & Energy:** sleep hygiene, caffeine timing, or routines",
        "- **Stress & Focus:** box breathing, burnout prevention, or eye/posture care"
      ],
      tip: "Tip: You can also switch to Gemini AI Mode in the top-right ⚙️ settings if you'd like open-ended wellness Q&A using your own API key.",
      suggestions: [
        "What does a balanced, healthy plate look like?",
        "How much exercise do adults need weekly?",
        "How can I sleep better and manage stress?"
      ]
    };
  }

  global.WellnessKB = {
    DAILY_TIPS,
    getResponse,
    checkSafetyGuardrails
  };
})(window);
