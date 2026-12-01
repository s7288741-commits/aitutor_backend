"""AI Tutor Engine powered by Google Gemini (gemini-3.5-flash).

Explains why a student is confused and guides them with a 3-level hint ladder
(small nudge, concept explanation, similar worked example) and a guiding
question in English, Hinglish, Hindi, or Marathi—without ever giving away the
direct final answer.
"""

import json
import os
import re
from typing import Optional

from dotenv import load_dotenv
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

from database import get_cached_hint, save_cached_hint

load_dotenv()

MODEL_NAME = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash"
BACKUP_MODELS = [
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]
SUPPORTED_LANGUAGES = {"english", "hinglish", "hindi", "marathi"}

LANGUAGE_INSTRUCTIONS = {
    "English": "Write clearly in simple, friendly English.",
    "Hinglish": "Write in natural Hinglish (Hindi words written in English/Roman script, mixed with simple English terms).",
    "Hindi": "Write in simple, friendly Hindi using Devanagari script (keep technical terms or symbols in English where helpful).",
    "Marathi": "Write in simple, friendly Marathi using Devanagari script (keep technical terms or symbols in English where helpful).",
}

GIBBERISH_MESSAGES = {
    "English": {
        "confusion_reason": "The answer looks unclear or random rather than a real attempt.",
        "explanation": "No worries! Even a rough guess helps me see where you got stuck.",
        "hint": "Read the question once more and break it into one small step.",
        "hints": [
            "Read the question once more and break it into one small step.",
            "Focus on what each symbol or function in the question means before combining them.",
            "Try a tiny test case with different values first (for example, test the rule on 1 or 2) and apply the same pattern to your question.",
        ],
        "guiding_question": "What do you think is the very first step to solve this?",
    },
    "Hinglish": {
        "confusion_reason": "Aapka answer thoda random ya unclear lag raha hai.",
        "explanation": "Koi baat nahi! Ek chhota sa guess bhi mujhe samajhne mein help karega.",
        "hint": "Question ko ek baar phir dhyaan se padho aur pehle step par focus karo.",
        "hints": [
            "Question ko ek baar phir dhyaan se padho aur pehle step par focus karo.",
            "Question ke har symbol ya function ka matlab alag se samjho, phir unhe saath mein dekho.",
            "Pehle alag numbers se ek chhota example try karo (jaise 1 ya 2 par rule check karo), phir wahi pattern apne question par lagao.",
        ],
        "guiding_question": "Is question ko solve karne ka sabse pehla step kya lagta hai?",
    },
    "Hindi": {
        "confusion_reason": "आपका उत्तर स्पष्ट नहीं है या केवल अंदाज़न टाइप किया गया लगता है।",
        "explanation": "कोई बात नहीं! एक छोटा प्रयास भी मुझे यह समझने में मदद करेगा कि आप कहाँ अटके हैं।",
        "hint": "प्रश्न को एक बार फिर ध्यान से पढ़ें और पहले छोटे कदम पर सोचें।",
        "hints": [
            "प्रश्न को एक बार फिर ध्यान से पढ़ें और पहले छोटे कदम पर सोचें।",
            "प्रश्न में दिए गए हर चिह्न या फ़ंक्शन का अलग-अलग अर्थ समझें और फिर नियम लागू करें।",
            "पहले अलग संख्याओं (जैसे 1 या 2) पर एक छोटा उदाहरण हल करके नियम देखें, फिर वही तरीका अपने प्रश्न पर आज़माएँ।",
        ],
        "guiding_question": "आपके हिसाब से इसे हल करने का सबसे पहला कदम क्या होना चाहिए?",
    },
    "Marathi": {
        "confusion_reason": "तुमचे उत्तर अस्पष्ट किंवा यादृच्छिक वाटते आहे.",
        "explanation": "काही हरकत नाही! छोटासा अंदाज लावला तरी मला तुम्ही कुठे अडलात ते समजेल.",
        "hint": "प्रश्न पुन्हा एकदा नीट वाचा आणि पहिल्या छोट्या पायरीवर लक्ष द्या.",
        "hints": [
            "प्रश्न पुन्हा एकदा नीट वाचा आणि पहिल्या छोट्या पायरीवर लक्ष द्या.",
            "प्रश्नातील प्रत्येक चिन्ह किंवा फंक्शन काय काम करते ते वेगवेगळे समजून घ्या.",
            "आधी वेगळ्या लहान संख्या (उदा. 1 किंवा 2) घेऊन एक सोपे उदाहरण सोडवून पहा, आणि तीच पद्धत तुमच्या प्रश्नावर वापरा.",
        ],
        "guiding_question": "हा प्रश्न सोडवण्याची पहिली पायरी कोणती असेल असे तुम्हाला वाटते?",
    },
}


class TutorOutput(BaseModel):
    """Structured response returned by Gemini."""

    weak_concept: str = Field(
        description="Short 2-4 word English label naming the sub-skill inside the topic."
    )
    confusion_reason: str = Field(
        description="Why the student likely got confused based on their wrong answer."
    )
    explanation: str = Field(
        description="Simple overview of the underlying concept in the requested language."
    )
    hint_level_1: str = Field(
        description="Level 1 hint: a small, gentle nudge toward the first step without revealing the answer."
    )
    hint_level_2: str = Field(
        description="Level 2 hint: clear explanation of the concept/rule and how it works, without revealing the answer."
    )
    hint_level_3: str = Field(
        description="Level 3 hint: a SIMILAR worked example using completely DIFFERENT numbers/values (never the student's actual question or answer)."
    )
    guiding_question: str = Field(
        description="One short guiding question in the requested language."
    )


def normalize_language(language: str) -> str:
    """Return a supported language title, defaulting to English."""
    cleaned = (language or "English").strip().lower()
    if cleaned in SUPPORTED_LANGUAGES:
        return cleaned.capitalize()
    return "English"


def is_gibberish(text: str) -> bool:
    """Detect empty, punctuation-only, or obvious keyboard-mash inputs."""
    cleaned = (text or "").strip()
    if not cleaned:
        return True

    # Must contain at least one letter or digit (handles short answers like "0" or "x").
    if not re.search(r"[A-Za-z0-9\u0900-\u097F]", cleaned):
        return True

    # Repeated single character like "aaaaa" or "zzzzzz".
    if re.fullmatch(r"(.)\1{4,}", cleaned):
        return True

    # Keyboard mash: long Latin word (>= 7 chars) with 6+ consecutive consonants.
    if re.search(r"[bcdfghjklmnpqrstvwxyz]{6,}", cleaned.lower()):
        return True

    return False


def _fallback_response(topic: str, language: str, status: str) -> dict:
    """Safe response when the API key is missing or Gemini cannot be reached."""
    lang = normalize_language(language)
    template = GIBBERISH_MESSAGES[lang]
    return {
        "status": status,
        "language": lang,
        "weak_concept": topic,
        "confusion_reason": template["confusion_reason"]
        if status == "gibberish"
        else "Could not reach the AI tutor right now, so here is a general guide.",
        "explanation": template["explanation"],
        "hint": template["hint"],
        "hints": list(template["hints"]),
        "guiding_question": template["guiding_question"],
        "cached": False,
    }


def _normalize_hints(data: dict, lang: str) -> list[str]:
    """Ensure the returned hint ladder always contains exactly 3 non-empty levels."""
    defaults = GIBBERISH_MESSAGES[lang]["hints"]

    raw_hints = data.get("hints")
    if isinstance(raw_hints, list) and len(raw_hints) >= 3:
        candidates = [str(raw_hints[i]).strip() for i in range(3)]
    else:
        candidates = [
            str(data.get("hint_level_1") or data.get("hint") or "").strip(),
            str(data.get("hint_level_2") or "").strip(),
            str(data.get("hint_level_3") or "").strip(),
        ]

    return [candidates[i] if candidates[i] else defaults[i] for i in range(3)]


def get_tutor_hint(
    topic: str,
    question: str,
    wrong_answer: str,
    language: str = "English",
    correct_answer: Optional[str] = None,
) -> dict:
    """Analyze a student's wrong answer and return a 3-level hint ladder (never the final answer)."""
    lang = normalize_language(language)

    if is_gibberish(wrong_answer):
        return _fallback_response(topic, lang, status="gibberish")

    cached = get_cached_hint(topic, question, wrong_answer, lang)
    if cached is not None:
        return {**cached, "cached": True}

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return _fallback_response(topic, lang, status="fallback")

    correct_line = (
        f"\nKnown correct answer (STRICTLY SECRET — NEVER reveal or hint at this exact value): {correct_answer}"
        if correct_answer
        else ""
    )

    prompt = f"""You are a warm, beginner-friendly tutor for the hackathon project "A Tutor for Every Learner". You teach the requested topic clearly and adapt to whatever subject is given.

Topic: {topic}
Question: {question}
Student's wrong answer: {wrong_answer}{correct_line}
Preferred language: {lang} ({LANGUAGE_INSTRUCTIONS[lang]})

Strict Rules:
1. NEVER give the direct final answer, the exact winning option/value, or the complete solution at ANY level.
2. Identify WHY the student likely got confused based on their wrong answer (`confusion_reason`).
3. Give a brief, simple overview of the idea (`explanation`) in {lang}.
4. Build a 3-level hint ladder in {lang}:
   - `hint_level_1`: A small nudge (1 short sentence pointing to the first step, without explaining the whole rule or revealing the answer).
   - `hint_level_2`: Explain the underlying concept/rule clearly so they understand how it works, without solving their exact question.
   - `hint_level_3`: A SIMILAR worked example using completely DIFFERENT numbers or values (NEVER reuse the student's actual question, its numbers/values, or the secret answer). Show step-by-step how that different example works.
5. Give ONE short guiding question (`guiding_question`) in {lang} so the student can discover the answer themselves.
6. Keep `weak_concept` as a short 2-4 word English label naming the sub-skill inside {topic} for progress tracking.
"""

    primary_model = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash"
    models_to_try = [primary_model] + [m for m in BACKUP_MODELS if m != primary_model]

    try:
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                timeout=30000,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
    except Exception as exc:
        safe_error = str(exc).replace(api_key, "[REDACTED]")
        print(f"[Gemini client error] {safe_error}")
        return _fallback_response(topic, lang, status="fallback")

    for model_name in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    temperature=0.4,
                    response_mime_type="application/json",
                    response_schema=TutorOutput,
                ),
            )
            data = json.loads(response.text)
            hints = _normalize_hints(data, lang)
            result = {
                "status": "ok",
                "language": lang,
                "weak_concept": data.get("weak_concept") or topic,
                "confusion_reason": data.get("confusion_reason", ""),
                "explanation": data.get("explanation", ""),
                "hint": hints[0],
                "hints": hints,
                "guiding_question": data.get("guiding_question", ""),
                "cached": False,
            }
            save_cached_hint(topic, question, wrong_answer, lang, result)
            return result
        except Exception as exc:
            safe_error = str(exc).replace(api_key, "[REDACTED]")
            print(f"[Gemini error] model={model_name}: {safe_error}")

    return _fallback_response(topic, lang, status="fallback")
