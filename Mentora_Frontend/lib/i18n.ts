"use client";

// Learner-facing copy for the quiz, tutor and explain-back screens, in the four
// tutoring languages. Navigation and dashboards stay in English.

import type { Language, Verdict } from "@/types/api";
import { useSession } from "./session";

type Dict = {
  diagnostic: string;
  final: string;
  back: string;
  next: string;
  submit: string;
  saving: string;
  instruction: string;
  review: (n: number, total: number) => string;
  ladder: string;
  level: string;
  levelOf: (n: number) => string;
  levels: [string, string, string];
  thinking: string;
  moreHelp: string;
  check: string;
  correct: string;
  wrongMore: string;
  wrongLast: string;
  nextQuestion: string;
  continue: string;
  moveOn: string;
  allOpen: string;
  solvedWith: (n: number) => string;
  hintFallback: string;
  hintGibberish: string;
  savedHint: string;
  earlier: string;
  explainEyebrow: string;
  explainTitle: [string, string];
  explainBody: string;
  question: string;
  yourAnswer: string;
  explainPrompt: string;
  placeholder: string;
  emptyExplanation: string;
  shortExplanation: string;
  explainHelper: string;
  words: (n: number) => string;
  submitExplanation: string;
  reading: string;
  addDetail: string;
  explainAgain: string;
  continueAnyway: string;
  gibberish: string;
  busy: string;
  stillHere: string;
  tryAgain: string;
  verdict: Record<Verdict, string>;
};

const en: Dict = {
  diagnostic: "Diagnostic",
  final: "Final check",
  back: "Back",
  next: "Next",
  submit: "Submit answers",
  saving: "Saving…",
  instruction: "Use the hints, then choose again. The answer is never shown. You find it.",
  review: (n, t) => `Review ${n} of ${t}`,
  ladder: "Hint ladder",
  level: "Level",
  levelOf: (n) => `Level ${n} of 3`,
  levels: ["Gentle nudge", "Concept guidance", "Similar example"],
  thinking: "The tutor is thinking",
  moreHelp: "Need more help?",
  check: "Check answer",
  correct: "That's right. You worked it out.",
  wrongMore: "Not quite. Open the next hint if you need it.",
  wrongLast: "Not quite. Read the example once more and try again.",
  nextQuestion: "Next question",
  continue: "Continue",
  moveOn: "Move on",
  allOpen: "All three hints are open.",
  solvedWith: (n) => `Solved using level ${n} help.`,
  hintFallback: "The tutor is busy, so here is general guidance.",
  hintGibberish: "Here is some guidance to get you started.",
  savedHint: "Saved hint",
  earlier: "Your earlier answer",
  explainEyebrow: "Explain it back",
  explainTitle: ["In your", "own words."],
  explainBody:
    "A correct answer and a correct explanation are not the same thing. Tell the tutor why this answer is right, as if teaching a friend.",
  question: "Question",
  yourAnswer: "Your answer",
  explainPrompt: "Can you explain in your own words why this answer is correct?",
  placeholder: "Because…",
  emptyExplanation: "Write your explanation first.",
  shortExplanation: "Add a little more. Explain the reasoning, not just the answer.",
  explainHelper: "Short is fine, but include the why.",
  words: (n) => `${n} ${n === 1 ? "word" : "words"}`,
  submitExplanation: "Submit explanation",
  reading: "Reading your explanation",
  addDetail: "Add more detail",
  explainAgain: "Try explaining again",
  continueAnyway: "Continue anyway",
  gibberish: "That didn’t read as an explanation yet.",
  busy: "The tutor is busy right now, so this is general feedback.",
  stillHere: "Your explanation is still here. Try again.",
  tryAgain: "Try again",
  verdict: { understood: "Understood", partial: "Partly understood", not_yet: "Not yet" },
};

const hinglish: Dict = {
  ...en,
  back: "Peeche",
  next: "Aage",
  submit: "Answers submit karo",
  saving: "Save ho raha hai…",
  instruction: "Hints use karo, phir dobara choose karo. Answer kabhi dikhaya nahi jaayega, aap khud dhoondoge.",
  review: (n, t) => `Review ${n} / ${t}`,
  levelOf: (n) => `Level ${n} / 3`,
  levels: ["Chhota sa hint", "Concept samjho", "Similar example"],
  thinking: "Tutor soch raha hai",
  moreHelp: "Aur help chahiye?",
  check: "Answer check karo",
  correct: "Sahi jawab! Aapne khud solve kiya.",
  wrongMore: "Abhi sahi nahi. Zarurat ho to agla hint kholo.",
  wrongLast: "Abhi sahi nahi. Example dobara padho aur phir try karo.",
  nextQuestion: "Agla question",
  continue: "Aage badho",
  moveOn: "Aage chalo",
  allOpen: "Teeno hints khul gaye hain.",
  solvedWith: (n) => `Level ${n} help se solve kiya.`,
  hintFallback: "Tutor abhi busy hai, isliye general guidance di gayi hai.",
  hintGibberish: "Shuru karne ke liye thodi guidance.",
  earlier: "Aapka pehla answer",
  explainTitle: ["Apne", "shabdon mein."],
  explainBody:
    "Sahi answer aur sahi explanation ek cheez nahi hai. Tutor ko batao ki yeh answer sahi kyun hai, jaise kisi dost ko samjha rahe ho.",
  yourAnswer: "Aapka answer",
  explainPrompt: "Kya aap apne shabdon mein samjha sakte ho ki yeh answer sahi kyun hai?",
  placeholder: "Kyunki…",
  emptyExplanation: "Pehle apna explanation likho.",
  shortExplanation: "Thoda aur likho. Sirf answer nahi, reasoning samjhao.",
  explainHelper: "Chhota chalega, par 'kyun' zaroor batao.",
  submitExplanation: "Explanation submit karo",
  reading: "Aapka explanation padha ja raha hai",
  addDetail: "Aur detail add karo",
  explainAgain: "Phir se samjhao",
  continueAnyway: "Phir bhi aage badho",
  gibberish: "Yeh abhi explanation jaisa nahi laga.",
  busy: "Tutor abhi busy hai, isliye yeh general feedback hai.",
  stillHere: "Aapka explanation yahin hai. Phir try karo.",
  tryAgain: "Phir try karo",
  verdict: { understood: "Samajh gaye", partial: "Thoda samjhe", not_yet: "Abhi nahi" },
};

const hi: Dict = {
  diagnostic: "प्रारंभिक जाँच",
  final: "अंतिम जाँच",
  back: "पीछे",
  next: "आगे",
  submit: "उत्तर जमा करें",
  saving: "सहेजा जा रहा है…",
  instruction: "संकेतों की मदद लें और फिर से चुनें। उत्तर कभी दिखाया नहीं जाएगा, आप उसे खुद खोजेंगे।",
  review: (n, t) => `समीक्षा ${n} / ${t}`,
  ladder: "संकेत सीढ़ी",
  level: "स्तर",
  levelOf: (n) => `स्तर ${n} / 3`,
  levels: ["हल्का संकेत", "अवधारणा मार्गदर्शन", "मिलता-जुलता उदाहरण"],
  thinking: "ट्यूटर सोच रहा है",
  moreHelp: "और मदद चाहिए?",
  check: "उत्तर जाँचें",
  correct: "सही! आपने खुद हल कर लिया।",
  wrongMore: "अभी सही नहीं। ज़रूरत हो तो अगला संकेत खोलें।",
  wrongLast: "अभी सही नहीं। उदाहरण फिर से पढ़ें और दोबारा प्रयास करें।",
  nextQuestion: "अगला प्रश्न",
  continue: "आगे बढ़ें",
  moveOn: "आगे चलें",
  allOpen: "तीनों संकेत खुल चुके हैं।",
  solvedWith: (n) => `स्तर ${n} की मदद से हल किया।`,
  hintFallback: "ट्यूटर अभी व्यस्त है, इसलिए सामान्य मार्गदर्शन दिया गया है।",
  hintGibberish: "शुरुआत के लिए कुछ मार्गदर्शन।",
  savedHint: "सहेजा गया संकेत",
  earlier: "आपका पिछला उत्तर",
  explainEyebrow: "अपने शब्दों में समझाएँ",
  explainTitle: ["अपने", "शब्दों में।"],
  explainBody: "सही उत्तर और सही व्याख्या एक बात नहीं है। ट्यूटर को बताइए कि यह उत्तर सही क्यों है, जैसे किसी दोस्त को समझा रहे हों।",
  question: "प्रश्न",
  yourAnswer: "आपका उत्तर",
  explainPrompt: "क्या आप अपने शब्दों में समझा सकते हैं कि यह उत्तर सही क्यों है?",
  placeholder: "क्योंकि…",
  emptyExplanation: "पहले अपनी व्याख्या लिखें।",
  shortExplanation: "थोड़ा और लिखें। सिर्फ़ उत्तर नहीं, कारण समझाएँ।",
  explainHelper: "छोटा चलेगा, पर 'क्यों' ज़रूर बताएँ।",
  words: (n) => `${n} शब्द`,
  submitExplanation: "व्याख्या जमा करें",
  reading: "आपकी व्याख्या पढ़ी जा रही है",
  addDetail: "और विवरण जोड़ें",
  explainAgain: "फिर से समझाएँ",
  continueAnyway: "फिर भी आगे बढ़ें",
  gibberish: "यह अभी व्याख्या जैसा नहीं लगा।",
  busy: "ट्यूटर अभी व्यस्त है, इसलिए यह सामान्य प्रतिक्रिया है।",
  stillHere: "आपकी व्याख्या सुरक्षित है। फिर से प्रयास करें।",
  tryAgain: "फिर प्रयास करें",
  verdict: { understood: "समझ गए", partial: "आंशिक समझ", not_yet: "अभी नहीं" },
};

const mr: Dict = {
  diagnostic: "प्राथमिक चाचणी",
  final: "अंतिम चाचणी",
  back: "मागे",
  next: "पुढे",
  submit: "उत्तरे सबमिट करा",
  saving: "जतन होत आहे…",
  instruction: "सूचनांचा वापर करा आणि पुन्हा निवडा. उत्तर कधीही दाखवले जाणार नाही, ते तुम्हीच शोधाल.",
  review: (n, t) => `पुनरावलोकन ${n} / ${t}`,
  ladder: "सूचना शिडी",
  level: "स्तर",
  levelOf: (n) => `स्तर ${n} / 3`,
  levels: ["छोटी सूचना", "संकल्पना मार्गदर्शन", "समान उदाहरण"],
  thinking: "ट्यूटर विचार करत आहे",
  moreHelp: "आणखी मदत हवी आहे?",
  check: "उत्तर तपासा",
  correct: "बरोबर! तुम्ही स्वतः सोडवले.",
  wrongMore: "अजून बरोबर नाही. गरज असल्यास पुढील सूचना उघडा.",
  wrongLast: "अजून बरोबर नाही. उदाहरण पुन्हा वाचा आणि परत प्रयत्न करा.",
  nextQuestion: "पुढील प्रश्न",
  continue: "पुढे चला",
  moveOn: "पुढे जा",
  allOpen: "तिन्ही सूचना उघडल्या आहेत.",
  solvedWith: (n) => `स्तर ${n} च्या मदतीने सोडवले.`,
  hintFallback: "ट्यूटर सध्या व्यस्त आहे, म्हणून सामान्य मार्गदर्शन दिले आहे.",
  hintGibberish: "सुरुवातीसाठी थोडे मार्गदर्शन.",
  savedHint: "जतन केलेली सूचना",
  earlier: "तुमचे आधीचे उत्तर",
  explainEyebrow: "तुमच्या शब्दांत सांगा",
  explainTitle: ["तुमच्या", "शब्दांत."],
  explainBody: "बरोबर उत्तर आणि बरोबर स्पष्टीकरण एकच नाही. हे उत्तर बरोबर का आहे ते ट्यूटरला सांगा, जणू मित्राला शिकवत आहात.",
  question: "प्रश्न",
  yourAnswer: "तुमचे उत्तर",
  explainPrompt: "हे उत्तर बरोबर का आहे, हे तुम्ही तुमच्या शब्दांत समजावून सांगू शकता का?",
  placeholder: "कारण…",
  emptyExplanation: "आधी तुमचे स्पष्टीकरण लिहा.",
  shortExplanation: "थोडे अधिक लिहा. फक्त उत्तर नाही, कारण समजावा.",
  explainHelper: "छोटे चालेल, पण 'का' नक्की सांगा.",
  words: (n) => `${n} शब्द`,
  submitExplanation: "स्पष्टीकरण सबमिट करा",
  reading: "तुमचे स्पष्टीकरण वाचत आहे",
  addDetail: "अधिक तपशील जोडा",
  explainAgain: "पुन्हा समजावून सांगा",
  continueAnyway: "तरीही पुढे चला",
  gibberish: "हे अजून स्पष्टीकरणासारखे वाटले नाही.",
  busy: "ट्यूटर सध्या व्यस्त आहे, म्हणून हा सामान्य अभिप्राय आहे.",
  stillHere: "तुमचे स्पष्टीकरण जतन आहे. पुन्हा प्रयत्न करा.",
  tryAgain: "पुन्हा प्रयत्न करा",
  verdict: { understood: "समजले", partial: "अंशतः समजले", not_yet: "अजून नाही" },
};

const DICTS: Record<Language, Dict> = { English: en, Hinglish: hinglish, Hindi: hi, Marathi: mr };

/** lang attribute for text in the chosen language, so Devanagari typography applies. */
export const langAttr = (language: Language | string) =>
  language === "Hindi" ? "hi" : language === "Marathi" ? "mr" : "en";

export function useT() {
  const { language } = useSession();
  return { t: DICTS[language] ?? en, language, lang: langAttr(language) };
}
