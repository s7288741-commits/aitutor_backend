"""AI Tutor Engine powered by Google Gemini (gemini-3.5-flash).

Explains why a student is confused and guides them with a 3-level hint ladder
(small nudge, concept explanation, similar worked example) and a guiding
question in English, Hinglish, Hindi, or Marathi—without ever giving away the
direct final answer.
"""

import json
import os
import re
import time
from typing import Literal, Optional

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

SAFE_GENERIC_TEXT = {
    "English": {
        "confusion_reason": "Let's carefully review the concept behind this question.",
        "explanation": "Focus on the core rule step by step before picking your final answer.",
        "hints": [
            "Read the question carefully and focus on the very first step.",
            "Break down what each part or symbol in the question does according to the rule.",
            "Try working through a small example with different values, then apply the same rule here.",
        ],
        "guiding_question": "What rule or first step applies to this question?",
    },
    "Hinglish": {
        "confusion_reason": "Chalo is question ke peeche ka concept dhyaan se dekhte hain.",
        "explanation": "Final answer choose karne se pehle core rule ko step by step samjho.",
        "hints": [
            "Question ko dhyaan se padho aur sabse pehle step par focus karo.",
            "Question ke har part ya symbol ka rule alag se samjho.",
            "Alag values ke saath ek chhota example try karo aur phir wahi rule yahan lagao.",
        ],
        "guiding_question": "Is question mein sabse pehla rule ya step kaunsa lagta hai?",
    },
    "Hindi": {
        "confusion_reason": "आइए इस प्रश्न के पीछे की अवधारणा को ध्यान से समझें।",
        "explanation": "अंतिम उत्तर चुनने से पहले मुख्य नियम को चरण-दर-चरण समझें।",
        "hints": [
            "प्रश्न को ध्यान से पढ़ें और सबसे पहले कदम पर ध्यान दें।",
            "प्रश्न के प्रत्येक भाग या चिह्न के नियम को अलग से समझें।",
            "अलग मानों के साथ एक छोटा उदाहरण हल करें और फिर वही नियम यहाँ लागू करें।",
        ],
        "guiding_question": "इस प्रश्न में सबसे पहला नियम या कदम कौन-सा लागू होता है?",
    },
    "Marathi": {
        "confusion_reason": "चला या प्रश्नामागील संकल्पना नीट समजून घेऊया.",
        "explanation": "अंतिम उत्तर निवडण्यापूर्वी मूळ नियम टप्प्याटप्प्याने समजून घ्या.",
        "hints": [
            "प्रश्न नीट वाचा आणि सर्वात पहिल्या पायरीवर लक्ष द्या.",
            "प्रश्नातील प्रत्येक भाग किंवा चिन्हाचा नियम वेगळा समजून घ्या.",
            "वेगळ्या संख्यांसह एक लहान उदाहरण सोडवा आणि तोच नियम येथे वापरा.",
        ],
        "guiding_question": "या प्रश्नासाठी पहिला नियम किंवा पायरी कोणती लागू होते?",
    },
}

EXPLAIN_SHORT_MESSAGES = {
    "English": {
        "feedback": "Nice start! Try writing a bit more in your own words about why the rule works.",
        "missing_idea": "Please explain the reasoning or rule behind the answer in a full sentence.",
    },
    "Hinglish": {
        "feedback": "Achhi shuruat hai! Thoda aur detail mein apne words mein samjhao ki rule kaise kaam karta hai.",
        "missing_idea": "Answer ke peeche ka reason ya rule ek poore sentence mein explain karo.",
    },
    "Hindi": {
        "feedback": "अच्छी शुरुआत है! कृपया अपने शब्दों में थोड़ा और विस्तार से बताएं कि नियम कैसे काम करता है।",
        "missing_idea": "उत्तर के पीछे का कारण या नियम एक पूरे वाक्य में समझाएँ।",
    },
    "Marathi": {
        "feedback": "छान सुरुवात आहे! हा नियम कसा काम करतो ते तुमच्या शब्दांत थोडे अधिक सविस्तर लिहा.",
        "missing_idea": "उत्तरामागील कारण किंवा नियम एका पूर्ण वाक्यात स्पष्ट करा.",
    },
}

EXPLAIN_FALLBACK_MESSAGES = {
    "English": {
        "feedback": "Thanks for sharing your explanation! I could not reach the AI tutor right now to check it.",
        "missing_idea": "Review the key rule and check if your explanation covers why each step happens.",
    },
    "Hinglish": {
        "feedback": "Explanation share karne ke liye shukriya! Abhi AI tutor se connect nahi ho pa raha hai.",
        "missing_idea": "Main rule ek baar phir dekho aur check karo ki aapne har step ka reason bataya hai ya nahi.",
    },
    "Hindi": {
        "feedback": "अपनी व्याख्या साझा करने के लिए धन्यवाद! अभी AI ट्यूटर से संपर्क नहीं हो पा रहा है।",
        "missing_idea": "मुख्य नियम दोबारा देखें और जाँचें कि आपने हर कदम का कारण बताया है या नहीं।",
    },
    "Marathi": {
        "feedback": "तुमचे स्पष्टीकरण शेअर केल्याबद्दल धन्यवाद! सध्या AI ट्यूटरशी संपर्क होऊ शकत नाही.",
        "missing_idea": "मूळ नियम पुन्हा पहा आणि प्रत्येक पायरी का घडते हे तुम्ही सांगितले आहे का ते तपासा.",
    },
}

HINT_FIELDS = ("confusion_reason", "explanation", "hint", "guiding_question")
EXPLAIN_VERDICTS = {"understood", "partial", "not_yet"}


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


class ExplainOutput(BaseModel):
    """Structured response returned by Gemini for explain-it-back evaluation."""

    verdict: Literal["understood", "partial", "not_yet"] = Field(
        description="Evaluation verdict: 'understood', 'partial', or 'not_yet'."
    )
    feedback: str = Field(
        description="Short encouraging feedback in the student's requested language."
    )
    missing_idea: str = Field(
        description="What key idea is missing or incomplete in the student's explanation (empty string if understood)."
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


def is_short_or_gibberish_explanation(text: str) -> bool:
    """Detect empty, very short, or gibberish student explanations."""
    cleaned = (text or "").strip()
    if is_gibberish(cleaned):
        return True
    if len(cleaned) < 10:
        return True
    words = re.findall(r"[A-Za-z0-9\u0900-\u097F]+", cleaned)
    if len(words) < 2:
        return True
    if all(re.fullmatch(r"(.)\1*", w.lower()) for w in words):
        return True
    return False


def _leak_pattern(correct_answer: str, question: str = "") -> str:
    """Build a regex to detect leaked answers, accounting for answers already in the question."""
    ans_escaped = re.escape(correct_answer.lower())
    in_question = bool(
        question and re.search(rf"(?<!\w){ans_escaped}(?!\w)", question.lower())
    )
    if in_question:
        return (
            rf"(?:\b(?:answer\s+is|output\s+is|is|equals|becomes|returns|gives)\s+|=\s*)"
            rf"(?<![\w.-]){ans_escaped}(?!\w|\.\d)"
        )
    return rf"(?<![\w.-]){ans_escaped}(?!\w|\.\d)"


def find_leaked_fields(
    response: dict, correct_answer: str, question: str = ""
) -> list[str]:
    """Return which response text fields and hint levels triggered a direct-answer leak match."""
    cleaned_answer = (correct_answer or "").strip()
    if not cleaned_answer:
        return []
    pattern = _leak_pattern(cleaned_answer, question)
    leaked = [
        field
        for field in HINT_FIELDS
        if re.search(pattern, str(response.get(field, "")).lower())
    ]
    hints = response.get("hints")
    if isinstance(hints, list):
        for idx, hint_text in enumerate(hints):
            if re.search(pattern, str(hint_text).lower()):
                leaked.append(f"hints[{idx}]")
    return leaked


def leaked_answer(response: dict, correct_answer: str, question: str = "") -> bool:
    """Check if the tutor accidentally revealed the exact final answer."""
    return bool(find_leaked_fields(response, correct_answer, question))


def _safe_replacement(candidate: str, pattern: str) -> str:
    """Ensure a generic redaction string never itself matches the leak pattern."""
    if not re.search(pattern, candidate.lower()):
        return candidate
    neutral = "Focus on the underlying rule and work through it step by step."
    if not re.search(pattern, neutral.lower()):
        return neutral
    return "[Hint redacted to avoid revealing the answer]"


def _redact_leaking_fields(
    response: dict, correct_answer: str, question: str, lang: str
) -> dict:
    """Replace only the leaking text/hint fields with safe generic alternatives."""
    pattern = _leak_pattern(correct_answer.strip(), question)
    safe = SAFE_GENERIC_TEXT[lang]
    redacted = dict(response)

    for field in ("confusion_reason", "explanation", "guiding_question"):
        if re.search(pattern, str(redacted.get(field, "")).lower()):
            redacted[field] = _safe_replacement(safe[field], pattern)

    hints = list(redacted.get("hints") or [])
    for idx in range(len(hints)):
        fallback_hint = safe["hints"][idx] if idx < len(safe["hints"]) else safe["hints"][0]
        is_first_leaked = idx == 0 and re.search(
            pattern, str(redacted.get("hint", "")).lower()
        )
        if is_first_leaked or re.search(pattern, str(hints[idx]).lower()):
            hints[idx] = _safe_replacement(fallback_hint, pattern)

    if hints:
        redacted["hints"] = hints
        redacted["hint"] = hints[0]
    elif re.search(pattern, str(redacted.get("hint", "")).lower()):
        redacted["hint"] = _safe_replacement(safe["hints"][0], pattern)

    return redacted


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
        "guard": "passed",
    }


def _explain_fallback_response(language: str, status: str) -> dict:
    """Safe explain-it-back response when input is too short or Gemini is unavailable."""
    lang = normalize_language(language)
    messages = (
        EXPLAIN_SHORT_MESSAGES[lang]
        if status == "gibberish"
        else EXPLAIN_FALLBACK_MESSAGES[lang]
    )
    return {
        "status": status,
        "language": lang,
        "verdict": "not_yet",
        "feedback": messages["feedback"],
        "missing_idea": messages["missing_idea"],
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


def _models_to_try() -> list[str]:
    """Return ordered list of primary and backup Gemini models."""
    primary_model = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.5-flash"
    return [primary_model] + [m for m in BACKUP_MODELS if m != primary_model]


def _create_genai_client(api_key: str):
    """Build a configured Gemini API client with standard timeout and single attempt."""
    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            timeout=20000,  # per model; 4 models max = 80 s, under the frontend's 90 s
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )


def _generate_structured_json(
    client,
    model_name: str,
    prompt: str,
    response_schema,
    temperature: float = 0.4,
) -> dict:
    """Call Gemini once and parse its structured JSON payload.

    Gemini 3 models "think" a lot by default, which made short tutoring calls take
    over 30 s (504 DEADLINE_EXCEEDED). We ask for a low thinking level
    (GEMINI_THINKING_LEVEL in .env; "off" disables it). If a model rejects the
    setting, we retry the same model once without it.
    """
    base = dict(
        temperature=temperature,
        response_mime_type="application/json",
        response_schema=response_schema,
    )
    level = (os.getenv("GEMINI_THINKING_LEVEL", "low").strip() or "low").upper()
    started = time.monotonic()
    response = None
    if level != "OFF":
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    **base, thinking_config=types.ThinkingConfig(thinking_level=level)
                ),
            )
        except Exception as exc:
            if "thinking" not in str(exc).lower():
                raise
            print(f"[Gemini note] model={model_name}: thinking level not accepted, retrying without it")
    if response is None:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=types.GenerateContentConfig(**base),
        )
    print(f"[Gemini ok] model={model_name} in {time.monotonic() - started:.1f}s")
    return json.loads(response.text)


def _build_tutor_result(data: dict, topic: str, lang: str) -> dict:
    """Normalize parsed Gemini JSON into the tutor hint response structure."""
    hints = _normalize_hints(data, lang)
    return {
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
    if cached is not None and cached.get("guard") != "redacted":
        return {**cached, "cached": True, "guard": cached.get("guard", "passed")}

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

    try:
        client = _create_genai_client(api_key)
    except Exception as exc:
        safe_error = str(exc).replace(api_key, "[REDACTED]")
        print(f"[Gemini client error] {safe_error}")
        return _fallback_response(topic, lang, status="fallback")

    result = None
    succeeded_model = None
    for model_name in _models_to_try():
        try:
            data = _generate_structured_json(client, model_name, prompt, TutorOutput)
            result = _build_tutor_result(data, topic, lang)
            succeeded_model = model_name
            break
        except Exception as exc:
            safe_error = str(exc).replace(api_key, "[REDACTED]")
            print(f"[Gemini error] model={model_name}: {safe_error}")

    if result is None:
        return _fallback_response(topic, lang, status="fallback")

    secret_answer = (correct_answer or "").strip()
    if secret_answer:
        leaked = find_leaked_fields(result, secret_answer, question)
        if leaked:
            retry_prompt = (
                f"{prompt}\nYour previous reply revealed the answer. Do not."
            )
            try:
                retry_data = _generate_structured_json(
                    client, succeeded_model, retry_prompt, TutorOutput
                )
                retry_result = _build_tutor_result(retry_data, topic, lang)
                retry_leaked = find_leaked_fields(retry_result, secret_answer, question)
                if not retry_leaked:
                    result = retry_result
                    result["guard"] = "regenerated"
                    print(
                        f"[Leak guard] topic={topic!r} action=regenerated leaked={leaked}"
                    )
                else:
                    result = _redact_leaking_fields(
                        retry_result, secret_answer, question, lang
                    )
                    result["guard"] = "redacted"
                    print(
                        f"[Leak guard] topic={topic!r} action=redacted leaked={retry_leaked}"
                    )
            except Exception as exc:
                safe_error = str(exc).replace(api_key, "[REDACTED]")
                print(
                    f"[Leak guard] topic={topic!r} action=redacted leaked={leaked} retry_error={safe_error}"
                )
                result = _redact_leaking_fields(result, secret_answer, question, lang)
                result["guard"] = "redacted"
        else:
            result["guard"] = "passed"
    else:
        result["guard"] = "passed"

    if result["guard"] != "redacted":
        save_cached_hint(topic, question, wrong_answer, lang, result)

    return result


def evaluate_explanation(
    topic: str,
    question: str,
    correct_answer: Optional[str],
    student_explanation: str,
    language: str = "English",
) -> dict:
    """Evaluate a student's explain-it-back response with one structured Gemini call."""
    lang = normalize_language(language)

    if is_short_or_gibberish_explanation(student_explanation):
        return _explain_fallback_response(lang, status="gibberish")

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return _explain_fallback_response(lang, status="fallback")

    answer_line = f"\nExpected answer: {correct_answer}" if correct_answer else ""
    prompt = f"""You are a warm, encouraging tutor for "A Tutor for Every Learner". A student is explaining a concept back in their own words to show whether they truly understood it.

Topic: {topic}
Question: {question}{answer_line}
Student's explanation: {student_explanation}
Preferred language: {lang} ({LANGUAGE_INSTRUCTIONS[lang]})

Instructions:
1. Decide `verdict`:
   - "understood": The student accurately explains the core concept/reasoning.
   - "partial": The student shows partial understanding or the right intuition, but misses or confuses an important part.
   - "not_yet": The explanation is incorrect, off-topic, or does not show understanding yet.
2. Write `feedback`: short, warm, encouraging feedback in {lang}.
3. Write `missing_idea`: state clearly in {lang} what key idea is missing or needs fixing. If `verdict` is "understood", set `missing_idea` to "".
"""

    try:
        client = _create_genai_client(api_key)
    except Exception as exc:
        safe_error = str(exc).replace(api_key, "[REDACTED]")
        print(f"[Gemini client error] {safe_error}")
        return _explain_fallback_response(lang, status="fallback")

    for model_name in _models_to_try():
        try:
            data = _generate_structured_json(
                client, model_name, prompt, ExplainOutput, temperature=0.3
            )
            raw_verdict = str(data.get("verdict", "")).strip().lower()
            verdict = raw_verdict if raw_verdict in EXPLAIN_VERDICTS else "not_yet"
            feedback = (
                str(data.get("feedback", "")).strip()
                or EXPLAIN_FALLBACK_MESSAGES[lang]["feedback"]
            )
            missing_idea = (
                ""
                if verdict == "understood"
                else str(data.get("missing_idea", "")).strip()
            )
            return {
                "status": "ok",
                "language": lang,
                "verdict": verdict,
                "feedback": feedback,
                "missing_idea": missing_idea,
            }
        except Exception as exc:
            safe_error = str(exc).replace(api_key, "[REDACTED]")
            print(f"[Gemini error] model={model_name}: {safe_error}")

    return _explain_fallback_response(lang, status="fallback")
